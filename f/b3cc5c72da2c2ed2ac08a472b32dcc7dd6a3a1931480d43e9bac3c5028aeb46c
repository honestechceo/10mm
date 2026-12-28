// Where's My 10MM?! — Service Bay jobs.
// Grab tools and parts in regular levels: tools go in the tool bag (kept for good),
// parts go on the tool cart (used up by each job). A full kit unlocks a timed job:
// an oil change or a front brake job.
"use strict";
(() => {
  const ITEMS = {
    airFilter: { name: "Engine air filter", img: "svc-airfilter.webp", kind: "part" },
    cabinFilter: { name: "Cabin air filter", img: "svc-cabinfilter.webp", kind: "part" },
    wiperBlades: { name: "Wiper blade set", img: "svc-wipers.webp", kind: "part" },
    gloves: { name: "Mechanic gloves", img: "svc-gloves.webp", kind: "tool" },
    pan: { name: "Drain pan", img: "svc-pan.webp", kind: "tool" },
    wrenches: { name: "Wrenches", img: "svc-wrenches.webp", kind: "tool" },
    ratchet: { name: "Flex ratchet", img: "svc-ratchet.webp", kind: "tool" },
    funnel: { name: "Funnel", img: "svc-funnel.webp", kind: "tool" },
    ragblue: { name: "Blue rag: dipstick", img: "svc-rag-blue.webp", kind: "tool" },
    ragred: { name: "Red rag: spills", img: "svc-rag-red.webp", kind: "tool" },
    jack: { name: "Floor jack", img: "svc-jack2.webp", kind: "tool" },
    chock: { name: "Wheel chock", img: "svc-chock.webp", kind: "tool" },
    impact: { name: "Impact gun", img: "svc-impact.webp", kind: "tool" },
    prybar: { name: "Pry bar", img: "svc-prybar.webp", kind: "tool" },
    compressor: { name: "Piston compressor", img: "svc-compressor.webp", kind: "tool" },
    mallet: { name: "Rubber mallet", img: "svc-mallet.webp", kind: "tool" },
    cleaner: { name: "Brake cleaner", img: "svc-cleaner.webp", kind: "tool" },
    grease: { name: "Caliper grease", img: "svc-grease.webp", kind: "tool" },
    padlube: { name: "Pad lubricant", img: "svc-padlube.webp", kind: "tool" },
    torque: { name: "Torque wrench", img: "svc-torque.webp", kind: "tool" },
    rotor: { name: "New rotor", img: "svc-rotor.webp", kind: "part" },
    pads: { name: "Brake pads", img: "svc-pads.webp", kind: "part" },
    clips: { name: "Pad clips", img: "svc-clips.webp", kind: "part" },
    lugwrench: { name: "Lug wrench", img: "svc-lugwrench.webp", kind: "tool" },
    piston: { name: "Caliper piston tool", img: "svc-piston.webp", kind: "tool" },
    filter: { name: "Oil filter", img: "svc-filter.webp", kind: "part" },
    oil: { name: "Jug of motor oil", img: "svc-oil-full.webp", kind: "part" },
    brakes: { name: "Rotor & brake pads", img: "svc-brakes-new.webp", kind: "part" },
    valvetool: { name: "Valve core tool", img: "svc-valvetool.webp", kind: "tool" },
    beadbreaker: { name: "Bead breaker", img: "svc-beadbreaker.webp", kind: "tool" },
    tirebar: { name: "Tire bar", img: "svc-tirebar.webp", kind: "tool" },
    wirebrush: { name: "Wire brush", img: "svc-wirebrush.webp", kind: "tool" },
    lube: { name: "Tire lube", img: "svc-lube.webp", kind: "tool" },
    airhose: { name: "Air hose & gauge", img: "svc-airhose.webp", kind: "tool" },
    weighthammer: { name: "Weight hammer", img: "svc-weighthammer.webp", kind: "tool" },
    newtire: { name: "New tire", img: "svc-newtire.webp", kind: "part" },
    weights: { name: "Wheel weights", img: "svc-weights.webp", kind: "part" },
  };
  const JOBS = {
    air: {name:"ENGINE AIR FILTER",short:"Air filter",needs:["airFilter"],secs:20,base:40,level:1},
    cabin: {name:"CABIN AIR FILTER",short:"Cabin filter",needs:["cabinFilter"],secs:25,base:50,level:5},
    wipers: {name:"WIPER REPLACEMENT",short:"Wiper blades",needs:["wiperBlades"],secs:20,base:40,level:5},
    oil: { name: "OIL CHANGE", short: "Oil change", needs: ["gloves", "pan", "wrenches", "filter", "ratchet", "funnel", "oil", "ragblue", "ragred"], secs: 60 },
    brake: { name: "FRONT BRAKE JOB", short: "Brake job", needs: ["chock", "impact", "jack", "ratchet", "prybar", "compressor", "mallet", "wirebrush", "cleaner", "grease", "padlube", "torque", "rotor", "pads", "clips"], secs: 95 },
    tire: { name: "TIRE REPLACEMENT", short: "Tire job", needs: ["valvetool", "beadbreaker", "tirebar", "wirebrush", "lube", "airhose", "weighthammer", "newtire", "weights"], secs: 85 },
  };
  const tester = () => localStorage.getItem("tenmm-tester") === "1";
  const JOB_IDS = () => ["air","cabin","wipers","oil","brake","tire"].filter(j=>tester()||!JOBS[j].level||ngCatalogLevel(ngInventory())>=JOBS[j].level);

  const load = () => { try { return JSON.parse(localStorage.getItem("tenmm-garage")) || {}; } catch (e) { return {}; } };
  const G = Object.assign({ bag: [], cart: {}, done: {} }, load());
  const save = () => { try { localStorage.setItem("tenmm-garage", JSON.stringify(G)); } catch (e) {} };
  const shopTools={ratchet:"ratchet",jack:"floorJack",impact:"impact",torque:"torqueWrench"};
  const shopParts={filter:"oilFilter",oil:"oil",pads:"brakePads",airFilter:"airFilter",cabinFilter:"cabinFilter",wiperBlades:"wiperBlades"};
  const shopQty=(id)=>{try{const v=ngInventory();return Number(v.tools[shopTools[id]]||v.parts[shopParts[id]]||0)}catch(e){return 0}};
  const has = (id) => (ITEMS[id].kind === "tool" ? G.bag.includes(id)||shopQty(id)>0 : (G.cart[id] || 0)+shopQty(id)>0);
  function consumePart(id){
    if((G.cart[id]||0)>0){G.cart[id]--;save();return "legacy";}
    const v=ngInventory(),key=shopParts[id];
    if(!key||!(v.parts[key]>0))throw Error("Part unavailable");
    v.parts[key]--;localStorage.setItem("tenmm-nextgen-inventory",JSON.stringify(v));return "shop";
  }
  function refundPart(id,source){
    if(source==="shop"){const v=ngInventory(),key=shopParts[id];v.parts[key]=(v.parts[key]||0)+1;localStorage.setItem("tenmm-nextgen-inventory",JSON.stringify(v));}
    else {G.cart[id]=(G.cart[id]||0)+1;save();}
  }
  const missing = (job) => JOBS[job].needs.filter((id) => !has(id));
  const ready = (job) => missing(job).length === 0;
  function nextNeeded() {
    for (const j of JOB_IDS()) { const m = missing(j); if (m.length) return m[0]; }
    // both kits full: keep a spare of each part coming now and then
    return null;
  }
  function addItem(id) {
    const it = ITEMS[id];
    if (it.kind === "tool") { if (!G.bag.includes(id)) G.bag.push(id); }
    else G.cart[id] = Math.min(3, (G.cart[id] || 0) + 1);
    save();
  }

  // sprites for the pickups in levels
  const sprites = {};
  for (const id in ITEMS) { const im = new Image(); im.src = ITEMS[id].img; sprites[id] = im; }
  const svcId = (t) => (typeof t === "string" && t.startsWith("svc:") ? t.slice(4) : null);

  // ---------- hook into levels ----------
  const base = { levelBuilt: FX.levelBuilt, isNewPower: FX.isNewPower, powerSprite: FX.powerSprite, pickup: FX.pickup, pickupText: FX.pickupText };
  FX.levelBuilt = function () {
    base.levelBuilt.apply(this, arguments);
    const mode = window.Feature ? Feature.mode() : "adventure";
    if (mode !== "adventure" || level < 3) return;
    const id = nextNeeded();
    if (!id) return;
    // one service item per level, about halfway in, at power-up height
    powerups.push({ x: Math.floor(world * (0.42 + ((level * 37) % 20) / 100)), y: ground - 108, type: "svc:" + id, taken: false });
  };
  FX.isNewPower = (t) => !!svcId(t) || base.isNewPower(t);
  FX.powerSprite = (t) => { const id = svcId(t); if (!id) return base.powerSprite(t); const im = sprites[id]; return im.complete && im.naturalWidth ? im : null; };
  let lastText = "";
  FX.pickup = function (t, pm) {
    const id = svcId(t);
    if (!id) return base.pickup(t, pm);
    addItem(id);
    sfx("power"); buzz("success");
    const it = ITEMS[id], where = it.kind === "tool" ? "tool bag" : "tool cart";
    const ids = JOB_IDS(), job = ids.find((k) => JOBS[k].needs.includes(id) && !ready(k)) || ids.find((k) => JOBS[k].needs.includes(id)) || "oil";
    const n = JOBS[job].needs.length, got = n - missing(job).length;
    lastText = it.name.toUpperCase() + "! Into the " + where + ". " + JOBS[job].short + " kit " + got + "/" + n + ".";
    if (ready(job)) { lastText = JOBS[job].short.toUpperCase() + " KIT COMPLETE! Open the Service Bay on the home screen."; toast(JOBS[job].short + " kit complete! Service Bay is ready.", true); }
    return true;
  };
  FX.pickupText = (t) => (svcId(t) ? lastText : base.pickupText(t));

  // ---------- home screen button ----------
  function svcSummary() {
    const r = JOB_IDS().filter(ready);
    if (r.length) return "READY: " + r.map((j) => JOBS[j].short).join(" & ");
    const j = JOB_IDS().find((k) => missing(k).length) || "oil", n = JOBS[j].needs.length;
    return JOBS[j].short + " kit " + (n - missing(j).length) + "/" + n + " • find parts in levels";
  }
  const baseShowHome = showHome;
  showHome = function (intro) {
    baseShowHome(intro);
    const b = $("hService");
    if (!b) return;
    $("hServiceSub").textContent = svcSummary();
    b.classList.toggle("ready", JOB_IDS().some(ready));
    b.onclick = () => { audioReady(); stopMusic(); hideHome(); showGarage(); };
  };

  // ---------- Service Bay screen ----------
  function showGarage() {
    state = "shop";
    hidePanels();
    $("overlay").classList.remove("hidden");
    setArt("toolbox");
    $("eyebrow").textContent = "SERVICE BAY";
    $("message").textContent = "PICK A JOB";
    $("details").textContent = "Grab tools and parts in the levels. Tools stay in your tool bag. Parts on the tool cart get used up by each job.";
    ["menuExtra", "menuSettings", "menuLevels", "menuShop"].forEach((id) => ($(id).style.display = "none"));
    $("go").textContent = "BACK";
    $("go").onclick = showMenu;
    const box = $("shop");
    box.innerHTML = "";
    const stores = document.createElement("div");
    stores.className = "gstores";
    stores.innerHTML = '<div><img src="svc-bag.webp" alt=""><b>TOOL BAG</b><small>' + G.bag.length + " tools</small></div>" +
      '<div><img src="svc-cart.webp" alt=""><b>TOOL CART</b><small>' + Object.values(G.cart).reduce((a, b) => a + b, 0) + " parts</small></div>";
    box.append(stores);
    if (tester()) { for (const j of JOB_IDS()) for (const id of JOBS[j].needs) if (!has(id)) addItem(id); }
    for (const j of JOB_IDS()) {
      const job = JOBS[j], card = document.createElement("div");
      card.className = "gjob";card.dataset.job=j;
      card.innerHTML = "<b>" + job.name + "</b><span>" + (G.done[j] ? "Done " + G.done[j] + "× • " : "") + job.secs + " seconds on the clock</span><div class='gitems'>" +
        job.needs.map((id) => '<i class="' + (has(id) ? "got" : "") + '"><img src="' + ITEMS[id].img + '" alt=""><em>' + ITEMS[id].name + "</em></i>").join("") + "</div>";
      const b = document.createElement("button");
      if (ready(j)) { b.textContent = "START " + job.short.toUpperCase(); b.className = "buy"; b.onclick = () => runJob(j); }
      else { b.textContent = "NEED " + missing(j).length + " MORE"; b.className = "no"; b.disabled = true; }
      card.append(b);
      box.append(card);
    }
    box.classList.add("on");
  }

  // ---------- the jobs ----------
  const OIL_STEPS = [
    { say: "Put on your gloves", use: "gloves", scene: "scene-plug.webp" },
    { say: "Slide the drain pan under the engine", use: "pan", scene: "scene-plug.webp", after: (s) => s.showPan(true) },
    { say: "Loosen the drain plug", use: "wrenches", scene: "scene-plug.webp", next: "scene-draining.webp", after: (s) => s.wait("Draining the old oil…", 1800) },
    { say: "Swap in the new oil filter", use: "filter", consume: "filter", scene: "scene-draining.webp", after: (s) => s.flash("svc-filter.webp") },
    { say: "Put the drain plug back in", use: "ratchet", scene: "scene-draining.webp", next: "scene-plug.webp", after: (s) => s.showPan(false) },
    { say: "Tap the oil cap to open it", tap: [0.6, 0.41, 0.18, 0.22], scene: "scene-engine-closed.webp", next: "scene-engine-open.webp" },
    { say: "Set the funnel in the fill hole", use: "funnel", scene: "scene-engine-open.webp", after: (s) => s.showFunnel(true) },
    { say: "HOLD the oil jug to pour", pour: true, use: "oil", consume: "oil", scene: "scene-engine-open.webp" },
    { say: "Wipe the dipstick with the BLUE rag", use: "ragblue", scene: "scene-engine-open.webp", after: (s) => s.dip("dip-clean.webp") },
    { say: "Tap CHECK DIPSTICK", check: true, scene: "scene-engine-open.webp" },
    { say: "Tap the oil cap to close it", tap: [0.6, 0.41, 0.18, 0.22], scene: "scene-engine-open.webp", next: "scene-engine-closed.webp", before: (s) => s.showFunnel(false) },
    { say: "Wipe up the spills with the RED rag", use: "ragred", scene: "scene-engine-closed.webp" },
  ];
  // brake view: layered wheel / caliper / pads / bracket / rotor, toggled with classes on #sBrk
  const BK = (s, add, rem) => { const b = document.getElementById("sBrk"); (add || "").split(" ").filter(Boolean).forEach((c) => b.classList.add(c)); (rem || "").split(" ").filter(Boolean).forEach((c) => b.classList.remove(c)); };
  const BP = (n) => "brkp-" + n + ".webp"; // storyboard panels 1-11
  const BRAKE_STEPS = [
    { say: "Chock the rear wheels", use: "chock", scene: "car", after: (s) => s.label("Chocked. It won't roll.") },
    { say: "Raise the car with the floor jack", use: "jack", scene: "car", after: (s) => s.lift(true) },
    { say: "Remove the lug nuts with the impact gun", use: "impact", scene: BP(1), after: (s) => s.wait("BRRRAP! Zip, zip, zip…", 1000) },
    { say: "Pull the wheel off", act: "PULL THE WHEEL OFF", scene: BP(1), next: BP(2), after: (s) => s.label("Worn out! Rusty rotor and hub.") },
    { say: "Remove the caliper bolts", use: "ratchet", scene: BP(2) },
    { say: "Pry the caliper off", use: "prybar", scene: BP(2) },
    { say: "Unbolt the caliper bracket", use: "ratchet", scene: BP(2), next: BP(3), after: (s) => s.label("Caliper and bracket off. Rotor exposed.") },
    { say: "HOLD the piston compressor to push the piston back", use: "compressor", hold: 1400, scene: BP(3), holdText: "Squeezing… keep holding" },
    { say: "Pull out the old pads", act: "PULL OLD PADS", scene: BP(3), next: BP(4), after: (s) => s.label("Pads worn down to the metal!") },
    { say: "Knock the old rotor off with the mallet", use: "mallet", scene: BP(4), next: BP(5) },
    { say: "Spray the caliper and bracket with brake cleaner", use: "cleaner", scene: BP(5), next: BP(6), after: (s) => s.wait("Pssssht! Cleaning off the brake dust…", 1000) },
    { say: "Grease the caliper slide pins", use: "grease", scene: BP(6), after: (s) => s.label("Pins slide nice and smooth.") },
    { say: "HOLD the wire brush to clean the rust off the hub", use: "wirebrush", hold: 1400, scene: BP(7), holdText: "Scrubbing… keep holding" },
    { say: "Install the new rotor", use: "rotor", consume: "rotor", scene: BP(7), next: BP(8), after: (s) => s.label("Shiny new rotor!") },
    { say: "Snap the new pad clips into the bracket", use: "clips", consume: "clips", scene: BP(8) },
    { say: "Put pad lube on the back of the new pads", use: "padlube", scene: BP(8), after: (s) => s.label("No squeaks!") },
    { say: "Install the bracket with the new pads", use: "pads", consume: "pads", scene: BP(8), next: BP(9) },
    { say: "Bolt the caliper bracket on", use: "ratchet", scene: BP(9) },
    { say: "Slide the caliper over the new pads", act: "MOUNT CALIPER", scene: BP(9), next: BP(10) },
    { say: "Torque the caliper and bracket bolts", use: "torque", scene: BP(10), after: (s) => s.wait("Click! Torqued to spec.", 900) },
    { say: "Put the wheel on and run the lug nuts down", use: "impact", scene: BP(10), next: BP(11), after: (s) => s.wait("Snugging them down…", 800) },
    { say: "Lower the car", use: "jack", scene: "car", after: (s) => s.lift(false) },
    { say: "Torque the lug nuts in a star pattern", use: "torque", scene: "car", after: (s) => s.wait("Click… click… click… 100 ft-lb", 1100) },
    { say: "Pump the brake pedal 3 times", pump: 3, scene: "car" },
  ];

  const TS = { flat: "tire-flat.webp", brk: "tire-breaker.webp", mach: "tire-machine.webp", cone: "tire-cone.webp", pry: "tire-pry.webp", dirty: "tire-rim-dirty.webp", clean: "tire-rim-clean.webp", done: "tire-mounted.webp", bal: "tire-balancer.webp" };
  const TIRE_STEPS = [
    { say: "Take out the valve core to let the air out", use: "valvetool", scene: TS.flat, after: (s) => s.wait("Psssssss… air coming out", 1400) },
    { say: "Break the top bead with the bead breaker", use: "beadbreaker", scene: TS.flat, next: TS.brk, after: (s) => s.label("Pop! Top bead is loose.") },
    { say: "Flip it and break the bottom bead", use: "beadbreaker", scene: TS.brk, after: (s) => s.label("Both beads broken loose!") },
    { say: "Put the wheel on the tire machine", act: "PLACE WHEEL ON MACHINE", scene: TS.brk, next: TS.mach },
    { say: "Lock the hold-down in the center", act: "INSTALL HOLD-DOWN", scene: TS.mach, next: TS.cone },
    { say: "Move the arm onto the rim", act: "SWING ARM TO RIM", scene: TS.cone, after: (s) => s.label("Mount head is set on the rim edge.") },
    { say: "HOLD the tire bar to spin off the top bead", use: "tirebar", hold: 1600, scene: TS.pry, holdText: "Spinning… keep holding" },
    { say: "HOLD the tire bar to spin off the bottom bead", use: "tirebar", hold: 1600, scene: TS.pry, next: TS.dirty, holdText: "Spinning… keep holding", after: (s) => s.label("Old tire off. Look at that rust!") },
    { say: "HOLD the wire brush to clean the bead seats", use: "wirebrush", hold: 1500, scene: TS.dirty, next: TS.clean, holdText: "Scrubbing… keep holding", after: (s) => s.label("Bead seats are clean and shiny!") },
    { say: "Lube the rim and the new tire", use: "lube", scene: TS.clean, after: (s) => s.label("Slick! The beads will slide right on.") },
    { say: "HOLD the new tire to spin on the bottom bead", use: "newtire", consume: "newtire", hold: 1500, scene: TS.clean, next: TS.done, holdText: "Spinning on… keep holding" },
    { say: "HOLD the tire bar to spin on the top bead", use: "tirebar", hold: 1500, scene: TS.done, holdText: "Spinning on… keep holding" },
    { say: "HOLD the air hose to seat the beads", use: "airhose", hold: 1700, scene: TS.done, holdText: "Filling… keep holding", after: (s) => s.label("POP! POP! Both beads seated.") },
    { say: "Put the valve core back in", use: "valvetool", scene: TS.done },
    { say: "HOLD the air hose, let go at 35 PSI", use: "airhose", psi: 35, scene: TS.done },
    { say: "Mount the wheel on the balancer", act: "MOUNT ON BALANCER", scene: TS.done, next: TS.bal },
    { say: "Spin it for road force and balance", act: "SPIN BALANCER", scene: TS.bal, after: (s) => { s.wait("Road force & balance…", 1600); setTimeout(() => s.screen(s.bal.read), 1600); } },
    { say: "Hammer on the clip-on weight (outer)", use: "weighthammer", scene: TS.bal, sayFn: (s) => "Hammer on the " + s.bal.o + " oz clip-on weight (outer)", after: (s) => s.label("Clip-on weight tapped on.") },
    { say: "Stick on the inner weight", use: "weights", consume: "weights", scene: TS.bal, sayFn: (s) => "Stick on the " + s.bal.i + " oz weight (inner)", after: (s) => s.label("Stick-on weight pressed in place.") },
    { say: "Spin it again to recheck", act: "RECHECK BALANCE", scene: TS.bal, after: (s) => { s.screen(""); s.wait("Rechecking…", 1300); setTimeout(() => s.screen("OUT 0.00 oz\nIN 0.00 oz\nBALANCED ✓"), 1300); } },
  ];
  let S = null;
  const maintenanceSteps={
    air:[{say:"Release the air box clips",act:"OPEN AIR BOX",scene:"airbox-closed.webp",next:"airbox-dirty.webp"},{say:"Remove the dirty filter",act:"REMOVE OLD FILTER",scene:"airbox-dirty.webp",next:"airbox-empty.webp"},{say:"Seat the new filter in the housing",use:"airFilter",consume:"airFilter",scene:"airbox-empty.webp",next:"airbox-clean.webp"},{say:"Secure the housing clips",act:"CLOSE AIR BOX",scene:"airbox-clean.webp",next:"airbox-closed.webp"}],
    cabin:[{say:"Open the glove box and release its stops",act:"LOWER GLOVE BOX",scene:"cabin-glovebox.webp",next:"cabin-cover.webp"},{say:"Release the filter cover",act:"OPEN FILTER COVER",scene:"cabin-cover.webp",next:"cabin-dirty.webp"},{say:"Remove the dirty filter",act:"REMOVE OLD FILTER",scene:"cabin-dirty.webp"},{say:"Install the new filter following the airflow arrow",use:"cabinFilter",consume:"cabinFilter",scene:"cabin-dirty.webp",next:"cabin-clean.webp"},{say:"Refit the cover and glove box",act:"REASSEMBLE",scene:"cabin-clean.webp",next:"cabin-glovebox.webp"}],
    wipers:[{say:"Lift the wiper arms carefully",act:"LIFT ARMS",scene:"wiper-parked.webp",next:"wiper-remove.webp"},{say:"Release the old blades",act:"REMOVE OLD BLADES",scene:"wiper-remove.webp"},{say:"Fit the new blades until locked",use:"wiperBlades",consume:"wiperBlades",scene:"wiper-install.webp"},{say:"Lower the arms and test with washer fluid",act:"TEST WIPERS",scene:"wiper-install.webp",next:"wiper-finished.webp"}]
  };
  const panels=new Map();
  function registerPanels(name,files,cols,rows){
    const sheet=new Image();
    sheet.src=name==='brake'?'brake-bay.webp':'service-'+name+'.webp';
    files.forEach((file,i)=>panels.set(file,{sheet,i,cols,rows,name}));
  }
  if(window.PressArt){
    registerPanels('tire',Object.values(TS),3,3);
    registerPanels('brake',Array.from({length:11},(_,i)=>BP(i+1)),3,4);
    registerPanels('routine','airbox-closed airbox-dirty airbox-empty airbox-clean cabin-glovebox cabin-cover cabin-dirty cabin-clean'.split(' ').map(s=>s+'.webp'),3,4);
  }
  function windshield(el,src){
    const stage=src.slice(6,-5),parked=['parked','finished'].includes(stage),free=stage==='install',host=el.parentElement;
    host.dataset.wiper=stage;el.src='windshield.webp';el.classList.add('printed');
    let layer=host.querySelector('.wiperArt');
    if(!layer){layer=document.createElementNS('http://www.w3.org/2000/svg','svg');layer.setAttribute('viewBox','0 0 540 360');layer.classList.add('wiperArt');el.after(layer)}
    const blade=(x,y,k=1)=>`<g transform="translate(${x} ${y}) rotate(-10) scale(${k})" stroke="#030f18" stroke-linejoin="round" stroke-width="5">
    <path d="M-202 18 Q0 -20 202 18 L202 34 Q0 5 -202 34Z" fill="#04151e"/>
    <path d="M-202 12 Q0 -24 202 12 L202 23 Q0 -9 -202 23Z" fill="#587580"/>
    <path d="M-192 14 Q0 -18 192 14" fill="none" stroke="#fff1c0" stroke-width="3"/>
    <path d="M-38 12L-32 -17H28L38 12Z" fill="#12252d"/>
    <rect x="-23" y="-13" width="47" height="19" rx="4" fill="#a3b6af"/>
    <rect x="-9" y="-9" width="18" height="11" fill="#ef4229" stroke-width="2"/></g>`;
    const arm=(x,y,a,k=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 0H277Q301 0 301 15Q301 30 277 30H262" stroke="#04151c" stroke-width="22" fill="none"/>
    <path d="M0 0H280Q301 0 301 15Q301 30 277 30H262" stroke="#82979b" stroke-width="12" fill="none"/>
    <path d="M4 -4H281Q297 -4 300 9" stroke="#ffedc4" stroke-width="4" fill="none"/>
    <path d="M0 -19L118 -11V11L0 19Z" fill="#25404c" stroke="#07141b" stroke-width="6"/>
    <path d="M5 -13L109 -7" stroke="#ffeaba" stroke-width="5"/>
    <circle r="24" fill="#152734" stroke="#020e14" stroke-width="6"/><circle r="15" fill="#718b8f" stroke="#fbe9b7" stroke-width="3"/><circle r="8" fill="#071321"/></g>`;
    const marker=(x,y)=>`<path transform="translate(${x} ${y})" d="M-8 0H8V27H22L0 52L-22 27H-8Z" stroke="#08191c" stroke-width="4" fill="#ffc936"/>`;
    layer.innerHTML=parked?[46,294].map(x=>blade(x+126,263,.51)+arm(x,288,-14,.43)).join(''):blade(free?249:293,free?72:155)+arm(43,318,-36)+(free?marker(254,102):stage==='remove'?marker(290,71):'');
  }
  const runnerArt=new Image();if(window.PressArt)runnerArt.src='sprint.webp';
  const hubViews={1:[[244,150,47,44]],2:[[273,150,48,44]],3:[[272,150,48,44]],4:[[280,149,62,56,'behind'],[157,178,40,42,'loose']],6:[[267,155,68,60]],7:[[235,161,49,51,'new']],8:[[226,161,46,50,'new']],9:[[234,161,41,47,'new']]};
  function drawBoltCircle(g,[cx,cy,rx,ry,state]){
    g.save();g.scale(540/364,360/242);g.translate(cx-3,cy-3);
    if(state==='behind'){g.beginPath();g.rect(-100,-100,200,200);g.moveTo(-31,29);g.arc(-111,29,80,0,Math.PI*2);g.clip('evenodd')}
    g.scale(rx/50,ry/50);
    function metal(colors){const f=g.createLinearGradient(-30,-40,28,40);colors.forEach((v,k)=>f.addColorStop(k/(colors.length-1),v));return f}
    function disc(x,y,r,color,line=1.8){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();if(line){g.lineWidth=line;g.strokeStyle='#080f16';g.stroke()}}
    const silver=['#15303d','#ffefc7','#78858a','#ffedb7','#253840'];
    disc(0,0,50,metal(state==='new'||state==='loose'?silver:['#692e19','#ffbf52','#ac4b1f','#ef9938','#53221b']),2.5);
    g.strokeStyle='#fff1be';g.lineWidth=1.4;g.beginPath();g.arc(0,0,47,3.2,5.9);g.stroke();
    g.fillStyle='#10151855';for(let y=-45;y<=45;y+=3)for(let x=-45;x<=45;x+=3)if(x*x+y*y<2100)g.fillRect(x+(y%2),y,1,1);
    disc(0,0,22,metal(silver));disc(0,0,18,metal(['#020811','#091722','#432713']));
    for(let lug=0;lug<5;lug++){
      const a=lug*2*Math.PI/5-Math.PI/2,x=35*Math.cos(a),y=35*Math.sin(a);
      disc(x+1,y+2,8,'#071019',0);if(state==='loose'){disc(x,y,7.4,'#02080c');continue}
      disc(x,y,8,'#344047');const cap=g.createLinearGradient(x-3,y-8,x+3,y+5);
      ['#fff9dd','#fff3ca','#5a7176','#12202c'].forEach((v,j)=>cap.addColorStop(j/3,v));disc(x-1,y-2,7,cap,1.3);disc(x-3,y-5,1.8,'#fffce1',0)
    }
    g.restore()
  }
  function servicePanel(el,src){
    const panel=panels.get(src);
    el.dataset.scene=src;
    if(!panel){el.src=src;return}
    const {sheet,i,cols,rows,name}=panel;
    const draw=()=>{
      if(el.dataset.scene!==src||!sheet.naturalWidth)return;
      const w=sheet.naturalWidth/cols,h=sheet.naturalHeight/rows;
      const cv=document.createElement('canvas');cv.width=540;cv.height=360;
      cv.getContext('2d').drawImage(sheet,(i%cols)*w+6,Math.floor(i/cols)*h+6,w-12,h-12,0,0,540,360);
      if(name==="brake"){
        const g=cv.getContext("2d");
        for(const hub of hubViews[i]||[])drawBoltCircle(g,hub);
        if(!runnerArt.naturalWidth){runnerArt.addEventListener("load",draw,{once:true});return}
        const frame=[1,0,0,0,0,3,0,1,0,0,2][i],side=[202,164,160,156,148,144,168,166,175,160,207][i],feet=[461,459,444,375][frame];
        g.drawImage(runnerArt,frame%3*512,Math.floor(frame/3)*512,512,512,-5,332-side*feet/512,side,side)
      }
      el.src=cv.toDataURL('image/webp',.94);el.classList.add('printed')
    };
    if(sheet.naturalWidth)draw();else{el.src=src;sheet.addEventListener('load',draw,{once:true})}
  }
  function runJob(j) {
    const consumed=[];
    for (const id of JOBS[j].needs) if (!has(id)) return showGarage();
    hidePanels(); $("overlay").classList.add("hidden"); stopMusic(); state = "bonus"; startMusic("service");
    let el = $("svc");
    if (!el) { el = document.createElement("div"); el.id = "svc"; document.body.append(el); }
    const steps = maintenanceSteps[j] || (j === "oil" ? OIL_STEPS : j === "tire" ? TIRE_STEPS : BRAKE_STEPS), secs = JOBS[j].secs;
    const tools = JOBS[j].needs.slice().sort(() => Math.random() - 0.5);
    el.className = "";
    el.innerHTML = '<div class="sh"><div><b>' + JOBS[j].name + '</b><small id="sStep"></small></div><div id="sTime"></div></div><div class="bbar"><i id="sBar"></i></div>' +
      '<div class="sscene" id="sScene"><img id="sImg" alt=""><div id="sBrk"><i class="hub"></i><img class="rotor" src="brk-rotor.webp" alt=""><img class="bracket" src="brk-bracket.webp" alt=""><img class="clips" src="brk-clips.webp" alt=""><img class="pads" src="brk-pads.webp" alt=""><img class="caliper" src="brk-caliper.webp" alt=""><img class="wheel" src="brk-wheel.webp" alt=""></div><img id="sCar" class="scar" alt=""><img id="sJack" class="sjack" src="tool-floorjack.webp" alt=""><img id="sPan" class="span" src="svc-pan.webp" alt=""><img id="sFunnel" class="sfunnel" src="svc-funnel.webp" alt=""><img id="sDip" class="sdip" alt=""><div id="sTap" class="stap"></div><div id="sLabel" class="slabel"></div><div id="sMeter" class="smeter"><i></i><span>MAX</span><span>MIN</span></div><button id="sAct" class="sact"></button><div id="sWait" class="swait"><span></span><i></i></div><div id="sScreen" class="sscreen"></div><div id="sPsi" class="spsi"><b>0</b><small>PSI</small></div><div id="sHold" class="swait"><span></span><i></i></div></div>' +
      '<div class="stray"><div class="sl">TOOL BAG</div><div class="srow" id="sBag"></div><div class="sl">TOOL CART</div><div class="srow" id="sCartRow"></div></div>';
    if(j==="oil"){
      const cap=document.createElement("img");
      if(window.PressArt){
        $("sScene").classList.add("redOil");
        $("sPan").src="oil-drain.svg";
        $("sPan").insertAdjacentHTML("afterend",'<div id="oilFlow"></div>');
        const motor=new Image();motor.src="motor.webp";
      }
      cap.src=window.PressArt?"oil-lid.svg":"scene-engine-closed.webp";cap.id="oilCapLayer";cap.alt="";
      $("sImg").after(cap);
    }
    // the brake job zooms in on a blue sedan with its wheel off, so start with that same sedan
    const carSrc = j === "oil" ? "car-" + (1 + (level % 7)) + ".webp" : window.PressArt ? "car-4.webp" : "car-7.webp";
    $("sCar").src = carSrc;
    $("sScene").classList.toggle("floor", j === "tire");
    for (const id of tools) {
      const b = document.createElement("button");
      b.className = "stool"; b.dataset.id = id;
      b.innerHTML = '<img src="' + ITEMS[id].img + '" alt=""><em>' + ITEMS[id].name + "</em>";
      (ITEMS[id].kind === "tool" ? $("sBag") : $("sCartRow")).append(b);
    }
    let left = secs * 1000, last = performance.now(), over = false, raf = 0, i = -1, busy = false, mistakes = 0, oilLvl = 0, pouring = false, pumps = 0;
    let holding = null, holdP = 0, psi = 0;
    const amt = () => [0.25, 0.5, 0.75, 1.0, 1.25, 1.5][Math.floor(Math.random() * 6)].toFixed(2);
    const bal = { o: amt(), i: amt() };
    bal.read = "OUT " + bal.o + " oz\nIN " + bal.i + " oz\nROAD FORCE " + (10 + Math.floor(Math.random() * 12)) + " lb OK";
    const upd = () => { $("sTime").textContent = (left / 1000).toFixed(1); $("sTime").className = left < 8000 ? "low" : ""; $("sBar").style.transform = "scaleX(" + Math.max(0, left / (secs * 1000)) + ")"; };
    const pop = (txt, good) => { const p = document.createElement("div"); p.className = "bpop" + (good ? " good" : ""); p.textContent = txt; p.style.left = "50%"; p.style.top = "40%"; p.style.transform = "translateX(-50%)"; $("sScene").append(p); setTimeout(() => p.remove(), 800); };
    const wrong = (txt) => { left -= 2000; mistakes++; sfx("miss"); buzz("medium"); pop(txt || "-2s"); el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); };
    S = {
      showPan: (v) => $("sPan").classList.toggle("on", v),
      showFunnel: (v) => $("sFunnel").classList.toggle("on", v),
      lift: (v) => { $("sScene").classList.toggle("lifted", v); $("sJack").classList.toggle("on", v); },
      label: (t) => { const l = $("sLabel"); l.textContent = t; l.classList.add("on"); setTimeout(() => l.classList.remove("on"), 1400); },
      dip: (src) => { const d = $("sDip"); d.src = src; d.classList.add("on"); },
      flash: (src) => { const f = document.createElement("img"); f.src = src; f.className = "sflash"; $("sScene").append(f); setTimeout(() => f.remove(), 900); },
      bal,
      screen: (t) => {
        const sc = $("sScreen"), im = $("sImg"), box = $("sScene").getBoundingClientRect(), nw = im.naturalWidth || 540, nh = im.naturalHeight || 360;
        const k = Math.min(box.width / nw, box.height / nh), iw = nw * k, ih = nh * k, ox = (box.width - iw) / 2, oy = (box.height - ih) / 2;
        // the balancer's monitor sits at these fractions of the picture
        Object.assign(sc.style, { left: ox + iw * 0.195 + "px", top: oy + ih * 0.25 + "px", width: iw * 0.24 + "px", height: ih * 0.18 + "px" });
        if(window.PressArt)Object.assign(sc.style,{left:'12%',top:'19%',width:'34%',height:'26%',fontSize:'clamp(8px,2.25vw,13px)'});
        sc.textContent = t; sc.classList.toggle("on", !!t); sc.classList.toggle("ok", t.includes("✓")); },
      wait: (t, ms) => { busy = true; const w = $("sWait"); w.querySelector("span").textContent = t; w.classList.add("on"); w.querySelector("i").style.transition = "none"; w.querySelector("i").style.transform = "scaleX(0)"; void w.offsetWidth; w.querySelector("i").style.transition = "transform " + ms + "ms linear"; w.querySelector("i").style.transform = "scaleX(1)"; setTimeout(() => { w.classList.remove("on"); busy = false; }, ms); },
    };
    function setScene(src) {
      const isCar = src === "car", isBrk = src === "brk";
      $("sScene").classList.toggle("carview", isCar); $("sScene").classList.toggle("brkview", isBrk);
      if(j==="oil"){
        const closed=src==="scene-engine-closed.webp";
        $("sScene").classList.toggle("capped",closed);
        if(closed)src="scene-engine-open.webp";
        const draining=src==="scene-draining.webp";
        if(window.PressArt){
          $("sScene").classList.toggle("draining",draining);
          src=src==="scene-engine-open.webp"?"motor.webp":"sump.webp";
        }else if(draining)S.showPan(false);
      }
      if (!isCar && !isBrk) servicePanel($("sImg"),window.PressArt&&j==='wipers'&&i===3&&src==='wiper-install.webp'?'wiper-locked.webp':src);
    }
    function nextStep() {
      i++;
      if (i >= steps.length) return finish(true);
      const st = steps[i];
      if (st.before) st.before(S);
      setScene(st.scene);
      $("sStep").textContent = "STEP " + (i + 1) + "/" + steps.length + ": " + (st.sayFn ? st.sayFn(S) : st.say);
      holding = null; holdP = 0; $("sHold").classList.remove("on");
      $("sPsi").classList.toggle("on", !!st.psi); if (st.psi) { psi = 0; psiUpd(); }
      if (st.scene !== TS.bal) S.screen("");
      const tap = $("sTap"), act = $("sAct"), meter = $("sMeter");
      tap.className = "stap"; act.className = "sact"; meter.classList.toggle("on", !!st.pour);
      if (st.tap) { const [x, y, w, h] = window.PressArt && j==="oil"?[.60,.365,.18,.26]:st.tap; Object.assign(tap.style, { left: x * 100 + "%", top: y * 100 + "%", width: w * 100 + "%", height: h * 100 + "%" }); tap.className = "stap on"; }
      if (st.check) { act.textContent = "CHECK DIPSTICK"; act.className = "sact on"; }
      if (st.pump) { pumps = 0; act.textContent = "PUMP BRAKE PEDAL"; act.className = "sact on"; }
      if (st.act) { act.textContent = st.act; act.className = "sact on"; }
      $("sDip").classList.toggle("on", !!st.check);
    }
    function done(st) {
      if (st.consume && !consumed.some(item=>item.id===st.consume)) { consumed.push({id:st.consume,source:consumePart(st.consume)}); const b = el.querySelector('.stool[data-id="' + st.consume + '"]'); if (b) b.classList.add("used"); }
      sfx((window.TOOL_SFX && TOOL_SFX[st.use]) || (st.pump ? "pedal" : "ok")); if (st.use && window.TOOL_SFX && TOOL_SFX[st.use]) setTimeout(() => sfx("ok"), 380); buzz("light"); pop("✓", true);
      if (st.next) setScene(st.next);
      if (st.after) st.after(S);
      setTimeout(() => { const go = () => (busy ? setTimeout(go, 100) : nextStep()); go(); }, 350);
    }
    el.querySelectorAll(".stool").forEach((b) => {
      const id = b.dataset.id;
      const press = (e) => {
        e.preventDefault();
        if (over || busy || i < 0) return;
        const st = steps[i];
        if (st.pour && id === "oil") { pouring = true; b.classList.add("pouring"); return; }
        if ((st.hold || st.psi) && st.use === id) { holding = b; b.classList.add("pouring"); if (st.hold) { const h = $("sHold"); h.querySelector("span").textContent = st.holdText || "Keep holding…"; h.classList.add("on"); } return; }
        if (st.use === id && !st.pour) { busy = true; setTimeout(() => (busy = false), 360); done(st); }
        else if (b.classList.contains("used")) wrong("Already used!");
        else if ((id === "ragblue" || id === "ragred") && (st.use === "ragblue" || st.use === "ragred")) { sfx("miss"); buzz("light"); pop(id === "ragred" ? "Red rag = spills!" : "Blue rag = dipstick!"); } // mixed-up rags: a reminder, no time lost
        else wrong(st.act ? "Tap the yellow button!" : st.tap || st.check || st.pump ? "Tap the " + (st.tap ? "oil cap" : "button") + "!" : "Wrong tool! -2s");
      };
      b.onpointerdown = press;
      const stop = () => {
        if (holding === b) {
          holding = null; b.classList.remove("pouring"); $("sHold").classList.remove("on");
          const st = steps[i];
          if (st && st.psi) {
            if (psi >= st.psi - 2 && psi <= st.psi + 2) { S.label(Math.round(psi) + " PSI. Right on spec!"); busy = true; setTimeout(() => (busy = false), 360); done(st); }
            else if (psi < st.psi - 2) S.label(Math.round(psi) + " PSI. Not enough, hold again!");
            else { wrong("TOO HIGH -2s"); S.label("Too much air! Letting some out…"); psi = 28; psiUpd(); }
          }
        }
        if (pouring) { pouring = false; b.classList.remove("pouring"); const st = steps[i]; if (st && st.pour && oilLvl >= 0.35) { busy = true; setTimeout(() => (busy = false), 360); done(st); } } };
      b.onpointerup = stop; b.onpointerleave = stop; b.onpointercancel = stop;
    });
    $("sTap").onpointerdown = (e) => { e.preventDefault(); if (over || busy) return; const st = steps[i]; if (st && st.tap) { $("sTap").className = "stap"; busy = true; setTimeout(() => (busy = false), 360); done(st); } };
    $("sScene").onpointerdown = (e) => { if (e.target.id === "sScene" || e.target.id === "sImg" || e.target.id === "sCar") { const st = steps[i]; if (st && st.tap && !over && !busy) wrong("Not there! Find the oil cap"); } };
    $("sAct").onpointerdown = (e) => {
      e.preventDefault(); if (over || busy) return;
      const st = steps[i];
      if (st.act) { $("sAct").className = "sact"; done(st); return; }
      if (st.pump) { pumps++; sfx("pedal"); buzz("medium"); pop("PUMP " + pumps, true); if (pumps >= st.pump) { $("sAct").className = "sact"; done(st); } return; }
      if (!st.check) return;
      const full = oilLvl >= 0.7 && oilLvl <= 0.9;
      S.dip(oilLvl < 0.7 ? "dip-low.webp" : "dip-full.webp");
      if (full) { S.label("Oil level is right in the safe zone!"); $("sAct").className = "sact"; done(st); }
      else if (oilLvl < 0.7) { S.label("Too low! Pour a little more."); wrong("LOW -2s"); setTimeout(() => { i = OIL_STEPS.findIndex((x) => x.pour) - 1; nextStep(); }, 900); }
      else { S.label("Overfilled! Draining some out…"); wrong("OVERFILLED -2s"); oilLvl = 0.8; meterUpd(); S.wait("Draining the extra oil…", 1500); setTimeout(() => { $("sAct").className = "sact"; done(st); }, 1600); }
    };
    function psiUpd() { const p = $("sPsi"); p.querySelector("b").textContent = Math.floor(psi); p.classList.toggle("ok", psi >= 33 && psi <= 37); p.classList.toggle("hi", psi > 37); }
    const meterUpd = () => { $("sMeter").querySelector("i").style.transform = "scaleY(" + Math.min(1, oilLvl) + ")"; $("sMeter").classList.toggle("over", oilLvl > 0.9); };
    const loop = (now) => {
      if (over) return;
      const dt = Math.min(100, now - last); last = now; left -= dt;
      if (pouring) { oilLvl = Math.min(1.05, oilLvl + dt / 3200); meterUpd(); }
      if (holding && !busy) {
        const st = steps[i];
        if (st && st.hold) { holdP += dt / st.hold; $("sHold").querySelector("i").style.transform = "scaleX(" + Math.min(1, holdP) + ")"; if (holdP >= 1) { holding.classList.remove("pouring"); holding = null; $("sHold").classList.remove("on"); busy = true; setTimeout(() => (busy = false), 360); done(st); } }
        else if (st && st.psi) { psi += dt * 0.014; psiUpd(); if (psi > st.psi + 12) { holding.classList.remove("pouring"); holding = null; wrong("TOO HIGH -2s"); S.label("Way too much! Letting some out…"); psi = 28; psiUpd(); } }
      }
      if (left <= 0) { left = 0; upd(); sfx("hit"); buzz("heavy"); return finish(false); }
      upd(); raf = requestAnimationFrame(loop);
    };
    function finish(won) {
      if (over) return;
      over = true; cancelAnimationFrame(raf); stopMusic();
      if (won) { sfx("win"); buzz("success"); el.classList.add("won"); }
      setTimeout(() => {
        el.className = "hidden";
        const t = Math.ceil(left / 1000);
        let desc;
        if (won) {
          G.done[j] = (G.done[j] || 0) + 1; save();
          const coinsWon = (JOBS[j].base || (j === "oil" ? 120 : j === "tire" ? 150 : 100)) + t * (maintenanceSteps[j]?1:3) - mistakes * 5, pts = 2000 + t * 100;
          totalCoins += Math.max(40, coinsWon); totalScore += pts;
          localStorage.setItem("tenmm-coins", totalCoins); localStorage.setItem("tenmm-score", totalScore);
          desc = JOBS[j].short + " done with " + t + "s left" + (mistakes ? " (" + mistakes + " wrong tool" + (mistakes > 1 ? "s" : "") + ")" : ", no mistakes!") + " +" + Math.max(40, coinsWon) + " coins • +" + pts + " points. " +
            "Your tools stay in the bag. Grab more " + JOBS[j].needs.filter((id) => ITEMS[id].kind === "part").map((id) => ITEMS[id].name.toLowerCase()).join(" and ") + " in the levels to do it again.";
        } else {
          desc = "Time's up! The customer is still waiting. Your parts were " + (i > 3 ? "partly used, so grab new ones in the levels." : "saved, so try again from the Service Bay.");
          if (i <= 3) for (const p of consumed) refundPart(p.id,p.source);
        }
        popup(won ? "JOB DONE!" : "TIME'S UP!", desc, "SERVICE BAY", showGarage, won ? "win" : "toolbox");
        $("eyebrow").textContent = JOBS[j].name;
        $("menuSettings").style.display = ""; $("menuSettings").textContent = "MAIN MENU"; $("menuSettings").onclick = showMenu;
      }, won ? 1100 : 700);
    }
    upd(); raf = requestAnimationFrame(loop);
    nextStep();
  }

  window.Service = { G, ready, missing, showGarage, runJob, addItem, ITEMS, JOBS, TIRE_STEPS, BRAKE_STEPS };
})();
