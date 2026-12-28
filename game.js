
// NextGen equipment rewards: independent, versioned inventory; no existing save keys replaced.
function ngEquipmentReward(completedLevel) {
  if (!window.labOn) return "";
  const key = "tenmm-nextgen-inventory";
  try {
    const inv = JSON.parse(localStorage.getItem(key) || '{"version":1,"materials":{},"tools":{},"parts":{},"milestones":[],"highestCompleted":0}');
    if (inv.version !== 1 || !inv.materials || !Array.isArray(inv.milestones)) return "";
    const n = Number(completedLevel);
    if (!Number.isInteger(n) || n < 1 || n > MAX_LEVEL) return "";
    inv.highestCompleted = Math.max(inv.highestCompleted || 0, n);
    inv.dispatchEarnings = (Number(inv.dispatchEarnings)||0) + Math.max(0, Math.floor(Number(runCoins)||0));
    inv.dispatchClears = (Number(inv.dispatchClears)||0) + 1;

    const drops = [];
    const add = (id, label, qty) => {
      inv.materials[id] = (inv.materials[id] || 0) + qty;
      drops.push("+" + qty + " " + label);
    };
    if (n % 10 === 0 && !inv.milestones.includes(n)) {
      inv.milestones.push(n);
      add("upgradeGear", "upgrade gears", 2);
      if (n % 50 === 0) add("blueprintFragment", "blueprint fragment", 1);
    } else if (Math.random() < 0.25) {
      const pool = [["upgradeGear","upgrade gear"],["steelBlank","steel blank"],["fastenerKit","fastener kit"]];
      if (n >= 25) pool.push(["motorComponent","motor component"]);
      if (n >= 50) pool.push(["batteryCell","battery cell"]);
      const item = pool[Math.floor(Math.random() * pool.length)];
      add(item[0], item[1], 1);
    }
    localStorage.setItem(key, JSON.stringify(inv));
    return drops.length ? " • Equipment rewards: " + drops.join(", ") : "";
  } catch (e) { return ""; }
}
// Where's My 10MM?! — main game code
"use strict";

const NG_CATALOG = Object.freeze(Object.fromEntries([
["ratchet","Hand ratchet","tools",1,0],["sockets","Socket set","tools",1,0],["torqueWrench","Torque wrench","tools",10,300],["floorJack","Floor jack","tools",15,400],["jackStands","Jack stands","tools",15,200],["impact","Impact gun","tools",25,600],["sparkSocket","Spark plug socket","tools",30,150],["filterWrench","Oil filter wrench","tools",10,100],["airFilter","Engine air filter","parts",1,30],["cabinFilter","Cabin air filter","parts",5,35],["oilFilter","Oil filter","parts",10,25],["oil","Engine oil","parts",10,45],["sparkPlug","Spark plug","parts",30,20],["brakePads","Brake pad set","parts",50,100]
].map(([id,name,kind,level,price])=>[id,Object.freeze({name,kind,level,price})])));
function ngInventory(){
 const v=JSON.parse(localStorage.getItem("tenmm-nextgen-inventory")||'{"version":1,"materials":{},"tools":{},"parts":{},"milestones":[],"highestCompleted":0}');
 if(v.version!==1||!v.tools||!v.parts||!v.materials) throw Error("Unsupported inventory");
 // Legacy service tools remain usable and count as owned in the shop.
 try { const g=JSON.parse(localStorage.getItem("tenmm-garage")||"{}"); const map={ratchet:"ratchet",jack:"floorJack",impact:"impact",torque:"torqueWrench"}; for(const [old,id] of Object.entries(map))if((g.bag||[]).includes(old))v.tools[id]=Math.max(1,v.tools[id]||0); }catch(e){}
 return v;
}
function ngCatalogLevel(v){if(localStorage.getItem("tenmm-tester")==="1")return MAX_LEVEL;return Math.max(1,Number(v.highestCompleted)||0,(Number(localStorage.getItem("tenmm-escape-best"))||1)-1);}
function ngPurchase(id,upgrade=false){
 const item=Object.prototype.hasOwnProperty.call(NG_CATALOG,id)?NG_CATALOG[id]:null;
 if(!item)return {ok:false,reason:"Unknown item"};
 try{
 const v=ngInventory(), owned=v[item.kind][id]||0;
 if(ngCatalogLevel(v)<item.level)return {ok:false,reason:"Level "+item.level+" required"};
 if(upgrade && (item.kind!=="tools"||!owned||owned>=3))return {ok:false,reason:"Upgrade unavailable"};
 if(!upgrade && item.kind==="tools"&&owned)return {ok:false,reason:"Already owned"};
 const testing=localStorage.getItem("tenmm-tester")==="1";
 const cost=testing?0:upgrade?owned*250:item.price, gears=testing?0:upgrade?owned*2:0;
 if(!testing && upgrade && owned===2 && ((v.materials.blueprintFragment||0)<1 || ngCatalogLevel(v)<50))return {ok:false,reason:"Master tier requires level 50 and a blueprint fragment"};
 const blueprint=!testing&&upgrade&&owned===2?1:0;
 const requiredLevel=upgrade?Math.max(item.level,owned===1?10:50):item.level;
 if(ngCatalogLevel(v)<requiredLevel)return {ok:false,reason:"Level "+requiredLevel+" required"};
 if(blueprint&&(v.materials.blueprintFragment||0)<blueprint)return {ok:false,reason:"Need 1 blueprint fragment"};

 if(totalCoins<cost||(v.materials.upgradeGear||0)<gears)return {ok:false,reason:"Need "+cost+" coins and "+gears+" gears"};
 v[item.kind][id]=owned+1;
 if(gears)v.materials.upgradeGear-=gears;
 if(blueprint)v.materials.blueprintFragment-=blueprint;
 const old=localStorage.getItem("tenmm-nextgen-inventory");
 localStorage.setItem("tenmm-nextgen-inventory",JSON.stringify(v));
 try{localStorage.setItem("tenmm-coins",totalCoins-cost);}catch(e){if(old===null)localStorage.removeItem("tenmm-nextgen-inventory");else localStorage.setItem("tenmm-nextgen-inventory",old);throw e;}
 totalCoins-=cost;
 $("coinsCount").textContent=totalCoins;
 return {ok:true};
 }catch(e){return {ok:false,reason:"Inventory unavailable"};}
}

function ngSafeRender(){if(!ngBootReady)return;render();}
var ngBootReady=false;
const canvas = document.getElementById("scene"),
  ctx = canvas.getContext("2d"),
  W = 600,
  H = 460,
  ground = 373,
  $ = (id) => document.getElementById(id);
window.PressArt?.bind(ctx);
const garageScenes = [
  "garage-art-1.jpg",
  "garage-art-2.jpg",
  "garage-art-3.jpg",
].map((src) => {
  const im = new Image();
  im.onload = () => {
    if (ngBootReady && state !== "running") ngSafeRender();
  };
  im.src = src;
  return im;
});
// Locations: every 25 levels the socket escapes somewhere new. Drop bg-<key>.jpg next to index.html to use real art;
// until then the garage art is color-graded as a stand-in.
const THEMES = [
  { key: "garage", name: "THE GARAGE" },
  { key: "driveway", name: "THE DRIVEWAY", tint: "#ffb47e", fx: "dusk" },
  { key: "parking", name: "PARKING GARAGE", tint: "#5d74b0", fx: "night" },
  { key: "junkyard", name: "THE JUNKYARD", tint: "#d2ad73", fx: "dust" },
  { key: "partsstore", name: "PARTS STORE", tint: "#eef4ff" },
  { key: "dealership", name: "DEALER SERVICE", tint: "#dbe6ff" },
  { key: "pitlane", name: "PIT LANE", tint: "#ffd8a3", fx: "dusk" },
  { key: "snow", name: "SNOWY ROADSIDE", tint: "#c8dcff", fx: "snow" },
  // levels 201-400
  { key: "engineshop", name: "ENGINE SHOP" },
  { key: "repairshop", name: "MAIN STREET REPAIR", fx: "dusk" },
  { key: "autoparts", name: "AUTO PARTS PLAZA" },
  { key: "usedcars", name: "USED CAR LOT", fx: "dusk" },
  { key: "carwash", name: "NEON CAR WASH", fx: "night" },
  { key: "salvage", name: "SALVAGE YARD", fx: "dust" },
  { key: "servicecenter", name: "SERVICE CENTER", fx: "dusk" },
  { key: "evtech", name: "EV TECH CENTER", fx: "night" },
  // levels 401-550
  { key: "gasstation", name: "RAINY GAS STATION", fx: "rain" },
  { key: "towyard", name: "THE TOW YARD", fx: "dusk" },
  { key: "diesel", name: "DIESEL SHOP" },
  { key: "carshow", name: "CLASSIC CAR SHOW" },
  { key: "dragstrip", name: "DRAG STRIP", fx: "night" },
  { key: "offroad", name: "OFF-ROAD TRAIL", fx: "dust" },
  // levels 551-600
  { key: "factory", name: "CAR FACTORY" },
  { key: "mobile", name: "MOBILE MECHANIC", fx: "dusk" },
  // levels 601+
  { key: "tireshop", name: "THE TIRE SHOP" },
  { key: "paintshop", name: "PAINT & BODY SHOP" },
  { key: "motoshop", name: "MOTORCYCLE GARAGE", fx: "dusk" },
  { key: "barnfind", name: "BARN FIND", fx: "dust" },
  { key: "mountain", name: "MOUNTAIN PASS", fx: "dusk" },
  { key: "truckstop", name: "TRUCK STOP", fx: "night" },
  { key: "dyno", name: "DYNO TUNING BAY" },
  { key: "desert", name: "DESERT HIGHWAY", fx: "dust" },
];
const MAX_LEVEL = THEMES.length * 25;
const themeArt = {};
function themeOf(l) {
  return THEMES[Math.min(THEMES.length - 1, Math.floor((l - 1) / 25))];
}
function loadTheme(t) {
  if(window.PressArt)return;
  if (themeArt[t.key]) return;
  // panoramas are big: keep only the current location (and the next one) in memory
  for (const k in themeArt) if (k !== t.key && k !== themeOf(Math.min(MAX_LEVEL, level + 1)).key) { themeArt[k].src = ""; delete themeArt[k]; }
  const im = new Image();
  themeArt[t.key] = im;
  im.onload = () => {
    sliceWide(im);
    if (ngBootReady && state !== "running") ngSafeRender();
  };
  const original = "bg-" + t.key + ".jpg";
  if (t.key === "garage") {
    im.onerror = () => { im.onerror = null; im.src = original; };
    im.src = "workshop-stage.webp";
  } else im.src = original;
}
// The location panoramas are up to 8,900 px wide. iPhone graphics chips can't hold a picture wider
// than 8,192 px (older ones 4,096), so drawing them straight made the phone redraw them the slow way
// every frame: the game stuttered and froze for a second or more. Cut them once into 1,024 px strips.
const SLICE = 1024;
function sliceWide(im) {
  const w = im.naturalWidth, h = im.naturalHeight;
  if (!w || w <= 2048 || im._slices) return;
  const sliceT = performance.now();
  const out = [];
  for (let x = 0; x < w; x += SLICE) out.push({ x, w: Math.min(SLICE, w - x), c: null });
  im._slices = out;
  // the picture is decoded once and copied strip by strip (cropping with createImageBitmap would
  // decode the whole JPEG again for every strip)
  for (const s of out) {
    try {
      const c = document.createElement("canvas"); c.width = s.w; c.height = h;
      c.getContext("2d").drawImage(im, s.x, 0, s.w, h, 0, 0, s.w, h); s.c = c;
    } catch (e) { im._slices = null; return; }
  }
  if (window.DIAG) DIAG("background cut " + w + "px in " + Math.round(performance.now() - sliceT) + "ms");
}
// draws a whole background picture into (dx, dy, dw, dh), strip by strip when it has been cut up.
// screenX maps a local x to the screen so strips that are off screen are skipped.
function drawWideImage(im, dx, dy, dw, dh, screenX) {
  const sl = im._slices;
  if (!sl) {
    ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, dx, dy, dw, dh);
    return true;
  }
  const k = dw / im.naturalWidth;
  for (const s of sl) {
    const x = dx + s.x * k, w = s.w * k + 0.6;
    const a = screenX(x), b = screenX(x + w);
    if (Math.max(a, b) < -2 || Math.min(a, b) > W + 2) continue;
    ctx.drawImage(s.c, 0, 0, s.w, im.naturalHeight, x, dy, w, dh);
  }
  return true;
}
function sceneList() {
  const t = themeOf(level),
    im = themeArt[t.key];
  if (im && im.complete && im.naturalWidth)
    return { imgs: [im], real: true, t };
  return { imgs: garageScenes, real: t.key === "garage", t };
}
let flakes = [];
function weather(t) {
  if (t.fx === "snow") {
    if (flakes.length < 70)
      for (let i = 0; i < 70; i++)
        flakes.push({
          x: Math.random() * W,
          y: Math.random() * (H + OFF) - OFF,
          r: 1 + Math.random() * 2.6,
          v: 0.5 + Math.random() * 1.2,
          d: Math.random() * 6,
        });
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const f of flakes) {
      f.y += f.v;
      f.x += Math.sin((frames + f.d * 40) * 0.02) * 0.4 - 0.6;
      if (f.y > H) {
        f.y = -OFF;
        f.x = Math.random() * W;
      }
      if (f.x < 0) f.x += W;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fill();
    }
  } else if (t.fx === "dust") {
    ctx.fillStyle = "rgba(255,230,180,.35)";
    for (let i = 0; i < 24; i++) {
      const x = (i * 97 + frames * (0.6 + (i % 3) * 0.3)) % W,
        y = ground - 40 - ((i * 53) % 220) + Math.sin(frames * 0.03 + i) * 6;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + (i % 3), 0, 7);
      ctx.fill();
    }
  } else if (t.fx === "rain") {
    // slanted rain streaks over the scene
    ctx.strokeStyle = "rgba(190,215,255,.32)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const x = (i * 71 + frames * 7.5) % (W + 60) - 30, y = ((i * 131 + frames * 13) % (ground + OFF)) - OFF;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16);
    }
    ctx.stroke();
  } else if (t.fx === "night") {
    const g = ctx.createRadialGradient(
      W * 0.5,
      -OFF,
      20,
      W * 0.5,
      -OFF,
      H + OFF,
    );
    g.addColorStop(0, "rgba(255,240,190,.18)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, -OFF, W, H + OFF);
  }
}
const premiumGarage = new Image();
let premiumReady = false;
premiumGarage.onload = () => {
  premiumReady = true;
  if (ngBootReady && state !== "running") ngSafeRender();
};
premiumGarage.onerror = () => {
  premiumReady = false;
};
const chaserSprites = {};
for (const [key, src] of Object.entries({
  hand: "chaser-hand.svg",
  magnet: "chaser-magnet.webp",
})) {
  const im = new Image();
  im.src = src;
  chaserSprites[key] = im;
}
const finishSprites = {};
for (const [key, src] of Object.entries({
  car: "finish-car.svg",
  car1: "car-1.webp",
  car2: "car-2.webp",
  car3: "car-3.webp",
  car4: "car-4.webp",
  car5: "car-5.webp",
  car6: "car-6.webp",
  car7: "car-7.webp",
  bench: "finish-workbench.webp",
  cart: "finish-toolcart.webp",
})) {
  const im = new Image();
  im.onload = () => {
    if (ngBootReady && state !== "running") ngSafeRender();
  };
  im.src = src + (key==="bench"||key==="cart"?"?v=2":"");
  im.onerror = () => {
    if (src.endsWith(".webp") && !im.datasetFallback) {
      im.datasetFallback = "1";
      im.src = "finish-car-detail-" + key.slice(3).toLowerCase() + ".svg";
    }
  };
  finishSprites[key] = im;
}
{
  const im = new Image();
  im.onload = () => {
    if (ngBootReady && state !== "running") ngSafeRender();
  };
  im.src = window.PressArt ? "redline-art/finish-engine.webp?v=2" : "finish-engine.webp";
  finishSprites.engine = im;
}
const powerSprites = {};
for (const k of ["shield", "slow", "spring", "boost", "magnet"]) {
  const im = new Image();
  im.src = "power-" + k + ".webp";
  powerSprites[k] = im;
}
const coinSprite = new Image();
coinSprite.src = "coin.webp";
const gloveSprite = new Image();
gloveSprite.src = "chaser-glove.webp";
chaserSprites.glove = gloveSprite;
const magnetArt = new Image();
magnetArt.src = "chaser-magnet.webp";
chaserSprites.magnetArt = magnetArt;
const heroSprites = {};
const ngMascotSprite = new Image();
ngMascotSprite.src = "mascot.webp";
const ngFrames = {male:{},female:{}};
function ngGender(){return equippedSkin()==="chromequeen"?"female":"male";}
function ngStarter(){return ["chrome","chromequeen"].includes(equippedSkin()) && !Object.values(equippedLooks()).some(Boolean);}
function ngPortrait(id, motion="idle"){const gender=id==="chromequeen"?"female":"male";return "nextgen-sprites/sprites/"+gender+"/"+motion+"/01.webp?v=1202z";}
function ngImageFallback(im,id){im.onerror=()=>{im.onerror=null;im.src=id==="chromequeen"?skinFile("chromequeen"):"mascot.webp";};}
let ngMotion = "", ngMotionStart = 0, ngWasAir = false;
for (const gender of ["male","female"]) for (const [name,count] of Object.entries({idle:gender==="male"?4:1,run:8,takeoff:gender==="male"?3:4,air:4,boost:4,fall:4,land:4,roll:gender==="male"?4:6,hit:4,recover:gender==="male"?4:2,victory:4,defeat:4})) {
  ngFrames[gender][name] = Array.from({length:count},(_,i) => { const im = new Image(); im.src="nextgen-sprites/sprites/"+gender+"/"+name+"/"+String(i+1).padStart(2,"0")+".webp?v=1202z"; return im; });
}
const ngBoundsCache = new WeakMap();
function ngVisibleBounds(im) {
  if (ngBoundsCache.has(im)) return ngBoundsCache.get(im);
  const w=im.naturalWidth,h=im.naturalHeight;
  if(!w||!h) return {x:0,y:0,w:1,h:1};
  let b={x:0,y:0,w,h};
  try {
    const c=document.createElement("canvas"); c.width=w;c.height=h;
    const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0);
    const d=g.getImageData(0,0,w,h).data;
    let x0=w,y0=h,x1=-1,y1=-1;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      if(d[i+3]<100)continue;
      const red=d[i],green=d[i+1],blue=d[i+2];
      if(blue>red+35 && blue>green+10)continue;
      if(red>170&&green>145&&blue>110&&red-green<55&&green-blue<65)continue;
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
    }
    if(x1>x0&&y1>y0)b={x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};
  }catch(e){}
  ngBoundsCache.set(im,b);return b;
}
function ngDrawAligned(ctx,im,reference){
  const b=ngVisibleBounds(im),ref=ngVisibleBounds(reference);
  const target=114*ref.h/reference.naturalHeight;
  if (ngMotion === "run") {
    const k=114/reference.naturalHeight;
    ctx.drawImage(im,-im.naturalWidth*k/2,-im.naturalHeight*k,im.naturalWidth*k,im.naturalHeight*k);
    return;
  }
  const k=Math.min(target/Math.max(1,b.h), 150/im.naturalHeight);
  // Keep the complete sprite inside the upper canvas edge without changing physics.
  const top=player.y+player.r-(b.y+b.h)*k;
  const visualOffset=Math.max(0, -OFF+4-top);
  ctx.translate(0,visualOffset);
  ctx.drawImage(im,-(b.x+b.w/2)*k,-(b.y+b.h)*k,im.naturalWidth*k,im.naturalHeight*k);
}
function ngCurrentFrame(airborne) {
  const now = performance.now();
  let motion = state === "ready" ? "idle" : state !== "running" ? (ngMotion || "idle") : airborne ? (player.vy >= 0 ? "fall" : player.jumps > 1 ? "boost" : ngMotion === "takeoff" && now-ngMotionStart < 180 || !ngWasAir ? "takeoff" : "air") : ngWasAir || (ngMotion === "land" && now-ngMotionStart < 220) ? "land" : "run";
  if (motion === "run" && boost > 0) motion = "roll";
  if (motion !== ngMotion) { ngMotion = motion; ngMotionStart = now; }
  ngWasAir = airborne;
  const frames = ngFrames[ngGender()];
  const seq = frames[motion] || frames.run;
  const interval = motion === 'run' ? Math.max(75, 100 - Math.min(25,level*.08)) : 65;
  const n = Math.floor((now-ngMotionStart)/interval);
  const im = seq[motion === "idle" ? 0 : ["run","roll"].includes(motion) ? n % seq.length : Math.min(n,seq.length-1)];
  const fallback = ngFrames[ngGender()].run.find(f=>f.complete&&f.naturalWidth) || ngFrames[ngGender()].idle[0];
  return im && im.complete && im.naturalWidth ? im : fallback && fallback.complete && fallback.naturalWidth ? fallback : ngMascotSprite;
}

for (const [key, src] of Object.entries({
  socket: "mascot.webp",
  toolboxOpen: "toolbox-open.webp",
  toolboxClosed: "toolbox-closed.webp",
})) {
  const im = new Image();
  im.onload = () => {
    if (ngBootReady && state !== "running") ngSafeRender();
  };
  im.src = src + (src.startsWith("toolbox-")?"?v=2":"");
  heroSprites[key] = im;
}
const toolSprites = {};
for (const kind of [
  "prybar",
  "phillips",
  "flathead",
  "wrench",
  "ratchet",
  "bolt",
  "nut",
  "meter",
  "jack",
  "floorjack",
  "flashlight",
  "tire",
  "drainpan",
  "evilsocket",
  "screw",
  "cone",
  "ball",
  "snowball",
  "wetsign",
  "dolly",
  "cart",
  "piston",
  "creeper",
  "tubeman",
  "brush",
  "hubcap",
  "drum",
  "cone",
  "tire",
  "piston",
  "hubcap",
  "battery",
]) {
  const im = new Image();
  im.src = "tool-" + kind + ".webp" + (kind==="cart"?"?v=2":"");
  im.onerror = () => {
    if (!im.datasetFallback) {
      im.datasetFallback = "1";
      im.src = "obstacle-" + kind + ".svg";
    }
  };
  toolSprites[kind] = im;
}
const art = {};
["socket10"].forEach((n) => {
  let im = new Image();
  art[n] = im;
  im.src = n + ".png";
});
let OFF = 150,
  CH = 610;
const settings = loadSettings();
// Layout is applied after all game declarations initialize.
let level = Math.max(
    1,
    Math.min(MAX_LEVEL, +(localStorage.getItem("tenmm-escape-current") || 1)),
  ),
  best = Math.max(
    1,
    Math.min(MAX_LEVEL, +(localStorage.getItem("tenmm-escape-best") || 1)),
  ),
  state = "menu",
  player = {
    x: 118,
    y: ground - 22,
    vy: 0,
    r: 22,
    angle: 0,
    jumps: 0,
    flightMode: false,
  },
  scroll = 0,
  world = 2300,
  obstacles = [],
  powerups = [],
  last = 0,
  frames = 0,
  shield = 0,
  slow = 0,
  boost = 0,
  goalMode = "under",
  chase = "none",
  soundOn = settings.sfx,
  tutorialSeen = localStorage.getItem("tenmm-tutorial") === "yes",
  storySeen = localStorage.getItem("tenmm-story") === "yes",
  tutorialStep = 0,
  mode = "adventure",
  rafId = 0,
  jumpBuffer = 0,
  lastJumpInput = 0;
const TOOL_SIZE = {
  prybar: [116, 50],
  phillips: [56, 73],
  flathead: [51, 73],
  wrench: [118, 50],
  ratchet: [116, 51],
  bolt: [58, 54],
  screw: [46, 62],
  nut: [54, 46],
  meter: [78, 70],
  jack: [74, 72],
  floorjack: [118, 59],
  flashlight: [114, 48],
  drainpan: [92, 59],
  evilsocket: [64, 57],
};
const TOOL_NAME = {
  wrench: "a wrench",
  prybar: "a pry bar",
  jack: "a jack stand",
  floorjack: "a floor jack",
  flashlight: "a flashlight",
  drainpan: "an oil drain pan",
  evilsocket: "an evil 12-point socket",
  screw: "a sharp screw",
  ratchet: "a ratchet",
  phillips: "a screwdriver",
  flathead: "a screwdriver",
  bolt: "a bolt",
  nut: "a nut",
  meter: "a multimeter",
};
const kinds = [
    "wrench",
    "prybar",
    "ratchet",
    "phillips",
    "flathead",
    "bolt",
    "nut",
    "meter",
    "jack",
    "floorjack",
    "flashlight",
    "drainpan",
    "evilsocket",
    "screw",
  ],
  destinations = ["TOOLBOX", "TOOL CART", "CAR", "WORKBENCH"];
