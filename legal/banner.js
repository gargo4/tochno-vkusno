(function(){
  try { if (localStorage.getItem('legal_ok_v2')) return; } catch (e) {}
  var css = '.lgb-bg{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.5);opacity:0;transition:opacity .35s;display:flex;align-items:center;justify-content:center;padding:20px}.lgb-bg.on{opacity:1}'
    + '.lgb{position:relative;width:100%;max-width:440px;'
    + 'background:#fffaf4;color:#2b1710;border:1px solid rgba(90,51,34,.12);border-radius:20px;padding:16px 16px 14px;box-shadow:0 18px 40px rgba(0,0,0,.35);'
    + 'font:14px/1.45 Manrope,system-ui,sans-serif;transform:scale(.92);transition:transform .35s cubic-bezier(.22,.7,.2,1)}'
    + '.lgb-bg.on .lgb{transform:none}.lgb-h{display:block;font-size:15.5px;margin-bottom:6px}.lgb p{margin:0 0 12px}.lgb a{color:inherit;text-decoration:underline;text-underline-offset:2px}'
    + '.lgb button{display:block;width:100%;min-height:46px;border:0;border-radius:23px;background:#5f6b3a;color:#fff;font:700 15px Manrope,system-ui,sans-serif;cursor:pointer}'
    + '.lgb button:active{transform:scale(.97)}@media (prefers-reduced-motion:reduce){.lgb,.lgb-bg{transition:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bg = document.createElement('div'); bg.className = 'lgb-bg';
  var b = document.createElement('div'); b.className = 'lgb'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'Обработка персональных данных'); bg.appendChild(b);
  b.innerHTML = '<b class="lgb-h">Обработка персональных данных</b><p>Под персональными данными здесь понимаются только данные вашего заказа: имя, адрес доставки и номер телефона, с которого вы отправляете заказ в WhatsApp. Они нужны, чтобы принять и доставить заказ, сайт их не хранит. Подробнее — в <a href="/privacy.html">политике конфиденциальности</a>.</p><button type="button">Принять</button>';
  document.body.appendChild(bg);
  setTimeout(function(){ bg.classList.add('on'); b.querySelector('button').focus(); }, 1600);
  b.querySelector('button').onclick = function(){
    try { localStorage.setItem('legal_ok_v2', '1'); } catch (e) {}
    bg.classList.remove('on'); setTimeout(function(){ bg.remove(); }, 400);
  };
})();
