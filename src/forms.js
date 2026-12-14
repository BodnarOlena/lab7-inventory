// Веб-форми реєстрації та пошуку і обробка форми пошуку.
const path = require('node:path');
const express = require('express');
const { parseId } = require('./validate');
const { findItem, toJson } = require('./items');
const { itemPage } = require('./html');
const { unsupportedType, methodNotAllowed } = require('./errors');

const router = express.Router();
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

// Форма пошуку надсилає application/x-www-form-urlencoded: id=5&includePhoto=on
const urlencoded = express.urlencoded({ extended: false });

// POST /search — знайти річ за ідентифікатором
async function search(req, res) {
  if (!req.is('application/x-www-form-urlencoded')) {
    throw unsupportedType('application/x-www-form-urlencoded');
  }
  const id = parseId(req.body.id);
  // Вимкнений прапорець браузер не надсилає взагалі, тому перевіряємо наявність поля
  const includePhoto = req.body.includePhoto !== undefined;

  const item = toJson(await findItem(id), req);
  if (!includePhoto) delete item.photoUrl;

  res.format({
    json: () => res.json(item),
    html: () => res.send(itemPage(`Знайдено річ №${id}`, item)),
  });
}

router.route('/register')
  .get((req, res) => res.sendFile('register.html', { root: PUBLIC_DIR }))
  .all(methodNotAllowed('GET', 'HEAD'));

router.route('/search')
  .get((req, res) => res.sendFile('search.html', { root: PUBLIC_DIR }))
  .post(urlencoded, search)
  .all(methodNotAllowed('GET', 'HEAD', 'POST'));

module.exports = router;