(function(){
  var params=new URLSearchParams(location.search);
  if(params.get('unlock')==='all') localStorage.setItem('advent_preview','1');
  if(params.get('unlock')==='off') localStorage.removeItem('advent_preview');
  var preview=localStorage.getItem('advent_preview')==='1';
  var now=new Date();
  function unlocked(n){ if(preview) return true; return now.getFullYear()>2026 || (now.getFullYear()===2026 && now.getMonth()===11 && now.getDate()>=n); }
  var byDay={}; DAYS.forEach(function(d){byDay[d.day]=d;});
  var grid=document.getElementById('grid');
  for(var n=1;n<=24;n++){
    var d=byDay[n], open=unlocked(n)&&d;
    var el=document.createElement(open?'a':'div');
    el.className='door '+(open?'open':'locked');
    if(open) el.href='game.html?day='+n;
    el.innerHTML='<span class="n">'+n+'</span><span class="t">'+(open?d.title:(d?'locked':'soon'))+'</span>';
    grid.appendChild(el);
  }
  // Admin link only when running locally (the admin needs admin_server.py).
  if(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) document.getElementById('admin').hidden=false;
  document.getElementById('mode').innerHTML=preview?'Preview mode: all doors open. <a href="?unlock=off">Turn off</a>':'<a href="?unlock=all">Preview all doors</a>';
})();
