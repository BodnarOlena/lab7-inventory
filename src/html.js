// Прості HTML-сторінки з результатом для користувачів веб-форм.

// Екранування: назва чи опис речі не можуть «зламати» сторінку тегами
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(title)}</title>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
${body}
  <p><a href="/register">Зареєструвати річ</a> | <a href="/search">Знайти річ</a></p>
</body>
</html>`;
}

// Опис однієї речі; photoUrl === undefined означає «посилання на фото не показувати»
function itemPage(title, item) {
  let photo = '';
  if (item.photoUrl !== undefined) {
    photo = item.photoUrl
      ? `  <p>Фото: <a href="${escapeHtml(item.photoUrl)}">${escapeHtml(item.photoUrl)}</a></p>
  <p><img src="${escapeHtml(item.photoUrl)}" alt="Фото" width="300"></p>`
      : '  <p>Фото: ще не завантажене</p>';
  }
  return page(title, `  <table border="1" cellpadding="4">
    <tr><th>ID</th><td>${item.id}</td></tr>
    <tr><th>Назва</th><td>${escapeHtml(item.name)}</td></tr>
    <tr><th>Опис</th><td>${escapeHtml(item.description)}</td></tr>
  </table>
${photo}
  <p>JSON: <a href="/items/${item.id}">/items/${item.id}</a></p>`);
}

function errorPage(status, message) {
  return page(`Помилка ${status}`, `  <p>${escapeHtml(message)}</p>`);
}

module.exports = { escapeHtml, itemPage, errorPage };