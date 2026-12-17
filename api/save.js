const { send, readJson, isAdmin, loadSite, saveSite, cleanProduct, cleanBanner, dropUnused } = require('./_lib');

// Сохраняет товары и/или баннеры. Что не прислали — остаётся как было.
module.exports = async function (req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!isAdmin(req)) return send(res, 401, { error: 'unauthorized' });
  try {
    const body = await readJson(req, 400 * 1024);
    const before = await loadSite();
    const next = { products: before.products, banners: before.banners };

    if (body.products !== undefined) {
      if (!Array.isArray(body.products) || body.products.length > 300) return send(res, 400, { error: 'bad_products' });
      const seen = {};
      next.products = [];
      for (const p of body.products) {
        const c = cleanProduct(p);
        if (!c) return send(res, 400, { error: 'bad_product' });
        while (seen[c.id]) c.id += 'x';
        seen[c.id] = 1;
        next.products.push(c);
      }
    }
    if (body.banners !== undefined) {
      if (!Array.isArray(body.banners) || body.banners.length > 5) return send(res, 400, { error: 'bad_banners' });
      next.banners = [];
      for (const b of body.banners) {
        const c = cleanBanner(b);
        if (!c) return send(res, 400, { error: 'bad_banner' });
        next.banners.push(c);
      }
    }

    await saveSite(next);
    await dropUnused(before, next);
    send(res, 200, { ok: true, products: next.products, banners: next.banners });
  } catch (e) {
    send(res, e.http || 500, { error: e.message || 'save_failed' });
  }
};
