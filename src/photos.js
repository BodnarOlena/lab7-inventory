// Зберігання фото у файлах. У базі лежить лише ім'я файлу та MIME-тип.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // 5 МБ

// Тип визначаємо за першими байтами файлу («магічними числами»),
// а не за Content-Type чи розширенням, які надсилає клієнт і може підробити.
const SIGNATURES = [
  { type: 'image/jpeg', ext: 'jpg', bytes: [0xff, 0xd8, 0xff] },
  { type: 'image/png', ext: 'png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: 'image/gif', ext: 'gif', bytes: [0x47, 0x49, 0x46, 0x38] }, // "GIF8"
];

function detectImage(buffer) {
  for (const sig of SIGNATURES) {
    if (buffer.length >= sig.bytes.length && sig.bytes.every((b, i) => buffer[i] === b)) {
      return sig;
    }
  }
  // WebP: "RIFF" .... "WEBP"
  if (buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { type: 'image/webp', ext: 'webp' };
  }
  return null;
}

// Записує файл під випадковим ім'ям (UUID), щоб імена не повторювались
// і клієнт не міг вплинути на шлях до файлу. Повертає ім'я файлу.
async function savePhoto(dir, buffer, image) {
  const fileName = `${crypto.randomUUID()}.${image.ext}`;
  await fs.writeFile(path.join(dir, fileName), buffer);
  return fileName;
}

// Видаляє файл; якщо його вже немає — це не помилка
async function removePhoto(dir, fileName) {
  if (!fileName) return;
  try {
    await fs.unlink(path.join(dir, fileName));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(`Не вдалося видалити ${fileName}:`, err.message);
  }
}

module.exports = { MAX_PHOTO_SIZE, detectImage, savePhoto, removePhoto };