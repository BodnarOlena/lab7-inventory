// Налаштування застосунку Express: middleware, документація і маршрути.
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { router: items } = require('./items');
const forms = require('./forms');
const { ApiError, errorHandler } = require('./errors');

// Специфікацію читаємо з openapi.yaml під час запуску, тому Swagger UI
// показує той самий файл, що лежить у репозиторії (nodemon перезапускає сервер після його зміни)
const specPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiDocument = YAML.parse(fs.readFileSync(specPath, 'utf8'));

function createApp({ photosDir }) {
  const app = express();
  app.locals.photosDir = photosDir; // директорія з аргументу --photos-dir

  // JSON-тіла (зміна речі); інші формати розбираються на своїх маршрутах
  app.use(express.json());

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
  app.use('/', forms);
  app.use('/items', items);

  // Будь-який інший шлях: 404 у тому самому форматі помилки
  app.use((req, res, next) => {
    next(new ApiError(404, 'NOT_FOUND', `Шлях ${req.path} не існує`));
  });

  app.use(errorHandler); // обробник помилок — завжди останній
  return app;
}

module.exports = createApp;