// Єдиний формат помилок для всіх операцій: { "error": "КОД", "message": "текст" }.
const multer = require('multer');
const { errorPage } = require('./html');

// Власний клас помилки: зберігає код стану HTTP і машинний код помилки
class ApiError extends Error {
  constructor(status, error, message) {
    super(message);
    this.status = status;
    this.error = error;
  }
}

const badRequest = (message) => new ApiError(400, 'VALIDATION_ERROR', message);
const invalidPhoto = () =>
  new ApiError(400, 'INVALID_PHOTO', 'Файл не є зображенням JPEG, PNG, GIF або WebP');
const itemNotFound = (id) => new ApiError(404, 'ITEM_NOT_FOUND', `Річ з id ${id} не знайдено`);
const photoNotFound = (id) => new ApiError(404, 'PHOTO_NOT_FOUND', `У речі з id ${id} ще немає фото`);
const unsupportedType = (expected) =>
  new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', `Очікується тіло запиту у форматі ${expected}`);

// Для існуючого шляху з непідтримуваним методом: 405 і заголовок Allow
function methodNotAllowed(...methods) {
  return (req, res, next) => {
    const path = req.originalUrl.split('?')[0];
    res.set('Allow', methods.join(', '));
    next(new ApiError(405, 'METHOD_NOT_ALLOWED',
      `Метод ${req.method} не підтримується для ${path}. Дозволено: ${methods.join(', ')}`));
  };
}

// Перетворює помилки бібліотек (express.json, express.raw, multer) на ApiError
function toApiError(err) {
  if (err instanceof ApiError) return err;
  if (err.type === 'entity.parse.failed') {
    return badRequest('Тіло запиту не є коректним JSON');
  }
  if (err.type === 'entity.too.large' || err.code === 'LIMIT_FILE_SIZE') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Файл більший за 5 МБ');
  }
  if (err instanceof multer.MulterError) {
    return badRequest(`Помилка у формі: ${err.message} (${err.field || 'поле невідоме'})`);
  }
  return null;
}

// Обробник помилок Express: має 4 параметри і реєструється останнім.
// Express 5 сам передає сюди помилки з async-обробників.
function errorHandler(err, req, res, next) {
  let apiError = toApiError(err);
  if (!apiError) {
    console.error(err);
    apiError = new ApiError(500, 'INTERNAL_ERROR', 'Внутрішня помилка сервера');
  }
  const body = { error: apiError.error, message: apiError.message };
  res.status(apiError.status);
  // Браузер (форми) отримує HTML-сторінку, інші клієнти — JSON
  res.format({
    json: () => res.json(body),
    html: () => res.send(errorPage(apiError.status, body.message)),
  });
}

module.exports = {
  ApiError, badRequest, invalidPhoto, itemNotFound, photoNotFound,
  unsupportedType, methodNotAllowed, errorHandler,
};