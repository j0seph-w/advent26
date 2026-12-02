// TimeGuessr: look at a photo (pinch/scroll to zoom), drop a pin where it was taken, slide to the year.
// Scores up to 5,000 for the place and 5,000 for the year. Settings come from timeguessr.fields.js.
window.startGame=function(root,data,day){
  var MAX=5000;
  var loc=String(data.location||'').split(',').map(Number);
  var ANS={lat:loc[0],lng:loc[1],year:parseInt(data.year,10)};
  var MIN_Y=parseInt(data.minYear,10)||1900,MAX_Y=parseInt(data.maxYear,10)||2026;
  var PLACE=String(data.place||'').trim(),HINT=String(data.hint||'').trim(),REVEAL=String(data.reveal||'').trim();
  var KEY='advent_timeguessr_'+(day&&day.day!=null?day.day:'x');
  var SIG=[ANS.lat,ANS.lng,ANS.year,data.image].join('|');

  if(!data.image||isNaN(ANS.lat)||isNaN(ANS.lng)||isNaN(ANS.year)){
    root.innerHTML='<div class="reveal">Setup error: this day needs a photo, a location (lat, lng) and a year.</div>';return;}

  root.innerHTML=
    (HINT?'<div class="hint">Hint: '+esc(HINT)+'</div>':'')+
    '<div class="tg-tabs" role="tablist"><button type="button" class="on" id="tg-tab-photo">📷 Photo</button><button type="button" id="tg-tab-map">📍 Map</button></div>'+
    '<div class="tg-stage">'+
      '<div class="tg-photo" id="tg-photo"><img id="tg-img" alt="Where and when was this taken?" draggable="false">'+
        '<div class="tg-zoom"><button type="button" id="tg-zin" aria-label="Zoom in">+</button><button type="button" id="tg-zout" aria-label="Zoom out">−</button></div>'+
        '<div class="tg-tip" id="tg-tip">Pinch or scroll to zoom</div></div>'+
      '<div class="tg-map" id="tg-map" hidden></div>'+
    '</div>'+
    '<div id="tg-controls">'+
      '<div class="tg-year"><button type="button" class="tg-step" id="tg-dec" aria-label="Earlier">−</button><output id="tg-yv"></output><button type="button" class="tg-step" id="tg-inc" aria-label="Later">+</button></div>'+
      '<input type="range" class="tg-slider" id="tg-slider" min="'+MIN_Y+'" max="'+MAX_Y+'" step="1" aria-label="Year">'+
      '<div class="tg-ends"><span>'+MIN_Y+'</span><span>'+MAX_Y+'</span></div>'+
      '<button type="button" class="primary tg-go" id="tg-go" disabled>Drop a pin on the map</button>'+
    '</div>'+
    '<div id="end"></div>';

  function $(id){return document.getElementById(id);}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}

  // ---------- Photo: pinch / wheel / double-tap zoom ----------
  var photo=$('tg-photo'),img=$('tg-img'),s=1,tx=0,ty=0,ptrs={},last=null;
  img.src=data.image;
  img.onerror=function(){photo.innerHTML='<div class="tg-err">Couldn’t load the photo.</div>';};
  function clamp(){var W=photo.clientWidth,H=photo.clientHeight;
    s=Math.min(6,Math.max(1,s));
    tx=Math.min(0,Math.max(W*(1-s),tx));ty=Math.min(0,Math.max(H*(1-s),ty));
    img.style.transform='translate('+tx+'px,'+ty+'px) scale('+s+')';}
  function zoomAt(px,py,f){var s2=Math.min(6,Math.max(1,s*f));tx=px-(px-tx)*(s2/s);ty=py-(py-ty)*(s2/s);s=s2;clamp();hideTip();}
  function rel(e){var r=photo.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  function hideTip(){var t=$('tg-tip');if(t)t.remove();}
  function gesture(){var ids=Object.keys(ptrs);
    if(ids.length>=2){var a=ptrs[ids[0]],b=ptrs[ids[1]];return{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),n:2};}
    if(ids.length===1){var p=ptrs[ids[0]];return{x:p.x,y:p.y,d:0,n:1};}
    return null;}
  photo.addEventListener('pointerdown',function(e){if(e.target.closest('.tg-zoom'))return;
    photo.setPointerCapture(e.pointerId);ptrs[e.pointerId]=rel(e);last=gesture();});
  photo.addEventListener('pointermove',function(e){if(!ptrs[e.pointerId])return;
    ptrs[e.pointerId]=rel(e);var g=gesture();
    if(last&&g&&g.n===last.n){
      if(g.n===2&&last.d>0)zoomAt(g.x,g.y,g.d/last.d);
      tx+=g.x-last.x;ty+=g.y-last.y;clamp();}
    last=g;});
  function up(e){delete ptrs[e.pointerId];last=gesture();}
  photo.addEventListener('pointerup',up);photo.addEventListener('pointercancel',up);
  photo.addEventListener('wheel',function(e){e.preventDefault();var p=rel(e);zoomAt(p.x,p.y,Math.exp(-e.deltaY*0.002));},{passive:false});
  photo.addEventListener('dblclick',function(e){var p=rel(e);zoomAt(p.x,p.y,s>1.5?1/s:2.5);});
  $('tg-zin').onclick=function(){zoomAt(photo.clientWidth/2,photo.clientHeight/2,1.6);};
  $('tg-zout').onclick=function(){zoomAt(photo.clientWidth/2,photo.clientHeight/2,1/1.6);};
  window.addEventListener('resize',clamp);

  // ---------- Map (Leaflet, loaded on demand) ----------
  var L=null,map=null,pin=null,mapReady=[];
  function withLeaflet(cb){
    if(window.L)return cb(window.L);
    mapReady.push(cb);if(mapReady.length>1)return;
    var css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(css);
    var js=document.createElement('script');js.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload=function(){mapReady.forEach(function(f){f(window.L);});mapReady=[];};
    js.onerror=function(){$('tg-map').innerHTML='<div class="tg-err">Couldn’t load the map. Check your connection.</div>';};
    document.body.appendChild(js);}
  function tiles(m){window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(m);}
  function pinIcon(cls){return window.L.divIcon({className:'tg-pin '+cls,iconSize:[22,22],iconAnchor:[11,22]});}
  function ensureMap(){withLeaflet(function(Lf){L=Lf;
    if(!map){map=L.map('tg-map',{worldCopyJump:true}).setView([30,0],2);tiles(map);
      map.on('click',function(e){if(done)return;var ll=e.latlng.wrap();
        if(!pin)pin=L.marker(ll,{icon:pinIcon('guess')}).addTo(map);else pin.setLatLng(ll);
        updateGo();});}
    map.invalidateSize();});}

  function show(which){var isMap=which==='map';
    $('tg-photo').hidden=isMap;$('tg-map').hidden=!isMap;
    $('tg-tab-photo').className=isMap?'':'on';$('tg-tab-map').className=isMap?'on':'';
    if(isMap)ensureMap();else clamp();}
  $('tg-tab-photo').onclick=function(){show('photo');};
  $('tg-tab-map').onclick=function(){show('map');};

  // ---------- Year slider ----------
  var slider=$('tg-slider');
  slider.value=Math.min(MAX_Y,Math.max(MIN_Y,2026));
  function yr(){$('tg-yv').textContent=slider.value;}
  slider.oninput=yr;
  $('tg-dec').onclick=function(){slider.value=+slider.value-1;yr();};
  $('tg-inc').onclick=function(){slider.value=+slider.value+1;yr();};
  yr();

  var done=false;
  function updateGo(){var b=$('tg-go');b.disabled=!pin;b.textContent=pin?'Guess':'Drop a pin on the map';}
  $('tg-go').onclick=function(){if(!pin||done)return;
    var ll=pin.getLatLng(),g={lat:ll.lat,lng:ll.lng,year:+slider.value};
    try{localStorage.setItem(KEY,JSON.stringify({sig:SIG,guess:g}));}catch(e){}
    finish(g);};

  // ---------- Scoring + results ----------
  function km(a,b){var R=6371,r=Math.PI/180,dLat=(b.lat-a.lat)*r,dLng=(b.lng-a.lng)*r;
    var h=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLng/2)*Math.sin(dLng/2);
    return 2*R*Math.asin(Math.min(1,Math.sqrt(h)));}
  function placeScore(d){return d<0.1?MAX:Math.round(MAX*Math.exp(-d/1000));}
  function yearScore(diff){return Math.round(MAX*Math.exp(-diff/7));}
  function fmtKm(d){return d<1?Math.round(d*1000)+' m':d<100?d.toFixed(1)+' km':Math.round(d).toLocaleString()+' km';}

  function finish(g){done=true;adventDone();
    var d=km(g,ANS),dy=Math.abs(g.year-ANS.year),ps=placeScore(d),ys=yearScore(dy),tot=ps+ys;
    $('tg-controls').remove();
    $('tg-tab-map').textContent='🗺️ Result';
    var verdict=tot>=9000?'Incredible!':tot>=7000?'Great guess!':tot>=4500?'Not bad!':'Tricky one!';
    $('end').innerHTML='<div class="reveal tg-res">'+
      '<div class="tg-total"><strong>'+tot.toLocaleString()+'</strong> / '+(2*MAX).toLocaleString()+'</div><div class="tg-verdict">'+verdict+'</div>'+
      '<div class="tg-rows">'+
        '<div><span>📍 '+fmtKm(d)+' away</span><b>'+ps.toLocaleString()+'</b></div>'+
        '<div><span>📅 You said '+g.year+', it was '+ANS.year+(dy?' ('+dy+' year'+(dy===1?'':'s')+' off)':' – spot on!')+'</span><b>'+ys.toLocaleString()+'</b></div>'+
      '</div>'+
      (PLACE?'<p class="tg-place">'+esc(PLACE)+'</p>':'')+
      (REVEAL?'<p>'+esc(REVEAL).replace(/\n/g,'<br>')+'</p>':'')+
    '</div>';
    show('map');
    withLeaflet(function(){
      var a=[ANS.lat,ANS.lng],b=[g.lat,g.lng];
      if(pin)pin.setLatLng(b);else pin=L.marker(b,{icon:pinIcon('guess')}).addTo(map);
      L.marker(a,{icon:pinIcon('answer')}).addTo(map);
      L.polyline([a,b],{color:'#e8b84a',weight:3,dashArray:'6 6'}).addTo(map);
      map.fitBounds(L.latLngBounds([a,b]).pad(0.3),{maxZoom:15});});
  }

  try{var saved=JSON.parse(localStorage.getItem(KEY));
    if(saved&&saved.sig===SIG&&saved.guess)finish(saved.guess);}catch(e){}
};
