// Sound upgrade: richer synthesized SFX (no audio files), extra soundtrack songs, and volume settings.
// Loaded after game.js; replaces the global sfx() and wraps startMusic().
(function () {
  "use strict";
  let bus = null, nbuf = null;
  const vol = (k, d) => { const v = settings[k]; return typeof v === "number" ? v : d; };
  function ctx() {
    if (!audioCtx || audioCtx.state !== "running") return null;
    // the audio engine can be rebuilt (audioReset): sounds must go to the new one, not the closed one
    if (bus && bus.context !== audioCtx) { bus = null; nbuf = null; }
    if (!bus) { bus = window.SFX_BUS = audioCtx.createGain(); const lim = audioCtx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.15; bus.connect(lim).connect(audioCtx.destination); }
    bus.gain.value = 1.1 * vol("sfxVol", 1);
    if (!nbuf) {
      nbuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 1.2, audioCtx.sampleRate);
      const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return audioCtx;
  }
  // tone: pitch sweep with a fast attack and exponential decay
  function tone(f0, f1, dur, wave, v, at, dt) {
    const c = audioCtx, t = c.currentTime + (dt || 0), o = c.createOscillator(), g = c.createGain();
    o.type = wave || "sine"; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (at || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.03);
  }
  // nz: filtered noise burst (type: lowpass/highpass/bandpass), optional filter sweep
  function nz(dur, v, type, f, q, dt, f2) {
    const c = audioCtx, t = c.currentTime + (dt || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = nbuf; fl.type = type || "lowpass"; fl.frequency.setValueAtTime(f || 1000, t); fl.Q.value = q || 1;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  }
  // metallic ring: a few inharmonic partials, the sound of steel tools
  function ring(base, dur, v, dt) { for (const [m, a] of [[1, 1], [2.76, 0.5], [5.4, 0.28], [8.9, 0.14]]) tone(base * m, base * m * 0.995, dur / (1 + m * 0.25), "sine", v * a, 0.002, dt); }
  const R = {
    jump: () => { tone(330, 720, 0.13, "square", 0.05); nz(0.1, 0.03, "bandpass", 1800, 1.2, 0, 4200); },
    flap: () => { tone(560, 900, 0.07, "triangle", 0.07); tone(720, 1150, 0.07, "triangle", 0.05, 0.004, 0.05); },
    land: () => { tone(140, 60, 0.12, "sine", 0.16); nz(0.06, 0.06, "lowpass", 900); ring(1250, 0.12, 0.025); },
    coin: () => { tone(988, 988, 0.07, "square", 0.04); tone(1319, 1319, 0.28, "square", 0.045, 0.004, 0.07); tone(2637, 2637, 0.2, "sine", 0.02, 0.004, 0.07); },
    grab: () => R.coin(),
    miss: () => { tone(330, 200, 0.16, "square", 0.05); tone(250, 150, 0.2, "triangle", 0.06, 0.006, 0.08); },
    hit: () => { nz(0.09, 0.22, "bandpass", 2600, 3); ring(420, 0.45, 0.07); tone(120, 50, 0.22, "sine", 0.22); },
    hurt: () => { nz(0.08, 0.2, "bandpass", 1800, 2); tone(420, 110, 0.3, "sawtooth", 0.07); tone(160, 55, 0.25, "sine", 0.2); },
    crash: () => R.hit(),
    stomp: () => { tone(240, 80, 0.12, "square", 0.08); nz(0.07, 0.1, "lowpass", 1400); tone(500, 900, 0.09, "triangle", 0.05, 0.004, 0.06); },
    bosshit: () => { tone(180, 45, 0.35, "sine", 0.3); nz(0.12, 0.25, "bandpass", 1500, 2); ring(300, 0.6, 0.06); tone(700, 1100, 0.12, "square", 0.04, 0.004, 0.1); },
    crate: () => { nz(0.16, 0.2, "bandpass", 700, 1.5); nz(0.08, 0.12, "highpass", 3000, 1, 0.04); tone(160, 90, 0.1, "triangle", 0.1); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => { tone(f, f, 0.18, "square", 0.04, 0.005, i * 0.09); tone(f * 2, f * 2, 0.22, "sine", 0.02, 0.005, i * 0.09); }); tone(1047, 1047, 0.5, "triangle", 0.06, 0.01, 0.36); },
    power: () => { tone(400, 1200, 0.22, "square", 0.04); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f, 0.12, "sine", 0.035, 0.004, 0.12 + i * 0.05)); },
    ok: () => { tone(1568, 1568, 0.1, "sine", 0.05); tone(2093, 2093, 0.16, "sine", 0.04, 0.004, 0.06); },
    star: () => { [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, f, 0.25, "sine", 0.04, 0.004, i * 0.06)); nz(0.4, 0.02, "highpass", 6000); },
    warp: () => { tone(1200, 120, 0.55, "sine", 0.08); tone(1800, 180, 0.55, "triangle", 0.03); nz(0.5, 0.05, "bandpass", 3000, 2, 0, 300); },
    roar: () => { const c = audioCtx, t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.9); l.frequency.value = 22; lg.gain.value = 18; l.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o.connect(g).connect(bus); o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1); nz(0.9, 0.08, "lowpass", 700, 1, 0, 200); },
    slam: () => { tone(110, 38, 0.45, "sine", 0.35); nz(0.3, 0.25, "lowpass", 600, 1, 0, 120); ring(230, 0.5, 0.05, 0.01); },
    shot: () => { nz(0.06, 0.25, "bandpass", 2200, 1.5); tone(900, 180, 0.12, "square", 0.05); ring(1400, 0.2, 0.03, 0.03); },
    whoosh: () => nz(0.25, 0.1, "bandpass", 600, 1.5, 0, 3500),
    punch: () => { nz(0.12, 0.12, "bandpass", 500, 1, 0, 2500); tone(200, 70, 0.16, "sine", 0.25, 0.004, 0.08); nz(0.06, 0.15, "lowpass", 2000, 1, 0.08); },
    bump: () => { tone(260, 520, 0.08, "square", 0.05); tone(180, 120, 0.08, "sine", 0.12); },
    boing: () => tone(180, 900, 0.3, "triangle", 0.09),
    // ---- shop and service bay tools ----
    ratchet: () => { for (let i = 0; i < 6; i++) nz(0.018, 0.16, "bandpass", 3200, 6, i * 0.055); ring(2600, 0.08, 0.02, 0.3); },
    impact: () => { for (let i = 0; i < 12; i++) { nz(0.03, 0.18, "bandpass", 900, 2, i * 0.045); tone(75, 60, 0.035, "square", 0.05, 0.003, i * 0.045); } nz(0.5, 0.04, "highpass", 4000); },
    click: () => { for (let i = 0; i < 3; i++) { nz(0.02, 0.22, "bandpass", 4200, 8, i * 0.22); ring(3100, 0.06, 0.03, i * 0.22); } },
    thud: () => { tone(95, 50, 0.2, "sine", 0.32); nz(0.08, 0.12, "lowpass", 500); },
    clank: () => { nz(0.05, 0.15, "bandpass", 3000, 3); ring(520, 0.5, 0.07); },
    hiss: () => nz(0.7, 0.09, "highpass", 3500, 0.7, 0, 6000),
    spray: () => { nz(0.6, 0.1, "bandpass", 5500, 1.2); nz(0.05, 0.06, "highpass", 2000); },
    scrub: () => { for (let i = 0; i < 6; i++) nz(0.08, 0.08, "bandpass", 2400 + (i % 2) * 900, 2, i * 0.09); },
    pop: () => { tone(900, 140, 0.08, "square", 0.08); nz(0.05, 0.2, "bandpass", 1200, 2); },
    jack: () => { for (let i = 0; i < 3; i++) { tone(160, 120, 0.08, "square", 0.05, 0.004, i * 0.16); nz(0.04, 0.08, "bandpass", 2200, 4, i * 0.16 + 0.05); } },
    glug: () => { for (let i = 0; i < 4; i++) tone(170 + i * 30, 90, 0.12, "sine", 0.12, 0.01, i * 0.12); },
    pedal: () => { tone(140, 90, 0.12, "triangle", 0.12); nz(0.08, 0.05, "lowpass", 800); },
    tick: () => nz(0.02, 0.1, "bandpass", 3800, 6),
  };
  // Premium Lab audio: short layered steel transients and original reward cues.
  R.coin = () => { ring(880,.18,.045); tone(1320,1760,.12,"triangle",.045,.004,.025); tone(2640,2640,.12,"sine",.018,.004,.055); };
  R.hit = () => { nz(.065,.17,"bandpass",2900,3); ring(390,.38,.065); tone(155,48,.19,"sine",.21); };
  R.punch = () => { nz(.07,.08,"bandpass",950,1,0,2400); tone(190,58,.16,"sine",.22,.004,.035); ring(570,.18,.035,.035); };
  R.bosshit = () => { tone(160,42,.32,"sine",.26); nz(.12,.19,"bandpass",1700,2); ring(290,.48,.065); ring(720,.22,.025,.055); };
  R.slam = () => { tone(120,38,.38,"sine",.29); nz(.21,.19,"lowpass",850,1,0,180); ring(250,.4,.045); };
  R.shot = () => { nz(.055,.17,"bandpass",2600,2); tone(780,210,.095,"triangle",.07); ring(1050,.18,.035,.02); };
  R.power = () => { tone(220,880,.22,"triangle",.065); [880,1175,1760].forEach((f,i)=>tone(f,f,.19,"sine",.035,.004,.07+i*.065)); ring(660,.28,.025,.15); };
  R.win = () => { [523.25,783.99,659.25,1046.5].forEach((f,i)=>{tone(f,f,.21,"triangle",.06,.008,i*.1);tone(f*2,f*2,.15,"sine",.018,.005,i*.1);}); [523.25,659.25,783.99,1046.5].forEach(f=>tone(f,f,.48,"sine",.025,.012,.4)); };
  R.labmenu = () => { nz(.022,.045,"bandpass",3500,5); tone(660,880,.055,"sine",.025); };
  // Short, distinct menu cues; capture before navigation removes the selected button.
  R.labback = () => { nz(.018,.035,"bandpass",2700,4); tone(740,440,.075,"sine",.035); };
  R.labselect = () => { nz(.025,.045,"bandpass",3200,5); tone(550,880,.075,"triangle",.035); };
  document.addEventListener("click", e => {
    const b=e.target.closest?.("#labHQ button,#missionDeck button,#trophy .tm,#trophy .tback,#home .labUtility button");
    if(!b || b.disabled || b.getAttribute("aria-disabled")==="true") return;
    const back=b.matches(".missionBack,.tback");
    window.sfx(back?"labback":b.matches(".missionCard")?"labselect":"labmenu");
    if(typeof buzz==="function") buzz("light");
  },true);
  // 1212-A: layered mechanical transients, softer musical rewards.
  R.jump=()=>{tone(190,620,.15,"triangle",.085);nz(.12,.065,"bandpass",850,1.4,0,3300);ring(740,.13,.025);};
  R.flap=()=>{nz(.13,.075,"bandpass",1400,1,0,5200);tone(330,850,.12,"sine",.055);};
  R.coin=()=>{const f=880*(.98+Math.random()*.04);ring(f,.23,.055);tone(f*1.5,f*2,.14,"sine",.045,.005,.035);};
  R.warp=()=>{ring(180,.5,.06);nz(.45,.10,"bandpass",500,2,0,4200);tone(110,880,.42,"triangle",.075);tone(880,440,.22,"sine",.045,.008,.38);};
  R.impact=()=>{for(let i=0;i<10;i++){let t=i*.047;nz(.026,.19,"bandpass",1000+Math.random()*600,2,t);tone(125,65,.04,"sawtooth",.055,.003,t);ring(540,.07,.025,t);}nz(.48,.045,"bandpass",2600,1);};
  R.ratchet=()=>{for(let i=0;i<7;i++){let t=i*.042;nz(.015,.12,"bandpass",3600+Math.random()*900,5,t);ring(1250,.045,.025,t);}};
  R.click=()=>{nz(.024,.19,"bandpass",3400,4);ring(1150,.13,.055);tone(180,90,.08,"sine",.1);};
  const labLast = Object.create(null);
  const labGap = {coin:45,hit:55,punch:55,bosshit:65,shot:45,labmenu:75,labback:75,labselect:75};
  window.sfx = function (type) {
    if (!soundOn || document.hidden) return;
    try { audioReady(); if (!ctx()) return;
      const now=performance.now(), gap=labGap[type]||0;
      if(gap && now-(labLast[type]??-Infinity)<gap) return;
      if(gap) labLast[type]=now;
      (R[type] || R.ok)();
    } catch (e) {}
  };
  // tool -> sound, used by the Service Bay when a step is done
  window.TOOL_SFX = { impact: "impact", ratchet: "ratchet", wrenches: "ratchet", torque: "click", mallet: "thud", cleaner: "spray", airhose: "hiss", valvetool: "hiss", prybar: "clank", tirebar: "clank", beadbreaker: "pop", wirebrush: "scrub", jack: "jack", chock: "thud", weighthammer: "clank", oil: "glug", compressor: "ratchet", lube: "glug", grease: "glug", padlube: "glug", rotor: "clank", pads: "clank", clips: "tick", filter: "ratchet" };

  // ---- more soundtrack: Toolbox Adventure, boss fights, Service Bay ----
  const add = {
    lostbox: { bpm: 140, chords: "C G Am F C G F G", drums: "beat", arp: true,
      lead: ["E5 _ G5 _ C6 . . _ B5 _ G5 _ E5 . . _", "D5 _ G5 _ B5 . . _ A5 _ G5 _ D5 . . _", "C5 _ E5 _ A5 . . _ G5 _ E5 _ C5 _ E5 _", "F5 _ A5 _ C6 . . . A5 . . . F5 . . .",
        "E5 _ G5 _ C6 _ E6 _ D6 _ C6 _ B5 _ G5 _", "D5 _ G5 _ B5 _ D6 _ C6 _ B5 _ A5 _ G5 _", "A5 _ C6 _ F6 . . _ E6 _ C6 _ A5 _ F5 _", "G5 . . . B5 . . . D6 . . . G6 . . ."],
      bass: [0, null, 0, 7, 12, null, 7, null, 0, null, 0, 7, 12, 7, 5, 7] },
    boss: { bpm: 166, chords: "Am Am F E Am Am Dm E", drums: "tense", arp: true,
      lead: ["A5 _ A5 _ C6 _ A5 _ E6 _ D6 _ C6 _ B5 _", "A5 _ A5 _ C6 _ E6 _ A6 . . . G#6 . . .", "F5 _ A5 _ C6 _ F6 _ E6 _ C6 _ A5 _ F5 _", "E5 _ G#5 _ B5 _ E6 _ D6 _ B5 _ G#5 _ E5 _",
        "A5 _ E6 _ A5 _ E6 _ C6 _ E6 _ B5 _ E6 _", "A5 _ E6 _ A5 _ E6 _ D6 _ C6 _ B5 _ A5 _", "D6 _ F6 _ A6 _ F6 _ D6 _ C6 _ A5 _ F5 _", "E6 . . . D6 . . . B5 . . . G#5 . . ."],
      bass: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 10, 7] },
    service: { bpm: 116, chords: "F F Bb C F F Bb C", drums: "soft", arp: false,
      lead: ["A5 _ _ C6 _ A5 _ F5 _ _ G5 _ A5 _ _ _", "_ _ C6 _ D6 _ C6 _ A5 _ G5 _ F5 _ _ _", "D6 _ _ C6 _ Bb5 _ A5 _ _ G5 _ F5 _ _ _", "G5 _ A5 _ Bb5 _ C6 _ E6 . . . C6 _ _ _",
        "F6 _ _ E6 _ C6 _ A5 _ _ C6 _ A5 _ _ _", "_ _ G5 _ A5 _ C6 _ D6 _ C6 _ A5 _ _ _", "D6 _ F6 _ D6 _ Bb5 _ A5 _ G5 _ F5 _ _ _", "E5 _ G5 _ C6 _ E6 _ F6 . . . . . . ."],
      bass: [0, null, null, 0, null, 12, 0, null, 0, null, null, 7, null, 10, 12, null] },
  };
  add.bossfast = Object.assign({}, add.boss, { bpm: 186 });
  for (const k in add) { const s = add[k]; s.bars = s.lead.map(bar); s.ch = s.chords.split(" "); SONGS[k] = s; }

  // Original industrial arcade arrangement: filtered guitar-like power chords and bass.
  const oldStep=playStep;
  function drive(f,t,d,v){
    const c=audioCtx,o=c.createOscillator(),g=c.createGain(),lp=c.createBiquadFilter();
    o.type="sawtooth";o.frequency.value=f;lp.type="lowpass";lp.frequency.value=1250;lp.Q.value=.7;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(lp).connect(g).connect(musicGain);o.start(t);o.stop(t+d+.02);
  }
  playStep=function(song,step,t,sx){
    if(![SONGS.title,SONGS.level,SONGS.lostbox,SONGS.boss,SONGS.bossfast].includes(song))return oldStep(song,step,t,sx);
    const i=step&15,b=(step>>4)%song.bars.length,r=CHORD[song.ch[b%song.ch.length]],k=musicKey,L=song.bars[b][i];
    if(L){note(midi(L.n+k),t,sx*L.len*.92,"triangle",.045);note(midi(L.n+k-12),t,sx*L.len*.9,"sine",.025);}
    if([0,3,6,8,11,14].includes(i)){drive(midi(r[0]-12+k),t,sx*1.7,.048);drive(midi(r[0]-5+k),t,sx*1.7,.026);}
    const bs=song.bass[i];if(bs!=null)note(midi(r[0]-12+bs+k),t,sx*.85,"triangle",.085);
    if([0,6,8,11].includes(i))kick(t,.19);
    if(i===4||i===12){noise(t,.11,.085,1500);noise(t,.045,.035,4800);}
    if(i%2===0)noise(t,.035,.018,7500);
  };
  // 1212-B: original location-specific motifs, shared by related environments.
  const locationTracks = {
    garage:[124,"Am F C G","E4 _ A4 _ C5 _ E5 _ D5 _ C5 _ A4 _ G4 _"],
    street:[118,"C G Am F","G4 _ _ E5 _ D5 _ C5 _ _ G4 _ A4 _ _ _"],
    junk:[132,"Em Em C B","E4 _ E4 _ G4 _ B4 _ A4 _ G4 _ E4 _ D4 _"],
    neon:[148,"Am F Dm E","A4 _ E5 _ A5 _ E5 _ C5 _ E5 _ G5 _ E5 _"],
    race:[164,"Em C G B","E5 _ G5 _ B5 _ E6 _ D6 _ B5 _ G5 _ E5 _"],
    valley:[112,"Dm Bb Dm A","D4 _ _ A4 _ F4 _ D5 _ _ C5 _ A4 _ _ _"],
    snow:[104,"C Am F G","E5 . . _ G5 _ E5 _ C5 . . _ D5 _ G4 _"]
  };
  const motifs=["E4 _ G4 _ A4 _ C5 _ B4 _ A4 _ G4 _ E4 _","A4 _ C5 _ E5 . . _ D5 _ C5 _ A4 _ G4 _","G4 _ B4 _ D5 _ G5 _ F5 _ D5 _ B4 _ G4 _"];
  for(const [name,[bpm,chords,lead]] of Object.entries(locationTracks)){
    const ch=chords.split(" "), rootNotes={Am:"A",F:"F",C:"C",G:"G",Em:"E",B:"B",Dm:"D",Bb:"Bb",A:"A",E:"E"};
    const phrases=Array.from({length:8},(_,i)=>i%4===0?lead: i%4===3?rootNotes[ch[i%4]]+"4 . . . _ _ _ _ "+rootNotes[ch[i%4]]+"5 . . . _ _ _ _":motifs[(i+(name==="neon"?1:0))%3]);
    SONGS["loc_"+name]={bpm,ch:[...ch,...ch],bars:phrases.map(bar),drums:name==="snow"?"soft":name==="valley"?"tense":"beat",arp:name==="neon",bass:[0,null,7,null,0,null,12,null,0,null,7,null,0,null,10,null]};
  }
  const groups={garage:"garage",driveway:"street",parking:"neon",junkyard:"junk",partsstore:"street",dealership:"garage",pitlane:"race",snow:"snow",engineshop:"garage",repairshop:"street",autoparts:"street",usedcars:"street",carwash:"neon",salvage:"junk",servicecenter:"garage",evtech:"neon",gasstation:"snow",towyard:"junk",diesel:"junk",carshow:"street",dragstrip:"race",offroad:"race",factory:"junk",mobile:"street",tireshop:"garage",paintshop:"neon",motoshop:"street",barnfind:"valley",mountain:"snow",truckstop:"neon",dyno:"race",desert:"junk"};
  const priorStep=playStep;
  playStep=function(song,step,t,sx){
    const name=Object.keys(locationTracks).find(n=>SONGS["loc_"+n]===song);
    if(!name)return priorStep(song,step,t,sx);
    const i=step&15,b=(step>>4)%song.bars.length,r=CHORD[song.ch[b%song.ch.length]],L=song.bars[b][i];
    if(L)note(midi(L.n),t,sx*L.len*.92,name==="neon"?"triangle":"sine",.065);
    const bs=song.bass[i];if(bs!=null)note(midi(r[0]-12+bs),t,sx*.85,"triangle",.075);
    if([0,6,8,14].includes(i)&&name!=="snow"){drive(midi(r[0]-12),t,sx*1.5,.045);drive(midi(r[0]-5),t,sx*1.5,.025);}
    if(name==="neon"&&i%2===0)note(midi(r[(i/2)%3]+12),t,sx*.7,"triangle",.025);
    if(i===0||i===8||name==="race"&&i%4===0)kick(t,.15);
    if(i===4||i===12)noise(t,.09,.065,1600);
    if(i%2===0)noise(t,.025,.018,7000);
  };
  const baseStart = window.startMusic;
  window.startMusic = function (which) {
    if(!which||which==="level")which="loc_"+(groups[themeOf(level).key]||"garage");
    baseStart(which);
    try { if (musicGain && audioCtx) { musicGain.gain.cancelScheduledValues(audioCtx.currentTime); musicGain.gain.setValueAtTime(Math.max(0.0001, 0.6 * vol("musicVol", 0.8) / 0.8), audioCtx.currentTime); } } catch (e) {}
  };
  // Recorded workshop audio; missing or undecoded assets retain synthesized fallback.
  const recordings={impact:["air_gun",.65,.7],ratchet:["ratchet",.65,.45],click:["torque_wrench",.65,.45],hit:["rotor_impact",.6,.35],bosshit:["vise_impact",.75,.55],slam:["bench_impact",.75,.5],thud:["rotor_impact",.65,.4],hiss:["compressed_air",.55,.65],shot:["electric_impact_gun",.55,.25],land:["socket_metal",.35,.25],clank:["lug_nuts_tray",.55,.45],airhammer:["air_hammer",.65,.65],drawer:["drawer_open_close",.65,2],socketdrawer:["socket_drawer",.55,1],tiremachine:["tire_machine",.55,3],balancer:["wheel_balancer",.55,3],torquing:["torquing",.6,1],socketconcrete:["socket_concrete",.55,.5]};
  const samples=new Map();
  function recorded(name,volume,duration){
    const c=ctx();if(!c)return false;
    let entry=samples.get(name);
    if(!entry||entry.context!==c){entry={context:c};samples.set(name,entry);fetch("audio/workshop/"+name+".m4a").then(r=>{if(!r.ok)throw Error("missing");return r.arrayBuffer()}).then(b=>c.decodeAudioData(b)).then(b=>entry.buffer=b).catch(()=>{});}
    if(!entry.buffer)return false;
    const src=c.createBufferSource(),g=c.createGain();src.buffer=entry.buffer;g.gain.value=volume;src.connect(g).connect(bus);
    const len=Math.min(duration,entry.buffer.duration),t=c.currentTime;g.gain.setValueAtTime(volume,t);g.gain.setValueAtTime(volume,t+Math.max(0,len-.025));g.gain.linearRampToValueAtTime(0,t+len);src.start(t,0,len);return true;
  }
  for(const [key,args] of Object.entries(recordings)){const fallback=R[key]||R.ok;R[key]=()=>{if(!recorded(...args))fallback();};}
  window.playWorkshopSound=function(key){if(!soundOn||document.hidden)return;try{audioReady();if(ctx()&&recordings[key])R[key]();}catch(e){}};
  window.valleyEnemySound=function(kind,event){
    if(!soundOn||document.hidden)return;
    try{audioReady();if(!ctx())return;
      const dead=event==="defeat",attack=event==="attack";
      if(kind===0||kind===5){if(!recorded(dead?"vise_impact":"rotor_impact",.55,.35)){ring(dead?180:480,dead?.55:.2,.09);nz(.12,.12,"bandpass",1700,2);} }
      else if(kind===1){nz(dead?.45:.18,.13,"bandpass",3500,2,0,dead?500:6500);tone(90,dead?35:180,.18,"sawtooth",.05);}
      else if(kind===2||kind===3){nz(dead?.5:.22,.13,"lowpass",kind===2?1800:600,2,0,250);for(let i=0;i<4;i++)tone(180+i*45,70,.12,"sine",.045,.004,i*.045);}
      else {tone(attack?880:660,dead?90:440,.22,"square",.045);tone(440,dead?45:220,.18,"triangle",.06,.004,.12);}
    }catch(e){}
  };
  // LAB 1213-A: quiet chamber ambience, crossfaded through the SFX bus.
  let ambience=null;
  function stopAmbience(){if(!ambience)return;const a=ambience;ambience=null;try{const t=a.c.currentTime;a.g.gain.cancelScheduledValues(t);a.g.gain.setTargetAtTime(0,t,.12);for(const n of a.nodes)n.stop(t+.7);}catch(e){}}
  window.valleyAmbience=function(chamber){
    if(chamber==null||!soundOn||document.hidden||!audioCtx||audioCtx.state!=="running"){stopAmbience();return;}
    if(ambience&&ambience.chamber===chamber&&ambience.c===audioCtx)return;
    stopAmbience();
    try{const c=ctx();if(!c)return;const t=c.currentTime,g=c.createGain(),f=c.createBiquadFilter(),n=c.createBufferSource(),o=c.createOscillator(),og=c.createGain(),l=c.createOscillator(),lg=c.createGain();
      const profiles=[[180,48,.025,.3],[2400,60,.018,7],[950,110,.025,2.1],[230,39,.028,.6],[720,155,.018,3],[130,33,.035,.45]];
      const [hz,pitch,volume,rate]=profiles[chamber]||profiles[0];
      n.buffer=nbuf;n.loop=true;f.type="lowpass";f.frequency.value=hz;f.Q.value=.7;n.connect(f).connect(g);
      o.type=chamber===1?"triangle":"sine";o.frequency.value=pitch;og.gain.value=.16;o.connect(og).connect(g);
      l.frequency.value=rate;lg.gain.value=hz*.23;l.connect(lg).connect(f.frequency);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.65);g.connect(bus);
      n.start();o.start();l.start();ambience={c,g,nodes:[n,o,l],chamber};
    }catch(e){}
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopAmbience();});
  window.applyVolumes = function () {
    try { if (bus) bus.gain.value = 1.1 * vol("sfxVol", 1); if (musicGain && audioCtx && musicTimer) musicGain.gain.setValueAtTime(Math.max(0.0001, 0.6 * vol("musicVol", 0.8) / 0.8), audioCtx.currentTime); } catch (e) {}
  };
})();
