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