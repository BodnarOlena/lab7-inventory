# Сервіс інвентаризації (лабораторна робота № 7)

Облік речей (ноутбуків, проєкторів, меблів): кожна річ має ідентифікатор, назву,
опис і фото. Express.js 5 + PostgreSQL (pg-promise) у Docker, фото зберігаються
файлами, API описане в `openapi.yaml` і показане у Swagger UI.

## Запуск з нуля

Потрібні Docker Desktop і Git.

```bash
git clone <адреса-репозиторію>
cd lab7-inventory
cp .env.sample .env
# відкрийте .env і змініть POSTGRES_PASSWORD
docker compose up --build
```

Після запуску (порт — значення `PORT` з `.env`, за замовчуванням 3000):

| Адреса | Що там |
|---|---|
| http://localhost:3000/register | Форма реєстрації речі |
| http://localhost:3000/search | Форма пошуку речі |
| http://localhost:3000/items | Перелік речей (JSON) |
| http://localhost:3000/docs | Swagger UI (інтерактивна документація) |

## Аргументи командного рядка

Сервер не запуститься без трьох обов'язкових параметрів:

```bash
node src/main.js --host 0.0.0.0 --port 3000 --photos-dir /data/photos
#                -H               -p          -d   (короткі форми)
```

У Docker їх підставляє `compose.yaml` зі змінних `HOST`, `PORT`, `PHOTOS_DIR` файлу `.env`.
Директорію для фото сервер створює сам, якщо її немає.

## Розробка

- Код з диска підключений у контейнер (bind mount), сервер працює через **nodemon**:
  після збереження файлу в `src/`, `public/` чи `openapi.yaml` сервер перезапускається сам.
- Інспектор Node.js слухає порт **9229** (лише на `127.0.0.1`). У Chrome відкрийте
  `chrome://inspect` → **Open dedicated DevTools for Node** → вкладка Sources.
- Якщо змінився `package.json`, перезберіть образ: `docker compose up --build -V`.

## Тестування в Postman

1. Postman → **Import** → `collection.json` з кореня репозиторію.
2. Postman → **Settings → General → Working directory** = папка репозиторію
   (звідти беруться файли з `test-files/`).
3. Створіть файл, більший за 5 МБ, для перевірки коду 413 (у репозиторій він не потрапляє):
   ```bash
   dd if=/dev/zero of=test-files/big.jpg bs=1M count=6
   ```
4. Запустіть колекцію (**Run collection**). Адреса сервера — змінна колекції `baseUrl`.

## Зупинка

```bash
docker compose down            # дані (том pgdata) і фото (том photos) залишаються
docker compose down --volumes  # видалити разом із даними і фото
```

## Структура проєкту

```
compose.yaml        сервіси app і db, томи pgdata і photos
Dockerfile          образ сервера
nodemon.json        що відстежує nodemon
db/init.sql         створення таблиці items
openapi.yaml        специфікація API для Swagger UI
collection.json     колекція Postman
public/             HTML-форми реєстрації та пошуку
src/main.js         точка входу: commander, директорія фото, запуск сервера
src/app.js          middleware, Swagger UI, порядок маршрутів
src/db.js           підключення до PostgreSQL
src/items.js        маршрути /items і /items/{id}/photo
src/forms.js        форми і пошук /search
src/validate.js     перевірка вхідних даних
src/photos.js       перевірка і збереження файлів фото
src/errors.js       єдиний формат помилок, 405 з Allow
src/html.js         HTML-сторінки з результатом для форм
test-files/         файли для запитів Postman
```

## Таблиця API

Базова адреса: `http://localhost:3000`. Ресурс — **річ** (`/items`), у неї є підресурс
**фото** (`/items/{id}/photo`). Ідентифікатор `{id}` — додатне ціле число, його формує база.

### Операції

