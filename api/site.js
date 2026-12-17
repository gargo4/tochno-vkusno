const { send, loadSite } = require('./_lib');

// Публичные данные витрины: товары и баннеры
module.exports = async function (req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    const site = await loadSite();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');            // браузер всегда спрашивает свежее
    res.setHeader('CDN-Cache-Control', 'max-age=10, stale-while-revalidate=30');   // сервер Vercel держит копию 10 секунд
    res.end(JSON.stringify(site));
  } catch (e) {
    send(res, 500, { error: 'load_failed', reason: String(e && e.message || e).slice(0, 200) });
  }
};
