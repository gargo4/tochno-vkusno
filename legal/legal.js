(function(){
  var L = window.LEGAL || {};
  document.querySelectorAll('[data-opt]').forEach(function(el){
    var k = el.getAttribute('data-opt'); if (!(L[k] || '').trim()) el.remove();
  });
  var RU = {name:'ФИО или название', inn:'ИНН', ogrnip:'ОГРНИП', address:'адрес', email:'почта', phone:'телефон', date:'дата', term:'срок'};
  document.querySelectorAll('[data-k]').forEach(function(el){
    var k = el.getAttribute('data-k'), v = (L[k] || '').trim();
    if (v) el.textContent = v; else { el.textContent = '[' + (RU[k] || k) + ']'; el.className = 'lg-ph'; }
  });
  document.querySelectorAll('[data-opt]').forEach(function(el){
    var k = el.getAttribute('data-opt'); if (!(L[k] || '').trim()) el.remove();
  });
  var u = document.querySelectorAll('[data-site]');
  u.forEach(function(el){ el.textContent = location.host; });
})();
