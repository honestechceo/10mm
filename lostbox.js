// Where's My 10MM?! — TOOLBOX ADVENTURE
// A separate 5-level platform adventure. Nothing in the main runner changes; this file only reads
// a few globals (coins, skins, sfx, buzz, music) and adds its own overlay on top.
// Level layouts come from lt/levels.js (built + reachability-checked by lt-tools/levels.py + validate.py).
(function () {
  "use strict";
  const T = 48, ROWS = 13;
  const NLV = () => window.LT_LEVELS.filter((l) => !l.hidden && !l.custom && !l.train).length; // hidden hideout levels sit after the main drawers
  // keep in sync with lt-tools/validate.py
  const P = { MAXV: 260, ACC: 1900, ACC_AIR: 1300, FRIC: 2400, G_HOLD: 1500, G: 2600, JUMP: 640, DJUMP: 560, MAXFALL: 1000, SPRING: 1050 };
  const PW = 30, PH = 44, STEP = 1 / 120;
  const SOLID = "#=CU?RSD<>i";
  const SEMI = "-q"; // land from above only (q crumbles)
  const SAVE = "tenmm-lt";
  const BG = { valley: "lt/bg-valley.jpg?v=1204y", garage: "bg-garage.jpg", servicecenter: "bg-servicecenter.jpg", partsstore: "bg-partsstore.jpg", engineshop: "bg-engineshop.jpg", evtech: "bg-evtech.jpg", carwash: "bg-carwash.jpg", salvage: "bg-salvage.jpg", pitlane: "bg-pitlane.jpg", snow: "bg-snow.jpg", repairshop: "bg-repairshop.jpg", backlot: "bg-backlot.jpg", tireshop: "bg-tireshop.jpg", parkgarage: "bg-parkgarage.jpg", junkyard: "bg-junkyard.jpg", tireshop2: "bg-tireshop2.jpg", paintshop: "bg-paintshop.jpg", hideout: "bg-hideout.jpg" };
  const SLICK = { carwash: ["rgba(120,200,255,.45)", "#e8f6ff"], snow: ["rgba(190,230,255,.55)", "#ffffff"] };
  const BOSS_ART = { walker: "filter", charger: "jack", flyer: "meter", roller: "gear", magnet: "magnet" };
  const PU = { speed: [8, "SPEED BOOST"], slow: [6, "SLOW-MO"], magnet: [10, "COIN MAGNET"], spring: [10, "SUPER JUMP"], shield: [0, "SHIELD! Blocks the next hit, no time limit"], torque: [10, "TORQUE STAR! Smash through anything"],
    wrench: [2, "WRENCH TOSS! Tap THROW. Lasts until you take 2 hits"], pound: [2, "GROUND POUND! Jump, then tap POUND. Lasts until you take 2 hits"],
    air: [2, "AIR COMPRESSOR! Hold JUMP while falling to float. Lasts until you take 2 hits"], lucky: [15, "LUCKY SOCKET! Double coins"], heart: [0, "EXTRA HEART! 4 hit points this drawer"] };
  const TIMED = ["speed", "slow", "magnet", "spring", "torque", "lucky"];
  const HITS = ["wrench", "pound", "air"]; // these stay until you take 2 hits
  const BAG_MAX = 3;

  // ---------- art ----------
  const IMG = {};
  const redlineJumpScale = {
    "lj-j8_rise":1, "lj-j8_rise2":1.05, "lj-j8_top":1.10,
    "lj-j8_fall":1.08, "lj-j8_crouch":1.05, "lj-j8_land":1.09,
    "zoe-j8_rise":1, "zoe-j8_rise2":1.08, "zoe-j8_top":1.10,
    "zoe-j8_fall":1.07, "zoe-j8_crouch":1.10, "zoe-j8_land":1.10
  };
  const redlineAnchors = window.PressArt ? {"lj-run8_1":0.548,"lj-run8_2":0.57,"lj-run8_3":0.57,"lj-run8_4":0.546,"lj-run8_5":0.589,"lj-run8_6":0.577,"lj-run8_7":0.602,"lj-run8_8":0.607,"lj-j8_crouch":0.413,"lj-j8_rise":0.434,"lj-j8_rise2":0.413,"lj-j8_top":0.396,"lj-j8_fall":0.399,"lj-j8_land":0.428,"zoe-run8_1":0.622,"zoe-run8_2":0.537,"zoe-run8_3":0.564,"zoe-run8_4":0.636,"zoe-run8_5":0.595,"zoe-run8_6":0.541,"zoe-run8_7":0.65,"zoe-run8_8":0.636,"zoe-j8_crouch":0.438,"zoe-j8_rise":0.377,"zoe-j8_rise2":0.428,"zoe-j8_top":0.444,"zoe-j8_fall":0.45,"zoe-j8_land":0.438,"lj-attack":0.566,"zoe-attack":0.357,"lj-idle_01":0.559,"lj-idle_02":0.527,"zoe-idle_01":0.585,"zoe-idle_02":0.595,"lj-hurt":0.551,"lj-victory":0.46,"zoe-hurt":0.503,"zoe-victory":0.546} : {};
  const img = (k) => {
    if (!IMG[k]) { const im = new Image(); const path=Object.hasOwn(redlineAnchors,k) ? "redline-art/crew/pose-"+k+".webp" : k.includes(".") ? k : "lt/" + k + ".webp"; im.src=window.PressArt?.asset(path)||path; IMG[k] = im; }
    return IMG[k];
  };
  const ready = (im) => im && im.complete && im.naturalWidth > 0;
  // upright socket animation (Juan's 12-pose sheet); every frame shares one scale and a bottom-center anchor
  const FR = {
    idle: ["u-idle_01", "u-idle_01", "u-idle_02", "u-idle_02"], run: ["u-run_01", "u-run_02", "u-run_03", "u-run_04", "u-run_03", "u-run_02"],
    jump: ["u-jump", "u-jump", "u-jump"], djump: ["u-double_jump", "u-double_jump", "u-double_jump"], fall: ["u-fall", "u-fall"],
    land: ["u-land", "u-land"], hit: ["u-hurt", "u-hurt", "u-hurt"], win: ["u-victory", "u-victory", "u-victory"],
  };
  // LJ and Zoe: same moves as the upright 10mm, their own frames (lt/lj-*.webp, lt/zoe-*.webp)
  const CREW = { lj: "LJ", zoe: "ZOE" };
  const CREW_LIVE = true; // false hides LJ / Zoe outside tester mode
  const crewOn = () => CREW_LIVE || tester();
  const CREW_COST = 1000, CREW_MOVE = { lj: "PUNCH", zoe: "KICK" };
  const crewOwned = (c) => { if (tester()) return true; try { return JSON.parse(localStorage.getItem("tenmm-lt-crew") || "[]").includes(c); } catch (e) { return false; } };
  const CREW_H = { lj: 88, zoe: 83 }; // on-screen height of the idle frame
  const CREW_FR = {};
  for (const c of Object.keys(CREW)) {
    CREW_FR[c] = {};
    for (const [k, v] of Object.entries(FR)) CREW_FR[c][k] = v.map((n) => c + "-" + n.slice(2));
    // run cycle: passing pose, stride (02, 03), passing pose, stride with the other leg forward (05)
    // run and jump from Juan's Hailuo videos: 8-frame run with the legs trading places, crouch-rise-top-fall-land jump
    CREW_FR[c].run = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => c + "-run8_" + n);
    CREW_FR[c].jump = ["rise", "rise2", "top"].map((n) => c + "-j8_" + n);
    CREW_FR[c].djump = ["rise2", "top", "top"].map((n) => c + "-j8_" + n);
    CREW_FR[c].fall = ["fall", "fall"].map((n) => c + "-j8_" + n);
    CREW_FR[c].land = ["crouch", "land"].map((n) => c + "-j8_" + n);
  }
  // where the cap sits across each frame (0..1 of its width): frames are drawn so the head stays put and only arms and legs move
  const CREW_AX = {"lj-run8_1": 0.548, "lj-run8_2": 0.57, "lj-run8_3": 0.57, "lj-run8_4": 0.546, "lj-run8_5": 0.589, "lj-run8_6": 0.577, "lj-run8_7": 0.602, "lj-run8_8": 0.607, "lj-j8_crouch": 0.413, "lj-j8_rise": 0.434, "lj-j8_rise2": 0.413, "lj-j8_top": 0.396, "lj-j8_fall": 0.399, "lj-j8_land": 0.428, "zoe-run8_1": 0.622, "zoe-run8_2": 0.537, "zoe-run8_3": 0.564, "zoe-run8_4": 0.636, "zoe-run8_5": 0.595, "zoe-run8_6": 0.541, "zoe-run8_7": 0.65, "zoe-run8_8": 0.636, "zoe-j8_crouch": 0.438, "zoe-j8_rise": 0.377, "zoe-j8_rise2": 0.428, "zoe-j8_top": 0.444, "zoe-j8_fall": 0.45, "zoe-j8_land": 0.438, "lj-run_05": 0.624, "zoe-run_05": 0.614, "lj-attack": 0.566, "lj-double_jump": 0.491, "lj-fall": 0.655, "lj-hurt": 0.551, "lj-idle_01": 0.559, "lj-idle_02": 0.527, "lj-jump": 0.63, "lj-land": 0.695, "lj-run_01": 0.627, "lj-run_02": 0.628, "lj-run_03": 0.671, "lj-run_04": 0.667, "lj-victory": 0.46, "zoe-attack": 0.357, "zoe-double_jump": 0.519, "zoe-fall": 0.578, "zoe-hurt": 0.503, "zoe-idle_01": 0.585, "zoe-idle_02": 0.595, "zoe-jump": 0.601, "zoe-land": 0.665, "zoe-run_01": 0.617, "zoe-run_02": 0.681, "zoe-run_03": 0.661, "zoe-run_04": 0.658, "zoe-victory": 0.546};
  Object.assign(CREW_AX,redlineAnchors);
  const frSet = () => CREW_FR[ltChar()] || FR;
  function preload() { if(window.PressArt)img("secret.webp");
    Object.values(FR).flat().forEach(img);
    const cf = CREW_FR[ltChar()]; if (cf) { Object.values(cf).flat().forEach(img); img(ltChar() + "-attack"); }
    "t-square t-redbox t-bench t-crate drum qblock usedblk spring pan tire jack creeper toolcart gear hoist screw nut filter magnet coin pu-speed pu-slow pu-magnet pu-spring pu-shield drawer0 drawer1 drawer2 drawer3 chest lift-l star warp warpback chest-gold pu-torque pu-air pu-pound pu-wrench pu-lucky pu-heart wrench fx-air fx-pound pu-mech mech-pickup mech-impact mech-idle1 mech-idle2 mech-walk1 mech-walk2 mech-walk3 mech-walk4 mech-jump mech-wind mech-punch mech-hit mech-break bl-ground bl-wall bl-beam bl-conveyor bl-crusher bl-slick bl-engine bl-gremlin bl-bat bl-lift".split(" ").forEach(img);
    img("tool-piston.webp");
    for (const k of ["sbolt", "rwrench", "ninja", "igun"]) for (let f = 0; f < 4; f++) img("en-" + k + f);
    img("en-bullet");
    "fly-nut fly-drone fly-screw ob-conveyor ob-ledge ob-ledge-cracked ob-zap-on ob-zap-off ob-scissor ob-flag-red ob-flag-green ob-chain logo bossa-filter bossa-jack bossa-meter bossa-gear bossa-magnet bossb-filter bossb-jack bossb-meter bossb-gear bossb-magnet gk-idle gk-shoot gk-hit gk-dead js-idle js-attack js-hit js-dead ck-idle ck-attack ck-hit ck-dead tb-idle tb-attack tb-hit tb-dead sv-idle sv-attack sv-hit sv-dead".split(" ").forEach(img);
  }

  // ---------- save ----------
  const load = () => { try { return Object.assign({ done: [], coins: {}, golden: false, stars: {}, starPaid: 0, rooms: [] }, JSON.parse(localStorage.getItem(SAVE) || "{}")); } catch (e) { return { done: [], coins: {}, golden: false, stars: {}, starPaid: 0, rooms: [] }; } };
  // stars: 5 hidden in every drawer, kept for good once found. Every STAR_STEP stars pays coins into the shop wallet.
  const STAR_STEP = 10, STAR_PAY = 100;
  const HIDE_BONUS = 100, REPLAY_PAY = 0.25; // first-clear hideout bonus; share of coins paid when replaying a cleared drawer
  const starTotal = (s) => Object.values(s.stars || {}).reduce((n, a) => n + a.length, 0);
  const store = (s) => { try { localStorage.setItem(SAVE, JSON.stringify(s)); } catch (e) {} };
  const tester = () => localStorage.getItem("tenmm-tester") === "1";
  // Game Center: Toolbox Adventure achievements and leaderboards, worked out from the save so a new phone catches up
  // every Toolbox Adventure achievement with its progress (shared by Game Center and the trophy cabinet)
  function achList() {
    const s = load(), n = NLV(), done = s.done.filter((i) => i < n).length, stars = starTotal(s);
    const hides = window.LT_LEVELS.filter((l) => l.hidden).length, hd = (s.hideDone || []).length;
    let ex = {}; try { ex = JSON.parse(localStorage.getItem("tenmm-lt-ach") || "{}"); } catch (e) {}
    return [
      ["lt_first_drawer", "First Drawer", "Clear your first Toolbox Adventure drawer", done, 1],
      ["lt_drawers_25", "Halfway Down", "Clear 25 drawers", done, 25],
      ["lt_drawers_50", "Bottom of the Box", "Clear every drawer", done, n || 50],
      ["lt_golden", "Golden Drawer", "Open the golden drawer", s.golden ? 1 : 0, 1],
      ["lt_hideout_1", "Hideout Found", "Beat a hidden hideout", hd, 1],
      ["lt_hideouts_all", "Hideout Hunter", "Beat every hideout", hd, hides || 1],
      ["lt_stars_50", "Star Collector", "Earn 50 toolbox stars", stars, 50],
      ["lt_stars_250", "Perfect Box", "Earn every toolbox star", stars, (n || 50) * 5],
      ["lt_secret_room", "Secret Room", "Warp into a secret room", (s.rooms || []).length ? 1 : 0, 1],
      ["lt_mech", "Mech Mode", "Beat a boss in the mech armor", s.mechWin ? 1 : 0, 1],
      ["lt_maker", "Level Maker", "Build and beat your own drawer", ex.maker ? 1 : 0, 1],
      ["lt_friend", "Shop Talk", "Play a friend's drawer", ex.friend ? 1 : 0, 1],
    ].map(([id, name, desc, have, need]) => ({ id, name, desc, have: Math.min(have, need), need, got: have >= need }));
  }
  function gcSync() {
    const G = window.GC; if (!G || !G.on || tester()) return;
    achList().forEach((a) => { if (a.got) G.achieve(a.id); });
    const s = load(), n = NLV();
    G.score("lt_stars", starTotal(s)); G.score("lt_drawers", s.done.filter((i) => i < n).length);
  }
  const say = (n) => { try { window.sfx && sfx(n); } catch (e) {} };
  const haptic = (n) => { try { window.buzz && buzz(n); } catch (e) {} };

  // ---------- DOM ----------
  let root, cv, ctx, card, hud = {}, dpr = 1, scale = 1, viewW = 400;
  function build() {
    if (root) return;
    root = document.createElement("div");
    root.id = "ltbox";
    root.className = "hidden";
    root.innerHTML =
      '<canvas id="ltc"></canvas>' +
      '<div class="lthud"><span class="lthp" id="ltHp"></span><span class="ltname" id="ltName"></span><span class="ltcoin"><img src="lt/coin.webp" alt="">×<b id="ltCoins">0</b></span><span class="ltcoin ltstar"><img src="lt/star.webp" alt="">×<b id="ltStars">0/5</b></span><button id="ltPause" aria-label="Pause">II</button></div>' +
      '<div class="ltpow" id="ltPow"></div><div class="ltbag" id="ltBag"></div><div class="ltboss" id="ltBoss"></div>' +
      '<div class="ltmsg" id="ltMsg"></div>' +
      '<div class="ltpad"><button class="ltl" data-k="L" aria-label="Move left">◀</button><button class="ltr" data-k="R" aria-label="Move right">▶</button><button class="lta" data-k="A" aria-label="Use power"><img alt=""><span>THROW</span></button><button class="ltj" data-k="J" aria-label="Jump">JUMP</button>' +
      '<div class="hmpad"><div class="hmdp" aria-label="D-pad"><i class="u">▲</i><i class="l">◀</i><i class="r">▶</i><i class="d">▼</i></div><div class="hmbt">' +
      '<button class="hmG" data-k="G" aria-label="Impact gun"><b>GUN</b></button><button class="hmS" data-k="S" aria-label="Special"><b>SPECIAL</b></button><button class="hmB" data-k="B" aria-label="Block"><b>BLOCK</b></button>' +
      '<button class="hmP" data-k="P" aria-label="Punch"><b>PUNCH</b></button><button class="hmK" data-k="K" aria-label="Kick"><b>KICK</b></button><button class="hmJ" data-k="J" aria-label="Jump"><b>JUMP</b></button></div></div></div>' +
      '<div class="ltcard hidden" id="ltCard"></div>';
    document.body.append(root);
    cv = root.querySelector("#ltc"); ctx = cv.getContext("2d"); window.PressArt?.bind(ctx); card = root.querySelector("#ltCard");
    ["Hp", "Name", "Coins", "Stars", "Pow", "Msg"].forEach((k) => (hud[k] = root.querySelector("#lt" + k)));
    root.querySelector("#ltPause").onclick = () => pauseMenu();
    // Touch: every finger is tracked by where it is right now, so sliding a thumb from ◀ to ▶
    // switches direction, and lifting any finger can never leave a direction stuck on.
    const pad = root.querySelector(".ltpad"), btns = [...pad.querySelectorAll("button")];
    const dp = pad.querySelector(".hmdp"), dpi = [...dp.querySelectorAll("i")];
    const zoneAt = (x, y) => {
      for (const b of btns) { if (b.offsetParent === null) continue; const r = b.getBoundingClientRect(), m = b.closest(".hmbt") ? 4 : 8, my = b.closest(".hmbt") ? 4 : 30; if (x >= r.left - m && x <= r.right + m && y >= r.top - my && y <= r.bottom + my) return b.dataset.k; }
      return null;
    };
    // D-pad: direction from the centre, so diagonals (up-right for an uppercut on the move, down-left...) work
    const dpAt = (x, y, held) => {
      if (dp.offsetParent === null) return false;
      const r = dp.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2, dx = x - cx, dy = y - cy;
      if (Math.hypot(dx, dy) > R + 18) return false;
      if (Math.hypot(dx, dy) < R * 0.18) return true;
      const a = Math.atan2(dy, dx) * 180 / Math.PI; // 8 slices
      if (a > -67.5 && a < 67.5) held.R = true; if (a > 112.5 || a < -112.5) held.L = true;
      // up jumps and down crouches (which stops him), so they need a clear press: 50 degree wedges
      if (a > 65 && a < 115) held.D = true; if (a < -65 && a > -115) held.U = true;
      return true;
    };
    const ALLK = ["L", "R", "J", "A", "U", "D", "P", "K", "G", "S", "B"];
    const syncTouches = (e) => {
      e.preventDefault();
      const held = {}; ALLK.forEach((k) => (held[k] = false));
      for (const tch of e.touches) { if (dpAt(tch.clientX, tch.clientY, held)) continue; const k = zoneAt(tch.clientX, tch.clientY); if (k) held[k] = true; }
      if (held.U && hmOn()) held.J = true; // up on the D-pad jumps too
      for (const k of ALLK) if (held[k] !== key[k]) press(k, held[k]);
      btns.forEach((b) => b.classList.toggle("on", held[b.dataset.k]));
      dpi.forEach((i) => i.classList.toggle("on", held[i.className.charAt(0).toUpperCase()]));
    };
    ["touchstart", "touchmove", "touchend", "touchcancel"].forEach((ev) => pad.addEventListener(ev, syncTouches, { passive: false }));
    // mouse (simulator / desktop)
    for (const b of btns) {
      const k = b.dataset.k;
      b.addEventListener("mousedown", (e) => { e.preventDefault(); press(k, true); b.classList.add("on"); });
      const up = () => { if (key[k]) { press(k, false); b.classList.remove("on"); } };
      b.addEventListener("mouseup", up); b.addEventListener("mouseleave", up);
    }
    window.addEventListener("blur", () => { for (const k in key) key[k] = false; btns.forEach((b) => b.classList.remove("on")); dpi.forEach((i) => i.classList.remove("on")); });
    const HMKEYS = { ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R", ArrowUp: "U", KeyW: "U", ArrowDown: "D", KeyS: "D", Space: "J", KeyZ: "J", KeyX: "P", KeyJ: "P", KeyC: "K", KeyK: "K", KeyV: "G", KeyL: "G", KeyF: "S", KeyI: "S", ShiftLeft: "B", KeyO: "B" };
    window.addEventListener("keydown", (e) => {
      if (!open) return;
      const k = (hmOn() ? HMKEYS : { ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R", Space: "J", ArrowUp: "J", KeyW: "J", KeyZ: "J", KeyX: "A", ArrowDown: "A", KeyF: "A" })[e.code];
      if (k) { e.preventDefault(); if (!e.repeat) { press(k, true); if (k === "U" && hmOn()) press("J", true); } }
      if (e.code === "Escape" || e.code === "KeyP") pauseMenu();
    });
    window.addEventListener("keyup", (e) => {
      const k = (hmOn() ? HMKEYS : { ArrowLeft: "L", KeyA: "L", ArrowRight: "R", KeyD: "R", Space: "J", ArrowUp: "J", KeyW: "J", KeyZ: "J", KeyX: "A", ArrowDown: "A", KeyF: "A" })[e.code];
      if (k) { press(k, false); if (k === "U" && hmOn()) press("J", false); }
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden && open && mode === "play") pauseMenu(); });
    window.addEventListener("resize", fit);
  }
  function fit() {
    if (!cv) return;
    dpr = Math.min(3, window.devicePixelRatio || 1);
    // a wide-ish window onto the level: never taller than 1.15x its width, so you can see what's coming
    const wrap = cv.parentElement.getBoundingClientRect(), edp = root.classList.contains("editing") && document.getElementById("ltePanel"), pad = (edp || root.querySelector(".ltpad")).getBoundingClientRect().height;
    const avail = wrap.height - pad - (edp ? cv.getBoundingClientRect().top - wrap.top + 8 : 56); // the editor counts the notch too
    cv.style.height = Math.max(200, Math.min(avail, wrap.width * 1.6)) + "px";
    const r = cv.getBoundingClientRect();
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    // always show about 11.5 tiles across; any extra height becomes headroom above the level
    scale = Math.min(cv.height / (ROWS * T), cv.width / (11.5 * T));
    viewW = cv.width / scale;
  }

  // ---------- input ----------
  const key = { L: false, R: false, J: false, A: false, U: false, D: false, P: false, K: false, G: false, S: false, B: false };
  let jumpBuf = 0;
  function press(k, d) {
    if (k === "J" && d && !key.J) jumpBuf = 0.12;
    if (k === "A" && d && !key.A) action();
    if (d && !key[k] && "PKGS".includes(k) && hmOn()) hmPress(k);
    key[k] = d;
    if (d) { try { window.audioReady && audioReady(); } catch (e) {} }
  }

  // ---------- world ----------
  let open = false, mode = "menu", lvI = 0, grid, W, ents, movers, pl, cam, cp, t, timeScale = 1, raf = 0, last = 0, acc = 0;
  let coinsRun = 0, hp = 3, maxHp = 3, shakeT = 0, pow, msgT = 0, fx, drawerT = 0, chase = null, clearInfo = null, bgImg;
  const cell = (cx, cy) => (cy < 0 || cx < 0 || cx >= W ? (cx < 0 || cx >= W ? "#" : ".") : cy >= ROWS ? "." : grid[cy][cx]);
  const isSolid = (ch) => SOLID.includes(ch);

  function startLevel(i, fromCheckpoint, roomRows) {
    const L = window.LT_LEVELS[i];
    lvI = i;
    if (!roomRows) maxHp = baseHp(i); // custom levels can set 1-3 hearts; DEFENSE upgrades add hearts in the real drawers
    grid = (roomRows || L.rows).map((r) => r.split(""));
    W = grid[0].length;
    ents = []; movers = []; fx = [];
    const ext = {};
    if (!roomRows) for (const [x, y, kw] of (L.ext || [])) ext[x + "," + y] = kw;
    let start = { x: 2, y: 10 };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < W; x++) {
      const ch = grid[y][x], kw = ext[x + "," + y] || {}, cx = x * T + T / 2, by = (y + 1) * T;
      const e = (o) => ents.push(Object.assign({ x0: cx, y0: by, x: cx, y: by, alive: true, ph: (x * 0.37) % 1 }, o));
      switch (ch) {
        case "@": start = { x, y }; grid[y][x] = "."; break;
        case "o": e({ k: "coin", w: 26, h: 26, y: by - 11 }); grid[y][x] = "."; break;
        case "P": e({ k: "pan", w: 40, h: 18, hurt: 1 }); grid[y][x] = "."; break;
        case "T": e({ k: "tire", w: 34, h: 34, vx: -80, walker: 1, stomp: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "J": e({ k: "jack", w: 44, h: 30, vx: -70, walker: 1, edge: 1, stomp: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "K": e({ k: "creeper", w: 46, h: 20, vx: -140, walker: 1, edge: 1, stomp: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "k": e({ k: "toolcart", w: 52, h: 52, vx: -60, walker: 1, edge: 1, bounce: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "p": e({ k: "piston", w: 30, h: 60, hurt: 1 }); grid[y][x] = "."; break;
        case "g": e({ k: "gear", w: 40, h: 40, y: by - 4, hurt: 1, round: 1 }); grid[y][x] = "."; break;
        case "c": e({ k: "chain", w: 46, h: 38, len: (kw.len || 3) * T, ph: kw.phase || 0, ax: cx, ay: y * T, hurt: 1 }); grid[y][x] = "."; break;
        case "f": e({ k: "drop", w: 26, h: 26, col: cx, ph: (x * 0.23) % 1, hurt: 1 }); grid[y][x] = "."; break;
        case "!": e({ k: "check", w: 30, h: 60, on: false }); grid[y][x] = "."; break;
        case "X": e({ k: "exit", w: 96, h: 96, x: x * T + T, y: by }); grid[y][x] = "."; break;
        case "W": e({ k: "chaseOn", w: 20, h: 600 }); grid[y][x] = "."; break;
        case "w": e({ k: "chaseOff", w: 20, h: 600 }); grid[y][x] = "."; break;
        case "Z": e({ k: "spring", w: 44, h: 26 }); grid[y][x] = "."; break;
        case "n": e({ k: "crusher", x: cx + T / 2, x0: cx + T / 2, w: 2 * T - 14, h: 28, top: by - 5.2 * T, up: by - 2.7 * T, y: by - 2.7 * T, hurt: 1, ph: (x * 0.29) % 1 }); grid[y][x] = "."; break;
        case "e": e({ k: "zap", w: T, h: 16, hurt: 1, ph: (x % 3) * 0.33 }); grid[y][x] = "."; break;
        case "b": e({ k: "nut", w: 34, h: 30, y: by - T / 2 + 15, cy: by - T / 2, vx: -70, fly: 1, stomp: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "h": e({ k: "drone", w: 46, h: 40, y: by - T / 2 + 20, cy: by - T / 2, vx: -90, fly: 1, stomp: 1, hurt: 1 }); grid[y][x] = "."; break;
        case "v": e({ k: "diver", w: 26, h: 44, y: by, hy: by, st: "hover", hurt: 1 }); grid[y][x] = "."; break;
        case "B": e(Object.assign({ k: "boss", st: "wait", hp: kw.hp || 3, max: kw.hp || 3, spd: kw.spd || 1, kind: kw.boss || "walker", name: kw.name || "BOSS", w: 78, h: 78, vx: 0, vy: 0, face: -1, tt: 0, hurt: 1 }, kw.boss === "flyer" || kw.boss === "magnet" ? { y: 4 * T, hy: 4 * T, gy: by, w: 92, h: 70 } : kw.boss === "gunner" ? { gy: by, w: 92, h: 116 } : kw.boss === "stomper" ? { gy: by, w: 110, h: 140 } : kw.boss === "kraken" ? { gy: by, w: 120, h: 120 } : kw.boss === "serpent" ? { gy: by, w: 110, h: 110 } : kw.boss === "vac" ? { gy: by, w: 110, h: 130 } : { gy: by })); grid[y][x] = "."; break;
        case "L": movers.push({ k: "lift", x: x * T, y: by - 12, x0: x * T, y0: by - 12, w: 2 * T, dy: (kw.dy || 3) * T, dx: 0, sp: kw.speed || 60, ph: kw.phase || 0, vx: 0, vy: 0 }); grid[y][x] = "."; break;
        case "M": movers.push({ k: "plat", x: x * T, y: by - 12, x0: x * T, y0: by - 12, w: 2 * T, dx: (kw.dx || 3) * T, dy: 0, sp: kw.speed || 60, ph: kw.phase || 0, vx: 0, vy: 0 }); grid[y][x] = "."; break;
        case "U": ext[x + "," + y] = kw; break;
        case "*": e({ k: "star", w: 34, h: 34, y: by - 7, sid: x + "," + y }); grid[y][x] = "."; break;
        case "Y": e({ k: "warp", w: 60, h: 60 }); grid[y][x] = "."; break;
        case "y": e({ k: "warpback", w: 60, h: 60 }); grid[y][x] = "."; break;
        case "Q": e({ k: "gchest", w: 56, h: 50 }); grid[y][x] = "."; break;
        // the bad-guy crew
        case "r": e({ k: "sbolt", w: 38, h: 52, vx: -70, walker: 1, edge: 1, stomp: 1, hurt: 1, crew: 1 }); grid[y][x] = "."; break;
        case "m": e({ k: "rwrench", w: 40, h: 62, vx: -50, walker: 1, edge: 1, stomp: 1, hurt: 1, crew: 1 }); grid[y][x] = "."; break;
        case "j": e({ k: "ninja", w: 36, h: 46, vx: -80, walker: 1, edge: 1, stomp: 1, hurt: 1, crew: 1 }); grid[y][x] = "."; break;
        case "G": e({ k: "igun", w: 40, h: 56, vx: -40, walker: 1, edge: 1, stomp: 1, hurt: 1, crew: 1 }); grid[y][x] = "."; break;
        case "V": e({ k: "hidewarp", w: 60, h: 60, to: kw.to }); grid[y][x] = "."; break;
      }
    }
    crumbles = []; boss = ents.find((e) => e.k === "boss") || null; arena = null;
    if (boss) { boss.home = { x: boss.x, y: boss.y }; arena = { l: boss.x - 6 * T - T / 2, r: boss.x + 6 * T + T / 2, on: false, done: false }; }
    if (boss && !roomRows && mechSet && mechSet.has(i)) {
      boss.hp += 1; boss.max += 1; boss.spd *= 1.1; boss.mechFight = true;
      const mx = arena.l - 2.5 * T, col = Math.floor(mx / T);
      let gy = -1; for (let cy = 2; cy < ROWS; cy++) { const ch = cell(col, cy); if (isSolid(ch) || SEMI.includes(ch)) { if (cell(col, cy - 1) === "." && cell(col, cy - 2) === ".") { gy = cy; } break; } }
      if (gy > 0) ents.push({ k: "mechpu", x: mx, y: gy * T, x0: mx, y0: gy * T, w: 60, h: 80, alive: true });
    }
    const tag = roomRows ? "r" : "";
    if (L.espd && !roomRows) for (const e of ents) if (e.vx && e.k !== "boss") e.vx *= L.espd; // faster bad guys on hard custom levels
    for (const e of ents) if (e.k === "coin" && collected.has(tag + i + ":" + Math.round(e.x0) + ":" + Math.round(e.y0))) e.alive = false;
    const sv = load(), got = (sv.stars && sv.stars[i]) || [];
    for (const e of ents) if (e.k === "star" && got.includes(e.sid)) e.ghost = 1;   // already found: shows faded, still worth nothing
    for (const e of ents) if (e.k === "gchest" && collected.has("chest" + i)) e.open = 1;
    blockKw = ext;
    if(L.valley&&!roomRows)for(let b=0;b<6;b++)for(const off of [9,25,44,65]){
      const col=b*80+off;if(col>=W-8)continue;let row=11;
      while(row<ROWS&&!isSolid(cell(col,row)))row++;
      if(row>=ROWS||isSolid(cell(col,row-1))||isSolid(cell(col,row-2)))continue;
      const x=(col+.5)*T,y=row*T;
      ents.push({k:"valleyFoe",hp:2,kind:b,x,y,x0:x,y0:y,w:b===5?52:40,h:b===5?55:40,vx:-65,walker:1,edge:1,stomp:1,hurt:1,alive:true,ph:off*.1});
    }
    startPos = { x: start.x * T + T / 2, y: (start.y + 1) * T };
    if (!fromCheckpoint) cp = Object.assign({}, startPos);
    spawnPlayer();
    tipsSeen = new Set();
    hud.Name.textContent = roomRows ? "SECRET ROOM" : L.train ? "TRAINING DRAWER" : L.valley ? L.name : L.custom ? "CUSTOM · " + (L.name || "MY LEVEL") : L.hidden ? "HIDEOUT · " + L.name : "DRAWER " + (i + 1) + " · " + L.name;
    bgImg = img(roomRows ? (window.PressArt ? "secret.webp" : "room-bg") : BG[L.bg] || "bg-garage.jpg");
    BL = L.bg === "backlot" && !roomRows;
    inRoom = !!roomRows; starHud(); bagHud();
    timeScale = 1; chase = null; t = 0;
  }
  let zoom = 1, inRoom = false, stash = null, BL = false; // BL: Back Lot art set
  function starHud() {
    if (!hud.Stars) return;
    const sp = hud.Stars.parentNode; if (sp) sp.style.display = window.LT_LEVELS[lvI] && (window.LT_LEVELS[lvI].custom || window.LT_LEVELS[lvI].train) ? "none" : ""; // custom levels have no stars
    const s = load(), n = ((s.stars && s.stars[lvI]) || []).length;
    hud.Stars.textContent = n + "/5";
  }
  function grabStar(e) {
    e.alive = false; fx.push({ k: "spark", x: e.x, y: e.y - 17, t: 0.45 });
    if (!inRoom) run.stars.add(e.sid);
    if (e.ghost) { say("coin"); return; }
    const s = load(); s.stars = s.stars || {}; const a = (s.stars[lvI] = s.stars[lvI] || []);
    if (!a.includes(e.sid)) a.push(e.sid);
    const tot = starTotal(s), due = Math.floor(tot / STAR_STEP);
    let paid = 0;
    if (due > (s.starPaid || 0)) { paid = (due - (s.starPaid || 0)) * STAR_PAY * (evt() === "stars" ? 2 : 1); s.starPaid = due; }
    store(s); gcSync();
    say("star"); haptic("success"); starHud();
    if (paid) {
      try { totalCoins += paid; localStorage.setItem("tenmm-coins", totalCoins); const cc = document.getElementById("coinsCount"); if (cc) cc.textContent = totalCoins; } catch (x) {}
      toast("★ " + tot + " STARS! +" + paid + " COINS to your wallet");
    } else toast(a.length === 5 ? "ALL 5 STARS IN THIS DRAWER!" : "★ STAR " + a.length + "/5 · " + (STAR_STEP - (tot % STAR_STEP)) + " more for " + STAR_PAY + " coins");
  }
  // ---- secret rooms: a blue toolbox drops you underground; the box at the far end brings you back ----
  function enterRoom(e) {
    stash = { grid, W, ents, movers, crumbles, boss, arena, blockKw, startPos, cp, chase, back: { x: e.x + T * 1.5, y: e.y } };
    const L = window.LT_LEVELS[lvI], keep = { hp, pow };
    startLevel(lvI, false, L.room);
    hp = keep.hp; pow = keep.pow;
    mode = "intro"; drawerT = 0; say("power"); haptic("success"); toast("SECRET ROOM!");
    const s = load(); if (!s.rooms.includes(lvI)) { s.rooms.push(lvI); store(s); gcSync(); }
  }
  // red toolbox: a hidden hideout level full of bad guys. Finding it unlocks it on the map for good.
  let hideFrom = null;
  function enterHideout(e) {
    const s = load(); s.hide = s.hide || []; if (!s.hide.includes(e.to)) { s.hide.push(e.to); store(s); }
    hideFrom = lvI;
    // remember exactly where the drawer run was, so "BACK TO DRAWER" picks up at the red toolbox instead of the start
    hideSave = { lvI, grid, W, ents, movers, crumbles, boss, arena, blockKw, startPos, cp, chase, stash, inRoom, run, collected, coinsRun, hp, pow, back: { x: e.x + T * 1.5, y: e.y } };
    play(e.to); toast("HIDEOUT FOUND! Beat the gang!");
  }
  let hideSave = null;
  function resumeDrawer() {
    const S = hideSave; hideSave = null; hideFrom = null;
    play(S.lvI);
    ({ grid, W, ents, movers, crumbles, boss, arena, blockKw, startPos, cp, chase, stash, inRoom, run, collected, coinsRun } = S);
    hp = S.hp; pow = S.pow; fx = [];
    hud.Coins.textContent = coinsRun;
    const L = window.LT_LEVELS[lvI];
    hud.Name.textContent = inRoom ? "SECRET ROOM" : "DRAWER " + (lvI + 1) + " · " + L.name;
    pl.x = S.back.x; pl.y = S.back.y; pl.vx = 0; pl.vy = -300; pl.ground = false; pl.on = null; pl.inv = 1.5;
    cam = Math.max(0, Math.min(W * T - VW(), pl.x - VW() * 0.35));
    mode = "play"; last = performance.now();
    toast("Back in Drawer " + (lvI + 1) + " - keep going!");
  }
  function leaveRoom() {
    if (!stash) return;
    if(window.PressArt){msgT=0;hud.Msg.classList.remove("on");}
    const keep = { hp, pow }, S = stash; stash = null;
    ({ grid, W, ents, movers, crumbles, boss, arena, blockKw, startPos, cp, chase } = S);
    inRoom = false;
    const L = window.LT_LEVELS[lvI];
    hud.Name.textContent = "DRAWER " + (lvI + 1) + " · " + L.name;
    pl.x = S.back.x; pl.y = S.back.y; pl.vx = 0; pl.vy = -300; pl.ground = false; pl.on = null; pl.inv = 1.2;
    hp = keep.hp; pow = keep.pow; fx = [];
    cam = Math.max(0, Math.min(W * T - VW(), pl.x - VW() * 0.35));
    mode = "play"; say("warp"); haptic("medium");
    if (pow.torqueBank) { pow.torqueBank = 0; givePower("torque"); }
  }
  const VW = () => viewW / zoom;
  let tipsSeen = new Set(); // training drawer tips already shown this run
  let hitStop = 0; // a split-second freeze on big hits, so they land with weight
  let blockKw = {}, collected = new Set(), startPos = { x: 0, y: 0 }, crumbles = [], arena = null, boss = null;
  function crumble(cx, cy) {
    if (crumbles.some((c) => c.cx === cx && c.cy === cy)) return;
    // a whole run of crumbling tiles goes together
    let a = cx, b = cx;
    while (cell(a - 1, cy) === "q") a--;
    while (cell(b + 1, cy) === "q") b++;
    for (let x = a; x <= b; x++) if (!crumbles.some((c) => c.cx === x && c.cy === cy)) crumbles.push({ cx: x, cy, t: 0.55, back: 0 });
  }
  function stepCrumbles(dt) {
    for (const c of crumbles) {
      if (c.t > 0) { c.t -= dt; if (c.t <= 0) { grid[c.cy][c.cx] = "."; c.back = 3.2; puff(c.cx * T + T / 2, c.cy * T + 10, 3, "#b8a07a"); } }
      else if (c.back > 0) {
        c.back -= dt;
        if (c.back <= 0) {
          const inside = pl.x + PW / 2 > c.cx * T && pl.x - PW / 2 < (c.cx + 1) * T && pl.y > c.cy * T && pl.y - PH < (c.cy + 1) * T;
          if (inside) c.back = 0.3; else { grid[c.cy][c.cx] = "q"; c.done = 1; }
        }
      }
    }
    crumbles = crumbles.filter((c) => !c.done);
  }
  function spawnPlayer() {
    pl = { x: cp.x, y: cp.y, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, jumps: 0, held: false, inv: 1.0, hitT: 0, landT: 0, djT: 0, anim: 0, on: null };
    hmReset();
    zoom = 1;
    cam = Math.max(0, Math.min(W * T - viewW, pl.x - viewW * 0.35));
    hp = maxHp;
    if (ents && arena && !arena.done) for (const e of ents) if (e.k === "mechpu") e.alive = true;
    pow = { speed: 0, slow: 0, magnet: 0, spring: 0, torque: 0, wrench: 0, pound: 0, air: 0, lucky: 0, mech: 0, shield: pow && pow.shield ? 1 : 0, torqueBank: pow && pow.torqueBank ? 1 : 0 };
  }

  // ---------- physics ----------
  function overlapSolid(x, y) { // player box with feet at y
    const x0 = Math.floor((x - PW / 2) / T), x1 = Math.floor((x + PW / 2 - 0.01) / T);
    const y0 = Math.floor((y - PH) / T), y1 = Math.floor((y - 0.01) / T);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (isSolid(cell(cx, cy))) return { cx, cy };
    return null;
  }
  function stepPlayer(dt) {
    const sp = pow.speed > 0 ? 1.35 : 1, lock = hmLocked(), dir = lock ? 0 : (key.R ? 1 : 0) - (key.L ? 1 : 0);
    if (lock && hm.block && (key.R || key.L)) pl.face = key.R ? 1 : -1; // turn to face what you're blocking
    const maxv = P.MAXV * sp * (1 + 0.04 * upLv("speed"));
    if (dir) {
      pl.face = dir;
      const a = (pl.ground ? P.ACC * (pl.wasSlick ? 0.35 : 1) : P.ACC_AIR) * sp * (Math.sign(pl.vx) === -dir ? (pl.wasSlick ? 1 : 1.6) : 1);
      pl.vx += dir * a * dt;
      if (Math.abs(pl.vx) > maxv) pl.vx = Math.sign(pl.vx) * Math.max(maxv, Math.abs(pl.vx) - P.FRIC * dt);
    } else if (pl.ground) {
      const f = P.FRIC * (pl.wasSlick ? 0.12 : 1) * dt;
      pl.vx = Math.abs(pl.vx) <= f ? 0 : pl.vx - Math.sign(pl.vx) * f;
    } else pl.vx *= 1 - 0.8 * dt;
    // conveyors push whatever stands on them
    if (pl.ground && pl.belt) pl.x += pl.belt * 95 * dt;
    // jump: buffer + coyote time, double jump in the air
    jumpBuf -= dt; pl.coyote -= dt;
    const jm = pow.spring > 0 ? 1.22 : 1;
    if (jumpBuf > 0 && !(hm && hm.mv && hmOn() && (pl.ground || hm.mv === "hammer"))) {
      if (pl.ground || pl.coyote > 0) { pl.vy = -P.JUMP * jm; pl.ground = false; pl.coyote = 0; pl.jumps = 1; pl.held = true; jumpBuf = 0; say("jump"); pl.on = null; pl.sq = -0.7; dust(pl.x, pl.y, 2); }
      else if (pl.jumps < (!hmChar && upLv("special") >= 5 ? 3 : 2)) { pl.vy = -P.DJUMP * jm * (hmChar ? 1 : 1 + 0.04 * upLv("special")); pl.jumps = Math.max(2, pl.jumps + 1); pl.held = true; jumpBuf = 0; pl.djT = 0.4; say("flap"); puff(pl.x, pl.y, 6, "#ffffff"); }
    }
    if (!key.J) pl.held = false;
    const g = pl.held && pl.vy < 0 ? P.G_HOLD : P.G;
    pl.vy = Math.min(P.MAXFALL, pl.vy + g * dt);
    pl.gliding = pow.air > 0 && key.J && pl.vy > 0 && !pl.pounding && !pl.ground;
    if (pl.gliding) pl.vy = Math.min(pl.vy, 130);
    if (pl.pounding) { pl.vy = 1150; pl.vx = 0; }
    // ride movers (and step off when you walk past the edge)
    if (pl.on) {
      pl.x += pl.on.vx * dt; pl.y = pl.on.y;
      if (pl.x + PW / 2 < pl.on.x + 4 || pl.x - PW / 2 > pl.on.x + pl.on.w - 4) pl.on = null;
    }
    // horizontal move + walls
    let nx = pl.x + pl.vx * dt;
    const hitX = overlapSolid(nx, pl.y);
    if (hitX) {
      nx = pl.vx > 0 ? hitX.cx * T - PW / 2 : (hitX.cx + 1) * T + PW / 2;
      pl.vx = 0;
    }
    pl.x = Math.max(PW / 2, Math.min(W * T - PW / 2, nx));
    // vertical
    const wasGround = pl.ground, oldY = pl.y;
    let ny = pl.y + pl.vy * dt;
    pl.ground = false; pl.belt = 0; pl.slick = false;
    if (pl.on && pl.vy >= 0) { ny = pl.on.y; pl.ground = true; pl.vy = 0; }
    else pl.on = null;
    if (!pl.ground) {
      if (pl.vy < 0) {
        const x0 = Math.floor((pl.x - PW / 2 + 2) / T), x1 = Math.floor((pl.x + PW / 2 - 2) / T), cy = Math.floor((ny - PH) / T);
        for (let cx = x0; cx <= x1; cx++) {
          const ch = cell(cx, cy);
          if (isSolid(ch) || ch === "H") { ny = (cy + 1) * T + PH; pl.vy = 0; bonk(cx, cy, ch); break; }
        }
      } else {
        let top = null;
        const x0 = Math.floor((pl.x - PW / 2 + 1) / T), x1 = Math.floor((pl.x + PW / 2 - 1) / T);
        for (let cy = Math.floor(oldY / T); cy <= Math.floor(ny / T); cy++) {
          for (let cx = x0; cx <= x1; cx++) {
            const ch = cell(cx, cy), y = cy * T;
            if ((isSolid(ch) || SEMI.includes(ch)) && y >= oldY - 0.5 && y <= ny && (top === null || y < top)) { top = y; pl.belt = ch === ">" ? 1 : ch === "<" ? -1 : pl.belt; pl.slick = ch === "i"; if (ch === "q") crumble(cx, cy); }
          }
          if (top !== null) break;
        }
        for (const m of movers) {
          if (pl.x + PW / 2 > m.x + 4 && pl.x - PW / 2 < m.x + m.w - 4 && m.y >= oldY - 1 - Math.max(0, -m.vy * dt) && m.y <= ny + Math.max(0, -m.vy * dt) + 1 && (top === null || m.y < top)) { top = m.y; pl.on = m; }
        }
        if (top !== null) {
          ny = top; const fallV = pl.vy; pl.vy = 0; pl.ground = true;
          if (!wasGround) { pl.landT = 0.14; pl.sq = Math.min(1, Math.max(0, fallV) / 850); if (fallV > 380) dust(pl.x, ny, 2 + Math.round(fallV / 300)); else if (pl.jumps) puff(pl.x, ny, 4, "#d8dde4"); if (pl.pounding) { pl.y = ny; poundImpact(); } if (pl.hmDrop) { pl.y = ny; hmLand(); } }
          pl.jumps = 0;
        }
      }
    }
    pl.y = ny;
    if (pl.ground) pl.wasSlick = pl.slick; 
    // arena walls: once the boss fight starts you can't walk back out
    if (arena && arena.on) {
      if (pl.x - PW / 2 < arena.l) { pl.x = arena.l + PW / 2; pl.vx = Math.max(0, pl.vx); }
      if (pl.x + PW / 2 > arena.r) { pl.x = arena.r - PW / 2; pl.vx = Math.min(0, pl.vx); }
    }
    // the head can still be inside a block after riding a lift up: push out
    const stuck = overlapSolid(pl.x, pl.y);
    if (stuck && !pl.on) pl.y = stuck.cy * T;
    if (wasGround && !pl.ground && pl.vy >= 0) pl.coyote = 0.08;
    if (pl.ground) pl.jumps = 0;
    if (pl.y > ROWS * T + 80) die("pit");
  }
  function bonk(cx, cy, ch) {
    if (ch === "?") { grid[cy][cx] = "S"; addCoin(cx * T + T / 2, cy * T - 20, true); fx.push({ k: "bump", cx, cy, t: 0.15 }); say("bump"); }
    else if (ch === "U") {
      grid[cy][cx] = "S"; fx.push({ k: "bump", cx, cy, t: 0.15 }); say("power");
      const kind = (blockKw[cx + "," + cy] || {}).pu || "shield";
      ents.push({ k: "pu", pu: kind, x: cx * T + T / 2, y: cy * T, x0: 0, y0: 0, w: 34, h: 34, alive: true, rise: 0 });
    } else if (ch === "C") {
      grid[cy][cx] = "."; say("crate"); haptic("light");
      for (let i = 0; i < 6; i++) fx.push({ k: "chip", x: cx * T + T / 2, y: cy * T + T / 2, vx: (Math.random() - 0.5) * 360, vy: -200 - Math.random() * 260, t: 0.9, c: i % 2 ? "#e39a2c" : "#a5641a" });
      if ((cx * 7 + cy * 3) % 3 === 0) addCoin(cx * T + T / 2, cy * T, true);
    } else if (ch === "H") { grid[cy][cx] = "S"; addCoin(cx * T + T / 2, cy * T - 20, true); fx.push({ k: "bump", cx, cy, t: 0.15 }); say("bump"); toast("Hidden block!"); }
    else fx.push({ k: "bump", cx, cy, t: 0.08 });
  }
  function gain(n) { coinsRun += n * (pow && pow.lucky > 0 ? 2 : 1); hud.Coins.textContent = coinsRun; }
  function addCoin(x, y, pop) {
    gain(1);
    if (pop) fx.push({ k: "coinpop", x, y, t: 0.5 });
    say("coin");
  }
  function hurt(src) {
    if (pl.inv > 0 || mode !== "play" || pow.torque > 0) return;
    if (hmOn() && hm) { if (hmBlocked(src)) return; hm.mv = null; hm.buf = null; pl.hmDrop = false; hmSnd("10,7", 0.7); }
    if (pow.mech > 0) {
      pow.mech--; pl.inv = 1.2; pl.hitT = 0.45; say("clank"); haptic("heavy"); shakeT = 0.2; hudKey = "";
      pl.vy = -300; pl.vx = (pl.x < (src ? src.x : pl.x) ? -1 : 1) * 180; pl.ground = false; pl.on = null;
      if (pow.mech === 0) { fx.push({ k: "mbreak", x: pl.x, y: pl.y, t: 0.8, f: pl.face }); toast("MECH BROKEN! Finish it the old way"); }
      else toast("Armor hit! " + pow.mech + " plate" + (pow.mech > 1 ? "s" : "") + " left");
      return;
    }
    if (pow.shield) { pow.shield = 0; pl.inv = 1.2; say("clank"); haptic("medium"); toast("Shield saved you! It's used up."); return; }
    for (const k of HITS) if (pow[k] > 0) { pow[k]--; if (!pow[k]) toast(PU[k][1].split("!")[0] + " is used up"); }
    run.hits++;
    hp--; pl.inv = 1.4 + 0.1 * upLv("defense"); pl.hitT = 0.45; say("hurt"); haptic("heavy");
    pl.vy = -420; pl.vx = (pl.x < (src ? src.x : pl.x) ? -1 : 1) * 220; pl.ground = false; pl.on = null;
    if (hp <= 0) die("hp");
  }
  function die(why) {
    if (mode !== "play") return;
    mode = "respawn"; drawerT = 0.9; say("miss"); haptic("heavy"); run.hits++;
    toast(why === "pit" ? "Down the service pit! Back to the checkpoint." : "Ouch! Back to the checkpoint.");
  }

  // ---------- entities ----------
  function stepEnts(dt) { valleyCalm=Math.max(0,valleyCalm-(dt));
    const hd = dt * timeScale; t += dt;
    for (const m of movers) {
      // ease back and forth over its range; one-way trip takes dist / speed seconds
      const ox = m.x, oy = m.y;
      m.mt = (m.mt || 0) + hd;
      const f = (1 - Math.cos(((m.mt * m.sp) / Math.max(m.dx, m.dy) + m.ph) * Math.PI)) / 2;
      m.x = m.x0 + m.dx * f; m.y = m.y0 - m.dy * f;
      m.vx = (m.x - ox) / dt; m.vy = (m.y - oy) / dt;
    }
    for (const e of ents) {
      if (!e.alive) continue;
      if (e.k === "wrench") { wrenchStep(e, hd); continue; }
      if (e.k === "hmp") { hmProjStep(e, hd); continue; }
      if(e.k==="valleyShot"){
        e.life-=hd;e.x+=e.vx*hd;e.y+=e.vy*hd;if(e.kind===2)e.vy+=420*hd;
        if(e.life<=0||e.chamber!==valleyChamber||isSolid(cell(Math.floor(e.x/T),Math.floor(e.y/T)))){e.alive=false;continue;}
        if(Math.abs(pl.x-e.x)<25&&Math.abs(pl.y-22-e.y)<29){hurt(e);e.alive=false;}continue;
      }
      if(e.k==="valleyFoe"&&!e.dead){
        if(Math.floor(e.x0/(80*T))!==valleyChamber)continue;
        if(valleyCalm>0){if(Math.abs(e.x-e.x0)>T*2)e.vx=Math.sign(e.x0-e.x)*65;continue;} // short breather after entering a chamber
        const d=pl.x-e.x,range=Math.abs(d);
        if(range<240&&range>24)e.vx=Math.sign(d)*(e.kind===0?135:e.kind===3?85:105);
        else if(Math.abs(e.x-e.x0)>T*4)e.vx=Math.sign(e.x0-e.x)*65;
        if(e.kind===3&&e.onG&&range<170&&Math.sin(t*3+e.ph)>.96)e.vy=-440;
        e.cool=Math.max(0,(e.cool??1.1)-hd);
        if([1,2,4,5].includes(e.kind)){
          if(e.wind>0){
            e.wind-=hd;e.vx=0;
            if(e.wind<=0){const dir=e.aim||1;
              if(e.kind===1){if(range<115&&Math.sign(d)===dir&&Math.abs(pl.y-e.y)<65)hurt(e);e.flash=.22;}
              else {const speed=e.kind===2?220:320;ents.push({k:"valleyShot",kind:e.kind,x:e.x+dir*23,y:e.y-24,vx:dir*speed,vy:e.kind===2?-135:0,w:18,h:18,alive:true,life:1.7,chamber:valleyChamber});}
              e.cool=e.kind===5?1.25:2.1;
            }
          }else if(e.cool<=0&&range<(e.kind===1?110:340)&&Math.abs(pl.y-e.y)<100){window.valleyEnemySound?.(e.kind,"attack");e.wind=.65;e.aim=Math.sign(d)||1;e.vx=0;}
          e.flash=Math.max(0,(e.flash||0)-hd);
        }
      }
      if (e.walker && !e.dead) {
        e.vy = Math.min(900, (e.vy || 0) + 2400 * hd);
        let nx = e.x + e.vx * hd;
        const front = Math.floor((nx + Math.sign(e.vx) * e.w / 2) / T), row = Math.floor((e.y - 4) / T);
        if (isSolid(cell(front, row)) || isSolid(cell(front, row - 1)) || (e.edge && e.onG && !isSolid(cell(front, Math.floor(e.y / T))) && !SEMI.includes(cell(front, Math.floor(e.y / T))))) { e.vx = -e.vx; nx = e.x; }
        e.x = nx;
        let ny = e.y + e.vy * hd; e.onG = false;
        const cx = Math.floor(e.x / T);
        for (let cy = Math.floor(e.y / T); cy <= Math.floor(ny / T); cy++) { const ch = cell(cx, cy); if ((isSolid(ch) || SEMI.includes(ch)) && cy * T >= e.y - 1) { ny = cy * T; e.vy = 0; e.onG = true; break; } }
        e.y = ny; e.rot = (e.rot || 0) + (e.vx * hd) / 17;
        if (e.y > ROWS * T + 100) e.alive = false;
      }
      if (e.crew && !e.dead) crewStep(e, hd);
      if (e.dead) { if (!e.kc) { e.kc = 1; run.kills++; } e.dead -= dt; e.y += 300 * dt; if (e.dead <= 0) e.alive = false; continue; }
      if (e.k === "piston") e.y = e.y0 - (0.5 - 0.5 * Math.cos((t * timeScale * 2.4 + e.ph * 6.28))) * 2.6 * T;
      if (e.k === "gear") { e.rot = (e.rot || 0) + 3 * hd; e.y = e.y0 - 4 + Math.sin(t * 2 + e.ph * 6) * 6; }
      if (e.k === "crusher") {
        const c = ((t * timeScale) / 2.8 + e.ph) % 1, fl = e.y0, up = e.up;
        e.warn = c > 0.5 && c < 0.66;
        e.y = c < 0.66 ? up : c < 0.7 ? up + (fl - up) * ((c - 0.66) / 0.04) : c < 0.82 ? fl : fl - (fl - up) * ((c - 0.82) / 0.18);
        if (c >= 0.7 && c < 0.72 && !e.thud) { e.thud = 1; if (Math.abs(e.x - pl.x) < 9 * T) { shakeT = Math.max(shakeT, 0.15); say("slam"); puff(e.x, fl, 6, "#c9b38a"); } }
        if (c < 0.7) e.thud = 0;
      }
      if (e.k === "chain") { e.ang = 0.95 * Math.sin(t * timeScale * 1.7 + e.ph * 6.28); e.x = e.ax + Math.sin(e.ang) * e.len; e.y = e.ay + Math.cos(e.ang) * e.len + e.h / 2; }
      if (e.k === "drop") {
        e.cyc = ((t * timeScale) / 2.4 + e.ph) % 1;
        if (e.cyc < 0.3) { e.falling = false; e.warn = e.cyc > 0.05; }
        else {
          if (!e.falling) { e.falling = true; e.y = -20; e.vy = 0; e.kind = ["screw", "nut", "filter"][Math.floor(Math.random() * 3)]; }
          e.vy += 1500 * hd; e.y += e.vy * hd;
          const ch = cell(Math.floor(e.col / T), Math.floor(e.y / T));
          if (isSolid(ch) || SEMI.includes(ch) || e.y > ROWS * T) { if (e.y < ROWS * T) puff(e.col, Math.floor(e.y / T) * T, 3, "#aaa"); e.falling = false; e.y = -200; }
        }
        e.x = e.col;
      }
      if (e.fly && !e.dead) {
        // flyers patrol back and forth, turning at walls or after a few tiles, bobbing as they go
        e.x += e.vx * hd;
        if (Math.abs(e.x - e.x0) > (e.k === "drone" ? 4 : 3) * T || isSolid(cell(Math.floor((e.x + Math.sign(e.vx) * e.w / 2) / T), Math.floor(e.cy / T)))) { e.vx = -e.vx; e.x += e.vx * hd * 2; }
        e.y = e.cy + e.h / 2 + Math.sin(t * (e.k === "nut" ? 4 : 2.2) + e.ph * 6) * (e.k === "nut" ? 26 : 10);
        e.rot = (e.rot || 0) + hd * 6;
      }
      if (e.k === "diver") {
        // hangs from the ceiling; drops when you walk under it, then winds back up
        if (e.st === "hover") { e.y = e.hy + Math.sin(t * 3 + e.ph * 6) * 4; if (Math.abs(pl.x - e.x) < 70 && pl.y > e.y && mode === "play") { e.st = "warn"; e.tt = 0.32; } }
        else if (e.st === "warn") { e.tt -= hd; e.shake = 1; if (e.tt <= 0) { e.st = "dive"; e.vy = 0; e.shake = 0; } }
        else if (e.st === "dive") {
          e.vy = Math.min(1100, (e.vy || 0) + 2600 * hd); const ny = e.y + e.vy * hd, cy = Math.floor(ny / T), ch = cell(Math.floor(e.x / T), cy);
          if (isSolid(ch) || SEMI.includes(ch) || ny > ROWS * T) { e.y = Math.min(ny, cy * T); e.st = "stuck"; e.tt = 0.7; puff(e.x, e.y, 5, "#ccc"); say("land"); } else e.y = ny;
        } else if (e.st === "stuck") { e.tt -= hd; if (e.tt <= 0) e.st = "up"; }
        else if (e.st === "up") { e.y -= 160 * hd; if (e.y <= e.hy) { e.y = e.hy; e.st = "hover"; } }
      }
      if (e.k === "zap") { e.cyc = ((t * timeScale) / 2.8 + e.ph) % 1; e.on = e.cyc > 0.55; e.warn = e.cyc > 0.42 && !e.on; }
      if (e.k === "bolt" && e.str) { e.x += e.vx * hd; e.life = (e.life || 2.2) - hd; e.spin = (e.spin || 0) + hd * 14; if (e.life <= 0 || isSolid(cell(Math.floor(e.x / T), Math.floor(e.y / T)))) { e.alive = false; puff(e.x, e.y, 4, "#ccc"); } }
      else if (e.k === "bolt" && e.pud) { e.life -= hd; if (e.life <= 0) e.alive = false; }
      else if (e.k === "bolt") { e.vy = Math.min(900, e.vy + 1400 * hd); e.y += e.vy * hd; e.x += (e.vx || 0) * hd; const ch = cell(Math.floor(e.x / T), Math.floor(e.y / T)); if (isSolid(ch) || e.y > ROWS * T) { e.alive = false; const fy = Math.floor(e.y / T) * T; puff(e.x, fy, 4, e.glob ? "#6dff5a" : "#7ad7ff"); if (e.glob && e.y <= ROWS * T) ents.push({ k: "bolt", pud: 1, x: e.x, y: fy, w: 52, h: 12, x0: 0, y0: 0, alive: true, hurt: 1, life: 2.4 }); } }
      if (e.k === "boss") { stepBoss(e, hd, dt); }
      if (e.k === "pu" && e.rise < 1) { e.rise = Math.min(1, e.rise + dt * 3); }
      if (e.k === "coin" && pow.magnet > 0) {
        const dx = pl.x - e.x, dy = pl.y - PH / 2 - (e.y - 13), d = Math.hypot(dx, dy);
        if (d < 190) { e.x += (dx / d) * 420 * dt; e.y += (dy / d) * 420 * dt; }
      }
      collide(e, dt);
    }
    if (chase) {
      // steady and beatable: it only speeds up to keep within ~60% of a screen behind you
      const target = pl.x - viewW * 0.6;
      chase.x += (120 + Math.max(0, target - chase.x) * 1.5) * dt * timeScale;
      if (chase.x + 70 > pl.x - PW / 2 && mode === "play") { toast("The magnet got you!"); chase.x = pl.x - 400; die("magnet"); }
    }
  }
  // ---------- the bad-guy crew ----------
  // Stripped Bolt charges, Rusty Wrench swings, Lug Nut Ninja leaps at you, Impact Gun fires bolts. All of them can be stomped.
  function crewStep(e, hd) {
    const dx = pl.x - e.x, dy = pl.y - e.y, dir = Math.sign(dx) || -1, sees = mode === "play" && Math.abs(dy) < 1.6 * T;
    e.cd = (e.cd || 0) - hd; e.tt = (e.tt || 0) - hd;
    const walk = { sbolt: 70, rwrench: 50, ninja: 80, igun: 40 }[e.k];
    if (e.k === "sbolt") {
      if (e.st === "wind") { e.vx = 0; e.shake = 1; if (e.tt <= 0) { e.st = "charge"; e.shake = 0; e.vx = e.face * 300; e.tt = 1.0; say("grab"); } }
      else if (e.st === "charge") { if (e.tt <= 0 || e.vx === 0) { e.st = null; e.vx = (Math.sign(e.vx) || e.face) * walk; e.cd = 2.2; } }
      else if (sees && e.cd <= 0 && Math.abs(dx) < 6 * T && Math.sign(dx) === Math.sign(e.vx)) { e.st = "wind"; e.face = dir; e.tt = 0.38; }
    } else if (e.k === "rwrench") {
      if (e.st === "wind") { e.vx = 0; e.shake = 1; if (e.tt <= 0) { e.st = "swing"; e.shake = 0; e.tt = 0.32; e.w = 104; say("slam"); } }
      else if (e.st === "swing") { if (e.tt <= 0) { e.st = null; e.w = 40; e.vx = e.face * walk; e.cd = 1.5; } }
      else if (sees && e.cd <= 0 && Math.abs(dx) < 2.3 * T) { e.st = "wind"; e.face = dir; e.tt = 0.45; }
    } else if (e.k === "ninja") {
      if (e.st === "leap") { e.air -= hd; if (e.air <= 0 && e.onG) { e.st = null; e.vx = (Math.sign(e.vx) || dir) * walk; e.cd = 1.8; } }
      else if (e.onG && e.cd <= 0 && mode === "play" && Math.abs(dy) < 3 * T && Math.abs(dx) < 6 * T) {
        e.st = "leap"; e.air = 0.15; e.face = dir; e.vy = -760; e.vx = Math.max(-340, Math.min(340, dx / 0.75)); e.onG = false; say("flap");
      }
    } else if (e.k === "igun") {
      if (e.st === "aim") { e.vx = 0; e.shake = 1; if (e.tt <= 0) {
          e.shake = 0; e.st = "fire"; e.tt = 0.3; say("shot"); puff(e.x + e.face * 34, e.y - 34, 4, "#fff");
          ents.push({ k: "bolt", str: 1, x: e.x + e.face * 34, y: e.y - 24, vx: e.face * 320, vy: 0, w: 28, h: 16, x0: 0, y0: 0, alive: true, hurt: 1, life: 2.4, art: "en-bullet" });
        } }
      else if (e.st === "fire") { if (e.tt <= 0) { e.st = null; e.vx = e.face * walk; e.cd = 2.6; } }
      else if (sees && e.cd <= 0 && Math.abs(dx) < 8 * T) { e.st = "aim"; e.face = dir; e.tt = 0.45; }
    }
    if (!e.st && e.vx) e.face = Math.sign(e.vx);
  }
  function box(e) {
    const y = e.k === "pu" ? e.y - e.rise * 34 : e.y;
    return { x0: e.x - e.w / 2, x1: e.x + e.w / 2, y0: y - e.h, y1: y };
  }
  function enemyDamage(e) {
    if(e.k==="valleyFoe"){
      if(e.hitUntil && performance.now()<e.hitUntil)return false;
      e.hp=(e.hp??2)-1; window.valleyEnemySound?.(e.kind,e.hp>0?"hit":"defeat");
      if(e.hp>0){e.hitUntil=performance.now()+450;e.flash=.45;e.wind=0;say("hit");impact(e.x,e.y-e.h/2,.08);return false;}
    }
    e.dead=.6;e.vx=0;gain(1);return true;
  }
  function collide(e, dt) {
    const b = box(e), px0 = pl.x - PW / 2, px1 = pl.x + PW / 2, py0 = pl.y - PH, py1 = pl.y;
    if (e.k === "drop" && !e.falling) return;
    if (e.k === "zap" && !e.on) return;
    if (e.k === "boss" && (e.st === "wait" || e.st === "dead")) return;
    if (e.k === "chaseOn") { if (pl.x > e.x && !chase && !e.used) { e.used = 1; chase = { x: cam - 120 }; toast("RUN! The giant magnet is coming!"); say("grab"); haptic("medium"); } return; }
    if (e.k === "chaseOff") { if (pl.x > e.x && chase) { chase = null; toast("You lost the magnet!"); say("win"); } return; }
    const shrink = e.round ? 6 : e.hurt ? 4 : 0;
    if (px1 < b.x0 + shrink || px0 > b.x1 - shrink || py1 < b.y0 + shrink || py0 > b.y1 - shrink) return;
    switch (e.k) {
      case "coin": e.alive = false; collected.add((inRoom ? "r" : "") + lvI + ":" + Math.round(e.x0) + ":" + Math.round(e.y0)); addCoin(e.x, e.y); fx.push({ k: "spark", x: e.x, y: e.y - 13, t: 0.3 }); return;
      case "pu": e.alive = false; givePower(e.pu); return;
      case "star": grabStar(e); return;
      case "mechpu": if (hmOn()) { e.alive = false; pow.shield = 1; say("power"); haptic("success"); hudKey = ""; toast("The Mechanic fights his own way: SHIELD instead!"); return; } if (pow.mech > 0) return; e.alive = false; pow.mech = 3; pow.wrench = pow.pound = 0; say("power"); haptic("success"); shakeT = 0.25; fx.push({ k: "mfx", x: pl.x, y: pl.y - 50, t: 0.4 }); toast("RATCHET MECH! Tap PUNCH to fight the boss head-on"); hudKey = ""; return;
      case "warp": if (mode === "play" && pl.ground && Math.abs(pl.x - e.x) < 18) { mode = "warp"; drawerT = 0; exitEnt = e; pl.vx = 0; say("warp"); } return;
      case "warpback": if (mode === "play" && Math.abs(pl.x - e.x) < 22) { mode = "warp"; drawerT = 0; exitEnt = e; pl.vx = 0; say("warp"); } return;
      case "hidewarp": if (mode === "play" && pl.ground && Math.abs(pl.x - e.x) < 18) { mode = "warp"; drawerT = 0; exitEnt = e; pl.vx = 0; say("warp"); } return;
      case "gchest": if (!e.open) { e.open = 1; collected.add("chest" + lvI); fx.push({ k: "spark", x: e.x, y: e.y - 40, t: 0.5 }); for (let k = 0; k < 20; k++) addCoin(e.x, e.y - 40, k % 4 === 0); pow.torqueBank = 1; say("power"); haptic("success"); toast("TORQUE STAR saved! It kicks in when you go back up"); } return;
      case "check": if (!e.on) { ents.forEach((o) => o.k === "check" && (o.on = false)); e.on = true; cp = { x: e.x, y: e.y }; toast("CHECKPOINT!"); say("win"); haptic("success"); } return;
      case "spring": if (pl.vy >= 0 && py1 - b.y0 < 26) { pl.vy = -P.SPRING * (key.J ? 1.1 : 1); pl.jumps = 1; pl.ground = false; pl.on = null; e.squash = 0.2; say("flap"); } return;
      case "exit": if (arena && !arena.done) return; if (mode === "play" && px1 > b.x0 + 26 && px0 < b.x1 - 26 && py1 > b.y0 + 30) enterDrawer(e); return;
    }
    // torque star: plow through anything that walks, flies or rolls (bosses just can't hurt you)
    if (pow.torque > 0) {
      if (e.k !== "boss" && (e.stomp || e.walker || e.fly || e.bounce) && !e.dead) { if (!enemyDamage(e)) return; say("stomp"); fx.push({ k: "spark", x: e.x, y: b.y0, t: 0.35 }); impact(e.x, b.y0, 0.05); return; }
      if (e.k === "boss" && pl.vy > 60 && py1 - b.y0 < 30 && e.inv <= 0 && bossStompable(e)) { bossHit(e); return; }
      return;
    }
    // hazards: stomp the stompable ones from above
    const fromAbove = pl.vy > 60 && py1 - b.y0 < (e.k === "boss" ? 30 : 20);
    if (e.k === "boss") {
      if (fromAbove && e.inv <= 0 && bossStompable(e)) { bossHit(e); return; }
      // stunned, dazed or overheated bosses don't hurt you
      if (e.st === "stun" || e.st === "dazed" || e.st === "hot" || e.inv > 0) { if (fromAbove) { pl.vy = -P.JUMP * 0.7; pl.jumps = 1; } return; }
      hurt(e); return;
    }
    if ((e.stomp || e.bounce) && fromAbove) {
      pl.vy = -P.JUMP * (key.J ? 0.95 : 0.7); pl.jumps = 1; pl.held = key.J;
      if (e.stomp) { if (!enemyDamage(e)) return; say("stomp"); haptic("medium"); fx.push({ k: "spark", x: e.x, y: b.y0, t: 0.35 }); impact(e.x, b.y0, 0.05); }
      else say("land");
      return;
    }
    if (e.hurt) hurt(e);
  }
  // ---------- bosses ----------
  function bossStompable(e) { return e.kind === "roller" ? e.st === "hot" : true; }
  function bossHit(e, ranged) {
    e.hp--; e.inv = 0.9; if (e.hp === 1) music("bossfast"); impact(e.x, e.y - (e.h || 78) / 2, e.hp <= 0 ? 0.22 : 0.12); shakeT = Math.max(shakeT, e.hp <= 0 ? 0.45 : 0.28); if (!ranged) { pl.vy = -P.JUMP * 0.95; pl.jumps = 1; pl.held = key.J; } say("bosshit"); haptic("heavy");
    for (let i = 0; i < 6; i++) fx.push({ k: "chip", x: e.x, y: e.y - e.h / 2, vx: (Math.random() - 0.5) * 400, vy: -200 - Math.random() * 300, t: 0.6, c: i % 2 ? "#ffd23f" : "#fff", s: 7 });
    if (e.hp <= 0) {
      if (pow && pow.mech > 0) setTimeout(() => { gain(20); toast("MECH FINISH! +20 coins"); }, 900);
      e.st = "dead"; e.tt = 1.2; say("win"); haptic("success");
      for (let i = 0; i < 10; i++) ents.push({ k: "coin", x: e.x + (i - 4.5) * 20, y: e.y - 40 - (i % 3) * 18, x0: -1, y0: -1, w: 26, h: 26, alive: true, ph: 0 });
      arena.on = false; arena.done = true; toast("DRAWER UNLOCKED!"); say("win"); music("lostbox");
    } else { e.st = "stun"; e.tt = 0.7; toast(e.hp === 1 ? "One more hit!" : e.hp + " hits to go!"); }
  }
  function startBoss() {
    arena.on = true; boss.st = "intro"; boss.tt = 1.1; boss.inv = 0;
    bossCard(boss); say("roar"); music("boss"); haptic("medium");
    const tip = { walker: "Stomp it on the head!", charger: "Jump over its charge, stomp it when it stops!", flyer: "Dodge the sparks. Stomp it when it swoops down!", roller: "Stay away until it overheats, then stomp!", magnet: "Don't get pulled in! Stomp it when it swoops!", king: "Jump the shockwaves, then stomp his crown!", captain: "He lunges at you! Dodge, then stomp him while he's dazed!", stomper: "Jump the shockwaves, then stomp it!", serpent: "Dodge the leap, stomp it while it's dazed!", gunner: "Jump the lug nuts, stomp the crown!", kraken: "Dodge the coolant, stomp it!", vac: "Walk away from the suction, stomp it when it clogs!" }[boss.kind];
    setTimeout(() => mode === "play" && arena && arena.on && toast(tip), 2000);
  }
  const BEH = { king: "stomper", captain: "serpent" };
  // big name card that slides in when a boss fight starts
  const CARD_ART = { walker: "bossa-filter", charger: "bossa-jack", flyer: "bossa-meter", roller: "bossa-gear", magnet: "bossa-magnet", gunner: "gk-idle", stomper: "js-idle", serpent: "tb-idle", vac: "sv-idle", kraken: "ck-idle", king: "wk-idle", captain: "pc-idle" };
  function bossCard(b) {
    let el = root.querySelector(".ltbcard");
    if (!el) { el = document.createElement("div"); el.className = "ltbcard"; root.append(el); }
    el.innerHTML = '<img src="lt/' + (CARD_ART[b.kind] || "bossa-filter") + '.webp" alt=""><div><i>BOSS FIGHT</i><b></b></div>';
    el.querySelector("b").textContent = b.name;
    el.classList.remove("on"); void el.offsetWidth; el.classList.add("on");
    clearTimeout(bossCard.t); bossCard.t = setTimeout(() => el.classList.remove("on"), 1900);
  }
  function stepBoss(e, hd, dt) {
    if (arena && !arena.on && !arena.done && e.st === "wait" && pl.x > arena.l + 2 * T && mode === "play") startBoss();
    if (e.st === "wait") { e.y = (e.hy || e.home.y) + Math.sin(t * 2) * (e.hy ? 6 : 0); return; }
    if (e.st === "dead") { e.tt -= dt; e.y += 90 * dt; e.rot = (e.rot || 0) + dt * 6; if (e.tt <= 0) e.alive = false; return; }
    e.inv = Math.max(0, (e.inv || 0) - dt);
    const sp = e.spd * (1 + (e.max - e.hp) * 0.12), L0 = arena.l + T, R0 = arena.r - T;
    const ground = () => { e.vy = Math.min(1000, e.vy + 2400 * hd); e.y += e.vy * hd; if (e.y >= e.home.y) { const hard = e.vy > 380; e.y = e.home.y; e.vy = 0; return hard ? 2 : 1; } return 0; };
    const walls = () => { if (e.x < L0) { e.x = L0; return -1; } if (e.x > R0) { e.x = R0; return 1; } return 0; };
    e.tt -= hd;
    if (e.st === "intro") { if (e.tt <= 0) { e.st = "move"; e.tt = 1.2; } return; }
    if (e.st === "stun") { if (e.kind === "flyer" || e.kind === "magnet") { e.y = Math.max(e.y - 120 * hd, e.hy); } else ground(); if (e.tt <= 0) { e.st = "move"; e.tt = 1.0; } return; }
    e.face = pl.x < e.x ? -1 : 1;
    switch (BEH[e.kind] || e.kind) {
      case "walker": // waddles at you, hops now and then
        e.x += e.face * 95 * sp * hd; walls();
        if (ground() && e.tt <= 0) { e.vy = -760; e.tt = 1.7 / sp; puff(e.x, e.y, 4, "#ddd"); }
        break;
      case "charger": // stares, shakes, then charges across the arena and smacks the wall
        ground();
        if (e.st === "move") { if (e.tt <= 0) { e.st = "wind"; e.tt = 0.55; e.dir = e.face; } }
        else if (e.st === "wind") { e.shake = 1; if (e.tt <= 0) { e.st = "charge"; e.shake = 0; } }
        else if (e.st === "charge") { e.x += e.dir * 430 * sp * hd; if (walls()) { e.st = "dazed"; e.tt = 1.3; say("slam"); haptic("medium"); puff(e.x + e.dir * 30, e.y - 30, 8, "#fff"); } }
        else if (e.st === "dazed") { if (e.tt <= 0) { e.st = "move"; e.tt = 0.9 / sp; } }
        break;
      case "flyer": case "magnet": // hovers high and drops sparks; every few seconds swoops down low
        if (e.kind === "magnet" && e.st !== "swoop") { const d = e.x - pl.x; if (Math.abs(d) < 9 * T && pl.ground) pl.x += Math.sign(d) * 70 * sp * dt; }
        if (e.st === "move") {
          e.x += ((Math.sin(t * 0.9 * sp) * 0.5 + 0.5) * (R0 - L0) + L0 - e.x) * 2 * hd; e.y = e.hy + Math.sin(t * 3) * 10;
          e.drop = (e.drop || 1.2) - hd;
          if (e.drop <= 0) { e.drop = (e.kind === "magnet" ? 1.1 : 1.5) / sp; ents.push({ k: "bolt", x: e.x, y: e.y, vx: (pl.x - e.x) * 0.25, vy: 0, w: 22, h: 22, x0: 0, y0: 0, alive: true, hurt: 1, art: e.kind === "magnet" ? "screw" : "nut" }); }
          if (e.tt <= 0) { e.st = "swoop"; e.tx = Math.max(L0, Math.min(R0, pl.x)); e.tt = 2.2; }
        } else if (e.st === "swoop") {
          const low = e.gy - 8; e.x += (e.tx - e.x) * 3 * hd; e.y += (low - e.y) * 3.2 * hd;
          if (e.tt <= 0) { e.st = "rise"; }
        } else if (e.st === "rise") { e.y += (e.hy - e.y) * 3 * hd; if (Math.abs(e.y - e.hy) < 6) { e.st = "move"; e.tt = 3.4 / sp; } }
        break;
      case "gunner": { // Impact Gun King: struts toward you, braces, then fires lug nuts. Jump the nuts, stomp the crown.
        ground();
        if (e.st === "move") {
          const want = pl.x - e.face * 5 * T;
          if (Math.abs(want - e.x) > 20) e.x += Math.sign(want - e.x) * 80 * sp * hd; walls();
          if (e.tt <= 0) { e.st = "wind"; e.tt = 0.55; e.dir = e.face; e.shots = sp > 1.45 ? 3 : 2; }
        } else if (e.st === "wind") { e.shake = 1; if (e.tt <= 0) { e.shake = 0; e.st = "fire"; e.tt = 0; } }
        else if (e.st === "fire") {
          if (e.tt <= 0) {
            if (e.shots-- > 0) {
              const lob = e.shots === 0 && sp > 1.3;
              ents.push(lob ? { k: "bolt", x: e.x + e.dir * 60, y: e.y - 70, vx: e.dir * 300, vy: -520, w: 22, h: 22, x0: 0, y0: 0, alive: true, hurt: 1, art: "nut" }
                            : { k: "bolt", str: 1, x: e.x + e.dir * 70, y: e.y - 34, vx: e.dir * 420 * Math.min(1.4, sp), vy: 0, w: 24, h: 22, x0: 0, y0: 0, alive: true, hurt: 1, art: "nut" });
              say("shot"); shakeT = Math.max(shakeT, 0.08); puff(e.x + e.dir * 70, e.y - 40, 5, "#fff"); e.tt = 0.42; e.pose = 0.3;
            } else { e.st = "move"; e.tt = 2.4 / sp; }
          }
        }
        e.pose = Math.max(0, (e.pose || 0) - hd);
        break;
      }
      case "stomper": { // Jack Stand Giant: lumbers after you, rears a leg, slams. The slam sends dust waves both ways along the floor: jump them.
        const g = ground();
        if (e.st === "move") {
          e.x += e.face * 70 * sp * hd; walls();
          if (e.tt <= 0) { e.st = "rear"; e.tt = 0.7 / Math.min(1.3, sp); }
        } else if (e.st === "rear") { e.shake = 1; if (e.tt <= 0) { e.shake = 0; e.st = "slam"; e.vy = -380; } }
        else if (e.st === "slam") {
          if (g === 1 || g === 2) {
            shakeT = 0.35; say("land"); haptic("heavy"); puff(e.x, e.y, 10, "#d8c7a0");
            for (const d of [-1, 1]) ents.push({ k: "bolt", str: 1, wave: 1, x: e.x + d * 60, y: e.y - 2, vx: d * 330 * Math.min(1.35, sp), vy: 0, w: 46, h: 30, x0: 0, y0: 0, alive: true, hurt: 1, life: 1.8 });
            if (!pl.ground) {} else if (Math.abs(pl.x - e.x) < 1.2 * T) hurt(e);
            e.st = "move"; e.tt = (e.hp <= 2 ? 1.5 : 2.3) / sp; e.pose = 0.35;
          }
        }
        e.pose = Math.max(0, (e.pose || 0) - hd);
        break;
      }
      case "kraken": { // Coolant Kraken: shuffles slowly, sprays globs of coolant that leave burning puddles
        ground();
        if (e.st === "move") {
          e.x += e.face * 45 * sp * hd; walls();
          if (e.tt <= 0) { e.st = "spray"; e.tt = 0.5; e.n = e.hp <= 2 ? 4 : 3; e.dir = e.face; }
        } else if (e.st === "spray") {
          e.shake = 1;
          if (e.tt <= 0) {
            if (e.n-- > 0) {
              const dx = pl.x - e.x, spread = (e.n - 1) * 0.22;
              ents.push({ k: "bolt", glob: 1, x: e.x + e.dir * 50, y: e.y - 100, vx: Math.max(-420, Math.min(420, dx * (0.75 + spread))), vy: -620, w: 22, h: 22, x0: 0, y0: 0, alive: true, hurt: 1 });
              say("flap"); e.tt = 0.22; e.pose = 0.3;
            } else { e.shake = 0; e.st = "move"; e.tt = 2.2 / sp; }
          }
        }
        e.pose = Math.max(0, (e.pose || 0) - hd);
        break;
      }
      case "serpent": { // Timing Belt Serpent: slithers fast, coils, then leaps at you. It's dazed after it lands.
        const g = ground();
        if (e.st === "move") {
          e.x += e.face * 150 * sp * hd; walls();
          if (e.tt <= 0) { e.st = "coil"; e.tt = 0.5; }
        } else if (e.st === "coil") { e.shake = 1; if (e.tt <= 0) { e.shake = 0; e.st = "leap"; const dx = Math.max(-6 * T, Math.min(6 * T, pl.x - e.x)); e.vy = -820; e.vx = dx / 0.68; e.dir = Math.sign(dx) || e.face; } }
        else if (e.st === "leap") {
          e.x += e.vx * hd; walls(); e.face = e.dir;
          if (g && e.vy === 0) { shakeT = 0.25; say("land"); puff(e.x, e.y, 8, "#bbb"); e.st = "dazed"; e.tt = e.hp <= 2 ? 0.9 : 1.3; }
        } else if (e.st === "dazed") { if (e.tt <= 0) { e.st = "move"; e.tt = 1.4 / sp; } }
        break;
      }
      case "vac": { // Shop Vac: sucks you toward its nozzle and pulls junk across the arena. Stomp it when it clogs.
        ground();
        if (e.st === "move") {
          e.x += e.face * 60 * sp * hd; walls();
          if (e.tt <= 0) { e.st = "suck"; e.tt = 3.2; e.dir = e.face; e.drop = 0.3; toast("It's sucking you in! Walk away and jump the junk!"); }
        } else if (e.st === "suck") {
          e.shake = 1;
          if (mode === "play" && Math.sign(pl.x - e.x) === e.dir) pl.x -= e.dir * 95 * Math.min(1.3, sp) * dt;
          e.drop -= hd;
          if (e.drop <= 0) {
            e.drop = 0.85 / sp;
            const sx = e.dir > 0 ? R0 + T * 0.5 : L0 - T * 0.5;
            ents.push({ k: "bolt", str: 1, x: sx, y: e.y - 18 - (Math.random() < 0.35 ? 54 : 0), vx: -e.dir * 330, vy: 0, w: 24, h: 22, x0: 0, y0: 0, alive: true, hurt: 1, life: 2.6, art: Math.random() < 0.5 ? "nut" : "screw" });
          }
          if (e.tt <= 0) { e.shake = 0; e.st = "dazed"; e.tt = 1.7; toast("CLOGGED! Stomp it!"); puff(e.x + e.dir * 60, e.y - 40, 8, "#999"); }
        } else if (e.st === "dazed") { if (e.tt <= 0) { e.st = "move"; e.tt = 1.8 / sp; } }
        break;
      }
      case "roller": // bounces around the arena; after a while it overheats and sits still: stomp it then
        if (e.st === "move") {
          if (!e.vx) e.vx = e.face * 260;
          e.x += e.vx * sp * hd; const w = walls(); if (w) { e.vx = -w * 260; say("land"); }
          const g = ground(); if (g === 2) e.vy = -520; else if (g && Math.random() < hd * 1.2) e.vy = -650;
          e.rot = (e.rot || 0) + e.vx * hd / 30;
          if (e.tt <= -2.8 / sp) { e.st = "hot"; e.tt = 2.8; e.vx = 0; toast("It's overheating! Stomp it!"); }
        } else if (e.st === "hot") { ground(); e.shake = 1; if (e.tt <= 0) { e.st = "move"; e.tt = 0; e.shake = 0; } }
        break;
    }
  }
  // ---- tool bag: a power you already have goes in the bag (up to 3, kept between drawers). Tap it to use it later.
  function bagHud() {
    const el = root && root.querySelector("#ltBag"); if (!el) return;
    const b = load().bag || [];
    el.innerHTML = '<img class="bg" src="svc-bag.webp" alt="Tool bag">' + Array.from({ length: BAG_MAX }, (_, i) => b[i] ? '<button data-i="' + i + '" aria-label="Use ' + b[i] + '"><img src="lt/pu-' + b[i] + '.webp" alt=""></button>' : "<i></i>").join("");
    el.querySelectorAll("button").forEach((x) => (x.onclick = (ev) => { ev.stopPropagation(); useBag(+x.dataset.i); }));
  }
  function useBag(i) {
    if (mode !== "play") return;
    const s = load(), b = s.bag || [], k = b[i]; if (!k) return;
    if (hasPower(k)) { toast("You already have that one on"); return; }
    b.splice(i, 1); s.bag = b; store(s); bagHud(); givePower(k, true);
  }
  function hasPower(k) { return k === "shield" ? !!pow.shield : k === "heart" ? maxHp > baseHp(lvI) : pow[k] > 0; }
  function givePower(k, fromBag) {
    if (hmOn() && (k === "wrench" || k === "pound")) { gain(5); say("coin"); toast("The Mechanic brought his own tools: +5 coins"); return; }
    if (!fromBag && k !== "torque" && hasPower(k)) {
      const s = load(), b = (s.bag = s.bag || []);
      if (b.length < BAG_MAX) { b.push(k); store(s); bagHud(); say("power"); haptic("success"); toast(PU[k][1].split("!")[0] + " saved in your tool bag"); return; }
      toast("Tool bag is full! " + PU[k][1].split("!")[0] + " refreshed");
    }
    say("power"); haptic("success");
    if (k === "shield") pow.shield = 1;
    else if (k === "heart") { maxHp = baseHp(lvI) + 1; hp = Math.min(maxHp, hp + 1); hudKey = ""; }
    else {
      // only one action power at a time: the button does one thing
      if (k === "wrench") pow.pound = 0; if (k === "pound") pow.wrench = 0;
      pow[k] = PU[k][0] * (TIMED.includes(k) && !hmChar ? 1 + 0.15 * upLv("power") : 1);
    }
    toast(PU[k][1] + (PU[k][1].includes("!") ? "" : "!"));
  }
  // ---- action button: wrench toss / ground pound ----
  let throwCD = 0, actKey = "";
  function actBtn() {
    const k = pow && pow.mech > 0 ? "mech" : pow && pow.wrench > 0 ? "wrench" : pow && pow.pound > 0 ? "pound" : CREW[ltChar()] && !hmOn() ? "crew-" + ltChar() : "";
    if (k === actKey || !root) return;
    actKey = k;
    const b = root.querySelector(".lta"), pad = root.querySelector(".ltpad");
    pad.classList.toggle("act", !!k);
    if (k.startsWith("crew-")) { const c = k.slice(5); b.querySelector("img").src = "lt/" + c + "-attack.webp"; b.querySelector("span").textContent = CREW_MOVE[c]; }
    else if (k) { b.querySelector("img").src = "lt/pu-" + k + ".webp"; b.querySelector("span").textContent = k === "wrench" ? "THROW" : k === "mech" ? "PUNCH" : "POUND"; }
    else key.A = false;
  }
  let punchT = 0, punchHit = false, crewT = 0, crewHit = false;
  // LJ's punch / Zoe's kick: a short hit in front. Knocks out anything you could stomp, and hits a boss when it can be stomped.
  function crewAttack() {
    const r = 1.35 * T, x0 = pl.face > 0 ? pl.x - 6 : pl.x - r, x1 = pl.face > 0 ? pl.x + r : pl.x + 6, y0 = pl.y - 1.8 * T, y1 = pl.y + 4;
    let hit = false;
    for (const o of ents) {
      if (!o.alive || o.dead || o.k === "mechpu" || o.k === "wrench") continue;
      if (o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y < y0 || o.y - o.h > y1) continue;
      if (o.k === "boss") {
        if (o.st !== "wait" && o.st !== "dead" && (o.inv || 0) <= 0 && bossStompable(o)) {
          // a punch / kick is half a stomp: every second one counts, and it knocks you back so you can't stand inside the boss
          o.crewHits = (o.crewHits || 0) + 1;
          if (o.crewHits % 2 === 0) bossHit(o, true); else { o.inv = 0.3; say("stomp"); }
          hit = true; fx.push({ k: "spark", x: o.x - pl.face * o.w * 0.3, y: o.y - o.h / 2, t: 0.3 });
          pl.vx = -pl.face * 330; if (pl.ground) { pl.vy = -260; pl.ground = false; }
        }
        continue;
      }
      if (o.stomp || o.walker || o.fly || o.bounce) { if (!enemyDamage(o)) continue; hit = true; say("stomp"); fx.push({ k: "spark", x: o.x, y: o.y - o.h / 2, t: 0.3 }); }
    }
    for (let cx = Math.floor(x0 / T); cx <= Math.floor(x1 / T); cx++) for (let cy = Math.floor(y0 / T); cy <= Math.floor((pl.y - 1) / T); cy++) { const ch = cell(cx, cy); if (ch === "C") { bonk(cx, cy, ch); hit = true; } }
    if (hit) { shakeT = 0.1; haptic("heavy"); }
  }
  function mechPunch() {
    const x0 = pl.face > 0 ? pl.x : pl.x - 1.9 * T, x1 = pl.face > 0 ? pl.x + 1.9 * T : pl.x, y0 = pl.y - 2.2 * T, y1 = pl.y + 4;
    let hit = false;
    for (const o of ents) {
      if (!o.alive || o.dead || o.k === "mechpu") continue;
      if (o.x + o.w / 2 < x0 || o.x - o.w / 2 > x1 || o.y < y0 || o.y - o.h > y1) continue;
      if (o.k === "boss") { if (o.st !== "wait" && o.st !== "dead" && (o.inv || 0) <= 0) { bossHit(o, true); hit = true; fx.push({ k: "mfx", x: o.x - pl.face * o.w * 0.3, y: o.y - o.h / 2, t: 0.35 }); } continue; }
      if (o.stomp || o.walker || o.fly || o.bounce) { if (!enemyDamage(o)) continue; hit = true; fx.push({ k: "mfx", x: o.x, y: o.y - o.h / 2, t: 0.3 }); }
    }
    for (let cx = Math.floor(x0 / T); cx <= Math.floor(x1 / T); cx++) for (let cy = Math.floor(y0 / T); cy <= Math.floor((pl.y - 1) / T); cy++) { const ch = cell(cx, cy); if (ch === "C") { bonk(cx, cy, ch); hit = true; } }
    if (hit) { shakeT = 0.15; haptic("heavy"); } else say("flap");
  }
  function action() {
    if (mode !== "play" || !pow) return;
    if(valleyPorts(false))return;
    if (pow.mech > 0) { if (punchT <= 0) { punchT = 0.34; punchHit = false; say("punch"); } return; }
    if (actKey.startsWith("crew-")) { if (crewT <= 0) { crewT = 0.32; crewHit = false; say("punch"); haptic("light"); } return; }
    if (pow.wrench > 0 && throwCD <= 0) {
      throwCD = 0.28; say("flap"); haptic("light");
      ents.push({ k: "wrench", x: pl.x + pl.face * 20, y: pl.y - 26, vx: pl.face * 640 + pl.vx * 0.3, vy: -140, w: 30, h: 30, alive: true, life: 1.1, rot: 0, x0: 0, y0: 0 });
    } else if (pow.pound > 0 && !pl.ground && !pl.pounding) {
      pl.pounding = true; pl.vx = 0; pl.vy = 1150; say("whoosh");
    }
  }
  function wrenchStep(e, dt) {
    e.life -= dt; e.rot += dt * 18 * Math.sign(e.vx || 1);
    e.vy += 500 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.life <= 0 || isSolid(cell(Math.floor(e.x / T), Math.floor(e.y / T)))) { e.alive = false; fx.push({ k: "spark", x: e.x, y: e.y, t: 0.25 }); return; }
    for (const o of ents) {
      if (!o.alive || o === e || o.dead) continue;
      const b = { x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y - o.h, y1: o.y };
      if (e.x < b.x0 - 10 || e.x > b.x1 + 10 || e.y < b.y0 - 10 || e.y > b.y1 + 10) continue;
      if (o.k === "boss") { if (o.st !== "wait" && o.st !== "dead" && (o.inv || 0) <= 0 && bossStompable(o)) { bossHit(o, true); e.alive = false; } continue; }
      if (o.stomp || o.walker || o.fly || o.bounce) { if (enemyDamage(o)) { say("stomp"); fx.push({ k: "spark", x: o.x, y: b.y0, t: 0.35 }); } e.alive = false; return; }
    }
  }
  function poundImpact() {
    pl.pounding = false; shakeT = 0.3; say("slam"); haptic("heavy");
    fx.push({ k: "pound", x: pl.x, y: pl.y, t: 0.45 });
    for (const o of ents) {
      if (!o.alive || o.dead) continue;
      const near = Math.abs(o.x - pl.x) < 3 * T && Math.abs(o.y - pl.y) < 1.5 * T;
      if (!near) continue;
      if (o.k === "boss") { if (o.st !== "wait" && o.st !== "dead" && (o.inv || 0) <= 0 && bossStompable(o)) bossHit(o, true); continue; }
      if (o.stomp || o.walker || o.bounce) { if (!enemyDamage(o)) continue; fx.push({ k: "spark", x: o.x, y: o.y - o.h, t: 0.35 }); }
    }
    const cy = Math.floor(pl.y / T), cx = Math.floor(pl.x / T);
    for (let x = cx - 1; x <= cx + 1; x++) for (const y of [cy, cy - 1]) { const ch = cell(x, y); if (ch === "C") bonk(x, y, ch); }
  }
  // soft dust clouds (landing, take-off, running) and a ring + freeze for hits
  function dust(x, y, n) { if (fx.length > 260) return; for (let i = 0; i < n; i++) fx.push({ k: "dust", x: x + (Math.random() - 0.5) * 22, y: y - 6, dx: (i % 2 ? 1 : -1) * (50 + Math.random() * 70), t: 0.4, t0: 0.4, r: 7 + Math.random() * 6 }); }
  function impact(x, y, stop) { hitStop = Math.max(hitStop, stop); shakeT = Math.max(shakeT, 0.08); if (fx.length < 260) fx.push({ k: "ring", x, y, t: 0.28, t0: 0.28 }); }
  function puff(x, y, n, c) { for (let i = 0; i < n; i++) fx.push({ k: "chip", x, y: y - 4, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 90, t: 0.35, c, s: 5 }); }

  // ---------- HONESTECH Mechanic: crossover fighter from HONESTECH Arena ----------
  // His sprites, animations and attack boxes are the Arena character's own (lt-mech-data.js, built by
  // tools/mechanic_assets.py). He keeps Toolbox Adventure platforming: same physics, same body box, double
  // jump and stomps all work, and adds a fighter's moveset on a D-pad + six-button pad.
  const HMD = () => window.LT_MECH;
  const HK = 0.43; // world pixels per sprite pixel: about 100px tall, two tiles
  let hmChar = false; // set when a drawer starts, so the per-frame checks don't read storage
  const hmOn = () => hmChar;
  // Arena damage values; 100 damage knocks one hit off a boss. Regular bad guys go down in one hit.
  const HMOVE = {
    jab1: { a: 200, dmg: 40, snd: "1,2", hit: "2,2" }, jab2: { a: 210, dmg: 45, snd: "1,0", hit: "2,0" }, jab3: { a: 220, dmg: 50, snd: "1,4", hit: "3,2" },
    kick1: { a: 230, dmg: 55, snd: "1,2", hit: "2,2" }, kick2: { a: 240, dmg: 60, snd: "1,0", hit: "3,0" }, kick3: { a: 250, dmg: 65, snd: "1,4", hit: "3,2" },
    lowp: { a: 270, dmg: 35, snd: "1,0", hit: "2,0" }, sweep: { a: 262, dmg: 65, snd: "1,4", hit: "3,2" },
    upper: { a: 1210, dmg: 90, snd: "20,2", hit: "20,3", up: 1 },
    gun: { a: 1010, voice: "10,3", shots: [10, 15, 20], air: 1 },
    torque: { a: 1000, voice: "10,2", shots: [10] },
    hammer: { a: 1200, dmg: 110, snd: "20,0", hit: "20,1", air: 1 },
    hland: { a: 1201 },
  };
  let hm = null;
  function hmReset() { hm = { mv: null, fi: 0, ft: 0, T: 0, hits: new Set(), combo: 0, comboT: 0, kcombo: 0, kcomboT: 0, cdGun: 0, cdTq: 0, buf: null, bufT: 0, block: false, crouch: false, shot: 0 }; if (pl) pl.hmDrop = false; }
  // ground attacks plant his feet; air attacks keep air control
  const hmLocked = () => hmOn() && hm && pl.ground && ((hm.mv && !(HMOVE[hm.mv].air && !pl.ground)) || hm.block || hm.crouch);
  function hmPress(k) {
    if (!hm || mode !== "play" || pl.hitT > 0) return;
    if (k === "B" || k === "U" || k === "D" || k === "L" || k === "R") return; // held, read every tick
    if (hm.mv && hm.mv !== "hland") { hm.buf = k; hm.bufT = 0.22; return; } // queue the next button for combos
    if (hm.mv === "hland") return;
    hmDo(k);
  }
  function hmStart(name) {
    hm.mv = name; hm.fi = 0; hm.ft = 0; hm.T = 0; hm.hits = new Set(); hm.shot = 0;
    const m = HMOVE[name];
    if (m.snd) hmSnd(m.snd);
    if (m.voice && Math.random() < 0.6) hmSnd(m.voice, 0.7);
    if (name === "hammer") { pl.vx *= 0.3; pl.jumps = 2; }
  }
  function hmDo(k) {
    const air = !pl.ground;
    if (k === "P") {
      if (key.U) return hmStart("upper");
      if (air) return hmStart(key.D ? "hammer" : "jab2");
      if (key.D) return hmStart("lowp");
      hm.combo = hm.comboT > 0 ? (hm.combo + 1) % 3 : 0; hm.comboT = 0.6;
      return hmStart(["jab1", "jab2", "jab3"][hm.combo]);
    }
    if (k === "K") {
      if (air) return hmStart(key.D ? "hammer" : "kick2");
      if (key.D) return hmStart("sweep");
      hm.kcombo = hm.kcomboT > 0 ? (hm.kcombo + 1) % 3 : 0; hm.kcomboT = 0.6;
      return hmStart(["kick1", "kick2", "kick3"][hm.kcombo]);
    }
    if (k === "G") { if (hm.cdGun > 0) return; hm.cdGun = 0.75 * (1 - 0.1 * upLv("special")); return hmStart("gun"); }
    if (k === "S") {
      if (air) return hmStart("hammer");
      if (key.U) return hmStart("upper");
      if (hm.cdTq > 0) return; hm.cdTq = 1.0 * (1 - 0.1 * upLv("special")); return hmStart("torque");
    }
  }
  function hmStep(dt) {
    hm.comboT -= dt; hm.kcomboT -= dt; hm.cdGun -= dt; hm.cdTq -= dt; hm.bufT -= dt;
    hm.block = key.B && pl.ground && !hm.mv && pl.hitT <= 0;
    hm.crouch = key.D && pl.ground && !hm.mv && !hm.block && pl.hitT <= 0;
    if (hm.block || hm.crouch) jumpBuf = key.J ? jumpBuf : 0;
    if (!hm.mv) { if (hm.bufT > 0 && hm.buf) { const b = hm.buf; hm.buf = null; hmDo(b); } else hm.buf = null; if (!hm.mv) return; }
    const m = HMOVE[hm.mv], A = HMD().anims[m.a];
    if (hm.mv === "hammer") {
      if (pl.ground && hm.T > 2) { hmLand(); return; }
      if (pl.vy < -50 && hm.T > 8) { hm.mv = null; pl.hmDrop = false; return; } // bounced off something: drop cancelled
      if (hm.T < 8) { pl.vy = 0; pl.vx *= 0.85; } else { pl.vy = 950; pl.vx = pl.face * 110; pl.hmDrop = true; }
    } else if (!m.air && !pl.ground && hm.mv !== "hland") {
      // walked off a ledge mid-swing: let the swing finish in the air
    }
    hm.T += dt * 60; hm.ft += dt * 60;
    let f = A.f[hm.fi];
    while (f[3] > 0 && hm.ft >= f[3]) {
      hm.ft -= f[3];
      if (hm.fi + 1 >= A.f.length) { if (hm.mv === "hammer") { hm.ft = 0; break; } hm.mv = null; return; }
      hm.fi++; f = A.f[hm.fi];
    }
    if (m.shots) while (hm.shot < m.shots.length && hm.T >= m.shots[hm.shot]) { hmFire(hm.mv, hm.shot); hm.shot++; }
    if (m.dmg && f[5] && f[5].length && (hm.mv !== "hammer" || hm.T >= 8)) for (const c of f[5]) hmSwing(c, m);
  }
  // a clsn1 attack box from the Arena files, placed in the world in front of him
  function hmSwing(c, m) {
    const xa = pl.x + pl.face * c[0] * HK, xb = pl.x + pl.face * c[2] * HK;
    const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), y0 = pl.y + Math.min(c[1], c[3]) * HK, y1 = pl.y + Math.max(c[1], c[3]) * HK;
    let any = false;
    for (const o of ents) {
      if (!o.alive || o.dead || hm.hits.has(o) || o.k === "hmp") continue;
      const b = box(o);
      if (b.x1 < x0 || b.x0 > x1 || b.y1 < y0 || b.y0 > y1) continue;
      if (hmHit(o, m.dmg, m.hit)) { hm.hits.add(o); any = true; }
    }
    // crates break; the pry bar also knocks open ? blocks above him
    for (let cx = Math.floor(x0 / T); cx <= Math.floor(x1 / T); cx++) for (let cy = Math.floor(y0 / T); cy <= Math.floor((y1 - 1) / T); cy++) {
      const ch = cell(cx, cy), id = cx + "," + cy;
      if (hm.hits.has(id)) continue;
      if (ch === "C" || (m.up && (ch === "?" || ch === "U" || ch === "H"))) { hm.hits.add(id); bonk(cx, cy, ch); any = true; }
    }
    if (any) { haptic("medium"); shakeT = Math.max(shakeT, 0.1); }
  }
  function hmHit(o, dmg, snd) {
    const hx = o.x, hy = o.y - (o.h || 40) / 2;
    if (o.k === "boss") {
      if (o.st === "wait" || o.st === "dead" || (o.inv || 0) > 0 || !bossStompable(o)) return false;
      o.chip = (o.chip || 0) + dmg * (1 + 0.15 * upLv("power")); hmSnd(snd || "7,1"); fx.push({ k: "hmspark", x: hx - pl.face * o.w * 0.25, y: hy, t: 0.18 });
      if (o.chip >= 100) { o.chip -= 100; bossHit(o, true); } else { impact(hx, hy, 0.04); o.flash = 0.12; }
      return true;
    }
    if (o.k === "bolt" && o.str) { o.alive = false; puff(o.x, o.y - 8, 4, "#fff"); hmSnd("4,0"); return true; } // knock bullets out of the air
    if (o.stomp || o.walker || o.fly || o.bounce) {
      if (!enemyDamage(o)) return true; hmSnd(snd || "7,1"); fx.push({ k: "hmspark", x: hx, y: hy, t: 0.18 }); impact(hx, hy, 0.05);
      return true;
    }
    return false;
  }
  // air hammer drop lands: shockwave both ways
  function hmLand() {
    pl.hmDrop = false; hmStart("hland"); hmSnd("20,1"); shakeT = 0.3; haptic("heavy"); dust(pl.x, pl.y, 6);
    fx.push({ k: "pound", x: pl.x, y: pl.y, t: 0.45 });
    for (const o of ents) {
      if (!o.alive || o.dead || o.k === "hmp" || hm.hits.has(o)) continue;
      if (Math.abs(o.x - pl.x) < 2.6 * T && Math.abs(o.y - pl.y) < 1.3 * T) hmHit(o, 110, "20,1");
    }
    const cy = Math.floor(pl.y / T), cx = Math.floor(pl.x / T);
    for (let x = cx - 1; x <= cx + 1; x++) for (const y of [cy, cy - 1]) { const ch = cell(x, y); if (ch === "C") bonk(x, y, ch); }
  }
  // impact gun bolts (3-round burst) and the spinning torque wrench slash
  function hmFire(mv, n) {
    const tq = mv === "torque", off = tq ? [42, -53] : n === 2 ? [83, -76] : [58, -74];
    hmSnd(tq ? "6,0" : "5," + n, 0.7);
    // drawn at the muzzle, but the hit box reaches down to the floor so short bad guys can't duck under it
    ents.push({ k: "hmp", tq, a: tq ? 1100 : n === 1 ? 1111 : 1110, x: pl.x + pl.face * off[0], y: pl.y - 4, dy: off[1] * 0.85 + 4, face: pl.face, vx: pl.face * (tq ? 380 : 600), w: tq ? 46 : 34, h: tq ? 74 : 70, x0: 0, y0: 0, alive: true, life: tq ? 1.4 : 0.8, t: 0, dmg: tq ? 85 : 28, hits: new Set() });
  }
  function hmProjStep(e, dt) {
    e.t += dt; e.life -= dt; e.x += e.vx * dt;
    const cx = Math.floor((e.x + e.face * e.w * 0.3) / T), cy = Math.floor((e.y - 24) / T), ch = cell(cx, cy); // walls at waist height, so a low ceiling never eats the shot
    if (ch === "C") { bonk(cx, cy, ch); if (!e.tq) e.alive = false; }
    else if (isSolid(ch) || e.life <= 0) { e.alive = false; fx.push({ k: "hmspark", x: e.x, y: e.y + e.dy, t: 0.15 }); return; }
    const b = box(e);
    for (const o of ents) {
      if (!o.alive || o.dead || o === e || o.k === "hmp" || e.hits.has(o)) continue;
      const q = box(o);
      if (q.x1 < b.x0 || q.x0 > b.x1 || q.y1 < b.y0 || q.y0 > b.y1) continue;
      if (hmHit(o, e.dmg, e.tq ? "7,0" : "7,1")) { e.hits.add(o); if (!e.tq || o.k === "boss") { e.alive = false; return; } }
    }
  }
  // blocking stops bad guys, bullets and bosses in front of him (not traps)
  function hmBlocked(src) {
    if (!hm || !hm.block || !src) return false;
    if (!(src.crew || src.k === "bolt" || src.walker || src.fly || src.k === "boss" || src.stomp || src.bounce)) return false;
    if (Math.sign(src.x - pl.x) !== pl.face && Math.abs(src.x - pl.x) > 6) return false;
    pl.inv = 0.35; pl.vx = -pl.face * 200; hmSnd("4,0"); haptic("light"); fx.push({ k: "hmspark", x: pl.x + pl.face * 22, y: pl.y - 50, t: 0.15 });
    if (src.k === "bolt") src.alive = false;
    return true;
  }
  // his voice and hits are the Arena sound files; everything else stays on the game's synth
  const HSB = {};
  function hmSnd(k, v) {
    try {
      if (typeof soundOn !== "undefined" && !soundOn) return;
      const ac = typeof audioCtx !== "undefined" ? audioCtx : null;
      if (!ac || ac.state !== "running") return;
      const b = HSB[k];
      if (b === undefined) { hmLoadSnd(k); return; }
      if (!b || b.ctx !== ac) { if (b && b.ctx !== ac) { delete HSB[k]; hmLoadSnd(k); } return; }
      const s = ac.createBufferSource(), g = ac.createGain();
      g.gain.value = (v || 0.85) * (typeof settings !== "undefined" && typeof settings.sfxVol === "number" ? settings.sfxVol : 1);
      s.buffer = b.buf; s.connect(g).connect(ac.destination); s.start();
    } catch (e) {}
  }
  function hmLoadSnd(k) {
    const ac = typeof audioCtx !== "undefined" ? audioCtx : null;
    if (!ac || HSB[k] !== undefined) return;
    HSB[k] = null;
    fetch("lt/hm-s" + k.replace(",", "_") + ".m4a").then((r) => r.arrayBuffer()).then((a) => new Promise((ok, no) => ac.decodeAudioData(a, ok, no))).then((buf) => { HSB[k] = { buf, ctx: ac }; }).catch(() => { delete HSB[k]; });
  }
  const hmPreload = () => { if (!window.LT_MECH) return; img(HMD().atlas); for (const k of HMD().snd) hmLoadSnd(k); };
  // draw one sprite from the atlas with its Arena axis on (x, y)
  function hmBlit(fk, x, y, face, s, ox, oy, flipH) {
    const fr = HMD().frames[fk], im = img(HMD().atlas);
    if (!fr || !ready(im)) return false;
    ctx.save(); ctx.translate(x, y); ctx.scale(face * (flipH ? -1 : 1) * s * HK, s * HK);
    ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], (ox || 0) - fr[4], (oy || 0) - fr[5], fr[2], fr[3]);
    ctx.restore(); return true;
  }
  const hmFrame = (a, i) => { const A = HMD().anims[a]; return A.f[Math.max(0, Math.min(A.f.length - 1, i))]; };
  // looping anim frame by elapsed seconds
  function hmLoop(a, sec) {
    const A = HMD().anims[a], tot = A.f.reduce((s, f) => s + Math.max(1, f[3]), 0);
    let tk = (sec * 60) % tot;
    for (const f of A.f) { tk -= Math.max(1, f[3]); if (tk < 0) return f; }
    return A.f[0];
  }
  function drawHM() {
    if (mode === "drawer" && drawerT > 0.5) return true;
    if (pl.inv > 0 && mode === "play" && !(hm && hm.block) && Math.floor(pl.inv * 14) % 2) return true;
    const D = HMD(); if (!D || !ready(img(D.atlas))) return true; // still loading: draw nothing rather than the socket
    pl.anim += 1 / 60;
    let f;
    if (mode === "intro") f = hmLoop(0, drawerT);
    else if (mode === "drawer") f = hmFrame(40, 2);
    else if (pl.hitT > 0) f = hmFrame(5100, 0);
    else if (hm && hm.mv) f = hmFrame(HMOVE[hm.mv].a, hm.fi);
    else if (hm && hm.block) f = hmFrame(120, 2);
    else if (hm && hm.crouch) f = hmFrame(10, 1);
    else if (!pl.ground) f = hmFrame(40, pl.vy < -380 ? 0 : pl.vy < -60 ? 1 : pl.vy < 260 ? 2 : 3);
    else if (pl.landT > 0) f = hmFrame(10, 0);
    else if (Math.abs(pl.vx) > 25) { pl.rp = (pl.rp || 0) + (4 + Math.abs(pl.vx) / 30) / 60; f = hmFrame(20, Math.floor(pl.rp) % 4); } // 20 = walk forward (21 in the Arena files walks backwards)
    else f = hmFrame(120, 0); // side-on fighting stance, same angle as his walk (the Arena idle faces the camera)
    let s = 1;
    if (mode === "intro") s = Math.min(1, drawerT * 2.2);
    if (mode === "warp") s = Math.max(0.05, 1 - drawerT * 1.5);
    const x = pl.x, y = pl.y + 3;
    if (pow.torque > 0) { ctx.save(); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 14); ctx.fillStyle = "hsl(" + ((t * 360) % 360) + ",100%,60%)"; ctx.beginPath(); ctx.ellipse(x, y - 50, 40, 58, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (pow.shield) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.strokeStyle = "#6fd3ff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y - 50, 40, 56, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (pl.gliding) { const iy = img("fx-air"); if (ready(iy)) { ctx.save(); ctx.globalAlpha = 0.85; ctx.drawImage(iy, x - 42, y - 8 + Math.sin(t * 20) * 2, 84, 84 * iy.naturalHeight / iy.naturalWidth); ctx.restore(); } }
    if (pow.speed > 0) { ctx.globalAlpha = 0.3; hmBlit(f[0], x - pl.face * 14, y, pl.face, s, f[1], f[2], f[4].includes("H")); ctx.globalAlpha = 1; }
    hmBlit(f[0], x, y, pl.face, s, f[1], f[2], f[4].includes("H"));
    return true;
  }
  function drawHMProj(e) {
    if(labMotion && Number.isFinite(e.x+e.y+e.dy)){ctx.save();const x=e.x,y=e.y+e.dy;const g=ctx.createLinearGradient(x-e.face*36,y,x,y);g.addColorStop(0,"rgba(255,160,40,0)");g.addColorStop(1,"rgba(255,215,110,.75)");ctx.strokeStyle=g;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-e.face*36,y);ctx.lineTo(x,y);ctx.stroke();ctx.restore();}
    const A = HMD().anims[e.a], f = A.f[Math.floor(e.t * 20) % A.f.length];
    hmBlit(f[0], e.x, e.y + e.dy, e.face, 1, f[1], f[2], false);
  }

  // ---------- run stats, missions, time attack, upgrades, weekend events ----------
  // run: what happened since the drawer started (kept across secret rooms and checkpoints)
  let run = { hits: 0, kills: 0, stars: new Set(), time: 0, ta: false };
  const evt = () => { try { const e = window.Feature && Feature.event && Feature.event(); return e ? e.id : ""; } catch (x) { return ""; } };
  const mainDrawer = (i) => { const L = window.LT_LEVELS[i]; return !!L && !L.custom && !L.train && !L.hidden; };
  // ---- upgrades: one set for the 10MM (Runner and Roller share it), one for the Mechanic ----
  const UPK = "tenmm-lt-up", UP_COST = [100, 200, 300, 400, 500], UP_MAX = 5;
  const UPS = [
    { id: "power", name: "POWER", sock: "Power-ups last 15% longer per level", mech: "+15% damage per level" },
    { id: "speed", name: "SPEED", sock: "+4% top speed per level", mech: "+4% top speed per level" },
    { id: "defense", name: "DEFENSE", sock: "+1 heart at levels 2 and 4, longer safe time after a hit", mech: "+1 heart at levels 2 and 4, longer safe time after a hit" },
    { id: "special", name: "SPECIAL", sock: "Higher double jump. Level 5: TRIPLE JUMP", mech: "Gun and torque wrench recharge 10% faster per level" },
  ];
  const upAll = () => { try { return Object.assign({ sock: {}, mech: {} }, JSON.parse(localStorage.getItem(UPK) || "{}")); } catch (e) { return { sock: {}, mech: {} }; } };
  // custom (Level Maker) drawers are played as built: no upgrades there
  const upLv = (id, who) => { const L = window.LT_LEVELS[lvI]; if (!who && L && L.custom) return 0; return Math.max(0, Math.min(UP_MAX, +(upAll()[who || (hmChar ? "mech" : "sock")][id] || 0))); };
  const baseHp = (i) => { const L = window.LT_LEVELS[i] || {}; return (L.hp || 3) + (L.custom ? 0 : Math.floor(upLv("defense") / 2)); };
  function upgrades(back) {
    let who = hmChar || (ltChar() === "mechanic" && hmUnlocked()) ? "mech" : "sock";
    const draw = () => {
      const a = upAll(), cur = a[who];
      let h = '<div class="ltlogo">UPGRADES</div><p class="ltbnote">Spend coins to power up your character in every drawer. You have <b class="ltupc">' + totalCoins + "</b> coins.</p>";
      h += '<div class="ltuptabs"><button data-w="sock" class="' + (who === "sock" ? "on" : "") + '"><img src="lt/u-idle_01.webp" alt="">10MM</button>' + (hmUnlocked() ? '<button data-w="mech" class="' + (who === "mech" ? "on" : "") + '"><img src="lt/hm-idle.webp" alt="">MECHANIC</button>' : "") + "</div>";
      for (const u of UPS) {
        const lv = Math.max(0, Math.min(UP_MAX, +(cur[u.id] || 0))), cost = UP_COST[lv];
        h += '<div class="ltup"><div class="ltupt"><b>' + u.name + '</b><span>' + (who === "mech" ? u.mech : u.sock) + '</span><i>' + Array.from({ length: UP_MAX }, (_, k) => '<em class="' + (k < lv ? "on" : "") + '"></em>').join("") + "</i></div>" +
          (lv >= UP_MAX ? '<button class="max" disabled>MAX</button>' : '<button data-u="' + u.id + '"' + (totalCoins < cost ? " disabled" : "") + '><img src="lt/coin.webp" alt="">' + cost + "</button>") + "</div>";
      }
      h += '<button class="ltbtn sub" id="ltUpBack">BACK</button>';
      show(h);
      card.querySelectorAll(".ltuptabs button").forEach((b) => (b.onclick = () => { who = b.dataset.w; say("grab"); draw(); }));
      card.querySelectorAll(".ltup button[data-u]").forEach((b) => (b.onclick = () => {
        const a2 = upAll(), id = b.dataset.u, lv = +(a2[who][id] || 0), cost = UP_COST[lv];
        if (lv >= UP_MAX || totalCoins < cost) return;
        totalCoins -= cost; a2[who][id] = lv + 1;
        try { localStorage.setItem("tenmm-coins", totalCoins); localStorage.setItem(UPK, JSON.stringify(a2)); const cc = document.getElementById("coinsCount"); if (cc) cc.textContent = totalCoins; } catch (e) {}
        say("power"); haptic("success"); draw();
      }));
      card.querySelector("#ltUpBack").onclick = back || menu;
    };
    draw();
  }
  // ---- time attack: medal times from the drawer's length (+ boss) ----
  const linfo = {};
  function levelInfo(i) {
    if (linfo[i]) return linfo[i];
    const L = window.LT_LEVELS[i], rows = L.rows, Wd = rows[0].length;
    const has = (c) => rows.some((r) => r.includes(c));
    // starting the level once is the only reliable way to count its bad guys and stars
    const keepMode = mode; startLevel(i); mode = keepMode;
    const foes = ents.filter((e) => (e.stomp || e.crew) && e.k !== "boss").length, stars = ents.filter((e) => e.k === "star").length;
    const gold = Math.round((Wd * T) / P.MAXV * 1.5 + (has("B") ? 14 : 0) + 4);
    return (linfo[i] = { foes, stars, boss: has("B"), med: [gold, Math.round(gold * 1.35), Math.round(gold * 1.8)] });
  }
  const fmtT = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") + "." + Math.floor((s * 10) % 10);
  const MEDAL = ["", "BRONZE", "SILVER", "GOLD"], MEDAL_PAY = [0, 20, 30, 50];
  const medalFor = (i, sec) => { const m = levelInfo(i).med; return sec <= m[0] ? 3 : sec <= m[1] ? 2 : sec <= m[2] ? 1 : 0; };
  // ---- missions: three per drawer, 25 coins each the first time ----
  const MIS_PAY = 25;
  function missions(i) {
    const inf = levelInfo(i), n = Math.min(10, Math.max(3, Math.round(inf.foes * 0.6)));
    return [
      { id: "nohit", txt: "Clear it without losing a heart", ok: (r) => r.hits === 0 },
      inf.stars >= 5 ? { id: "stars", txt: "Grab all 5 stars in one run", ok: (r) => r.stars.size >= 5 } : { id: "silver", txt: "Clear it under " + fmtT(inf.med[1]).slice(0, -2), ok: (r) => r.time <= inf.med[1] },
      inf.foes >= 3 ? { id: "kills", txt: "Defeat " + n + " bad guys in one run", ok: (r) => r.kills >= n } : { id: "bronze", txt: "Clear it under " + fmtT(inf.med[2]).slice(0, -2), ok: (r) => r.time <= inf.med[2] },
    ];
  }
  // the card before a drawer: best time, medal targets, missions, PLAY / TIME ATTACK
  function drawerCard(i) {
    const s = load(), inf = levelInfo(i), ms = missions(i), done = (s.mis && s.mis[i]) || [], best = s.best && s.best[i], med = (s.medal && s.medal[i]) || 0;
    let h = '<div class="labBriefHero"><img src="'+(BG[window.LT_LEVELS[i].bg]||BG.garage)+'" alt=""><div><small>MISSION BRIEFING</small><div class="ltlogo">DRAWER '+(i+1)+'</div><p class="ltdname">'+window.LT_LEVELS[i].name+'</p></div></div>';
    const ev = window.Feature && Feature.event && Feature.event();
    if (ev) h += '<div class="ltevt"><b>' + ev.name + "</b><span>" + ev.desc + "</span></div>";
    h += '<div class="ltmis"><b>MISSIONS</b>' + ms.map((m, k) => '<div class="' + (done[k] ? "ok" : "") + '"><i>' + (done[k] ? "✓" : k + 1) + "</i><span>" + m.txt + "</span><em>" + (done[k] ? "DONE" : "+" + MIS_PAY * (evt() === "missions" ? 2 : 1)) + "</em></div>").join("") + "</div>";
    h += '<div class="ltta"><b>TIME ATTACK</b><div class="ltmed">' + [3, 2, 1].map((m) => '<span class="m' + m + (med >= m ? " got" : "") + '"><i></i>' + fmtT(inf.med[3 - m]).slice(0, -2) + "</span>").join("") + "</div><p>" + (best ? "Your best: <b>" + fmtT(best) + "</b>" + (med ? " · " + MEDAL[med] : "") : "No time yet. Medals pay 20 / 30 / 50 coins the first time.") + "</p></div>";
    h += '<button class="ltbtn" id="ltGo">PLAY</button><button class="ltbtn ta" id="ltTA">TIME ATTACK</button><button class="ltbtn sub" id="ltBk">ALL DRAWERS</button>';
    show(h);
    card.querySelector("#ltGo").onclick = () => { say("grab"); play(i); };
    card.querySelector("#ltTA").onclick = () => { say("grab"); play(i, true); };
    card.querySelector("#ltBk").onclick = menu;
  }
  // called when a real drawer is cleared: best time, medals, missions. Returns what was earned.
  function scoreRun(i) {
    const s = load(); s.best = s.best || {}; s.medal = s.medal || {}; s.mis = s.mis || {};
    const out = { time: run.time, newBest: !s.best[i] || run.time < s.best[i], medal: 0, medalPay: 0, mis: [], misPay: 0 };
    if (out.newBest) s.best[i] = Math.round(run.time * 10) / 10;
    if (run.ta) {
      out.medal = medalFor(i, run.time);
      const had = s.medal[i] || 0;
      for (let m = had + 1; m <= out.medal; m++) out.medalPay += MEDAL_PAY[m];
      s.medal[i] = Math.max(had, out.medal);
    }
    const ms = missions(i), d = (s.mis[i] = s.mis[i] || []);
    ms.forEach((m, k) => { if (!d[k] && m.ok(run)) { d[k] = true; out.mis.push(m.txt); out.misPay += MIS_PAY * (evt() === "missions" ? 2 : 1); } });
    store(s);
    return out;
  }

  // ---------- drawer sequence ----------
  let exitEnt = null;
  function enterDrawer(e) {
    mode = "drawer"; drawerT = 0; exitEnt = e; pl.vx = 0; say("warp"); music("lostbox"); haptic("success");
    chase = null;
  }
  function finishLevel() {
    // custom levels are just for fun: nothing is saved and their coins never reach the wallet
    if (window.LT_LEVELS[lvI].custom) { clearInfo = { first: false, golden: false, coins: coinsRun, time: t }; showClear(); return; }
    if (window.LT_LEVELS[lvI].train) { const s = load(); s.trained = true; store(s); clearInfo = { first: false, golden: false, coins: 0, time: t }; showClear(); return; }
    const s = load(), hid = !!window.LT_LEVELS[lvI].hidden;
    s.hideDone = s.hideDone || [];
    const first = hid ? !s.hideDone.includes(lvI) : !s.done.includes(lvI);
    if (first) (hid ? s.hideDone : s.done).push(lvI);
    let hmNew = false;
    if (!hid && !tester() && !s.hmUnlocked && window.LT_MECH && [...Array(NLV()).keys()].every((i) => s.done.includes(i))) { s.hmUnlocked = true; hmNew = true; }
    if (hid && first) coinsRun += HIDE_BONUS;
    s.coins[lvI] = Math.max(s.coins[lvI] || 0, coinsRun);
    let golden = false;
    if (lvI === 4 && !tester() && !s.golden) {
      s.golden = true; golden = true;
      try {
        const own = JSON.parse(localStorage.getItem("tenmm-skins") || '["chrome"]');
        if (!own.includes("golden10")) own.push("golden10");
        localStorage.setItem("tenmm-skins", JSON.stringify(own));
      } catch (e) {}
    }
    if (boss && arena && arena.done && pow && pow.mech > 0) s.mechWin = true; // beat the boss while riding the Ratchet Mech
    store(s);
    gcSync();
    if (lvI === 4 && !hid && !tester() && window.GC) GC.score("lt_golden", Math.round(t * 100)); // hundredths of a second
    // coins go into the main wallet: all of them the first time a drawer or hideout is cleared,
    // a quarter on replays (replaying cleared drawers used to pay in full and emptied the shop too fast)
    const sc = hid ? null : scoreRun(lvI);
    const base = first ? coinsRun : Math.round(coinsRun * REPLAY_PAY);
    const pay = base * (evt() === "coins" ? 2 : 1) + (sc ? sc.medalPay + sc.misPay : 0);
    try { totalCoins += pay; localStorage.setItem("tenmm-coins", totalCoins); const cc = document.getElementById("coinsCount"); if (cc) cc.textContent = totalCoins; } catch (e) {}
    clearInfo = { first, golden, coins: pay, got: coinsRun, time: run.time, hm: hmNew, sc, dbl: evt() === "coins" };
    showClear();
  }

  // ---------- loop ----------
  function frame(now) {
    raf = requestAnimationFrame(frame);
    window.valleyAmbience?.(mode === 'play' && window.LT_LEVELS[lvI]?.valley && !inRoom ? valleyChamber : null);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (hitStop > 0 && mode === "play") { hitStop -= dt; draw(); return; }
    if (mode === "play" || mode === "respawn" || mode === "drawer" || mode === "intro" || mode === "warp") {
      acc += dt;
      while (acc >= STEP) { tick(STEP); acc -= STEP; }
    }
    draw();
  }
 
  // Engine Valley creature art: walk cycle, attack frame and defeat frame per set
  const ENG_SETS = [null, "wire", "coolant", "oil", "sensor", "boss"];
  const ENG_ANIM = {
    bolt: { walk: [1, 2, 3, 4], atk: 6, dead: 5 },
    nut: { walk: [3, 4, 5, 6], atk: 1, dead: 2 },
    wire: { walk: [1, 2, 3, 4], atk: 6, dead: 5 },
    coolant: { walk: [1, 2, 3, 5], atk: 2, dead: 6 },
    oil: { walk: [1, 2, 3, 4], atk: 6, dead: 5 },
    sensor: { walk: [1, 2, 3, 4], atk: 4, dead: 6 },
    boss: { walk: [1, 2, 4], atk: 3, dead: 1 },
  };
  const valleyKit=[["CUTTERS",30],["STRIPPERS",110],["WIRE",190],["SEALED SPLICES",270],["CRIMPERS",350],["HEAT GUN",420],["MULTIMETER",450]];
  let valleyChamber=0, valleyCalm=0;
  const valleyNames=['Engine Valley','Wiring Tunnel','Coolant Passage','Oil Gallery','Knock Sensor Chamber','Final Chamber'];
  function valleyPorts(draw){
    if(!window.LT_LEVELS[lvI]?.valley)return false;
    for(const dir of [-1,1]){const dest=valleyChamber+dir;if(dest<0||dest>5)continue;const col=dir>0?(valleyChamber+1)*80-2:valleyChamber*80+1;const x=(col+.5)*T;let row=0;while(row<ROWS&&!isSolid(cell(col,row)))row++;if(row===ROWS)row=11;const y=row*T;
      if(draw){ctx.save();ctx.translate(x,y);ctx.fillStyle='#18232d';ctx.strokeStyle='#aab9c6';ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(0,-45,28,43,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#53d8ff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-45,20,34,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#fff';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(valleyNames[dest],0,-99);ctx.fillText('ATTACK / ENTER',0,-85);ctx.restore();}
      else if(Math.abs(pl.x-x)<T*2.5&&Math.abs(pl.y-y)<T*3){const target=dir>0?dest*80+2:(dest+1)*80-3;let r=0;while(r<ROWS&&!isSolid(cell(target,r)))r++;if(r===ROWS)r=11;valleyChamber=dest;valleyCalm=1.5;ents=ents.filter(e=>e.k!=="valleyShot");pl.x=(target+.5)*T;pl.y=r*T;pl.vx=pl.vy=0;pl.on=null;cp={x:pl.x,y:pl.y};cam=Math.max(dest*80*T,Math.min((dest+1)*80*T-VW(),pl.x-VW()*.35));toast(valleyNames[dest],2);say('warp');return true;}
    }return false;
  }
  let valleyFound=new Set();
  let valleySeen=new Set();
  const valleyLines=[
    ["INTO THE VALLEY","LJ: Keep an eye out for that socket, sis."],
    ["HARNESS HAVOC","Zoe: Watch those live wires, bro!"],
    ["COOLANT CHAOS","LJ: Green waterfalls? This dream is getting weird."],
    ["THE OIL ABYSS","Zoe: Careful, brother. That oil looks slippery."],
    ["KNOCK SENSOR NIGHTMARE","LJ: There's our damaged harness! Keep going."],
    ["THE GREAT RECOVERY","Zoe: Almost there! We need every repair tool."]
  ];
  function valleyDialogue(){
    if(!window.LT_LEVELS[lvI]?.valley||mode!=="play")return;
    const n=Math.max(0,Math.min(5,Math.floor(pl.x/(80*T))));
    if(!valleySeen.has(n)){valleySeen.add(n);toast(valleyLines[n][0]+" — "+valleyLines[n][1],4.5);}
  }

  function valleyTools(drawOnly){
    if(!window.LT_LEVELS[lvI]?.valley||inRoom)return;
    for(const [name,col] of valleyKit){
      if(valleyFound.has(name))continue;
      const x=(col+.5)*T;let row=0;while(row<ROWS&&!isSolid(cell(col,row)))row++;if(row===ROWS)continue;
      const y=row*T-22;
      if(!drawOnly){if(Math.abs(pl.x-x)<32&&Math.abs(pl.y-20-y)<48){valleyFound.add(name);say("grab");haptic("light");toast(name+" collected · "+valleyFound.size+"/"+valleyKit.length,2.5);}continue;}
      if(x<cam-100||x>cam+VW()+100)continue;
      const art=img("lt/engine/collectibles/"+name.toLowerCase().replace(/ /g,"_")+".png");
      if(ready(art)){
        ctx.save();ctx.translate(x,y-7+Math.sin(t*3.5+col)*3);
        ctx.shadowColor="rgba(255,194,65,.85)";ctx.shadowBlur=8;
        ctx.drawImage(art,-26,-26,52,52);ctx.shadowBlur=0;
        ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.lineWidth=3;ctx.strokeStyle="#17202a";ctx.fillStyle="#fff2b1";ctx.strokeText(name,0,-30);ctx.fillText(name,0,-30);ctx.restore();continue;
      }
      ctx.save();ctx.translate(x,y+Math.sin(t*4)*3);ctx.shadowColor="#ffc735";ctx.shadowBlur=9;ctx.fillStyle="#172635";ctx.strokeStyle="#ffd35b";ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-21,-18,42,36,7);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle="#dce7ef";ctx.lineWidth=4;ctx.lineCap="round";
      if(name==="MULTIMETER"){ctx.strokeRect(-9,-12,18,24);ctx.fillStyle="#9ce59b";ctx.fillRect(-6,-9,12,7);ctx.fillStyle="#ff5d43";ctx.fillRect(-3,4,6,5);}
      else if(name==="WIRE"||name==="SEALED SPLICES"){ctx.strokeStyle="#ef7542";for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(-12,j*7);ctx.lineTo(12,j*7);ctx.stroke();}}
      else if(name==="HEAT GUN"){ctx.strokeRect(-12,-8,24,12);ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-4,13);ctx.stroke();}
      else {ctx.beginPath();ctx.moveTo(-10,12);ctx.lineTo(8,-12);ctx.moveTo(10,12);ctx.lineTo(-8,-12);ctx.stroke();ctx.fillStyle="#e94935";ctx.fillRect(-13,5,6,10);ctx.fillRect(7,5,6,10);}
      ctx.fillStyle="#fff2b1";ctx.font="bold 9px sans-serif";ctx.textAlign="center";ctx.fillText(name,0,-24);ctx.restore();
    }
  }
  function valleyHazards(drawOnly) {
    if (!window.LT_LEVELS[lvI]?.valley || inRoom) return;
    const left=drawOnly?cam-100:pl.x-120, right=drawOnly?cam+VW()+100:pl.x+120;
    for(let b=0;b<6;b++) for(const [off,kind] of [[15,"oil"],[35,"wire"],[57,"steam"],[72,"coolant"]]){
      const col=b*80+off,x=(col+.5)*T;if(x<left||x>right)continue;
      let row=0;while(row<ROWS&&!isSolid(cell(col,row)))row++;if(row===ROWS)continue;
      const y=row*T, phase=(t+b*.71+off*.13)%3, active=phase<1.25;
      if(!drawOnly){if(mode==="play"&&Math.abs(pl.x-x)<(kind==="steam"?25:30)&&pl.y>y-(kind==="steam"?105:kind==="wire"?55:12)&&pl.y<y+12){if(kind==="oil"){if(pl.ground)pl.wasSlick=true;}else if(kind==="coolant"||active)hurt({x});}continue;}
      ctx.save();ctx.translate(x,y);
      if(kind==="oil"||kind==="coolant"){
        const coolant=kind==="coolant";
        // Keep the spill within contiguous tiles at the same surface height.
        const l=isSolid(cell(col-1,row))&&!isSolid(cell(col-1,row-1))?36:23;
        const r=isSolid(cell(col+1,row))&&!isSolid(cell(col+1,row-1))?36:23;
        const outline=()=>{ctx.beginPath();ctx.moveTo(-l,-1);ctx.bezierCurveTo(-l-1,-3,-l*.8,-5,-l*.55,-4);ctx.bezierCurveTo(-l*.32,-7,-8,-4,0,-6);ctx.bezierCurveTo(9,-7,12,-3,r*.55,-5);ctx.bezierCurveTo(r*.8,-4,r+1,-3,r,-1);ctx.bezierCurveTo(r*.65,1,r*.35,0,0,1);ctx.bezierCurveTo(-12,0,-l*.65,2,-l,-1);ctx.closePath();};
        const g=ctx.createLinearGradient(0,-7,0,2);
        g.addColorStop(0,coolant?"rgba(255,170,190,.85)":"#9c6021");g.addColorStop(.42,coolant?"rgba(224,55,99,.88)":"#43270e");g.addColorStop(1,coolant?"rgba(128,20,56,.95)":"#1c140d");
        outline();ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=coolant?"rgba(255,139,170,.6)":"rgba(195,125,48,.55)";ctx.lineWidth=.65;ctx.stroke();
        ctx.save();outline();ctx.clip();
        ctx.strokeStyle=coolant?"rgba(255,225,234,.65)":"rgba(255,204,120,.45)";ctx.lineWidth=.8;ctx.lineCap="round";
        for(let j=0;j<3;j++){const xx=-l*.65+j*(l+r)*.24+Math.sin(t*1.3+j)*2;ctx.beginPath();ctx.moveTo(xx,-3.5+j%2);ctx.quadraticCurveTo(xx+4,-4,xx+9,-3.5+j%2);ctx.stroke();}
        ctx.restore();
      }
      if(kind==="wire"){for(let j=0;j<2;j++){ctx.strokeStyle="#131a22";ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(j?38:-38,-3);ctx.quadraticCurveTo(j?17:-17,-42,j?8:-8,-24);ctx.stroke();ctx.strokeStyle=j?"#ef4932":"#e8bd35";ctx.lineWidth=4;ctx.stroke();}if(active){ctx.shadowColor="#38bcff";ctx.shadowBlur=14;for(let j=0;j<3;j++){ctx.strokeStyle=j===0?"#fff":"#54caff";ctx.lineWidth=j===0?2:1;ctx.beginPath();ctx.moveTo(-8,-24);for(let k=1;k<6;k++)ctx.lineTo(-8+k*3,-24+Math.sin(t*45+k*7+j)*13);ctx.lineTo(8,-24);ctx.stroke();}}}
      if(kind==="steam"){ctx.fillStyle="#52616b";ctx.fillRect(-14,-10,28,10);if(active)for(let j=0;j<8;j++){const p=(t*.8+j/8)%1;ctx.fillStyle="rgba(220,241,255,"+(.28*(1-p))+")";ctx.beginPath();ctx.ellipse(Math.sin(j*5+t*3)*p*20,-12-p*100,8+p*19,10+p*15,0,0,7);ctx.fill();}}
      ctx.restore();
    }
  }

  function tick(dt) {
    msgT -= dt;
    if (msgT <= 0 && hud.Msg.classList.contains("on")) hud.Msg.classList.remove("on");
    for (const k of TIMED) if (pow[k] > 0) pow[k] = Math.max(0, pow[k] - dt);
    throwCD -= dt; if (shakeT > 0) shakeT -= dt;
    if (punchT > 0) { punchT -= dt; if (!punchHit && punchT < 0.2) { punchHit = true; if (pow.mech > 0) mechPunch(); } }
    if (crewT > 0) { crewT -= dt; if (!crewHit && crewT < 0.24) { crewHit = true; if (CREW[ltChar()]) crewAttack(); } }
    actBtn();
    timeScale = pow.slow > 0 ? 0.5 : 1;
    for (const f of fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 900 * dt; } if (f.k === "coinpop") f.y -= 120 * dt; if (f.k === "dust") { f.x += f.dx * dt; f.dx *= 0.9; f.y -= 18 * dt; } }
    fx = fx.filter((f) => f.t > 0);
    if (mode === "intro") { drawerT += dt; stepEnts(dt); if (drawerT > 1.1) { mode = "play"; pl.inv = 0.6; } updHud(); return; }
    if (mode === "respawn") { run.time += dt; drawerT -= dt; if (drawerT <= 0) { mode = "play"; valleyCalm = 1.5; const s = pow.shield; spawnPlayer(); pow.shield = s; resetHazards(); } updHud(); return; }
    if (mode === "warp") {
      drawerT += dt;
      const e = exitEnt;
      pl.x += (e.x - pl.x) * 0.15; pl.y += (e.y - 20 - pl.y) * 0.15;
      if (drawerT > 0.7) { if (e.k === "hidewarp") enterHideout(e); else if (e.k === "warp") enterRoom(e); else leaveRoom(); }
      updHud(); return;
    }
    if (mode === "drawer") {
      drawerT += dt;
      const e = exitEnt, tx = e.x, ty = e.y - 28;
      if (drawerT < 0.45) { pl.x += (tx - pl.x) * 0.12; pl.y += (ty - pl.y) * 0.12; }
      if (drawerT > 2.0) { mode = "clear"; finishLevel(); }
      updHud(); return;
    }
    if (window.LT_LEVELS[lvI]?.valley && valleyFound.size===valleyKit.length && pl.x >= (W-8)*T && mode === "play") { mode="clear"; finishLevel(); return; }
    pl.inv -= dt; pl.hitT -= dt; pl.landT -= dt; pl.djT -= dt;
    run.time += dt;
    if (run.ta) { const tx = "" + fmtT(run.time); if (hud.Name.textContent !== tx) hud.Name.textContent = tx; }
    { const TL = window.LT_LEVELS[lvI]; if (TL && TL.tips && !inRoom && mode === "play") for (const [tx, tt] of TL.tips) if (!tipsSeen.has(tx) && pl.x > tx * T) { tipsSeen.add(tx); toast(tt, 3.2); } }
    if (pl.sq) { pl.sq -= pl.sq * Math.min(1, dt * 13); if (Math.abs(pl.sq) < 0.01) pl.sq = 0; }
    if (pl.ground && Math.abs(pl.vx) > P.MAXV * 0.85 && mode === "play") { pl.dustT = (pl.dustT || 0) - dt; if (pl.dustT <= 0) { pl.dustT = 0.13; dust(pl.x - Math.sign(pl.vx) * 12, pl.y, 1); } }
    if (hmOn() && hm) hmStep(dt);
    stepPlayer(dt);
    if(window.LT_LEVELS[lvI]?.valley){pl.x=Math.max(valleyChamber*80*T+T/2,Math.min(Math.min(W,(valleyChamber+1)*80)*T-T/2,pl.x));}
    valleyDialogue();
    valleyTools(false);
    valleyHazards(false);
    stepEnts(dt);
    // camera: follow, but don't drift back unless the player really heads back.
    // In a boss fight it zooms out a little and frames the whole arena.
    const zT = arena && arena.on ? Math.max(0.74, Math.min(1, viewW / (arena.r - arena.l + T / 2))) : 1;
    zoom += (zT - zoom) * Math.min(1, dt * 3);
    const vw = VW();
    if (arena && arena.on) cam += ((arena.l + arena.r) / 2 - vw / 2 - cam) * Math.min(1, dt * 4);
    else {
      const lo = cam + vw * 0.3, hi = cam + vw * 0.5;
      if (pl.x > hi) cam += (pl.x - hi);
      else if (pl.x < lo) cam -= (lo - pl.x);
    }
    cam = Math.max(0, Math.min(W * T - vw, cam));
    if(window.LT_LEVELS[lvI]?.valley)cam=Math.max(valleyChamber*80*T,Math.min(Math.min(W,(valleyChamber+1)*80)*T-vw,cam));
    stepCrumbles(dt);
    updHud();
  }
  function resetHazards() {
    // put moving hazards back where they started so a respawn is fair
    for (const e of ents) if (e.walker) { if (!e.dead && e.alive) { e.x = e.x0; e.y = e.y0; e.vy = 0; if (e.crew) { e.st = null; e.cd = 1; e.shake = 0; e.w = e.k === "rwrench" ? 40 : e.w; e.vx = -Math.abs(e.vx || 60); } } }
    for (const e of ents) if (e.k === "chaseOn" && pl.x < e.x) e.used = 0;
    chase = null;
    ents = ents.filter((e) => e.k !== "bolt");
    for (const e of ents) if (e.k === "diver") { e.st = "hover"; e.y = e.hy; }
    if (boss && arena && !arena.done) { Object.assign(boss, { st: "wait", hp: boss.max, x: boss.home.x, y: boss.hy || boss.home.y, vx: 0, vy: 0, inv: 0, tt: 0, shake: 0, alive: true }); arena.on = false; }
  }
  let hudKey = "";
  function updHud() {
    const k = hp + "|" + pow.shield + "|" + (pow.mech || 0) + "|" + maxHp;
    if (k !== hudKey) { hudKey = k; hud.Hp.innerHTML = "●".repeat(Math.max(0, hp)).split("").map(() => '<i class="on"></i>').join("") + '<i></i>'.repeat(Math.max(0, maxHp - hp)) + (pow.shield ? '<span class="ltshield"><img src="lt/pu-shield.webp" alt="shield">1 HIT</span>' : "") + (pow.mech > 0 ? '<span class="ltshield"><img src="lt/pu-mech.webp" alt="mech">ARMOR ' + pow.mech + "</span>" : ""); }
    const list = TIMED.filter((p) => pow[p] > 0).map((p) => { const f = Math.round(Math.min(1, pow[p] / PU[p][0]) * 25) * 4, n = Math.ceil(pow[p]); return '<span class="pw' + (n <= 2 ? " low" : "") + '" style="--p:' + f + '%"><img src="lt/pu-' + p + '.webp" alt=""><b>' + n + "</b></span>"; }).join("")
      + HITS.filter((p) => pow[p] > 0).map((p) => '<span class="pw hits' + (pow[p] === 1 ? " one" : "") + '" style="--p:' + pow[p] * 50 + '%"><img src="lt/pu-' + p + '.webp" alt=""><b>' + "♥".repeat(pow[p]) + "</b></span>").join("");
    if (hud.Pow._v !== list) { hud.Pow.innerHTML = list; hud.Pow._v = list; }
    const bb = root.querySelector("#ltBoss"), showB = boss && arena && arena.on && boss.st !== "dead";
    bb.classList.toggle("on", !!showB);
    if (showB) { const k2 = boss.name + boss.hp; if (bb._v !== k2) { bb._v = k2; bb.innerHTML = "<b>" + boss.name + "</b><span>" + '<i class="on"></i>'.repeat(boss.hp) + "<i></i>".repeat(boss.max - boss.hp) + "</span>"; } }
  }
  function toast(m, dur) { hud.Msg.textContent = m; hud.Msg.classList.add("on"); msgT = dur || 1.8; }

  // ---------- drawing ----------
  function draw() {
    if (!ctx || !grid) return;
    const H = ROWS * T;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0d141d"; ctx.fillRect(0, 0, cv.width, cv.height);
    const vw = VW(), oy = cv.height / (scale * zoom) - H;
    ctx.setTransform(scale * zoom, 0, 0, scale * zoom, 0, 0);
    ctx.translate(0, oy);
    // background panorama with parallax
    if(!inRoom && window.PressArt?.toolbox(ctx,window.LT_LEVELS[lvI]?.valley?"valley":window.LT_LEVELS[lvI]?.bg,cam,-oy,vw,H+oy,valleyChamber)){
      ctx.fillStyle="rgba(0,25,28,.32)";ctx.fillRect(0,-oy,vw,H+oy);
    } else if (ready(bgImg)) {
      // the panorama's own floor line (~76% down) sits behind our ground (row 11), and it's
      // dimmed so nothing in the background reads as something you can touch
      const valley = !inRoom && window.LT_LEVELS[lvI]?.valley;
      const bh = (H + oy) * (valley ? 1 : 1.11), bw = (bgImg.naturalWidth / bgImg.naturalHeight) * bh;
      if(valley){
        const section=valleyChamber;
        const scene=section===0?bgImg:img("lt/bg-valley-"+(section+1)+".jpg");
        const next=section<5?img("lt/bg-valley-"+(section+2)+".jpg"):scene;
        const paint=(im)=>{if(!ready(im))im=bgImg;const w=Math.max(vw,im.naturalWidth/im.naturalHeight*bh);const progress=Math.max(0,Math.min(1,(cam+vw/2-section*80*T)/(80*T)));ctx.drawImage(im,-(w-vw)*progress,-oy,w,bh);};
        paint(scene);
      }else{let bx = -(cam * 0.35) % bw;for (; bx < vw; bx += bw) ctx.drawImage(bgImg, bx, -oy, bw, bh);}
      if (window.PressArt && inRoom){ctx.fillStyle="rgba(1,25,27,.32)";ctx.fillRect(0,-oy,vw,H+oy)} else if (!valley) { ctx.save(); ctx.globalCompositeOperation = "saturation"; ctx.fillStyle = inRoom ? "rgba(128,128,128,.3)" : "rgba(128,128,128,.55)"; ctx.fillRect(0, -oy, vw, H + oy); ctx.restore();
      ctx.fillStyle = inRoom ? "rgba(14,8,4,.5)" : "rgba(10,16,28,.64)"; ctx.fillRect(0, -oy, vw, H + oy); }
    }
    if(window.labAtmosphere && !inRoom && !window.LT_LEVELS[lvI]?.valley) window.labAtmosphere(ctx,vw,-oy,H*.72,cam,bgImg?.src||"",t);
    ctx.save(); ctx.translate(-Math.round(cam) + (shakeT > 0 ? (Math.random() - 0.5) * 12 : 0), shakeT > 0 ? (Math.random() - 0.5) * 10 : 0);
    const c0 = Math.max(0, Math.floor(cam / T) - 1), c1 = Math.min(W - 1, Math.ceil((cam + vw) / T) + 1);
    for (let y = 0; y < ROWS; y++) for (let x = c0; x <= c1; x++) drawCell(x, y, grid[y][x]);
    // the drawer you came out of
    if (!window.LT_LEVELS[lvI]?.valley && !inRoom && Math.abs(startPos.x - cam - vw / 2) < vw) { ctx.globalAlpha = 0.9; fitImg(mode === "intro" ? "drawer1" : "drawer3", startPos.x - 6, startPos.y, 92); ctx.globalAlpha = 1; }
    for (const m of movers) drawMover(m);
    for (const e of ents) if (e.alive && e.x > cam - 200 && e.x < cam + vw + 200) drawEnt(e);
    valleyPorts(true);
    valleyHazards(true);
    valleyTools(true);
    if(window.LT_LEVELS[lvI]?.valley && Math.abs((W-8)*T-cam)<vw+100){
      const sx=(W-8)*T,sy=11*T-8;
      ctx.save();ctx.translate(sx,sy);ctx.shadowColor="#ffcf38";ctx.shadowBlur=18;const g=ctx.createLinearGradient(-15,0,15,0);g.addColorStop(0,"#536777");g.addColorStop(.45,"#f5faff");g.addColorStop(1,"#526273");ctx.fillStyle=g;ctx.fillRect(-15,-40,30,36);ctx.shadowBlur=0;ctx.fillStyle="#18232c";ctx.beginPath();ctx.ellipse(0,-40,15,6,0,0,7);ctx.fill();ctx.strokeStyle="#dce9f2";ctx.stroke();ctx.fillStyle="#17222d";ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillText("10mm",0,-15);ctx.fillStyle="#ffdc66";ctx.font="bold 12px sans-serif";ctx.fillText(valleyFound.size===valleyKit.length?"REPAIR STATION":"TOOLS "+valleyFound.size+"/"+valleyKit.length+" — GO BACK",0,-60);ctx.restore();
    }
    drawPlayer();
    if(window.LT_LEVELS[lvI]?.valley){ctx.save();ctx.fillStyle="#fff0a4";ctx.font="bold 12px sans-serif";ctx.textAlign="left";ctx.fillText("REPAIR KIT "+valleyFound.size+"/"+valleyKit.length,cam+12,85);ctx.restore();}
    for (const f of fx) drawFx(f);
    if (chase) drawChase();
    if (inRoom) { // pipe ceiling over the secret room (falls back to plain rock until the art loads)
      const ci = img("room-ceil"), S = 4 * T, x0 = Math.floor(cam / S) * S;
      ctx.fillStyle = "#1b120b"; ctx.fillRect(cam - 2, -oy - 2, vw + 4, oy + 2 * T + 2);
      if (ready(ci)) for (let y = 2 * T - S; y > -oy - S; y -= S) for (let x = x0; x < cam + vw; x += S) ctx.drawImage(ci, x, y, S + 0.5, S + 0.5);
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(cam - 2, 2 * T - 4, vw + 4, 4);
      // on wide screens the room is narrower than the view: solid rock past the back wall
      if (cam + vw > W * T) { ctx.fillStyle = "#1b120b"; ctx.fillRect(W * T, 2 * T, cam + vw - W * T + 2, H - 2 * T); ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(W * T, 2 * T, 6, H - 2 * T); }
    }
    if (mode === "edit" && window.LTEdit) window.LTEdit.overlay(ctx, cam, vw, oy, T);
    ctx.restore();
    if (mode === "respawn") { ctx.fillStyle = "rgba(0,0,0," + Math.min(0.85, 1 - drawerT) + ")"; ctx.fillRect(0, -oy, vw, H + oy); }
  }
  function drawCell(x, y, ch) {
    if (ch === "." || ch === "H") return;
    const X = x * T, Y = y * T, b = fx.find((f) => f.k === "bump" && f.cx === x && f.cy === y), dy = b ? -8 * Math.sin((b.t / 0.15) * Math.PI) : 0;
    const top = !isSolid(cell(x, y - 1));
    if(window.PressArt&&(ch==="#"||ch==="-")){
      if(ch==="#"){
        const plate=img("t-square");
        if(ready(plate)){
          const sy=top?0:22;
          ctx.drawImage(plate,0,sy,128,128-sy,X,Y,T+.5,T+.5);
          if(!top){ctx.fillStyle="rgba(0,28,30,.59)";ctx.fillRect(X,Y,T+.5,T+.5)}
          return
        }
      }
      const bar=ch==="-",h=bar?20:T+.5;
      ctx.save();ctx.translate(X,Y);ctx.fillStyle="#081619";ctx.fillRect(0,0,T+.6,h);
      ctx.fillStyle=bar?"#ef351e":top?"#217c75":"#12433e";ctx.fillRect(2,3,T-4,h-6);
      if(top||bar){
        ctx.fillStyle="#ffedbf";ctx.fillRect(0,1,T,3);
        ctx.fillStyle="#081619";ctx.fillRect(0,11,T,3);
        for(let i=5;i<T-2;i+=15){ctx.beginPath();ctx.moveTo(i,4);ctx.lineTo(i+7,4);ctx.lineTo(i+2,11);ctx.lineTo(i-5,11);ctx.fill()}
      }
      if(!bar){ctx.fillStyle="#081619";ctx.fillRect(5,18,T-10,T-23);ctx.fillStyle="#1a5853";ctx.fillRect(7,20,T-14,T-27);
        for(const u of [10,T-10]){ctx.fillStyle="#ffedbf";ctx.beginPath();ctx.arc(u,24,1.7,0,7);ctx.fill()}}
      ctx.restore();return;
    }
    if (window.LT_LEVELS[lvI]?.valley && (ch === "#" || ch === "-")) {
      const section=Math.floor(x/80), pipe=ch==="-" && section%3===2, loom=ch==="-" && !pipe;
      const art=img("lt/valley-"+(loom?"loom":pipe?"pipe":"casting")+".svg"); if(ready(art)){
        if(section===0){let left=x,right=x;while(left>0&&cell(left-1,y)===ch&&(ch==="-"||(!isSolid(cell(left-1,y-1)))===top))left--;while(right<79&&cell(right+1,y)===ch&&(ch==="-"||(!isSolid(cell(right+1,y-1)))===top))right++;const span=right-left+1;const group=ch==="-"?Math.min(5,span):Math.min(4,span);const start=left+Math.floor((x-left)/group)*group;const count=Math.min(group,right-start+1);const sw=art.naturalWidth/count;ctx.drawImage(art,(x-start)*sw,0,sw,art.naturalHeight,X,Y,T+.5,ch==="-"?30:T+.5);return;}
        ctx.drawImage(art,X,Y,T+.5,ch==="-"?25:T+.5);return;}
      const h=ch==="-"?22:T+.5, g=ctx.createLinearGradient(X,Y,X,Y+h);
      const colors=loom?["#75818d","#252d35","#080d12"]:pipe?["#d9edf5","#738c9d","#253d4b"]:["#c9d4da","#77848d","#37434b"];
      g.addColorStop(0,colors[0]);g.addColorStop(.35,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(X,Y,T+.5,h);
      if(loom){for(let j=0;j<T;j+=8){ctx.fillStyle="#0b1117";ctx.fillRect(X+j,Y+2,3,h-4);ctx.fillStyle="#9ba6ad";ctx.fillRect(X+j+3,Y+3,1,h-6);}if(x%5===0){ctx.fillStyle="#eab526";ctx.fillRect(X+16,Y-2,9,h+4);}}
      else if(pipe){ctx.fillStyle="#e0e8ed";ctx.fillRect(X,Y+3,T,2);if(x%4===0){ctx.fillStyle="#3d515f";ctx.fillRect(X+8,Y-2,8,h+4);}}
      else {for(let j=0;j<26;j++){const xx=(x*17+y*13+j*19)%47, yy=(x*7+y*11+j*23)%45;ctx.fillStyle=j%2?"rgba(220,230,235,.18)":"rgba(12,20,25,.22)";ctx.fillRect(X+xx,Y+yy,2,1);}if(top){ctx.fillStyle="#dce5e9";ctx.fillRect(X,Y,T,3);if(x%3===0){ctx.fillStyle="#25323b";ctx.beginPath();ctx.ellipse(X+24,Y+10,8,5,0,0,7);ctx.fill();ctx.strokeStyle="#aab9c3";ctx.stroke();}}}
      return;
    }
    switch (ch) {
      case "#":
        if (inRoom && y >= ROWS - 2) { // secret room floor: one wet-concrete strip, yellow line down the middle, repeating every 4 cells
          const fl = img("room-floor");
          if (ready(fl)) { const n = fl.naturalWidth / 4; ctx.drawImage(fl, (x % 4) * n, fl.naturalHeight / 4 + (y - (ROWS - 2)) * n, n, n, X, Y, T + 0.5, T + 0.5); return; }
        }
        if (BL) { if (top) drawImg("bl-ground", X, Y, T + 0.5, T + 0.5); else { ctx.fillStyle = (x * 7 + y * 3) % 5 ? "#5e2a0c" : "#542509"; ctx.fillRect(X, Y, T + 0.5, T + 0.5); } return; }
        if (top) { const im = img("t-square"); if (ready(im)) ctx.drawImage(im, X, Y, T + 0.5, T + 0.5); }
        else { ctx.fillStyle = (x + y) % 2 ? "#3b424c" : "#363d46"; ctx.fillRect(X, Y, T + 0.5, T + 0.5); ctx.fillStyle = "#2a3038"; ctx.fillRect(X, Y + T - 3, T, 3); }
        return;
      case "=": drawImg(BL ? "bl-wall" : "t-redbox", X, Y + dy, T, T); return;
      case "-": if (BL) { runImg("bl-beam", x, y, "-", X, Y - 2, 22); return; } { const im = img("t-bench"); if (ready(im)) ctx.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight * 0.42, X - 1, Y, T + 2, 18); return; }
      case "C": drawImg("t-crate", X, Y + dy, T, T); return;
      case "?": case "U": drawImg("qblock", X, Y + dy, T, T); return;
      case "S": drawImg("usedblk", X, Y + dy, T, T); return;
      case "i": {
        if (BL) { if (top) { drawImg("bl-ground", X, Y, T + 0.5, T + 0.5); runImg("bl-slick", x, y, "i", X, Y - 6, 18); } else { ctx.fillStyle = "#5e2a0c"; ctx.fillRect(X, Y, T + 0.5, T + 0.5); } return; }
        const im = img("t-square"); if (top && ready(im)) ctx.drawImage(im, X, Y, T + 0.5, T + 0.5); else { ctx.fillStyle = "#363d46"; ctx.fillRect(X, Y, T + 0.5, T + 0.5); }
        const c = SLICK[window.LT_LEVELS[lvI].bg] || ["rgba(40,20,0,.55)", "#ffcf6e"];
        if (top) { ctx.fillStyle = c[0]; ctx.fillRect(X, Y, T + 0.5, 12); ctx.fillStyle = c[1]; ctx.globalAlpha = 0.7; ctx.fillRect(X + ((x * 13) % 30), Y + 3, 10, 2); ctx.globalAlpha = 1; }
        return;
      }
      case "q": {
        const cr = crumbles.find((k) => k.cx === x && k.cy === y), sh = cr && cr.t > 0 ? (Math.random() - 0.5) * 4 : 0;
        runImg(cr && cr.t > 0 ? "ob-ledge-cracked" : "ob-ledge", x, y, "q", X + sh, Y - 2, 30);
        return;
      }
      case "D": drawImg("drum", X + 2, Y, T - 4, T); return;
      case ">": case "<": {
        ctx.fillStyle = "#2a3038"; ctx.fillRect(X, Y + 18, T, T - 18);
        runImg(BL ? "bl-conveyor" : "ob-conveyor", x, y, ch, X, Y - 4, BL ? 34 : 30);
        { ctx.save(); ctx.beginPath(); ctx.rect(X, Y, T, 12); ctx.clip(); ctx.fillStyle = "rgba(255,210,63,.85)"; const off = ((t * 95) % 16) * (ch === ">" ? 1 : -1); for (let i = -1; i < 4; i++) { const cx = X + i * 16 + off, d = ch === ">" ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx, Y + 3); ctx.lineTo(cx + 5 * d, Y + 6); ctx.lineTo(cx, Y + 9); ctx.fill(); } ctx.restore(); }
        return;
      }
    }
  }
  // draw one tile of a run using left cap / middle / right cap slices of a wide piece of art
  function runImg(k, x, y, ch, X, Y, h) {
    const im = img(k); if (!ready(im)) return;
    const same = (c) => c === ch || (ch === ">" && c === "<") || (ch === "<" && c === ">");
    const l = !same(cell(x - 1, y)), r = !same(cell(x + 1, y)), iw = im.naturalWidth, ih = im.naturalHeight, cap = iw * 0.22;
    const sx = l && r ? 0 : l ? 0 : r ? iw - cap * 1.6 : cap, sw = l && r ? iw : l || r ? cap * 1.6 : iw - cap * 2;
    ctx.drawImage(im, sx, 0, sw, ih, X, Y, T + 0.5, h);
  }
  let redWarpC = null;
  function redWarp() { // the blue warp box tinted red, made once
    if (redWarpC) return redWarpC;
    const im = img("warp"); if (!ready(im)) return null;
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext("2d"); x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(210,30,25,.55)"; x.fillRect(0, 0, c.width, c.height);
    return (redWarpC = c);
  }
  function drawImg(k, x, y, w, h) { const im = img(k); if (ready(im)) ctx.drawImage(im, x, y, w, h); }
  function fitImg(k, cx, by, w) { const im = img(k); if (!ready(im)) return; const h = (w * im.naturalHeight) / im.naturalWidth; ctx.drawImage(im, cx - w / 2, by - h, w, h); }
  function drawMover(m) {
    if (BL) { // Back Lot: two-post car lift arm; vertical lifts ride a red post
      const li = img("bl-lift"); if (!ready(li)) return;
      const k = li.naturalWidth / 269, aw = m.w + 22, ah = (62 * aw) / 205, px = m.x + m.w + 8;
      if (m.k === "lift") {
        const top = m.y0 - m.dy - 50, base = m.y0 + 40, pw = 34;
        ctx.drawImage(li, 175 * k, 4 * k, 73 * k, 56 * k, px, top, pw, base - top - 14);
        ctx.drawImage(li, 152 * k, 175 * k, 117 * k, 37 * k, px - 12, base - 16, pw + 24, 16);
      }
      ctx.drawImage(li, 0, 78 * k, 205 * k, 62 * k, m.x - 6, m.y - 5, aw, ah);
      return;
    }
    const im = img("ob-scissor"); if (!ready(im)) return;
    const iw = im.naturalWidth, ih = im.naturalHeight, topH = ih * 0.3;
    if (m.k === "lift") {
      // scissor legs stretch down from the deck to its base below
      const base = m.y0 + 40, legH = Math.max(10, base - m.y - 22);
      ctx.drawImage(im, 0, topH, iw, ih * 0.5, m.x + 8, m.y + 18, m.w - 16, legH);
      ctx.drawImage(im, 0, ih * 0.8, iw, ih * 0.2, m.x + 2, m.y + 18 + legH - 4, m.w - 4, 14);
    }
    ctx.drawImage(im, 0, 0, iw, topH, m.x - 3, m.y - 2, m.w + 6, 24);
  }
  function drawEnt(e) {
    const b = box(e);
    if(e.k==="valleyShot"){ctx.save();ctx.translate(e.x,e.y);ctx.fillStyle=e.kind===2?"#55e5a1":"#d69aff";ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,10,7,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();return;}
    if(e.k==="valleyFoe"){
      // drawn sprites (lt/engine/*): one creature per chamber; chamber 1 alternates Evil Bolt / Evil Nut
      const set = e.kind === 0 ? ((e.ph * 10) % 2 < 1 ? "bolt" : "nut") : ENG_SETS[e.kind];
      const A = ENG_ANIM[set], hFull = (e.kind === 5 ? 86 : 60);
      const fr = e.dead ? A.dead : e.hitUntil > performance.now() ? ({coolant:4,sensor:5}[set] || A.atk) : e.wind > 0 || e.flash > 0 ? A.atk : A.walk[Math.floor((t * 8 + e.ph * 7) % A.walk.length)];
      let im = img("engine/" + set + "_" + fr); const ref = img("engine/" + set + "_" + A.walk[0]);
      if (!ready(im)) im = ref; // frame still loading: hold the walk pose instead of flashing the old placeholder
      if (ready(im) && ready(ref)) {
        const k = hFull / ref.naturalHeight, w = im.naturalWidth * k, h = im.naturalHeight * k;
        ctx.save(); ctx.translate(e.x, e.y);
        if ((e.vx || e.aim || -1) < 0) ctx.scale(-1, 1);
        if (e.dead) { ctx.globalAlpha = Math.max(0, Math.min(1, e.dead / 0.4)); }
        if (e.flash > 0 || e.wind > 0) { ctx.shadowColor = e.kind === 2 ? "#a6ff3a" : "#ffdc55"; ctx.shadowBlur = 14; }
        ctx.drawImage(im, -w / 2, -h + 2, w, h);
        ctx.restore();
        if (e.wind > 0) { ctx.save(); ctx.fillStyle = "#ffdc55"; ctx.font = "bold 19px sans-serif"; ctx.textAlign = "center"; ctx.fillText("!", e.x, e.y - hFull - 8); ctx.restore(); }
        if (e.flash > 0 && e.kind === 1) { ctx.save(); ctx.translate(e.x, e.y - e.h / 2); ctx.strokeStyle = "#fff078"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.aim * 35, -12); ctx.lineTo(e.aim * 65, 8); ctx.lineTo(e.aim * 105, -3); ctx.stroke(); ctx.restore(); }
        return;
      }
      const colors=["#aebbc7","#efb43b","#55d8a0","#75513b","#c185ff","#e1e7ef"],c=colors[e.kind];
      ctx.save();ctx.translate(e.x,e.y-e.h/2);if(e.dead)ctx.rotate(t*8);ctx.lineWidth=3;ctx.strokeStyle="#101820";ctx.fillStyle=c;
      const w=e.w/2,h=e.h/2;
      for(let j of [-1,1]){ctx.beginPath();ctx.moveTo(j*9,h-5);ctx.lineTo(j*13+Math.sin(t*12)*5,h+2);ctx.lineTo(j*19,h+2);ctx.stroke();}
      ctx.beginPath();if(e.kind===0||e.kind===5){for(let j=0;j<6;j++){let a=j*Math.PI/3;let x=Math.cos(a)*w,y=Math.sin(a)*h;j?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();}else if(e.kind===1){ctx.moveTo(-w,h);ctx.quadraticCurveTo(-w-8,-h,0,-h);ctx.quadraticCurveTo(w+8,-h,w,h);ctx.closePath();}else{ctx.ellipse(0,0,w,h,0,0,Math.PI*2);}ctx.fill();ctx.stroke();
      ctx.fillStyle="#fff";for(let j of [-1,1]){ctx.beginPath();ctx.ellipse(j*8,-5,6,8,0,0,Math.PI*2);ctx.fill();ctx.fillStyle="#e42d35";ctx.fillRect(j*8+Math.sign(e.vx)*2-2,-7,4,6);ctx.fillStyle="#fff";}
      ctx.strokeStyle="#18232d";ctx.beginPath();ctx.moveTo(-9,9);ctx.lineTo(9,9);ctx.stroke();
      if(e.kind===1||e.kind===4){ctx.strokeStyle="#ffe66a";ctx.beginPath();ctx.moveTo(-w,-4);ctx.lineTo(-w-8,-13);ctx.lineTo(-w-3,-18);ctx.stroke();}
      if(e.wind>0){ctx.strokeStyle="#ffdc55";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,w+7,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#ffdc55";ctx.font="bold 19px sans-serif";ctx.textAlign="center";ctx.fillText("!",0,-h-12);}
      if(e.flash>0){ctx.strokeStyle="#fff078";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(e.aim*35,-12);ctx.lineTo(e.aim*65,8);ctx.lineTo(e.aim*105,-3);ctx.stroke();}
      ctx.restore();return;
    }
    switch (e.k) {
      case "star": { const im = img("star"); if (!ready(im)) return; const bob = Math.sin(t * 3 + e.x0) * 4, w = 34;
        ctx.save(); ctx.globalAlpha = e.ghost ? 0.35 : 1; ctx.translate(e.x, e.y - 17 + bob); ctx.rotate(Math.sin(t * 2 + e.x0) * 0.15);
        if (!e.ghost) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 5); ctx.fillStyle = "#ffe066"; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.drawImage(im, -w / 2, -w / 2, w, w); ctx.restore(); return; }
      case "warp": case "warpback": {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.save(); ctx.globalAlpha = 0.25 + 0.25 * pulse; ctx.fillStyle = "#6fb6ff"; ctx.beginPath(); ctx.ellipse(e.x, e.y - 30, 46, 40, 0, 0, 7); ctx.fill(); ctx.restore();
        fitImg(e.k === "warp" ? "warp" : "warpback", e.x, e.y + 2, e.k === "warp" ? 70 : 66);
        if (e.k === "warpback") { ctx.fillStyle = "#cfe8ff"; ctx.font = "900 13px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillText("▲", e.x, e.y - 72 - pulse * 5); }
        return; }
      case "gchest": {
        if (!e.open) { ctx.save(); ctx.globalAlpha = 0.3 + 0.2 * Math.sin(t * 5); ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.ellipse(e.x, e.y - 26, 44, 34, 0, 0, 7); ctx.fill(); ctx.restore(); }
        ctx.save(); if (e.open) ctx.globalAlpha = 0.55; fitImg("chest-gold", e.x, e.y + 2, 60); ctx.restore(); return; }
      case "coin": { const s = Math.abs(Math.cos(t * 3 + e.x0 * 0.01)); const im = img("coin"); if (ready(im)) ctx.drawImage(im, e.x - 13 * Math.max(0.25, s), e.y - 26, 26 * Math.max(0.25, s), 26);
        const g = (t * 0.9 + e.x0 * 0.0173) % 2.4; if (g < 0.3 && s > 0.6) { const a = Math.sin((g / 0.3) * Math.PI), gx = e.x + 6, gy = e.y - 20; ctx.globalAlpha = a; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.moveTo(gx, gy - 8 * a); ctx.lineTo(gx + 2, gy - 2); ctx.lineTo(gx + 8 * a, gy); ctx.lineTo(gx + 2, gy + 2); ctx.lineTo(gx, gy + 8 * a); ctx.lineTo(gx - 2, gy + 2); ctx.lineTo(gx - 8 * a, gy); ctx.lineTo(gx - 2, gy - 2); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
        return; }
      case "pan": fitImg("pan", e.x, e.y + 2, 46); return;
      case "sbolt": case "rwrench": case "ninja": case "igun": {
        const H = { sbolt: 62, rwrench: 74, ninja: 56, igun: 64 }[e.k];
        const atk = e.st === "charge" || e.st === "swing" || e.st === "leap" || e.st === "fire" || (e.k === "igun" && e.st === "aim");
        const f = e.dead ? 3 : atk ? 2 : Math.floor(t * (e.st === "wind" ? 0 : 7)) % 2, im = img("en-" + e.k + f);
        if (!ready(im)) return;
        const h = f === 3 ? H * 0.55 : H, w = (h * im.naturalWidth) / im.naturalHeight, sh = e.shake ? (Math.random() - 0.5) * 4 : 0;
        ctx.save(); ctx.translate(e.x + sh, e.y + 3);
        if (e.dead) ctx.globalAlpha = Math.max(0, e.dead / 0.6);
        if ((e.face || Math.sign(e.vx) || -1) > 0) ctx.scale(-1, 1);
        ctx.drawImage(im, -w / 2, -h, w, h); ctx.restore(); ctx.globalAlpha = 1;
        return;
      }
      case "hidewarp": {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        ctx.save(); ctx.globalAlpha = 0.3 + 0.3 * pulse; ctx.fillStyle = "#ff3b2e"; ctx.beginPath(); ctx.ellipse(e.x, e.y - 30, 48, 42, 0, 0, 7); ctx.fill(); ctx.restore();
        const im = redWarp(); if (im) { const w = 70, h = (w * im.height) / im.width; ctx.drawImage(im, e.x - w / 2, e.y + 2 - h, w, h); }
        ctx.fillStyle = "#ffd0c8"; ctx.font = "900 15px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillText("?", e.x, e.y - 74 - pulse * 5);
        return;
      }
      case "tire": case "jack": case "creeper": case "toolcart": {
        const k = e.k, w = { tire: 38, jack: 54, creeper: 56, toolcart: 58 }[k];
        ctx.save(); ctx.translate(e.x, e.y);
        if (e.dead) { ctx.scale(1, 0.4); ctx.globalAlpha = Math.max(0, e.dead / 0.6); }
        if (k === "tire") { ctx.translate(0, -17); ctx.rotate(e.rot || 0); fitImg("tire", 0, 19, w); }
        else if (BL && k === "jack") { if (e.vx > 0) ctx.scale(-1, 1); fitImg("bl-gremlin", 0, 3, 58); }
        else { if (e.vx > 0) ctx.scale(-1, 1); fitImg(k, 0, 2, w); }
        ctx.restore(); return;
      }
      case "piston": { const im = img("tool-piston.webp"); ctx.fillStyle = "#6d7682"; ctx.fillRect(e.x - 6, e.y, 12, e.y0 - e.y); ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.strokeRect(e.x - 6, e.y, 12, e.y0 - e.y); if (ready(im)) { ctx.save(); ctx.translate(e.x, e.y - 30); ctx.rotate(-Math.PI / 2); const w = 70, h = (w * im.naturalHeight) / im.naturalWidth; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); } return; }
      case "gear": { const im = img("gear"); if (ready(im)) { ctx.save(); ctx.translate(e.x, e.y - 20); ctx.rotate(e.rot || 0); ctx.drawImage(im, -24, -24, 48, 48); ctx.restore(); } return; }
      case "crusher": {
        const im = img("bl-crusher"); if (!ready(im)) return;
        const W = 2 * T, sc = W / im.naturalWidth, x0 = e.x - W / 2, sh = e.warn ? (Math.random() - 0.5) * 4 : 0;
        if (e.warn) { ctx.fillStyle = "rgba(255,60,40," + (0.3 + 0.3 * Math.sin(t * 24)) + ")"; ctx.beginPath(); ctx.ellipse(e.x, e.y0 - 3, 40, 7, 0, 0, 7); ctx.fill(); }
        const headY = e.y - 64 * sc;
        ctx.drawImage(im, 0, 0, im.naturalWidth, 52, x0 + sh, e.top, W, 52 * sc);
        ctx.drawImage(im, 0, 52, im.naturalWidth, 106, x0 + sh, e.top + 52 * sc - 1, W, Math.max(4, headY - e.top - 52 * sc + 2));
        ctx.drawImage(im, 0, 158, im.naturalWidth, 64, x0 + sh, headY, W, 64 * sc);
        return;
      }
      case "chain": {
        if (BL) { ctx.strokeStyle = "#7d858f"; ctx.lineWidth = 5; ctx.setLineDash([8, 4]); ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.lineTo(e.x, e.y - e.h - 6); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = "#c0302a"; ctx.fillRect(e.ax - 22, e.ay - 10, 44, 12); ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.strokeRect(e.ax - 22, e.ay - 10, 44, 12); fitImg("bl-engine", e.x, e.y + 14, 70); return; }
        ctx.strokeStyle = "#9aa3ad"; ctx.lineWidth = 4; ctx.setLineDash([7, 4]); ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.lineTo(e.x, e.y - e.h); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#545c66"; ctx.fillRect(e.ax - 14, e.ay - 8, 28, 10);
        fitImg("hoist", e.x, e.y + 4, 54); return;
      }
      case "drop": {
        if (e.warn && !e.falling) { const gy = groundBelow(e.col); ctx.fillStyle = "rgba(255,60,40," + (0.25 + 0.25 * Math.sin(t * 20)) + ")"; ctx.beginPath(); ctx.ellipse(e.col, gy - 3, 20, 6, 0, 0, 7); ctx.fill(); }
        if (e.falling) fitImg(e.kind || "nut", e.x, e.y, 30);
        return;
      }
      case "nut": case "drone": {
        ctx.save(); ctx.translate(e.x, e.y - e.h / 2);
        if (e.dead) { ctx.scale(1, 0.5); ctx.globalAlpha = Math.max(0, e.dead / 0.6); }
        if (e.k === "nut") ctx.rotate(Math.sin(e.rot) * 0.3); else if (e.vx > 0) ctx.scale(-1, 1);
        ctx.scale(1, 1 + Math.sin(t * 40) * 0.015);
        if (BL && e.k === "nut") { if (e.vx > 0) ctx.scale(-1, 1); fitImg("bl-bat", 0, e.h / 2 + 8, 66); }
        else fitImg(e.k === "nut" ? "fly-nut" : "fly-drone", 0, e.h / 2 + 6, e.k === "nut" ? 50 : 64);
        ctx.restore(); return;
      }
      case "diver": {
        const sx = e.shake ? (Math.random() - 0.5) * 5 : 0;
        { const im = img("fly-screw"); if (ready(im)) { const w = 30, h = (w * im.naturalHeight) / im.naturalWidth;
          ctx.strokeStyle = "#7d858f"; ctx.lineWidth = 4; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(e.x, -40); ctx.lineTo(e.x, e.y - h + 4); ctx.stroke(); ctx.setLineDash([]);
          ctx.drawImage(im, e.x + sx - w / 2, e.y - h, w, h); } }
        if (e.st === "hover" && Math.abs(pl.x - e.x) < 160) { ctx.fillStyle = "rgba(255,60,40,.22)"; ctx.fillRect(e.x - 18, e.y, 36, groundBelow(e.x) - e.y); }
        return;
      }
      case "zap": {
        const y = e.y, x0 = e.x - T / 2;
        { const on = e.on, im = img(on ? "ob-zap-on" : "ob-zap-off"); if (ready(im)) { const w = T + 2, h = (w * im.naturalHeight) / im.naturalWidth; ctx.drawImage(im, x0 - 1, y - h + (on ? 4 : 2), w, h); } }
        if (e.warn) {
          ctx.strokeStyle = e.on ? "#bfe9ff" : "rgba(120,190,255,.5)"; ctx.lineWidth = e.on ? 3 : 2; ctx.beginPath();
          for (let k = 0; k < (e.on ? 3 : 1); k++) { let px = x0 + 4, py = y - 4; ctx.moveTo(px, py); for (let s2 = 0; s2 < 6; s2++) { px += (T - 8) / 6; py = y - 4 - Math.random() * (e.on ? 26 : 10); ctx.lineTo(px, py); } }
          ctx.stroke();
          if (e.on) { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(90,170,255,.25)"; ctx.fillRect(x0, y - 30, T, 30); ctx.restore(); }
        }
        return;
      }
      case "bolt": if (e.glob || e.pud) { ctx.save(); ctx.globalAlpha = e.pud ? Math.min(1, e.life * 1.5) * 0.9 : 1; ctx.fillStyle = "#4fe03a"; ctx.strokeStyle = "#0b3d08"; ctx.lineWidth = 3; ctx.beginPath(); if (e.pud) ctx.ellipse(e.x, e.y - 4, 30, 8, 0, 0, 7); else ctx.ellipse(e.x, e.y - 10, 11, 13, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#c8ff9e"; ctx.beginPath(); ctx.arc(e.x - 4, e.y - (e.pud ? 7 : 15), 3, 0, 7); ctx.fill(); ctx.restore(); return; } if (e.wave) { ctx.save(); ctx.globalAlpha = Math.min(1, e.life * 2); if (e.vx < 0) { ctx.translate(e.x, 0); ctx.scale(-1, 1); ctx.translate(-e.x, 0); } fitImg("fx-pound", e.x, e.y + 8, 76); ctx.restore(); return; } if (e.art === "en-bullet") { const im = img("en-bullet"); if (ready(im)) { const w = 34, h = (w * im.naturalHeight) / im.naturalWidth; ctx.save(); ctx.translate(e.x, e.y - 8); if (e.vx > 0) ctx.scale(-1, 1); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore(); } return; } if (e.str) { const im = img("nut"); if (ready(im)) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.spin || 0); ctx.drawImage(im, -14, -14, 28, 28); ctx.restore(); } return; } fitImg(e.art || "nut", e.x, e.y + 11, 24); return;
      case "boss": {
        const SPR = { gunner: ["gk", "shoot", 150], stomper: ["js", "attack", 175], kraken: ["ck", "attack", 150], serpent: ["tb", "attack", 140], vac: ["sv", "attack", 160], king: ["wk", "attack", 190], captain: ["pc", "attack", 185] }[e.kind];
        if (SPR) {
          const atk = { gunner: e.st === "fire", stomper: e.st === "rear" || e.st === "slam", kraken: e.st === "spray", serpent: e.st === "coil" || e.st === "leap", vac: e.st === "suck", king: e.st === "rear" || e.st === "slam", captain: e.st === "coil" || e.st === "leap" }[e.kind] || e.pose > 0;
          const pose = SPR[0] + "-" + (e.st === "dead" ? "dead" : e.inv > 0.5 || e.st === "stun" || (e.st === "dazed" && e.kind === "vac") ? "hit" : atk ? SPR[1] : "idle");
          const im = img(pose); if (!ready(im)) return;
          const sh = e.shake ? (Math.random() - 0.5) * 6 : 0, H = e.st === "dead" ? SPR[2] * 0.62 : SPR[2], W = (H * im.naturalWidth) / im.naturalHeight;
          ctx.save(); ctx.translate(e.x + sh, e.y + 4);
          if (e.inv > 0 && Math.floor(e.inv * 16) % 2) ctx.globalAlpha = 0.45;
          if ((e.st === "fire" ? e.dir : e.face) > 0) ctx.scale(-1, 1);
          ctx.drawImage(im, -W / 2, -H, W, H); ctx.restore(); ctx.globalAlpha = 1;
          if (e.st === "stun" || e.st === "dazed") for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; fitImg("star", e.x + Math.cos(a) * 34, e.y - SPR[2] + Math.sin(a) * 8, 18); }
          return;
        }
        const art = (lvI >= 5 ? "bossb-" : "bossa-") + BOSS_ART[e.kind], sh = e.shake || e.st === "wind" || e.st === "hot" ? (Math.random() - 0.5) * 6 : 0;
        if (e.st === "wait" && !(arena && arena.on)) { ctx.globalAlpha = 0.95; }
        ctx.save(); ctx.translate(e.x + sh, e.y);
        if (e.inv > 0 && Math.floor(e.inv * 16) % 2) ctx.globalAlpha = 0.4;
        if (e.st === "hot") { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,80,30," + (0.3 + 0.2 * Math.sin(t * 20)) + ")"; ctx.beginPath(); ctx.arc(0, -e.h / 2, e.w * 0.75, 0, 7); ctx.fill(); ctx.restore(); }
        if (e.kind === "roller") { ctx.translate(0, -e.h / 2); ctx.rotate(Math.sin(e.rot || 0) * 0.35); fitImg(art, 0, e.h / 2 + 8, e.w + 62); }
        else if (e.kind === "flyer" || e.kind === "magnet") { ctx.rotate(Math.sin(t * 2) * 0.08); fitImg(art, 0, 12, e.w + 62); }
        else { if (e.face > 0 && e.kind === "charger") ctx.scale(-1, 1); if (e.st === "dead") ctx.rotate(e.rot || 0); fitImg(art, 0, 4, e.w + 62); }
        ctx.restore(); ctx.globalAlpha = 1;
        if (e.st === "stun" || e.st === "dazed") for (let k = 0; k < 3; k++) { const a = t * 5 + k * 2.1; fitImg("star", e.x + Math.cos(a) * 34, e.y - e.h - 6 + Math.sin(a) * 8, 18); }
        return;
      }
      case "mechpu": {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.save(); ctx.globalAlpha = 0.2 + 0.2 * pulse; ctx.fillStyle = "#5fb8ff"; ctx.beginPath(); ctx.ellipse(e.x, e.y - 50, 50, 60, 0, 0, 7); ctx.fill(); ctx.restore();
        fitImg("mech-pickup", e.x, e.y - 4 + Math.sin(t * 3) * 4, 64);
        ctx.fillStyle = "#cfe8ff"; ctx.font = "900 12px system-ui,sans-serif"; ctx.textAlign = "center"; ctx.fillText("MECH", e.x, e.y - 98 - pulse * 4); return; }
      case "hmp": drawHMProj(e); return;
      case "wrench": { const im = img("wrench"); if (!ready(im)) return; ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.drawImage(im, -24, -16, 48, 32); ctx.restore(); return; }
      case "pu": { const y = e.y - e.rise * 34; fitImg("pu-" + e.pu, e.x, y + Math.sin(t * 4) * 2, 36); return; }
      case "check": fitImg(e.on ? "ob-flag-green" : "ob-flag-red", e.x + 14, e.y + 2, 62); return;
      case "spring": { const s = e.squash > 0 ? 0.6 : 1; e.squash = (e.squash || 0) - 1 / 60; const im = img("spring"); if (ready(im)) ctx.drawImage(im, e.x - 24, e.y - 30 * s, 48, 30 * s); return; }
      case "exit": {
        const near = Math.abs(pl.x - e.x) < 260 || mode === "drawer";
        let k = near ? "drawer1" : "drawer0";
        if (mode === "drawer") k = drawerT < 0.5 ? "drawer1" : drawerT < 1.1 ? "drawer2" : "drawer3";
        if (near && mode !== "drawer") { ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,200,60," + (0.12 + 0.08 * Math.sin(t * 5)) + ")"; ctx.beginPath(); ctx.arc(e.x, e.y - 40, 90, 0, 7); ctx.fill(); ctx.restore(); }
        const locked = arena && !arena.done;
        if (locked) k = "drawer0";
        const hmDive = hmOn() && k === "drawer2";
        // drawer2 has the 10MM socket painted in: LJ / Zoe (and the Mechanic) dive into the open drawer as themselves instead
        const crewDive = !!CREW[ltChar()] && k === "drawer2";
        fitImg(hmDive || crewDive ? "drawer1" : k, e.x, e.y, 112);
        if (hmDive) { const q = Math.max(0, 1 - (drawerT - 0.5) / 0.6); if (q > 0.05) hmBlit("40,2", e.x, e.y - 34 + (1 - q) * 10, pl.face, q * 0.75, 0, 0, false); }
        if (crewDive) {
          const q = Math.max(0, 1 - (drawerT - 0.5) / 0.6), ci = img(ltChar() + "-j8_top");
          if (q > 0.05 && ready(ci)) {
            const hh = CREW_H[ltChar()] * 0.8 * q, ww = (hh * ci.naturalWidth) / ci.naturalHeight;
            ctx.save(); ctx.translate(e.x + 4, e.y - 26 + (1 - q) * 12); if (pl.face < 0) ctx.scale(-1, 1); ctx.rotate(0.35 * (1 - q));
            ctx.drawImage(ci, -ww / 2, -hh / 2, ww, hh); ctx.restore();
          }
        }
        if (locked && ready(img("ob-chain"))) fitImg("ob-chain", e.x, e.y - 22, 118);
        else if (locked) { ctx.strokeStyle = "#2b2f35"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(e.x - 52, e.y - 90); ctx.lineTo(e.x + 52, e.y - 20); ctx.moveTo(e.x + 52, e.y - 90); ctx.lineTo(e.x - 52, e.y - 20); ctx.stroke(); ctx.strokeStyle = "#c9ced4"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = "#ffd23f"; ctx.fillRect(e.x - 12, e.y - 64, 24, 20); ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.strokeRect(e.x - 12, e.y - 64, 24, 20); ctx.beginPath(); ctx.arc(e.x, e.y - 64, 8, Math.PI, 0); ctx.stroke(); }
        ctx.fillStyle = "#000"; ctx.font = "900 15px system-ui,sans-serif"; ctx.textAlign = "center";
        ctx.fillStyle = lvI === 3 ? "#ffd23f" : "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 4;
        const lab = arena && !arena.done ? "BEAT THE BOSS" : window.LT_LEVELS[lvI].hidden || window.LT_LEVELS[lvI].custom || window.LT_LEVELS[lvI].train ? "ESCAPE" : lvI === 3 ? "GOLDEN DRAWER" : lvI === NLV() - 1 ? "THE GRAND CHEST" : "DRAWER " + (lvI + 2);
        ctx.strokeText(lab, e.x, e.y - 112); ctx.fillText(lab, e.x, e.y - 112);
        return;
      }
    }
  }
  function groundBelow(x) { const cx = Math.floor(x / T); for (let y = 0; y < ROWS; y++) { const ch = cell(cx, y); if (isSolid(ch) || SEMI.includes(ch)) return y * T; } return ROWS * T; }
  function drawChase() {
    const im = img("magnet"); const x = chase.x, y = ROWS * T * 0.55 + Math.sin(t * 6) * 10;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.fillStyle = "rgba(255,60,60,.12)"; ctx.fillRect(x - 600, 0, 680, ROWS * T); ctx.restore();
    if (ready(im)) { const w = 170, h = (w * im.naturalHeight) / im.naturalWidth; ctx.drawImage(im, x - w / 2, y - h / 2, w, h); }
  }
  // face-look anchors per upright frame (frame px): eyes x,y  mouth x,y  top x,y,w  side x,y
  const UFACE = {
    "u-idle_01": [160, 134, 155, 160, 148, 50, 105, 204, 120],
    "u-idle_02": [162, 131, 152, 160, 137, 50, 112, 201, 117],
    "u-run_01": [165, 138, 160, 168, 150, 63, 110, 211, 128],
    "u-run_02": [167, 135, 154, 168, 147, 60, 110, 210, 123],
    "u-run_03": [165, 142, 155, 172, 155, 52, 110, 211, 130],
    "u-run_04": [170, 145, 160, 172, 147, 57, 105, 211, 132],
    "u-jump": [152, 138, 150, 168, 132, 63, 112, 198, 128],
    "u-double_jump": [155, 140, 155, 168, 128, 82, 100, 193, 133],
    "u-fall": [165, 132, 155, 160, 148, 52, 110, 208, 117],
    "u-land": [167, 162, 157, 192, 142, 77, 112, 211, 150],
    "u-hurt": [150, 143, 150, 168, 120, 68, 105, 191, 128],
    "u-victory": [165, 98, 162, 128, 140, 28, 110, 201, 88]
  };
  const UTILT = { "u-double_jump": -0.15, "u-hurt": -0.3 }; // radians, socket leans back on these frames
  function lookAnchors(name) {
    const a = UFACE[name]; if (!a) return null;
    return { eyes: [a[0], a[1], 88], mouth: [a[2], a[3], 68], top: [a[4], a[5], a[6]], side: [a[7], a[8], 80], body: [150, 150, 200] };
  }
  function wornLooks() {
    if (typeof LOOKS === "undefined" || typeof equippedLooks !== "function") return [];
    const eq = equippedLooks();
    return Object.values(eq).map((id) => LOOKS.find((l) => l.id === id)).filter((L) => L && lookImgs[L.id] && lookImgs[L.id].naturalWidth);
  }
  function drawLooks(name, k, w, h, aura) {
    const F = lookAnchors(name); if (!F) return;
    for (const L of wornLooks()) {
      if ((L.slot === "aura") !== aura) continue;
      const im = lookImgs[L.id];
      if (aura) {
        const [cx, cy, bh] = F.body, ph = bh * L.at[1] * k, pw = (im.naturalWidth * ph) / im.naturalHeight;
        ctx.drawImage(im, -w / 2 + cx * k + ph / 2 - pw, -h + cy * k - ph / 2, pw, ph);
        continue;
      }
      const [an, ws, dy, md] = L.at, [ax, ay, aw] = F[an];
      const pw = aw * ws * k, ph = (im.naturalHeight * pw) / im.naturalWidth, cy = -h + (ay + dy * aw) * k;
      const tilt = UTILT[name] || 0;
      if (tilt) { const px = -w / 2 + ax * k, py = cy; ctx.save(); ctx.translate(px, py); ctx.rotate(tilt); ctx.translate(-px, -py); }
      ctx.drawImage(im, -w / 2 + ax * k - pw / 2, md === "c" ? cy - ph / 2 : md === "b" ? cy - ph : cy, pw, ph);
      if (tilt) ctx.restore();
    }
  }
  function drawUpright(c2, name, w) {
    const im = img(name); if (!ready(im)) return false;
    const keep = ctx; ctx = c2;
    try {
      const h = (w * im.naturalHeight) / im.naturalWidth, fk = w / im.naturalWidth;
      drawLooks(name, fk, w, h, true); ctx.drawImage(im, -w / 2, -h, w, h); drawLooks(name, fk, w, h, false);
    } finally { ctx = keep; }
    return true;
  }
  // character pick for Toolbox Adventure: the upright 10mm (default) or the classic rolling socket
  // iOS ignores user-scalable=no, so stop pinch-zoom gestures from shrinking and sliding the game around
  try { for (const ev of ["gesturestart", "gesturechange"]) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }); } catch (e) {}
  const ltChar = () => { const c = localStorage.getItem("tenmm-lt-char"); return c === "roller" || ((c === "lj" || c === "zoe") && crewOn() && crewOwned(c)) ? c : c === "mechanic" && hmUnlocked() ? "mechanic" : "runner"; };
  // the HONESTECH Mechanic unlocks once every main drawer has been cleared (tester mode opens him early)
  function hmUnlocked() { if (!window.LT_MECH) return false; if (tester()) return true; const s = load(); return !!s.hmUnlocked || (NLV() > 0 && [...Array(NLV()).keys()].every((i) => s.done.includes(i))); }
  function drawRoller(s) {
    const hero = typeof heroSprites !== "undefined" && heroSprites.socket;
    if (!hero || !hero.complete || !hero.naturalWidth) return false;
    pl.spin = (pl.spin || 0) + (Math.abs(pl.vx) / 60) * 0.12 + (pl.ground ? 0 : 0.05);
    const k = 0.9 * s, big = hero.naturalHeight > 430, kk = (62 / 430) * k;
    ctx.save(); ctx.translate(pl.x, pl.y + 3 - 31 * k);
    if (pl.face < 0) ctx.scale(-1, 1);
    ctx.rotate(Math.sin(pl.spin) * 0.22 + (pl.hitT > 0 ? -0.4 : 0));
    if (pow.shield) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.strokeStyle = "#6fd3ff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(-12 * k, 0, 52 * k, 40 * k, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    if (big) ctx.drawImage(hero, -87 * k, -33 * k - (typeof LOOK_HEAD !== "undefined" ? LOOK_HEAD : 150) * kk, 131 * k, hero.naturalHeight * kk);
    else ctx.drawImage(hero, -87 * k, -33 * k, 131 * k, 62 * k);
    ctx.restore();
    return true;
  }
  // Premium Lab: render-only effects; no changes to combat or intro timing.
  const labMotion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function labBurst(x,y,p,color,wide) {
    if (!labMotion || !Number.isFinite(x+y) || p<0 || p>=1) return;
    ctx.save(); ctx.globalAlpha=(1-p)*0.8; ctx.strokeStyle=color; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(x,y,8+44*p,8+(wide?16:44)*p,0,0,Math.PI*2); ctx.stroke();
    for(let j=0;j<8;j++){const a=j*Math.PI/4, r=12+42*p;ctx.strokeStyle=j%2?color:"#fff4c7";ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r*(wide?.45:1));ctx.lineTo(x+Math.cos(a)*(r+12*(1-p)),y+Math.sin(a)*(r+12*(1-p))*(wide?.45:1));ctx.stroke();}
    ctx.restore();
  }
  function drawPlayer() {
    if (mode === "intro") labBurst(pl.x,pl.y-8,Math.min(1,drawerT/1.1),hmOn()?"#ffbd54":"#7cddff",true);
    if (mode === "drawer" && drawerT > 0.5) return;
    if (hmOn() && drawHM()) return;
    if (pl.inv > 0 && mode === "play" && Math.floor(pl.inv * 14) % 2) return;
    let set = "idle", fi = 0;
    pl.anim += 1 / 60;
    if (mode === "intro") { set = "win"; fi = Math.min(2, Math.floor(drawerT * 4)); }
    else if (mode === "drawer") { set = "jump"; fi = 2; }
    else if (pl.hitT > 0) { set = "hit"; fi = Math.floor((0.45 - pl.hitT) * 7) % 3; }
    else if (!pl.ground) {
      if (pl.djT > 0) { set = "djump"; fi = Math.min(2, Math.floor((0.4 - pl.djT) * 8)); }
      else if (pl.vy < -150) { set = "jump"; fi = pl.vy < -450 ? 0 : 1; }
      else if (pl.vy < 150) { set = "jump"; fi = 2; }
      else { set = "fall"; fi = Math.floor(pl.anim * 8) % 2; }
    } else if (pl.landT > 0) { set = "land"; fi = pl.landT > 0.07 ? 0 : 1; }
    else if (Math.abs(pl.vx) > 25) { set = "run"; pl.rp = (pl.rp || 0) + (Math.abs(pl.vx) / 60 / 26) * (frSet().run.length / 6); fi = Math.floor(pl.rp) % frSet().run.length; }
    else { set = "idle"; fi = Math.floor(pl.anim * 5) % 4; }
    if (pow && pow.mech > 0 && mode !== "drawer" && mode !== "warp") {
      let mf = "mech-idle" + (1 + (Math.floor(pl.anim * 2.5) % 2));
      if (punchT > 0.2) mf = "mech-wind"; else if (punchT > 0) mf = "mech-punch";
      else if (pl.hitT > 0) mf = "mech-hit";
      else if (!pl.ground) mf = "mech-jump";
      else if (Math.abs(pl.vx) > 25) { pl.rp = (pl.rp || 0) + Math.abs(pl.vx) / 60 / 34; mf = "mech-walk" + (1 + (Math.floor(pl.rp) % 4)); }
      const mi = img(mf);
      if (ready(mi)) {
        const h = 171, w = (h * mi.naturalWidth) / mi.naturalHeight;
        ctx.save(); ctx.translate(pl.x, pl.y + 3); if (pl.face < 0) ctx.scale(-1, 1);
        if (pow.torque > 0) { ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 14); ctx.fillStyle = "hsl(" + ((t * 360) % 360) + ",100%,60%)"; ctx.beginPath(); ctx.ellipse(0, -h * 0.45, w * 0.45, h * 0.52, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
        ctx.drawImage(mi, -w / 2, -h * 0.985, w, h);
        ctx.restore();
      }
      return;
    }
    let s = 1;
    if (mode === "intro") s = Math.min(1, drawerT * 2.2);
    if (mode === "warp") s = Math.max(0.05, 1 - drawerT * 1.5);
    if (ltChar() === "roller" && drawRoller(s)) return;
    const crew = CREW_FR[ltChar()], frs = crew || FR;
    const atk = crew && crewT > 0 && mode === "play" && pl.hitT <= 0;
    const fnm = atk ? ltChar() + "-attack" : frs[set][fi], im = img(fnm);
    if (!ready(im)) return;
    let w = 94 * s, h = (w * im.naturalHeight) / im.naturalWidth;
    // Preserve bent knees while compensating for the jump camera pulling back.

    const customPose = Object.hasOwn(redlineAnchors,fnm);
    if(customPose){
      const jumpScale = redlineJumpScale[fnm];
      const k = (jumpScale || 1) * CREW_H[ltChar()] * s / (ltChar()==="lj" ? 243 : 228);
      w = im.naturalWidth*k; h = im.naturalHeight*k;
    }

    else if (crew) { // one scale per character so a crouch stays shorter than a stand
      const id = img(crew.idle[0]), k = (CREW_H[ltChar()] / (ready(id) ? id.naturalHeight : im.naturalHeight)) * s;
      w = im.naturalWidth * k; h = im.naturalHeight * k;
    }
    ctx.save(); ctx.translate(pl.x, pl.y + 3);
    if (pl.face < 0) ctx.scale(-1, 1);
    if (!customPose) { // squash on landing, stretch on take-off and while flying up or falling fast
      let q = pl.sq || 0; if (!pl.ground && mode === "play") q += Math.max(-0.35, Math.min(0.2, pl.vy / -1800)) * -1;
      if (q) ctx.scale(1 + 0.2 * q, 1 - 0.2 * q);
    }
    if (pl.gliding) { ctx.save(); ctx.globalAlpha = 0.85; const pw = w * 0.9, iy = img("fx-air"); if (ready(iy)) ctx.drawImage(iy, -pw / 2, -8 + Math.sin(t * 20) * 2, pw, pw * iy.naturalHeight / iy.naturalWidth); ctx.restore(); }
    if (pow.torque > 0) { ctx.save(); ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 14); ctx.fillStyle = "hsl(" + ((t * 360) % 360) + ",100%,60%)"; ctx.beginPath(); ctx.ellipse(0, -h * 0.45, w * 0.62, h * 0.55, 0, 0, 7); ctx.fill(); ctx.restore(); }
    if (pow.shield) { ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6); ctx.strokeStyle = "#6fd3ff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -h * 0.42, 40, 44, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    const fk = w / im.naturalWidth, fname = crew ? "" : FR[set][fi];
    if (!crew) drawLooks(fname, fk, w, h, true);
    if (pow.speed > 0) { ctx.globalAlpha = 0.3; ctx.drawImage(im, -w / 2 - 14, -h, w, h); ctx.globalAlpha = 1; }
    ctx.drawImage(im, crew ? 3 - (CREW_AX[fnm] || 0.5) * w : -w / 2, -h, w, h);
    if (!crew) drawLooks(fname, fk, w, h, false);
    ctx.restore();
  }
  function drawFx(f) {
    if (f.k === "hmspark" || f.k === "mfx" || f.k === "pound") labBurst(f.x,f.y,Math.max(0,1-f.t/(f.k==="hmspark"?.18:f.k==="pound"?.45:.4)),f.k==="hmspark"?"#ffcf65":"#83dfff",f.k==="pound");
    if (f.k === "dust") { const k = f.t / f.t0; ctx.globalAlpha = 0.45 * k; ctx.fillStyle = "#d9dee5"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.9 - k), 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
    if (f.k === "ring") { const k = 1 - f.t / f.t0; ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#fff6c2"; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(f.x, f.y, 14 + 46 * k, 6 + 20 * k, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; return; }
    if (f.k === "chip") { ctx.fillStyle = f.c; const s = f.s || 9; ctx.fillRect(f.x - s / 2, f.y - s / 2, s, s); }
    if (f.k === "coinpop") { ctx.globalAlpha = Math.min(1, f.t * 3); fitImg("coin", f.x, f.y, 26); ctx.globalAlpha = 1; }
    if (f.k === "pound") { ctx.globalAlpha = Math.min(1, f.t / 0.25); const w = 150 * (1.25 - f.t * 0.6); fitImg("fx-pound", f.x, f.y + 14, w); ctx.globalAlpha = 1; }
    if (f.k === "hmspark") { ctx.globalAlpha = Math.min(1, f.t / 0.12); hmBlit("1120,0", f.x, f.y, 1, 0.6 + (0.18 - f.t) * 3, 0, 0, false); ctx.globalAlpha = 1; }
    if (f.k === "mfx") { ctx.globalAlpha = Math.min(1, f.t / 0.2); const w = 90 * (1.3 - f.t); fitImg("mech-impact", f.x, f.y + w * 0.3, w); ctx.globalAlpha = 1; }
    if (f.k === "mbreak") { const im = img("mech-break"); if (ready(im)) { ctx.save(); ctx.globalAlpha = Math.min(1, f.t / 0.4); ctx.translate(f.x, f.y + 3); if (f.f < 0) ctx.scale(-1, 1); const h = 171, w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h * 0.985 - (0.8 - f.t) * 30, w, h); ctx.restore(); } }
    if (f.k === "spark") { ctx.globalAlpha = f.t / 0.35; fitImg("star", f.x, f.y + 14, 30 * (1.4 - f.t)); ctx.globalAlpha = 1; }
  }

  // ---------- screens ----------
  function labRewardPanel(c) {
    return '<div class="labRewardGrid"><div><small>COINS COLLECTED</small><b>'+c.got+'</b></div><div><small>COINS AWARDED</small><b class="labCoinCount" data-value="'+c.coins+'">+'+c.coins+'</b></div></div><div class="labRewardNote">'+(c.first?'FIRST CLEAR':'REPLAY REWARD')+'</div>';
  }
  function show(html) { card.innerHTML = html; card.classList.toggle("labBrief",!!card.querySelector("#ltGo")&&!!card.querySelector("#ltTA")); card.classList.toggle("labCelebrate",!!card.querySelector(".labRewardGrid")); const count=card.querySelector(".labCoinCount"); if(count&&!matchMedia("(prefers-reduced-motion: reduce)").matches){const value=Number(count.dataset.value),start=performance.now();const tick=now=>{if(!count.isConnected||card.classList.contains("hidden"))return;const p=Math.min(1,(now-start)/650);count.textContent="+"+Math.round(value*p);if(p<1)requestAnimationFrame(tick)};requestAnimationFrame(tick);} card.classList.remove("hidden", "pop"); void card.offsetWidth; card.classList.add("pop"); }
  function hideCard() { card.classList.add("hidden"); }
  function menu() {
    mode = "menu"; grid = grid || null;
    const s = load(), n = NLV();
    // a drawer opens once the one before it is cleared
    const open = (i) => tester() || i === 0 || s.done.includes(i - 1);
    const names = window.LT_LEVELS.slice(0, n).map((l) => l.name);
    let h = '<img class="ltlogoimg" src="lt/logo.webp" alt="The Toolbox Adventure"><p>Beat the boss guarding each drawer, then jump in. Tap a stop on the map to play.</p>';
    { const ev = window.Feature && Feature.event && Feature.event(); if (ev) h += '<div class="ltevt"><b>' + ev.name + "</b><span>" + ev.desc + "</span></div>"; }
    // lab: LJ and Zoe sit above the map (same unlock / attack system as the live game)
    if (crewOn()) h += '<div class="ltchar"><b>TECHNICIANS</b>' + Object.keys(CREW).map((c) => '<button data-c="' + c + '" class="crew' + (ltChar() === c ? " on" : "") + (crewOwned(c) ? "" : " buy") + '"><img src="lt/' + c + '-idle_01.webp" alt="">' + (crewOwned(c) ? CREW[c] : '<span class="crp"><img src="lt/coin.webp" alt="">' + CREW_COST + "</span>") + "</button>").join("") + '</div>';
    h += '<button class="ltbtn" id="ltValley">DREAM CHRONICLES · CHAPTER 1</button><p class="ltbnote">Join siblings LJ and Zoe to recover the missing 10mm and repair the knock sensor harness.</p>';
    // ---- stage map: drawer 1 at the bottom, stops sit on the bolt path painted in map-bg (724x2172) ----
    const BOLTS = [[280,2000],[317,1924],[455,1869],[410,1811],[280,1771],[325,1713],[455,1637],[360,1559],[317,1469],[452,1401],[400,1340],[319,1241],[465,1163],[409,1104],[328,1010],[470,931],[409,870],[274,817],[323,754],[479,671],[407,590],[331,494],[474,412],[305,326],[307,237],[428,172]];
    // one copy of the toolbox art per 10 drawers, stacked; the bolt path continues up through each copy
    const COP = Math.max(1, Math.ceil(n / 10)), PTS = [];
    for (let k = 0; k < COP; k++) for (const [bx, by] of BOLTS) PTS.push([bx, (COP - 1 - k) * 2172 + by]);
    const span = Math.min(PTS.length - 1, Math.round((BOLTS.length - 1) * (n / 10)));
    const pick = (i) => PTS[Math.round((i * span) / Math.max(1, n - 1))];
    const X = (i) => (pick(i)[0] / 724) * 100, Yp = (i) => (pick(i)[1] / (2172 * COP)) * 100;
    let cur = names.findIndex((_, i) => open(i) && !s.done.includes(i)); if (cur < 0) cur = n - 1;
    h += '<div class="ltmap" style="aspect-ratio:1/' + 3 * COP + ';background-size:100% ' + 100 / COP + '%;background-repeat:repeat-y">';
    if (n > 5) h += '<div class="ltmpart" style="top:' + ((Yp(4) + Yp(5)) / 2) + '%">PART 2 · THE DEEP DRAWERS</div>';
    for (const [k, label] of [[10, "PART 3 · THE BACK LOT"], [15, "PART 4 · THE BODY SHOP"], [20, "PART 5 · THE TIRE SHOP"], [30, "PART 6 · THE PARKING GARAGE"], [40, "PART 7 · THE JUNKYARD GANG"]])
      if (n > k) h += '<div class="ltmpart" style="top:' + ((Yp(k - 1) + Yp(k)) / 2) + '%">' + label + "</div>";
    names.forEach((nm, i) => {
      const done = s.done.includes(i), lock = !open(i), st = ((s.stars && s.stars[i]) || []).length, room = (s.rooms || []).includes(i);
      h += '<button class="ltnode' + (done ? " done" : "") + (lock ? " lock" : "") + (i === cur ? " cur" : "") + (i === 4 ? " gold" : "") + '" data-i="' + i + '" style="left:' + X(i) + "%;top:" + Yp(i) + '%"' + (lock ? " disabled" : "") + ">" +
        "<i>" + (lock ? '<img src="lt/map-lock.webp" alt="locked">' : i + 1) + (done ? '<img class="ck" src="lt/map-done.webp" alt="cleared">' : "") + "</i>" +
        '<span class="nm">' + (i === 4 ? "GOLDEN DRAWER" : nm) + "</span>" +
        (lock ? "" : '<span class="bd"><em class="st">' + st + "/5 stars</em>" + (room ? '<img class="bg" src="lt/map-secret.webp" alt="secret room found">' : "") + (done ? '<em class="ok"><img src="lt/coin.webp" alt="">' + (s.coins[i] || 0) + "</em>" : '<img class="bg" src="lt/map-boss.webp" alt="boss">') + ((s.mis && s.mis[i] || []).filter(Boolean).length ? '<em class="mi">✓' + (s.mis[i] || []).filter(Boolean).length + "/3</em>" : "") + (s.medal && s.medal[i] ? '<em class="md m' + s.medal[i] + '"></em>' : "") + "</span>") + "</button>";
    });
    h += '<img class="ltmhero" src="lt/' + (ltChar() === "mechanic" ? "hm-idle" : CREW[ltChar()] ? ltChar() + "-idle_01" : "u-idle_01") + '.webp" alt="" style="left:' + X(cur) + "%;top:calc(" + Yp(cur) + '% - 34px)">';
    const tot = names.reduce((t, _, i) => t + ((s.stars && s.stars[i]) || []).length, 0);
    h += '</div><div class="ltchar"><b>CHARACTER</b><button data-c="runner" class="' + (ltChar() === "runner" ? "on" : "") + '"><img src="lt/u-idle_01.webp" alt="">RUNNER</button><button data-c="roller" class="' + (ltChar() === "roller" ? "on" : "") + '"><img src="' + (typeof skinSrc === "function" ? skinSrc() : "socket-chrome.webp") + '" alt="">ROLLER</button>' +
      
      '<button data-c="mechanic" class="hmc' + (ltChar() === "mechanic" ? " on" : "") + (hmUnlocked() ? "" : " lock") + '"><img src="lt/hm-idle.webp" alt="">' + (hmUnlocked() ? "MECHANIC" : "LOCKED") + "</button></div>";
    h += '<button class="ltbtn up" id="ltUp">UPGRADES</button>';
    h += "<p class=\"ltmtot\">★ " + tot + "/" + n * 5 + " stars · " + s.done.filter((i) => i < n).length + "/" + n + " drawers cleared</p>";
    // hideouts: secret bad-guy levels behind red toolboxes, one per part
    const hides = window.LT_LEVELS.map((l, i) => [l, i]).filter(([l]) => l.hidden);
    if (hides.length) {
      h += '<div class="lthide"><b>HIDEOUTS</b><span>Find the red toolboxes hidden in the drawers.</span><div>';
      for (const [l, i] of hides) {
        const found = tester() || (s.hide || []).includes(i), done = (s.hideDone || []).includes(i);
        h += '<button class="lthb' + (found ? "" : " lock") + (done ? " done" : "") + '" data-i="' + i + '"' + (found ? "" : " disabled") + "><i>" + (done ? "✓" : found ? "!" : "?") + "</i>" + (found ? l.name : "???") + "</button>";
      }
      h += "</div></div>";
    }
    if (window.LTEdit) h += '<div class="ltbld"><b>LEVEL MAKER</b><span>Build your own drawer square by square: ground, pits, every bad guy, every trap and the boss. Beat it, then share it with friends.</span><button class="ltbtn" id="ltBuild">MAKE A LEVEL</button></div>';
    h += (s.golden ? '<p class="ltgold">Golden 10MM unlocked! Equip it in the Socket Shop.</p>' : '<p class="ltgold">Clear the first 5 drawers to unlock the exclusive <b>Golden 10MM</b> skin.</p>');
    if (tester()) h += '<p class="lttest">Tester mode is on: every drawer is open, but the Golden 10MM is not awarded.</p>';
    const TI = window.LT_LEVELS.findIndex((l) => l.train);
    if (TI >= 0) h += '<button class="ltbtn" id="ltTrain">TRAINING DRAWER' + (s.trained ? " ✓" : "") + "</button>";
    h += '<button class="ltbtn sub" id="ltHow">HOW TO PLAY</button><button class="ltbtn sub" id="ltQuit">BACK TO GARAGE</button>';
    if(window.PressArt){
     h=h.replace(/<img class="ltlogoimg"[^>]*>/,'<button id="boxExit">‹ GARAGE</button><img class="batchLogo" src="redline-art/lt-logo.webp" alt="Toolbox Adventure"><button id="nextDrawer">PLAY DRAWER '+(cur+1)+' <span>➜</span></button>');
    }
    show(h);
    if(window.PressArt){
     card.querySelector("#boxExit").onclick=close;
     card.querySelector("#nextDrawer").onclick=()=>card.querySelector(".ltnode.cur").click();
     const map=card.querySelector(".ltmap");
     const nodes=map.querySelectorAll(".ltnode");
     map.querySelectorAll(".ltmpart").forEach((part,j)=>{const idx=[5,10,15,20,30,40][j];if(nodes[idx])map.insertBefore(part,nodes[idx])});
     map.querySelectorAll(".ltnode").forEach((b,i)=>{
       const a=document.createElement("div");a.className="routeIcon";a.style.backgroundImage="url(fiends.webp)";const f=[4,6,5,11,13,8,9,10,7,12,0,2,3,14,15][i%15];a.style.backgroundPosition=(f%4*100/3)+"% "+(Math.floor(f/4)*100/3)+"%";b.prepend(a);
       b.querySelector("i").textContent=String(i+1).padStart(2,"0");
     });
    }
    const vb = card.querySelector("#ltValley"); if (vb) vb.onclick = () => { let i = window.LT_LEVELS.findIndex(l => l.valley); if (i < 0) { i = window.LT_LEVELS.length; window.LT_LEVELS.push({"name":"VALLEY PLATE RUN","bg":"valley","music":"garage","custom":true,"valley":true,"rows":["................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................","................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................","................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................","................................................................................................................................................................................................................................................................................................................................................................................................................................................................................................",".......................................................o..o..o..................................................o..o............................................................................o..o............................................................................o..o............................................................................o..o............................................................................o..o............................................","..............................o..o....................---------................................................------..........................................................................------..........................................................................------..........................................................................------..........................................................................------...........................................",".............................-------....o..o..o..o...........................................................................o..o..o..o......................................................................o..o..o..o......................................................................o..o..o..o......................................................................o..o..o..o......................................................................o..o..o..o.........................","...................o..o..o.............-------------............o..o..o.............................o..o..o.................-----------..........o..o..o............................o..o..o.................-----------..........o..o..o............................o..o..o.................-----------..........o..o..o............................o..o..o.................-----------..........o..o..o............................o..o..o.................-----------..........o..o..o........","..................----------.............o.....................-----------.........................---------....................................---------..........................---------....................................---------..........................---------....................................---------..........................---------....................................---------..........................---------....................................---------.......","...............o.....................########........o........................................o.....##...#####..o..........................o#######...........................o.....##...#####..o..........................o#######...........................o.....##...#####..o..........................o#######...........................o.....##...#####..o..........................o#######...........................o.....##...#####..o..........................o#######.............","..@...o......########.......o.....o..########.....##########.o.............o.........o....############...###############.o..........###############...#####..o.......o....############...###############.o..........###############...#####..o.......o....############...###############.o..........###############...#####..o.......o....############...###############.o..........###############...#####..o.......o....############...###############.o..........###############...####X..o..","#####################....####################.....################....################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...##########","#####################....####################.....################....################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...################################...#######################....###############...##########"],"ext":[],"tips":[]}); } valleyStory(i); };
    const tb = card.querySelector("#ltTrain"); if (tb) tb.onclick = () => { say("grab"); play(TI); };
    card.querySelectorAll(".ltnode").forEach((b) => (b.onclick = () => { if (b.disabled) return;
      if (+b.dataset.i === 0 && TI >= 0 && !s.trained && !s.done.length) {
        show('<div class="ltlogo">FIRST TIME HERE?</div><img class="ltclr" src="lt/u-idle_01.webp" alt=""><p>Play the 1-minute Training Drawer to learn the moves, or jump straight into Drawer 1.</p><button class="ltbtn" id="ltT1">PLAY TRAINING</button><button class="ltbtn sub" id="ltT2">SKIP TO DRAWER 1</button>');
        card.querySelector("#ltT1").onclick = () => { say("grab"); play(TI); };
        card.querySelector("#ltT2").onclick = () => { const s2 = load(); s2.trained = true; store(s2); say("grab"); play(0); };
        return;
      } const hero = card.querySelector(".ltmhero"); hero.style.left = b.style.left; hero.style.top = "calc(" + b.style.top + " - 34px)"; hero.classList.add("hop"); say("grab"); setTimeout(() => drawerCard(+b.dataset.i), 420); }));
    const cn = card.querySelector(".ltnode.cur"); if (cn && !card.querySelector("#ltValley")) setTimeout(() => cn.scrollIntoView({ block: "center" }), 30);
    card.querySelector("#ltQuit").onclick = close;
    card.querySelector("#ltUp").onclick = () => { say("grab"); upgrades(); };
    const bb = card.querySelector("#ltBuild"); if (bb) bb.onclick = () => { say("grab"); window.LTEdit.list(); };
    card.querySelectorAll(".ltchar button").forEach((b) => (b.onclick = () => {
      const cc = b.dataset.c;
      if (CREW[cc] && !crewOwned(cc)) {
        const can = totalCoins >= CREW_COST;
        show('<div class="ltlogo">' + CREW[cc] + '</div><img class="ltclr" src="lt/' + cc + '-victory.webp" alt="" style="width:120px"><p><b>' + CREW[cc] + '</b> runs and double jumps like the 10MM and has a <b>' + CREW_MOVE[cc] + '</b> button that knocks out bad guys and hits bosses you can stomp.</p><p>Unlock for <b>' + CREW_COST + ' coins</b>. You have <b>' + totalCoins + '</b>.</p>' + (can ? '<button class="ltbtn" id="ltCrewBuy">UNLOCK FOR ' + CREW_COST + ' COINS</button>' : '<p class="ltbnote">Earn coins in the drawers and the main game, or buy coins in the shop.</p>') + '<button class="ltbtn sub" id="ltBack">BACK</button>');
        const bb = card.querySelector("#ltCrewBuy");
        if (bb) bb.onclick = () => {
          if (totalCoins < CREW_COST) return;
          totalCoins -= CREW_COST;
          let own = []; try { own = JSON.parse(localStorage.getItem("tenmm-lt-crew") || "[]"); } catch (e) {}
          try { localStorage.setItem("tenmm-coins", totalCoins); localStorage.setItem("tenmm-lt-crew", JSON.stringify([...new Set([...own, cc])])); localStorage.setItem("tenmm-lt-char", cc); const q = document.getElementById("coinsCount"); if (q) q.textContent = totalCoins; } catch (e) {}
          say("power"); haptic("success"); menu();
        };
        card.querySelector("#ltBack").onclick = menu;
        return;
      }
      if (b.dataset.c === "mechanic" && !hmUnlocked()) {
        say("grab");
        show('<div class="ltlogo">HONESTECH MECHANIC</div><img class="ltclr" src="lt/hm-idle.webp" alt="" style="width:110px"><p>The fighter from <b>HONESTECH Arena</b> is locked in the toolbox.</p><p>Clear all ' + NLV() + ' drawers with the 10MM to unlock him. You\'re at ' + s.done.filter((i) => i < NLV()).length + "/" + NLV() + '.</p><p class="ltbnote">He plays the same drawers with punches, kicks, an impact gun, a torque wrench, a pry bar uppercut, the air hammer drop, a sweep and a block.</p><button class="ltbtn" id="ltBack">BACK</button>');
        card.querySelector("#ltBack").onclick = menu; return;
      }
      localStorage.setItem("tenmm-lt-char", b.dataset.c); if (b.dataset.c === "mechanic") hmPreload(); say("grab"); haptic("light"); menu(); }));
    card.querySelectorAll(".lthb").forEach((b) => (b.onclick = () => { if (b.disabled) return; say("grab"); hideFrom = null; play(+b.dataset.i); }));
    card.querySelector("#ltHow").onclick = () => {
      show('<div class="ltlogo">HOW TO PLAY</div><ul class="lthow"><li><b>◀ ▶</b> walk and run. Hold to pick up speed.</li><li><b>JUMP</b>: hold for a higher jump, tap again in the air for a double jump.</li>' + (hmUnlocked() ? '<li><b>HONESTECH MECHANIC</b>: D-pad to move and crouch; ▲ also jumps. PUNCH and KICK (tap again for combos), <b>▼+KICK</b> sweep, <b>▲+PUNCH</b> pry bar uppercut (also opens ? blocks above), GUN fires a 3-bolt burst, SPECIAL throws the torque wrench, and in the air <b>SPECIAL</b> or <b>▼+PUNCH</b> is the air hammer drop. Hold BLOCK to stop bad guys and bullets in front of you. He still stomps and double jumps.</li>' : "") + '<li>Bonk <b>? blocks</b> and <b>crates</b> from below. Some blocks are invisible.</li><li>Stomp rolling tires, floor jacks and creepers. Pistons, gears, chains and falling parts can\'t be stomped.</li><li>Flying nuts and meters can be stomped. Hanging screws drop when you walk under them, so keep moving.</li><li>Shiny floors are slippery, cracked wood ledges crumble, and blue floor strips zap when they spark.</li><li>A <b>boss</b> guards every drawer. Stomp it to unlock the drawer.</li><li>Touch the <b>red flag</b> to save a checkpoint.</li><li>3 hits or a fall sends you back to your last checkpoint.</li><li>Jump into the <b>open drawer</b> to finish the level.</li><li>Some drawers hide a glowing <b>ratchet</b> before the boss. Grab it to ride the <b>Ratchet Mech</b>: tap PUNCH to hit the boss head-on. It has 3 armor plates, and beating the boss in it pays a bonus.</li><li><b>Wrench Toss</b>, <b>Ground Pound</b> and <b>Air Compressor</b> stay with you until you take 2 hits.</li><li>Grab a power you already have and it goes in your <b>tool bag</b> (top right, holds 3, kept between drawers). Tap it to use it when you need it, like at a boss.</li><li>New power-ups: <b>Wrench Toss</b> and <b>Ground Pound</b> add a button next to JUMP. <b>Air Compressor</b>: hold JUMP while falling to float. <b>Lucky Socket</b> doubles coins. <b>Extra Heart</b> gives a 4th hit point for that drawer.</li><li>The <b>shield</b> has no timer. It stays on until it blocks one hit, and it shows next to your hearts.</li><li>Every drawer hides <b>5 stars</b>. Every 10 stars you find pays <b>100 coins</b> to your shop wallet. Clearing a drawer the first time pays every coin you grab; replays pay a quarter.</li><li>Walk into a <b>blue toolbox</b> to drop into a secret room. Open the gold chest for a <b>Torque Star</b>. It starts when you climb back up: 10 seconds of smashing through anything.</li></ul><button class="ltbtn" id="ltBack">GOT IT</button>');
      card.querySelector("#ltBack").onclick = menu;
    };
  }
  // Ratchet Mech: 3 random drawers per session get a mech pickup before the boss arena
  let mechSet = null;
  function pickMech() { const a = [...Array(NLV()).keys()].sort(() => Math.random() - 0.5); mechSet = new Set(a.slice(0, 3)); }
  const music = (w) => { try { window.startMusic && startMusic(w); } catch (e) {} };
  function play(i, ta) {
    for(let n=2;n<=6;n++)img("lt/bg-valley-"+n+".jpg");
    if(window.LT_LEVELS[i]?.valley)for(const set in ENG_ANIM)for(let n=1;n<=6;n++)if(set!=="boss"||n<=5)img("engine/"+set+"_"+n); // preload creature frames so none pop in mid-fight
    valleyChamber=0; valleyCalm=3; valleyFound=new Set(); valleySeen=new Set();
    music(window.LT_LEVELS[i]?.valley ? "loc_valley" : "lostbox");
    if (mainDrawer(i)) levelInfo(i); // counted now, never in the middle of a run
    run = { hits: 0, kills: 0, stars: new Set(), time: 0, ta: !!ta && mainDrawer(i) };
    if (root) { root.classList.toggle("ta", run.ta); root.classList.toggle("valley-ui", !!window.LT_LEVELS[i]?.valley); }
    if (!document.getElementById("valley-controls")) { const st=document.createElement("style"); st.id="valley-controls"; st.textContent=`.valley-ui .ltpad button{border:3px solid #9baab8!important; border-radius:24px!important; box-shadow:inset 0 0 0 3px #101923,inset 0 5px 5px #ffffff50,0 5px 0 #080c10!important;font-weight:1000!important;text-shadow:0 2px 2px #000}.valley-ui .ltpad .ltl,.valley-ui .ltpad .ltr{background:linear-gradient(#435568,#18232f 48%,#101923)!important;color:white!important}.valley-ui .ltpad .lta{background:linear-gradient(#ff5657,#c80e20 48%,#820719)!important;color:white!important}.valley-ui .ltpad .ltj{background:linear-gradient(#fff3a0,#ffc62b 48%,#d88a06)!important;color:#171009!important;text-shadow:none!important;border-color:#ffe6a1!important}`;document.head.appendChild(st); }
    if (!mechSet) pickMech();
    hmChar = ltChar() === "mechanic"; if (hmChar) hmPreload();
    if (root) root.querySelector(".ltpad").classList.toggle("hm", hmChar);
    for (const k in key) key[k] = false;
    hideCard(); collected = new Set(); pow = null; stash = null; inRoom = false; hitStop = 0; fit();
    startLevel(i); coinsRun = 0; hud.Coins.textContent = 0;
    mode = "intro"; drawerT = 0;
    try { window.stopMusic && stopMusic(); window.startMusic && startMusic("level"); } catch (e) {}
  }
  function pauseMenu() {
    if (mode !== "play") return;
    mode = "pause"; for (const k in key) key[k] = false;
    show('<div class="ltlogo">PAUSED</div><button class="ltbtn" id="ltRes">RESUME</button><button class="ltbtn sub" id="ltRe">RESTART DRAWER</button><button class="ltbtn sub" id="ltMenu">' + (window.LT_LEVELS[lvI].custom && !window.LT_LEVELS[lvI].valley && window.LTEdit ? window.LTEdit.pauseLabel() : "ALL DRAWERS") + "</button>");
    card.querySelector("#ltRes").onclick = () => { hideCard(); mode = "play"; last = performance.now(); };
    card.querySelector("#ltRe").onclick = () => play(lvI, run.ta);
    card.querySelector("#ltMenu").onclick = () => (window.LT_LEVELS[lvI].custom && window.LTEdit ? window.LTEdit.fromPause() : menu());
  }
  function valleyStory(i) {
    const pages=["Late night at HONESTECH","Just a little more","The missing 10mm","Asleep at the workbench","Into the dream","Inside the engine","Your mission"];
    let n=0;
    const render=()=>{show('<div class="ltlogo">'+pages[n]+'</div><img src="lt/valley-intro-'+(n+1)+'.webp" alt="'+pages[n]+'" style="display:block;width:100%;max-height:55dvh;object-fit:contain;border-radius:8px;background:#0c0c12"><p class="ltbnote">'+(n+1)+' / '+pages.length+'</p><button class="ltbtn" id="dreamNext">'+(n===6?'LET’S GO!':'CONTINUE')+'</button><button class="ltbtn sub" id="dreamSkip">SKIP STORY</button>');card.querySelector("#dreamNext").onclick=()=>{if(++n===pages.length)play(i);else render();};card.querySelector("#dreamSkip").onclick=()=>play(i);};
    render();
  }
  function valleyRepair() {
    const steps=["Identify damaged wire","Cut out damaged section","Strip wire ends","Crimp sealed repair splices","Heat seal the splices","Test continuity","Secure harness in clips"];
    let n=0, mistakes=0;
    const render=()=>{
      if(n===steps.length){show('<div class="ltlogo">MISSION COMPLETE</div><p>10mm recovered · Knock sensor harness repaired · Continuity passed</p><p>Repair errors: '+mistakes+'</p><p class="ltbnote">Training mission — no wallet rewards yet.</p><button class="ltbtn" id="ltMenu">BACK TO ADVENTURE</button>');card.querySelector("#ltMenu").onclick=menu;return;}
      const options=[n,(n+2)%steps.length,(n+4)%steps.length].sort((a,b)=>((a*3+n)%7)-((b*3+n)%7));
      show('<div class="ltlogo">KNOCK SENSOR REPAIR</div><p>10mm socket recovered! Select the next repair operation.</p><p>STEP '+(n+1)+' / '+steps.length+' · Errors '+mistakes+'</p><div style="height:12px;background:#222;border-radius:8px;overflow:hidden"><div style="height:100%;background:#ffc62b;width:'+(100*n/steps.length)+'%"></div></div>'+options.map(i=>'<button class="ltbtn" data-repair="'+i+'">'+steps[i]+'</button>').join('')+'<p id="repairHint" aria-live="polite"></p>');
      card.querySelectorAll("[data-repair]").forEach(b=>b.onclick=()=>{if(Number(b.dataset.repair)===n){n++;render();}else{mistakes++;card.querySelector("#repairHint").textContent="Not yet — follow the repair sequence.";b.disabled=true;}});
    };render();
  }
  function showClear() {
    if (window.LT_LEVELS[lvI].valley) { valleyRepair(); return; }
    if (window.LT_LEVELS[lvI].train) {
      say("win"); haptic("success");
      show('<div class="ltlogo">TRAINING DONE!</div><img class="ltclr" src="lt/u-victory.webp" alt=""><p>You know the moves: run, jump, double jump, stomp, bonk blocks and beat the boss. Now find the real drawers!</p><p class="ltbnote">Training pays no coins.</p><button class="ltbtn" id="ltNext">PLAY DRAWER 1</button><button class="ltbtn sub" id="ltMenu">ALL DRAWERS</button>');
      card.querySelector("#ltNext").onclick = () => play(0);
      card.querySelector("#ltMenu").onclick = menu;
      return;
    }
    if (window.LT_LEVELS[lvI].custom && window.LTEdit) { say("win"); haptic("success"); window.LTEdit.cleared(clearInfo); return; }
    if (window.LT_LEVELS[lvI].hidden) {
      const c = clearInfo, back = hideFrom;
      let h = '<div class="ltlogo">HIDEOUT CLEARED!</div><img class="ltclr" src="lt/en-sbolt3.webp" alt=""><p>' + window.LT_LEVELS[lvI].name + ": the gang is down!</p><p>" + c.coins + " coins" + (c.first ? " (includes the +" + HIDE_BONUS + " hideout bonus)" : "") + " added to your wallet." + (c.first ? "" : " Replays pay a quarter of the " + c.got + " you grabbed.") + "</p>";
      h += labRewardPanel(c); h += (back != null ? '<button class="ltbtn" id="ltNext">' + (hideSave && hideSave.lvI === back ? "CONTINUE DRAWER " : "BACK TO DRAWER ") + (back + 1) + "</button>" + (hideSave && hideSave.lvI === back ? '<p class="ltbnote">You pick up right where you left off, at the red toolbox.</p>' : "") : "") + '<button class="ltbtn' + (back != null ? " sub" : "") + '" id="ltMenu">ALL DRAWERS</button>';
      show(h); say("win"); haptic("success");
      const nx = card.querySelector("#ltNext"); if (nx) nx.onclick = () => { if (hideSave && hideSave.lvI === back) resumeDrawer(); else { hideFrom = null; play(back); } };
      card.querySelector("#ltMenu").onclick = () => { hideFrom = null; hideSave = null; menu(); };
      return;
    }
    const c = clearInfo, last5 = lvI === 4, fin = lvI === NLV() - 1;
    let h = '<div class="ltlogo">' + (fin ? "ALL " + NLV() + " DRAWERS CLEARED!" : last5 ? "TOOLBOX ADVENTURE COMPLETE!" : "DRAWER " + (lvI + 1) + " CLEAR!") + '</div><img class="ltclr" src="lt/' + (last5 ? "golden-racer" : fin ? "u-victory" : window.PressArt ? "drawer1" : "drawer3") + '.webp" alt=""><p>' + c.coins + (c.coins === 1 ? " coin" : " coins") + " added to your wallet" + (c.first ? "" : " (replays pay a quarter of the " + c.got + " you grabbed)") + " · " + fmtT(c.time) + "</p>";
    h += labRewardPanel(c); if (c.dbl) h += '<p class="ltbnote">DOUBLE COIN WEEKEND: drawer coins doubled!</p>';
    if (c.sc) {
      const sc = c.sc;
      if (run.ta) h += '<div class="ltta res"><b>TIME ATTACK · ' + fmtT(sc.time) + (sc.newBest ? " · NEW BEST!" : "") + '</b><div class="ltmed"><span class="m' + (sc.medal || 0) + ' got big"><i></i>' + (sc.medal ? MEDAL[sc.medal] + " MEDAL" : "NO MEDAL · gold is " + fmtT(levelInfo(lvI).med[0]).slice(0, -2)) + "</span></div>" + (sc.medalPay ? "<p>+" + sc.medalPay + " medal coins</p>" : "") + "</div>";
      else if (sc.newBest) h += '<p class="ltbnote">New best time! Try TIME ATTACK to earn medals.</p>';
      if (sc.mis.length) h += '<div class="ltmis res"><b>MISSIONS COMPLETE</b>' + sc.mis.map((m) => '<div class="ok"><i>✓</i><span>' + m + "</span><em>+" + MIS_PAY * (evt() === "missions" ? 2 : 1) + "</em></div>").join("") + "</div>";
    }
    if (c.hm) h += '<div class="ltreward"><img src="lt/hm-idle.webp" alt="HONESTECH Mechanic" style="width:120px"><b>HONESTECH MECHANIC UNLOCKED!</b><span>The fighter from HONESTECH Arena joins Toolbox Adventure. Pick him under CHARACTER and replay any drawer with punches, kicks, the impact gun and more.</span></div>';
    if (c.golden) h += '<div class="ltreward"><img src="socket-golden10.webp" alt="Golden 10MM"><b>GOLDEN 10MM UNLOCKED!</b><span>Equip it in the Socket Shop. It\'s yours for good.</span></div>';
    else if (last5 && tester()) h += '<p class="lttest">Tester mode: the Golden 10MM is only awarded on a real run.</p>';
    if (last5) h += '<p>Part 2 is open: 5 deeper drawers with tougher bosses.</p>';
    if (run.ta) h += '<button class="ltbtn ta" id="ltAgain">TRY AGAIN</button>';
    h += fin ? '<button class="ltbtn' + (run.ta ? " sub" : "") + '" id="ltNext">ALL DRAWERS</button>' : '<button class="ltbtn' + (run.ta ? " sub" : "") + '" id="ltNext">' + (run.ta ? "NEXT DRAWER" : "OPEN DRAWER " + (lvI + 2)) + '</button><button class="ltbtn sub" id="ltMenu">ALL DRAWERS</button>';
    show(h);
    say("win"); haptic("success");
    card.querySelector("#ltNext").onclick = () => (fin ? menu() : run.ta ? drawerCard(lvI + 1) : play(lvI + 1));
    const ag = card.querySelector("#ltAgain"); if (ag) ag.onclick = () => play(lvI, true);
    const m = card.querySelector("#ltMenu"); if (m) m.onclick = menu;
  }
  function openLostBox() {
    build(); preload(); mechSet = null;
    root.classList.remove("hidden"); open = true;
    try { window.hideHome && hideHome(); } catch (e) {}
    fit(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    if (!grid) { startLevel(0); mode = "menu"; }
    loading(menu);
  }
  // logo + progress bar until the main art is in (at most a few seconds), so nothing pops in
  function loading(then) {
    const keys = [...new Set(Object.values(FR).flat())].concat(["logo", "map-bg", "t-square", "qblock", "coin", "drawer3", "map-node", "map-lock"]);
    const done = () => keys.filter((k) => ready(img(k))).length;
    if (done() >= keys.length) return then();
    show('<img class="ltlogoimg" src="lt/logo.webp" alt="Toolbox Adventure"><div class="ltload"><i></i></div><p class="ltloadp">Opening the toolbox…</p>');
    const bar = card.querySelector(".ltload i"), t0 = performance.now();
    const step = () => {
      if (!open || !bar.isConnected) return;
      const n = done(); bar.style.width = Math.round((100 * n) / keys.length) + "%";
      if (n >= keys.length || performance.now() - t0 > 6000) setTimeout(then, 150); else setTimeout(step, 90);
    };
    step();
  }
  function close() {
    window.valleyAmbience?.(null);
    open = false; cancelAnimationFrame(raf); root.classList.add("hidden"); hideCard(); grid = null;
    try { window.stopMusic && stopMusic(); } catch (e) {}
    try { window.showHome && showHome(false); } catch (e) {}
  }
  // ---- test hooks: run the real player physics with hazards off and movers frozen at a fraction of their path ----
  function probeSetup(i, room) { startLevel(i, false, room ? window.LT_LEVELS[i].room : undefined); mode = "play"; return { W, movers: movers.map((m) => ({ x0: m.x0, y0: m.y0, dx: m.dx, dy: m.dy, w: m.w, k: m.k })), rows: grid.map((r) => r.join("")) }; }
  function probe(x, y, dir, da, vy0, fr) {
    movers.forEach((m, k) => { const f = fr[k] || 0; m.x = m.x0 + m.dx * f; m.y = m.y0 - m.dy * f; m.vx = m.vy = 0; });
    mode = "play"; pl.x = x; pl.y = y; pl.vx = dir * P.MAXV; pl.vy = vy0; pl.ground = vy0 === 0 && dir === 0; pl.jumps = vy0 < 0 ? 1 : 0; pl.inv = 99; pl.on = null; pl.coyote = 0;
    key.L = dir < 0; key.R = dir > 0; key.J = vy0 < 0; pl.held = vy0 < 0; jumpBuf = 0;
    let tt = 0;
    for (let n = 0; n < 480; n++) {
      tt += STEP;
      if (da != null && pl.jumps === 1 && tt >= da) { key.J = true; jumpBuf = 0.1; }
      stepPlayer(STEP);
      if (pl.ground && tt > 0.03) break;
      if (mode !== "play") break;
    }
    key.L = key.R = key.J = false;
    return { x: pl.x, y: pl.y, ground: pl.ground, on: pl.on ? movers.indexOf(pl.on) : -1, mode };
  }
  // test hook: stand under a block, jump (and double jump if needed) and report whether it opened
  function probeBlock(i, cx, cy) {
    startLevel(i); mode = "play";
    let fy = cy + 1; while (fy < ROWS && !isSolid(cell(cx, fy)) && cell(cx, fy) !== "-") fy++;
    for (const dbl of [false, true]) {
      startLevel(i); mode = "play";
      Object.assign(pl, { x: cx * T + T / 2, y: fy * T, vx: 0, vy: 0, ground: true, jumps: 0, inv: 99, on: null });
      key.J = true; jumpBuf = 0.1;
      for (let n = 0; n < 240; n++) { if (dbl && n === 30) jumpBuf = 0.1; stepPlayer(STEP); if (grid[cy][cx] !== window.LT_LEVELS[i].rows[cy][cx]) { key.J = false; return true; } }
      key.J = false;
    }
    return false;
  }
  // ---- level maker: show a level frozen with the real art, and turn a tap into a grid cell ----
  function editShow(i, camX, z) {
    startLevel(i); mode = "edit"; zoom = z || 1; key.L = key.R = key.J = false;
    cam = Math.max(0, Math.min(Math.max(0, W * T - VW()), camX || 0));
    return { cam, W, vw: VW() };
  }
  function editCell(clientX, clientY) {
    const r = cv.getBoundingClientRect(), k = scale * zoom, oy = cv.height / k - ROWS * T;
    const wx = cam + ((clientX - r.left) * dpr) / k, wy = ((clientY - r.top) * dpr) / k - oy;
    return { x: Math.floor(wx / T), y: Math.floor(wy / T), wx, wy };
  }
  const editPx = () => dpr / (scale * zoom); // world pixels per CSS pixel
  window.LostBox = { _gcSync: gcSync, achList, _edit: { show: editShow, cell: editCell, px: editPx, root: () => root, fit: () => fit(), cam: () => cam, setCam: (x) => { cam = Math.max(0, Math.min(Math.max(0, W * T - VW()), x)); return cam; }, vw: () => VW(), img: (k) => img(k), ready: (im) => ready(im) }, drawUpright, _ui: { show, hideCard, menu, play, card: () => card, say: (k) => say(k), haptic: (k) => haptic(k), idle: () => { mode = "menu"; } }, _run: (n) => { for (let i = 0; i < n; i++) tick(STEP); }, _probeBlock: probeBlock, _probe: probe, _probeSetup: probeSetup, open: openLostBox, close, _dbg: () => ({ pl, ents, movers, cam, mode, hp, pow, lvI, coinsRun, grid, chase, cp, viewW, zoom, scale, cvh: cv.height, cvw: cv.width }), _play: play, _press: press, _key: key, _hurt: (s) => hurt(s), _mech: (a) => { mechSet = new Set(a); }, _hm: () => ({ hm, boss, arena, hmOn: hmOn(), unlocked: hmUnlocked() }) };
})();
