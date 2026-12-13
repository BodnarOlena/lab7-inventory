// Налаштування застосунку Express: middleware, документація і маршрути.
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');

// Специфікацію читаємо з openapi.yaml під час запуску, тому Swagger UI
// показує той самий файл, що лежить у репозиторії (nodemon перезапускає сервер після його зміни)
const specPath = path.join(__dirname, '..', 'openapi.yaml');
const openapiDocument = YAML.parse(fs.readFileSync(specPath, 'utf8'));

function createApp({ photosDir }) {
  const app = express();
  app.locals.photosDir = photosDir; // директорія з аргументу --photos-dir

  app.use(express.json());

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

  app.use((req, res) => {
    res.status(404).json({ error: 'NOT_FOUND', message: `Шлях ${req.path} не існує` });
  });

  return app;
}

module.exports = createApp;