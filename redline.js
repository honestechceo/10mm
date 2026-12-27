(()=>{
if(window.classicEdition)return;
const load=file=>{const im=new Image();im.src=file;return im},scene=load('bay.webp'),ten=load('sprint.webp');
let streak=0,record=0,until=0,pop=0,elapsed=0;
const stamp=document.createElement('span');stamp.id='chain';document.querySelector('main header').append(stamp);
const cream='#ffedbf',ink='#091817',red='#f43721';
window.RedlineGame={
 reset(){this.last=0;streak=record=until=pop=elapsed=0;stamp.textContent='CHAIN ×1'},
 coin(){
  streak=elapsed<=until?streak+1:1;until=elapsed+120;record=Math.max(record,streak);pop=36;
  return Math.min(5,streak)*100;
 },
 summary(){return record>1?' Best chain: '+record+'.':''},
 bay(){
  const zone=ngRoadside?[16,1,2,28,15,31][Math.max(0,NG_ROADSIDE.findIndex(m=>m.name===ngRoadside.name))]:Math.floor((level-1)/25);
  if(zone!==0&&PressArt.background(ctx,zone,0,-OFF,W,CH,ground,scroll)){weather(THEMES[zone]);return true}
  if(!scene.naturalWidth)return false;
  const h=CH*1.04,w=Math.round(h*2),offset=scroll*.28+w*.26,start=Math.floor(offset/w);
  ctx.fillStyle='#062129';ctx.fillRect(0,-OFF,W,CH);
  for(let i=start;i<=start+Math.ceil(W/w);i++){
   ctx.save();ctx.translate(Math.round(i*w-offset)+(i%2?w:0),ground-.846*h);
   if(i%2)ctx.scale(-1,1);ctx.drawImage(scene,0,0,w,h);ctx.restore();
  }
  ctx.fillStyle='#ffe6ac';for(let x=-(scroll%98);x<W;x+=98)ctx.fillRect(x,ground+28,54,5);
  return true;
 },
 printScene(){
  ctx.save();
  ctx.globalCompositeOperation='color';
  ctx.globalAlpha=.72;
  const grad=ctx.createLinearGradient(0,-OFF,0,ground+60);
  grad.addColorStop(0,'#106d7b');grad.addColorStop(.53,themeOf(level).fx==='night'?'#7054b8':'#14b7a7');
  grad.addColorStop(.74,'#f24925');grad.addColorStop(1,ink);
  ctx.fillStyle=grad;ctx.fillRect(0,-OFF,W,CH);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.15;
  if(!this.dots){
   const c=document.createElement('canvas');c.width=c.height=10;
   const g=c.getContext('2d');g.fillStyle=ink;for(const x of [2,7]){g.beginPath();g.arc(x,x,1.8,0,7);g.fill()}
   this.dots=ctx.createPattern(c,'repeat');
  }
  ctx.fillStyle=this.dots;ctx.fillRect(0,-OFF,W,CH);
  ctx.restore()
 },
 token(x,y){
  ctx.save();ctx.translate(x,y);ctx.scale(.62+.38*Math.abs(Math.cos(frames*.06+x*.01)),1);
  if(PressArt.cell(ctx,['loot',13],-19,-19,38,38)){ctx.restore();return}
  ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.fillStyle='#ffbf29';ctx.beginPath();
  for(let i=0;i<6;i++)ctx.lineTo(17*Math.sin(i*Math.PI/3),17*Math.cos(i*Math.PI/3));
  ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle=ink;ctx.font='18px Race,sans-serif';ctx.textAlign='center';ctx.fillText('10',0,6);ctx.restore();
 },
 run(){
  if(!ten.naturalWidth||!ngStarter())return false;
  const air=player.y<ground-player.r-2,i=air?(player.vy<0?3:2):[0,1,2,5,4,3][Math.floor(frames/5)%6],feet=[461,459,444,375,436,460][i];
  ctx.save();ctx.translate(player.x,player.y+player.r);
  if(air)ctx.rotate(Math.max(-.24,Math.min(.22,player.vy*.016)));
  ctx.drawImage(ten,i%3*512,Math.floor(i/3)*512,512,512,-65,-feet*.24,122.88,122.88);
  if(equippedSkin()==='chromequeen'){
    ctx.translate(1,(i===3?-85:-90));ctx.rotate(-.25);
    ctx.fillStyle=red;ctx.lineWidth=3;ctx.strokeStyle=ink;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-15,-9);ctx.lineTo(-16,8);ctx.lineTo(15,-9);ctx.lineTo(15,8);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle=cream;ctx.beginPath();ctx.arc(0,0,4.5,0,7);ctx.fill();ctx.stroke();
  }
  ctx.restore();return true;
 },
 draw(){
  if(state==='running'){elapsed+=Math.min(3,Math.max(0,frames-(this.last||0)));this.last=frames}
  if(elapsed>until)streak=0;
  const label='CHAIN ×'+Math.min(5,streak||1);
  if(stamp.textContent!==label)stamp.textContent=label;
  stamp.classList.toggle('hot',streak>=2);
  if(streak>1){
   ctx.save();ctx.fillStyle=red;ctx.fillRect(0,-OFF+6,W*(until-elapsed)/120,5);
   if(pop>0){
    ctx.translate(player.x+30,player.y-115-(36-pop)*.8);if(window.mirrorOn)ctx.scale(-1,1);ctx.rotate(-.12);
    ctx.strokeStyle=ink;ctx.lineWidth=8;ctx.font='40px Race,sans-serif';ctx.fillStyle=cream;
    const text=streak>=5?'REDLINE!':'×'+streak+'!';
    ctx.strokeText(text,0,0);ctx.fillText(text,0,0);if(state==='running')pop--;
   }ctx.restore()
  }
 }
};
const d=$('midnight'),sheet=$('pitSheet'),home=$('home');
const panel=(id,title,rows)=>{
 const div=document.createElement('section');div.id=id;div.className='paper';div.hidden=true;
 div.innerHTML='<button data-run="close">‹ BACK</button><h2>'+title+'</h2>'+rows.map(([label,k,desc],i)=>'<button data-run="'+k+'"><i>0'+(i+1)+'</i><span>'+label+'<small>'+desc+'</small></span><b>›</b></button>').join('');
 d.append(div);
};
const face=document.createElement('div');face.id='cover';
face.innerHTML='<div class="topline"><b>HONESTECH</b><span id="wallet"></span><button id="giftBtn" data-run="giftNow">DAILY GIFT</button><button data-run="options" aria-label="Options">☰</button></div><div class="print"><div class="mast">Where’s my<br><strong>10mm?!</strong></div><i>REDLINE</i></div><div class="launch"><button data-run="hPlay"><span id="road"></span><b id="fire"></b><em>➜</em></button></div><div class="rail"><button data-run="races">Race</button><button data-run="hLost">Toolbox</button><button data-run="depot">Pit stop</button><button data-run="dispatch">Dispatch</button></div>';
d.append(face);
panel('races','Pick a race',[["Classic","classicMode","Original art and scoring · keep your progress"],['World tour','hLevels','32 locations / 800 levels'],['Daily challenge','hDaily','One new twist every day'],['Endless','hEndless','Unlock after level 25'],['Trophies','hTrophy','Your collection'],...(localStorage.getItem("tenmm-finale")?[["Finale","finish","Replay the ending"]]:[])]);
panel('depot','Pit stop',[['Garage','hGarage','Choose your socket'],['Style shop','hShop','Skins, faces and auras'],['Upgrades','hUpg','Tune your run'],['Service bay','hService','Get to work'],['Tools','tools','Build your kit'],['Parts','parts','Stock up']]);
panel('options','Backstage',[['Settings','hSettings','Difficulty, sound and save'],['How to play','hHow','Jump, fly and chain coins'],['Radio','hRadio','Pick your soundtrack'],['Share','hShare','Challenge a friend'],...(window.GC?.on?[['Game Center','hGC','Leaderboard']]:[])]);
function update(){
 if(!home.classList.contains('home'))return;
 const n=Math.max(level,best);
 $('wallet').textContent=totalCoins.toLocaleString()+' COINS   /   '+$('hStars').textContent+' ★';
 $('road').textContent='LV. '+String(n).padStart(3,'0')+'   /   '+themeOf(n).name;
 $('fire').textContent=n===1?'START RUN':'CONTINUE';
 $('giftBtn').hidden=JSON.parse(localStorage.getItem('tenmm-gift')||'{}').last===Feature.today();
 $('races').querySelector('[data-run=hEndless] small').textContent=$('hEndlessSub').textContent;
 $('races').querySelector('[data-run=hDaily] small').textContent=$('hDailySub').textContent;
}
function shut(){d.querySelectorAll('.paper').forEach(p=>p.hidden=true)}
d.addEventListener('click',e=>{
 const k=e.target.closest('[data-run]')?.dataset.run;if(!k)return;
 if(k==="classicMode"){e.stopImmediatePropagation();$("swapMode").click();return}
 shut();
 if(['depot','options','races','close','giftNow'].includes(k)){
 e.stopImmediatePropagation();audioReady();sfx('labselect');
 if(k==='giftNow'){$('gift').classList.remove('hidden');return}
 if(k!=='close'){$(k).hidden=false;$(k).scrollTop=0}
 }
},true);
new MutationObserver(update).observe(home,{attributes:true,attributeFilter:['class']});
for(const el of [$('gift'),$('hCoins'),$('ngDept')])new MutationObserver(update).observe(el,{attributes:true,childList:true});
update();
const art=$('menuArt');
new MutationObserver(()=>{
 const mode=state==='story'||state==='tutorial'||state==='stopped'&&['ESCAPED!','THE GREAT ESCAPE!','FREE AT LAST!'].includes($('message').textContent);
 art.classList.toggle('inkPanel',mode);
 if(mode)art.dataset.frame=$('eyebrow').textContent.split('/')[0].trim().slice(-1);
}).observe(art,{childList:true});
})();
new MutationObserver(()=>$('ready').classList.toggle('redStarter',ngStarter())).observe($('ready'),{attributes:true,attributeFilter:['class']});

if(!window.classicEdition){
const icons=['classicMode','hLevels','hDaily','hEndless','hGarage','hShop','hUpg','hService','tools','parts','hSettings','hHow','hRadio','hShare','hTrophy','finish'];
document.querySelectorAll('.paper button i').forEach(icon=>{
 const n=icons.indexOf(icon.closest('button').dataset.run);
 if(n<0)return;
 icon.textContent='';icon.className='routeBadge';icon.style.backgroundPosition=(n%4*100/3)+'% '+Math.floor(n/4)*100/3+'%';
});
}