function rnd(seed) {
  let x = Math.sin(seed * 127.1 + level * 83.7 + (window.runSeed || 0)) * 43758.5453;
  return x - Math.floor(x);
}
let ngRoadside=null;
const NG_ROADSIDE=[{name:"Fuel delivery",level:1,kit:["Fuel container"]},{name:"Jump start",level:5,kit:["Jump pack","Gloves","Multimeter"]},{name:"Vehicle lockout",level:10,kit:["Lockout kit"]},{name:"Flat tire & spare",level:15,kit:["Jack","Chocks","Lug wrench","Torque wrench","Pressure gauge"]},{name:"Battery replacement",level:20,kit:["Battery","Ratchet","Sockets"]},{name:"Emergency tire plug",level:25,kit:["Plug kit","Pliers","Inflator"]}];
function ngRoadsideStart(i){const m=NG_ROADSIDE[i];if(!m||ngCatalogLevel(ngInventory())<m.level)return;if(ngRoadside)return;if(window.FX&&FX.roadsideReset)FX.roadsideReset();ngRoadside={...m,previous:level};level=m.level;start.retry=true;start();}
const NG_ROADSIDE_PAY={"Fuel delivery":12,"Jump start":16,"Vehicle lockout":20,"Flat tire & spare":24,"Battery replacement":28,"Emergency tire plug":32};
function ngRoadsideStats(){try{return JSON.parse(localStorage.getItem("tenmm-roadside-stats")||"null")||{jobs:0,stars:0,perfect:0,byJob:{}}}catch(e){return {jobs:0,stars:0,perfect:0,byJob:{}}}}
function ngRecordRoadside(name,mistakes){const stars=Math.max(1,5-Math.max(0,mistakes));const stats=ngRoadsideStats();stats.jobs++;stats.stars+=stars;if(stars===5)stats.perfect++;stats.byJob=stats.byJob||{};const j=stats.byJob[name]||(stats.byJob[name]={jobs:0,stars:0});j.jobs++;j.stars+=stars;let saved=true;try{localStorage.setItem("tenmm-roadside-stats",JSON.stringify(stats))}catch(e){saved=false}return " • CUSTOMER RATING: "+"★".repeat(stars)+"☆".repeat(5-stars)+(saved?"":" • Rating not saved");}
function ngRoadsidePay(name,mistakes=0){const base=Math.max(1,Math.round(NG_ROADSIDE_PAY[name]*Math.max(.5,1-.1*mistakes)));const bonus=Math.round(base*.25);return {base,bonus,reward:runCoins+base+bonus};}
function ngTireRepair(){
 const mission=ngRoadside;if(!mission||mission.name!=="Emergency tire plug")return;
 const sidewall=Math.random()<.35;
 const steps=[["Inspect tire and locate damage","inspect"],["Identify the damaged area",sidewall?"sidewall":"tread"],["Choose appropriate service",sidewall?"refer":"assess"],...(sidewall?[["Arrange replacement or recovery","recover"]]:[["Confirm temporary mobility option is permitted","temporary"],["Simulate authorized temporary service","service"],["Verify pressure and arrange internal inspection","pressure"]]),["Explain limitations and follow-up","handoff"]];
 let step=0,mistakes=0,paid=false;
 function clear(){document.getElementById("ngTireBoard")?.remove();$("go").style.display="";$("menuExtra").style.display="none";}
 function next(){if(ngRoadside!==mission||paid)return;clear();if(step<steps.length){
 const [title,target]=steps[step];popup(title,"Select the appropriate component or action. Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • TIRE SERVICE • "+(step+1)+"/"+steps.length;
 const board=document.createElement("div");board.id="ngTireBoard";board.style.cssText="width:min(100%,360px);margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;padding:4px;box-sizing:border-box";
 board.innerHTML='<svg viewBox="0 0 360 128" style="width:100%;max-height:128px" aria-hidden="true"><rect x="104" y="6" width="152" height="116" rx="34" fill="#111921" stroke="#8293a0" stroke-width="3"/><rect x="137" y="9" width="86" height="110" rx="10" fill="#34424e"/><path d="M151 10v108m29-108v108m29-108v108" stroke="#111921" stroke-width="6"/><path d="M137 28l86 15m-86 13l86 15m-86 13l86 15" stroke="#111921" stroke-width="4"/><circle cx="'+(sidewall?119:181)+'" cy="64" r="9" fill="'+(step>=5&&!sidewall?'#65d48e':'#f3b84f')+'" stroke="#f9e4b2" stroke-width="2"/><path d="M'+(sidewall?119:181)+' 59v10" stroke="#17232e" stroke-width="3"/><text x="53" y="64" fill="#c7d7e3" font-size="12" text-anchor="middle">SIDEWALL</text><text x="305" y="64" fill="#c7d7e3" font-size="12" text-anchor="middle">TREAD</text></svg>';
 if(window.PressArt)redJob(board,5,sidewall?"Damage on outer sidewall":"Damage in central tread");
 const controls=document.createElement("div");controls.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px";
 const choices=[["inspect","Inspect"],["tread","Tread"],["sidewall","Sidewall"],["refer","Reject unsafe repair"],["assess","Assess tread damage"],["recover","Arrange recovery"],["temporary","Verify temporary option"],["service","Simulate service"],["pressure","Pressure check"],["handoff","Customer handoff"]];
 const groups=[["inspect","service"],["tread","sidewall"],["refer","assess"],["recover","temporary"],["service","recover"],["pressure","service"],["handoff","service"]];
 const pair=target==="handoff"?["handoff","service"]:groups[step]||[target,"inspect"];if(!pair.includes(target))pair[0]=target;
 for(const [id,label] of choices.filter(c=>pair.includes(c[0]))){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="min-height:36px;border:1px solid #e8c15d;border-radius:7px;background:#263746;color:white;font:bold 11px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!board.isConnected)return;if(id===target){step++;next()}else{mistakes++;$("details").textContent="Incorrect action. Mistakes: "+mistakes;}};controls.append(b);}board.append(controls);$("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{clear();ngRoadsideExit();showMenu();};return;}
 const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Reward could not be saved.","RETRY SAVE",next,"hero");return;}paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;popup(sidewall?"RECOVERY ARRANGED":"TIRE SERVICE COMPLETE","Route coins: "+runCoins+" • Service: "+base+" • Bonus: "+bonus+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");
 }next();
}
function ngFinalRoadsideRepair(){
 if(ngRoadside&&ngRoadside.name==="Emergency tire plug"){ngTireRepair();return;}
 const mission=ngRoadside;if(!mission||mission.name!=="Vehicle lockout")return;
 let step=0,mistakes=0,paid=false,matched=0;
 const tokens=["circle","triangle","square","diamond"],sequence=Array.from({length:4},()=>tokens[Math.floor(Math.random()*tokens.length)]);
 function clear(){document.getElementById("ngLockBoard")?.remove();$("go").style.display="";$("menuExtra").style.display="none";}
 function next(){if(ngRoadside!==mission||paid)return;clear();if(step===4){finish();return;}
 const titles=["Verify customer authorization","Check for occupants and emergencies","Match fictional service tokens","Confirm access with customer"];
 popup(titles[step],"Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • VEHICLE LOCKOUT • "+(step+1)+"/4";
 const board=document.createElement("div");board.id="ngLockBoard";board.style.cssText="width:min(100%,360px);margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;padding:8px;box-sizing:border-box";
 board.innerHTML='<svg viewBox="0 0 360 100" style="width:100%;max-height:100px" aria-hidden="true"><path d="M22 85V45L70 35L105 9H220L260 35L325 48V85Z" fill="#c18b36" stroke="#101c26" stroke-width="4"/><path d="M83 35L110 15H157V35Z M165 15H215L245 35H165Z" fill="#badce9" stroke="#263b49" stroke-width="3"/><circle cx="77" cy="83" r="15" fill="#141b22" stroke="#80909e" stroke-width="3"/><circle cx="275" cy="83" r="15" fill="#141b22" stroke="#80909e" stroke-width="3"/><rect x="155" y="45" width="50" height="34" rx="6" fill="#263746" stroke="#e8c15d" stroke-width="2"/><path d="M171 57v-5a9 9 0 0 1 18 0v5" stroke="#e8c15d" stroke-width="3" fill="none"/><rect x="168" y="57" width="24" height="15" rx="3" fill="'+(step===3?'#65d48e':'#e8c15d')+'"/></svg>';
 if(window.PressArt)redJob(board,2,"Access verification");
 const controls=document.createElement("div");controls.style.cssText="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px";
 const glyph={circle:"●",triangle:"▲",square:"■",diamond:"◆"};
 if(step===2){const hint=document.createElement("p");hint.style.cssText="color:#ffe4a0;text-align:center;font:bold 18px system-ui;margin:4px";hint.textContent="SERVICE TOKEN "+(matched+1)+"/4: "+glyph[sequence[matched]];board.append(hint);}
 const options=step===0?[["authorized","Confirm authorization"],["skip","Skip authorization"]]:step===1?[["safe","Confirm safe situation"],["skip","Ignore safety check"]]:step===2?tokens.map(t=>[t,glyph[t]+" "+t]):[["confirm","Confirm with customer"],["skip","Skip confirmation"]];
 const target=step===0?"authorized":step===1?"safe":step===2?sequence[matched]:"confirm";
 for(const [id,label] of options){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="min-height:42px;border:1px solid #e8c15d;border-radius:7px;background:#263746;color:white;font:bold 12px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!board.isConnected)return;if(id!==target){mistakes++;$("details").textContent="Incorrect action. Mistakes: "+mistakes;return;}if(step===2){matched++;if(matched===sequence.length)step++;}else step++;next();};controls.append(b);}
 board.append(controls);$("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{clear();ngRoadsideExit();showMenu();};
 }
 function finish(){if(paid||ngRoadside!==mission)return;const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Reward could not be saved.","RETRY SAVE",finish,"hero");return;}paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;popup("CUSTOMER ACCESS CONFIRMED","Route coins: "+runCoins+" • Service: "+base+" • Bonus: "+bonus+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");}
 next();
}
function ngBatteryRepair(){
 const mission=ngRoadside;if(!mission||mission.name!=="Battery replacement")return;
 const steps=[["Prepare vehicle and verify battery specifications","prepare"],["Disconnect negative terminal first","negative"],["Disconnect positive terminal","positive"],["Remove battery hold-down","hold"],["Lift old battery upright","battery"],["Seat correct replacement battery","battery"],["Secure battery hold-down","hold"],["Reconnect positive terminal first","positive"],["Reconnect negative terminal","negative"],["Verify connections and required resets","verify"]];
 let step=0,mistakes=0,paid=false;
 function clear(){document.getElementById("ngBatteryBoard")?.remove();$("go").style.display="";$("menuExtra").style.display="none";}
 function next(){if(ngRoadside!==mission||paid)return;clear();if(step<steps.length){const [title,target]=steps[step];popup(title,"Tap the correct component. Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • BATTERY REPLACEMENT • "+(step+1)+"/"+steps.length;
 const board=document.createElement("div");board.id="ngBatteryBoard";board.style.cssText="position:relative;width:min(100%,360px);aspect-ratio:2/1;margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;overflow:hidden";
 const present=step!==5,negative=step<2||step>=9,positive=step<3||step>=8,hold=step<4||step>=7;
 board.innerHTML='<svg viewBox="0 0 360 180" style="width:100%;height:100%" aria-hidden="true"><rect x="66" y="32" width="228" height="133" rx="12" fill="#101921" stroke="#758b9b" stroke-width="4"/><rect x="80" y="48" width="200" height="104" rx="7" fill="#283846"/>'+(present?'<rect x="92" y="53" width="176" height="95" rx="8" fill="'+(step>=6?'#3c596b':'#4b4d52')+'" stroke="#bac9d3" stroke-width="3"/><rect x="107" y="83" width="146" height="42" rx="4" fill="#16242e"/><text x="180" y="102" fill="#f0d28b" text-anchor="middle" font-size="15" font-weight="bold">'+(step>=6?'NEW BATTERY':'OLD BATTERY')+'</text><text x="180" y="117" fill="#c4d3df" text-anchor="middle" font-size="11">12V</text><circle cx="116" cy="62" r="13" fill="#bd343c" stroke="#f6b2b2" stroke-width="2"/><circle cx="244" cy="62" r="13" fill="#101820" stroke="#a3b1bd" stroke-width="2"/><path d="M109 62h14m-7-7v14M237 62h14" stroke="white" stroke-width="2"/>':'<text x="180" y="103" fill="#a9c0cf" text-anchor="middle" font-size="16">EMPTY BATTERY TRAY</text>')+(positive?'<path d="M25 22Q65 16 116 62" stroke="#ee4952" stroke-width="8" fill="none"/>':'')+(negative?'<path d="M335 22Q295 16 244 62" stroke="#080e14" stroke-width="8" fill="none"/>':'')+(hold?'<rect x="86" y="130" width="188" height="12" rx="3" fill="#b9c5cf" stroke="#465965" stroke-width="2"/>':'')+'</svg>';
 if(window.PressArt)redJob(board,4,!present?"Battery removed":(positive?"Positive on":"Positive off")+" • "+(negative?"Negative on":"Negative off")+" • "+(hold?"Secured":"Loose"));
 const points=[["prepare","Prepare",12,13],["positive","Positive +",32,34],["negative","Negative −",68,34],["battery",present?"Battery":"Install battery",50,57],["hold","Hold-down",50,78],["verify","Verify",88,13]];
 for(const [id,label,x,y] of points){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;transform:translate(-50%,-50%);min-height:30px;padding:4px 6px;border:1px solid #e8c15d;border-radius:7px;background:#182633ed;color:white;font:bold 10px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!board.isConnected)return;if(id===target){step++;next();}else{mistakes++;$("details").textContent="Incorrect component. Try again. Mistakes: "+mistakes;}};board.append(b);}
 $("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{clear();ngRoadsideExit();showMenu();};return;}
 const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Reward could not be saved.","RETRY SAVE",next,"hero");return;}paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;popup("BATTERY REPLACED","Route coins: "+runCoins+" • Service: "+base+" • Bonus: "+bonus+" • Mistakes: "+mistakes+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");
 }next();
}
function ngSpareRepair(){
 const mission=ngRoadside;if(!mission||mission.name!=="Flat tire & spare")return;
 const steps=[["Secure vehicle","Park safely and apply parking brake","Raise vehicle immediately"],["Chock wheels","Place wheel chocks","Remove chocks"],["Loosen lug nuts","Loosen slightly while wheel is grounded","Remove all nuts immediately"],["Position jack","Use manufacturer-approved lifting point","Place jack under body panel"],["Raise vehicle","Raise only enough to clear tire","Lift as high as possible"],["Remove flat","Remove loosened nuts and wheel","Remove jack"],["Install spare","Mount spare and hand-start nuts","Force nuts on with impact"],["Lower vehicle","Lower until tire contacts ground","Tighten fully while suspended"]];
 let step=0,mistakes=0,paid=false,order=[],board=null;
 function clear(){if(board){board.remove();board=null;}$("menuExtra").style.display="none";$("menuExtra").onclick=null;}
 function finish(){if(paid||ngRoadside!==mission)return;clear();$("go").style.display="";const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Reward could not be saved.","RETRY SAVE",finish,"hero");return;}paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;popup("SPARE INSTALLED","Route coins: "+runCoins+" • Service: "+base+" • Bonus: "+bonus+" • Mistakes: "+mistakes+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");}
 function torque(){clear();popup("TORQUE THE LUG NUTS","Choose any starting lug, then tighten in a star pattern to the vehicle specification.","CONTINUE",()=>{},"hero");$("go").style.display="none";board=document.createElement("div");board.dataset.ngRepair="1";board.style.cssText="position:relative;width:190px;height:190px;margin:8px auto;border:8px solid #8995a1;border-radius:50%;background:radial-gradient(circle,#303b46 20%,#78838e 22%,#202a34 65%);";const buttons=[];for(let i=0;i<5;i++){const b=document.createElement("button");b.textContent="⬡";b.setAttribute("aria-label","Lug "+(i+1));const angle=-Math.PI/2+i*Math.PI*2/5;b.style.cssText="position:absolute;width:44px;height:44px;padding:0;border-radius:50%;font-size:26px;left:"+(73+60*Math.cos(angle))+"px;top:"+(73+60*Math.sin(angle))+"px;";b.onclick=()=>{if(ngRoadside!==mission||paid||order.includes(i))return;const delta=order.length?(i-order[order.length-1]+5)%5:0;if(order.length&&delta!==(order.length===1?delta:((order[1]-order[0]+5)%5))||order.length===1&&delta!==2&&delta!==3){mistakes++;$("details").textContent="Use the star pattern. Mistakes: "+mistakes;return;}order.push(i);b.disabled=true;b.style.background="#258653";if(order.length===5){clear();$("go").style.display="";popup("FINAL CHECK","Fully lower vehicle, remove jack and check spare pressure and restrictions.","COMPLETE SERVICE",finish,"hero");}};buttons.push(b);board.append(b);}$("go").parentNode.insertBefore(board,$("go"));}
 function next(){if(ngRoadside!==mission||paid)return;clear();if(step===steps.length){torque();return;}
 const targets=["secure","chock","lug","point","jack","wheel","spare","jack"],target=targets[step];popup(steps[step][0],steps[step][1]+" • Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • SPARE INSTALLATION • "+(step+1)+"/"+steps.length;
 board=document.createElement("div");board.dataset.ngRepair="1";board.style.cssText="position:relative;width:min(100%,360px);aspect-ratio:2/1;margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;overflow:hidden";
 const raised=step>=5&&step<=7,removed=step===6,spare=step>=7,y=raised?12:0;
 board.innerHTML='<svg viewBox="0 0 360 180" style="width:100%;height:100%" aria-hidden="true"><rect y="146" width="360" height="34" fill="#46515a"/><g transform="translate(0,-'+y+')"><path d="M20 112V66L65 53L95 22H218L257 53L303 64V112Z" fill="#397f85" stroke="#101c26" stroke-width="4"/><path d="M78 53L103 29H153V53Z M161 29H213L241 53H161Z" fill="#badce9" stroke="#263b49" stroke-width="3"/><circle cx="78" cy="113" r="32" fill="#141b22" stroke="#80909e" stroke-width="3"/><circle cx="78" cy="113" r="17" fill="#b8c6cf"/>'+(removed?'<circle cx="246" cy="113" r="17" fill="#aab9c5" stroke="#344550" stroke-width="4"/>':'<ellipse cx="246" cy="'+(spare?113:118)+'" rx="32" ry="'+(spare?32:27)+'" fill="#141b22" stroke="#80909e" stroke-width="3"/><circle cx="246" cy="113" r="18" fill="#b8c6cf"/>')+'<circle cx="246" cy="113" r="6" fill="#475866"/><path d="M246 101v4m11 5l-4 2m0 10l-4-4m-12 4l4-4m-7-8l4 2" stroke="#28333d" stroke-width="4"/></g>'+(step>=2?'<path d="M34 146h23v-19Z M98 146h23l-23-19Z" fill="#e6b64b" stroke="#573e1a" stroke-width="2"/>':'')+(step>=4?'<path d="M160 146h55m-49-3l43-'+(raised?40:28)+'m-43 0l43 '+(raised?40:28)+'m-48-'+(raised?40:28)+'h54" stroke="#c7d3dc" stroke-width="5" fill="none"/>':'')+(step<7?'<circle cx="326" cy="117" r="25" fill="#151c23" stroke="#aab8c4" stroke-width="3"/><circle cx="326" cy="117" r="12" fill="#aab8c4"/>':'')+'</svg>';
 if(window.PressArt)redJob(board,3,(raised?"Raised":"Lowered")+" • "+(removed?"Wheel off":spare?"Spare mounted":"Flat mounted"));
 const points=[["secure","Secure",15,12],["chock","Chocks",21,82],["lug","Lug nuts",68,49],["point","Lift point",49,59],["jack","Jack",51,84],["wheel","Wheel",68,71],["spare","Spare",90,65]];
 for(const [id,label,x,y] of points){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;transform:translate(-50%,-50%);min-height:30px;padding:4px 5px;border:1px solid #e8c15d;border-radius:7px;background:#182633ed;color:white;font:bold 10px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!b.isConnected)return;if(id===target){step++;next()}else{mistakes++;$("details").textContent="Incorrect component. Mistakes: "+mistakes;}};board.append(b);}
 $("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{clear();$("go").style.display="";ngRoadsideExit();showMenu();};}
 next();
}
function ngJumpRepair(){
 const mission=ngRoadside;if(!mission||mission.name!=="Jump start")return;
 const steps=[["Inspect battery and verify voltage","inspect"],["Connect red clamp to positive","positive"],["Connect black clamp to approved ground","ground"],["Switch on pack and start vehicle","power"],["Switch off jump pack","power"],["Remove ground clamp","ground"],["Remove positive clamp","positive"]];
 let step=0,mistakes=0,paid=false;
 function cleanup(){document.getElementById("ngJumpBoard")?.remove();$("go").style.display="";$("menuExtra").style.display="none";}
 function next(){if(ngRoadside!==mission||paid)return;cleanup();if(step<steps.length){
 const [title,target]=steps[step];popup(title,"Tap the correct component. Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • JUMP START • "+(step+1)+"/"+steps.length;
 const board=document.createElement("div");board.id="ngJumpBoard";board.style.cssText="position:relative;width:min(100%,360px);aspect-ratio:2/1;margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;overflow:hidden";
 board.innerHTML='<svg viewBox="0 0 360 180" style="width:100%;height:100%" aria-hidden="true"><rect x="20" y="48" width="150" height="105" rx="9" fill="#333f4c" stroke="#b6c6d2" stroke-width="3"/><rect x="25" y="60" width="140" height="14" fill="#667785"/><rect x="39" y="32" width="27" height="24" rx="4" fill="#ce3940"/><rect x="126" y="32" width="27" height="24" rx="4" fill="#161b22"/><path d="M45 44h15m-7-7v14M132 44h15" stroke="white" stroke-width="3"/><rect x="45" y="90" width="100" height="34" rx="4" fill="#18242f"/><text x="95" y="112" fill="#e9d39b" text-anchor="middle" font-size="16" font-weight="bold">12V BATTERY</text><rect x="230" y="65" width="105" height="88" rx="12" fill="#a52832" stroke="#d0d8df" stroke-width="3"/><rect x="250" y="78" width="65" height="23" rx="3" fill="#101b23"/><text x="282" y="94" fill="#9be9b1" text-anchor="middle" font-size="13">'+(step===4?'ON':'OFF')+'</text><circle cx="282" cy="124" r="13" fill="#263745" stroke="#e8c15d" stroke-width="2"/><path d="M282 115v9m-5-6a7 7 0 1 0 10 0" stroke="white" fill="none" stroke-width="2"/><rect x="181" y="37" width="32" height="25" rx="5" fill="#aab8c2" stroke="#394b58" stroke-width="3"/><path d="M187 49h20m-16 5h12m-8 5h4" stroke="#24343f" stroke-width="2"/>'+(step>=2&&step<=6?'<path d="M240 72Q190 5 52 43" fill="none" stroke="#f04b51" stroke-width="5"/>':'')+(step>=3&&step<=5?'<path d="M326 72Q310 12 197 49" fill="none" stroke="#101318" stroke-width="6"/>':'')+'</svg>';
 if(window.PressArt)redJob(board,1,step>=3&&step<=5?"Both leads attached":step>=2&&step<=6?"Positive lead attached":"Leads disconnected");
 const points=[["positive","Positive",14,24],["negative","Negative",39,24],["ground","Ground",55,27],["inspect","Inspect",27,61],["power","Power",78,69]];
 for(const [id,label,x,y] of points){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;transform:translate(-50%,-50%);min-height:32px;padding:4px 6px;border:1px solid #e8c15d;border-radius:7px;background:#182633e8;color:white;font:bold 10px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!board.isConnected)return;if(id===target){step++;next();}else{mistakes++;$("details").textContent="Incorrect component. Try again. Mistakes: "+mistakes;}};board.append(b);}
 $("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{cleanup();ngRoadsideExit();showMenu();};return;}
 const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);
 try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Reward could not be saved.","RETRY SAVE",next,"hero");return;}
 paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;popup("JUMP START COMPLETE","Route coins: "+runCoins+" • Service: "+base+" • Bonus: "+bonus+" • Mistakes: "+mistakes+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");
 }next();
}
function ngFuelRepair(){
 const mission=ngRoadside;if(!mission||mission.name!=="Fuel delivery")return;
 const steps=[["Secure vehicle and switch ignition off","secure"],["Check customer fuel specification","spec"],["Select matching approved gasoline container","gas"],["Open fuel access","cap"],["Simulate fuel delivery","fill"],["Secure fuel cap and container","cap"],["Confirm safe completion","verify"]];
 let step=0,mistakes=0,paid=false;
 function clear(){document.getElementById("ngFuelBoard")?.remove();$("go").style.display="";$("menuExtra").style.display="none";}
 function next(){if(ngRoadside!==mission||paid)return;clear();if(step<steps.length){const [title,target]=steps[step];popup(title,"Tap the correct component. Mistakes: "+mistakes,"",()=>{},"hero");$("go").style.display="none";$("eyebrow").textContent="JAV • FUEL DELIVERY • "+(step+1)+"/"+steps.length;
 const board=document.createElement("div");board.id="ngFuelBoard";board.style.cssText="position:relative;width:min(100%,360px);aspect-ratio:2/1;margin:5px auto;background:#17252f;border:2px solid #9aabb8;border-radius:12px;overflow:hidden";
 board.innerHTML='<svg viewBox="0 0 360 180" style="width:100%;height:100%" aria-hidden="true"><rect y="145" width="360" height="35" fill="#47545e"/><path d="M8 120V65L55 48L85 23H180L210 53L225 64V120Z" fill="#a83040" stroke="#101c26" stroke-width="4"/><path d="M66 48L90 29H132V48Z M139 29H175L197 48H139Z" fill="#badce9" stroke="#263b49" stroke-width="3"/><circle cx="50" cy="120" r="25" fill="#141b22" stroke="#80909e" stroke-width="3"/><circle cx="50" cy="120" r="12" fill="#b8c6cf"/><circle cx="185" cy="120" r="25" fill="#141b22" stroke="#80909e" stroke-width="3"/><circle cx="185" cy="120" r="12" fill="#b8c6cf"/><rect x="170" y="65" width="31" height="27" rx="5" fill="'+(step>=4&&step<6?'#101820':'#c25159')+'" stroke="#e4c6c8" stroke-width="2"/><circle cx="185" cy="78" r="7" fill="#222c35"/><rect x="238" y="84" width="47" height="55" rx="5" fill="#c93139" stroke="#f4a5a5" stroke-width="2"/><path d="M247 84V72H270V84 M275 84l12-13" stroke="#f4a5a5" stroke-width="5" fill="none"/><text x="261" y="118" text-anchor="middle" fill="white" font-size="11">GAS</text><rect x="300" y="84" width="47" height="55" rx="5" fill="#d5ae43" stroke="#f7df91" stroke-width="2"/><path d="M309 84V72H332V84" stroke="#f7df91" stroke-width="5" fill="none"/><text x="323" y="118" text-anchor="middle" fill="#18242e" font-size="10">DIESEL</text>'+(step>=5?'<rect x="15" y="155" width="330" height="10" rx="5" fill="#65d48e"/>':'')+'</svg>';
 if(window.PressArt)redJob(board,0,"Fuel delivery");
 const points=[["secure","Secure",13,12],["spec","Fuel spec",41,12],["cap","Fuel cap",52,44],["gas","Gasoline",72,64],["diesel","Diesel",90,64],["fill","Deliver fuel",72,87],["verify","Verify",88,12]];
 for(const [id,label,x,y] of points){const b=document.createElement("button");b.type="button";b.textContent=label;b.style.cssText="position:absolute;left:"+x+"%;top:"+y+"%;transform:translate(-50%,-50%);min-height:30px;padding:4px 5px;border:1px solid #e8c15d;border-radius:7px;background:#182633ed;color:white;font:bold 10px system-ui;touch-action:manipulation";b.onclick=()=>{if(ngRoadside!==mission||paid||!board.isConnected)return;if(id===target){step++;next();}else{mistakes++;$("details").textContent="Incorrect action. Try again. Mistakes: "+mistakes;}};board.append(b);}
 $("details").insertAdjacentElement("afterend",board);const exit=$("menuExtra");exit.style.display="";exit.textContent="HEADQUARTERS";exit.onclick=()=>{clear();ngRoadsideExit();showMenu();};return;}
 const {base,bonus,reward}=ngRoadsidePay(mission.name,mistakes);
 try{localStorage.setItem("tenmm-coins",String(totalCoins+reward));}catch(e){popup("SAVE FAILED","Your reward could not be saved.","RETRY SAVE",next,"hero");return;}
 paid=true;totalCoins+=reward;$("coinsCount").textContent=totalCoins;
 popup("ROADSIDE RESCUE COMPLETE","Route coins: "+runCoins+" • Service: "+base+" • Dispatch bonus: "+bonus+" • Total: "+reward+ngRecordRoadside(mission.name,mistakes),"HEADQUARTERS",()=>{ngRoadsideExit();showMenu();},"win");$("eyebrow").textContent="JAV • ASSIGNMENT COMPLETE";
 }
 next();
}
function ngRoadsideExit(){if(ngRoadside){level=ngRoadside.previous;ngRoadside=null;document.querySelectorAll("[data-ng-repair],#ngArrivalPanel,#ngJumpBoard,#ngBatteryBoard,#ngFuelBoard,#ngTireBoard,#ngLockBoard").forEach(el=>el.remove());$("go").style.display="";ngHideEquipmentHUD();}}
function ngRoadsideStatus(){if(!ngRoadside)return;const count=coins.filter(c=>c.equipment&&c.taken).length;$("tip").textContent=ngRoadside.name+" | Equipment "+count+"/"+ngRoadside.kit.length;ngEquipmentHUD();}
function ngEquipmentHUD(){let hud=document.getElementById("ngEquipmentHUD");if(!ngRoadside||state!=="running"){if(hud)hud.hidden=true;return;}if(!hud){hud=document.createElement("div");hud.id="ngEquipmentHUD";hud.style.cssText="display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:4px;pointer-events:none;max-width:100%;box-sizing:border-box";$("tip").insertAdjacentElement("afterend",hud);}hud.hidden=false;hud.style.display="flex";hud.replaceChildren();for(const name of ngRoadside.kit){const done=coins.some(c=>c.equipment===name&&c.taken);const chip=document.createElement("span");chip.style.cssText="display:inline-flex;align-items:center;gap:3px;border:1px solid "+(done?"#70df9b":"#a3aebb")+";background:"+(done?"#164b32":"#192632")+";color:#fff;border-radius:5px;padding:2px 4px;font:bold 10px system-ui";const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");svg.setAttribute("viewBox","0 0 56 56");svg.setAttribute("width","19");svg.setAttribute("height","19");p.setAttribute("d",NG_EQUIPMENT_ART[name]||"");p.setAttribute("fill","none");p.setAttribute("stroke",done?"#8af5ad":"#ffe4a0");p.setAttribute("stroke-width","4");p.setAttribute("stroke-linejoin","round");svg.append(p);chip.append(window.PressArt?kitIcon(name):svg,document.createTextNode((done?"✓ ":"")+name));hud.append(chip);}if(ngRoadside.kit.every(name=>coins.some(c=>c.equipment===name&&c.taken)))$("tip").textContent="KIT COMPLETE • REACH CUSTOMER";}
function ngHideEquipmentHUD(){const hud=document.getElementById("ngEquipmentHUD");if(hud){hud.hidden=true;hud.style.display="none";}}
function createLevel() {
  window.RedlineGame?.reset();
  loadTheme(themeOf(level));
  if (level > 1) loadTheme(themeOf(Math.min(MAX_LEVEL, level + 1)));
  flakes = [];
  scroll = 0;
  frames = 0;
  shield = 0;
  slow = 0;
  boost = 0;
  player = {
    x: 118,
    y: ground - 22,
    vy: 0,
    r: 22,
    angle: 0,
    jumps: 0,
    flightMode: false,
  };
  world =
    level <= 3
      ? 1750 + level * 310
      : 4800 + Math.min(7200, (level - 1) * 38) + Math.min(2400, Math.max(0, level - 200) * 12) + Math.min(1500, Math.max(0, level - 400) * 10);
  obstacles = [];
  powerups = [];
  coins = [];
  runCoins = 0;
  runScore = 0;
  coinMagnet = 0;
  goalMode =
    level > 3 && level % 5 === 0
      ? "engine"
      : (level - 1) % 4 === 2
        ? "under"
        : (level - 1) % 4 === 3
          ? "bench"
          : (level - 1) % 4 === 1
            ? level % 2 === 0
              ? "shelf"
              : "drawer"
            : level % 3 === 0
              ? "drawer"
              : "under";
  chase = level >= 2 ? "hand" : "none";
  let spacing = level <= 3 ? 430 : Math.max(level > 400 ? 166 : level > 200 ? 172 : 185, 300 - level * 0.48);
  for (
    let x = level <= 3 ? 680 : 640, i = 0;
    x < world - 450;
    x += spacing, i++
  ) {
    let kind = kinds[Math.floor(rnd(i + 2) * kinds.length)];
    const hz = THEME_HAZ[themeIndex(level)];
    if (hz && rnd(i + 91) < 0.38) kind = hz;
    const [w, h] = HAZ[kind] ? [HAZ[kind].w, HAZ[kind].h] : TOOL_SIZE[kind];
    obstacles.push({
      x: x + (rnd(i + 19) - 0.5) * 36,
      w,
      h,
      kind,
      angle: HAZ[kind] ? 0 : (rnd(i + 44) - 0.5) * 0.12,
      ph: rnd(i + 7) * 6,
    });
  }
  window.RedlineGame?.planClaw();
  for (let x = level <= 3 ? 720 : 800, i = 0; x < world - 480; x += 950, i++) {
    powerups.push({
      x,
      y: ground - 108,
      type: ["shield", "slow", "spring", "boost"][i % 4],
      taken: false,
    });
  }
  for (let x = 420, i = 0; x < world - 360; x += 155, i++) {
    const nearObstacle = obstacles.some(
      (o) => Math.abs(o.x - x) < o.w * 0.55 + 58,
    );
    if (!nearObstacle)
      coins.push({
        x: x + (rnd(i + 71) - 0.5) * 24,
        y: ground - 35 - (i % 7 === 0 ? 25 : 0),
        taken: false,
      });
    if (i % 8 === 4 && !nearObstacle)
      powerups.push({
        x: x + 25,
        y: ground - 38,
        type: "magnet",
        taken: false,
      });
  }
  if(ngRoadside){goalMode="under";const slots=coins.filter(c=>!c.taken);ngRoadside.kit.forEach((name,i)=>{const c=slots[Math.floor((i+1)*slots.length/(ngRoadside.kit.length+1))];if(c){c.equipment=name;c.y=ground-65;}});}
  $("level").textContent = ngRoadside?"ROADSIDE":level + " / " + MAX_LEVEL;
  $("best").textContent = best;
  $("distance").textContent = "0%";
  $("coinsCount").textContent = totalCoins;
  $("scoreCount").textContent = totalScore;
  $("tip").textContent =
    "GOAL: " +
    (goalMode === "drawer"
      ? "jump into the open drawer"
      : goalMode === "engine"
        ? "land in the engine bay"
        : goalMode === "bench"
          ? "land on the workbench"
          : goalMode === "shelf"
            ? "land on the tool cart"
            : "roll under the " + destinations[(level - 1) % 4].toLowerCase());
  if (window.FX) FX.levelBuilt();
  if(ngRoadside && window.PressArt){
    const equipment=coins.filter(c=>c.equipment);
    for(const p of powerups){
      if(!equipment.some(c=>Math.abs(c.x-p.x)<125))continue;
      const origin=p.x;
      for(let offset=40;offset<world;offset+=40){
        const spot=[origin+offset,origin-offset].find(x=>x>250&&x<world-320&&
          equipment.every(c=>Math.abs(x-c.x)>=125)&&
          powerups.every(other=>other===p||Math.abs(x-other.x)>=100));
        if(spot!==undefined){p.x=spot;break}
      }
    }
  }
}
function start() {
  continued = false;
  fitCanvas();
  audioReady();
  lastGrabSoundCycle = -1;
  runSpeedBonus = 0;
  cancelAnimationFrame(rafId);
  jumpBuffer = 0;
  lastJumpInput = 0;
  createLevel();
  state = "running";
  hidePanels();
  if(ngRoadside)ngRoadsideStatus();else ngHideEquipmentHUD();
  $("overlay").classList.add("hidden");
  last = 0;
  startMusic();
  if (!ngRoadside && (level - 1) % 25 === 0 && level > 1) {
    $("tip").textContent =
      "NEW LOCATION: " +
      themeOf(level).name +
      "! Watch out for " +
      HAZ[THEME_HAZ[themeIndex(level)]].name.replace(/^an? /, "") +
      "s!";
  }
  if (!ngRoadside && level <= 3) {
    $("tip").textContent =
      level === 1
        ? "TUTORIAL 1: Tap to jump; tap again for a double jump!"
        : level === 2
          ? "TUTORIAL 2: Triple tap quickly to fly; stay below the magnet!"
          : "TUTORIAL 3: Grab a glowing power-up!";
  }
  if (settings.startMode !== "auto" && !start.retry) {
    state = "ready";
    stopMusic();
    render();
    showReady();
  } else rafId = requestAnimationFrame(tick);
  start.retry = false;
}
let continued = false;
function crash(title, desc, _, __, art) {
  popup(
    title,
    desc,
    "TRY AGAIN",
    async () => {
      if (window.Monetize) {
        await Monetize.beforeRetry(level);
      }
      start.retry = true;
      start();
    },
    art,
  );
  if (window.Monetize && Monetize.canContinue && !continued) {
    $("menuExtra").style.display = "";
    $("menuExtra").textContent = "▶ WATCH AN AD TO KEEP GOING";
    $("menuExtra").onclick = async () => {
      const ok = await Monetize.watchToContinue();
      if (!ok) {
        $("details").textContent = window.rewardMsg ? rewardMsg() : "Ad not available right now. Tap TRY AGAIN.";
        if (!(window.Monetize && ["closed", "loading"].includes(Monetize.lastRewardResult))) $("menuExtra").style.display = "none";
        return;
      }
      continued = true;
      shield = 170;
      player.vy = Math.min(player.vy, 0);
      state = "running";
      $("overlay").classList.add("hidden");
      $("tip").textContent = "BACK IN THE GAME! Shield on for 3 seconds.";
      last = 0;
      startMusic();
      rafId = requestAnimationFrame(tick);
    };
  }
}
function ngCustomerArrival(){
 const mission=ngRoadside,missing=mission.kit.filter(k=>!coins.some(c=>c.equipment===k&&c.taken));
 const repairs={"Fuel delivery":ngFuelRepair,"Jump start":ngJumpRepair,"Vehicle lockout":ngFinalRoadsideRepair,"Flat tire & spare":ngSpareRepair,"Battery replacement":ngBatteryRepair,"Emergency tire plug":ngFinalRoadsideRepair};
 render();$("distance").textContent="100%";
 popup(missing.length?"EQUIPMENT MISSING":"CUSTOMER REACHED",missing.length?"Collect every required item before starting service.":"All required equipment collected. Ready to begin "+mission.name.toLowerCase()+".",missing.length?"RETRY ROUTE":"BEGIN REPAIR",()=>{if(ngRoadside!==mission)return;document.getElementById("ngArrivalPanel")?.remove();if(missing.length){start.retry=true;start();}else repairs[mission.name]();},"win");
 $("eyebrow").textContent="JAV • "+mission.name.toUpperCase();
 const panel=document.createElement("div");panel.id="ngArrivalPanel";panel.style.cssText="display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin:6px auto;max-width:100%;pointer-events:none";
 for(const name of mission.kit){const done=!missing.includes(name),chip=document.createElement("span");chip.style.cssText="display:inline-flex;align-items:center;gap:4px;padding:4px 6px;border-radius:6px;border:1px solid "+(done?"#72dc9a":"#ff8b84")+";background:"+(done?"#174b34":"#59272b")+";color:white;font:bold 11px system-ui";const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),p=document.createElementNS(ns,"path");svg.setAttribute("viewBox","0 0 56 56");svg.setAttribute("width","22");svg.setAttribute("height","22");p.setAttribute("d",NG_EQUIPMENT_ART[name]||"");p.setAttribute("fill","none");p.setAttribute("stroke","#ffe4a0");p.setAttribute("stroke-width","4");svg.append(p);chip.append(window.PressArt?kitIcon(name):svg,document.createTextNode((done?"✓ ":"✕ ")+name));panel.append(chip);}
 $("details").insertAdjacentElement("afterend",panel);
 const extra=$("menuExtra");extra.style.display="";extra.textContent="HEADQUARTERS";extra.onclick=()=>{panel.remove();ngRoadsideExit();showMenu();};
}
function popup(title, desc, button, callback, art) {
  document.querySelectorAll("[data-ng-repair],#ngArrivalPanel,#ngJumpBoard,#ngBatteryBoard,#ngFuelBoard,#ngTireBoard,#ngLockBoard").forEach(el=>el.remove());
  $("go").style.display="";
  ngHideEquipmentHUD();
  state = "stopped";
  hidePanels();
  setArt(art || "hero");
  if(ngRoadside){
    const i=NG_ROADSIDE.findIndex(m=>m.name===ngRoadside.name);
    const file=["fuel","jump","lockout","spare","battery","tire"][i];
    if(file){
      const picture=document.createElement("img");
      picture.src=file+".webp?v=1226";
      picture.alt=ngRoadside.name;
      picture.style.cssText="display:block;width:min(100%,280px);height:auto;max-height:115px;object-fit:contain;margin:0 auto;border-radius:9px";
      $("menuArt").replaceChildren(picture);
    }
  }
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("eyebrow").textContent = "LEVEL " + level + " • " + themeOf(level).name;
  $("menuExtra").style.display = "none";
  $("menuSettings").style.display = "none";
  $("message").textContent = title;
  $("details").textContent = desc;
  $("go").textContent = button;
  $("overlay").classList.remove("hidden");
  $("go").onclick = callback;
  // a jump tap that lands just as this screen appears must not press a button (like the ad button)
  const ov = $("overlay");
  ov.classList.add("cooldown");
  clearTimeout(popup.t);
  popup.t = setTimeout(() => ov.classList.remove("cooldown"), 900);
}
let audioCtx = null,
  lastGrabSoundCycle = -1,
  runSpeedBonus = 0,
  coins = [],
  runCoins = 0,
  runScore = 0,
  totalCoins = Math.max(0, +(localStorage.getItem("tenmm-coins") || 0)),
  totalScore = Math.max(0, +(localStorage.getItem("tenmm-score") || 0)),
  coinMagnet = 0;
function audioReady() {
  if (!soundOn && !settings.music) return;
  try {
    audioCtx =
      audioCtx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
    watchAudio();
    // Wake the audio engine, but only one try at a time and at most once a second. It used to retry on
    // every sound, and its "woke up" sound asked again: while iOS held the audio (interrupted), that
    // looped nonstop and froze the game for seconds at a time.
    const now = performance.now();
    if (audioCtx.state !== "running" && !audioReady.waking && now - (audioReady.tried || -1e9) > 1000) {
      audioReady.waking = true;
      audioReady.tried = now;
      if (window.DIAG) DIAG("resume try (was " + audioCtx.state + ")");
      audioCtx
        .resume()
        .then(() => { audioReady.waking = false; if (window.DIAG) DIAG("resume done: " + audioCtx.state); audioBack(); })
        .catch((e) => { audioReady.waking = false; if (window.DIAG) DIAG("resume failed: " + e); });
    }
  } catch (e) {}
}
function sfx(type) {
  if (!soundOn) return;
  audioReady();
  // a paused audio engine would play this late (after it wakes up), so skip it instead
  if (!audioCtx || audioCtx.state !== "running") return;
  const now = audioCtx.currentTime;
  const sounds = {
    jump: [[430, 660, 0.12, "sine"]],
    flap: [[520, 790, 0.09, "triangle"]],
    land: [[155, 85, 0.12, "triangle"]],
    grab: [[270, 115, 0.26, "sawtooth"]],
    miss: [[310, 210, 0.17, "triangle"]],
    hit: [[210, 65, 0.38, "sawtooth"]],
    win: [
      [520, 660, 0.12, "sine"],
      [660, 880, 0.22, "sine"],
    ],
    power: [[690, 980, 0.2, "sine"]],
  };
  for (const [i, [start, end, dur, wave]] of (sounds[type] || []).entries()) {
    const t = now + i * 0.13,
      osc = audioCtx.createOscillator(),
      gain = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
}
function handReach() {
  const phase = ((((frames - 105) / 145) % 1) + 1) % 1;
  const p =
    phase < 0.34
      ? phase / 0.34
      : phase < 0.56
        ? 1
        : phase < 0.84
          ? 1 - (phase - 0.56) / 0.28
          : 0;
  return {
    p: Math.max(0, Math.min(1, p)),
    cycle: Math.floor((frames - 105) / 145),
  };
}
function performJump(force) {
  buzz("light");
  player.vy = force;
  player.y -= 1;
  player.jumps++;
  jumpBuffer = 0;
}
function jump() {
  if (state !== "running") return;
  audioReady();
  sfx(player.y >= ground - player.r - 3 ? "jump" : "flap");
  const now = performance.now();
  if (now - lastJumpInput < 105) return;
  const delay = now - lastJumpInput;
  lastJumpInput = now;
  const grounded = player.y >= ground - player.r - 3;
  if (grounded) {
    player.jumps = 0;
    player.flightMode = false;
    performJump(-10.7);
    return;
  }
  if (player.jumps === 1) {
    performJump(-9.7);
    return;
  }
  if (player.jumps === 2) {
    performJump(-8.8);
    if (delay < 480) {
      player.flightMode = true;
    }
    return;
  }
  if (player.flightMode) {
    performJump(-8.4);
    return;
  }
  if (delay < 480) {
    player.flightMode = true;
    performJump(-8.4);
  }
}
for (const jumpButton of [$("jumpLeft"), $("jump")]) {
  jumpButton.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      jump();
    },
    { passive: false },
  );
  jumpButton.addEventListener("contextmenu", (e) => e.preventDefault());
  jumpButton.addEventListener("selectstart", (e) => e.preventDefault());
  jumpButton.addEventListener("dragstart", (e) => e.preventDefault());
  jumpButton.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
    },
    { passive: false },
  );
}
canvas.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  jump();
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    jump();
  }
});
$("restart").onclick = () => {
  start();
};
$("pause").onclick = () => {
  if (state === "running") {
    state = "paused";
    stopMusic();
    hidePanels();
    $("menuLevels").style.display = "none";
    $("menuShop").style.display = "none";
    setArt("pause");
    $("eyebrow").textContent = "TAKE A BREAK";
    $("menuExtra").style.display = "";
    $("menuExtra").textContent = "MAIN MENU";
    $("menuSettings").style.display = "";
    $("message").textContent = "PAUSED";
    $("details").textContent = "Your socket is safe until you resume.";
    $("go").textContent = "RESUME";
    $("go").onclick = () => {
      state = "running";
      $("overlay").classList.add("hidden");
      last = 0;
      startMusic();
      rafId = requestAnimationFrame(tick);
    };
    $("menuExtra").onclick = showMenu;
    $("overlay").classList.remove("hidden");
  }
};
$("go").onclick = () => showStory();
function image(n, x, y, w, h, rotation = 0) {
  let im = art[n];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  if (im && im.complete && im.naturalWidth) {
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
  } else {
    ctx.fillStyle = "#cbd4db";
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = "#64727d";
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  }
  ctx.restore();
}
function toolIllustration(kind, x, y, w, h, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(w / 100, h / 100);
  let metal = ctx.createLinearGradient(0, -24, 0, 24);
  metal.addColorStop(0, "#f8fcff");
  metal.addColorStop(0.23, "#9daeb9");
  metal.addColorStop(0.5, "#eef4f7");
  metal.addColorStop(0.75, "#6f8493");
  metal.addColorStop(1, "#d9e3ea");
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#273c49";
  ctx.lineWidth = 3;
  function shape(path, fill = metal) {
    ctx.beginPath();
    path();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
  function circle(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  }
  if (kind === "wrench") {
    shape(() => {
      ctx.moveTo(-47, -13);
      ctx.lineTo(-37, -5);
      ctx.lineTo(-24, -14);
      ctx.lineTo(-21, -27);
      ctx.lineTo(-36, -35);
      ctx.lineTo(-46, -29);
      ctx.lineTo(-49, -16);
      ctx.lineTo(-44, -5);
      ctx.lineTo(26, 5);
      ctx.arc(37, 9, 13, Math.PI, Math.PI * 3);
      ctx.lineTo(-35, 8);
      ctx.closePath();
    });
    circle(36, 9, 8, "#23333e");
    ctx.strokeStyle = "#ffffffaa";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.lineTo(21, 6);
    ctx.stroke();
  } else if (kind === "ratchet") {
    shape(() => {
      ctx.roundRect(-42, -7, 73, 14, 6);
    });
    shape(() => {
      ctx.roundRect(22, -16, 27, 32, 7);
    });
    circle(35, 0, 10, "#465e70");
    circle(35, 0, 5, "#d8e3e9");
    ctx.fillStyle = "#536a7b";
    ctx.fillRect(-35, -4, 30, 8);
  } else if (kind === "pliers") {
    shape(() => {
      ctx.moveTo(-7, 0);
      ctx.lineTo(-49, -31);
      ctx.lineTo(-42, -39);
      ctx.lineTo(3, -9);
      ctx.lineTo(28, -32);
      ctx.lineTo(37, -27);
      ctx.lineTo(14, 0);
      ctx.lineTo(37, 30);
      ctx.lineTo(28, 36);
      ctx.lineTo(1, 9);
      ctx.lineTo(-42, 36);
      ctx.lineTo(-49, 29);
      ctx.closePath();
    });
    ctx.strokeStyle = "#bb3034";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(34, 31);
    ctx.moveTo(-1, 10);
    ctx.lineTo(-41, 31);
    ctx.stroke();
    ctx.strokeStyle = "#273c49";
    ctx.lineWidth = 3;
    circle(6, 0, 6, "#566c79");
  } else if (kind === "phillips" || kind === "flathead") {
    shape(() => {
      ctx.roundRect(-46, -4, 72, 8, 3);
    });
    shape(() => {
      ctx.roundRect(17, -12, 30, 24, 8);
    }, "#b82b30");
    ctx.fillStyle = "#f3a0a2";
    ctx.fillRect(23, -8, 5, 16);
    ctx.strokeStyle = "#e9f0f4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(-39, 0);
    ctx.stroke();
  } else if (kind === "bolt") {
    shape(() => {
      ctx.roundRect(-30, -8, 65, 16, 3);
    });
    shape(() => {
      ctx.moveTo(-45, -17);
      ctx.lineTo(-30, -22);
      ctx.lineTo(-18, -16);
      ctx.lineTo(-18, 16);
      ctx.lineTo(-30, 22);
      ctx.lineTo(-45, 16);
      ctx.closePath();
    });
    ctx.strokeStyle = "#607687";
    ctx.lineWidth = 2;
    for (let i = -12; i < 32; i += 7) {
      ctx.beginPath();
      ctx.moveTo(i, -8);
      ctx.lineTo(i + 6, 8);
      ctx.stroke();
    }
  } else if (kind === "nut") {
    shape(() => {
      for (let i = 0; i < 6; i++) {
        let a = (i * Math.PI) / 3;
        let xx = Math.cos(a) * 34,
          yy = Math.sin(a) * 37;
        if (!i) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.closePath();
    });
    circle(0, 0, 17, "#263945");
    circle(0, 0, 11, "#667d8c");
  } else if (kind === "meter") {
    shape(() => {
      ctx.roundRect(-31, -47, 62, 94, 11);
    }, "#ce3d32");
    shape(() => {
      ctx.roundRect(-24, -37, 48, 34, 4);
    }, "#c4e3d7");
    ctx.fillStyle = "#1a3532";
    ctx.font = "bold 16px monospace";
    ctx.fillText("12.6", -20, -15);
    circle(0, 22, 12, "#24333d");
    ctx.strokeStyle = "#e5edf2";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(6, 14);
    ctx.stroke();
  }
  ctx.restore();
}
function label(t, x, y) {
  ctx.save();
  ctx.font = "900 italic 20px system-ui";
  const w = ctx.measureText(t).width + 24;
  ctx.fillStyle = "rgba(7,21,38,.88)";
  ctx.strokeStyle = "#ffcb43";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 17, w, 32, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffcb43";
  ctx.textAlign = "center";
  ctx.fillText(t, x, y + 7);
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 17);
  ctx.lineTo(x + 9, y + 17);
  ctx.lineTo(x, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function magnetList() {
  const d = settings.difficulty,
    sp = d === "easy" ? 0.016 : 0.023,
    a = [
      [300 + Math.sin(frames * sp) * 190, 15 + Math.sin(frames * 0.035) * 4],
    ];
  if (d === "hard")
    a.push([
      300 - Math.sin(frames * 0.029 + 1.3) * 190,
      15 + Math.sin(frames * 0.04 + 1) * 4,
    ]);
  return a;
}
function drawMagnet(mx, my, noRail) {
  const danger = Math.max(0, 1 - Math.abs(player.x - mx) / 170),
    t = frames;
  ctx.save();
  if (!noRail) {
    // steel I-beam rail with hazard ends
    const beam = ctx.createLinearGradient(0, 4, 0, 22);
    beam.addColorStop(0, "#8ea3b3");
    beam.addColorStop(0.25, "#e3ecf2");
    beam.addColorStop(0.6, "#5d7385");
    beam.addColorStop(1, "#2a3a47");
    ctx.fillStyle = "#1b2731";
    ctx.fillRect(56, 2, 488, 22);
    ctx.fillStyle = beam;
    ctx.fillRect(58, 4, 484, 18);
    ctx.fillStyle = "#1b2731";
    ctx.fillRect(58, 11, 484, 4);
    ctx.fillStyle = "#c9d6df";
    for (let x = 72; x < 540; x += 34) {
      ctx.beginPath();
      ctx.arc(x, 7.5, 1.6, 0, 7);
      ctx.arc(x, 18.5, 1.6, 0, 7);
      ctx.fill();
    }
    for (const ex of [44, 540]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ex, 0, 16, 26);
      ctx.clip();
      ctx.fillStyle = "#ffcb2e";
      ctx.fillRect(ex, 0, 16, 26);
      ctx.fillStyle = "#14202a";
      for (let k = -30; k < 40; k += 10) {
        ctx.beginPath();
        ctx.moveTo(ex + k, 0);
        ctx.lineTo(ex + k + 5, 0);
        ctx.lineTo(ex + k + 5 - 26, 26);
        ctx.lineTo(ex + k - 26, 26);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = "#14202a";
      ctx.lineWidth = 2;
      ctx.strokeRect(ex, 0, 16, 26);
    }
  } // trolley
  ctx.fillStyle = "#14202a";
  ctx.beginPath();
  ctx.roundRect(mx - 24, 20, 48, 14, 4);
  ctx.fill();
  ctx.fillStyle = "#ffcb2e";
  ctx.beginPath();
  ctx.roundRect(mx - 22, 22, 44, 10, 3);
  ctx.fill();
  ctx.fillStyle = "#14202a";
  for (const wx of [-14, 14]) {
    ctx.beginPath();
    ctx.arc(mx + wx, 20, 5, 0, 7);
    ctx.fill();
  }
  // field zone (exactly where it grabs)
  const sway = Math.sin(t * 0.05) * 2,
    cx = mx + sway,
    top = my + 66,
    bottom = my + 84;
  if (danger > 0) {
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createLinearGradient(0, top, 0, bottom + 12);
    g.addColorStop(0, "rgba(80,190,255," + 0.85 * danger + ")");
    g.addColorStop(1, "rgba(90,200,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 30, top);
    ctx.lineTo(cx + 30, top);
    ctx.lineTo(cx + 46, bottom + 12);
    ctx.lineTo(cx - 46, bottom + 12);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 4;
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.05 + k / 3) % 1,
        yy = top + ph * 24,
        w = 22 + ph * 20;
      ctx.strokeStyle = "rgba(200,245,255," + (1 - ph) * danger + ")";
      ctx.beginPath();
      ctx.ellipse(cx, yy, w, 5 + ph * 4, 0, 0, Math.PI);
      ctx.stroke();
    }
    if (danger > 0.55) {
      ctx.strokeStyle = "rgba(235,252,255," + danger + ")";
      ctx.lineWidth = 2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        let zx = cx + side * 18,
          zy = top - 2;
        ctx.moveTo(zx, zy);
        for (let k = 0; k < 4; k++) {
          zx += side * ((k + Math.floor(t / 3)) % 2 ? 5 : -3);
          zy += 5;
          ctx.lineTo(zx, zy);
        }
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }
  // cable + shackle
  ctx.strokeStyle = "#1b2731";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mx, 34);
  ctx.lineTo(cx, my + 28);
  ctx.stroke();
  ctx.strokeStyle = "#14202a";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, my + 30, 6, Math.PI * 0.9, Math.PI * 2.1);
  ctx.stroke();
  ctx.strokeStyle = "#b8c8d3";
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // horseshoe magnet
  if (danger > 0.35) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.25),
      hg = ctx.createRadialGradient(cx, my + 56, 8, cx, my + 56, 58);
    hg.addColorStop(
      0,
      "rgba(120,215,255," + 0.55 * danger * (0.6 + 0.4 * pulse) + ")",
    );
    hg.addColorStop(1, "rgba(120,215,255,0)");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(cx, my + 56, 58, 0, 7);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(cx, my + 50);
  ctx.rotate(sway * 0.02);
  const ms = chaserSprites.magnetArt;
  if (ms && ms.complete && ms.naturalWidth) {
    ctx.drawImage(ms, -44, -27, 88, 74);
  }
  ctx.restore();
  ctx.restore();
}

// Location hazards: each location after the garage adds its own obstacle
const HAZ = {
  ball: {
    w: 44,
    h: 44,
    move: "bounce",
    name: "a bouncing basketball",
    art: [2.1, 1.45, 0.36, 0.12],
  },
  cone: { w: 60, h: 55, name: "a traffic cone" },
  tire: { w: 92, h: 47, move: "roll", vx: 1.5, name: "a rolling tire" },
  cart: {
    w: 66,
    h: 56,
    move: "roll",
    vx: 1.1,
    name: "a runaway shopping cart",
    art: [2.05, 1.75, 0.4, 0.4],
  },
  wetsign: {
    w: 52,
    h: 60,
    name: "a wet-floor sign",
    art: [2.08, 1.2, 0.45, 0.1],
  },
  dolly: {
    w: 84,
    h: 46,
    move: "roll",
    vx: 2,
    name: "a speeding floor jack",
    art: [1.26, 1.55, 0.5, 0.27],
  },
  snowball: {
    w: 48,
    h: 48,
    move: "roll",
    vx: 1.3,
    name: "a rolling snowball",
    art: [2.1, 1.4, 0.3, 0.18],
  },
  piston: { w: 50, h: 56, move: "bounce", name: "a hopping piston", art: [1.55, 1.53, 0.45, 0.24] },
  creeper: { w: 86, h: 40, move: "roll", vx: 1.8, name: "a runaway creeper", art: [1.28, 1.43, 0.47, 0.22] },
  tubeman: { w: 42, h: 70, name: "a wacky tube man", art: [2.1, 1.26, 0.6, 0.17] },
  brush: { w: 70, h: 52, move: "roll", vx: 1.2, name: "a car-wash brush", art: [1.21, 1.6, 0.48, 0.28] },
  hubcap: { w: 50, h: 52, move: "roll", vx: 2.2, name: "a rolling hubcap", art: [1.6, 1.58, 0.38, 0.31] },
  drum: { w: 64, h: 56, move: "roll", vx: 1.4, name: "a leaky oil drum", art: [1.55, 1.57, 0.45, 0.24] },
  battery: { w: 64, h: 58, name: "a sparking EV battery", art: [1.92, 2.05, 0.32, 0.48] },
};
const THEME_HAZ = [
  null,
  "ball",
  "cone",
  "tire",
  "cart",
  "wetsign",
  "dolly",
  "snowball",
  // levels 201-400: one new hazard per location
  "piston",
  "creeper",
  "cart",
  "tubeman",
  "brush",
  "hubcap",
  "drum",
  "cone",
  "tire",
  "piston",
  "hubcap",
  "battery",
  // levels 401-550
  "wetsign",
  "dolly",
  "drum",
  "hubcap",
  "cone",
  "tire",
  // levels 551-600
  "piston",
  "creeper",
  // levels 601+
  "tire",
  "cart",
  "hubcap",
  "drum",
  "cone",
  "tire",
  "piston",
  "hubcap",
];
function themeIndex(l) {
  return Math.min(THEMES.length - 1, Math.floor((l - 1) / 25));
}
function hazLift(o) {
  return HAZ[o.kind] && HAZ[o.kind].move === "bounce"
    ? Math.abs(Math.sin(frames * 0.055 + o.ph)) * 78
    : 0;
}
function drawHazard(o, x) {
  const k = o.kind,
    w = o.w,
    h = o.h,
    lift = hazLift(o);
  const sp = toolSprites[k];
  if (sp && sp.complete && sp.naturalWidth) {
    const bob = HAZ[k].art ? 0 : Math.abs(Math.sin(frames * 0.25 + o.ph)) * 2.5;
    const A = HAZ[k].art;
    if (A) {
      const dw = w * A[0],
        dh = h * A[1];
      ctx.drawImage(sp, x - dw * A[2], ground - lift - h - dh * A[3], dw, dh);
      return;
    }
    ctx.drawImage(sp, x - w / 2, ground - lift - h - bob, w, h);
    return;
  }
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.ellipse(x, ground + 1, w * 0.45 * (1 - lift / 200), 5, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, ground - lift - h / 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#14202a";
  ctx.lineJoin = "round";
  if (k === "ball") {
    ctx.rotate(frames * 0.05);
    ctx.fillStyle = "#f07a26";
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(20, 0);
    ctx.moveTo(0, -20);
    ctx.lineTo(0, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-26, 0, 18, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(26, 0, 18, Math.PI - 0.9, Math.PI + 0.9);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath();
    ctx.arc(-7, -8, 6, 0, 7);
    ctx.fill();
  } else if (k === "cone") {
    ctx.fillStyle = "#ff6a1a";
    ctx.beginPath();
    ctx.moveTo(-7, -24);
    ctx.lineTo(7, -24);
    ctx.lineTo(16, 18);
    ctx.lineTo(-16, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f4f8fb";
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(10, -6);
    ctx.lineTo(12.5, 4);
    ctx.lineTo(-12.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ff6a1a";
    ctx.fillRect(-20, 17, 40, 7);
    ctx.strokeRect(-20, 17, 40, 7);
  } else if (k === "tire" || k === "snowball") {
    ctx.rotate(-frames * 0.12);
    if (k === "tire") {
      ctx.fillStyle = "#22282e";
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "#3d474f";
      ctx.lineWidth = 4;
      for (let a = 0; a < 12; a++) {
        ctx.beginPath();
        ctx.moveTo(Math.cos(a * 0.52) * 20, Math.sin(a * 0.52) * 20);
        ctx.lineTo(Math.cos(a * 0.52) * 25, Math.sin(a * 0.52) * 25);
        ctx.stroke();
      }
      ctx.fillStyle = "#b9c6cf";
      ctx.strokeStyle = "#14202a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#14202a";
      for (let a = 0; a < 5; a++) {
        ctx.beginPath();
        ctx.arc(Math.cos(a * 1.257) * 6, Math.sin(a * 1.257) * 6, 1.8, 0, 7);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "#f3f8ff";
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#c9dcf2";
      ctx.beginPath();
      ctx.arc(6, 7, 14, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(-8, -8, 6, 0, 7);
      ctx.fill();
    }
  } else if (k === "cart") {
    ctx.translate(0, -4);
    ctx.strokeStyle = "#14202a";
    ctx.fillStyle = "rgba(185,205,220,.55)";
    ctx.beginPath();
    ctx.moveTo(-30, -22);
    ctx.lineTo(28, -22);
    ctx.lineTo(22, 8);
    ctx.lineTo(-24, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#8fa4b4";
    ctx.lineWidth = 2;
    for (let i = -22; i < 24; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, -21);
      ctx.lineTo(i * 0.85, 7);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.lineTo(26, -8);
    ctx.stroke();
    ctx.strokeStyle = "#14202a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, -22);
    ctx.lineTo(36, -32);
    ctx.lineTo(42, -32);
    ctx.stroke();
    ctx.strokeStyle = "#e8343e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(36, -32);
    ctx.lineTo(42, -32);
    ctx.stroke();
    ctx.fillStyle = "#ffd23d";
    ctx.strokeStyle = "#14202a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(-18, -30, 14, 10);
    ctx.strokeRect(-18, -30, 14, 10);
    ctx.fillStyle = "#1b56b8";
    ctx.fillRect(0, -28, 12, 8);
    ctx.strokeRect(0, -28, 12, 8);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, 8);
    ctx.lineTo(-18, 18);
    ctx.moveTo(20, 8);
    ctx.lineTo(16, 18);
    ctx.stroke();
    ctx.fillStyle = "#22282e";
    for (const wx of [-18, 16]) {
      ctx.beginPath();
      ctx.arc(wx, 22, 5, 0, 7);
      ctx.fill();
    }
  } else if (k === "wetsign") {
    ctx.fillStyle = "#ffd23d";
    ctx.beginPath();
    ctx.moveTo(-4, -28);
    ctx.lineTo(4, -28);
    ctx.lineTo(18, 28);
    ctx.lineTo(-18, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#14202a";
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(9, 6);
    ctx.lineTo(-9, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd23d";
    ctx.font = "900 12px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, 4);
    ctx.fillStyle = "#14202a";
    ctx.font = "900 7px system-ui";
    ctx.fillText("WET", 0, 18);
  } else if (k === "dolly") {
    ctx.fillStyle = "#e8343e";
    ctx.beginPath();
    ctx.roundRect(-36, -8, 62, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b9c6cf";
    ctx.beginPath();
    ctx.roundRect(14, -14, 18, 8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#14202a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-36, -2);
    ctx.lineTo(-48, -24);
    ctx.stroke();
    ctx.strokeStyle = "#b9c6cf";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#22282e";
    for (const wx of [-28, 18]) {
      ctx.beginPath();
      ctx.arc(wx, 8, 6, 0, 7);
      ctx.fill();
    }
    if (frames % 8 < 4) {
      ctx.strokeStyle = "rgba(255,255,255,.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(34, -6);
      ctx.lineTo(46, -6);
      ctx.moveTo(34, 2);
      ctx.lineTo(42, 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function powerIcon(t, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#182733";
  ctx.fillStyle = "#182733";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  if (t === "shield") {
    ctx.moveTo(0, -11);
    ctx.lineTo(9, -7);
    ctx.quadraticCurveTo(9, 6, 0, 12);
    ctx.quadraticCurveTo(-9, 6, -9, -7);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-1, 3.5);
    ctx.lineTo(5, -4);
    ctx.stroke();
  } else if (t === "slow") {
    ctx.arc(0, 1, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, -5);
    ctx.moveTo(0, 1);
    ctx.lineTo(5, 4);
    ctx.stroke();
    ctx.fillRect(-3, -13, 6, 3);
  } else if (t === "boost") {
    for (const dx of [-6, 3]) {
      ctx.beginPath();
      ctx.moveTo(dx - 3, -8);
      ctx.lineTo(dx + 5, 0);
      ctx.lineTo(dx - 3, 8);
      ctx.stroke();
    }
  } else if (t === "wd40" || t === "rocket") {
    if (window.FX) FX.drawPowerIcon(t);
  } else if (t === "magnet") {
    ctx.lineWidth = 6;
    ctx.lineCap = "butt";
    ctx.strokeStyle = "#c62f34";
    ctx.arc(0, -1, 7, Math.PI, 0, false);
    ctx.moveTo(-7, -1);
    ctx.lineTo(-7, 6);
    ctx.moveTo(7, -1);
    ctx.lineTo(7, 6);
    ctx.stroke();
    ctx.fillStyle = "#f2f6f9";
    ctx.fillRect(-10, 6, 6, 4);
    ctx.fillRect(4, 6, 6, 4);
  } else {
    ctx.moveTo(-8, 10);
    ctx.lineTo(8, 10);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.moveTo(-7, 6 - i * 4);
      ctx.lineTo(7, 4 - i * 4);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.lineTo(0, -13);
    ctx.lineTo(4, -8);
    ctx.stroke();
  }
  ctx.restore();
}
function ngRoadsideVehicle(x){
 const n=NG_ROADSIDE.findIndex(m=>m.name===ngRoadside.name),flat=n===3||n===5,hood=n===1||n===4;
 if(window.PressArt){
  const width=330,height=PressArt.height('customers',n,width);
  if(height){
   ctx.save();ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();ctx.ellipse(x+120,ground,158,8,0,0,7);ctx.fill();ctx.restore();
   PressArt.cell(ctx,['customers',n],x-45,ground-height+2,width,height);
   label(ngRoadside.name.toUpperCase()+" • CUSTOMER",x+120,ground-height-27);
   return
  }
 }
 ctx.save();ctx.translate(x-20,ground);const colors=["#b92d3e","#307cb1","#e1a43c","#387f78","#8b5ca9","#c16c39"];
 ctx.fillStyle="#17212b";ctx.beginPath();ctx.ellipse(140,1,142,9,0,0,Math.PI*2);ctx.fill();
 const body=ctx.createLinearGradient(0,-105,0,-15);body.addColorStop(0,"#e5edf4");body.addColorStop(.27,colors[n]||colors[0]);body.addColorStop(1,"#263344");
 ctx.fillStyle=body;ctx.strokeStyle="#14212c";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(5,-25);ctx.lineTo(5,-57);ctx.quadraticCurveTo(8,-68,39,-73);ctx.lineTo(79,-112);ctx.quadraticCurveTo(130,-126,181,-110);ctx.lineTo(219,-74);ctx.lineTo(267,-66);ctx.quadraticCurveTo(284,-60,284,-25);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle="#b9dce9";ctx.beginPath();ctx.moveTo(53,-75);ctx.lineTo(86,-106);ctx.lineTo(126,-110);ctx.lineTo(126,-75);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(136,-110);ctx.lineTo(177,-104);ctx.lineTo(208,-75);ctx.lineTo(136,-75);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle="#263344";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(132,-73);ctx.lineTo(132,-29);ctx.stroke();ctx.fillStyle="#e4e8ed";ctx.fillRect(144,-64,17,4);ctx.fillRect(93,-64,17,4);
 for(const wx of [56,230]){const squashed=flat&&wx===230;ctx.fillStyle="#141b22";ctx.strokeStyle="#080e15";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(wx,squashed?-15:-22,24,squashed?15:24,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle="#c2cdd6";ctx.beginPath();ctx.arc(wx,squashed?-15:-22,12,0,Math.PI*2);ctx.fill();ctx.stroke();}
 ctx.fillStyle="#ffe6a3";ctx.fillRect(268,-57,12,10);ctx.fillStyle="#ff5850";ctx.fillRect(7,-55,10,9);
 if(hood){ctx.fillStyle=colors[n];ctx.strokeStyle="#14212c";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(219,-74);ctx.lineTo(252,-127);ctx.lineTo(267,-120);ctx.lineTo(280,-67);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#c6d1d8";ctx.beginPath();ctx.moveTo(251,-109);ctx.lineTo(240,-70);ctx.stroke();}
 if(flat){ctx.strokeStyle="#ffd65c";ctx.lineWidth=3;ctx.beginPath();ctx.arc(230,-15,29,0,Math.PI*2);ctx.stroke();}
 ctx.restore();label(ngRoadside.name.toUpperCase()+" • CUSTOMER",x+120,ground-150);
}
function destination(x) {
  if(ngRoadside){ngRoadsideVehicle(x);return;}
  if (goalMode === "engine") {
    const im = finishSprites.engine;
    if (im && im.complete && im.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.ellipse(x + 108, ground + 2, 145, 9, 0, 0, 7);
      ctx.fill();
      ctx.restore();
      ctx.drawImage(im, x - 43, 136, 302, 241);
    }
    label("LAND IN THE ENGINE", x + 108, 112);
    return;
  }
  let type = (level - 1) % 4;
  if(type===2&&window.PressArt){
    const i=Math.floor((level-1)/4)%8,id=i<6?'fleet':'customers',n=i<6?i:(i-6)*2;
    const h=PressArt.height(id,n,360);
    if(PressArt.cell(ctx,[id,n],x-60,ground-h+2,360,h)){
      label("ROLL UNDER",x+120,ground-h-26);return;
    }
  }
  if (type === 1 || type === 2 || type === 3) {
    const im =
      finishSprites[
        type === 1
          ? "cart"
          : type === 2
            ? ["car1", "car2", "car3", "car4", "car5", "car6", "car7"][
                Math.floor((level - 1) / 4) % 7
              ]
            : "bench"
      ];
    if (im && im.complete && im.naturalWidth) {
      if (type === 2) {
        const cw = 360,
          chh = (cw * im.naturalHeight) / im.naturalWidth;
        ctx.drawImage(im, x - 60, ground + 6 - chh, cw, chh);
      } else
        ctx.drawImage(
          im,
          x - (type === 1 ? 44 : 63),
          type === 3 ? 109 : 117,
          type === 3 ? 356 : 285,
          type === 3 ? 268 : 260,
        );
      label(
        type === 2 ? "ROLL UNDER" : type === 3 ? "LAND ON TOP" : "LAND ON TOP",
        x + (type === 2 ? 120 : type === 3 ? 115 : 98),
        type === 2 ? 160 : type === 3 ? 88 : 95,
      );
      return;
    }
  }
  if (type === 0 || type === 1) {
    const im =
      heroSprites[goalMode === "drawer" ? "toolboxOpen" : "toolboxClosed"];
    if (im && im.complete && im.naturalWidth) {
      ctx.drawImage(im, x - 56, 166, 312, 211);
      label(goalMode === "drawer" ? "JUMP IN" : "ROLL UNDER", x + 100, 145);
      return;
    }
  }
  ctx.save();
  ctx.translate(x, 0);
  if (type === 0 || type === 1) {
    const red = type === 0;
    ctx.fillStyle = "#121b23";
    ctx.beginPath();
    ctx.ellipse(94, 362, 108, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1d252b";
    for (const cx of [24, 161]) {
      ctx.fillRect(cx - 7, 345, 14, 13);
      ctx.beginPath();
      ctx.arc(cx, 361, 11, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#9eafb9";
      ctx.beginPath();
      ctx.arc(cx, 361, 5, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#1d252b";
    }
    const body = red ? "#c52c35" : "#2c6592",
      dark = red ? "#741e28" : "#1a405f";
    ctx.fillStyle = body;
    ctx.strokeStyle = "#18242d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(0, 200, 188, 148, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = dark;
    ctx.fillRect(7, 208, 174, 134);
    ctx.fillStyle = body;
    ctx.fillRect(13, 213, 162, 122);
    ctx.fillStyle = "#f6a0a0";
    ctx.fillRect(16, 214, 4, 119);
    ctx.fillStyle = "#d8e3ea";
    ctx.fillRect(-3, 195, 194, 9);
    ctx.fillStyle = "#26343f";
    ctx.fillRect(153, 197, 25, 3);
    for (let j = 0; j < 4; j++) {
      const yy = 217 + j * 29;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.roundRect(20, yy, 148, 25, 3);
      ctx.fill();
      ctx.fillStyle = red ? "#a72b33" : "#245780";
      ctx.fillRect(23, yy + 3, 142, 18);
      ctx.fillStyle = "#dce8ee";
      ctx.beginPath();
      ctx.roundRect(78, yy + 7, 34, 5, 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff35";
      ctx.lineWidth = 1;
      ctx.strokeRect(24, yy + 3, 140, 18);
    }
    ctx.fillStyle = "#e2edf2";
    ctx.font = "bold 10px system-ui";
    ctx.fillText("10MM GARAGE", 31, 210);
    if (goalMode === "drawer") {
      ctx.fillStyle = "#141c25";
      ctx.fillRect(9, 240, 170, 60);
      ctx.fillStyle = body;
      ctx.strokeStyle = "#26343e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, 243);
      ctx.lineTo(176, 243);
      ctx.lineTo(192, 265);
      ctx.lineTo(192, 307);
      ctx.lineTo(23, 307);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#202e39";
      ctx.fillRect(24, 249, 151, 41);
      ctx.fillStyle = "#667985";
      ctx.fillRect(26, 250, 147, 4);
      ctx.fillStyle = "#d8e7ef";
      ctx.fillRect(85, 297, 32, 5);
      ctx.fillStyle = "#ffdf72";
      ctx.font = "bold 12px system-ui";
      ctx.fillText("JUMP INTO DRAWER", 17, 234);
    } else {
      ctx.fillStyle = "#101a22";
      ctx.fillRect(38, 343, 116, 22);
      ctx.fillStyle = "#ffdf72";
      ctx.font = "bold 13px system-ui";
      ctx.fillText("ROLL UNDER", 45, 190);
    }
  } else if (type === 2) {
    ctx.fillStyle = "#c9d4dc";
    ctx.beginPath();
    ctx.moveTo(-20, 298);
    ctx.lineTo(10, 265);
    ctx.lineTo(55, 249);
    ctx.lineTo(98, 204);
    ctx.lineTo(165, 204);
    ctx.lineTo(208, 259);
    ctx.lineTo(245, 275);
    ctx.lineTo(258, 328);
    ctx.lineTo(232, 341);
    ctx.lineTo(-20, 341);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#526677";
    ctx.fillRect(107, 213, 51, 45);
    ctx.fillStyle = "#161c23";
    for (let wx of [42, 194]) {
      ctx.beginPath();
      ctx.arc(wx, 341, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#8c9aa8";
      ctx.beginPath();
      ctx.arc(wx, 341, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "#9b6d43";
    ctx.fillRect(-5, 224, 242, 19);
    ctx.fillStyle = "#b1bdc9";
    ctx.fillRect(10, 243, 16, 126);
    ctx.fillRect(215, 243, 16, 126);
    ctx.fillStyle = "#516371";
    ctx.fillRect(25, 263, 190, 15);
  }
  if (goalMode === "drawer") {
    ctx.fillStyle = "#18232d";
    ctx.fillRect(8, 246, 170, 51);
    ctx.strokeStyle = "#f6d274";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 246, 170, 51);
    ctx.fillStyle = "#ffdc68";
    ctx.font = "bold 14px system-ui";
    ctx.fillText("OPEN DRAWER", 18, 237);
  }
  ctx.fillStyle = "#ffcb43";
  ctx.font = "bold 15px system-ui";
  ctx.fillText(goalMode === "drawer" ? "JUMP IN!" : "HIDE HERE", 20, 189);
  ctx.restore();
}
function illustratedCar(style, x, y, raised) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#182a38";
  const paint = style === 0 ? "#e7edf0" : style === 1 ? "#247cc0" : "#c63d40";
  ctx.fillStyle = "#0f1c26";
  ctx.beginPath();
  ctx.ellipse(0, 6, 119, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const wx of [-77, 78]) {
    ctx.fillStyle = "#121b24";
    ctx.beginPath();
    ctx.arc(wx, 0, 20, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b3c5d0";
    ctx.beginPath();
    ctx.arc(wx, 0, 11, 0, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#4b6577";
    ctx.beginPath();
    ctx.arc(wx, 0, 4, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = paint;
  ctx.beginPath();
  if (style === 0) {
    ctx.moveTo(-119, -12);
    ctx.lineTo(-117, -45);
    ctx.lineTo(-75, -52);
    ctx.lineTo(-53, -83);
    ctx.lineTo(29, -83);
    ctx.lineTo(56, -49);
    ctx.lineTo(116, -45);
    ctx.lineTo(119, -9);
  } else if (style === 1) {
    ctx.moveTo(-118, -10);
    ctx.lineTo(-105, -42);
    ctx.lineTo(-48, -50);
    ctx.lineTo(-15, -75);
    ctx.lineTo(54, -75);
    ctx.lineTo(84, -47);
    ctx.lineTo(113, -38);
    ctx.lineTo(119, -9);
  } else {
    ctx.moveTo(-119, -10);
    ctx.lineTo(-114, -48);
    ctx.lineTo(-80, -58);
    ctx.lineTo(-54, -81);
    ctx.lineTo(60, -81);
    ctx.lineTo(83, -57);
    ctx.lineTo(113, -49);
    ctx.lineTo(119, -9);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#233f53";
  ctx.beginPath();
  ctx.moveTo(-45, -75);
  ctx.lineTo(25, -75);
  ctx.lineTo(49, -49);
  ctx.lineTo(-69, -49);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#a6d2e7";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-38, -70);
  ctx.lineTo(17, -70);
  ctx.stroke();
  ctx.strokeStyle = "#172b3b";
  ctx.beginPath();
  ctx.moveTo(-2, -73);
  ctx.lineTo(-2, -49);
  ctx.stroke();
  ctx.fillStyle = "#fff0a4";
  ctx.fillRect(-114, -35, 14, 10);
  ctx.fillStyle = "#e84c43";
  ctx.fillRect(102, -34, 14, 9);
  ctx.strokeStyle = "#a8c5d5";
  ctx.beginPath();
  ctx.moveTo(-98, -19);
  ctx.lineTo(97, -19);
  ctx.stroke();
  if (style === 0) {
    ctx.fillStyle = "#273845";
    ctx.fillRect(-111, -40, 43, 24);
    ctx.strokeStyle = "#e6edf1";
    for (let j = 0; j < 4; j++) {
      ctx.beginPath();
      ctx.moveTo(-106, -35 + j * 5);
      ctx.lineTo(-72, -35 + j * 5);
      ctx.stroke();
    }
  }
  ctx.restore();
}
function illustratedLift(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#142c45";
  ctx.fillStyle = "#256db2";
  for (const c of [-139, 139]) {
    ctx.fillRect(c - 12, -276, 24, 276);
    ctx.strokeRect(c - 12, -276, 24, 276);
    ctx.fillStyle = "#ffce49";
    ctx.fillRect(c - 10, -188, 20, 32);
    ctx.fillStyle = "#256db2";
  }
  ctx.fillStyle = "#245381";
  ctx.fillRect(-150, -280, 300, 14);
  ctx.strokeRect(-150, -280, 300, 14);
  ctx.fillStyle = "#e5b83f";
  ctx.beginPath();
  ctx.moveTo(-126, -90);
  ctx.lineTo(-51, -90);
  ctx.lineTo(-40, -79);
  ctx.lineTo(-126, -79);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(126, -90);
  ctx.lineTo(51, -90);
  ctx.lineTo(40, -79);
  ctx.lineTo(126, -79);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
function illustratedMechanic(x, y, pose = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = "round";
  ctx.strokeStyle = "#16283b";
  ctx.lineWidth = 5;
  ctx.fillStyle = "#243e5d";
  ctx.beginPath();
  ctx.moveTo(-15, -47);
  ctx.lineTo(-20, -7);
  ctx.lineTo(-5, -7);
  ctx.lineTo(0, -31);
  ctx.lineTo(7, -7);
  ctx.lineTo(22, -7);
  ctx.lineTo(17, -47);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#244f7a";
  ctx.beginPath();
  ctx.moveTo(-17, -91);
  ctx.lineTo(18, -91);
  ctx.lineTo(26, -46);
  ctx.lineTo(-23, -46);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#dfad83";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-17, -82);
  ctx.lineTo(-30, -60);
  ctx.lineTo(-23, -49);
  ctx.moveTo(18, -82);
  ctx.lineTo(34, -63);
  ctx.lineTo(28, -48);
  ctx.stroke();
  ctx.fillStyle = "#dba87b";
  ctx.strokeStyle = "#65442f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -108, 17, 0, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#1d2d40";
  ctx.beginPath();
  ctx.arc(0, -113, 18, Math.PI, Math.PI * 2);
  ctx.lineTo(17, -110);
  ctx.lineTo(-17, -110);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-18, -115, 36, 5);
  ctx.fillStyle = "#1a2a32";
  ctx.beginPath();
  ctx.arc(-6, -107, 2, 0, 7);
  ctx.arc(6, -107, 2, 0, 7);
  ctx.fill();
  ctx.strokeStyle = "#754a35";
  ctx.beginPath();
  ctx.moveTo(-5, -99);
  ctx.quadraticCurveTo(0, -95, 7, -100);
  ctx.stroke();
  ctx.fillStyle = "#202831";
  ctx.fillRect(-24, -12, 19, 12);
  ctx.fillRect(6, -12, 19, 12);
  ctx.restore();
}
function drawPolishedFloor() {
  const grad = ctx.createLinearGradient(0, ground, 0, H);
  grad.addColorStop(0, "#77859a");
  grad.addColorStop(0.18, "#364b65");
  grad.addColorStop(0.58, "#526985");
  grad.addColorStop(1, "#253b55");
  ctx.fillStyle = grad;
  ctx.fillRect(0, ground, W, H - ground);
  ctx.save();
  ctx.globalAlpha = 0.22;
  const scene = garageScenes[Math.floor(level / 3) % garageScenes.length];
  if (scene && scene.complete && scene.naturalWidth) {
    ctx.translate(0, 2 * ground + 9);
    ctx.scale(1, -0.36);
    ctx.drawImage(
      scene,
      0,
      0,
      scene.naturalWidth,
      scene.naturalHeight,
      0,
      0,
      W,
      ground,
    );
  }
  ctx.restore();
  const stripe = ground + 59;
  ctx.fillStyle = "#e8a62a";
  ctx.fillRect(0, stripe, W, 5);
  ctx.fillStyle = "#ffe15c";
  ctx.fillRect(0, stripe, W, 2);
  ctx.strokeStyle = "rgba(225,236,255,.13)";
  ctx.lineWidth = 1;
  for (let x = -((scroll * 0.6) % 155); x < W + 155; x += 155) {
    ctx.beginPath();
    ctx.moveTo(x, ground);
    ctx.lineTo(x - 35, H);
    ctx.stroke();
  }
  const shine = ctx.createLinearGradient(0, ground, 0, H);
  shine.addColorStop(0, "rgba(255,255,255,.19)");
  shine.addColorStop(0.3, "rgba(255,255,255,0)");
  shine.addColorStop(1, "rgba(255,255,255,.04)");
  ctx.fillStyle = shine;
  ctx.fillRect(0, ground, W, H - ground);
}
// Premium ambient layer: deterministic, bounded, behind all gameplay objects.
window.labAtmosphere = (() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  return (g,w,top,bottom,travel,key,time) => {
    if(reduced.matches || !Number.isFinite(w+top+bottom+travel+time) || w<=0 || bottom<=top) return;
    const snow=/snow/.test(key), dust=/junk|salvage|backlot/.test(key), neon=/wash|parking|parkgarage|evtech/.test(key);
    const warm=/dusk|driveway|pitlane|usedcars|repairshop/.test(key);
    const h=bottom-top, wrap=(v,m)=>((v%m)+m)%m;
    g.save();g.beginPath();g.rect(0,top,w,h);g.clip();
    const tint=warm?"255,170,95":neon?"90,185,255":"210,230,245";
    const light=g.createLinearGradient(0,top,0,bottom);
    light.addColorStop(0,"rgba("+tint+","+(0.035+0.018*Math.sin(time*.8))+")");light.addColorStop(1,"rgba("+tint+",0)");
    g.fillStyle=light;g.fillRect(0,top,w,h);
    if(!snow){g.fillStyle=dust?"#e4c49a":neon?"#a7dfff":"#d4e1eb";for(let i=0;i<12;i++){const x=wrap(i*137.53-travel*.09+time*(dust?8:3),w+24)-12;const y=top+wrap(i*79.31+Math.sin(time*.35+i)*9,h*.8);g.globalAlpha=(dust?.16:.10)*(0.6+0.4*Math.sin(time*.7+i)**2);g.fillRect(x,y,i%3===0?2:1,i%3===0?2:1);}}
    if(neon){g.globalAlpha=.06+.025*Math.sin(time*1.3);g.fillStyle="#72caff";g.fillRect(0,top+h*.62,w,2);}
    g.restore();
  };
})();
const sunsetRoute = new Image();
sunsetRoute.src="roadside.webp";
function ngDrawRoadsideBackground(){
 const top=-Math.max(OFF,275),h=(ground-top)/.81,w=Math.ceil(h*1.5);
 if(!sunsetRoute.naturalWidth){return}
 const shift=scroll*.21+w*.24, first=Math.floor(shift/w);
 for(let i=first;i<=first+Math.ceil(W/w);i++){
   ctx.save();
   ctx.translate(Math.round(i*w-shift)+(i%2?w:0),top);
   if(i%2)ctx.scale(-1,1);
   ctx.drawImage(sunsetRoute,0,0,w,h);
   ctx.restore();
 }
}
function drawGarageBackground() {
  if(ngRoadside){ngDrawRoadsideBackground();return;}
  const sc = sceneList(),
    imgs = sc.imgs;
  if (imgs.some((im) => im.complete && im.naturalWidth)) {
    const top = -Math.max(OFF, 275),
      tileH = H - top,
      ref = imgs.find((im) => im.naturalWidth),
      tileW = Math.round((tileH * ref.naturalWidth) / ref.naturalHeight),
      progress = scroll * 0.18,
      base = Math.floor(progress / tileW),
      offset = progress % tileW;
    for (let i = -1; i < 3; i++) {
      const im = imgs[(((base + i) % imgs.length) + imgs.length) % imgs.length];
      const tx = -offset + i * tileW;
      if (tx > W || tx + tileW < 0) continue; // this copy is off screen
      let drawn = false;
      if (im.complete && im.naturalWidth) {
        if (sc.real && imgs.length === 1 && (((base + i) % 2) + 2) % 2 === 1) {
          ctx.save();
          ctx.translate(tx + tileW, 0);
          ctx.scale(-1, 1);
          drawn = drawWideImage(im, 0, top, tileW, tileH, (x) => tx + tileW - x);
          ctx.restore();
        } else drawn = drawWideImage(im, tx, top, tileW, tileH, (x) => x);
      }
      if (!drawn) {
        ctx.fillStyle = "#334c5d";
        ctx.fillRect(-offset + i * tileW, top, tileW, tileH);
      }
    }
    if (!sc.real && sc.t.tint) {
      ctx.save();
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = sc.t.tint;
      ctx.fillRect(0, top, W, tileH);
      ctx.restore();
    }
    if (sc.t.fx === "dusk" && !sc.real) {
      const g = ctx.createLinearGradient(0, top, 0, ground);
      g.addColorStop(0, "rgba(255,120,60,.25)");
      g.addColorStop(1, "rgba(255,120,60,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, top, W, ground - top);
    }
    weather(sc.t);
    window.labAtmosphere(ctx,W,top,ground,scroll,sc.t.key+' '+(sc.t.fx||''),frames/60);
    const fade = ctx.createLinearGradient(0, ground - 30, 0, H);
    fade.addColorStop(0, "rgba(8,19,31,0)");
    fade.addColorStop(1, "rgba(8,19,31,.55)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, ground - 30, W, H - ground + 30);
    return;
  }
  const wall = ctx.createLinearGradient(0, 0, 0, ground);
  wall.addColorStop(0, "#344c61");
  wall.addColorStop(0.7, "#536b79");
  wall.addColorStop(1, "#2a3a47");
  ctx.fillStyle = wall;
  ctx.fillRect(0, -OFF, W, ground + OFF);
  ctx.fillStyle = "#223644";
  ctx.fillRect(0, 0, W, 36);
  ctx.fillStyle = "#b6c8d2";
  for (let x = 35; x < W; x += 180) {
    ctx.fillRect(x, 15, 110, 8);
    ctx.fillStyle = "#f4f4c9";
    ctx.fillRect(x + 8, 19, 94, 4);
    ctx.fillStyle = "#b6c8d2";
  }
  const bayWidth = 340,
    offset = (scroll * 0.22) % bayWidth;
  for (let i = -1; i < 4; i++) {
    const x = i * bayWidth - offset,
      variation = (((i + Math.floor((scroll * 0.22) / bayWidth)) % 4) + 4) % 4;
    ctx.save();
    ctx.translate(x, 0);
    ctx.fillStyle = "#243849";
    ctx.fillRect(14, 55, 312, 266);
    ctx.fillStyle = "#a2b6c2";
    ctx.fillRect(12, 50, 9, 275);
    ctx.fillRect(319, 50, 9, 275);
    ctx.fillStyle = "#7892a3";
    ctx.fillRect(20, 51, 300, 10);
    ctx.fillStyle = "#2a4355";
    ctx.fillRect(29, 67, 280, 244);
    ctx.fillStyle = "#a4b8c6";
    ctx.fillRect(40, 78, 90, 38);
    ctx.fillStyle = "#d3e2e7";
    ctx.fillRect(46, 84, 78, 25);
    ctx.fillStyle = "#ffda6a";
    ctx.font = "bold 15px system-ui";
    ctx.fillText("SERVICE BAY " + (variation + 1), 83, 44);
    ctx.fillStyle = "#415967";
    ctx.fillRect(35, 293, 268, 13);
    const lifted = variation === 0 || variation === 2,
      carY = lifted ? 160 : 255;
    illustratedLift(168, 313);
    const carColors = ["#d9e4ec", "#c94d42", "#6ca4cb", "#a5b6c1"],
      paint = carColors[variation];
    if (lifted) {
      ctx.fillStyle = "#e5bf4c";
      ctx.fillRect(70, carY + 80, 197, 6);
      ctx.fillStyle = "#d7e0e5";
      ctx.fillRect(148, carY + 87, 39, 12);
    }
    illustratedMechanic(variation % 2 === 0 ? 297 : 43, 315);
    ctx.restore();
  }
  ctx.fillStyle = "#283b48";
  ctx.fillRect(0, 318, W, ground - 318);
  ctx.fillStyle = "#536673";
  ctx.fillRect(0, 319, W, 5);
  ctx.fillStyle = "#7b8488";
  ctx.fillRect(0, ground, W, 7);
  ctx.fillStyle = "#4a5054";
  ctx.fillRect(0, ground + 7, W, H - ground - 7);
  ctx.strokeStyle = "#626b71";
  ctx.lineWidth = 1.5;
  for (let x = -(scroll % 95); x < W + 95; x += 95) {
    ctx.beginPath();
    ctx.moveTo(x, ground + 7);
    ctx.lineTo(x - 45, H);
    ctx.stroke();
  }
}
function drawEscapeTrail() {
  if (state !== "running" || scroll < world - 650) return;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = "#b8dfff";
  for (let i = 0; i < 5; i++) {
    let x = player.x - 18 - i * 12;
    ctx.beginPath();
    ctx.ellipse(x, ground - 11, 10 + i * 2, 2 + i * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
const NG_EQUIPMENT_ART={"Fuel container":"M12 16h27v30H12z M18 16V8h15v8 M39 19l8-8 5 5-13 13 M18 24l15 15 M33 24L18 39","Jump pack":"M9 15h38v30H9z M18 15V9h20v6 M30 20l-10 13h9l-4 9 13-15H28","Gloves":"M14 44V26l-6-9 5-4 8 10V9h5v13V6h5v16V9h5v15l5-9 5 3-4 20-8 6z","Multimeter":"M14 5h28v45H14z M19 10h18v12H19z M28 28a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M28 35l4-5","Lockout kit":"M8 17h40v30H8z M20 17V9h16v8 M8 30h40 M24 27h8v7h-8z","Jack":"M5 45h46 M10 42l32-29 M14 13l32 29 M8 13h40 M28 8v5 M28 27h23","Chocks":"M5 43h22V19z M30 43h21V19z","Lug wrench":"M9 9l38 38 M47 9L9 47 M5 5l8 8 M43 43l8 8 M43 13l8-8 M5 51l8-8","Torque wrench":"M12 44l27-27 M7 39l10 10 M39 5a9 9 0 1 0 0 18a9 9 0 1 0 0-18 M39 10v8","Pressure gauge":"M28 5a17 17 0 1 0 0 34a17 17 0 1 0 0-34 M28 22l9-8 M28 39v12","Battery":"M6 17h44v30H6z M12 17V9h9v8 M35 17V9h9v8 M12 30h12 M18 24v12 M33 30h11","Ratchet":"M12 46l24-25 M36 5a10 10 0 1 0 0 20a10 10 0 1 0 0-20 M32 11h8v8h-8z","Sockets":"M7 21h12v26H7z M22 13h12v34H22z M37 5h12v42H37z M7 26h12 M22 18h12 M37 10h12","Plug kit":"M7 15h42v34H7z M7 15l6-8h30l6 8 M16 25h24 M16 33h24 M16 41h24","Pliers":"M12 48l14-25 M44 48L30 23 M26 23L15 7l9 2 4 10 4-10 9-2-11 16 M28 22v5","Inflator":"M8 18h33v29H8z M14 18V9h21v9 M41 28q12 0 12 14v7 M17 26h15v12H17z"};

const ngEquipmentPaths={};
function kitIndex(name){return Object.keys(NG_EQUIPMENT_ART).indexOf(name)}
function kitIcon(name){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=72;
 canvas.style.cssText='width:23px;height:23px;display:block;flex:none';
 const draw=()=>PressArt.cell(canvas.getContext('2d'),['rescue',kitIndex(name)],0,0,72,72);
 if(!draw())window.addEventListener('load',draw,{once:true});
 return canvas;
}

function ngDrawEquipment(name,x,y){
 if(window.PressArt){
  ctx.save();ctx.translate(x,y);
  ctx.shadowColor='#ffbf29';ctx.shadowBlur=12;
  ctx.fillStyle='#082427';ctx.strokeStyle='#ffca45';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,34,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;
  PressArt.cell(ctx,['rescue',kitIndex(name)],-29,-29,58,58);
  ctx.restore();label(name.toUpperCase(),x,y-64);return;
 }
ctx.save();ctx.translate(x,y);const g=ctx.createRadialGradient(-7,-9,2,0,0,23);g.addColorStop(0,"#b33b38");g.addColorStop(1,"#481019");ctx.fillStyle=g;ctx.strokeStyle="#ffd36c";ctx.lineWidth=2;ctx.shadowColor="#ffcb56";ctx.shadowBlur=8;ctx.beginPath();ctx.arc(0,0,22,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.save();ctx.translate(-15,-15);ctx.scale(30/56,30/56);ctx.strokeStyle="#fff0c8";ctx.lineWidth=4;ctx.lineCap="round";ctx.lineJoin="round";if(NG_EQUIPMENT_ART[name]&&typeof Path2D!=="undefined"){const p=ngEquipmentPaths[name]||(ngEquipmentPaths[name]=new Path2D(NG_EQUIPMENT_ART[name]));ctx.stroke(p);}ctx.restore();ctx.fillStyle="#111820";ctx.fillRect(-34,24,68,12);ctx.fillStyle="#fff";ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.fillText(name,0,33,66);ctx.restore();}
function render() {
  // mirror levels flip the whole scene left-to-right
  ctx.setTransform(window.mirrorOn ? -1 : 1, 0, 0, 1, window.mirrorOn ? W : 0, 0);
  ctx.clearRect(0, 0, W, CH);
  ctx.translate(0, OFF);
  if (!window.RedlineGame?.bay()) {drawGarageBackground();window.RedlineGame?.printScene();}
  for (const o of obstacles) {
    let x = o.x - scroll;
    if (x < -110 || x > W + 120) continue;
    if (HAZ[o.kind]) {
      drawHazard(o, x);
      continue;
    }
    ctx.save();
    ctx.translate(x, ground - o.h / 2);
    ctx.rotate(o.angle);
    const sprite = toolSprites[o.kind] || art[o.kind];
    if (sprite && sprite.complete && sprite.naturalWidth) {
      ctx.drawImage(sprite, -o.w / 2, -o.h / 2, o.w, o.h);
    } else {
      toolIllustration(o.kind, 0, 0, o.w, o.h);
    }
    ctx.restore();
  }
  if (level >= 3 && scroll < world - 450) {
    magnetList().forEach(([mx, my], i) => drawMagnet(mx, my, i > 0));
  }
  if (window.FX) FX.drawWorld();
  let dx = world - scroll - 210;
  if (dx < W + 290) destination(dx);
  for (const c of coins) {
    if (c.taken) continue;
    const cx = c.x - scroll;
    if (cx < -30 || cx > W + 30) continue;
    const cy = c.y + Math.sin(frames * 0.09 + c.x) * 2;
    if(c.equipment){ngDrawEquipment(c.equipment,cx,cy);continue;}
    if(window.RedlineGame){RedlineGame.token(cx,cy);continue;}
    if (coinSprite.complete && coinSprite.naturalWidth) {
      const sq = Math.abs(Math.cos(frames * 0.06 + c.x * 0.01));
      ctx.drawImage(
        coinSprite,
        cx - 15 * Math.max(0.35, sq),
        cy - 13,
        30 * Math.max(0.35, sq),
        26,
      );
    } else {
      ctx.fillStyle = "#ffd34b";
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, 7);
      ctx.fill();
    }
  }
  for (const p of powerups) {
    if (p.taken) continue;
    let px = p.x - scroll;
    if (px < -30 || px > W + 30) continue;
    const ps = window.FX && FX.isNewPower(p.type) ? FX.powerSprite(p.type) : powerSprites[
        ["shield", "slow", "boost", "magnet"].includes(p.type)
          ? p.type
          : "spring"
      ];
    if (ps && ps.complete && ps.naturalWidth) {
      const bob = Math.sin(frames * 0.08 + p.x) * 3,
        sz = 58 + Math.sin(frames * 0.12) * 2;
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(frames * 0.12);
      ctx.fillStyle = "#4fc3ff";
      ctx.beginPath();
      ctx.arc(px, p.y + bob, 32, 0, 7);
      ctx.fill();
      ctx.restore();
      const ar = ps.naturalWidth / ps.naturalHeight,
        dh = ar > 1 ? sz / ar : sz,
        dw = ar > 1 ? sz : sz * ar;
      ctx.drawImage(ps, px - dw / 2, p.y + bob - dh / 2, dw, dh);
      continue;
    }
    ctx.fillStyle =
      p.type === "shield"
        ? "#55d7ed"
        : p.type === "slow"
          ? "#a6e478"
          : p.type === "boost"
            ? "#ff8854"
            : p.type === "magnet"
              ? "#cb85ff"
              : p.type === "wd40"
                ? "#2f6fd6"
                : p.type === "rocket"
                  ? "#ff5a3c"
                  : "#ffca48";
    ctx.beginPath();
    ctx.arc(px, p.y, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.stroke();
    powerIcon(p.type, px, p.y);
  }
  window.RedlineGame?.showClaw();
  if (chase === "hand") {
    const im = chase === "hand" ? chaserSprites.glove : chaserSprites[chase];
    let chasePulse = handReach().p;
    let hx = -40 + chasePulse * 120 - (boost > 0 ? 36 : 0),
      hy = ground - 94 + Math.sin(frames * 0.07) * 3;
    if (im && im.complete && im.naturalWidth) {
      ctx.save();
      ctx.globalAlpha = 0.98;
      if (chase === "hand") {
        if(window.PressArt)ctx.drawImage(im,hx-44,hy-6,136,108);else ctx.drawImage(im, hx - 128, hy - 6, 215, 108);
        if (!window.PressArt && chasePulse > 0.55) {
          ctx.save();
          ctx.translate(hx + 75, hy + 48);
          ctx.rotate(-0.55 * chasePulse);
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.moveTo(-8, k * 12 - 12);
            ctx.quadraticCurveTo(
              20,
              k * 12 - 17,
              27 - k * 5,
              k * 12 + 3 + chasePulse * 13,
            );
            ctx.strokeStyle = "#151d28";
            ctx.lineWidth = 13;
            ctx.lineCap = "round";
            ctx.stroke();
            ctx.strokeStyle = "#778696";
            ctx.lineWidth = 5;
            ctx.stroke();
          }
          ctx.restore();
        }
      } else {
        ctx.drawImage(im, hx - 25, hy - 32, 85, 99);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = chase === "hand" ? "#ed9d68" : "#e43539";
      ctx.beginPath();
      ctx.roundRect(hx - 30, hy, 65, 42, 14);
      ctx.fill();
    }
  }
  if (shield > 0) {
    const fl = shield < 60 && Math.floor(frames / 5) % 2;
    ctx.save();
    ctx.globalAlpha = fl ? 0.25 : 0.55;
    ctx.strokeStyle = "#63e5f6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (ngStarter()) { ctx.ellipse(player.x, player.y + player.r - 52, 55, 65, 0, 0, Math.PI * 2); } else { ctx.arc(player.x - 18, player.y, 40, 0, Math.PI * 2); }
    ctx.stroke();
    ctx.restore();
    const ps = powerSprites.shield;
    if (ps && ps.complete && ps.naturalWidth && !fl) {
      ctx.drawImage(ps, player.x + (ngStarter()?38:14), player.y - (ngStarter()?100:38), 24, 25);
    }
  }
  drawEscapeTrail();
  {
    const lift = Math.max(0, Math.min(1, (ground - player.r - player.y) / 160));
    ctx.save();
    ctx.globalAlpha = 0.35 * (1 - lift * 0.7);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(
      player.x,
      ground + 2,
      30 * (1 - lift * 0.5),
      6 * (1 - lift * 0.5),
      0,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }
  // the upright Runner (runner.js) or the rolling socket; both use the same hitbox
  if (!(window.Runner && Runner.active() && Runner.draw(ctx)) && !window.RedlineGame?.run()) {
    ctx.save();
    ctx.translate(player.x, player.y);
    if (!ngStarter()) ctx.rotate(Math.sin(player.angle) * 0.22);
    const hero = heroSprites.socket;
    const ngDefault = ngStarter() && ngFrames[ngGender()].run.some(f=>f.complete&&f.naturalWidth);
    if (ngDefault) {
      const sprite = ngCurrentFrame(ground - player.r - player.y > 2);
      const reference = ngFrames[ngGender()].run.find(f=>f.complete&&f.naturalWidth) || sprite;
      const airborne = Math.max(0, ground - player.r - player.y);
      ctx.save();
      ctx.fillStyle = "rgba(0,0,0," + Math.max(.08,.32-airborne/350) + ")";
      ctx.beginPath(); ctx.ellipse(0, ground-player.y+2, 24, 5, 0, 0, Math.PI*2); ctx.fill();
      ctx.translate(0,player.r); ngDrawAligned(ctx,sprite,reference);
      ctx.restore();
    } else if (hero && hero.complete && hero.naturalWidth) {
      // a composite (skin + looks) has headroom above and below the 900x430 sprite
      const big = hero.naturalHeight > 430, k = 62 / 430;
      if (big) ctx.drawImage(hero, -87, -33 - LOOK_HEAD * k, 131, hero.naturalHeight * k);
      else ctx.drawImage(hero, -87, -33, 131, 62);
    } else {
      image("socket10", 0, 0, 52, 52);
    }
    ctx.restore();
  }
  if (window.FX) FX.drawOver();
  window.RedlineGame?.draw();

  ctx.fillStyle = "#ffcb43";
  ctx.fillRect(
    0,
    -OFF,
    W * Math.min(1, (scroll + player.x) / (world - 100)),
    5,
  );
}
function tick(t) {
  if (state !== "running") return;
  let dt = Math.min(2.2, (t - (last || t)) / 16.67);
  last = t;
  let speed =
    (3.25 + Math.min(2.9, level * 0.022) + Math.min(0.55, Math.max(0, level - 200) * 0.003) + Math.min(0.3, Math.max(0, level - 400) * 0.002)) *
    DIFF[settings.difficulty].speed *
    (1 + runSpeedBonus) *
    (slow > 0 ? 0.68 : 1) *
    (boost > 0 ? 1.45 : 1) *
    (window.FX ? FX.speedMul() : 1) *
    dt;
  scroll += speed;
  frames += dt;
  if (shield > 0) shield -= dt;
  if (slow > 0) slow -= dt;
  if (boost > 0) boost -= dt;
  if (coinMagnet > 0) coinMagnet -= dt;
  powHud();
  if (window.FX && FX.tick(dt, speed) === "stop") return;
  player.vy = Math.min(10, player.vy + 0.64 * dt);
  player.y += player.vy * dt;
  if (player.y < 48) {
    player.y = 48;
    player.vy = Math.max(0, player.vy);
  }
  if (player.y >= ground - player.r) {
    player.y = ground - player.r;
    player.vy = 0;
    player.jumps = 0;
    player.flightMode = false;
    if (jumpBuffer > 0) performJump(-10.7);
  }
  if (jumpBuffer > 0) jumpBuffer = Math.max(0, jumpBuffer - dt);
  // the socket's rocking tilt: a steady gentle rate. Tying it to speed made it flip
  // tilt almost every frame at high speed, which read as a blurry, shaking socket.
  player.angle += (0.15 + 0.05 * Math.min(1, runSpeedBonus / 0.6) + (player.vy !== 0 ? 0.03 : 0)) * dt;
  $("speedLabel").textContent = (1 + runSpeedBonus).toFixed(2) + "×";
  $("speedFill").style.width = ((runSpeedBonus / 0.6) * 100).toFixed(1) + "%";
  $("distance").textContent =
    Math.min(100, Math.floor(((scroll + player.x) / (world - 170)) * 100)) +
    "%";
  for (const o of obstacles) {
    const hz = HAZ[o.kind];
    if (hz && hz.move === "roll" && o.x - scroll < W + 60) o.x -= hz.vx * dt;
    const lift = hazLift(o);
    let x = o.x - scroll;
    if (
      !o.cleared &&
      Math.abs(x - player.x) < o.w * 0.5 + player.r &&
      player.y + player.r < ground - lift - o.h + 9
    )
      o.jumpCleared = true;
    if (!o.cleared && x + o.w * 0.5 < player.x - player.r) {
      o.cleared = true;
      if (o.jumpCleared) {
        runSpeedBonus = Math.min(0.6, runSpeedBonus + 0.04);
        sfx("power");
        $("tip").textContent =
          "CLEAN JUMP! SPEED +" + Math.round(runSpeedBonus * 100) + "%";
      }
    }
    if (
      shield <= 0 &&
      !(window.FX && FX.ghost()) &&
      Math.abs(x - player.x) < player.r + o.w * 0.4 &&
      player.y + player.r > ground - lift - o.h + 7 &&
      player.y - player.r < ground - lift - 3
    ) {
      sfx("hit");
      buzz("heavy");
      stopMusic();
      render();
      crash(
        "CLANK!",
        "Your 10mm rolled into " +
          (hz ? hz.name : TOOL_NAME[o.kind]) +
          ". " +
          (hz && hz.move === "bounce"
            ? "Roll under it while it bounces up, or jump over it."
            : hz && hz.move === "roll"
              ? "It rolls toward you, so jump a little earlier."
              : "Jump earlier, or double-tap to get more height."),
        "TRY AGAIN",
        null,
        hz && !toolSprites[o.kind] ? "hero" : "tool:" + o.kind,
      );
      return;
    }
  }
  for (const c of coins) {
    if (c.taken) continue;
    const dx = c.x - scroll - player.x,
      dy = c.y - player.y;
    const attracted =
      coinMagnet > 0 && Math.abs(dx) < 115 && Math.abs(dy) < 105;
    if ((Math.abs(dx) < 30 && Math.abs(dy) < 33) || attracted) {
      c.taken = true;
      if(c.equipment){sfx("power");ngRoadsideStatus();continue;}
      runCoins++;
      if (window.FX) runCoins += FX.coinBonus();
      const earned=window.RedlineGame?.coin()||100;runScore += earned;
      sfx("power");
      $("coinsCount").textContent = totalCoins + runCoins;
      $("scoreCount").textContent = totalScore + runScore;
      $("tip").textContent = "+"+earned+" POINTS! 10MM COIN!";
    }
  }
  for (const p of powerups) {
    if (
      !p.taken &&
      Math.abs(p.x - scroll - player.x) < 37 &&
      Math.abs(p.y - player.y) < 52
    ) {
      p.taken = true;
      sfx("power");
      buzz("medium");
      const pm = window.FX ? FX.powerMul() : 1;
      if (window.FX && FX.pickup(p.type, pm)) {
      } else if (p.type === "shield") shield = 320 * pm;
      else if (p.type === "slow") slow = 340 * pm;
      else if (p.type === "boost") boost = 300 * pm;
      else if (p.type === "magnet") coinMagnet = 400 * pm;
      else {
        player.vy = -12;
        player.jumps = 1;
      }
      $("tip").textContent =
        p.type === "shield"
          ? "Shield activated!"
          : p.type === "slow"
            ? "Slow motion activated!"
            : p.type === "boost"
              ? "SPEED BOOST! 45% faster for 5 seconds!"
              : p.type === "magnet"
                ? "COIN MAGNET! Collect nearby coins!"
                : window.FX && FX.pickupText(p.type)
                  ? FX.pickupText(p.type)
                  : "Spring bounce!";
    }
  }
  if (
    chase === "magnet" &&
    shield <= 0 &&
    frames > 60 &&
    frames % 210 < 65 &&
    player.y < ground - player.r - 30
  ) {
    player.vy -= 0.09 * dt;
  }
  if (level >= 3 && frames > 90 && scroll < world - 450) {
    const near = magnetList().some(
      ([mx, my]) => Math.abs(player.x - mx) < 42 && player.y < my + 80,
    );
    if (near && shield <= 0 && !(window.FX && FX.rocketOn())) {
      sfx("hit");
      buzz("heavy");
      stopMusic();
      render();
      crash(
        "MAGNETIZED!",
        "The overhead magnet grabbed your 10mm. Stay low when it passes, or grab a shield.",
        "TRY AGAIN",
        null,
        "magnet",
      );
      return;
    }
    if (near && shield > 0) {
      $("tip").textContent = "Shield blocked the magnet!";
    }
  }
  if(window.RedlineGame?.updateClaw(dt,speed))return;
  if (chase === "hand" && frames > 140 && scroll < world - 450) {
    const grab = handReach(),
      reach = grab.p;
    const handTip = -40 + reach * 120 - (boost > 0 ? 36 : 0) + 87;
    if (reach > 0.72 && grab.cycle !== lastGrabSoundCycle) {
      lastGrabSoundCycle = grab.cycle;
      sfx("grab");
    }
    const grounded = player.y >= ground - player.r - 8;
    if (reach > 0.65 && shield <= 0 && boost <= 0 && grounded) {
      $("tip").textContent = "HAND REACHING! JUMP!";
    }
    if (
      reach > 0.88 &&
      handTip >= player.x - player.r * 0.55 &&
      shield <= 0 &&
      !(window.FX && FX.ghost()) &&
      boost <= 0 &&
      grounded
    ) {
      sfx("hit");
      buzz("heavy");
      stopMusic();
      render();
      crash(
        "GOT GRABBED!",
        "The mechanic snatched your 10mm. Jump when the glove reaches out, or grab a shield or speed boost.",
        "TRY AGAIN",
        null,
        "glove",
      );
      return;
    }
  }
  if (scroll + player.x >= world - 170) {
    scroll = world - 288;
    const grounded = player.y >= ground - player.r - 3;
    const airborne = player.vy >= -1;
    let success = false;
    if (goalMode === "under") {
      if (!grounded && player.vy >= 0 && player.y > ground - player.r - 60) {
        player.y = ground - player.r;
        player.vy = 0;
      }
      success = player.y >= ground - player.r - 3;
    } else if (goalMode === "drawer")
      success = airborne && player.y >= 222 && player.y <= 305;
    else if (goalMode === "bench")
      success = airborne && player.y >= 179 && player.y <= 257;
    else if (goalMode === "engine")
      success = airborne && player.y >= 166 && player.y <= 257;
    else if (goalMode === "shelf")
      success = airborne && player.y >= 147 && player.y <= 251;
    if (!success) {
      $("distance").textContent = "99%";
      $("tip").textContent =
        goalMode === "under"
          ? "Roll under the vehicle or toolbox!"
          : goalMode === "drawer"
            ? "Jump into the open drawer!"
            : goalMode === "engine"
              ? "Land in the engine!"
              : goalMode === "bench"
                ? "Land on the workbench!"
                : "Land on the tool cart shelf!";
      render();
      rafId = requestAnimationFrame(tick);
      return;
    }
    sfx("win");
    buzz("success");
    stopMusic();
    if(ngRoadside){ngCustomerArrival();return;}
    if (window.FX && FX.onWin()) return;
    totalCoins += runCoins;
    totalScore += runScore + 500;
    localStorage.setItem("tenmm-coins", totalCoins);
    localStorage.setItem("tenmm-score", totalScore);
    $("coinsCount").textContent = totalCoins;
    $("scoreCount").textContent = totalScore;
    $("distance").textContent = "100%";
    const equipmentReward = ngEquipmentReward(level);
    if(level===MAX_LEVEL) localStorage.setItem("tenmm-finale","1");
    best = Math.max(best, Math.min(MAX_LEVEL, level + 1));
    localStorage.setItem("tenmm-escape-best", best);
    localStorage.setItem("tenmm-escape-current", Math.min(MAX_LEVEL, level + 1));
    render();
    popup(
      level===MAX_LEVEL ? "THE GREAT ESCAPE!" : "ESCAPED!",
      "You " +
        (goalMode === "drawer"
          ? "jumped into the open drawer"
          : goalMode === "engine"
            ? "hid inside the engine"
            : goalMode === "bench"
              ? "landed on the workbench"
              : goalMode === "shelf"
                ? "landed on the tool cart shelf"
                : "escaped underneath the " +
                  destinations[(level - 1) % 4].toLowerCase()) +
        "! +" +
        runCoins +
        " coin" +
        (runCoins === 1 ? "" : "s") +
        " • +" +
        (runScore + 500) +
        " points." + (window.RedlineGame?.summary()||"") + equipmentReward,
      level % 10 === 0
        ? "BONUS ROUND!"
        : level === MAX_LEVEL
          ? "PLAY AGAIN"
          : "NEXT LEVEL",
      () => {
        const go = () => {
          if(level===MAX_LEVEL){showFinale();return;}
          level++;
          start();
        };
        if (level % 10 === 0) bonusIntro(go);
        else go();
      },
      "win",
    );
    if (window.FX) FX.afterWin();
    return;
  }
  render();
  rafId = requestAnimationFrame(tick);
}
function showMenu() {
  ngHideEquipmentHUD();
  ngRoadsideExit();
  $("message").onclick = null;
  cancelAnimationFrame(rafId);
  stopMusic();
  state = "menu";
  hidePanels();
  $("overlay").classList.remove("hidden");
  $("eyebrow").textContent = "THE GREAT SOCKET ESCAPE";
  setArt("hero");
  $("menuLevels").style.display = "";
  $("menuLevels").onclick = showLevels;
  $("menuShop").style.display = "";
  $("menuShop").onclick = showShop;
  $("message").textContent = "WHERE’S MY 10MM?!";
  $("details").textContent =
    "Every mechanic loses a 10mm. This one is running away! Roll, double-jump, triple-jump and hide before you get caught.";
  $("go").textContent =
    best > 1 ? "CONTINUE LEVEL " + Math.max(best, level) : "PLAY ADVENTURE";
  $("go").onclick = () => {
    level = Math.max(best, level);
    if (!storySeen) showStory();
    else if (!tutorialSeen) showTutorial();
    else start();
  };
  $("menuExtra").style.display = "";
  $("menuExtra").textContent = "HOW TO PLAY";
  $("menuExtra").onclick = showTutorial;
  $("menuSettings").style.display = "";
  $("menuSettings").textContent = "SETTINGS";
  $("menuSettings").onclick = showSettings;
  if (window.showHome) showHome(showMenu.intro === true);
  showMenu.intro = false;
}
function showStory() {
  state = "story";
  hidePanels();
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("overlay").classList.remove("hidden");
  $("menuSettings").style.display = "none";
  $("menuExtra").style.display = "";
  $("menuExtra").textContent = "SKIP INTRO";
  $("menuExtra").onclick = () => {
    storySeen = true;
    localStorage.setItem("tenmm-story", "yes");
    showTutorial();
  };
  const scenes = [
    ["glove", "Last job of the night. LJ reaches for his trusty 10mm."],
    ["hero", "“I quit!” Ten knots his scarf, kicks the drawer open and bolts."],
    ["danger", "Zoe hits the retrieval switch. The whole shop wakes up."],
    ["toolbox", "Beat the claw to the hiding spot. Nobody puts Ten back in the box."],
  ];
  let index = 0;
  function next() {
    if (index >= scenes.length) {
      storySeen = true;
      localStorage.setItem("tenmm-story", "yes");
      showTutorial();
      return;
    }
    setArt(scenes[index][0]);
    $("menuArt").dataset.scene=index;
    $("eyebrow").textContent = "THE STORY • " + (index + 1) + "/4";
    $("message").textContent = "THE GREAT ESCAPE";
    $("details").textContent = scenes[index][1];
    $("go").textContent = index === scenes.length - 1 ? "LET’S PLAY" : "NEXT";
    $("go").onclick = () => {
      index++;
      next();
    };
  }
  next();
}
function showTutorial() {
  state = "tutorial";
  hidePanels();
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("overlay").classList.remove("hidden");
  setArt("hero");
  $("eyebrow").textContent = "HOW TO PLAY";
  $("message").textContent = "LEARN THE ESCAPE";
  $("details").textContent =
    "Tap to jump. Tap twice to jump higher, or three times fast to fly. " + (window.classicEdition ? "Collect coins for 100 points each. " : "Chain coins within 2 seconds to score up to 5×. ") + "Dodge the tools and hit the hiding spot!";
  $("go").textContent = "START LEVEL " + level;
  $("go").onclick = () => {
    tutorialSeen = true;
    localStorage.setItem("tenmm-tutorial", "yes");
    level = Math.max(1, level);
    start();
  };
  $("menuExtra").style.display = "";
  $("menuExtra").textContent = "MAIN MENU";
  $("menuExtra").onclick = showMenu;
  $("menuSettings").style.display = "none";
}
const DIFF = {
  easy: { speed: 0.85, label: "EASY" },
  normal: { speed: 1, label: "NORMAL" },
  hard: { speed: 1.15, label: "HARD" },
};
function loadSettings() {
  const d = {
    sfx: localStorage.getItem("tenmm-sound") !== "off",
    music: true,
    haptics: true,
    difficulty: "normal",
    layout: "two",
    startMode: "tap",
    radio: null,
    sfxVol: 1,
    musicVol: 0.8,
  };
  try {
    const saved = JSON.parse(localStorage.getItem("tenmm-settings") || "{}");
    for (const k of Object.keys(d)) if (k in saved) d[k] = saved[k];
  } catch (e) {}
  if (!["easy", "normal", "hard"].includes(d.difficulty))
    d.difficulty = "normal";
  if (!["game", "mine", "off"].includes(d.radio)) d.radio = d.music ? "game" : "off";
  d.music = d.radio === "game";
  return d;
}
function saveSettings() {
  try {
    localStorage.setItem("tenmm-settings", JSON.stringify(settings));
    localStorage.setItem("tenmm-sound", settings.sfx ? "on" : "off");
  } catch (e) {}
}
function applyLayout() {
  document.body.classList.toggle("one-button", settings.layout === "one");
  $("jump").textContent = settings.layout === "one" ? "TAP TO JUMP" : "JUMP";
}
const ICON = {
  pause:
    '<svg viewBox="0 0 96 96" width="88"><rect x="8" y="8" width="80" height="80" rx="22" fill="#0d2035" stroke="#79cfff" stroke-width="4"/><rect x="30" y="26" width="13" height="44" rx="4" fill="#ffcb43"/><rect x="53" y="26" width="13" height="44" rx="4" fill="#ffcb43"/></svg>',
  gear:
    '<svg viewBox="0 0 96 96" width="88"><rect x="8" y="8" width="80" height="80" rx="22" fill="#0d2035" stroke="#79cfff" stroke-width="4"/><g transform="translate(48 48)" fill="#ffcb43">' +
    [0, 45, 90, 135, 180, 225, 270, 315]
      .map(
        (a) =>
          '<rect x="-6" y="-30" width="12" height="14" rx="3" transform="rotate(' +
          a +
          ')"/>',
      )
      .join("") +
    '<circle r="20"/><circle r="8" fill="#0d2035"/></g></svg>',
  map:
    '<svg viewBox="0 0 96 96" width="88"><rect x="8" y="8" width="80" height="80" rx="22" fill="#0d2035" stroke="#79cfff" stroke-width="4"/>' +
    [0, 1, 2]
      .map((r) =>
        [0, 1, 2]
          .map(
            (c) =>
              '<rect x="' +
              (22 + c * 19) +
              '" y="' +
              (22 + r * 19) +
              '" width="14" height="14" rx="4" fill="' +
              (r * 3 + c < 5 ? "#ffcb43" : "#3d5266") +
              '"/>',
          )
          .join(""),
      )
      .join("") +
    "</svg>",
  win:
    '<svg viewBox="0 0 120 40" width="120" style="display:block;margin:0 auto 4px">' +
    [20, 60, 100]
      .map(
        (x, i) =>
          '<polygon transform="translate(' +
          x +
          " " +
          (i === 1 ? 18 : 24) +
          ") scale(" +
          (i === 1 ? 1.25 : 1) +
          ')" points="0,-15 4.4,-4.6 15,-4.6 6.5,2.2 9.6,13 0,6.6 -9.6,13 -6.5,2.2 -15,-4.6 -4.4,-4.6" fill="#ffcb43" stroke="#b97a08" stroke-width="2"/>',
      )
      .join("") +
    "</svg>",
};
function setArt(x) {
  delete $("menuArt").dataset.scene; $("menuArt").dataset.kind=x;
  const runner = window.Runner && Runner.active(), skinSrc = () => (runner ? (x === "win" ? "lt/u-victory.webp" : "lt/u-idle_01.webp") : ngStarter() ? ngPortrait(equippedSkin(), x === "win" ? "victory" : "idle") : skinArt());
  const el = $("menuArt"),
    img = (src, st) =>
      '<img src="' + src + '" alt="" style="' + (st || "") + '">';
  let h;
  if (x === "hero") h = img(skinSrc());
  else if (x === "win") h = ICON.win + img(skinSrc(), "width:170px");
  else if(x==="claw")h='<canvas id="clawPic" width="240" height="170"></canvas>';
  else if (x === "glove") h = img("chaser-glove.webp", "width:200px");
  else if (x === "magnet")
    h =
      img("chaser-magnet.webp", "width:110px") +
      img(skinSrc(), "width:130px;margin-top:-6px;transform:rotate(-14deg)");
  else if (x === "toolbox") h = img("toolbox-open.webp?v=2", "width:170px");
  else if (x === "danger")
    h =
      '<div style="display:flex;align-items:center;justify-content:center;gap:10px">' +
      img("tool-wrench.webp", "width:90px;display:inline-block;margin:0") +
      img("chaser-magnet.webp", "width:60px;display:inline-block;margin:0") +
      img("chaser-glove.webp", "width:90px;display:inline-block;margin:0") +
      "</div>";
  else if (x.startsWith("tool:"))
    h =
      '<div style="display:flex;align-items:center;justify-content:center;gap:6px">' +
      img(
        "tool-" + x.slice(5) + ".webp" + (x.slice(5)==="cart"?"?v=2":""),
        "width:" +
          ([
            "tool:meter",
            "tool:jack",
            "tool:phillips",
            "tool:flathead",
            "tool:evilsocket",
            "tool:bolt",
            "tool:screw",
            "tool:nut",
          ].includes(x)
            ? 80
            : 140) +
          "px;display:inline-block;margin:0",
      ) +
      img(
        skinSrc(),
        "width:120px;display:inline-block;margin:0;transform:rotate(18deg)",
      ) +
      "</div>";
  else if (ICON[x]) h = ICON[x];
  else {
    el.textContent = x;
    return;
  }
  el.innerHTML = h;
  if(x==="claw")window.RedlineGame?.clawPortrait($("clawPic").getContext("2d"));
  for(const im of el.querySelectorAll("img")) if(im.getAttribute("src").startsWith("nextgen-sprites/")) ngImageFallback(im,equippedSkin());
}
function hidePanels() {
  {
    const r = document.getElementById("ready");
    if (r && state !== "ready") r.classList.add("hidden");
  }
  if (window.hideHome && state !== "menu") hideHome();
  $("opts").classList.remove("on");
  $("levels").classList.remove("on");
  $("shop").classList.remove("on");
}
function buzz(kind) {
  if (!settings.haptics) return;
  try {
    const C = window.Capacitor,
      native = !!(
        C &&
        typeof C.isNativePlatform === "function" &&
        C.isNativePlatform()
      );
    const H =
      native && typeof C.registerPlugin === "function"
        ? (window.__hap = window.__hap || C.registerPlugin("Haptics"))
        : null;
    if (H) {
      (kind === "success"
        ? H.notification({ type: "SUCCESS" })
        : H.impact({
            style:
              kind === "heavy"
                ? "HEAVY"
                : kind === "medium"
                  ? "MEDIUM"
                  : "LIGHT",
          })
      ).catch(() => {});
    } else if (navigator.vibrate) {
      navigator.vibrate(
        kind === "heavy" ? 60 : kind === "success" ? [30, 40, 30] : 12,
      );
    } else webTick(kind === "success" || kind === "heavy" ? 2 : 1);
  } catch (e) {}
}
// Background music: a short procedural garage loop (no audio files to ship or license).
let musicTimer = 0,
  musicStep = 0,
  musicNext = 0,
  musicGain = null;
const BASS = [45, 45, 52, 45, 48, 48, 43, 43],
  LEAD = [69, 0, 72, 0, 76, 74, 72, 0, 67, 0, 71, 0, 74, 72, 71, 0];
function midi(n) {
  return 440 * Math.pow(2, (n - 69) / 12);
}
function note(freq, t, dur, type, vol) {
  const o = audioCtx.createOscillator(),
    g = audioCtx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(musicGain);
  o.start(t);
  o.stop(t + dur + 0.02);
}
// ---- Original chiptune soundtrack (composed for this game) ----
const NOTE_IX = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};
function nm(t) {
  const m = t.match(/^([A-G][#b]?)(\d)$/);
  return m ? 12 * (+m[2] + 1) + NOTE_IX[m[1]] : 0;
}
// a bar is 16 sixteenth-steps: a note starts it, '.' holds, '_' is a rest
function bar(str) {
  const out = [];
  let cur = null;
  for (const tk of str.trim().split(/\s+/)) {
    if (tk === ".") {
      if (cur) cur.len++;
      out.push(null);
    } else if (tk === "_") {
      cur = null;
      out.push(null);
    } else {
      cur = { n: nm(tk), len: 1 };
      out.push(cur);
    }
  }
  while (out.length < 16) out.push(null);
  return out;
}
const CHORD = {
  Am: [57, 60, 64],
  F: [53, 57, 60],
  C: [48, 52, 55],
  G: [55, 59, 62],
  Dm: [50, 53, 57],
  E: [52, 56, 59],
  Bb: [46, 50, 53],
  A: [45, 49, 52],
  Em: [52, 55, 59],
  B: [47, 51, 54],
};
const SONGS = {
  level: {
    bpm: 140,
    chords: "Am F C G Am F C G Dm Am F E Dm Am F E",
    drums: "beat",
    lead: [
      "E5 _ A5 _ G5 _ E5 _ D5 _ E5 . . . _ _",
      "C5 _ D5 _ E5 _ F5 _ E5 _ D5 _ C5 . . .",
      "G4 _ C5 _ E5 _ G5 _ F5 _ E5 _ D5 _ C5 _",
      "D5 . . . B4 _ G4 _ B4 _ D5 _ G5 . . .",
      "E5 _ A5 _ G5 _ E5 _ D5 _ E5 . . . _ _",
      "A5 _ G5 _ F5 _ E5 _ D5 _ C5 _ D5 . . .",
      "E5 _ G5 _ C6 . . . B5 _ G5 _ E5 _ G5 _",
      "D5 . . . . . . . E5 _ G#5 _ B5 _ E6 _",
      "F5 . . . E5 _ D5 _ A4 . . . D5 _ F5 _",
      "E5 . . . C5 _ A4 _ E4 . . . A4 _ C5 _",
      "A5 . . . G5 _ F5 _ C5 . . . F5 _ A5 _",
      "G#5 . . . B5 . . . E6 . . . D6 _ B5 _",
      "A5 _ F5 _ D5 _ F5 _ A5 _ D6 _ C6 _ A5 _",
      "C6 _ A5 _ E5 _ A5 _ C6 _ E6 _ D6 _ C6 _",
      "B5 . . . A5 _ G5 _ F5 . . . E5 _ D5 _",
      "E5 . . . . . . . _ _ _ _ _ _ _ _",
    ],
    bass: [
      0,
      null,
      12,
      null,
      0,
      null,
      12,
      null,
      0,
      null,
      12,
      null,
      0,
      null,
      7,
      null,
    ],
    arp: true,
  },
  title: {
    bpm: 108,
    chords: "Dm Dm Bb A Dm Dm Bb A",
    drums: "soft",
    lead: [
      "D5 _ _ F5 _ _ A5 _ G#5 _ A5 _ _ _ _ _",
      "D6 _ _ C6 _ _ A5 _ F5 _ G5 _ A5 _ _ _",
      "F5 _ _ D5 _ _ Bb4 _ D5 _ F5 _ Bb5 . . .",
      "A5 _ G5 _ F5 _ E5 _ C#5 . . . A4 _ _ _",
      "D5 _ _ F5 _ _ A5 _ G#5 _ A5 _ _ _ _ _",
      "D6 _ _ E6 _ _ F6 _ E6 _ D6 _ A5 _ _ _",
      "G5 _ _ F5 _ _ D5 _ F5 _ Bb5 _ D6 . . .",
      "C#6 . . . A5 . . . E5 . . . C#5 . . .",
    ],
    bass: [
      0,
      null,
      null,
      12,
      null,
      null,
      7,
      null,
      0,
      null,
      null,
      12,
      null,
      null,
      10,
      null,
    ],
    arp: false,
  },
  bonus: {
    bpm: 156,
    chords: "Em Em C B Em Em C B",
    drums: "tense",
    lead: [
      "B5 _ B5 _ _ _ B5 _ C6 _ B5 _ A5 _ G5 _",
      "F#5 _ G5 _ A5 _ B5 _ E5 . . . _ _ _ _",
      "C6 _ C6 _ _ _ C6 _ D6 _ C6 _ B5 _ A5 _",
      "G5 _ F#5 _ E5 _ D#5 _ F#5 . . . B5 . . .",
      "E6 _ D6 _ B5 _ G5 _ E5 _ G5 _ B5 _ D6 _",
      "C6 . . . B5 _ A5 _ G5 . . . F#5 _ E5 _",
      "E5 _ G5 _ C6 _ E6 _ D6 _ C6 _ B5 _ A5 _",
      "B5 . . . . . . . D#6 . . . F#6 . . .",
    ],
    bass: [0, 0, 12, 0, 0, 10, 0, 12, 0, 0, 12, 0, 0, 7, 0, 10],
    arp: false,
  },
};
for (const k in SONGS) {
  const s = SONGS[k];
  s.bars = s.lead.map(bar);
  s.ch = s.chords.split(" ");
}
let musicSong = "level",
  musicKey = 0,
  noiseBuf = null;
function noise(t, dur, vol, hp) {
  if (!noiseBuf) {
    noiseBuf = audioCtx.createBuffer(
      1,
      audioCtx.sampleRate * 0.3,
      audioCtx.sampleRate,
    );
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = audioCtx.createBufferSource(),
    f = audioCtx.createBiquadFilter(),
    g = audioCtx.createGain();
  s.buffer = noiseBuf;
  f.type = "highpass";
  f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(musicGain);
  s.start(t);
  s.stop(t + dur + 0.02);
}
function kick(t, vol) {
  const o = audioCtx.createOscillator(),
    g = audioCtx.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(musicGain);
  o.start(t);
  o.stop(t + 0.18);
}
function playStep(song, step, t, sx) {
  const b = step >> 4,
    i = step & 15,
    barN = b % song.bars.length,
    root = CHORD[song.ch[barN % song.ch.length]],
    k = musicKey;
  const L = song.bars[barN][i];
  if (L) note(midi(L.n + k), t, sx * L.len * 0.92, "square", 0.026);
  const bs = song.bass[i];
  if (bs !== null)
    note(midi(root[0] - 12 + bs + k), t, sx * 0.85, "triangle", 0.07);
  if (song.arp && i % 2 === 0)
    note(midi(root[(i / 2) % 3] + 12 + k), t, sx * 0.7, "square", 0.009);
  if (song.drums === "beat") {
    if (i === 0 || i === 6 || i === 8 || i === 11) kick(t, 0.16);
    if (i === 4 || i === 12) noise(t, 0.12, 0.07, 1200);
    if (i % 2 === 0) noise(t, 0.03, 0.025, 7000);
  } else if (song.drums === "soft") {
    if (i === 0 || i === 8) kick(t, 0.1);
    if (i === 4 || i === 12) noise(t, 0.05, 0.03, 3000);
    if (i % 4 === 2) noise(t, 0.025, 0.015, 8000);
  } else if (song.drums === "tense") {
    if (i % 4 === 0) kick(t, 0.13);
    if (i === 12) noise(t, 0.1, 0.06, 1500);
    noise(t, 0.02, 0.02, 9000);
  }
}
function startMusic(which) {
  if (!settings.music) return;
  audioReady();
  if (!audioCtx) return;
  which = which || "level";
  const key =
    which === "level" ? [0, 2, -2, 3, 5, -3, 1, -5][themeIndex(level) % 8] : 0;
  if (musicTimer && musicSong === which && musicKey === key) return;
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = 0;
  }
  musicSong = which;
  musicKey = key;
  if (!musicGain) {
    musicGain = audioCtx.createGain();
    musicGain.connect(audioCtx.destination);
  }
  musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
  musicGain.gain.setValueAtTime(0.6, audioCtx.currentTime);
  const song = SONGS[which],
    bpm = song.bpm + (which === "level" ? Math.min(16, level * 0.08) : 0),
    sx = 60 / bpm / 4;
  musicStep = 0;
  musicNext = audioCtx.currentTime + 0.06;
  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== "running") return;
    // if the game stalled (busy screen, phone hiccup), skip the missed beats instead of playing them all at once
    if (musicNext < audioCtx.currentTime - 0.05) {
      const missed = Math.ceil((audioCtx.currentTime - musicNext) / sx);
      musicNext += missed * sx;
      musicStep += missed;
    }
    while (musicNext < audioCtx.currentTime + 0.25) {
      playStep(song, musicStep, musicNext, sx);
      musicNext += sx;
      musicStep++;
    }
  }, 60);
}
function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = 0;
  }
  if (musicGain && audioCtx) {
    try {
      musicGain.gain.cancelScheduledValues(audioCtx.currentTime);
      musicGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    } catch (e) {}
  }
}
// iPhone can interrupt or silently break the game's sound (full-screen ads, calls, Siri, other apps).
// Rebuild the sound engine when that happens and pick the music back up.
function audioReset() {
  if (window.DIAG) DIAG("audio engine rebuilt");
  const wasSong = musicTimer ? musicSong : null;
  stopMusic();
  try { audioCtx && audioCtx.close(); } catch (e) {}
  audioCtx = null;
  musicGain = null;
  noiseBuf = null;
  audioReady();
  watchAudio();
  if (wasSong) startMusic(wasSong);
}
window.audioReset = audioReset;
let watchedCtx = null;
// when iOS hands the sound back (after a call, Siri, another app...), put our audio session back,
// at most every few seconds
function audioBack() {
  if (!audioCtx || audioCtx.state !== "running" || !window.applyAudioSession) return;
  if (performance.now() - (audioBack.t || -1e9) < 3000) return;
  audioBack.t = performance.now();
  applyAudioSession(true);
}
function watchAudio() {
  if (!audioCtx || watchedCtx === audioCtx) return;
  watchedCtx = audioCtx;
  audioCtx.onstatechange = () => {
    if (!audioCtx || document.hidden) return;
    if (audioCtx.state === "running") audioBack();
    // asking again right away looped while iOS held the audio; audioReady() retries at most once a second
    else audioReady();
  };
}
setInterval(() => {
  if (document.hidden || !audioCtx) return;
  watchAudio();
  // the clock stops moving when iOS has taken the sound away without saying so
  const t = audioCtx.currentTime;
  // rebuilding the audio engine is slow on iPhones (it froze the game when it repeated every 1.5 s),
  // so do it at most once every 20 s
  if (audioCtx.state === "running" && t === watchAudio.lastT && (state === "running" || state === "bonus") && performance.now() - (audioReset.t || -1e9) > 20000) {
    audioReset.t = performance.now();
    audioReset();
  }
  watchAudio.lastT = t;
  if (audioCtx.state !== "running" && (state === "running" || state === "bonus")) audioReady();
}, 1500);
// Going to the home screen / another app: everything goes silent.
// The old version only suspended the sound engine when it said "running"; on iPhone it can say
// "interrupted" at that moment, so the music kept playing in the background. Now each step runs
// on its own (one failing can't skip the rest), the music volume drops to zero first, and it also
// runs on pagehide. Coming back rebuilds the sound engine (ui.js), so nothing has to be undone here.
function silenceForBackground() {
  try { if (state === "running") $("pause").onclick(); } catch (e) {}
  try { stopMusic(); } catch (e) {}
  try { if (musicGain && audioCtx) { musicGain.gain.cancelScheduledValues(0); musicGain.gain.value = 0; } } catch (e) {}
  try { if (window.SFX_BUS) window.SFX_BUS.gain.value = 0; } catch (e) {}
  try { if (audioCtx && audioCtx.state !== "closed") audioCtx.suspend().catch(() => {}); } catch (e) {}
}
document.addEventListener("visibilitychange", () => { if (document.hidden) silenceForBackground(); });
window.addEventListener("pagehide", silenceForBackground);
let settingsFrom = "menu",
  resetArmed = false;
function showSettings() {
  if (state === "paused" || state === "menu") settingsFrom = state;
  state = "settings";
  resetArmed = false;
  $("overlay").classList.remove("hidden");
  $("levels").classList.remove("on");
  setArt("gear");
  $("eyebrow").textContent = "SETTINGS";
  $("message").textContent = "GAME OPTIONS";
  $("details").textContent =
    "Sound plays through the ringer. If you hear nothing, check the Silent switch and volume.";
  $("menuExtra").style.display = "none";
  $("menuSettings").style.display = "none";
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("go").textContent = "BACK";
  $("go").onclick = () => {
    hidePanels();
    if (settingsFrom === "paused") {
      state = "running";
      $("pause").onclick();
    } else showMenu();
  };
  renderOptions();
  $("opts").classList.add("on");
}
function renderOptions() {
  const rows = [
    [
      "Sound effects",
      settings.sfx ? "ON" : "OFF",
      settings.sfx,
      () => {
        settings.sfx = !settings.sfx;
        soundOn = settings.sfx;
        if (soundOn) {
          audioReady();
          sfx("power");
        }
      },
    ],
    [
      "FX Volume",
      Math.round((settings.sfxVol ?? 1) * 100) + "%",
      settings.sfx,
      () => {
        const L = [1, 0.75, 0.5, 0.25], i = L.indexOf(settings.sfxVol ?? 1);
        settings.sfxVol = L[(i + 1) % L.length];
        window.applyVolumes && applyVolumes(); audioReady(); sfx("coin");
      },
    ],
    [
      "Music Volume",
      Math.round((settings.musicVol ?? 0.8) * 100) + "%",
      settings.radio !== "off",
      () => {
        const L = [0.8, 0.6, 0.4, 0.2, 1], i = L.indexOf(settings.musicVol ?? 0.8);
        settings.musicVol = L[(i + 1) % L.length];
        window.applyVolumes && applyVolumes();
      },
    ],
    [
      "Music",
      settings.radio === "mine" ? "MY MUSIC" : settings.music ? "GAME" : "OFF",
      settings.radio !== "off",
      () => {
        if (window.RadioUI) return RadioUI.open();
        settings.music = !settings.music;
        settings.radio = settings.music ? "game" : "off";
        if (settings.music && settingsFrom !== "paused") {
          audioReady();
        } else stopMusic();
      },
    ],
    [
      "Vibration",
      settings.haptics ? "ON" : "OFF",
      settings.haptics,
      () => {
        settings.haptics = !settings.haptics;
        buzz("medium");
        if (
          !(
            window.Capacitor &&
            Capacitor.isNativePlatform &&
            Capacitor.isNativePlatform()
          ) &&
          !navigator.vibrate
        )
          $("details").textContent =
            "In the iPhone browser, vibration only works on taps (iOS 18 or newer). The App Store version vibrates on crashes and wins too.";
      },
    ],
    [
      "Difficulty",
      DIFF[settings.difficulty].label,
      true,
      () => {
        const o = ["easy", "normal", "hard"];
        settings.difficulty = o[(o.indexOf(settings.difficulty) + 1) % 3];
        $("details").textContent = {
          easy: "EASY: slower game, slower magnet.",
          normal: "NORMAL: regular speed, one overhead magnet.",
          hard: "HARD: faster game and a SECOND magnet on the rail. Flying gets risky!",
        }[settings.difficulty];
      },
    ],
    [
      "Jump buttons",
      settings.layout === "one" ? "ONE BIG" : "TWO",
      true,
      () => {
        settings.layout = settings.layout === "one" ? "two" : "one";
        applyLayout();
      },
    ],
    [
      "Next level",
      settings.startMode === "auto" ? "START RIGHT AWAY" : "TAP TO START",
      true,
      () => {
        settings.startMode = settings.startMode === "auto" ? "tap" : "auto";
        $("details").textContent =
          settings.startMode === "auto"
            ? "START RIGHT AWAY: each level begins as soon as it loads."
            : "TAP TO START: each level waits until you tap, so you can get ready.";
      },
    ],
    [
      "Cloud save",
      window.SaveSync
        ? SaveSync.cloud
          ? "iCLOUD ON"
          : SaveSync.status.toUpperCase()
        : "THIS DEVICE",
      !!(window.SaveSync && SaveSync.cloud),
      () => {
        $("details").textContent =
          window.SaveSync && SaveSync.cloud
            ? "Your coins, finishes and progress back up to iCloud and come back on any iPhone signed in to the same Apple ID."
            : window.SaveSync && SaveSync.native
              ? "Saved on this iPhone. Sign in to iCloud in iPhone Settings to back up and sync your progress."
              : "Saved in this browser.";
      },
    ],
    [
      "Privacy policy",
      "OPEN",
      false,
      () =>
        window.open(
          "https://honestechceo.github.io/10mm/privacy.html",
          "_blank",
        ),
    ],
    ...(window.Monetize && Monetize.native
      ? [
          [
            "Remove ads",
            Monetize.adsRemoved
              ? "REMOVED"
              : Monetize.paying
                ? "…"
                : Monetize.price,
            Monetize.adsRemoved,
            async () => {
              if (Monetize.adsRemoved || Monetize.paying) return;
              $("details").textContent = "Opening the App Store…";
              const r = await Monetize.buyRemoveAds();
              if (!r.skip) {
                $("details").textContent = r.msg;
                toast(r.msg, r.ok);
              }
              renderOptions();
            },
          ],
          [
            "Restore purchase",
            Monetize.paying ? "…" : "RESTORE",
            false,
            async () => {
              if (Monetize.paying) return;
              $("details").textContent = "Checking the App Store…";
              const r = await Monetize.restore();
              if (!r.skip) {
                $("details").textContent = r.msg;
                toast(r.msg, r.ok);
              }
              renderOptions();
            },
          ],
          ["Ad privacy", "CHOICES", false, () => Monetize.privacy()],
        ]
      : []),
    ["Gift code", "ENTER", false, () => setTimeout(redeemGift, 50)],
    ...(window.SaveSync && SaveSync.native ? [["Older saves", "VIEW", false, () => setTimeout(showOlderSaves, 50)]] : []),
    [
      "Progress",
      resetArmed ? "TAP TO CONFIRM" : "RESET",
      false,
      () => {
        if (!resetArmed) {
          resetArmed = true;
          return;
        }
        resetProgress();
      },
      "danger",
    ],
  ];
  const box = $("opts");
  box.innerHTML = "";
  for (const [label, value, on, act, cls] of rows) {
    const row = document.createElement("div");
    row.className = "opt";
    const span = document.createElement("span");
    span.textContent = label;
    const b = document.createElement("button");
    b.textContent = value;
    b.className = cls || (on ? "on" : "");
    if (
      window.Monetize &&
      Monetize.paying &&
      (label === "Remove ads" || label === "Restore purchase")
    )
      b.disabled = true;
    b.onclick = (e) => {
      e.preventDefault();
      if (b.disabled) return;
      act();
      saveSettings();
      renderOptions();
    };
    row.append(span, b);
    box.append(row);
  }
}
// ---------- support: gift codes (coins back for players who lost them) ----------
// Code = AMOUNT-ID-CHECK, e.g. 500-K7Q2-X9F3. Each ID works once per device. Make codes with scripts/gift_code.py.
// tester code version: bumping it (new code) switches off tester mode that was turned on with an older code
const TESTER_V = "4";
try { if (localStorage.getItem("tenmm-tester") === "1" && localStorage.getItem("tenmm-tester-v") !== TESTER_V) localStorage.setItem("tenmm-tester", "0"); } catch (e) {}
const GIFT_SALT = "honestech-10mm-wrench-7731";
function giftCheck(amount, id) {
  let h = 2166136261;
  for (const ch of GIFT_SALT + "|" + amount + "|" + id) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = ""; for (let i = 0; i < 4; i++) { s += A[h % 32]; h = Math.floor(h / 32); }
  return s;
}
function redeemGift() {
  const raw = (window.prompt("Enter your gift code") || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!raw) return;
  // the tester code (only its fingerprint lives here) turns tester mode on or off
  const tfp = giftCheck("tester", raw) + giftCheck("tester2", raw);
  if (raw === "HONESTECH10MM" || tfp === "WH9SUZS4" || tfp === "LNPYJEUC") { // App Review code, Juan's own code
    const on = localStorage.getItem("tenmm-tester") !== "1";
    localStorage.setItem("tenmm-tester", on ? "1" : "0"); localStorage.setItem("tenmm-tester-v", TESTER_V);
    $("details").textContent = on ? "Tester mode ON: every level, drawer and Service Bay kit is open." : "Tester mode OFF.";
    // say it out loud too: the details line can sit off screen, and entering the code twice turns it back off
    toast(on ? "TESTER MODE ON: everything is open. Enter the code again to turn it off." : "TESTER MODE OFF", on);
    buzz("success"); return;
  }
  // the crew code unlocks LJ and Zoe in Toolbox Adventure (only its fingerprint lives here)
  if (giftCheck("crew", raw) + giftCheck("crew2", raw) === "J5LVGH8W") {
    let own = []; try { own = JSON.parse(localStorage.getItem("tenmm-lt-crew") || "[]"); } catch (e) {}
    localStorage.setItem("tenmm-lt-crew", JSON.stringify([...new Set([...own, "lj", "zoe"])]));
    $("details").textContent = "Gift code accepted: LJ and Zoe are unlocked in Toolbox Adventure!";
    toast("LJ and Zoe unlocked! Pick them under CHARACTER in Toolbox Adventure.", true);
    sfx("win"); buzz("success"); return;
  }
  const m = raw.match(/^(\d{1,5})-([A-Z0-9]{4})-([A-Z0-9]{4})$/);
  let used = []; try { used = JSON.parse(localStorage.getItem("tenmm-redeemed") || "[]"); } catch (e) {}
  if (!m || giftCheck(+m[1], m[2]) !== m[3] || +m[1] > 20000) { $("details").textContent = "That code doesn't look right. Check it and try again."; toast("That code doesn't look right. Check it and try again.", false); buzz("heavy"); return; }
  if (used.includes(m[2])) { $("details").textContent = "That code was already used on this phone."; toast("That code was already used on this phone.", false); return; }
  used.push(m[2]); localStorage.setItem("tenmm-redeemed", JSON.stringify(used));
  totalCoins += +m[1]; localStorage.setItem("tenmm-coins", totalCoins);
  $("coinsCount").textContent = totalCoins;
  $("details").textContent = "Gift code accepted: +" + m[1] + " coins! You now have " + totalCoins + ".";
  toast("Gift code accepted: +" + m[1] + " coins!", true);
  sfx("win"); buzz("success");
}
async function showOlderSaves() {
  const box = $("opts"), h = (await SaveSync.history()).slice().reverse();
  box.innerHTML = "";
  $("details").textContent = h.length ? "Your phone keeps a few older saves. Restoring one replaces your current progress." : "No older saves on this phone yet.";
  for (const s of h) {
    const d = s.data || {}, row = document.createElement("div"); row.className = "opt";
    const span = document.createElement("span");
    span.textContent = new Date(s.t).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " · Lv " + (d["tenmm-escape-best"] || 1) + " · " + (d["tenmm-coins"] || 0) + " coins";
    const b = document.createElement("button"); b.textContent = "RESTORE";
    b.onclick = () => { if (b.textContent !== "TAP TO CONFIRM") { b.textContent = "TAP TO CONFIRM"; return; } $("details").textContent = "Restoring…"; SaveSync.restoreFrom(s); };
    row.append(span, b); box.append(row);
  }
  const back = document.createElement("div"); back.className = "opt";
  const bs = document.createElement("span"); bs.textContent = "Back to settings";
  const bb = document.createElement("button"); bb.textContent = "BACK"; bb.onclick = () => { renderOptions(); $("details").textContent = ""; };
  back.append(bs, bb); box.append(back);
}
function resetProgress() {
  for (const k of [
    "tenmm-finale",
    "tenmm-escape-current",
    "tenmm-escape-best",
    "tenmm-coins",
    "tenmm-score",
    "tenmm-story",
    "tenmm-tutorial",
  ])
    localStorage.removeItem(k);
  level = 1;
  best = 1;
  totalCoins = 0;
  totalScore = 0;
  storySeen = false;
  tutorialSeen = false;
  resetArmed = false;
  settingsFrom = "menu";
  createLevel();
  render();
  $("details").textContent = "Progress reset. You are back at level 1.";
  buzz("heavy");
}

const SKINS = [
  { id: "chrome", name: "Shop Chrome", price: 0 },
  { id: "golden10", name: "Golden 10MM", price: 0, lock: "FINISH TOOLBOX ADVENTURE" },
  { id: "rusty", name: "Junkyard Rust", price: 100 },
  { id: "black", name: "Black Impact", price: 150 },
  { id: "candy", name: "Candy Red", price: 250 },
  { id: "gold", name: "24K Gold", price: 400 },
  { id: "neon", name: "Neon Blue", price: 600 },
  { id: "purple", name: "Finder's Purple", price: 0, bonus: 3 },
  { id: "champ", name: "Daily Champ", price: 0, lock: "7-DAY DAILY STREAK" },
  { id: "afterburner", name: "Afterburner", price: 0, lock: "ENDLESS: RUN 1000 M" },
  { id: "diamond", name: "Diamond Finder", price: 0, bonus: 6 },
  { id: "santa", name: "Santa Socket", price: 300, holiday: [12, 1, 12, 31] },
  {
    id: "candycane",
    name: "Candy Cane",
    price: 300,
    holiday: [11, 25, 12, 31],
  },
  { id: "valentine", name: "Sweetheart", price: 300, holiday: [2, 1, 2, 14] },
  {
    id: "shamrock",
    name: "Lucky Shamrock",
    price: 300,
    holiday: [3, 1, 3, 17],
  },
  { id: "easter", name: "Easter Egg", price: 300, holiday: [3, 20, 4, 30] },
  { id: "usa", name: "Stars & Stripes", price: 300, holiday: [6, 20, 7, 10] },
  {
    id: "pumpkin",
    name: "Jack-o-Lantern",
    price: 300,
    holiday: [10, 1, 10, 31],
  },
  { id: "turkey", name: "Turkey Day", price: 300, holiday: [11, 1, 11, 30] },
  { id: "pitcrew", name: "Pit Crew Chrome", price: 200 },
  { id: "firered", name: "Fire Engine Red", price: 200 },
  { id: "electric", name: "Electric Blue", price: 200 },
  { id: "pink", name: "Hot Pink", price: 200 },
  { id: "royal", name: "Royal Purple", price: 200 },
  { id: "gunmetal", name: "Gunmetal", price: 250 },
  { id: "sunset", name: "Sunset Orange", price: 250 },
  { id: "lime", name: "Lime Squeeze", price: 250 },
  { id: "teal", name: "Teal Wave", price: 250 },
  { id: "mint", name: "Mint Condition", price: 250 },
  { id: "copper", name: "Copper Top", price: 350 },
  { id: "bronze", name: "Bronze Age", price: 350 },
  { id: "rosegold", name: "Rose Gold", price: 400 },
  { id: "emerald", name: "Emerald", price: 400 },
  { id: "midnight", name: "Midnight Blue", price: 450 },
  { id: "pearl", name: "Pearl White", price: 500 },
  { id: "lava", name: "Molten Lava", price: 600 },
  { id: "camo", name: "Camo", price: 300 },
  { id: "barnfind", name: "Barn Find", price: 300 },
  { id: "checkered", name: "Checkered Flag", price: 300 },
  { id: "oldglory", name: "Old Glory", price: 350 },
  { id: "puertorico", name: "Puerto Rico", price: 350 },
  { id: "blueline", name: "Thin Blue Line", price: 350 },
  { id: "carbon", name: "Carbon Fiber", price: 450 },
  { id: "trackday", name: "Track Day", price: 450 },
  { id: "goldrush", name: "Gold Rush", price: 500 },
  { id: "titanium", name: "Burnt Titanium", price: 500 },
  { id: "visor", name: "Iron Visor", price: 550 },
  { id: "menace", name: "Red Menace", price: 550 },
  { id: "flames", name: "Hot Rod Flames", price: 650 },
  { id: "frost", name: "Frostbite", price: 650 },
  { id: "storm", name: "Storm Surge", price: 700 },
  { id: "haze", name: "Purple Haze", price: 700 },
  { id: "slime", name: "Toxic Slime", price: 750 },
  { id: "biohazard", name: "Biohazard", price: 750 },
  { id: "skull", name: "Skull Crusher", price: 800 },
  { id: "galaxy", name: "Galaxy", price: 900 },
  // Legendary collection: the big coin goals
  { id: "diamondplate", name: "Diamond Plate", price: 1500, legend: true },
  { id: "damascus", name: "Damascus Steel", price: 1800, legend: true },
  { id: "icecrystal", name: "Ice Crystal", price: 2000, legend: true },
  { id: "lavarock", name: "Lava Rock", price: 2200, legend: true },
  { id: "lightning", name: "Lightning Strike", price: 2500, legend: true },
  { id: "glitch", name: "Glitch", price: 2800, legend: true },
  { id: "dragon", name: "Dragon Scale", price: 3200, legend: true },
  { id: "aurora", name: "Northern Lights", price: 3500, legend: true },
  { id: "pharaoh", name: "Pharaoh Gold", price: 4000, legend: true },
  { id: "moltengold", name: "Molten Gold", price: 5000, legend: true },
    { id: "chromequeen", name: "Chrome Queen", price: 0, glam: true },
  { id: "hotpinkglam", name: "Hot Pink Glam", price: 250, glam: true },
  { id: "purplediva", name: "Purple Diva", price: 250, glam: true },
  { id: "redracer", name: "Red Racer", price: 300, glam: true },
  { id: "blueracer", name: "Blue Racer", price: 300, glam: true },
  { id: "goldglam", name: "Gold Glam", price: 450, glam: true },
  { id: "rosegoldglam", name: "Rose Gold Glam", price: 450, glam: true },
  { id: "holoqueen", name: "Holo Queen", price: 600, glam: true },
  { id: "leopard", name: "Leopard Print", price: 400, glam: true },
  { id: "zebra", name: "Zebra Stripe", price: 400, glam: true },
  { id: "carbonqueen", name: "Carbon Queen", price: 450, glam: true },
  { id: "usaglam", name: "Stars & Stripes Glam", price: 350, glam: true },
  { id: "camoqueen", name: "Camo Queen", price: 350, glam: true },
  { id: "mermaid", name: "Mermaid Scales", price: 500, glam: true },
  { id: "galaxyglam", name: "Galaxy Glam", price: 650, glam: true },
  { id: "heartbreaker", name: "Heartbreaker", price: 400, glam: true },
  { id: "pearlqueen", name: "Quilted Pearl", price: 550, glam: true },
  { id: "crowned", name: "Royal Crown", price: 600, glam: true },
  { id: "snowqueen", name: "Snow Queen", price: 450, glam: true },
  { id: "floral", name: "Cherry Blossom", price: 400, glam: true },
  { id: "porcelain", name: "Porcelain Doll", price: 300, glam: true },
  // Legendary Queens: premium female finishes
  { id: "rosequartz", name: "Rose Quartz", price: 1500, glam: true, legend: true },
  { id: "champagnegold", name: "Champagne Gold", price: 1800, glam: true, legend: true },
  { id: "butterflywings", name: "Butterfly Wings", price: 2000, glam: true, legend: true },
  { id: "peacock", name: "Peacock", price: 2200, glam: true, legend: true },
  { id: "opaldream", name: "Opal Dream", price: 2500, glam: true, legend: true },
  { id: "unicorn", name: "Unicorn", price: 2800, glam: true, legend: true },
  { id: "blackpearl", name: "Black Pearl", price: 3200, glam: true, legend: true },
  { id: "rubyheart", name: "Ruby Heart", price: 3500, glam: true, legend: true },
  { id: "sapphiretiara", name: "Sapphire Tiara", price: 4000, glam: true, legend: true },
  { id: "diamondqueen", name: "Diamond Queen", price: 5000, glam: true, legend: true },
];
function inSeason(sk) {
  if (!sk.holiday) return false;
  const d = new Date(),
    v = (d.getMonth() + 1) * 100 + d.getDate(),
    [m1, d1, m2, d2] = sk.holiday;
  return v >= m1 * 100 + d1 && v <= m2 * 100 + d2;
}
function skinPrice(sk) {
  return inSeason(sk) ? Math.round(sk.price / 2) : sk.price;
}
function skinFile(id) {
  return "socket-" + id + ".webp";
}
function ownedSkins() {
  if(localStorage.getItem("tenmm-tester")==="1")return SKINS.map(s=>s.id);
  try {
    const o = JSON.parse(localStorage.getItem("tenmm-skins") || '["chrome"]');
    return Array.isArray(o) ? [...new Set([...o, "chrome", "chromequeen"])] : ["chrome", "chromequeen"];
  } catch (e) {
    return ["chrome", "chromequeen"];
  }
}
function equippedSkin() {
  const e = localStorage.getItem("tenmm-skin") || "chrome";
  return ownedSkins().includes(e) ? e : "chrome";
}
// ---------- face looks + disguises: pieces drawn on top of whatever skin is equipped ----------
const LOOK_SLOTS = { aura: "AURA", eyes: "EYES", mouth: "MOUTH", head: "HEAD", ears: "BLING" };
const LOOKS = [
  { id: "lashes", name: "Long Lashes", slot: "eyes", price: 150, at: ["eyes", 1.1, -0.12, "c"] },
  { id: "brows", name: "Angry Brows", slot: "eyes", price: 150, at: ["eyes", 1.05, -0.28, "c"] },
  { id: "glasses", name: "Nose Disguise", slot: "eyes", price: 300, at: ["eyes", 1.25, 0.2, "c"] },
  { id: "ninja", name: "Ninja Mask", slot: "eyes", price: 350, at: ["eyes", 1.45, 0.04, "c"] },
  { id: "welding", name: "Welding Mask", slot: "eyes", price: 400, at: ["eyes", 1.6, 0.32, "c"] },
  { id: "lips", name: "Lipstick", slot: "mouth", price: 150, at: ["mouth", 0.75, 0, "c"] },
  { id: "grin", name: "Chipped Grin", slot: "mouth", price: 150, at: ["mouth", 0.95, 0, "c"] },
  { id: "mustache", name: "Handlebar Mustache", slot: "mouth", price: 200, at: ["mouth", 0.95, -0.14, "c"] },
  { id: "beard", name: "Mechanic Beard", slot: "mouth", price: 250, at: ["mouth", 1.25, 0.32, "c"] },
  { id: "bow", name: "Big Bow", slot: "head", price: 200, at: ["top", 0.55, 0.12, "b"] },
  { id: "hardhat", name: "Hard Hat", slot: "head", price: 250, at: ["top", 1.0, 0.16, "b"] },
  { id: "cap", name: "Trucker Cap", slot: "head", price: 250, at: ["top", 1.0, 0.16, "b"] },
  { id: "cowboy", name: "Cowboy Hat", slot: "head", price: 300, at: ["top", 1.15, 0.18, "b"] },
  { id: "hoops", name: "Gold Hoop", slot: "ears", price: 200, at: ["side", 0.3, 0, "t"] },
];
// auras: a glowing ring + streaks drawn behind the socket; any aura works with any skin
const AURA_LIST = [["pitcrew", "Pit Crew", 300], ["goldrush", "Gold Rush", 400], ["carbon", "Red Line", 300], ["storm", "Storm", 450], ["camo", "Toxic Green", 300], ["oldglory", "Old Glory", 400], ["flames", "Inferno", 500], ["slime", "Slime", 500], ["firered", "Fire Red", 300], ["haze", "Purple Haze", 450], ["frost", "Frostbite", 450], ["barnfind", "Sparks", 400], ["skull", "Ghost", 450], ["biohazard", "Biohazard", 500], ["menace", "Red Menace", 400], ["visor", "Iron", 400], ["checkered", "Checkered", 400], ["trackday", "Track Day", 400], ["galaxy", "Galaxy", 600], ["puertorico", "Puerto Rico", 400], ["electric", "Electric Blue", 300], ["pink", "Hot Pink", 300], ["royal", "Royal Purple", 300], ["titanium", "Rainbow", 600], ["blueline", "Thin Blue Line", 400]];
for (const [k, n, p] of AURA_LIST) LOOKS.push({ id: "aura-" + k, img: "aura-" + k + ".webp", name: n + " Aura", slot: "aura", price: p, at: ["body", 1.1, 0, "ring"] });
// where the face sits on the two families of socket art (900x430 sprites)
const FACE_A = { body: [610, 240, 430], eyes: [695, 175, 200], mouth: [680, 238, 160], top: [705, 95, 260], side: [835, 215, 200] };
const FACE_B = { body: [625, 225, 470], eyes: [705, 170, 200], mouth: [700, 280, 170], top: [710, 40, 270], side: [880, 205, 200] };
const FACE_B_SKINS = new Set("chrome golden10 pitcrew goldrush carbon storm camo oldglory flames slime firered haze frost barnfind skull biohazard menace visor checkered trackday galaxy puertorico electric pink royal titanium blueline gunmetal sunset lime teal mint copper bronze rosegold emerald midnight pearl lava chromequeen hotpinkglam purplediva redracer blueracer goldglam rosegoldglam holoqueen leopard zebra carbonqueen usaglam camoqueen mermaid galaxyglam heartbreaker pearlqueen crowned snowqueen floral porcelain rosequartz champagnegold butterflywings peacock opaldream unicorn blackpearl rubyheart sapphiretiara diamondqueen diamondplate damascus icecrystal lavarock lightning glitch dragon aurora pharaoh moltengold".split(" "));
// per-skin nudges on top of the family anchors: [dx, dy, widthScale]
const FACE_FIX = { rosequartz: {body: [-59, -15, 0.882], eyes: [3, -24, 0.98], mouth: [5, -48, 0.98], top: [-16, 13, 0.98], side: [-20, -5, 0.98]}, champagnegold: {body: [-64, -11, 0.9], eyes: [1, -21, 1.0], mouth: [3, -43, 1.0], top: [-19, 14, 1.0], side: [-19, -1, 1.0]}, butterflywings: {body: [-58, -11, 0.9], eyes: [7, -21, 1.0], mouth: [9, -43, 1.0], top: [-13, 14, 1.0], side: [-13, -1, 1.0]}, peacock: {body: [-55, -12, 0.9], eyes: [10, -22, 1.0], mouth: [12, -44, 1.0], top: [-10, 13, 1.0], side: [-10, -2, 1.0]}, opaldream: {body: [-52, -11, 0.9], eyes: [13, -21, 1.0], mouth: [15, -43, 1.0], top: [-7, 14, 1.0], side: [-7, -1, 1.0]}, unicorn: {body: [-55, -12, 0.9], eyes: [10, -22, 1.0], mouth: [12, -44, 1.0], top: [-10, 13, 1.0], side: [-10, -2, 1.0]}, blackpearl: {body: [-57, -11, 0.9], eyes: [8, -21, 1.0], mouth: [10, -43, 1.0], top: [-12, 14, 1.0], side: [-12, -1, 1.0]}, rubyheart: {body: [-52, -16, 0.846], eyes: [4, -22, 0.94], mouth: [6, -50, 0.94], top: [-15, 18, 0.94], side: [-25, -6, 0.94]}, sapphiretiara: {body: [-76, 15, 0.756], eyes: [-34, 15, 0.84], mouth: [-31, -21, 0.84], top: [-51, 65, 0.84], side: [-79, 26, 0.84]}, diamondqueen: {body: [-54, -16, 0.882], eyes: [8, -25, 0.98], mouth: [10, -49, 0.98], top: [-11, 12, 0.98], side: [-15, -6, 0.98]}, porcelain: { body: [-80, -10, 0.9], eyes: [-30, -20, 1], mouth: [-35, -42, 1], top: [-40, 15, 1], side: [-50, 0, 1] }, chromequeen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, hotpinkglam: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, purplediva: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, redracer: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, blueracer: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, goldglam: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, rosegoldglam: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, holoqueen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, leopard: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, zebra: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, carbonqueen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, usaglam: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, camoqueen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, mermaid: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, galaxyglam: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, heartbreaker: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, pearlqueen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, crowned: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, snowqueen: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, floral: { body: [-55, -10, 0.9], eyes: [10, -20, 1], mouth: [12, -42, 1], top: [-10, 15, 1], side: [-10, 0, 1] }, golden10: { eyes: [15, 38, 0.85], mouth: [15, 30, 0.9], side: [0, 25, 1], top: [10, 25, 0.95], body: [0, 10, 1] } };
function faceFor(skin) {
  const F = FACE_B_SKINS.has(skin) ? FACE_B : FACE_A, fx = FACE_FIX[skin];
  if (!fx) return F;
  const o = {};
  for (const k in F) { const d = fx[k] || [0, 0, 1]; o[k] = [F[k][0] + d[0], F[k][1] + d[1], Math.round(F[k][2] * d[2])]; }
  return o;
}
const LOOK_HEAD = 150, LOOK_FOOT = 100; // extra room above (hats) and below (aura glow)
const lookImgs = {};
for (const l of LOOKS) { const im = new Image(); im.src = l.img || "look-" + l.id + ".webp"; lookImgs[l.id] = im; }
// on the socket, lashes draw over a thick brow base so the skin's own brows are covered
const lashFit = new Image(); lashFit.src = "look-lashes-fit.webp";
const LSget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const ownedLooks = () => LSget("tenmm-looks-owned", []);
const equippedLooks = () => LSget("tenmm-looks", {});
var heroComp = { key: "", url: "" };
function lookKey() { const eq = equippedLooks(); return equippedSkin() + "|" + Object.keys(LOOK_SLOTS).map((s) => eq[s] || "").join(","); }
const FACEBOX = {"porcelain":[505,55,830,115,545,110,800,200,590,205,740,270],"chromequeen":[545,55,880,115,575,105,860,200,625,205,800,270],"hotpinkglam":[545,55,880,115,575,105,860,200,625,205,800,270],"purplediva":[545,55,880,115,575,105,860,200,625,205,800,270],"redracer":[545,55,880,115,575,105,860,200,625,205,800,270],"blueracer":[545,55,880,115,575,105,860,200,625,205,800,270],"goldglam":[545,55,880,115,575,105,860,200,625,205,800,270],"rosegoldglam":[545,55,880,115,575,105,860,200,625,205,800,270],"holoqueen":[545,55,880,115,575,105,860,200,625,205,800,270],"leopard":[545,55,880,115,575,105,860,200,625,205,800,270],"zebra":[545,55,880,115,575,105,860,200,625,205,800,270],"carbonqueen":[545,55,880,115,575,105,860,200,625,205,800,270],"usaglam":[545,55,880,115,575,105,860,200,625,205,800,270],"camoqueen":[545,55,880,115,575,105,860,200,625,205,800,270],"mermaid":[545,55,880,115,575,105,860,200,625,205,800,270],"galaxyglam":[545,55,880,115,575,105,860,200,625,205,800,270],"heartbreaker":[545,55,880,115,575,105,860,200,625,205,800,270],"pearlqueen":[545,55,880,115,575,105,860,200,625,205,800,270],"crowned":[545,55,880,115,575,105,860,200,625,205,800,270],"snowqueen":[545,55,880,115,575,105,860,200,625,205,800,270],"floral":[545,55,880,115,575,105,860,200,625,205,800,270],"chrome":[588,80,845,165,600,142,840,218,622,248,826,297],"golden10":[615,140,822,210,640,180,835,250,650,255,820,300],"rusty":[555,115,790,200,585,150,790,228,610,232,752,282],"black":[555,115,790,200,585,150,790,228,610,232,752,282],"candy":[555,115,790,200,585,150,790,228,610,232,752,282],"gold":[555,115,790,200,585,150,790,228,610,232,752,282],"neon":[555,115,790,200,585,150,790,228,610,232,752,282],"purple":[555,115,790,200,585,150,790,228,610,232,752,282],"champ":[555,115,790,200,585,150,790,228,610,232,752,282],"afterburner":[555,115,790,200,585,150,790,228,610,232,752,282],"diamond":[555,115,790,200,585,150,790,228,610,232,752,282],"santa":[555,115,790,200,585,150,790,228,610,232,752,282],"candycane":[555,115,790,200,585,150,790,228,610,232,752,282],"valentine":[555,115,790,200,585,150,790,228,610,232,752,282],"shamrock":[555,115,790,200,585,150,790,228,610,232,752,282],"easter":[555,115,790,200,585,150,790,228,610,232,752,282],"usa":[555,115,790,200,585,150,790,228,610,232,752,282],"pumpkin":[555,115,790,200,585,150,790,228,610,232,752,282],"turkey":[555,115,790,200,585,150,790,228,610,232,752,282],"pitcrew":[588,82,845,167,600,144,840,218,622,248,826,286],"firered":[588,75,845,160,600,137,840,204,622,234,826,272],"gunmetal":[588,75,845,160,600,137,840,204,622,234,826,272],"sunset":[588,75,845,160,600,137,840,204,622,234,826,272],"lime":[588,75,845,160,600,137,840,204,622,234,826,272],"teal":[588,75,845,160,600,137,840,204,622,234,826,272],"mint":[588,75,845,160,600,137,840,204,622,234,826,272],"copper":[588,75,845,160,600,137,840,204,622,234,826,272],"bronze":[588,75,845,160,600,137,840,204,622,234,826,272],"rosegold":[588,75,845,160,600,137,840,204,622,234,826,272],"emerald":[588,75,845,160,600,137,840,204,622,234,826,272],"midnight":[588,75,845,160,600,137,840,204,622,234,826,272],"pearl":[588,75,845,160,600,137,840,204,622,234,826,272],"lava":[588,75,845,160,600,137,840,204,622,234,826,272],"electric":[588,81,845,166,600,143,840,213,622,243,826,283],"pink":[588,76,845,161,600,138,840,206,622,236,826,275],"royal":[588,80,845,165,600,142,840,211,622,241,826,279],"camo":[588,90,845,175,600,152,840,217,622,249,826,286],"barnfind":[588,87,845,172,600,149,840,213,622,245,826,282],"checkered":[588,85,845,170,600,147,840,216,622,244,826,281],"oldglory":[588,76,845,161,600,138,840,208,622,238,826,277],"puertorico":[588,82,845,167,600,144,840,211,622,239,826,288],"blueline":[588,76,845,161,600,138,840,215,622,245,826,283],"carbon":[588,81,845,166,600,143,840,215,622,247,826,284],"trackday":[588,82,845,167,600,144,840,212,622,241,826,281],"goldrush":[588,85,845,170,600,147,840,214,622,246,826,284],"titanium":[588,80,845,165,600,142,840,208,622,238,826,276],"visor":[588,83,845,168,600,145,840,215,622,244,826,281],"menace":[588,93,845,178,600,155,840,218,622,252,826,278],"flames":[588,75,845,160,600,137,840,204,622,235,826,274],"frost":[588,85,845,170,600,147,840,212,622,243,826,280],"storm":[588,82,845,167,600,144,840,217,622,247,826,286],"haze":[588,85,845,170,600,147,840,212,622,240,826,277],"slime":[588,80,845,165,600,142,840,205,622,235,826,270],"biohazard":[588,91,845,176,600,153,840,217,622,249,826,285],"skull":[588,83,845,168,600,145,840,215,622,244,826,281],"galaxy":[588,83,845,168,600,145,840,212,622,242,826,280],"diamondplate":[584,80,841,165,596,142,836,218,618,248,822,297],"damascus":[588,83,845,168,600,145,840,221,622,251,826,300],"icecrystal":[595,86,852,171,607,148,847,224,629,254,833,303],"lavarock":[581,83,838,168,593,145,833,221,615,251,819,300],"lightning":[588,83,845,168,600,145,840,221,622,251,826,300],"glitch":[573,86,830,171,585,148,825,224,607,254,811,303],"dragon":[585,86,842,171,597,148,837,224,619,254,823,303],"aurora":[590,85,847,170,602,147,842,223,624,253,828,302],"pharaoh":[575,89,832,174,587,151,827,227,609,257,813,306],"moltengold":[585,89,842,174,597,151,837,227,619,257,823,306],"rosequartz":[542,53,870,112,571,102,850,195,620,200,792,264],"champagnegold":[536,54,871,114,566,104,851,199,616,204,791,269],"butterflywings":[542,54,877,114,572,104,857,199,622,204,797,269],"peacock":[545,53,880,113,575,103,860,198,625,203,800,268],"opaldream":[548,54,883,114,578,104,863,199,628,204,803,269],"unicorn":[545,53,880,113,575,103,860,198,625,203,800,268],"blackpearl":[543,54,878,114,573,104,858,199,623,204,798,269],"rubyheart":[549,58,864,115,578,105,846,195,625,199,789,260],"sapphiretiara":[528,105,810,156,554,147,793,227,596,231,743,286],"diamondqueen":[547,52,875,111,576,101,856,194,625,199,797,262]};
// eye and mouth looks fit boxes measured on each skin: B = brows, E = eyes, M = mouth (teeth)
const LOOK_FIT = { brows: ["B", 1.04, "c", 0, 1.12], lashes: ["B", 1.06, "c", 0.05, 1.12], glasses: ["B", 1.0, "t", -0.05], ninja: ["E", 1.32, "c", -0.25], welding: ["E", 1.5, "c", -0.35],
  lips: ["M", 1.15, "c", 0.05], grin: ["M", 1.12, "c", 0], mustache: ["M", 1.15, "b", 0.75], beard: ["M", 1.38, "t", -0.15] };
function fitLook(skin, id, iw, ih) {
  const fb = FACEBOX[skin], r = LOOK_FIT[id]; if (!fb || !r) return null;
  const o = { B: 0, E: 4, M: 8 }[r[0]], x0 = fb[o], y0 = fb[o + 1], x1 = fb[o + 2], y1 = fb[o + 3], bh = y1 - y0;
  const w = (x1 - x0) * r[1], h = r[4] ? bh * r[4] : (ih * w) / iw, cx = (x0 + x1) / 2;
  const top = r[2] === "c" ? (y0 + y1) / 2 + r[3] * bh - h / 2 : r[2] === "t" ? y0 + r[3] * bh : y0 + r[3] * bh - h;
  return [cx - w / 2, top, w, h];
}
function composeHero(done) {
  const key = lookKey(), eq = equippedLooks(), ids = Object.keys(LOOK_SLOTS).map((s) => eq[s]).filter((id) => id && lookImgs[id]);
  if (!ids.length) { heroComp = { key, url: "" }; return done && done(); }
  const base = new Image();
  // Start the base load before checking complete so uncached Redline outfits get a load listener.
  if (window.PressArt) base.src = skinFile(equippedSkin());
  const all = [base, ...ids.map((id) => (id === "lashes" ? lashFit : lookImgs[id]))];
  const go = () => {
    if (!all.every((im) => im.complete)) return;
    if (lookKey() !== key) return;
    const c = document.createElement("canvas"); c.width = 900; c.height = 430 + LOOK_HEAD + LOOK_FOOT;
    const x = c.getContext("2d");
    const F = faceFor(equippedSkin());
    const aura = LOOKS.find((l) => l.id === eq.aura), aim = aura && lookImgs[aura.id];
    if (aim && aim.naturalWidth) {
      // ring sits around the socket body, streaks trail off behind it
      const [cx, cy, bh] = F.body, ph = bh * aura.at[1], pw = (aim.naturalWidth * ph) / aim.naturalHeight;
      x.drawImage(aim, cx + ph / 2 - pw, cy + LOOK_HEAD - ph / 2, pw, ph);
    }
    if (base.naturalWidth) x.drawImage(base, 0, LOOK_HEAD, 900, 430);
    for (const id of ids) {
      if (id === eq.aura) continue;
      const L = LOOKS.find((l) => l.id === id), im = id === "lashes" && lashFit.naturalWidth ? lashFit : lookImgs[id];
      if (!L || !im.naturalWidth) continue;
      const fit = fitLook(equippedSkin(), id, im.naturalWidth, im.naturalHeight);
      if (fit) { x.drawImage(im, fit[0], fit[1] + LOOK_HEAD, fit[2], fit[3]); continue; }
      const [an, ws, dy, mode] = L.at, [ax, ay, aw] = F[an];
      const pw = aw * ws, ph = (im.naturalHeight * pw) / im.naturalWidth, cy = ay + dy * aw + LOOK_HEAD;
      x.drawImage(im, ax - pw / 2, mode === "c" ? cy - ph / 2 : mode === "b" ? cy - ph : cy, pw, ph);
    }
    try { heroComp = { key, url: c.toDataURL("image/png") }; } catch (e) { heroComp = { key, url: "" }; }
    done && done();
  };
  for (const im of all) if (!im.complete) im.addEventListener("load", go, { once: true }), im.addEventListener("error", go, { once: true });
  if (!window.PressArt) base.src = skinFile(equippedSkin());
  go();
}
function skinArt() { return skinSrc(); }
function skinSrc() {
  if (typeof heroComp !== "undefined" && heroComp && heroComp.url && heroComp.key === lookKey()) return heroComp.url;
  return skinFile(equippedSkin());
}
function applySkin() {
  composeHero(() => {
    if (heroSprites && heroSprites.socket) heroSprites.socket.src = skinSrc();
    if (state === "shop" || state === "menu") setArt("hero");
  });
  if (heroSprites && heroSprites.socket) heroSprites.socket.src = skinSrc();
}
var shopTab = "shop";
// active power-up timers: icon with a ring that drains, plus seconds left
const powMax = {};
let powHudKey = "";
function powHud() {
  const el = document.getElementById("powHud");
  if (!el) return;
  const fx = window.FX && FX.timers ? FX.timers() : {};
  const list = [["shield", shield], ["boost", boost], ["slow", slow], ["magnet", coinMagnet], ["oil", fx.oil || 0], ["rocket", fx.rocket || 0]];
  let html = "", key = "";
  for (const [k, v] of list) {
    if (!(v > 0)) { powMax[k] = 0; continue; }
    if (!powMax[k] || v > powMax[k]) powMax[k] = v;
    const f = Math.max(0, Math.min(1, v / powMax[k])), s = Math.ceil(v / 60), pct = Math.round(f * 100);
    key += k + s + "|" + Math.round(pct / 4) + ",";
    html += '<span class="pw' + (s <= 2 ? " low" : "") + '" style="--p:' + pct + '%"><img src="power-' + k + '.webp" alt=""><b>' + s + "</b></span>";
  }
  if (key !== powHudKey) { powHudKey = key; el.innerHTML = html; }
}
function showShop(tab) {
  shopTab = tab === "garage" ? "garage" : "shop";
  state = "shop";
  $("overlay").classList.remove("hidden");
  $("opts").classList.remove("on");
  $("levels").classList.remove("on");
  setArt("hero");
  $("eyebrow").textContent = shopTab === "garage" ? "MY GARAGE" : "SOCKET SHOP";
  $("message").textContent = shopTab === "garage" ? "YOUR STUFF" : "PICK YOUR 10MM";
  $("details").textContent =
    "You have " +
    totalCoins +
    " coins. Grab coins in every level to unlock new finishes.";
  $("menuExtra").style.display = "none";
  $("menuSettings").style.display = "none";
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("go").textContent = "BACK";
  $("go").onclick = showMenu;
  renderShop();
  $("shop").classList.add("on");
}
// shop rarity: sets the display-case color (Midnight Garage theme)
function rarityOf(it) {
  if (!it) return ["common", "COMMON"];
  if (it.holiday) return ["limited", "LIMITED"];
  if (it.lock || it.bonus || it.price >= 800) return ["legend", "LEGENDARY"];
  if (it.price > 450) return ["epic", "EPIC"];
  if (it.price > 200) return ["rare", "RARE"];
  return ["common", "COMMON"];
}
function tagRarity(card, it) {
  // everything in the shop can simply be bought, so COMMON/RARE/EPIC labels meant nothing.
  // Only seasonal finishes get a tag, because those really are limited-time.
  const [c, t] = rarityOf(it);
  if(window.PressArt) card.classList.add("r-"+c);
  if (c !== "limited") return;
  card.classList.add("r-" + c);
  const r = document.createElement("i"); r.className = "rar"; r.textContent = t;
  card.prepend(r);
}
function renderLooks(box) {
  const own = ownedLooks(), eq = equippedLooks();
  const hd = document.createElement("div");
  hd.className = "lvhead";
  hd.textContent = "NEW! FACE LOOKS & DISGUISES";
  box.append(hd);
  const save = () => { localStorage.setItem("tenmm-looks", JSON.stringify(eq)); applySkin(); buzz("light"); renderShop(); };
  for (const L of LOOKS) {
    const card = document.createElement("div"), on = eq[L.slot] === L.id;
    card.className = "skin look" + (on ? " eq" : "");
    if (L.slot === "aura" && !box.querySelector(".aurahead")) { const ah = document.createElement("div"); ah.className = "lvhead aurahead"; ah.textContent = "AURAS: MIX WITH ANY FINISH"; box.append(ah); }
    const im = document.createElement("img"); im.src = L.img || "look-" + L.id + ".webp"; im.alt = L.name;
    const nm = document.createElement("div"); nm.textContent = L.name;
    const sl = document.createElement("div"); sl.className = "lslot"; sl.textContent = LOOK_SLOTS[L.slot];
    const b = document.createElement("button");
    if (on) { b.textContent = "TAKE OFF"; b.className = "own"; b.onclick = () => { delete eq[L.slot]; save(); }; }
    else if (own.includes(L.id) || localStorage.getItem("tenmm-tester")==="1") { b.textContent = "WEAR"; b.className = "own"; b.onclick = () => { eq[L.slot] = L.id; save(); }; }
    else if (totalCoins >= L.price) {
      b.textContent = "BUY • " + L.price; b.className = "buy";
      b.onclick = () => {
        totalCoins -= L.price; localStorage.setItem("tenmm-coins", totalCoins);
        own.push(L.id); localStorage.setItem("tenmm-looks-owned", JSON.stringify(own));
        eq[L.slot] = L.id; $("coinsCount").textContent = totalCoins;
        $("details").textContent = "Unlocked " + L.name + "! You have " + totalCoins + " coins left.";
        sfx("win"); buzz("success"); save();
      };
    } else { b.textContent = L.price + " COINS"; b.className = "no"; b.disabled = true; }
    card.append(im, nm, sl, b);
    tagRarity(card, L);
    box.append(card);
  }
}
function shopTabs(box) {
  const bar = document.createElement("div");
  bar.className = "shoptabs";
  const n = ownedSkins().length + ownedLooks().length;
  for (const [t, label] of [["shop", "SHOP"], ["garage", "MY GARAGE (" + n + ")"]]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = shopTab === t ? "on" : "";
    b.onclick = () => { if (shopTab !== t) { buzz("light"); showShop(t); box.scrollTop = 0; } };
    bar.append(b);
  }
  box.append(bar);
}
function renderGarage(box) {
  const own = ownedSkins(), eqS = equippedSkin(), ownL = ownedLooks(), eq = equippedLooks();
  $("details").textContent = "Everything you own. Tap to equip. Looks and auras fit every finish.";
  const head = (t) => { const h = document.createElement("div"); h.className = "lvhead"; h.textContent = t; box.append(h); };
  const card = (src, name, sub, on, btn, cls, it) => {
    const c = document.createElement("div"); c.className = "skin" + (cls || "") + (on ? " eq" : "");
    const im = document.createElement("img"); im.src = src; im.alt = name;
    const nm = document.createElement("div"); nm.textContent = name;
    c.append(im, nm);
    if (sub) { const s = document.createElement("div"); s.className = "lslot"; s.textContent = sub; c.append(s); }
    c.append(btn); tagRarity(c, it); box.append(c);
  };
  const mk = (t, cls, fn) => { const b = document.createElement("button"); b.textContent = t; b.className = cls; if (fn) b.onclick = fn; else b.disabled = true; return b; };
  head("SOCKET FINISHES (" + own.length + ")");
  for (const sk of SKINS.filter((k) => own.includes(k.id))) {
    const on = sk.id === eqS;
    card(skinFile(sk.id), sk.name, "", on, on ? mk("EQUIPPED", "own") : mk("EQUIP", "own", () => {
      localStorage.setItem("tenmm-skin", sk.id); applySkin(); setArt("hero"); buzz("light"); renderShop();
    }), "", sk);
  }
  const save = () => { localStorage.setItem("tenmm-looks", JSON.stringify(eq)); applySkin(); buzz("light"); renderShop(); };
  let any = false;
  for (const slot of ["aura", ...Object.keys(LOOK_SLOTS).filter((s) => s !== "aura")]) {
    const mine = LOOKS.filter((L) => L.slot === slot && ownL.includes(L.id));
    if (!mine.length) continue;
    any = true;
    head((slot === "aura" ? "AURAS" : LOOK_SLOTS[slot]) + " (" + mine.length + ")");
    for (const L of mine) {
      const on = eq[slot] === L.id;
      card(L.img || "look-" + L.id + ".webp", L.name, LOOK_SLOTS[slot], on,
        on ? mk("TAKE OFF", "own", () => { delete eq[slot]; save(); }) : mk("WEAR", "own", () => { eq[slot] = L.id; save(); }), " look", L);
    }
  }
  if (!any) {
    head("FACE LOOKS & AURAS");
    const p = document.createElement("div"); p.className = "gempty";
    p.textContent = "No looks yet. Pick some up in the SHOP tab.";
    box.append(p);
  } else if (Object.keys(eq).length) {
    const b = mk("TAKE OFF ALL LOOKS", "gclear", () => { for (const k in eq) delete eq[k]; save(); });
    box.append(b);
  }
}
// iPhone (WebKit) laid the shop's cards out as if they had no height, so they piled on top of each
// other. Once they're built, measure each card and pin its height so the rows can't collapse.
function pinCards(box) {
  const pin = () => {
    for (const c of box.querySelectorAll(".skin")) {
      c.style.height = "";
      const h = Math.max(c.offsetHeight, c.scrollHeight);
      if (h > 60) c.style.height = h + "px";
    }
  };
  requestAnimationFrame(() => {
    pin();
    for (const im of box.querySelectorAll(".skin img")) if (!im.complete) im.addEventListener("load", () => requestAnimationFrame(pin), { once: true });
  });
}
function renderShop() {
  const box = $("shop"),
    own = ownedSkins(),
    eq = equippedSkin();
  box.innerHTML = "";
  shopTabs(box);
  pinCards(box);
  const starterHead = document.createElement("div"); starterHead.className="lvhead"; starterHead.textContent="CHOOSE YOUR STARTER CHARACTER"; box.append(starterHead);
  for (const [id,name] of [["chrome","Male Chrome"],["chromequeen","Female Chrome"]]) {
    const c=document.createElement("div"); c.className="skin"+(eq===id?" eq":"");
    const im=document.createElement("img"); ngImageFallback(im,id); im.src=ngPortrait(id); im.alt=name; im.style.height="145px"; im.style.objectFit="contain";
    im.addEventListener("load",()=>{if(im.dataset.normalized==="1")return;try{const w=im.naturalWidth,h=im.naturalHeight,src=document.createElement("canvas");src.width=w;src.height=h;const g=src.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0);const d=g.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(d[(y*w+x)*4+3]<100)continue;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}if(x1<x0||y1<y0)return;const out=document.createElement("canvas");out.width=out.height=384;const bw=x1-x0+1,bh=y1-y0+1,k=Math.min(350/bh,360/bw);out.getContext("2d").drawImage(src,x0,y0,bw,bh,(384-bw*k)/2,368-bh*k,bw*k,bh*k);im.dataset.normalized="1";im.src=out.toDataURL("image/png");}catch(e){} });
    const title=document.createElement("div"); title.textContent=name+" • FREE";
    const b=document.createElement("button"); b.className="own"; b.textContent=eq===id?"EQUIPPED":"EQUIP"; b.disabled=eq===id;
    b.onclick=()=>{localStorage.setItem("tenmm-skin",id); ngMotion=""; ngWasAir=false; applySkin(); setArt("hero"); renderShop();};
    c.append(im,title,b); box.append(c);
  }
  if (shopTab === "garage") return renderGarage(box);
  if (window.Runner) Runner.shopRow(box);
  renderLooks(box);
  const sh = document.createElement("div");
  sh.className = "lvhead";
  sh.textContent = "SOCKET FINISHES";
  box.append(sh);
  const list = [
    ...SKINS.filter((k) => !k.holiday && !k.glam),
    ...SKINS.filter((k) => k.glam),
    ...SKINS.filter((k) => k.holiday && inSeason(k)),
    ...SKINS.filter((k) => k.holiday && !inSeason(k)),
  ];
  let headed = false, glamHead = false, legendHead = false, queenHead = false;
  for (const sk of list) {
    if (sk.legend && sk.glam && !queenHead) {
      queenHead = true;
      const hd = document.createElement("div");
      hd.className = "lvhead legendhead";
      hd.textContent = "NEW! LEGENDARY QUEENS";
      box.append(hd);
    }
    if (sk.legend && !sk.glam && !legendHead) {
      legendHead = true;
      const hd = document.createElement("div");
      hd.className = "lvhead legendhead";
      hd.textContent = "NEW! LEGENDARY COLLECTION";
      box.append(hd);
    }
    if (sk.glam && !glamHead) {
      glamHead = true;
      const hd = document.createElement("div");
      hd.className = "lvhead";
      hd.textContent = "NEW! FEMALE SOCKETS";
      box.append(hd);
    }
    if (sk.holiday && !headed) {
      headed = true;
      const hd = document.createElement("div");
      hd.className = "lvhead";
      hd.textContent = "HOLIDAY FINISHES";
      box.append(hd);
    }
    const price = skinPrice(sk);
    const card = document.createElement("div");
    card.className = "skin" + (sk.id === eq ? " eq" : "");
    const im = document.createElement("img");
    im.src = skinFile(sk.id);
    im.alt = sk.name;
    const nm = document.createElement("div");
    nm.textContent = sk.name;
    const b = document.createElement("button");
    if (sk.id === eq) {
      b.textContent = "EQUIPPED";
      b.className = "own";
      b.disabled = true;
    } else if (own.includes(sk.id)) {
      b.textContent = "EQUIP";
      b.className = "own";
      b.onclick = () => {
        localStorage.setItem("tenmm-skin", sk.id);
        applySkin();
        setArt("hero");
        buzz("light");
        renderShop();
      };
    } else if (sk.bonus || sk.lock) {
      b.textContent = sk.lock || "WIN " + sk.bonus + " BONUS ROUNDS";
      b.className = "no";
      b.disabled = true;
    } else if (totalCoins >= price) {
      b.textContent = "BUY • " + price;
      b.className = "buy";
      b.onclick = () => {
        totalCoins -= price;
        localStorage.setItem("tenmm-coins", totalCoins);
        own.push(sk.id);
        localStorage.setItem("tenmm-skins", JSON.stringify(own));
        localStorage.setItem("tenmm-skin", sk.id);
        applySkin();
        setArt("hero");
        $("coinsCount").textContent = totalCoins;
        $("details").textContent =
          "Unlocked " + sk.name + "! You have " + totalCoins + " coins left.";
        sfx("win");
        buzz("success");
        renderShop();
      };
    } else {
      b.textContent = price + " COINS";
      b.className = "no";
      b.disabled = true;
    }
    card.append(im, nm);
    if (inSeason(sk)) {
      const tg = document.createElement("div");
      tg.className = "tag";
      tg.textContent = "IN SEASON -50%";
      card.append(tg);
    }
    card.append(b);
    tagRarity(card, sk);
    box.append(card);
  }
}
function showLevels() {
  state = "levels";

  $("overlay").classList.remove("hidden");
  $("opts").classList.remove("on");
  setArt("map");
  $("eyebrow").textContent = "LEVEL SELECT";
  $("message").textContent = "PICK A GARAGE";
  const tester = localStorage.getItem("tenmm-tester") === "1";
  $("details").textContent = tester
    ? "TESTER MODE: every level is open. Enter the tester code again in Settings > Gift code to turn it off."
    : "Replay any level you have unlocked (" + best + " of " + MAX_LEVEL + ").";
  $("message").onclick = null;
  $("menuExtra").style.display = "none";
  $("menuSettings").style.display = "none";
  $("menuLevels").style.display = "none";
  $("menuShop").style.display = "none";
  $("go").textContent = "BACK";
  $("go").onclick = showMenu;
  const box = $("levels");
  box.innerHTML = "";
  const frag = document.createDocumentFragment();
  for (let n = 1; n <= MAX_LEVEL; n++) {
    if ((n - 1) % 25 === 0) {
      const hd = document.createElement("div");
      hd.className = "lvhead";
      hd.textContent = themeOf(n).name;
      frag.append(hd);
    }
    const b = document.createElement("button");
    b.textContent = n;
    if (window.FX) FX.decorateLevelButton(b, n);
    const tester = localStorage.getItem("tenmm-tester") === "1";
    b.disabled = n > best && !tester;
    if (n === level) b.className = "cur";
    b.onclick = () => {
      level = n;
      try {
        localStorage.setItem("tenmm-escape-current", n);
      } catch (e) {}
      storySeen = true;
      tutorialSeen = true;
      start();
    };
    frag.append(b);
  }
  box.append(frag);
  box.classList.add("on");
  const cur =
    box.querySelectorAll("button")[Math.max(0, Math.min(best, level) - 1)];
  if (cur) cur.scrollIntoView({ block: "center" });
}

function fitCanvas() {
  const stage = document.querySelector(".stage"),
    bt = document.querySelector(".buttons");
  if (!stage || !bt) return;
  const w = canvas.clientWidth || stage.clientWidth - 8;
  const top = canvas.getBoundingClientRect().top,
    bottom = bt.getBoundingClientRect().top;
  const avail = bottom - top - 50;
  if (!w || avail < 120) return;
  let h = Math.max(300, Math.min(980, Math.floor((600 * avail) / w)));
  if (h !== CH) {
    CH = h;
    OFF = CH - 460;
    canvas.height = CH;
  }
  canvas.style.height = Math.floor((w * CH) / 600) + "px";
  render();
}
window.addEventListener("resize", fitCanvas);
if (window.ResizeObserver)
  new ResizeObserver(() => requestAnimationFrame(fitCanvas)).observe(
    document.querySelector("main"),
  );
window.addEventListener("orientationchange", () => setTimeout(fitCanvas, 250));
ngBootReady=true;
applyLayout();
createLevel();
showMenu.intro = false;
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", () => showMenu());
else showMenu();
fitCanvas();
requestAnimationFrame(fitCanvas);
try { applySkin(); } catch (e) {}
function redJob(board,n,status){
 board.classList.add("jobBoard");
 board.querySelector('svg')?.remove();
 const banner=document.createElement("div");banner.className="serviceStrip";
 banner.style.backgroundPosition=(n%2)*100+"% "+Math.floor(n/2)*50+"%";
 const label=document.createElement("b");label.textContent=status;banner.append(label);board.prepend(banner);
}
