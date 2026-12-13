// Перевірка вхідних даних. Кожна функція або повертає чисті дані, або кидає 400.
const { badRequest } = require('./errors');

const NAME_MAX = 100;
const DESCRIPTION_MAX = 1000;
// Поля, які формує лише сервер: клієнт не може їх змінити
const READ_ONLY = ['id', 'photoUrl', 'createdAt', 'updatedAt'];

// Ідентифікатор — додатне ціле число (так його генерує база)
function parseId(value) {
  const text = String(value ?? '').trim();
  if (!/^[1-9]\d{0,9}$/.test(text) || Number(text) > 2147483647) {
    throw badRequest(`Ідентифікатор має бути додатним цілим числом, отримано '${text}'`);
  }
  return Number(text);
}

function checkName(name) {
  if (typeof name !== 'string' || name.trim() === '') {
    throw badRequest("Поле 'name' обов'язкове і не може бути порожнім");
  }
  if (name.trim().length > NAME_MAX) {
    throw badRequest(`Поле 'name' довше за ${NAME_MAX} символів`);
  }
  return name.trim();
}

function checkDescription(description) {
  if (typeof description !== 'string') {
    throw badRequest("Поле 'description' має бути рядком");
  }
  if (description.length > DESCRIPTION_MAX) {
    throw badRequest(`Поле 'description' довше за ${DESCRIPTION_MAX} символів`);
  }
  return description.trim();
}

// Дані з форми реєстрації (multipart/form-data)
function validateNewItem(body = {}) {
  return {
    name: checkName(body.name),
    description: body.description === undefined ? '' : checkDescription(body.description),
  };
}

// Дані для зміни речі (application/json): name і/або description
function validatePatch(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Тіло запиту має бути JSON-об\'єктом');
  }
  for (const key of Object.keys(body)) {
    if (READ_ONLY.includes(key)) throw badRequest(`Поле '${key}' формує сервер, його не можна змінити`);
    if (key !== 'name' && key !== 'description') throw badRequest(`Невідоме поле '${key}'`);
  }
  if (body.name === undefined && body.description === undefined) {
    throw badRequest("Передайте хоча б одне з полів: 'name', 'description'");
  }
  return {
    name: body.name === undefined ? null : checkName(body.name),
    description: body.description === undefined ? null : checkDescription(body.description),
  };
}

module.exports = { parseId, validateNewItem, validatePatch };