// Krillion-style rare-answer trivia: one answer per question against the clock, rarer answers score more.
// A wrong guess costs nothing; keep trying until time runs out. Data format and matcher: krillion.fields.js.
window.startGame=function(root,data,day){
  var fx=window.GAME_FIELDS&&window.GAME_FIELDS.krillion;
  if(fx)return krillionPlay(root,data,day,fx);
  var s=document.createElement('script');s.src='games/krillion.fields.js';
  s.onload=function(){krillionPlay(root,data,day,window.GAME_FIELDS.krillion);};
  s.onerror=function(){root.innerHTML='<div class="msg">Couldn’t load games/krillion.fields.js.</div>';};
  document.body.appendChild(s);
};

function krillionPlay(root,data,day,fx){
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var P=fx.parse(data),errKeys=Object.keys(P.errors);
  if(errKeys.length){root.innerHTML='<div class="reveal">'+(data.questions?'Setup error ('+errKeys[0]+'): '+esc(P.errors[errKeys[0]]):'This one is still being wrapped.')+'</div>';return;}

  var Q=P.questions,SECS=P.seconds,N=Q.length;
  var n=day&&day.day!=null?day.day:'x',KEY='advent_krillion_'+n,SIG=SECS+'|'+data.questions;
  // res = one {a: answer name or '', p: points} per finished question. live = a question is on screen.
  var res=[],live=false,deadline=0,timer=null;

  function save(){try{localStorage.setItem(KEY,JSON.stringify({sig:SIG,res:res,live:live,deadline:deadline}));}catch(e){}}
  try{var s=JSON.parse(localStorage.getItem(KEY));
    if(s&&s.sig===SIG&&Array.isArray(s.res)){res=s.res.slice(0,N);live=!!s.live&&res.length<N;deadline=+s.deadline||0;}}catch(e){}

  var TIERS=[[100,'Hadal trench','🦑'],[85,'Abyss','🐙'],[60,'Midnight zone','🐡'],[30,'Twilight zone','🐠'],[15,'Reef','🦀'],[1,'Surface','🦐'],[0,'Washed up','🫧']];
  function tier(p){for(var i=0;i<TIERS.length;i++)if(p>=TIERS[i][0])return TIERS[i];return TIERS[TIERS.length-1];}
  function most(q){return Math.max.apply(null,q.answers.map(function(a){return a.points;}));}
  function total(){return res.reduce(function(t,r){return t+r.p;},0);}
  var MAX=Q.reduce(function(t,q){return t+most(q);},0);
  function depth(){return (total()*10).toLocaleString()+' m';}
  function rarest(q){return q.answers.slice().sort(function(a,b){return b.points-a.points;}).slice(0,3)
    .map(function(a){return esc(a.name)+' <b>'+a.points+'</b>';}).join(' · ');}
  function $(id){return document.getElementById(id);}
  function progress(i){var h='<div class="kr-dots" aria-label="Question '+(i+1)+' of '+N+'">';
    for(var k=0;k<N;k++)h+='<i class="'+(k<res.length?(res[k].p?'hit':'miss'):k===i?'now':'')+'"></i>';
    return h+'</div>';}

  function intro(){
    root.innerHTML=(data.hint?'<div class="hint">Hint: '+esc(data.hint)+'</div>':'')+
      '<div class="reveal kr-intro"><p class="kr-big">🌊</p>'+
      '<p><strong>'+N+' question'+(N===1?'':'s')+(SECS?', '+SECS+' seconds each':'')+'.</strong></p>'+
      '<p>Give one correct answer to each. The rarer your answer, the deeper you dive and the more you score.</p>'+
      '<p class="kr-small">A wrong guess costs nothing, so try again'+(SECS?' until the time runs out':'')+'.</p>'+
      '<button type="button" class="primary kr-wide" id="kr-start">Start your dive</button></div>';
    $('kr-start').onclick=ask;
  }

  // Starts the next question, or picks up the one on screen after a reload (the clock keeps running).
  function ask(){
    if(!live){live=true;deadline=SECS?Date.now()+SECS*1000:0;save();}
    var i=res.length,q=Q[i];
    root.innerHTML=progress(i)+
      '<div class="kr-meta"><span>Question '+(i+1)+' of '+N+'</span><span>'+depth()+' deep</span></div>'+
      (SECS?'<div class="kr-time"><div id="kr-bar"></div></div><div class="kr-secs" id="kr-secs"></div>':'')+
      '<h3 class="kr-q">'+esc(q.q)+'</h3>'+
      '<form id="kr-form" class="kr-form" autocomplete="off"><input id="kr-in" type="text" aria-label="Your answer" placeholder="Type your answer" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="go">'+
      '<button type="submit" class="primary">Dive</button></form>'+
      '<div class="msg" id="kr-msg" role="status"></div>'+
      '<button type="button" class="kr-link" id="kr-pass">Skip this one (0 points)</button>';
    var input=$('kr-in');
    $('kr-form').onsubmit=function(e){e.preventDefault();
      if(SECS&&Date.now()>=deadline)return end(null);
      if(!input.value.trim())return;
      var a=fx.match(q,input.value);
      if(a)return end(a);
      $('kr-msg').textContent='“'+input.value.trim()+'” isn’t on the list. Try another.';
      input.classList.remove('shake');void input.offsetWidth;input.classList.add('shake');input.select();};
    $('kr-pass').onclick=function(){end(null);};
    input.focus();
    if(SECS){tick();if(live)timer=setInterval(tick,100);}
    function tick(){
      var left=Math.max(0,deadline-Date.now());
      // Anything correct left in the box when time runs out still counts.
      if(!left)return end(fx.match(q,input.value));
      $('kr-bar').style.width=(left/(SECS*10))+'%';
      $('kr-bar').className=left<=5000?'low':'';
      $('kr-secs').textContent=Math.ceil(left/1000)+'s';}
  }

  function end(a){
    if(!live)return;
    clearInterval(timer);live=false;deadline=0;
    res.push(a?{a:a.name,p:a.points}:{a:'',p:0});save();
    if(res.length===N)adventDone();
    answered();
  }

  function answered(){
    var i=res.length-1,q=Q[i],r=res[i],t=tier(r.p),lastOne=res.length===N;
    root.innerHTML=progress(i)+
      '<h3 class="kr-q">'+esc(q.q)+'</h3>'+
      '<div class="reveal kr-card"><p class="kr-big">'+t[2]+'</p>'+
        '<div class="kr-tier">'+t[1]+'</div>'+
        '<p class="kr-ans">'+(r.a?esc(r.a):'No answer')+'</p>'+
        '<p class="kr-pts">+'+r.p+'</p>'+
        '<p class="kr-small">Rarest answers: '+rarest(q)+'</p>'+
        (q.note?'<p>'+esc(q.note)+'</p>':'')+
      '</div>'+
      '<button type="button" class="primary kr-wide" id="kr-next">'+(lastOne?'See your dive':'Next question')+'</button>';
    $('kr-next').onclick=lastOne?finish:ask;
  }

  function finish(){
    var share='Advent day '+n+' Krillion: '+total()+'/'+MAX+' ('+depth()+' deep) '+res.map(function(r){return tier(r.p)[2];}).join('');
    var f=total()/MAX;
    var verdict=f>=0.8?'One in a krillion!':f>=0.55?'Seriously deep.':f>=0.3?'A solid dive.':'Mostly paddling.';
    root.innerHTML='<div class="reveal tg-res"><div class="tg-total"><strong>'+total()+'</strong> / '+MAX+'</div>'+
      '<div class="tg-verdict">'+depth()+' deep. '+verdict+'</div>'+
      '<div class="kr-rows">'+Q.map(function(q,i){var r=res[i];
        return '<div><div class="kr-rq">'+esc(q.q)+'</div><div class="kr-ra"><span>'+tier(r.p)[2]+' '+(r.a?esc(r.a):'No answer')+'</span><b>'+r.p+'</b></div>'+
          '<div class="kr-small">Rarest: '+rarest(q)+'</div></div>';}).join('')+'</div>'+
      (data.reveal?'<p>'+esc(data.reveal).replace(/\n/g,'<br>')+'</p>':'')+
      '<button type="button" class="primary kr-wide" id="kr-share">Share my score</button>'+
      '<div class="msg" id="kr-msg" role="status"></div>'+
      (localStorage.getItem('advent_preview')==='1'?'<button type="button" class="kr-link" id="kr-again">Play again (preview mode only)</button>':'')+
      '</div>';
    $('kr-share').onclick=function(){
      function show(){$('kr-msg').textContent=share;}
      function copy(){if(!navigator.clipboard)return show();
        navigator.clipboard.writeText(share).then(function(){$('kr-msg').textContent='Copied!';},show);}
      if(navigator.share)navigator.share({text:share}).catch(function(e){if(e.name!=='AbortError')copy();});
      else copy();};
    var again=$('kr-again');
    if(again)again.onclick=function(){res=[];live=false;save();intro();};
  }

  if(res.length===N){adventDone();finish();}
  else if(live)ask();
  else if(res.length)answered();
  else intro();
}
