// Налаштування застосунку Express: middleware і маршрути.
const express = require('express');

function createApp({ photosDir }) {
  const app = express();
  app.locals.photosDir = photosDir; // директорія з аргументу --photos-dir

  app.use(express.json());

  // Поки що маршрутів немає: будь-який шлях дає 404 у форматі JSON
  app.use((req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: `Шлях ${req.path} не існує` });
  });

  return app;
}

module.exports = createApp;
