/* Точно Вкусно — витрина десертов. Товары и баннеры приходят из /api/site (их меняют в /admin/). Заказ уходит в WhatsApp готовым текстом. */
const WA = '79389096222';
const ALL = { id: 'all', name: 'Все', icon: '✦' };
let CATS = [ALL]; // разделы приходят из админки
const OCC = [['🎂', 'День рождения'], ['💍', 'Свадьба'], ['🧸', 'Детский'], ['🤍', 'Просто так']];
const FILLS = [['Шоколадная', '#5a3322'], ['Клубника-сливки', '#e7889a'], ['Фисташка-малина', '#9bb06a'], ['Красный бархат', '#a3273a'], ['Медовая', '#d9a54a']];
const KG = 2200;

const $ = (id) => document.getElementById(id);
const rub = (n) => n.toLocaleString('ru-RU') + ' ₽';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let ITEMS = [], SLIDES = [], byId = {};
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('tv_' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('tv_' + k, JSON.stringify(v)); } catch (e) {} } };

let cat = 'all', q = '', favOnly = false;
const cart = store.get('cart', {});
const fav = new Set(store.get('fav', []));
const waLink = (t) => 'https://wa.me/' + WA + (t ? '?text=' + encodeURIComponent(t) : '');
$('topWa').href = waLink('Здравствуйте! Хочу узнать про десерты.');
$('cWa').href = waLink('Здравствуйте!');

/* hero */
let si = 0, timer;
function hero() {
  $('hero').hidden = !SLIDES.length;
  $('slides').innerHTML = SLIDES.map((s) => {
    const it = byId[s.product];
    const cta = it && it.inStock ? `<button class="cta" data-add="${it.id}">Заказать за ${rub(it.price)} →</button>`
      : `<a class="cta" href="${waLink('Здравствуйте! Хочу узнать про «' + s.title + '».')}" target="_blank" rel="noopener">Написать в WhatsApp →</a>`;
    return `<div class="slide"><div class="ph">${s.img ? `<img src="${esc(s.img)}" alt="">` : ''}</div>${s.burst ? `<div class="burst">${esc(s.burst)}</div>` : ''}
  <div class="tx">${s.label ? `<span class="label">✦ ${esc(s.label)}</span>` : ''}<h1>${esc(s.title)}</h1>${s.text ? `<p>${esc(s.text)}</p>` : ''}${cta}</div></div>`;
  }).join('');
  $('dots').innerHTML = SLIDES.length > 1 ? SLIDES.map((_, i) => `<button aria-label="Слайд ${i + 1}" data-i="${i}"></button>`).join('') : '';
  if (SLIDES.length) go(0);
}
function go(i) {
  si = (i + SLIDES.length) % SLIDES.length;
  $('slides').style.transform = `translateX(-${si * 100}%)`;
  [...$('dots').children].forEach((d, k) => d.classList.toggle('on', k === si));
  clearInterval(timer); if (SLIDES.length > 1) timer = setInterval(() => go(si + 1), 5000);
}
$('dots').onclick = (e) => { if (e.target.dataset.i) go(+e.target.dataset.i); };
let tx0 = null;
$('hero').addEventListener('touchstart', (e) => { tx0 = e.touches[0].clientX; }, { passive: true });
$('hero').addEventListener('touchend', (e) => { if (tx0 === null) return; const d = e.changedTouches[0].clientX - tx0; if (Math.abs(d) > 40 && SLIDES.length > 1) go(si + (d < 0 ? 1 : -1)); tx0 = null; });

/* chips + grid */
const count = (c) => c === 'all' ? ITEMS.length : ITEMS.filter((i) => i.cat === c).length;
function chips() {
  $('chips').innerHTML = CATS.filter((c) => c.id === 'all' || c.id === cat || count(c.id) > 0).map((c) => `<button class="chip${c.id === cat && !favOnly ? ' on' : ''}" data-c="${c.id}"><span>${c.icon}</span>${c.name} <small>${count(c.id)}</small></button>`).join('');
}
function ctl(it) {
  if (!it.inStock) return '';
  const n = cart[it.id] || 0;
  return n ? `<div class="qty"><button data-dec="${it.id}" aria-label="Меньше">−</button><b>${n}</b><button data-add="${it.id}" aria-label="Больше">+</button></div>`
    : `<button class="add" data-add="${it.id}" aria-label="В корзину">+</button>`;
}
function card(it) {
  return `<article class="card${it.inStock ? '' : ' off'}"><div class="pic" data-open="${it.id}"><img src="${esc(it.img)}" alt="${esc(it.name)}" loading="lazy" onload="this.classList.add('ok')">
  ${it.badge ? `<span class="badge${it.badge === 'Новинка' ? ' olive' : ''}">${esc(it.badge)}</span>` : ''}${it.inStock ? '' : '<span class="out">Нет в наличии</span>'}
  <button class="heart${fav.has(it.id) ? ' on' : ''}" data-fav="${it.id}" aria-label="В избранное"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button></div>
  <div class="body"><h3>${esc(it.name)}</h3>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}
  <div class="row"><span class="price">${it.from ? '<small>от </small>' : ''}${rub(it.price)}${it.weight ? `<span class="w">· ${esc(it.weight)}</span>` : ''}</span><span data-ctl="${it.id}">${ctl(it)}</span></div></div></article>`;
}
function render(anim) {
  const t = q.trim().toLowerCase();
  let list = ITEMS.filter((i) => (favOnly ? fav.has(i.id) : cat === 'all' || i.cat === cat) && (!t || i.name.toLowerCase().includes(t)));
  const g = $('grid');
  g.innerHTML = list.length ? list.map(card).join('') : `<p class="none">${favOnly ? 'Нажмите ♡ на десерте, и он появится здесь.' : 'Ничего не нашлось.'}</p>`;
  $('secTitle').lastChild.textContent = favOnly ? 'Избранное' : t ? 'Поиск' : (cat === 'all' ? 'Все десерты' : (CATS.find((c) => c.id === cat) || ALL).name);
  if (anim) { g.classList.remove('swap'); void g.offsetWidth; g.classList.add('swap'); }
  g.querySelectorAll('img').forEach((im) => { if (im.complete) im.classList.add('ok'); });
}
$('chips').onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; favOnly = false; chips(); render(1); };
$('q').oninput = (e) => { q = e.target.value; render(0); };

