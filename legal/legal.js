(function(){
  var L = window.LEGAL || {};
  var RU = {name:'ФИО или название', inn:'ИНН', ogrnip:'ОГРНИП', address:'адрес', email:'почта', phone:'телефон', date:'дата', term:'срок'};
  document.querySelectorAll('[data-k]').forEach(function(el){
    var k = el.getAttribute('data-k'), v = (L[k] || '').trim();
    if (v) el.textContent = v; else { el.textContent = '[' + (RU[k] || k) + ']'; el.className = 'lg-ph'; }
  });
  var u = document.querySelectorAll('[data-site]');
  u.forEach(function(el){ el.textContent = location.host; });
})();
