// Connections: find 4 groups of 4 among 16 shuffled tiles. 4 mistakes allowed.
// data = {hint?, reveal?, groups:[{name, words:[4], note?} x4]}  (groups listed easiest first)
window.startGame=function(root,data,day){
  var GROUPS=4,SIZE=4,LIVES=4;
  var groups=(Array.isArray(data.groups)?data.groups:[]).map(function(g){
    return {name:String(g&&g.name||'').trim(),note:String(g&&g.note||'').trim(),
      words:(g&&Array.isArray(g.words)?g.words:[]).map(function(w){return String(w).trim();})};});

  // ---- Setup check: 4 groups, 4 words each, no repeated words ----
  var err='',seen={};
  if(groups.length!==GROUPS) err='needs exactly '+GROUPS+' groups';
  groups.forEach(function(g,i){if(err)return;
    if(!g.name) err='group '+(i+1)+' has no name';
    else if(g.words.length!==SIZE||g.words.some(function(w){return !w;})) err='group '+(i+1)+' needs exactly '+SIZE+' words';
    else g.words.forEach(function(w){var k=w.toUpperCase();if(seen[k])err='"'+w+'" appears more than once';seen[k]=true;});});
  if(err){root.innerHTML='<div class="msg"></div>';root.firstChild.textContent='Setup error in days.js: this puzzle '+err+'.';return;}

  // Tiles are numbered 0–15; tile t belongs to group floor(t/4).
  var words=[];groups.forEach(function(g){words=words.concat(g.words);});
  function groupOf(t){return Math.floor(t/SIZE);}
  var SIG=JSON.stringify(groups.map(function(g){return [g.name,g.words];}));
  var KEY='advent_connections_'+(day&&day.day!=null?day.day:'x');

  var state={solved:[],mistakes:0,guessed:[],order:shuffle(words.map(function(_,i){return i;}))},selected=[],busy=false;

  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
  function load(){try{var s=JSON.parse(localStorage.getItem(KEY));
    if(!s||s.sig!==SIG)return;
    var solved=(s.solved||[]).filter(function(g,i,a){return g>=0&&g<GROUPS&&a.indexOf(g)===i;});
    var order=(s.order||[]).filter(function(t,i,a){return t>=0&&t<words.length&&a.indexOf(t)===i;});
    if(order.length!==words.length)order=state.order;
    state={solved:solved,mistakes:Math.min(LIVES,Math.max(0,s.mistakes|0)),guessed:Array.isArray(s.guessed)?s.guessed:[],order:order};
  }catch(e){}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({sig:SIG,solved:state.solved,mistakes:state.mistakes,guessed:state.guessed,order:state.order}));}catch(e){}}
  function won(){return state.solved.length===GROUPS;}
  function lost(){return state.mistakes>=LIVES&&!won();}
  function over(){return won()||lost();}

  root.innerHTML='<div class="hint" id="hint"></div><div class="msg" id="msg"></div>'+
    '<div class="cx" id="cx"><div id="cx-solved"></div><div class="cx-grid" id="cx-grid"></div></div>'+
    '<div class="cx-lives" id="lives"></div>'+
    '<div class="cx-actions" id="actions"><button type="button" id="shuffle">Shuffle</button><button type="button" id="deselect">Deselect all</button><button type="button" class="primary" id="submit">Submit</button></div>'+
    '<div id="end"></div>';
  var $=function(id){return document.getElementById(id);};
  var HINT=String(data.hint||'').trim(),REVEAL=String(data.reveal||'').trim();
  if(HINT)$('hint').textContent='Hint: '+HINT;
  var msgTimer;
  function say(t,stay){clearTimeout(msgTimer);$('msg').textContent=t||'';if(t&&!stay)msgTimer=setTimeout(function(){$('msg').textContent='';},2200);}

  function bar(g){var el=document.createElement('div');el.className='cx-bar lvl'+g;
    var n=document.createElement('strong');n.textContent=groups[g].name;
    var w=document.createElement('span');w.textContent=groups[g].words.join(', ');
    el.appendChild(n);el.appendChild(w);
    if(groups[g].note){var note=document.createElement('em');note.textContent=groups[g].note;el.appendChild(note);}
    return el;}

  function render(){
    // Only add bars for newly solved groups, so existing ones aren't rebuilt (and re-animated) on every tap.
    var sv=$('cx-solved');
    for(var s=sv.children.length;s<state.solved.length;s++)sv.appendChild(bar(state.solved[s]));
    var grid=$('cx-grid');grid.innerHTML='';
    state.order.forEach(function(t){if(state.solved.indexOf(groupOf(t))>-1)return;
      var b=document.createElement('button');b.type='button';b.className='cx-tile'+(selected.indexOf(t)>-1?' sel':'');
      var w=words[t];b.textContent=w;if(w.length>8)b.className+=' long';if(w.length>11)b.className+=' xlong';
      b.dataset.t=t;b.disabled=over();
      b.onclick=function(){b.blur();toggle(t);};grid.appendChild(b);});
    var lives=$('lives');lives.innerHTML='';
    if(!won()){lives.appendChild(document.createTextNode('Mistakes remaining: '));
      for(var i=0;i<LIVES;i++){var d=document.createElement('span');d.className='dot'+(i<LIVES-state.mistakes?'':' used');lives.appendChild(d);}}
    $('actions').style.display=over()?'none':'';
    $('submit').disabled=selected.length!==SIZE||busy;
    $('deselect').disabled=!selected.length||busy;
    $('shuffle').disabled=busy;
    if(over()){
      var end=$('end');end.innerHTML='<div class="reveal"><strong></strong>'+(REVEAL?'<p></p>':'')+'</div>';
      end.querySelector('strong').textContent=won()?(state.mistakes?'Solved! ('+state.mistakes+' mistake'+(state.mistakes>1?'s':'')+')':'Solved! Perfect game.'):'Out of guesses';
      if(REVEAL)end.querySelector('p').textContent=REVEAL;
      say(won()?'':'Better luck next time',true);
    }
  }

  function toggle(t){if(over()||busy)return;
    var i=selected.indexOf(t);
    if(i>-1)selected.splice(i,1);else if(selected.length<SIZE)selected.push(t);
    render();}

  function submit(){if(selected.length!==SIZE||over()||busy)return;
    var key=selected.slice().sort(function(a,b){return a-b;}).join(',');
    if(state.guessed.indexOf(key)>-1){say('Already guessed!');return;}
    state.guessed.push(key);
    var counts={};selected.forEach(function(t){counts[groupOf(t)]=(counts[groupOf(t)]||0)+1;});
    var best=0,bestG=-1;for(var g in counts)if(counts[g]>best){best=counts[g];bestG=+g;}
    if(best===SIZE){
      state.solved.push(bestG);selected=[];save();
      if(won())adventDone();
      render();return;
    }
    state.mistakes++;save();
    if(lost())adventDone();
    say(best===SIZE-1&&!lost()?'One away…':(lost()?'':'Not quite'));
    // Shake the wrong guess, then keep the selection so it can be adjusted.
    busy=true;render();
    var tiles=$('cx-grid').querySelectorAll('.cx-tile.sel');
    for(var i=0;i<tiles.length;i++)tiles[i].classList.add('shake');
    setTimeout(function(){busy=false;if(lost())selected=[];render();},450);
  }

  $('submit').onclick=function(){this.blur();submit();};
  $('deselect').onclick=function(){this.blur();selected=[];render();};
  $('shuffle').onclick=function(){this.blur();state.order=shuffle(state.order);save();render();};

  load();render();
};