/* cart */
function save() { store.set('cart', cart); }
function setQty(id, n) {
  if (n > 0) cart[id] = n; else delete cart[id];
  save(); update();
  document.querySelectorAll(`[data-ctl="${id}"]`).forEach((el) => { el.innerHTML = ctl(byId[id]); });
}
function totals() { let n = 0, s = 0; for (const id in cart) { n += cart[id]; s += cart[id] * byId[id].price; } return { n, s }; }
function update() {
  const { n, s } = totals();
  $('bar').hidden = !n; $('barN').textContent = n + ' шт.'; $('barSum').textContent = rub(s);
  const b = $('tabN'); b.hidden = !n; if (b.textContent != n) { b.textContent = n; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  $('total').textContent = rub(s);
  if (!$('cart').hidden) cartList();
}
function cartList() {
  const ids = Object.keys(cart);
  $('cartEmpty').hidden = !!ids.length; $('cartForm').hidden = !ids.length;
  $('cartList').innerHTML = ids.map((id) => { const it = byId[id]; return `<li><img src="${esc(it.img)}" alt=""><div class="ci"><b>${esc(it.name)}</b><span>${rub(it.price)} × ${cart[id]}</span></div><span data-ctl="${id}">${ctl(it)}</span></li>`; }).join('');
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-add]'); if (a) { setQty(a.dataset.add, (cart[a.dataset.add] || 0) + 1); return; }
  const d = e.target.closest('[data-dec]'); if (d) { setQty(d.dataset.dec, (cart[d.dataset.dec] || 0) - 1); return; }
  const f = e.target.closest('[data-fav]'); if (f) { const id = f.dataset.fav; fav.has(id) ? fav.delete(id) : fav.add(id); store.set('fav', [...fav]); f.classList.toggle('on'); if (favOnly) render(0); return; }
  const o = e.target.closest('[data-open]'); if (o) { openPv(o.dataset.open); return; }
  if (e.target.closest('[data-close]')) { closeSheet(e.target.closest('.sheet')); }
});

/* sheets */
function openSheet(el) { el.hidden = false; document.documentElement.classList.add('lock'); requestAnimationFrame(() => el.classList.add('open')); }
function closeSheet(el) {
  el.classList.remove('open');
  setTimeout(() => { el.hidden = true; if (!document.querySelector('.sheet.open')) document.documentElement.classList.remove('lock'); }, 380);
}
/* поле ввода не прячется под клавиатурой */
document.addEventListener('focusin', (e) => {
  if (e.target.closest && e.target.closest('.sheet-in') && /INPUT|TEXTAREA/.test(e.target.tagName)) setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300);
});
function openPv(id) {
  const it = byId[id];
  $('pvIn').innerHTML = `<button class="x" data-close aria-label="Закрыть">×</button><img class="big" src="${esc(it.img)}" alt="${esc(it.name)}">
  <div class="pv-b"><h2>${esc(it.name)}</h2>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}<div class="row"><span class="price" style="font-size:22px">${it.from ? '<small>от </small>' : ''}${rub(it.price)}${it.weight ? `<span class="w">· ${esc(it.weight)}</span>` : ''}</span><span data-ctl="${id}">${ctl(it)}</span></div></div>`;
  openSheet($('pv'));
}
$('barGo').onclick = () => { cartList(); openSheet($('cart')); };
let get = 'pickup';
$('get').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; get = b.dataset.v; [...$('get').children].forEach((x) => x.classList.toggle('on', x === b)); $('addrF').hidden = get !== 'delivery'; };
$('send').onclick = () => {
  const lines = Object.keys(cart).map((id, i) => `${i + 1}. ${byId[id].name} × ${cart[id]} = ${rub(byId[id].price * cart[id])}`);
  const name = $('name').value.trim(), note = $('note').value.trim();
  const t = ['Здравствуйте! Хочу сделать заказ.', name ? 'Меня зовут: ' + name : null, get === 'pickup' ? 'Заберу сам(а)' : 'Нужна доставка: ' + ($('addr').value.trim() || 'адрес уточню'), '', 'Заказ:', ...lines, '', 'Итого: ' + rub(totals().s), note ? 'Пожелания: ' + note : null, '', 'Спасибо!'].filter((x) => x !== null).join('\n');
  window.open(waLink(t), '_blank');
};

