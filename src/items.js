// Маршрути ресурсу /items (речі) і підресурсу /items/{id}/photo (фото речі).
const express = require('express');
const multer = require('multer');
const { db } = require('./db');
const { itemPage } = require('./html');
const { parseId, validateNewItem, validatePatch } = require('./validate');
const { MAX_PHOTO_SIZE, detectImage, savePhoto, removePhoto } = require('./photos');
const {
  badRequest, invalidPhoto, itemNotFound, photoNotFound, unsupportedType, methodNotAllowed,
} = require('./errors');

const router = express.Router();

// multer розбирає multipart/form-data; файл тримаємо в пам'яті (до 5 МБ),
// щоб спершу перевірити, що це справді зображення, і лише тоді записати на диск
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_SIZE, files: 1 },
});

// Для заміни фото тіло запиту — самі байти зображення (Content-Type: image/...)
const rawImage = express.raw({ type: 'image/*', limit: MAX_PHOTO_SIZE });

// Рядок таблиці -> JSON для клієнта. Посилання на фото будуємо з адреси запиту.
function toJson(row, req) {
  const base = `${req.protocol}://${req.get('host')}`;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photoUrl: row.photo_file ? `${base}/items/${row.id}/photo` : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Параметри передаються окремо від тексту запиту ($1), тому SQL-ін'єкція неможлива
async function findItem(id) {
  const row = await db.oneOrNone('SELECT * FROM items WHERE id = $1', [id]);
  if (!row) throw itemNotFound(id);
  return row;
}

// Перевірка формату тіла запиту за заголовком Content-Type
const requireType = (type, label) => (req, res, next) => {
  next(req.is(type) ? undefined : unsupportedType(label));
};

// POST /items — зареєструвати річ (форма реєстрації або Postman)
async function createItem(req, res) {
  const data = validateNewItem(req.body);
  const dir = req.app.locals.photosDir;

  // Фото необов'язкове: порожнє поле файлу у формі дає файл розміром 0
  let photo = { file: null, type: null };
  if (req.file && req.file.size > 0) {
    const image = detectImage(req.file.buffer);
    if (!image) throw invalidPhoto();
    photo = { file: await savePhoto(dir, req.file.buffer, image), type: image.type };
  }

  let row;
  try {
    row = await db.one(
      `INSERT INTO items (name, description, photo_file, photo_type)
       VALUES ($(name), $(description), $(file), $(type))
       RETURNING *`,
      { ...data, ...photo },
    );
  } catch (err) {
    await removePhoto(dir, photo.file); // запис у базу не вдався — файл не потрібен
    throw err;
  }

  const item = toJson(row, req);
  res.status(201).location(`/items/${row.id}`);
  res.format({
    json: () => res.json(item),
    html: () => res.send(itemPage(`Річ №${row.id} зареєстровано`, item)),
  });
}

// GET /items — перелік усіх речей
async function listItems(req, res) {
  const rows = await db.any('SELECT * FROM items ORDER BY id');
  res.json(rows.map((row) => toJson(row, req)));
}

// GET /items/{id} — одна річ
async function getItem(req, res) {
  const row = await findItem(parseId(req.params.id));
  res.json(toJson(row, req));
}

// PATCH /items/{id} — змінити назву та/або опис (JSON)
async function updateItem(req, res) {
  const id = parseId(req.params.id);
  const data = validatePatch(req.body);
  // COALESCE: якщо поле не передали (null), залишаємо старе значення
  const row = await db.oneOrNone(
    `UPDATE items
     SET name = COALESCE($(name), name),
         description = COALESCE($(description), description),
         updated_at = now()
     WHERE id = $(id)
     RETURNING *`,
    { id, ...data },
  );
  if (!row) throw itemNotFound(id);
  res.json(toJson(row, req));
}

// DELETE /items/{id} — видалити річ разом з файлом фото
async function deleteItem(req, res) {
  const id = parseId(req.params.id);
  const row = await db.oneOrNone('DELETE FROM items WHERE id = $1 RETURNING photo_file', [id]);
  if (!row) throw itemNotFound(id);
  await removePhoto(req.app.locals.photosDir, row.photo_file);
  res.status(204).end();
}

// GET /items/{id}/photo — саме зображення, щоб браузер його показав
async function getPhoto(req, res) {
  const id = parseId(req.params.id);
  const row = await findItem(id);
  if (!row.photo_file) throw photoNotFound(id);

  res.type(row.photo_type);                    // Content-Type: image/jpeg тощо
  res.set('Content-Disposition', 'inline');    // показати, а не завантажувати
  res.set('X-Content-Type-Options', 'nosniff');
  await new Promise((resolve, reject) => {
    res.sendFile(row.photo_file, { root: req.app.locals.photosDir }, (err) => {
      if (!err) return resolve();
      reject(err.code === 'ENOENT' ? photoNotFound(id) : err);
    });
  });
}

// PUT /items/{id}/photo — завантажити або замінити фото (тіло — байти зображення)
async function putPhoto(req, res) {
  const id = parseId(req.params.id);
  const old = await findItem(id);
  // req.is() повертає null, коли тіла немає, і false, коли тип не той
  const isImage = req.is('image/*');
  if (isImage === null) throw badRequest('Тіло запиту порожнє: надішліть файл зображення');
  if (!isImage) throw unsupportedType('image/jpeg, image/png, image/gif або image/webp');

  const image = detectImage(req.body);
  if (!image) throw invalidPhoto();

  const dir = req.app.locals.photosDir;
  const fileName = await savePhoto(dir, req.body, image);
  const row = await db.oneOrNone(
    `UPDATE items SET photo_file = $2, photo_type = $3, updated_at = now()
     WHERE id = $1 RETURNING *`,
    [id, fileName, image.type],
  );
  if (!row) {                       // річ видалили, поки ми записували файл
    await removePhoto(dir, fileName);
    throw itemNotFound(id);
  }
  await removePhoto(dir, old.photo_file); // старе фото більше не потрібне

  // 201 — фото з'явилося вперше, 200 — замінили наявне
  if (old.photo_file) {
    res.status(200);
  } else {
    res.status(201).location(`/items/${id}/photo`);
  }
  res.json(toJson(row, req));
}

router.route('/')
  .get(listItems)
  .post(requireType('multipart/form-data', 'multipart/form-data'), upload.single('photo'), createItem)
  .all(methodNotAllowed('GET', 'HEAD', 'POST'));

router.route('/:id')
  .get(getItem)
  .patch(requireType('application/json', 'application/json'), updateItem)
  .delete(deleteItem)
  .all(methodNotAllowed('GET', 'HEAD', 'PATCH', 'DELETE'));

router.route('/:id/photo')
  .get(getPhoto)
  .put(rawImage, putPhoto)
  .all(methodNotAllowed('GET', 'HEAD', 'PUT'));

module.exports = { router, findItem, toJson };