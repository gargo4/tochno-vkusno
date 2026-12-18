(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var categories = [];
  var EMOJI = ['🎂', '🍰', '🧁', '🍫', '🍓', '🥧', '🍪', '🍩', '🍮', '🥐', '🍬', '🍭', '🎁', '🥂', '🥛', '☕', '🍦', '🍯', '🌸', '✨'];
  function catName(id) { var c = categories.filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; }
  var token = '', products = [], cEditing = -1, banners = [], editing = null, bEditing = -1, photo = '', bPhoto = '', busy = false;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rub(n) { return Number(n).toLocaleString('ru-RU') + ' ₽'; }
  function toast(t, bad) { var el = $('toast'); el.textContent = t; el.className = 'toast' + (bad ? ' bad' : ''); el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, 2600); }
  function show(el, txt) { el.textContent = txt; el.hidden = !txt; }

  function api(path, opts) {
    opts = opts || {}; opts.headers = opts.headers || {};
    if (token) opts.headers.Authorization = 'Bearer ' + token;
    return fetch(path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && token) logout(true);
        if (!r.ok) { var e = new Error(d.error || ('http_' + r.status)); e.status = r.status; throw e; }
        return d;
      });
    });
  }

  /* ---- вход ---- */
  function setToken(t) { token = t; try { t ? sessionStorage.setItem('tv_adm', t) : sessionStorage.removeItem('tv_adm'); } catch (e) {} }
  function logout(expired) {
    setToken(''); $('app').hidden = true; $('gate').hidden = false; $('pw').value = '';
    show($('gateErr'), expired === true ? 'Сессия закончилась. Войдите снова.' : '');
  }
  function login() {
    var pw = $('pw').value; if (!pw) return;
    $('pwGo').disabled = true; show($('gateErr'), '');
    api('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) })
      .then(function (d) { setToken(d.token); open(); })
      .catch(function (e) {
        show($('gateErr'), e.message === 'wrong_password' ? 'Неверный пароль.' : e.message === 'no_password_set' ? 'Пароль ещё не задан на сервере.' : 'Нет связи. Попробуйте ещё раз.');
        $('pw').value = '';
      })
      .then(function () { $('pwGo').disabled = false; });
  }
  $('pwGo').addEventListener('click', login);
  $('pw').addEventListener('keydown', function (e) { if (e.key === 'Enter') login(); });
  $('logout').addEventListener('click', function () { logout(); });

  function open() {
    $('gate').hidden = true; $('app').hidden = false;
    $('list').innerHTML = '<p class="empty">Загружаем…</p>';
    api('/api/site?t=' + Date.now(), { cache: 'no-store' })
      .then(function (d) { categories = d.categories || []; products = d.products || []; banners = d.banners || []; draw(); cDraw(); bDraw(); })
      .catch(function () { $('list').innerHTML = '<p class="empty">Не получилось загрузить. Обновите страницу.</p>'; });
  }

  $('tabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tab]'); if (!b) return;
    [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); });
    $('tabProd').hidden = b.dataset.tab !== 'prod'; $('tabCat').hidden = b.dataset.tab !== 'cat'; $('tabBan').hidden = b.dataset.tab !== 'ban';
  });

  /* ---- сохранение ---- */
  function persist(body, okText, sheet) {
    if (busy) return; busy = true;
    api('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (d) { categories = d.categories; products = d.products; banners = d.banners; draw(); cDraw(); bDraw(); if (sheet) closeSheet(sheet); toast(okText); })
      .catch(function (e) { if (e.status !== 401) toast('Не сохранилось. Проверьте интернет и повторите.', true); })
      .then(function () { busy = false; });
  }

  /* ---- фото: выбор, обрезка, загрузка ---- */
  function pickPhoto(src, revoke, ratio, out, prevEl, errEl, done) {
    return window.cropImage(src, { ratio: ratio, out: out }).then(function (blob) {
      if (revoke) URL.revokeObjectURL(src);
      if (!blob) return;
      show(errEl, ''); prevEl.textContent = 'Загрузка…';
      return api('/api/upload', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: blob })
        .then(function (d) { done(d.url); })
        .catch(function () { done(null); show(errEl, 'Фото не загрузилось. Попробуйте ещё раз.'); });
    }, function () {
      if (revoke) URL.revokeObjectURL(src);
      show(errEl, 'Не получилось открыть фото. Попробуйте другое.');
    });
  }
  function setPrev(el, btn, url) { el.innerHTML = url ? '<img src="' + esc(url) + '" alt="">' : 'Нет фото'; $(btn).hidden = !url; }

  /* ---- десерты ---- */
  function draw() {
    if (!products.length) { $('list').innerHTML = '<p class="empty">Пока нет десертов. Нажмите «Добавить десерт».</p>'; return; }
    $('list').innerHTML = products.map(function (p, i) {
      return '<div class="arow' + (p.inStock ? '' : ' out') + '" data-i="' + i + '">' +
        '<div class="th">' + (p.img ? '<img src="' + esc(p.img) + '" alt="" loading="lazy">' : 'Нет фото') + '</div>' +
        '<div class="info"><b>' + esc(p.name) + '</b><span>' + esc(catName(p.cat)) + ' · ' + (p.from ? 'от ' : '') + rub(p.price) + (p.weight ? ' · ' + esc(p.weight) : '') + '</span>' +
        (p.badge ? '<em>' + esc(p.badge) + '</em>' : '') + (p.inStock ? '' : '<span>Нет в наличии</span>') + '</div>' +
        '<div class="acts"><button type="button" data-a="edit">Изменить</button><button type="button" class="del" data-a="del">Убрать</button></div></div>';
    }).join('');
  }
  $('list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var p = products[+b.closest('[data-i]').dataset.i]; if (!p) return;
    if (b.dataset.a === 'edit') return openForm(p);
    if (confirm('Убрать «' + p.name + '» с сайта?')) persist({ products: products.filter(function (x) { return x !== p; }) }, 'Десерт убран');
  });

  function openForm(p) {
    editing = p || null; photo = p ? p.img : '';
    $('sheetTitle').textContent = p ? 'Изменить десерт' : 'Новый десерт';
    $('fCat').innerHTML = categories.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.icon + ' ' + c.name) + '</option>'; }).join('');
    $('fName').value = p ? p.name : ''; $('fCat').value = p ? p.cat : (categories[0] ? categories[0].id : ''); $('fBadge').value = p ? p.badge : '';
    $('fPrice').value = p ? p.price : ''; $('fWeight').value = p && p.weight ? p.weight : ''; $('fFrom').checked = !!(p && p.from);
    $('fDesc').value = p ? p.desc : ''; $('fStock').checked = p ? p.inStock : true;
    setPrev($('prev'), 'recrop', photo); show($('formErr'), '');
    openSheet($('sheet'));
  }
  $('addBtn').addEventListener('click', function () { openForm(null); });
  function prodPhoto(src, revoke) {
    $('save').disabled = true;
    pickPhoto(src, revoke, 1, 1000, $('prev'), $('formErr'), function (url) { if (url) photo = url; setPrev($('prev'), 'recrop', photo); })
      .then(function () { $('save').disabled = false; });
  }
  $('file').addEventListener('change', function () { var f = this.files && this.files[0]; this.value = ''; if (f) prodPhoto(URL.createObjectURL(f), true); });
  $('recrop').addEventListener('click', function () { if (photo) prodPhoto(photo, false); });

  $('save').addEventListener('click', function () {
    var name = $('fName').value.trim(), price = Math.round(Number($('fPrice').value));
    if (!name) return show($('formErr'), 'Напишите название.');
    if ($('fPrice').value === '' || !isFinite(price) || price < 0) return show($('formErr'), 'Укажите цену числом.');
    var item = { id: editing ? editing.id : '', name: name, cat: $('fCat').value, badge: $('fBadge').value, price: price,
      from: $('fFrom').checked, weight: $('fWeight').value.trim(), desc: $('fDesc').value.trim(), img: photo, inStock: $('fStock').checked };
    var next = editing ? products.map(function (p) { return p === editing ? item : p; }) : [item].concat(products);
    persist({ products: next }, editing ? 'Сохранено' : 'Десерт добавлен', $('sheet'));
  });

  /* ---- разделы ---- */
  function cCount(id) { return products.filter(function (p) { return p.cat === id; }).length; }
  function cDraw() {
    $('cList').innerHTML = categories.map(function (c, i) {
      var n = cCount(c.id);
      return '<div class="arow" data-i="' + i + '">' +
        '<div class="th emo">' + esc(c.icon) + '</div>' +
        '<div class="info"><b>' + esc(c.name) + '</b><span>' + (n ? n + ' шт. на сайте' : 'Пусто — на сайте не видно') + '</span></div>' +
        '<div class="acts"><div class="mv"><button type="button" data-a="up" aria-label="Выше"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" data-a="down" aria-label="Ниже"' + (i < categories.length - 1 ? '' : ' disabled') + '>↓</button></div>' +
        '<button type="button" data-a="edit">Изменить</button><button type="button" class="del" data-a="del">Убрать</button></div></div>';
    }).join('');
  }
  $('cList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var i = +b.closest('[data-i]').dataset.i, a = b.dataset.a, next = categories.slice(), c = categories[i];
    if (a === 'edit') return cOpen(i);
    if (a === 'del') {
      var n = cCount(c.id);
      if (n) return toast('Сначала перенесите или уберите десерты из раздела (' + n + ' шт.)', true);
      if (categories.length < 2) return toast('Нужен хотя бы один раздел', true);
      if (!confirm('Убрать раздел «' + c.name + '»?')) return;
      next.splice(i, 1); return persist({ categories: next }, 'Раздел убран');
    }
    var j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= next.length) return;
    next[i] = next[j]; next[j] = c;
    persist({ categories: next }, 'Порядок изменён');
  });
  $('cEmo').innerHTML = EMOJI.map(function (e) { return '<button type="button" data-e="' + e + '">' + e + '</button>'; }).join('');
  function pickEmo(e) { $('cIcon').value = e; [].forEach.call($('cEmo').children, function (x) { x.classList.toggle('on', x.dataset.e === e); }); }
  $('cEmo').addEventListener('click', function (e) { var b = e.target.closest('[data-e]'); if (b) pickEmo(b.dataset.e); });
  $('cIcon').addEventListener('input', function () { pickEmo(this.value.trim()); });
  function cOpen(i) {
    cEditing = i; var c = i >= 0 ? categories[i] : null;
    $('cTitle').textContent = c ? 'Изменить раздел' : 'Новый раздел';
    $('cName').value = c ? c.name : ''; pickEmo(c ? c.icon : '🍰'); show($('cErr'), '');
    openSheet($('cSheet'));
  }
  $('addCat').addEventListener('click', function () { cOpen(-1); });
  $('cSave').addEventListener('click', function () {
    var name = $('cName').value.trim();
    if (!name) return show($('cErr'), 'Напишите название.');
    var item = { id: cEditing >= 0 ? categories[cEditing].id : '', name: name, icon: $('cIcon').value.trim() || '✦' };
    var next = categories.slice(); if (cEditing >= 0) next[cEditing] = item; else next.push(item);
    persist({ categories: next }, cEditing >= 0 ? 'Сохранено' : 'Раздел добавлен', $('cSheet'));
  });

  /* ---- баннеры ---- */
  function bDraw() {
    $('addBan').hidden = banners.length >= 5;
    if (!banners.length) { $('bList').innerHTML = '<p class="empty">Баннеров нет — верх сайта будет без слайдов.</p>'; return; }
    $('bList').innerHTML = banners.map(function (b, i) {
      return '<div class="arow" data-i="' + i + '">' +
        '<div class="th wide">' + (b.img ? '<img src="' + esc(b.img) + '" alt="" loading="lazy">' : 'Нет фото') + '</div>' +
        '<div class="info"><b>' + esc(b.title) + '</b><span>' + esc(b.label || '') + '</span></div>' +
        '<div class="acts"><div class="mv"><button type="button" data-a="up" aria-label="Выше"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" data-a="down" aria-label="Ниже"' + (i < banners.length - 1 ? '' : ' disabled') + '>↓</button></div>' +
        '<button type="button" data-a="edit">Изменить</button><button type="button" class="del" data-a="del">Убрать</button></div></div>';
    }).join('');
  }
  $('bList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b) return;
    var i = +b.closest('[data-i]').dataset.i, a = b.dataset.a, next = banners.slice();
    if (a === 'edit') return bOpen(i);
    if (a === 'del') { if (!confirm('Убрать баннер «' + banners[i].title + '»?')) return; next.splice(i, 1); return persist({ banners: next }, 'Баннер убран'); }
    var j = a === 'up' ? i - 1 : i + 1; if (j < 0 || j >= next.length) return;
    var t = next[i]; next[i] = next[j]; next[j] = t;
    persist({ banners: next }, 'Порядок изменён');
  });

  function bOpen(i) {
    bEditing = i; var b = i >= 0 ? banners[i] : null; bPhoto = b ? b.img : '';
    $('bTitle').textContent = b ? 'Изменить баннер' : 'Новый баннер';
    $('bLabel').value = b ? b.label : ''; $('bName').value = b ? b.title : ''; $('bText').value = b ? b.text : ''; $('bBurst').value = b ? b.burst : '';
    $('bProd').innerHTML = '<option value="">Без кнопки заказа (откроет WhatsApp)</option>' +
      products.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' — ' + rub(p.price) + '</option>'; }).join('');
    $('bProd').value = b && b.product ? b.product : '';
    setPrev($('bPrev'), 'bRecrop', bPhoto); show($('bErr'), '');
    openSheet($('bSheet'));
  }
  $('addBan').addEventListener('click', function () { bOpen(-1); });
  function banPhoto(src, revoke) {
    $('bSave').disabled = true;
    pickPhoto(src, revoke, 4 / 3, 1200, $('bPrev'), $('bErr'), function (url) { if (url) bPhoto = url; setPrev($('bPrev'), 'bRecrop', bPhoto); })
      .then(function () { $('bSave').disabled = false; });
  }
  $('bFile').addEventListener('change', function () { var f = this.files && this.files[0]; this.value = ''; if (f) banPhoto(URL.createObjectURL(f), true); });
  $('bRecrop').addEventListener('click', function () { if (bPhoto) banPhoto(bPhoto, false); });
  $('bProd').addEventListener('change', function () {
    var p = products.filter(function (x) { return x.id === $('bProd').value; })[0];
    if (p && !bPhoto && p.img) { bPhoto = p.img; setPrev($('bPrev'), 'bRecrop', bPhoto); }
    if (p && !$('bName').value.trim()) $('bName').value = p.name;
  });

  $('bSave').addEventListener('click', function () {
    var title = $('bName').value.trim();
    if (!title) return show($('bErr'), 'Напишите заголовок.');
    var item = { label: $('bLabel').value.trim(), title: title, text: $('bText').value.trim(), burst: $('bBurst').value.trim(), img: bPhoto, product: $('bProd').value };
    var next = banners.slice(); if (bEditing >= 0) next[bEditing] = item; else next.push(item);
    persist({ banners: next }, bEditing >= 0 ? 'Сохранено' : 'Баннер добавлен', $('bSheet'));
  });

  /* ---- окна ---- */
  function openSheet(el) { el.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeSheet(el) { el.hidden = true; document.body.style.overflow = ''; }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-close]')) closeSheet(e.target.closest('.sheet'));
    else if (e.target.classList && e.target.classList.contains('sheet')) closeSheet(e.target);
  });

  try { var t = sessionStorage.getItem('tv_adm'); if (t) { token = t; open(); } } catch (e) {}
})();