/* builder */
let occ = OCC[0][1], fill = FILLS[0][0], w = 2;
$('occ').innerHTML = OCC.map(([i, n], k) => `<button type="button" class="opt${k ? '' : ' on'}" data-o="${n}"><span>${i}</span>${n}</button>`).join('');
$('fills').innerHTML = FILLS.map(([n, c], k) => `<button type="button" class="fill${k ? '' : ' on'}" data-f="${n}"><i style="background:${c}"></i>${n}</button>`).join('');
const pick = (box, sel, el) => [...box.children].forEach((x) => x.classList.toggle('on', x === el));
$('occ').onclick = (e) => { const b = e.target.closest('[data-o]'); if (!b) return; occ = b.dataset.o; pick($('occ'), 0, b); steps(); };
$('fills').onclick = (e) => { const b = e.target.closest('[data-f]'); if (!b) return; fill = b.dataset.f; pick($('fills'), 0, b); steps(); };
function setW(v) { w = Math.min(6, Math.max(1, v)); $('wr').value = w; $('wv').textContent = String(w).replace('.', ','); const g = Math.round(w * 4); $('wp').textContent = `≈ ${g}–${g + 2} гостей`; $('est').textContent = 'от ' + rub(Math.round(w * KG / 100) * 100); steps(); }
document.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => setW(w + 0.5 * +b.dataset.w); });
$('wr').oninput = (e) => setW(+e.target.value);
$('txt').oninput = steps; $('date').onchange = steps;
const d0 = new Date(Date.now() + 2 * 864e5); $('date').min = d0.toISOString().slice(0, 10);
function steps() { const done = [1, 1, 1, $('txt').value.trim() || $('date').value ? 1 : 0]; [...$('steps').children].forEach((s, i) => s.classList.toggle('on', !!done[i])); }
$('bSend').onclick = () => {
  const dt = $('date').value ? new Date($('date').value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : 'уточню';
  const t = ['Здравствуйте! Хочу заказать торт.', 'Повод: ' + occ, 'Вес: ' + String(w).replace('.', ',') + ' кг', 'Начинка: ' + fill, 'Надпись: ' + ($('txt').value.trim() || 'без надписи'), 'Дата: ' + dt, 'Ориентир по цене: ' + $('est').textContent, '', 'Подскажите, пожалуйста, точную стоимость. Спасибо!'].join('\n');
  window.open(waLink(t), '_blank');
};
setW(2);

/* tabbar */
$('tabbar').onclick = (e) => {
  const a = e.target.closest('a'); if (!a) return;
  const t = a.dataset.t;
  if (t === 'cart') { e.preventDefault(); cartList(); openSheet($('cart')); return; }
  if (t === 'fav') { e.preventDefault(); favOnly = true; chips(); render(1); $('secTitle').scrollIntoView({ behavior: 'smooth' }); }
  if (t === 'top') { favOnly = false; chips(); render(1); }
  [...$('tabbar').children].forEach((x) => x.classList.toggle('on', x === a));
};

function start(d) {
  CATS = [ALL].concat((d.categories || []).filter((c) => c && c.id && c.name));
  if (!CATS.some((c) => c.id === cat)) cat = 'all';
  ITEMS = (d.products || []).filter((p) => p && p.id);
  SLIDES = (d.banners || []).filter((b) => b && b.title);
  byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
  for (const id in cart) if (!byId[id] || !byId[id].inStock) delete cart[id];
  save(); hero(); chips(); render(0); update();
}
fetch('/api/site').then((r) => r.ok ? r.json() : Promise.reject(r.status))
  .catch(() => fetch('/data/seed.json').then((r) => r.json()))
  .then(start)
  .catch(() => { $('grid').innerHTML = '<p class="none">Не получилось загрузить меню. Обновите страницу.</p>'; });

/* установка на телефон */
(() => {
  const box = $('install'), btn = $('instBtn'), hint = $('instHint');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return;
  let ev = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ev = e; box.hidden = false; });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios) box.hidden = false;
  btn.onclick = () => {
    if (ev) { ev.prompt(); ev.userChoice.finally(() => { ev = null; box.hidden = true; }); }
    else hint.hidden = !hint.hidden;
  };
  addEventListener('appinstalled', () => { box.hidden = true; });
})();
