import {levels,ops,run} from './engine.js';

const el=id=>document.getElementById(id);
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const storeKey='moon-mail-progress-1';
let saved={},persistent=true;
try {saved=JSON.parse(localStorage.getItem(storeKey))||{};} catch {persistent=false;}
let index=Number.isInteger(saved.index)&&levels[saved.index]?saved.index:0;
let done=new Set(Array.isArray(saved.done)?saved.done.filter(n=>Number.isInteger(n)&&levels[n]):[]);
let sound=saved.sound!==false, quick=!!saved.quick, audio, job=0;
let level,selection,phase,trace,won;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const rules=()=>selection.map((n,i)=>level.slots[i][n]);
const showGoal=()=>index<12?'Ship <b>'+level.goal+'</b> kg':'Code <b>'+level.goal+'</b>';
const unit=()=>index<12?' kg':'';
function save(){
  try{localStorage.setItem(storeKey,JSON.stringify({index,done:[...done],quick,sound}));}catch{persistent=false;}
}
function fx(type='press'){
  if(!sound||!(window.AudioContext||window.webkitAudioContext))return;
  try {
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
    const [start,end,duration,amp]={press:[460,215,.064,.045],stamp:[206,83,.095,.09],tick:[681,429,.106,.05],win:[604,1216,.32,.049],miss:[243,151,.21,.045]}[type];
    let osc=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime;
    osc.type='sine';osc.frequency.setValueAtTime(start,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(amp,t+.008);v.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(v);v.connect(audio.destination);osc.start(t);osc.stop(t+duration+.01);
  }catch{}
}
function say(text){el('message').textContent=text;}
function drawGoal(){
  el('caption').textContent=index<12?'Delivery goal':'Dispatch goal';
  el('goal').innerHTML=showGoal();
}
function parcels(){
  el('parcels').innerHTML=level.input.map((n,j)=>'<div class="parcel"><img draggable="false" alt="" src="parcel.webp"><strong>'+n+'</strong></div>').join('');
}
function start(n){
  index=n;level=levels[index];selection=level.slots.map(()=>0);
  save();edit();
}
function edit(){
  phase='edit';job++;won=false;trace=null;
  el('sparkles').replaceChildren();
  el('game').className=level.slots.length===3?'three':'';
  el('level').textContent='Delivery '+(index+1)+' / '+levels.length;
  el('name').textContent=level.name;
  say(index===0?'Tap the yellow rule to change it.':index<6?'Tap the map rule to change it.':index<12?'Both map rules run, top to bottom.':'Choose the rules to match the code.');
  el('explain').innerHTML=icon('book')+'How to play';
  el('run').innerHTML=icon('play')+'Run belt';
  el('extra').textContent='Reset rules';
  drawGoal();parcels();
  el('board').innerHTML=level.slots.map((_,i)=>'<button class="rule" data-slot="'+i+'"></button>').join('');
  level.slots.forEach((_,i)=>updateRule(i,false));
  lock(false);
}
function updateRule(i,changed){
  const list=level.slots[i],n=selection[i],op=ops[list[n]],row=el('board').children[i];
  const fixed=list.length===1;
  row.className='rule '+op.kind+(i===1&&op.kind==='map'?' second':'');
  row.disabled=fixed;
  row.innerHTML='<span class="kind">'+op.kind+'</span><span class="label">'+op.label+'</span><span class="symbol">'+
    (fixed?icon('lock'):icon('cycle')+'<span class="dots">'+list.map((_,k)=>'<i class="'+(k===n?'on':'')+'"></i>').join('')+'</span>')+'</span>';
  row.setAttribute('aria-label',op.kind+'. '+op.label+'. '+(fixed?'Fixed rule.':'Option '+(n+1)+' of '+list.length+'. Tap to change.'));
  if(changed){void row.offsetWidth;row.classList.add('flip');}
}
el('board').onclick=e=>{
  const row=e.target.closest('[data-slot]');
  if(!row||phase!=='edit')return;
  const i=Number(row.dataset.slot);
  if(level.slots[i].length<2)return;
  selection[i]=(selection[i]+1)%level.slots[i].length;
  updateRule(i,true);fx();
  const op=ops[rules()[i]];
  say(op.kind==='map'?op.description:index<12?op.description:op.label+' to get one code.');
};
function lock(on){
  ['levels','hint','explain','extra'].forEach(id=>el(id).disabled=on);
  el('board').querySelectorAll('.rule').forEach((b,i)=>b.disabled=on||level.slots[i].length===1);
}
function light(n){[...el('board').children].forEach((b,i)=>b.classList.toggle('lit',i===n));}
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function stepText(id,before,n,after){
  if(id==='max')return 'Larger of '+before+' and '+n+' is '+after;
  return before+(id==='product'?' × ':' + ')+n+' = '+after;
}
async function animate(){
  const task=++job, ids=rules(), last=ids.at(-1);
  trace=run(level.input,ids);
  const boxes=[...el('parcels').children];
  phase='run';el('game').classList.add('running');lock(true);
  el('run').textContent='Show result';
  const delay=async ms=>{
    await wait(ms*(quick||motion.matches?0.33:1));
    while(el('sheet').open&&job===task)await wait(60);
    return job===task;
  };
  for(let i=0;i<ids.length-1;i++){
    light(i);say('Map · '+ops[ids[i]].label);
    if(!await delay(280))return;
    for(const [k,box] of boxes.entries()){
      box.querySelector('strong').textContent=trace.rows[i+1][k];box.className='parcel bump';fx('stamp');
      if(!await delay(188))return;
      box.classList.remove('bump');
    }
    if(!await delay(450))return;
  }
  light(ids.length-1);
  const op=ops[last],numbers=trace.rows.at(-1);
  el('caption').textContent=({sum:'Running total',product:'Product',max:'Heaviest'})[last];
  el('goal').innerHTML='<b>'+op.seed+'</b>'+unit();
  say('Reduce · Start at '+op.seed);
  if(!await delay(520))return;
  for(const [k,box] of boxes.entries()){
    box.className='parcel active';fx('tick');
    say(stepText(last,trace.totals[k],numbers[k],trace.totals[k+1]));
    el('goal').innerHTML='<b>'+trace.totals[k+1]+'</b>'+unit();
    if(!await delay(620))return;
    box.className='parcel used';
  }
  if(!await delay(400))return;
  finish();
}
function celebrate(){
  el('sparkles').innerHTML=Array.from({length:35},(_,k)=>'<i style="left:'+((k*39)%100)+'%;animation-delay:'+((k%9)*.084)+'s"></i>').join('');
}
function finish(){
  job++;phase='result';el('game').classList.remove('running');lock(false);
  won=trace.value===level.goal;
  if(won){done.add(index);save();celebrate();}
  fx(won?'win':'miss');
  [...el('parcels').children].forEach((box,k)=>{
    box.className='parcel';box.querySelector('strong').textContent=trace.rows.at(-1)[k];
  });
  const delta=trace.value-level.goal;
  el('name').textContent=won?'Delivered!':'Try another rule';
  el('caption').textContent=won?'Exact match':'Goal '+level.goal+unit();
  el('goal').innerHTML='<b>'+trace.value+'</b>'+unit();
  say(won?done.size+' of 18 deliveries complete':Math.abs(delta)+unit()+(delta>0?' above target':' below target'));
  const ids=rules();
  const line=(key,values,kind)=>'<div class="summaryLine '+kind+'"><span>'+key+'</span><span class="nums">'+values+'</span></div>';
  el('board').innerHTML='<div class="receipt">'+line('Original',trace.rows[0].join('  ·  '),'start')+
    trace.rows.slice(1).map((row,i)=>line(ops[ids[i]].label,row.join('  ·  '),i?'second':'map')).join('')+
    line(ops[ids.at(-1)].label,trace.totals.join(' › '),'final')+'</div>';
  el('run').textContent=won?(done.size===levels.length?'Finish route':'Next delivery'):'Change rules';
  el('explain').innerHTML=icon('book')+'See the code';
  el('extra').textContent='Replay belt';
  el('reader').textContent=(won?'Delivered. ':'Try another rule. ')+trace.value+unit()+' for a goal of '+level.goal+unit();
}
el('run').onclick=()=>{
  fx();
  if(phase==='edit')return animate();
  if(phase==='run')return finish();
  if(!won)return edit();
  if(done.size===levels.length)return show('Route complete!','<p>All 18 shipments arrived. You changed whole rows with <b>map</b> and made totals, records and codes with <b>reduce</b>.</p>'+action('pick','Revisit a delivery')+action('dismiss','View final receipt'));
  let next=(index+1)%levels.length;
  while(done.has(next))next=(next+1)%levels.length;
  start(next);
};
el('extra').onclick=()=>{fx();if(phase==='result'){edit();animate();}else start(index);};
const action=(id,label)=>'<button class="blue" data-action="'+id+'">'+label+'</button>';
const guide='<a href="Moon-Mail-Game-Guide.pdf" target="_blank" rel="noopener">Open game guide (PDF)</a>';
function show(title,content){
  el('sheetTitle').textContent=title;el('sheetBody').innerHTML=content;
  if(!el('sheet').open)el('sheet').showModal();
  el('sheet').scrollTop=0;
}
function help(){
  show('How to play','<p>Help the lunar post office match the number in the speech bubble. Each parcel has one number.</p>'+
  '<h3>1. Tap a rule to change it</h3><p>Each <b>map</b> rule changes every parcel the same way. For example, doubling 1, 2 and 3 gives 2, 4 and 6.</p>'+
  '<h3>2. Combine the parcels</h3><p>The purple <b>reduce</b> rule builds one answer, one parcel at a time. Adding 2, 4 and 6 gives 12. A lock means this rule stays put.</p>'+
  '<h3>3. Run the belt</h3><p>Rules run from top to bottom. Watch the labels and the running answer. The receipt shows every step. Try as often as you like.</p>'+
  '<h3>Later deliveries</h3><p>From delivery 7, two map rules run in sequence. From delivery 13, choose a reduce rule to make a dispatch code. You may need the largest number or a product.</p>'+
  action('dismiss','Back to the belt')+guide);
}
function code(){
  const ids=rules(),expr={add1:'n + 1',add2:'n + 2',sub1:'n - 1',sub2:'n - 2',double:'n * 2',triple:'n * 3',sum:'a + n',max:'Math.max(a, n)',product:'a * n'},last=ids.at(-1);
  let js='const mail = ['+level.input.join(', ')+']\nconst result = mail\n';
  js+=ids.slice(0,-1).map(id=>'  .map(n => '+expr[id]+')').join('\n')+'\n  .reduce((a, n) =>\n    '+expr[last]+', '+ops[last].seed+')\n// result = '+trace.value;
  show('This run in JavaScript','<p>A row of parcel numbers is an <b>array</b>. Each map creates a new row. Reduce builds a single result.</p><pre class="code" id="js"></pre><p><b>n</b> is the current label. <b>a</b> is the running answer. '+ops[last].description+'</p><h3>Running answer</h3><p>'+trace.totals.join(' › ')+'</p>'+action('dismiss','Back to receipt'));
  el('js').textContent=js;
}
function picker(){
  let body='<p>'+done.size+' of 18 delivered. Pick any delivery.</p>';
  ['First flights','Order matters','Dispatch codes'].forEach((name,group)=>{
    body+='<h3>'+name+'</h3><div class="group">';
    for(let k=group*6;k<(group+1)*6;k++)body+='<button class="'+(done.has(k)?'done ':'')+(index===k?'current':'')+'" data-level="'+k+'" aria-label="Delivery '+(k+1)+', '+levels[k].name+(done.has(k)?', completed':'')+'">'+(k+1)+(done.has(k)?icon('tick'):'')+'</button>';
    body+='</div>';
  });
  show('Deliveries',body);
}
function menu(){
  show('Moon Mail · Web demo',action('dismiss','Resume')+action('help','How to play')+action('pick','Choose delivery')+action('sound','Sound '+(sound?'on':'off'))+action('speed','Belt speed · '+(quick?'Fast':'Normal'))+guide+'<a href="./" target="_top">Moon Mail home</a><a href="./support.html" target="_top">Player support</a><div class="row">'+(persistent?'Progress saves in this browser.':'Progress is available for this session only.')+'</div>');
}
el('sheetBody').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.level!==undefined){el('sheet').close();start(Number(b.dataset.level));return;}
  switch(b.dataset.action){
    case 'dismiss':el('sheet').close();break;
    case 'sound':sound=!sound;save();fx();b.textContent='Sound '+(sound?'on':'off');break;
    case 'speed':quick=!quick;save();b.textContent='Belt speed · '+(quick?'Fast':'Normal');break;
    case 'help':help();break;
    case 'pick':picker();break;
  }
};
el('levels').onclick=picker;
el('hint').onclick=()=>show(level.name,'<p>'+level.hint+'</p><h3>Current rules</h3>'+rules().map(id=>'<div class="row"><b>'+ops[id].label+'</b> · '+ops[id].description+'</div>').join('')+action('dismiss','Back to delivery'));
el('explain').onclick=()=>phase==='result'?code():help();
el('cancel').onclick=()=>el('sheet').close();
el('sheet').onclick=e=>{if(e.target===el('sheet')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}};
el('settings').onclick=menu;
start(index);
