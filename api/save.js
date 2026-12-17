const { send, readJson, isAdmin, loadSite, saveSite, cleanProduct, cleanCategory, cleanBanner, dropUnused } = require('./_lib');

// Сохраняет разделы, товары и/или баннеры. Что не прислали — остаётся как было.
module.exports = async function (req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  if (!isAdmin(req)) return send(res, 401, { error: 'unauthorized' });
  try {
    const body = await readJson(req, 400 * 1024);
    const before = await loadSite();
    const next = { categories: before.categories, products: before.products, banners: before.banners };

    if (body.categories !== undefined) {
      if (!Array.isArray(body.categories) || !body.categories.length || body.categories.length > 30) return send(res, 400, { error: 'bad_categories' });
      const seenC = {};
      next.categories = [];
      for (const c of body.categories) {
        const k = cleanCategory(c);
        if (!k) return send(res, 400, { error: 'bad_category' });
        while (seenC[k.id]) k.id += 'x';
        seenC[k.id] = 1;
        next.categories.push(k);
      }
    }
    const catIds = next.categories.map(function (c) { return c.id; });
    const srcProducts = body.products !== undefined ? body.products : next.products;

    {
      if (!Array.isArray(srcProducts) || srcProducts.length > 300) return send(res, 400, { error: 'bad_products' });
      const seen = {};
      next.products = [];
      for (const p of srcProducts) {
        const c = cleanProduct(p, catIds);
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
    send(res, 200, { ok: true, categories: next.categories, products: next.products, banners: next.banners });
  } catch (e) {
    send(res, e.http || 500, { error: e.message || 'save_failed' });
  }
};
