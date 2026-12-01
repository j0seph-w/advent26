window.startGame=function(root,data,day){
  var LEN=6,ANSWER=String(data.answer||'').toUpperCase(),ROWS=6,guesses=[],cur='',over=false,keyState={},words=null;
  var KEY='advent_wordle_'+(day&&day.day!=null?day.day:ANSWER);
  root.innerHTML='<div class="hint" id="hint"></div><div class="msg" id="msg"></div><div class="board" id="board"></div><div class="kb" id="kb"></div><div id="end"></div>';
  var board=document.getElementById('board'),msg=document.getElementById('msg');
  var HINT=String(data.hint||'').trim(),REVEAL=String(data.reveal||'').trim();
  if(HINT) document.getElementById('hint').textContent='Hint: '+HINT;
  var WORD_RE=new RegExp('^[A-Z]{'+LEN+'}$');
  if(!WORD_RE.test(ANSWER)){msg.textContent='Setup error: the answer in days.js must be exactly '+LEN+' letters.';return;}

  var cells=[];
  for(var r=0;r<ROWS;r++){var row=document.createElement('div');row.className='row';row.style.gridTemplateColumns='repeat('+LEN+',var(--cell))';cells[r]=[];
    for(var c=0;c<LEN;c++){var el=document.createElement('div');el.className='cell';row.appendChild(el);cells[r][c]=el;}
    board.appendChild(row);}
  var layout=['QWERTYUIOP','ASDFGHJKL','↵ZXCVBNM⌫'],kb=document.getElementById('kb'),keys={};
  layout.forEach(function(line){var div=document.createElement('div');
    line.split('').forEach(function(k){var b=document.createElement('button');b.type='button';b.className='key'+(k==='↵'||k==='⌫'?' wide':'');b.textContent=k;
      // Blur after a click so a later physical Enter/Space doesn't "click" this key again.
      b.onclick=function(){b.blur();press(k);};div.appendChild(b);keys[k]=b;});kb.appendChild(div);});

  function say(t){msg.textContent=t||'';}
  function load(){try{var s=JSON.parse(localStorage.getItem(KEY));
    if(s&&s.answer===ANSWER&&Array.isArray(s.guesses))return s.guesses.filter(function(g){return WORD_RE.test(g);}).slice(0,ROWS);}catch(e){}
    return [];}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({answer:ANSWER,guesses:guesses}));}catch(e){}}

  function render(){var r=guesses.length;
    if(r<ROWS)for(var c=0;c<LEN;c++){cells[r][c].textContent=cur[c]||'';cells[r][c].className='cell'+(cur[c]?' filled':'');}}
  function score(g){var res=[],left=ANSWER.split('');
    for(var i=0;i<LEN;i++){res[i]='absent';if(g[i]===ANSWER[i]){res[i]='correct';left[i]=null;}}
    for(i=0;i<LEN;i++)if(res[i]!=='correct'){var j=left.indexOf(g[i]);if(j>-1){res[i]='present';left[j]=null;}}
    return res;}

  // Paint one scored guess onto the board and keyboard. Used for new guesses and for restoring saved ones.
  function apply(g){
    var res=score(g),r=guesses.length,rank={absent:0,present:1,correct:2};
    for(var i=0;i<LEN;i++){cells[r][i].textContent=g[i];cells[r][i].className='cell '+res[i];
      var k=g[i];if(!keyState[k]||rank[res[i]]>rank[keyState[k]]){keyState[k]=res[i];keys[k].className='key '+res[i];}}
    guesses.push(g);
    var won=g===ANSWER;
    if(won||guesses.length===ROWS){over=true;adventDone();
      document.getElementById('end').innerHTML='<div class="reveal"><strong>'+(won?'Got it!':'The word was '+ANSWER)+'</strong>'+(REVEAL?'<p>'+REVEAL+'</p>':'')+'</div>';}
  }

  function submit(){
    if(cur.length<LEN){say('Not enough letters');return;}
    if(words===null){say('Loading word list…');return;}
    if(words&&!words[cur]){say('Not in word list');return;}
    apply(cur);cur='';say('');save();render();
  }
  function press(k){if(over)return;
    if(k==='↵'||k==='ENTER')submit();
    else if(k==='⌫'||k==='BACKSPACE'){cur=cur.slice(0,-1);say('');render();}
    else if(/^[A-Z]$/.test(k)&&cur.length<LEN){cur+=k;say('');render();}}
  document.addEventListener('keydown',function(e){if(e.metaKey||e.ctrlKey||e.altKey)return;
    var k=e.key.toUpperCase();
    if(k==='ENTER'||k==='BACKSPACE'||/^[A-Z]$/.test(k)){e.preventDefault();press(k);}});

  load().forEach(apply);
  render();

  // Load the dictionary. If it fails to load, the game still works but accepts any LEN letters.
  var s=document.createElement('script');s.src='games/wordle-words.js';
  s.onload=function(){words={};(window.WORDLE_WORDS||'').split(' ').forEach(function(w){if(w)words[w]=true;});words[ANSWER]=true;};
  s.onerror=function(){words=false;};
  document.body.appendChild(s);
};
