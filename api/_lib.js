// Общие функции для API. Файлы с «_» в начале Vercel не публикует как адреса.
const crypto = require('crypto');
const { put, list, del } = require('@vercel/blob');

const KEY = 'data/site.json';
const BADGES = ['', 'Хит', 'Новинка'];

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) { const e = new Error('too_big'); e.http = 413; throw e; }
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

async function readJson(req, limit) {
  const buf = await readBody(req, limit || 400 * 1024);
  try { return JSON.parse(buf.toString('utf8') || '{}'); }
  catch (e) { const err = new Error('bad_json'); err.http = 400; throw err; }
}

// ---- вход по паролю владельца ----
function secret() { return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || ''; }
function sign(payload) { return crypto.createHmac('sha256', secret()).update(payload).digest('base64url'); }
function sha(s) { return crypto.createHash('sha256').update(String(s)).digest(); }

function passwordOk(pw) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  return crypto.timingSafeEqual(sha(pw), sha(real));
}

function makeToken() {
  const exp = String(Date.now() + 12 * 3600 * 1000);
  return exp + '.' + sign(exp);
}

function isAdmin(req) {
  if (!secret()) return false;
  const h = req.headers['authorization'] || '';
  const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  const parts = t.split('.');
  if (parts.length !== 2) return false;
  const a = Buffer.from(parts[1]), b = Buffer.from(sign(parts[0]));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  return Number(parts[0]) > Date.now();
}

// ---- данные сайта: товары и баннеры ----
// Пока владелица ничего не сохранила, показываем стартовый набор из data/seed.json.
function seed() { return JSON.parse(JSON.stringify(require('../data/seed.json'))); }

async function loadSite() {
  const { blobs } = await list({ prefix: KEY, limit: 5 });
  const b = blobs.find(function (x) { return x.pathname === KEY; });
  if (!b) return seed();
  const r = await fetch(b.url + (b.url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('blob_read_' + r.status);
  const d = await r.json();
  return {
    categories: Array.isArray(d.categories) && d.categories.length ? d.categories : seed().categories,
    products: Array.isArray(d.products) ? d.products : [],
    banners: Array.isArray(d.banners) ? d.banners : []
  };
}

async function saveSite(site) {
  await put(KEY, JSON.stringify({ categories: site.categories, products: site.products, banners: site.banners, updated: new Date().toISOString() }), {
    access: 'public',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60
  });
}

function str(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }
function cleanImg(u) {
  u = str(u, 600);
  return /^https:\/\//.test(u) || /^http:\/\/localhost[:/]/.test(u) || /^\/img\/[\w.-]+$/.test(u) ? u : '';
}

function cleanProduct(p, catIds) {
  if (!p || typeof p !== 'object') return null;
  const name = str(p.name, 80);
  const price = Math.round(Number(p.price));
  if (!name || !isFinite(price) || price < 0 || price > 10000000) return null;
  const id = str(p.id, 40).replace(/[^a-zA-Z0-9_-]/g, '') || crypto.randomBytes(5).toString('hex');
  return {
    id: id,
    name: name,
    cat: catIds.indexOf(p.cat) >= 0 ? p.cat : catIds[0],
    price: price,
    from: !!p.from,
    badge: BADGES.indexOf(p.badge) >= 0 ? p.badge : '',
    desc: str(p.desc, 300),
    weight: str(p.weight, 20),
    img: cleanImg(p.img),
    inStock: p.inStock !== false
  };
}

function cleanCategory(c) {
  if (!c || typeof c !== 'object') return null;
  const name = str(c.name, 40);
  if (!name) return null;
  const id = str(c.id, 40).replace(/[^a-zA-Z0-9_-]/g, '') || 'c' + crypto.randomBytes(4).toString('hex');
  return { id: id === 'all' ? 'c-all' : id, name: name, icon: str(c.icon, 8) || '✦' };
}

function cleanBanner(b) {
  if (!b || typeof b !== 'object') return null;
  const title = str(b.title, 60);
  if (!title) return null;
  return {
    label: str(b.label, 30),
    title: title,
    text: str(b.text, 120),
    burst: str(b.burst, 10),
    img: cleanImg(b.img),
    product: str(b.product, 40).replace(/[^a-zA-Z0-9_-]/g, '')
  };
}

function isBlobUrl(u) { return /blob\.vercel-storage\.com|^http:\/\/localhost[:/]/.test(u || ''); }

// Удаляем из хранилища фото, которые больше нигде не используются
async function dropUnused(before, after) {
  const keep = {};
  const all = function (s) { return s.products.map(function (p) { return p.img; }).concat(s.banners.map(function (b) { return b.img; })); };
  all(after).forEach(function (u) { if (u) keep[u] = 1; });
  const stale = all(before).filter(function (u) { return u && !keep[u] && isBlobUrl(u); });
  if (stale.length) { try { await del(stale); } catch (e) { /* не страшно */ } }
}

module.exports = { send, readBody, readJson, passwordOk, makeToken, isAdmin, loadSite, saveSite, cleanProduct, cleanCategory, cleanBanner, dropUnused, put };
