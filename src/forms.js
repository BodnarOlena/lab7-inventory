// Веб-форми реєстрації та пошуку.
const path = require('node:path');
const express = require('express');
const { methodNotAllowed } = require('./errors');

const router = express.Router();
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

router.route('/register')
  .get((req, res) => res.sendFile('register.html', { root: PUBLIC_DIR }))
  .all(methodNotAllowed('GET', 'HEAD'));

module.exports = router;