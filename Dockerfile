FROM node:22-alpine

WORKDIR /app

# Спочатку лише файли залежностей: шар з node_modules кешується,
# поки package.json і package-lock.json не змінюються.
# Ставимо і devDependencies, бо в контейнері розробки потрібен nodemon.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000
# Команда за замовчуванням; compose.yaml замінює її своєю (зі значеннями з .env)
CMD ["node", "src/main.js", "--host", "0.0.0.0", "--port", "3000", "--photos-dir", "/data/photos"]