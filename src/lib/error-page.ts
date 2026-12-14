export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>Không tải được trang</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;600&display=swap" />
    <style>
      body { font: 15px/1.5 "Be Vietnam Pro", system-ui, -apple-system, sans-serif; background: #f9fbfa; color: #16241e; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #5b6862; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #136346; color: #fff; }
      .secondary { background: #fff; color: #16241e; border-color: #d5dcd8; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Không tải được trang</h1>
      <p>Hệ thống gặp sự cố. Bạn hãy thử tải lại trang hoặc quay về trang đăng nhập.</p>
      <div class="actions">
        <button class="primary" onclick="location.reload()">Tải lại</button>
        <a class="secondary" href="/">Về trang đăng nhập</a>
      </div>
    </div>
  </body>
</html>`;
}
