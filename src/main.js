// Точка входу: читає аргументи командного рядка, готує директорію для фото,
// перевіряє з'єднання з базою і запускає HTTP-сервер.
require('dotenv').config({ quiet: true });

const fs = require('node:fs');
const path = require('node:path');
const { Command, InvalidArgumentError } = require('commander');
const { db } = require('./db');
const createApp = require('./app');

// Порт має бути цілим числом 1..65535, інакше commander виведе помилку
function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError('порт має бути цілим числом від 1 до 65535');
  }
  return port;
}

const program = new Command();
program
  .name('inventory')
  .description('Сервіс інвентаризації речей')
  .helpOption('-h, --help', 'показати довідку')
  .showHelpAfterError('(усі параметри: node src/main.js --help)')
  // requiredOption: без цього параметра commander зупиняє програму з помилкою
  .requiredOption('-H, --host <address>', 'адреса, на якій слухає сервер')
  .requiredOption('-p, --port <number>', 'порт сервера', parsePort)
  .requiredOption('-d, --photos-dir <path>', 'директорія для файлів фото')
  .parse();

const { host, port, photosDir } = program.opts();

async function start() {
  // Директорію, якої ще немає, створюємо (разом з батьківськими)
  const dir = path.resolve(photosDir);
  fs.mkdirSync(dir, { recursive: true });

  // Перевіряємо, що база доступна, ще до запуску сервера
  try {
    await db.one('SELECT 1 AS ok');
    console.log('Підключено до PostgreSQL');
  } catch (err) {
    console.error(`Не вдалося підключитися до бази: ${err.message}`);
    process.exit(1);
  }

  const app = createApp({ photosDir: dir });
  app.listen(port, host, () => {
    console.log(`Сервер працює на http://${host}:${port}`);
    console.log(`Фото зберігаються в ${dir}`);
  });
}

start();