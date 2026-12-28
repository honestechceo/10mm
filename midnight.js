function showFinale(){
  popup("FREE AT LAST!", "800 levels later, LJ opens the drawer. Zoe grins. “Check your pocket.” A chrome flash darts across the floor. The chase is over… for tonight.", "BACK TO THE GARAGE",showMenu,"win");
  $("eyebrow").textContent="THE GREAT SOCKET ESCAPE  /  FINISH";
  $("menuArt").innerHTML='<img src="socket-golden10.webp" style="height:100%;max-width:100%;object-fit:contain" alt="Golden socket">';
  $("menuExtra").style.display="";
  $("menuExtra").textContent="REPLAY A LEVEL";
  $("menuExtra").onclick=showLevels;
  sfx("win");
}
(()=>{
 const home=$("home"), deck=document.createElement("section");
 deck.id="midnight";
 home.append(deck);
 const groups={
   garage:[["My garage","hGarage","socket-chrome"],["Socket shop","hShop","socket-diamondqueen"],["Upgrades","hUpg","power-rocket"],["Trophies","hTrophy","medal-01"]],
   service:[["Service bay","hService","svc-cart"],...(window.labOn?[["Tool shop","tools","svc-impact"],["Parts department","parts","svc-rotor"],["Dispatch","dispatch","jav-desk"]]:[])],
   more:[["Settings","hSettings","ng-settings"],["How to play","hHow","ng-help"],["Radio","hRadio","ng-radio"],["Share","hShare","ng-share"]]
 };
 const cards=[["Levels","hLevels","levels-modern.webp",""],["Daily","hDaily","power-slow",""],["Toolbox","hLost","toolbox-open",""],(window.labOn?["Dispatch","dispatch","jav-desk",""]:["Shop","hShop","socket-diamondqueen",""]),["Garage","garage","socket-gold",""],["Service","service","svc-impact",""]];
 const button=([label,key,img,sub])=>'<button data-run="'+key+'"><img alt="" src="'+(img.endsWith('.webp')?img:img+'.webp'+(img==='toolbox-open'?'?v=2':''))+'"><span>'+label+(sub?'<small>'+sub+'</small>':'')+'</span></button>';
 deck.innerHTML='<div class="pit"><div class="gauges"><b id="cash"></b><b id="stars"></b><button data-run="more" aria-label="Options">•••</button></div><img class="brand" src="title.webp" alt="Where’s My 10MM?!"><div class="hero"><img alt="" id="runnerIcon"></div><button class="race" data-run="hPlay"><span id="route"></span><strong id="raceLabel"></strong><i id="stageLine"></i></button></div><div class="station"><div class="stationName">HONESTECH <em>HQ</em></div><div class="tiles">'+cards.map(button).join("")+'</div><button class="endless" data-run="hEndless"></button></div><div id="pitSheet" hidden></div>';
 const sheet=$("pitSheet");
 function sync(){
  if(!home.classList.contains("home"))return;
  const n=Math.min(MAX_LEVEL,Math.max(best,level)),world=themeOf(n);
  $("route").textContent=world.name+"   /   "+(1+(n-1)%25)+" OF 25";
  $("raceLabel").textContent=(n===1?"PLAY":"CONTINUE")+"  •  LEVEL "+n;
  $("stageLine").style.width=((n-1)%25+1)*4+"%";
  $("cash").textContent=totalCoins.toLocaleString();
  $("stars").textContent=$("hStars").textContent;
  $("runnerIcon").src=skinSrc()==="socket-chrome.webp"?"mascot.webp":skinSrc();
  deck.querySelector(".endless").textContent=best>=26?"ENDLESS RUN   /   "+$("hEndlessSub").textContent:"ENDLESS RUN   /   UNLOCK AT LEVEL 26";
  deck.querySelector(".endless").disabled=best<26;
  sheet.hidden=true;
  home.scrollTop=0;
 }
 new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:["class"]});
 new MutationObserver(()=>{$("cash").textContent=totalCoins.toLocaleString()}).observe($("hCoins"),{childList:true});
 new MutationObserver(()=>{if($("ngDept").hidden)sync()}).observe($("ngDept"),{attributes:true,attributeFilter:["hidden"]});
 deck.addEventListener("click",e=>{
  const k=e.target.closest("[data-run]")?.dataset.run;
  if(!k)return;
  audioReady();
  if(groups[k]&&groups[k].length===1&&k!=="more"){sheet.hidden=true;$(groups[k][0][1]).click();return}
  if(groups[k]){
   sfx("labselect");
   let items=groups[k].slice();
   if(k==="more"&&window.GC?.on)items.push(["Game Center","hGC","medal-04"]);
   if(k==="garage"&&localStorage.getItem("tenmm-finale"))items.push(["Ending","finish","socket-golden10"]);
   sheet.innerHTML='<div><button data-run="back">‹ &nbsp; HEADQUARTERS</button>'+items.map(button).join("")+'</div>';
   sheet.hidden=false;sheet.scrollTop=0;return;
  }
  sheet.hidden=true;
  if(k==="back")return;
  if(k==="finish"){hideHome();showFinale();return}
  if(["parts","tools","dispatch"].includes(k))document.querySelector('[data-dept="'+k+'"]').click();
  else $(k).click();
 });
 sync();
 // Crop individual product illustrations from the supplied catalog sheet at display time.
 const crops={airFilter:[40,360],cabinFilter:[289,360],oilFilter:[526,360],oil:[40,643],sparkPlug:[289,643],brakePads:[526,643],ratchet:[810,360],sockets:[1058,360],torqueWrench:[1300,360],floorJack:[810,643],jackStands:[1058,643],impact:[1300,643]};
 const grid=$("ngDeptGrid");
 new MutationObserver(()=>{
  for(const card of grid.querySelectorAll("[data-product]")){
   const id=card.dataset.product,art=document.createElement("div");
   art.className="partIcon";
   if(crops[id]){
    const [x,y]=crops[id];
    art.style.backgroundPosition=(100*x/(1536-207))+"% "+(100*y/(1024-138))+"%";
   }else if(id==="sparkSocket")art.innerHTML='<img src="socket-deep-14.webp" alt="">';
   else art.innerHTML='<svg viewBox="0 0 160 100"><defs><linearGradient id="band" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".45" stop-color="#698cac"/><stop offset=".7" stop-color="white"/><stop offset="1" stop-color="#375373"/></linearGradient></defs><g transform="rotate(-26 80 50)" stroke="#07172b" stroke-width="3"><ellipse cx="47" cy="43" rx="36" ry="25" fill="none" stroke="url(#band)" stroke-width="11"/><path fill="url(#band)" d="M5 43q42 46 84 0v17Q47 107 5 60Z"/><rect x="74" y="41" width="79" height="14" rx="6" fill="url(#band)"/><rect x="101" y="38" width="55" height="20" rx="7" fill="#eb4426"/><circle cx="83" cy="48" r="5" fill="#fff"/></g></svg>';
   card.prepend(art);
  }
 }).observe(grid,{childList:true});
})();