| # | Дія | Метод і шлях | Тіло запиту (Content-Type) | Успіх | Помилки |
|---|---|---|---|---|---|
| 1 | Форма реєстрації | `GET /register` | — | 200 `text/html` | 405 |
| 2 | Зареєструвати річ | `POST /items` | `multipart/form-data`: `name`, `description`, `photo` | 201 + `Location`, `Item` | 400, 413, 415, 405 |
| 3 | Перелік речей | `GET /items` | — | 200, масив `Item` | — |
| 4 | Одна річ | `GET /items/{id}` | — | 200, `Item` | 400, 404, 405 |
| 5 | Змінити назву / опис | `PATCH /items/{id}` | `application/json`: `name` та/або `description` | 200, `Item` | 400, 404, 415 |
| 6 | Отримати фото | `GET /items/{id}/photo` | — | 200 `image/jpeg` / `png` / `gif` / `webp`, `Content-Disposition: inline` | 400, 404, 405 |
| 7 | Завантажити / замінити фото | `PUT /items/{id}/photo` | `image/jpeg`, `image/png`, `image/gif`, `image/webp` (байти файлу) | 201 + `Location` (фото не було), 200 (замінено), `Item` | 400, 404, 413, 415 |
| 8 | Видалити річ | `DELETE /items/{id}` | — | 204, без тіла | 400, 404 |
| 9 | Форма пошуку | `GET /search` | — | 200 `text/html` | 405 |
| 10 | Знайти річ за id | `POST /search` | `application/x-www-form-urlencoded`: `id`, `includePhoto` | 200 `text/html` (браузер) або JSON | 400, 404, 415, 405 |
| — | Документація | `GET /docs` | — | 200 `text/html` (Swagger UI) | — |

Операції 2 і 10 відповідають `text/html` клієнтам, які просять HTML (браузер після
надсилання форми, `Accept: text/html`), і `application/json` усім іншим.
Помилки так само: браузер бачить HTML-сторінку, інші клієнти — JSON.

### Дані

**Item** (відповідь, `application/json`):

| Поле | Тип | Хто формує | Опис |
|---|---|---|---|
| `id` | integer | сервер | Ідентифікатор, 1, 2, 3… |
| `name` | string, 1–100 символів | клієнт, **обов'язкове** | Назва |
| `description` | string, до 1000 символів | клієнт, необов'язкове (за замовчуванням `""`) | Опис |
| `photoUrl` | string (URL) або `null` | сервер | Посилання на `GET /items/{id}/photo`; `null`, якщо фото немає |
| `createdAt` | string (date-time) | сервер | Час реєстрації |
| `updatedAt` | string (date-time) | сервер | Час останньої зміни |

**Поля запитів:**

| Операція | Поле | Тип | Обов'язкове | Примітка |
|---|---|---|---|---|
| `POST /items` | `name` | text | так | 1–100 символів після обрізання пробілів |
| | `description` | text | ні | до 1000 символів |
| | `photo` | file | ні | JPEG, PNG, GIF, WebP до 5 МБ; тип визначається за вмістом файлу |
| `PATCH /items/{id}` | `name` | string | хоча б одне з двох | не порожній рядок |
| | `description` | string | | до 1000 символів |
| `PUT /items/{id}/photo` | тіло | байти файлу | так | ті самі типи і ліміт, що й у `photo` |
| `POST /search` | `id` | text (ціле число) | так | |
| | `includePhoto` | text | ні | є поле (будь-яке значення, браузер шле `on`) — додати `photoUrl` |

Поля `id`, `photoUrl`, `createdAt`, `updatedAt` клієнт змінити не може:
у `PATCH` вони дають 400.

### Коди помилок

Усі помилки мають однакове тіло: `{ "error": "КОД", "message": "пояснення" }`.

| Код стану | `error` | Коли |
|---|---|---|
| 400 | `VALIDATION_ERROR` | немає назви, `id` не додатне ціле, некоректний JSON, порожній `PATCH`, невідоме чи серверне поле, порожнє тіло `PUT` |
| 400 | `INVALID_PHOTO` | файл не є зображенням JPEG / PNG / GIF / WebP |
| 404 | `ITEM_NOT_FOUND` | речі з таким `id` немає |
| 404 | `PHOTO_NOT_FOUND` | у речі ще немає фото |
| 404 | `NOT_FOUND` | шляху не існує |
| 405 | `METHOD_NOT_ALLOWED` | шлях існує, метод ні; заголовок `Allow` перелічує дозволені методи |
| 413 | `PAYLOAD_TOO_LARGE` | файл більший за 5 МБ |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | тіло не в тому форматі (неправильний `Content-Type`) |
| 500 | `INTERNAL_ERROR` | непередбачена помилка сервера |