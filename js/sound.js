/* ============================================================
   《꼬마용병생존기》 v6 — Web Audio 사운드 (외부 음원 없이 합성)
   · 검 베기 / 활 시위 / 타격 / 스킬 임팩트 / 집결 나팔 / 승리 팡파르 / 버튼
   · 첫 터치에서 자동 unlock, 소리 켜기/끄기 토글 (localStorage 유지)
   · 다수 유닛 난타전에서 소리가 뭉개지지 않게 종류별 최소 간격 제한
   ============================================================ */
(function (global) {
  'use strict';
  const GS = global.GS = global.GS || {};
  const S = GS.Sound = {};

  const LS_KEY = 'lms-sound';
  let ac = null, master = null, comp = null;
  let muted = false;
  try { muted = global.localStorage && localStorage.getItem(LS_KEY) === '0'; } catch (e) { muted = false; }

  const lastAt = {};
  const MIN_GAP = {
    slash: 0.055, hit: 0.035, crit: 0.06, bow: 0.07, arrowHit: 0.06,
    magic: 0.09, heal: 0.14, boom: 0.09, click: 0.045, coin: 0.05,
    horn: 0.5, victory: 2.4, defeat: 2.4, roar: 1.2, levelup: 1.0, error: 0.12, step: 0.2
  };

  function ensure() {
    if (muted) return null;
    if (!ac) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      try { ac = new AC(); } catch (e) { return null; }
      comp = ac.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 24;
      comp.ratio.value = 8;
      comp.attack.value = 0.003;
      comp.release.value = 0.22;
      master = ac.createGain();
      master.gain.value = 0.42;
      master.connect(comp);
      comp.connect(ac.destination);
    }
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { } }
    return ac;
  }

  function now() { return ac ? ac.currentTime : 0; }

  function ok(kind) {
    if (muted) return false;
    if (!ensure()) return false;
    const gap = MIN_GAP[kind] == null ? 0.03 : MIN_GAP[kind];
    const t = now();
    if (lastAt[kind] && t - lastAt[kind] < gap) return false;
    lastAt[kind] = t;
    return true;
  }

  function out(pan) {
    const g = ac.createGain();
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p); p.connect(master);
    } else g.connect(master);
    return g;
  }

  function tone(o) {
    if (!ac) return;
    const t0 = (o.at == null ? now() : now() + o.at) + (o.delay || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2 != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + (o.dur || 0.2));
    const peak = o.gain == null ? 0.2 : o.gain;
    const atk = o.attack == null ? 0.006 : o.attack;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.2));
    const dest = out(o.pan);
    osc.connect(g); g.connect(dest);
    osc.start(t0); osc.stop(t0 + (o.dur || 0.2) + 0.02);
    if (o.vib) {
      const lfo = ac.createOscillator(), lg = ac.createGain();
      lfo.frequency.value = o.vib;
      lg.gain.value = (o.f || 400) * 0.02;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0 + (o.dur || 0.2) + 0.02);
    }
  }

  function noise(o) {
    if (!ac) return;
    const t0 = now() + (o.delay || 0);
    const dur = o.dur || 0.12;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = o.type || 'bandpass';
    bp.frequency.setValueAtTime(o.f || 2200, t0);
    if (o.f2 != null) bp.frequency.exponentialRampToValueAtTime(Math.max(60, o.f2), t0 + dur);
    bp.Q.value = o.q == null ? 1.1 : o.q;
    const g = ac.createGain();
    const peak = o.gain == null ? 0.16 : o.gain;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(out(o.pan));
    src.start(t0); src.stop(t0 + dur);
  }

  /* ---------------- 공개 사운드 ---------------- */
  S.slash = function (pan) {
    if (!ok('slash')) return;
    noise({ f: 2600, f2: 700, dur: 0.13, gain: 0.11, q: 0.9, pan: pan });
    tone({ f: 1400, f2: 780, dur: 0.09, gain: 0.045, type: 'triangle', pan: pan });
  };
  S.hit = function (crit, pan) {
    if (!ok(crit ? 'crit' : 'hit')) return;
    tone({ f: crit ? 190 : 150, f2: 58, dur: crit ? 0.18 : 0.11, gain: crit ? 0.3 : 0.18, type: 'sine', pan: pan });
    noise({ f: crit ? 3600 : 2600, f2: 900, dur: crit ? 0.13 : 0.07, gain: crit ? 0.16 : 0.09, pan: pan });
    if (crit) tone({ f: 1180, f2: 1720, dur: 0.12, gain: 0.09, type: 'triangle', delay: 0.02, pan: pan });
  };
  S.bow = function (pan) {
    if (!ok('bow')) return;
    noise({ type: 'highpass', f: 3200, f2: 1500, dur: 0.09, gain: 0.075, pan: pan });
    tone({ f: 300, f2: 190, dur: 0.08, gain: 0.06, type: 'sawtooth', pan: pan });
  };
  S.arrowHit = function (pan) {
    if (!ok('arrowHit')) return;
    tone({ f: 2200, f2: 900, dur: 0.05, gain: 0.06, type: 'square', pan: pan });
    noise({ f: 4200, f2: 2000, dur: 0.05, gain: 0.05, pan: pan });
  };
  S.magic = function (pan) {
    if (!ok('magic')) return;
    tone({ f: 520, f2: 1200, dur: 0.18, gain: 0.07, type: 'triangle', pan: pan });
    noise({ f: 1800, f2: 3400, dur: 0.16, gain: 0.05, pan: pan });
  };
  S.heal = function (pan) {
    if (!ok('heal')) return;
    tone({ f: 620, f2: 940, dur: 0.28, gain: 0.07, type: 'sine', pan: pan });
    tone({ f: 930, f2: 1240, dur: 0.26, gain: 0.04, type: 'sine', delay: 0.06, pan: pan });
  };
  S.boom = function (pan) {
    if (!ok('boom')) return;
    tone({ f: 120, f2: 38, dur: 0.42, gain: 0.34, type: 'sine', pan: pan });
    noise({ f: 900, f2: 140, dur: 0.34, gain: 0.2, q: 0.7, pan: pan });
  };
  S.skill = function (n) {
    if (n === 1) {
      ok('horn');
      tone({ f: 300, f2: 1500, dur: 0.2, gain: 0.12, type: 'sawtooth' });
      noise({ f: 3000, f2: 500, dur: 0.35, gain: 0.16 });
      tone({ f: 90, f2: 40, dur: 0.5, gain: 0.28, delay: 0.12 });
      tone({ f: 1560, f2: 160, dur: 0.3, gain: 0.07, type: 'triangle', delay: 0.12 });
    } else if (n === 2) {
      ok('horn');
      [392, 523, 659].forEach(function (f, i) {
        tone({ f: f, f2: f * 1.01, dur: 0.32, gain: 0.09, type: 'sawtooth', delay: i * 0.09, attack: 0.02, vib: 5 });
      });
      noise({ f: 500, f2: 200, dur: 0.4, gain: 0.1, delay: 0.05 });
    } else {
      ok('horn');
      noise({ type: 'bandpass', f: 600, f2: 3600, dur: 0.4, gain: 0.15, q: 1.4 });
      for (let i = 0; i < 5; i++) tone({ f: 1600 + i * 220, f2: 800, dur: 0.12, gain: 0.035, type: 'triangle', delay: 0.05 + i * 0.07 });
    }
  };
  S.rally = function () {
    if (!ok('horn')) return;
    // 집결 나팔 — 3음 상행
    [523, 659, 784].forEach(function (f, i) {
      tone({ f: f, f2: f, dur: i === 2 ? 0.45 : 0.18, gain: 0.11, type: 'sawtooth', delay: i * 0.13, attack: 0.015, vib: 6 });
    });
    noise({ f: 1200, f2: 2400, dur: 0.4, gain: 0.05, delay: 0.1 });
  };
  S.victory = function () {
    if (!ok('victory')) return;
    const notes = [523, 659, 784, 1047];
    notes.forEach(function (f, i) {
      tone({ f: f, dur: 0.42, gain: 0.1, type: 'triangle', delay: i * 0.12, attack: 0.01 });
      tone({ f: f * 2, dur: 0.3, gain: 0.03, type: 'sine', delay: i * 0.12 });
    });
    [523, 659, 784].forEach(function (f) { tone({ f: f, dur: 0.7, gain: 0.06, type: 'sawtooth', delay: 0.5, attack: 0.02 }); });
    noise({ f: 5000, f2: 2000, dur: 0.5, gain: 0.05, delay: 0.46 });
  };
  S.defeat = function () {
    if (!ok('defeat')) return;
    [392, 330, 262, 196].forEach(function (f, i) {
      tone({ f: f, dur: 0.5, gain: 0.1, type: 'triangle', delay: i * 0.18, attack: 0.02 });
    });
    noise({ f: 500, f2: 100, dur: 0.7, gain: 0.08, delay: 0.3 });
  };
  S.boss = function () {
    if (!ok('roar')) return;
    tone({ f: 90, f2: 54, dur: 0.9, gain: 0.3, type: 'sawtooth', attack: 0.08 });
    noise({ f: 320, f2: 90, dur: 0.85, gain: 0.18, q: 0.8 });
    tone({ f: 140, f2: 70, dur: 0.8, gain: 0.12, type: 'square', delay: 0.08 });
  };
  S.levelup = function () {
    if (!ok('levelup')) return;
    [659, 880, 1175].forEach(function (f, i) { tone({ f: f, dur: 0.26, gain: 0.08, type: 'triangle', delay: i * 0.09 }); });
  };
  S.coin = function () {
    if (!ok('coin')) return;
    tone({ f: 1320, dur: 0.05, gain: 0.05, type: 'square' });
    tone({ f: 1760, dur: 0.09, gain: 0.05, type: 'square', delay: 0.05 });
  };
  S.click = function () {
    if (!ok('click')) return;
    tone({ f: 480, f2: 360, dur: 0.045, gain: 0.05, type: 'triangle' });
  };
  S.error = function () {
    if (!ok('error')) return;
    tone({ f: 180, f2: 120, dur: 0.12, gain: 0.09, type: 'square' });
  };
  S.step = function () {
    if (!ok('step')) return;
    noise({ f: 700, f2: 300, dur: 0.05, gain: 0.03 });
  };

  /* ---------------- 상태 · 토글 ---------------- */
  S.isMuted = function () { return muted; };
  S.setMuted = function (m) {
    muted = !!m;
    try { localStorage.setItem(LS_KEY, muted ? '0' : '1'); } catch (e) { }
    if (master) master.gain.value = muted ? 0 : 0.42;
    if (!muted) { ensure(); S.click(); syncBgm(); }
    else stopBgm(0.35);
    return muted;
  };
  S.toggle = function () { return S.setMuted(!muted); };
  S.unlock = function () { ensure(); syncBgm(); };

  /* ============================================================
     v8 BGM — 외부 음원 없이 Web Audio 로 만드는 루프 (거점 / 전투)
     · 짧은 스케줄러가 0.3초 앞을 미리 예약해 박자가 흔들리지 않는다
     · 모드 전환은 짧은 크로스페이드, 음소거·탭 숨김은 즉시 정지/재개
     · SFX 아래에 깔리도록 전용 버스 게인을 낮게 잡는다
     ============================================================ */
  const BGM = {
    mode: null, want: null, bus: null, timer: null,
    step: 0, nextT: 0, stepDur: 0.125, total: 64, beat: 0
  };
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function bgmBus() {
    if (!ac) return null;
    if (!BGM.bus) {
      BGM.bus = ac.createGain();
      BGM.bus.gain.value = 0;
      // 살짝 어두운 톤으로 다듬어 SFX 와 겹쳐도 시끄럽지 않게
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 7200;
      BGM.bus.connect(lp); lp.connect(master);
    }
    return BGM.bus;
  }

  function bTone(type, f, at, dur, gain, opt) {
    if (!ac || !BGM.bus) return;
    opt = opt || {};
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(f, at);
    if (opt.f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.f2), at + dur);
    if (opt.detune) o.detune.value = opt.detune;
    const peak = gain;
    const atk = opt.attack == null ? 0.012 : opt.attack;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + atk);
    if (opt.sustain) g.gain.setValueAtTime(peak, at + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    let node = o;
    if (opt.lp) {
      const filt = ac.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = opt.lp; filt.Q.value = opt.q || 1;
      o.connect(filt); node = filt;
    }
    node.connect(g); g.connect(BGM.bus);
    o.start(at); o.stop(at + dur + 0.03);
  }

  function bNoise(at, dur, gain, type, f, f2, q) {
    if (!ac || !BGM.bus) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.6);
    const src = ac.createBufferSource(); src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = type || 'bandpass'; bp.frequency.value = f || 2400; bp.Q.value = q || 1;
    if (f2) bp.frequency.exponentialRampToValueAtTime(Math.max(60, f2), at + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(bp); bp.connect(g); g.connect(BGM.bus);
    src.start(at); src.stop(at + dur);
  }

  /* --- 거점 테마: 느긋한 3화음 아르페지오 + 따뜻한 패드 (C–Am–F–G) --- */
  const TOWN_STEPS = 64;                 // 16분음표 4마디 x 4
  const TOWN_CHORDS = [
    [60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]
  ];
  function townStep(s, t, bpm) {
    const bar = Math.floor(s / 16) % 4;
    const st = s % 16;
    const ch = TOWN_CHORDS[bar];
    const barLen = 16 * (60 / bpm / 4);
    // 패드 (마디 시작)
    if (st === 0) {
      ch.slice(0, 3).forEach(function (n, i) {
        bTone('sine', midi(n - 12), t, barLen * 0.98, 0.07, { attack: 0.5, detune: i * 3 });
      });
    }
    // 아르페지오 (플럭)
    const arp = [0, 1, 2, 3, 2, 1, 2, 3];
    if (st % 2 === 0) {
      const n = ch[arp[(st / 2) % 8]];
      bTone('triangle', midi(n + 12), t, 0.42, 0.075, { attack: 0.008, lp: 3200 });
    }
    // 가믈란 같은 낮은 울림 (2마디마다)
    if (st === 8 && s % 32 === 8) bTone('sine', midi(ch[0] - 24), t, 1.1, 0.09, { attack: 0.02 });
    // 멜로디 — 3·4마디에 짧게
    if (bar >= 2 && (st === 4 || st === 6 || st === 10 || st === 14)) {
      const mel = [[67, 69, 72, 69], [67, 64, 62, 59]][bar - 2];
      const n = mel[[4, 6, 10, 14].indexOf(st)];
      bTone('sine', midi(n + 12), t, 0.5, 0.055, { attack: 0.03 });
    }
  }

  /* --- 전투 테마: 빠른 오스티나토 베이스 + 북 + 금관 스탭 (D단조) --- */
  const BATTLE_STEPS = 64;
  function battleStep(s, t, bpm, intense) {
    const st = s % 16;
    const bar = Math.floor(s / 16) % 4;
    const root = [50, 50, 46, 48][bar];           // D2 D2 Bb1 C2
    const fifth = root + 7;
    const stepDur = 60 / bpm / 4;
    // 베이스 오스티나토 (8분)
    if (st % 2 === 0) {
      const n = (st % 8 === 0) ? root : (st % 8 === 4 ? fifth : root + 12);
      bTone('sawtooth', midi(n), t, stepDur * 1.5, 0.085, { attack: 0.005, lp: 700, q: 3 });
    }
    // 드럼
    if (st === 0 || st === 6 || st === 8) bTone('sine', 120, t, 0.16, 0.22, { f2: 46, attack: 0.002 });
    if (st === 4 || st === 12) bNoise(t, 0.13, 0.095, 'bandpass', 1900, 900, 0.9);
    if (st % 2 === 1) bNoise(t, 0.04, 0.028, 'highpass', 7000, null, 0.6);
    if (intense && s % 32 === 30) for (let i = 0; i < 4; i++) bNoise(t + i * stepDur * 0.25, 0.05, 0.035, 'bandpass', 2200, 1200, 0.8);
    // 금관 스탭 (2마디마다)
    if (st === 0 && s % 32 === 0) {
      const chord = intense ? [root + 12, root + 15, root + 19] : [root + 12, root + 15];
      chord.forEach(function (n) {
        bTone('sawtooth', midi(n), t, 0.55, 0.075, { attack: 0.02, lp: 2600, detune: 4 });
      });
    }
    // 위험한 고음 리프 (4마디 후반)
    if (bar === 3 && (st === 8 || st === 10 || st === 12 || st === 15)) {
      const n = [74, 72, 70, 69][[8, 10, 12, 15].indexOf(st)];
      bTone('square', midi(n), t, 0.22, 0.028, { attack: 0.01, lp: 4000 });
    }
  }

  function scheduleBgm() {
    if (!ac || ac.state !== 'running' || !BGM.mode || muted) return;
    const horizon = ac.currentTime + 0.32;
    let guard = 0;
    while (BGM.nextT < horizon && guard++ < 64) {
      const bpm = BGM.mode === 'town' ? 84 : (BGM.mode === 'boss' ? 144 : 132);
      if (BGM.mode === 'town') townStep(BGM.step, BGM.nextT, bpm);
      else battleStep(BGM.step, BGM.nextT, bpm, BGM.mode === 'boss');
      BGM.step = (BGM.step + 1) % BGM.total;
      BGM.nextT += 60 / bpm / 4;
    }
  }

  function stopBgm(fade) {
    if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
    BGM.mode = null;
    if (BGM.bus && ac) {
      const t = ac.currentTime;
      try {
        BGM.bus.gain.cancelScheduledValues(t);
        BGM.bus.gain.setValueAtTime(BGM.bus.gain.value, t);
        BGM.bus.gain.linearRampToValueAtTime(0.0001, t + (fade == null ? 0.5 : fade));
      } catch (e) { }
    }
  }

  function startBgm(mode, fade) {
    if (!mode) { stopBgm(fade); return; }
    if (!ensure()) { BGM.want = mode; return; }
    BGM.want = mode;
    const bus = bgmBus();
    if (!bus) return;
    if (ac.state !== 'running') return;      // 첫 제스처 전에는 예약하지 않는다(몰아치기 방지)
    const t = ac.currentTime;
    if (BGM.mode === mode && BGM.timer) {           // 이미 같은 곡 — 볼륨만 복구
      try { bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t); bus.gain.linearRampToValueAtTime(0.9, t + 0.4); } catch (e) { }
      return;
    }
    if (BGM.timer) { clearInterval(BGM.timer); BGM.timer = null; }
    BGM.mode = mode;
    BGM.step = 0;
    BGM.total = mode === 'town' ? TOWN_STEPS : BATTLE_STEPS;
    const bpm = mode === 'town' ? 84 : (mode === 'boss' ? 144 : 132);
    BGM.stepDur = 60 / bpm / 4;
    BGM.nextT = t + 0.08;
    try {
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t);
      bus.gain.linearRampToValueAtTime(0.9, t + (fade == null ? 0.8 : fade));
    } catch (e) { }
    scheduleBgm();
    BGM.timer = setInterval(scheduleBgm, 120);
  }

  function syncBgm() {
    // 소리 꺼짐·탭 숨김이면 멈추고, 돌아오면 원래 곡을 다시 켠다
    if (!BGM.want) return;
    if (muted || (document.hidden)) { stopBgm(0.25); return; }
    if (!BGM.timer) startBgm(BGM.want, 0.5);
  }

  S.playBgm = function (mode) { startBgm(mode); };
  S.stopBgm = function (fade) { BGM.want = null; stopBgm(fade); };
  S.bgmMode = function () { return BGM.mode; };

  /* 첫 사용자 제스처에서 컨텍스트 unlock */
  function bindUnlock() {
    if (S._bound) return;
    S._bound = true;
    const on = function () { ensure(); syncBgm(); };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
      global.addEventListener(ev, on, { passive: true, once: false });
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && ac && ac.state === 'running') { try { ac.suspend(); } catch (e) { } }
      else if (!document.hidden) { if (ac && !muted) { try { ac.resume(); } catch (e) { } } }
      syncBgm();
    });
  }
  bindUnlock();

})(window);
