// Crossword (mini or midi): any grid from 3×3 to 11×11. Data format and parser live in crossword.fields.js.
// Tap a square to select it, tap again to switch across/down. Check marks wrong letters (free, no penalty).
// No reveal: the puzzle finishes when every letter is right.
window.startGame=function(root,data,day){
  var fx=window.GAME_FIELDS&&window.GAME_FIELDS.crossword;
  if(fx)return crosswordPlay(root,data,day,fx.parse);
  var s=document.createElement('script');s.src='games/crossword.fields.js';
  s.onload=function(){crosswordPlay(root,data,day,window.GAME_FIELDS.crossword.parse);};
  s.onerror=function(){root.innerHTML='<div class="msg">Couldn’t load games/crossword.fields.js.</div>';};
  document.body.appendChild(s);
};

function crosswordPlay(root,data,day,parse){
  var P=parse(data),errKeys=Object.keys(P.errors);
  if(errKeys.length){root.innerHTML='<div class="msg"></div>';root.firstChild.textContent='Setup error in days.js ('+errKeys[0]+'): '+P.errors[errKeys[0]];return;}
  var R=P.rows,C=P.cols,sol=P.sol,nums=P.nums,words=P.words,N=R*C;
  // Clue order for ‹ › and Tab: all across by number, then all down.
  var order=words.filter(function(w){return w.dir==='across';}).concat(words.filter(function(w){return w.dir==='down';}));
  var at=[];for(var i=0;i<N;i++)at[i]={across:null,down:null};
  words.forEach(function(w){w.cells.forEach(function(k){at[k][w.dir]=w;});});
  var KEY='advent_crossword_'+(day&&day.day!=null?day.day:'x');
  var SIG=R+'x'+C+':'+sol.map(function(x){return x||'#';}).join('');

  var letters=sol.map(function(){return '';}),wrong={},done=false;
  var cur=order[0].cells[0],dir=order[0].dir;

  function load(){try{var s=JSON.parse(localStorage.getItem(KEY));
    if(!s||s.sig!==SIG||typeof s.letters!=='string'||s.letters.length!==N)return;
    for(var i=0;i<N;i++){var ch=s.letters[i];letters[i]=sol[i]&&/[A-Z]/.test(ch)?ch:'';}
    (s.wrong||[]).forEach(function(k){if(letters[k]&&letters[k]!==sol[k])wrong[k]=true;});
    done=letters.every(function(l,i){return !sol[i]||l===sol[i];});
  }catch(e){}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({sig:SIG,letters:letters.map(function(l){return l||' ';}).join(''),wrong:Object.keys(wrong).map(Number)}));}catch(e){}}

  root.innerHTML='<div class="hint" id="hint"></div><div class="msg" id="msg"></div>'+
    '<div class="xw-grid" id="xw-grid"></div>'+
    '<div class="xw-bar" id="xw-bar"><button type="button" class="xw-arrow" id="xw-prev" aria-label="Previous clue">‹</button>'+
      '<div class="xw-clue" id="xw-clue" role="button" aria-label="Switch direction"><span class="xw-cnum" id="xw-cnum"></span><span id="xw-ctext"></span></div>'+
      '<button type="button" class="xw-arrow" id="xw-next" aria-label="Next clue">›</button></div>'+
    '<div id="end"></div><div class="kb" id="kb"></div>'+
    '<div class="xw-checks" id="xw-checks"><span>Check</span><button type="button" data-c="cell">Square</button><button type="button" data-c="word">Word</button><button type="button" data-c="grid">Puzzle</button></div>'+
    '<div class="xw-lists"><div><h3>Across</h3><ol id="xw-across"></ol></div><div><h3>Down</h3><ol id="xw-down"></ol></div></div>';
  var $=function(id){return document.getElementById(id);};
  if(data.hint)$('hint').textContent='Hint: '+data.hint;
  var msgTimer;
  function say(t,stay){clearTimeout(msgTimer);$('msg').textContent=t||'';if(t&&!stay)msgTimer=setTimeout(function(){$('msg').textContent='';},2400);}

  // ---- build grid ----
  var gridEl=$('xw-grid'),cellEls=[];
  gridEl.style.setProperty('--cols',C);gridEl.style.setProperty('--rows',R);
  for(i=0;i<N;i++){var el=document.createElement('div');
    if(!sol[i])el.className='xw-cell blk';
    else{el.className='xw-cell';el.dataset.i=i;
      if(nums[i]){var nm=document.createElement('span');nm.className='xw-num';nm.textContent=nums[i];el.appendChild(nm);}
      var lt=document.createElement('span');lt.className='xw-let';el.appendChild(lt);}
    gridEl.appendChild(el);cellEls.push(el);}
  gridEl.onclick=function(e){var t=e.target.closest('[data-i]');if(t&&!done)tap(+t.dataset.i);};

  // ---- clue lists ----
  var liFor=new Map();
  order.forEach(function(w){var li=document.createElement('li');
    var b=document.createElement('b');b.textContent=w.num;var sp=document.createElement('span');sp.textContent=w.clue;
    li.appendChild(b);li.appendChild(sp);
    li.onclick=function(){if(done)return;selectWord(w);render();
      if(gridEl.getBoundingClientRect().top<0)gridEl.scrollIntoView({behavior:'smooth',block:'start'});};
    $(w.dir==='across'?'xw-across':'xw-down').appendChild(li);liFor.set(w,li);});

  // ---- keyboard ----
  var kb=$('kb');
  ['QWERTYUIOP','ASDFGHJKL','⇄ZXCVBNM⌫'].forEach(function(line){var div=document.createElement('div');
    line.split('').forEach(function(k){var b=document.createElement('button');b.type='button';b.className='key'+(k==='⇄'||k==='⌫'?' wide':'');b.textContent=k;
      if(k==='⇄')b.setAttribute('aria-label','Switch direction');if(k==='⌫')b.setAttribute('aria-label','Delete');
      b.onclick=function(){b.blur();press(k);};div.appendChild(b);});kb.appendChild(div);});

  // ---- selection / movement ----
  function word(){return at[cur][dir];}
  function other(d){return d==='across'?'down':'across';}
  function firstEmpty(w){for(var j=0;j<w.cells.length;j++)if(!letters[w.cells[j]])return w.cells[j];return null;}
  function selectWord(w){dir=w.dir;var e=firstEmpty(w);cur=e==null?w.cells[0]:e;}
  function tap(i){
    if(i===cur){if(at[i][other(dir)])dir=other(dir);}
    else{cur=i;if(!at[i][dir])dir=other(dir);}
    render();}
  function toggleDir(){if(at[cur][other(dir)])dir=other(dir);}
  function anyEmpty(){return letters.some(function(l,i){return sol[i]&&!l;});}
  // Step through clues; skip full ones while the grid still has gaps.
  function stepWord(delta){
    var k=order.indexOf(word()),gaps=anyEmpty();
    for(var n=1;n<=order.length;n++){var w=order[(k+delta*n+order.length*n)%order.length];
      if(!gaps||firstEmpty(w)!=null){selectWord(w);return;}}
  }
  function afterType(){
    var w=word(),pos=w.cells.indexOf(cur),L=w.cells.length;
    for(var n=1;n<L;n++){var c=w.cells[(pos+n)%L];if(!letters[c]){cur=c;return;}}
    if(pos<L-1)cur=w.cells[pos+1];else stepWord(1);
  }
  function back(){
    if(letters[cur]){setLetter(cur,'');return;}
    var w=word(),pos=w.cells.indexOf(cur);
    if(pos>0)cur=w.cells[pos-1];
    else{var k=order.indexOf(w),pw=order[(k-1+order.length)%order.length];dir=pw.dir;cur=pw.cells[pw.cells.length-1];}
    setLetter(cur,'');
  }
  function arrow(dr,dc){
    var axis=dc?'across':'down';
    if(dir!==axis&&at[cur][axis]){dir=axis;return;}
    var r=Math.floor(cur/C)+dr,c=cur%C+dc;
    while(r>=0&&c>=0&&r<R&&c<C){var k=r*C+c;if(sol[k]){cur=k;if(!at[k][dir])dir=other(dir);return;}r+=dr;c+=dc;}
  }
  function setLetter(i,L){if(letters[i]!==L){letters[i]=L;delete wrong[i];}}

  function press(k){
    if(done)return;
    if(/^[A-Z]$/.test(k)){setLetter(cur,k);afterType();}
    else if(k==='⌫'||k==='BACKSPACE')back();
    else if(k==='DELETE')setLetter(cur,'');
    else if(k==='⇄'||k===' ')toggleDir();
    else if(k==='ARROWLEFT')arrow(0,-1);else if(k==='ARROWRIGHT')arrow(0,1);
    else if(k==='ARROWUP')arrow(-1,0);else if(k==='ARROWDOWN')arrow(1,0);
    else if(k==='TAB'||k==='ENTER')stepWord(1);else if(k==='SHIFTTAB')stepWord(-1);
    else return;
    if(/^[A-Z]$/.test(k)||k==='⌫'||k==='BACKSPACE'||k==='DELETE'){say('');save();finishCheck();}
    render();
  }
  document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey)return;
    var k=e.key.length===1?e.key.toUpperCase():e.key.toUpperCase();
    if(k==='TAB'&&e.shiftKey)k='SHIFTTAB';
    if(/^[A-Z ]$/.test(k)||/^(BACKSPACE|DELETE|ARROW(LEFT|RIGHT|UP|DOWN)|TAB|SHIFTTAB|ENTER)$/.test(k)){e.preventDefault();press(k);}});

  $('xw-prev').onclick=function(){this.blur();if(!done){stepWord(-1);render();}};
  $('xw-next').onclick=function(){this.blur();if(!done){stepWord(1);render();}};
  $('xw-clue').onclick=function(){if(!done){toggleDir();render();}};

  // ---- checking / finishing ----
  function check(scope){
    if(done)return;
    var cells=scope==='cell'?[cur]:scope==='word'?word().cells:sol.map(function(s,i){return s?i:-1;}).filter(function(i){return i>=0;});
    var bad=0,blank=0;
    cells.forEach(function(i){if(!letters[i])blank++;else if(letters[i]!==sol[i]){wrong[i]=true;bad++;}});
    save();
    if(bad)say(bad+' wrong letter'+(bad>1?'s':'')+' marked in red');
    else if(blank===cells.length)say(scope==='cell'?'That square is empty':'Nothing filled in yet');
    else say(blank?'No mistakes so far':(scope==='cell'?'That one’s right':scope==='word'?'That word’s right':'All correct!'));
    render();
  }
  root.querySelectorAll('#xw-checks button').forEach(function(b){b.onclick=function(){b.blur();check(b.dataset.c);};});

  function finishCheck(){
    if(anyEmpty())return;
    if(letters.every(function(l,i){return !sol[i]||l===sol[i];})){done=true;wrong={};save();adventDone();say('');}
    else say('Not quite: something’s not right yet',true);
  }

  // ---- render ----
  function render(){
    var w=done?null:word(),inWord={},x=done?null:at[cur][other(dir)];
    if(w)w.cells.forEach(function(k){inWord[k]=true;});
    for(var i=0;i<N;i++){if(!sol[i])continue;var el=cellEls[i];
      el.lastChild.textContent=letters[i];
      el.className='xw-cell'+(done?' won':'')+(!done&&i===cur?' sel':inWord[i]?' word':'')+(wrong[i]?' wrong':'');}
    order.forEach(function(v){var li=liFor.get(v);
      li.className=(v===w?'active':v===x?'cross':'')+(v.cells.every(function(k){return letters[k];})?' filled':'');});
    $('xw-bar').style.display=$('kb').style.display=$('xw-checks').style.display=done?'none':'';
    if(w){$('xw-cnum').textContent=w.num+(w.dir==='across'?'A':'D');$('xw-ctext').textContent=w.clue;}
    var end=$('end');
    if(done&&!end.firstChild){end.innerHTML='<div class="reveal"><strong>Solved!</strong><p></p></div>';end.querySelector('p').textContent=data.reveal||'';}
  }

  load();
  if(!done){var f=order.filter(function(w){return firstEmpty(w)!=null;})[0];if(f)selectWord(f);}
  render();
}
