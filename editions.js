window.labOn=localStorage.getItem('tenmm-tester')==='1'; // unfinished lab features (Dispatch, tool shop, parts) stay tester-only
(()=>{
 const classic=window.classicEdition=localStorage.getItem('tenmm-presentation')!=='redline';
 document.documentElement.classList.add(classic?'classic':'red');
 if(classic) document.querySelector('link[href="redline.css"]').disabled=true;
 window.addEventListener('DOMContentLoaded',()=>{
  const b=document.createElement('button');b.id='swapMode';b.type='button';
  b.textContent=classic?'CLASSIC MODE':'NORMAL MODE';
  b.onclick=()=>{localStorage.setItem('tenmm-presentation',classic?'redline':'classic');location.reload()};
  (classic?document.querySelector('#midnight .gauges'):document.querySelector('#cover .topline')).prepend(b);
  if(classic&&!localStorage.getItem('tenmm-classic-tip')){
   localStorage.setItem('tenmm-classic-tip','1');
   const tip=document.createElement('div');tip.id='classicTip';
   tip.innerHTML='<span><b>NEW: CLASSIC MODE</b><small>Try the retro comic look</small></span><button type="button" data-try>TRY IT</button><button type="button" data-x aria-label="Close">✕</button>';
   tip.querySelector('[data-try]').onclick=()=>{localStorage.setItem('tenmm-presentation','redline');location.reload()};
   tip.querySelector('[data-x]').onclick=()=>tip.remove();
   const g=document.querySelector('#midnight .gauges');if(g)g.after(tip);
  }
  if(!classic){
   const name=document.querySelector('#cover .topline b');if(name)name.remove();
   document.querySelector('#cover .print i').textContent='REDLINE';
  }
 });
 if(classic)return;
 const atlases={},cache=new WeakMap();
 function atlas(key,cols,rows){
   const pic=new Image();pic.src=key+'.webp?v=6';atlases[key]={pic,cols,rows};
 }
 for(const k of ['kit','loot','fiends'])atlas(k,4,4);
 atlas('supplies',4,4);atlas('faces',3,2);atlas('buttons',4,4);atlas('hazards',4,4);atlas('fleet',2,3);atlas('rescue',4,4);atlas('customers',2,3);atlas('calls',3,2);atlas('chest',3,3);atlas('cabinet',2,2);atlas('crew',4,3);atlas('sprint',3,2);atlas('valley',2,2);
 for(let i=0;i<4;i++)atlas('zone'+i,2,4);
 const map={};
 atlas('grabber',1,1);map['chaser-glove']=['grabber',0];
 function register(k,list){list.forEach((s,i)=>s.split(' ').forEach(name=>{if(name)map[name]=[k,i]}))}
 register('chest',['toolbox-closed drawer0 t-redbox','toolbox-open drawer1 drawer2 drawer3 toolcart tool-cart svc-cart','chest chest-gold svc-bag','','tool-floorjack svc-jack2','tool-jack','drum drum-rust drum-blue tool-drum','cone tool-cone','creeper tool-creeper']);
 register('fiends',['magnet chaser-magnet','','tool-meter meter','tool-evilsocket','tool-bolt','tool-nut nut','tool-screw screw fly-screw','gear gearblk','tool-airhammer','tool-wrench wrench','','fly-nut','jack','filter','tool-battery','tire tool-tire']);
 register('loot',['power-rocket','power-slow pu-slow','power-magnet pu-magnet','power-spring pu-spring','power-shield pu-shield','power-boost pu-speed','power-oil','pu-torque','pu-heart','pu-lucky','pu-pound','pu-air','','coin','pu-wrench','']);
 register('kit',['svc-ratchet tool-ratchet','svc-sockets','svc-torque','svc-impact','svc-airfilter','svc-cabinfilter','svc-filter','svc-oil-full','sparkplug','svc-pads','svc-rotor']);
 register('hazards',['tool-ball','tool-snowball','tool-wetsign','tool-tubeman','tool-piston','tool-cart','tool-dolly','tool-brush','tool-flathead','tool-phillips','tool-prybar','tool-pliers','tool-flashlight','tool-drainpan pan','tool-hubcap','fly-drone']);
 register('fleet',['car-1','car-2','car-3','car-4','car-5','car-6','car-7']);
 map['finish-toolcart']=['chest',1];map['bl-gremlin']=['fiends',12];
 register('supplies',['svc-gloves','svc-wrenches','svc-pan','svc-funnel','svc-rag-red','svc-chock','svc-cleaner','svc-grease svc-padlube','svc-wirebrush','svc-mallet','svc-slidepins','svc-clips','svc-piston svc-compressor','svc-lugwrench','svc-wipers','svc-newtire']);
 map['svc-bag']=['buttons',8];map['svc-cart']=['hazards',5];
 map['svc-rag-blue']=['supplies',4,0,'blue'];
 const items={ratchet:0,sockets:1,torqueWrench:2,impact:3,airFilter:4,cabinFilter:5,oilFilter:6,oil:7,sparkPlug:8,brakePads:9,sparkSocket:11,filterWrench:15};
 const missions=['fuel','jump','lockout','spare','battery','tire'];
 function lookup(im){
  const source=im.getAttribute('src')||'';
  if(!source||source.startsWith('data:')||source.startsWith('blob:'))return;
  const name=source.split('?')[0].split('/').pop().replace(/\.(webp|png|jpg)$/,'');
  if(source.startsWith('nextgen-sprites/sprites/'))return ['faces',(source.includes('/female/')?3:0)+(source.includes('/victory/')?1:source.includes('/hit/')?2:0)];
  let m;
  if(!source.includes('lt/')&&missions.includes(name))return ['calls',missions.indexOf(name)];
  if((m=/^boss[ab]-(.+)/.exec(name)))return ['fiends',{filter:13,jack:12,meter:2,gear:7,magnet:0}[m[1]]];
  if((m=/^en-(igun|rwrench|ninja|sbolt)(\d)/.exec(name)))return ['fiends',{igun:8,rwrench:9,ninja:10,sbolt:4}[m[1]],+m[2]];
  if((m=/^(bolt|coolant|wire|sensor|nut|boss)_(\d)/.exec(name)))return m[1]==='nut'?['fiends',5,+m[2]]:['crew',({bolt:11,coolant:8,wire:9,sensor:10,boss:11})[m[1]],+m[2]];
  if((m=/^(lj|zoe)-(.+)/.exec(name))){
    const frame=m[2], index=frame.startsWith('run')?[1,1,3,2,2,3][(Number(frame.slice(-1))-1)%6]:
      ({jump:3,double_jump:3,fall:4,attack:5,hurt:6,victory:7})[frame]||0;
    return ['people',(m[1]==='lj'?0:8)+index]
  }
  if(name.startsWith('u-'))return ['sprint',({'u-run_01':0,'u-run_02':1,'u-run_03':2,'u-run_04':3,'u-jump':3,'u-double_jump':2,'u-fall':4,'u-hurt':5,'u-victory':3})[name]||0];
  return map[name]
 }
 register('cabinet',['toolbox-closed drawer0 drawer3 t-redbox','toolbox-open drawer1 drawer2','toolcart tool-cart finish-toolcart svc-cart','chest chest-gold']);

 for(const [id,rows] of Object.entries({people:4,tools:2,kings:4,beasts:3}))atlas(id,4,rows);
 register('tools','valvetool beadbreaker tirebar lube airhose weighthammer weights prybar'.split(' ').map(k=>'svc-'+k));
 for(const [i,prefix] of ['gk','js','tb','sv','ck','wk','pc'].entries()){
   for(const [j,pose] of ['idle',i===0?'shoot':'attack','hit','dead'].entries())
     map[prefix+'-'+pose]=[i<4?'kings':'beasts',(i%4)*4+(i===2&&j>=2?5-j:j)];
 }
 const bounds={...{"people":[[48,1,183,340],[289,6,279,337],[584,9,280,337],[894,6,238,335],[21,345,229,331],[275,411,303,198],[582,373,295,279],[911,345,214,333],[34,680,207,337],[285,684,288,335],[578,683,294,343],[885,681,260,335],[23,1022,238,332],[286,1059,293,257],[578,1058,294,266],[892,1023,251,330]],"tools":[[35,6,390,429],[470,6,393,434],[910,5,401,432],[1386,5,341,433],[17,446,412,435],[499,449,340,432],[924,455,371,422],[1406,451,323,427]],"kings":[[20,0,270,290],[337,27,277,240],[701,2,286,291],[1049,3,290,295],[34,302,260,284],[353,299,306,286],[691,300,267,286],[1048,339,303,214],[58,600,223,249],[377,605,254,235],[731,629,267,191],[1059,589,260,263],[13,877,291,268],[344,895,308,231],[686,878,280,260],[1044,886,304,247]],"beasts":[[48,16,323,291],[418,36,336,270],[828,12,312,296],[1207,19,329,288],[69,323,279,311],[401,331,365,297],[842,323,280,311],[1237,324,280,309],[92,642,219,339],[380,664,398,290],[867,642,221,339],[1258,643,221,338]]},cabinet:[[20,71,588,528],[647,71,588,528],[17,730,593,465],[706,677,461,500]],"fleet":[[17,60,732,277],[784,27,734,311],[13,386,740,264],[779,370,746,282],[13,718,743,272],[781,679,744,313]],"rescue":[[31,16,263,294],[317,28,303,283],[635,28,295,279],[949,28,288,279],[9,328,303,292],[316,326,296,288],[634,371,299,227],[956,338,281,267],[17,637,282,291],[321,639,283,286],[638,640,294,277],[956,637,280,289],[5,949,307,292],[316,947,295,286],[642,950,267,296],[939,950,309,289]],"customers":[[16,29,733,299],[788,21,734,307],[15,357,735,293],[784,378,739,271],[16,683,741,320],[791,700,731,302]]};
 function height(id,n,w){
  const box=bounds[id]?.[n];
  return box?Math.round(w*box[3]/box[2]):0;
 }
 function cell(c,ref,x,y,w,h){
  if(!ref)return false;
  const [id,n,phase]=ref,{pic,cols,rows}=atlases[id];
  if(!pic.naturalWidth||!Number.isFinite(n))return false;
  if(bounds[id]){
    const box=bounds[id][n%bounds[id].length];
    const scale=Math.min(w/box[2],h/box[3]),dw=scale*box[2],dh=scale*box[3];
    c.drawImage(pic,...box,x+(w-dw)/2,y+(h-dh)/(['cabinet','people','kings','beasts'].includes(id)?1:2),dw,dh);
    return true
  }
  const sw=pic.naturalWidth/cols,sh=pic.naturalHeight/rows;
  const bump=phase?Math.sin(phase*1.8)*.065:0;
  let a=sw*(n%cols),b=sh*Math.floor(n/cols);
  const pad=id==='grabber'?0:1;
  c.save();c.translate(x+w/2,y+h);c.rotate(bump);
  if(ref[3]==='blue'){
   const tile=atlases.supplies.blue ||= blueCloth(pic,a,b,sw,sh);
   c.drawImage(tile,-w/2,-h,w,h);c.restore();return true
  }
  c.drawImage(pic,a+pad,b+pad,sw-2*pad,sh-2*pad,-w/2,-h*(1+bump),w,h*(1+bump));c.restore();return true;
 }
 function blueCloth(pic,x,y,w,h){
   const tile=document.createElement('canvas');tile.width=w;tile.height=h;
   const g=tile.getContext('2d');g.drawImage(pic,x,y,w,h,0,0,w,h);
   const pixels=g.getImageData(0,0,w,h),d=pixels.data;
   for(let i=0;i<d.length;i+=4){
    if(d[i]>d[i+1]*1.4&&d[i]>d[i+2]*1.4){
      const red=d[i];d[i]=d[i+2];d[i+1]=Math.max(d[i+1],red*.56);d[i+2]=red
    }
   }
   g.putImageData(pixels,0,0);return tile
 }
 // Keep each earned finish and fitted accessory. Ink the composite once per skin.
 const inked=new WeakMap();
 function inkFinish(im){
   const prev=inked.get(im);
   if(prev?.src===im.src)return prev.tile;
   if(!im.naturalWidth)return im;
   const tile=document.createElement('canvas'),g=tile.getContext('2d');
   tile.width=Math.min(520,im.naturalWidth);tile.height=Math.round(tile.width*im.naturalHeight/im.naturalWidth);
   g.drawImage(im,0,0,tile.width,tile.height);
   const pixels=g.getImageData(0,0,tile.width,tile.height),d=pixels.data;
   for(let i=0;i<d.length;i+=4){
     if(d[i+3]<8)continue;
     const r=d[i],v=d[i+1],b=d[i+2],l=.3*r+.6*v+.1*b;
     const offset=Math.round(l/45)*45-l;
     d[i]=r+offset;d[i+1]=v+offset+6;d[i+2]=b+offset-l*.14+7;
     if(l<39){d[i]=6;d[i+1]=24;d[i+2]=27}
   }
   g.putImageData(pixels,0,0);inked.set(im,{src:im.src,tile});return tile
 }
 // One rendered silhouette per asset and display scale. Keep Classic's fitted layers intact.
 const stickers=new Map();
 function cosmetic(path){
   if(!path)return '';
   if(path.startsWith('data:'))return typeof heroComp!=='undefined' && heroComp?.url===path ? 'outfit-'+heroComp.key : '';
   const file=path.split(/[?#]/)[0].split('/').pop();
   if(/^socket-(find-|decoy-|deep-|shallow-)/.test(file))return '';
   return /^(socket|aura|look)-.+\.webp$/i.test(file)?file:'';
 }
 function sticker(im,key,shop){
   const id=(shop?'card:':'play:')+key;
   if(stickers.has(id))return stickers.get(id);
   const ink=shop?6:4, rim=4, pad=ink+rim+2;
   const scale=shop?Math.min(280/im.naturalWidth,138/im.naturalHeight):262/im.naturalWidth;
   const w=Math.round(scale*im.naturalWidth),h=Math.round(scale*im.naturalHeight);
   const tile=document.createElement('canvas'),W=tile.width=w+2*pad,H=tile.height=h+2*pad;
   const g=tile.getContext('2d',{willReadFrequently:true});
   g.imageSmoothingQuality='high';g.drawImage(im,pad,pad,w,h);
   const pixels=g.getImageData(0,0,W,H),d=pixels.data;
   // Two-pass distance from the alpha silhouette, with diagonal neighbours.
   const dist=new Float32Array(W*H).fill(1000),diag=Math.SQRT2;
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
     const p=y*W+x;
     dist[p]=d[p*4+3]>=100?0:Math.min(dist[p-1]+1,dist[p-W]+1,dist[p-W-1]+diag,dist[p-W+1]+diag);
   }
   for(let y=H-2;y>0;y--)for(let x=W-2;x>0;x--){
     const p=y*W+x,i=p*4;
     const r=dist[p]=Math.min(dist[p],dist[p+1]+1,dist[p+W]+1,dist[p+W-1]+diag,dist[p+W+1]+diag);
     if(r>0 && r<=ink+rim+0.5){
       const cream=r>ink;
       // Composite the border behind the original edge, including translucent aura pixels.
       const a=d[i+3]/255,b=(1-a)*Math.min(1,ink+rim+1-r);
       d[i]=(a*d[i]+b*(cream?243:0))/(a+b);
       d[i+1]=(a*d[i+1]+b*(cream?233:0))/(a+b);
       d[i+2]=(a*d[i+2]+b*(cream?210:0))/(a+b);
       d[i+3]=255*(a+b);
     }else if(!r && d[i+3]>240 && key.startsWith('socket-') && (x+2*y)%8<2 && y%6<2){
       const l=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];
       if(l<105 && y>pad+h*.35)for(let j=i;j<i+3;j++)d[j]*=.89;
     }
   }
   g.putImageData(pixels,0,0);
   const entry={tile,w,h,pad};
   stickers.set(id,entry);
   return entry;
 }
 // Don't rasterize the entire catalog when the shop opens.
 const nearShop='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
   for(const {target,isIntersecting} of entries)if(isIntersecting){
     nearShop.unobserve(target);
     const key=cosmetic(target.getAttribute('src'));
     if(key)renderSticker(target,key);
   }
 },{rootMargin:'400px'}) : null;
 function dressCard(el,key){
   if(el.closest('#shop') && nearShop){
     el.classList.add('printed','skinSticker');
     nearShop.observe(el);return;
   }
   renderSticker(el,key);
 }
 function renderSticker(el,key){
   el.classList.add('printed','skinSticker');
   function ready(){
     if(!el.isConnected||!el.naturalWidth||cosmetic(el.getAttribute('src'))!==key)return;
     const frame=sticker(el,key,true);
     frame.url ||= frame.tile.toDataURL('image/png');
     el.style.content='url("'+frame.url+'")';
   }
   if(el.complete)ready();else el.addEventListener('load',ready,{once:true});
 }
 function bind(c){
  if(c.redlineBound)return;c.redlineBound=true;
  const original=c.drawImage.bind(c);
  c.drawImage=function(im,...args){
    if(args.length===4&&im instanceof HTMLImageElement){
      let hit=cache.get(im);
      if(!hit||hit.path!==im.getAttribute('src')){hit={path:im.getAttribute('src'),ref:lookup(im),skin:cosmetic(im.getAttribute("src"))};cache.set(im,hit)}
      if(hit.skin && im.complete && im.naturalWidth){
        const {tile,w,h,pad}=sticker(im,hit.skin,false);
        const [x,y,width,height]=args,dx=pad*width/w,dy=pad*height/h;
        return original(tile,x-dx,y-dy,width+2*dx,height+2*dy);
      }
      if(cell(c,hit.ref,...args))return;
      if(/^data:image/.test(hit.path)&&im.naturalWidth)return original(inkFinish(im),...args);
    }
    return original(im,...args)
  }
 }
 const zones=['garage','driveway','parking','junkyard','partsstore','dealership','pitlane','snow','engineshop','repairshop','autoparts','usedcars','carwash','salvage','servicecenter','evtech','gasstation','towyard','diesel','carshow','dragstrip','offroad','factory','mobile','tireshop','paintshop','motoshop','barnfind','mountain','truckstop','dyno','desert'];
 function background(c,num,x0,y,w,h,floor,scrollX){
  const id='zone'+Math.floor(num/8),n=num%8,{pic}=atlases[id];
  if(!pic.naturalWidth)return false;
  const sw=pic.naturalWidth/2,sh=pic.naturalHeight/4;
  const sy=sh*(n>>1)+5,sx=(n%2)*sw+6;
  const ceiling=y,dh=floor-ceiling,dw=Math.ceil(dh*(num<8?1.9:2.55));
  c.save();c.fillStyle='#092829';c.fillRect(x0,y,w,h);
  const shift=scrollX*.28+dw*.22,start=Math.floor(shift/dw);
  for(let i=start;i<=start+Math.ceil(w/dw);i++){
   c.save();c.translate(x0+Math.round(i*dw-shift)+(i%2?dw:0),ceiling);
   if(i%2)c.scale(-1,1);
   c.drawImage(pic,sx,sy,sw-12,sh-11,0,0,dw,dh);c.restore()
  }
  c.fillStyle='#ffe7b3';c.fillRect(x0,floor-2,w,3);
  for(let x=x0-scrollX%98;x<x0+w;x+=98)c.fillRect(x,floor+29,52,5);
  c.restore();return true
 }
 function toolbox(c,bg,cam,y,w,h,section){
  const key=({parkgarage:'parking',hideout:'barnfind',backlot:'towyard',tireshop2:'tireshop'})[bg]||bg;
  if(bg==='valley')return cell(c,['valley',section%4],0,y,w,h);
  return background(c,Math.max(0,zones.indexOf(key)),0,y,w,h,y+h*.85,cam)
 }
 function cabinetLogo(){
   const cv=document.createElement('canvas');cv.width=460;cv.height=height('cabinet',1,460);
   if(cell(cv.getContext('2d'),['cabinet',1],0,0,460,cv.height))
     document.documentElement.style.setProperty('--cabinet','url('+cv.toDataURL()+')');
 }
 if(atlases.cabinet.pic.naturalWidth)cabinetLogo();else atlases.cabinet.pic.addEventListener('load',cabinetLogo,{once:true});
 window.PressArt={bind,cell,height,toolbox,background};
 document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true"><defs><filter id="pressTones" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".98 .12 .03 0 -.06 .06 .87 .11 0 .01 .01 .33 .58 0 .04 0 0 0 1 0"/><feComponentTransfer><feFuncR type="discrete" tableValues=".03 .06 .12 .22 .63 .88 .98 1"/><feFuncG type="discrete" tableValues=".08 .16 .29 .39 .55 .69 .82 .92"/><feFuncB type="discrete" tableValues=".09 .13 .18 .29 .41 .54 .64 .75"/></feComponentTransfer></filter></defs></svg>');
 function paint(target,ref){
  if(!ref)return;
  const {pic}=atlases[ref[0]];
  function draw(){
   if(!target.isConnected)return;
   const cv=document.createElement('canvas');cv.width=260;cv.height=ref[0]==='fleet'?height('fleet',ref[1]%6,260):260;
   if(!cell(cv.getContext('2d'),ref,0,0,260,cv.height))return;
   if(target.tagName==='IMG'){
    target.dataset.print='yes';
    try{target.src=cv.toDataURL()}catch{
     const a=atlases[ref[0]],n=ref[1];
     target.style.objectPosition='9999px';
     target.style.background='url('+ref[0]+'.webp) '+(n%a.cols)*100/(a.cols-1)+'% '+(Math.floor(n/a.cols)*100/(a.rows-1))+'% / '+(a.cols*100)+'% '+(a.rows*100)+'%'
    }
    target.classList.add('printed')
   }else {cv.className='inkItem';target.replaceChildren(cv)}
  }
  if(pic.naturalWidth)draw();else pic.addEventListener('load',draw,{once:true});
 }
 const batchAssets=new Map();
 for(let z=8;z<=14;z++){
   batchAssets.set(z===10?'socket-find-10.webp':'socket-decoy-'+z+'.webp','socket-shallow-'+z+'.webp');
   batchAssets.set('socket-deep-'+z+'.webp','socket-deep-'+z+'.webp');
 }
 for(const file of ['tool-ext-3','tool-ext-6','tool-ext-10','tool-ratchet-14','tool-ratchet-38','tool-ratchet-12'])batchAssets.set(file+'.webp',file+'.webp');
 for(const file of ['logo','hm-idle','map-boss','t-square'])batchAssets.set('lt/'+file+'.webp','lt-'+file+'.webp');
 PressArt.asset=src=>batchAssets.has(src)?'redline-art/'+batchAssets.get(src):src;
 function decorate(el){
   if(el.tagName==='IMG'){
     const key=cosmetic(el.getAttribute('src'));
     if(key){dressCard(el,key);return}
     const src=PressArt.asset(el.getAttribute('src'));
     if(src?.startsWith('redline-art/')){
       if(el.getAttribute('src')!==src)el.src=src;
       el.classList.add('printed');return
     }
   }
  if(el.matches('.partIcon')){
    const id=el.closest('[data-product]')?.dataset.product;
    paint(el,id in items?['kit',items[id]]:['chest',id==='floorJack'?4:5])
  }else if(el.matches('img:not([data-print])')){
    if(el.matches('.labRegionArt,.labBriefHero img')){
     const n=zones.indexOf(el.getAttribute('src').split('bg-').pop().split('.')[0]);
     if(n>=0){el.dataset.print='yes';el.style.display='none';const box=el.parentElement;
      box.style.setProperty('background','linear-gradient(#00161608,#001616bd),url(zone'+Math.floor(n/8)+'.webp) '+(n%2*100)+'% '+(Math.floor(n%8/2)*100/3)+'% /200% 400%','important')}
    }else if(el.closest('.ltbcard,#ltCard,#ngDept,#menuArt,#shop,#bonus,#gift,#ltBag,#svc #sJack,#svc #sCar,#svc .stray,#svc .sflash'))paint(el,lookup(el));
  }
 }
 new MutationObserver(records=>{
   for(const r of records){
     if(r.type==='attributes'){
       const el=r.target;
       if(el.tagName!=='IMG')continue;
       if(el.classList.contains('skinSticker')){
         nearShop?.unobserve(el);
         el.style.removeProperty('content');
         el.classList.remove('skinSticker','printed');
       }
       const key=cosmetic(el.getAttribute('src'));
       if(key)dressCard(el,key);
       continue;
     }
     for(const el of r.removedNodes)if(el.nodeType===1 && nearShop){
       nearShop.unobserve(el);
       el.querySelectorAll('.skinSticker').forEach(im=>nearShop.unobserve(im));
     }
     for(const el of r.addedNodes)if(el.nodeType===1){
       decorate(el);el.querySelectorAll('img,.partIcon').forEach(decorate);
     }
   }
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
})();
