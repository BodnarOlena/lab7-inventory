// Підключення до PostgreSQL через pg-promise.
// Параметри беруться зі змінних середовища (файл .env або compose.yaml),
// тому пароля немає ні в коді, ні в репозиторії.
const pgp = require('pg-promise')();

const db = pgp({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

module.exports = { db, pgp };