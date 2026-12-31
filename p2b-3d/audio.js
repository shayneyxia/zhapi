/* 扎啤家庭 · 音频导演 AudioDirector（v2.4 修订：极简自作曲，不抢戏）
   - 3 段 WebAudio 实时合成的原创极简循环（无外部音频文件）：
       night   夜班小曲：108 BPM，4 小节 8-bit 小循环，只有一条单音主旋律 + 轻三角波贝斯 + 极轻底鼓/节拍点
       morning 天亮小曲：84 BPM，4 小节八音盒琶音 I–vi–IV–V + 轻贝斯
       hot     高压诡异曲（扎啤系列特色，必保留）：60 BPM，很慢的走调八音盒小调旋律（小二度/导音/三全音）
               + 微失谐低频嗡鸣 + 心跳「咚-咚」+ 幽灵滑音 + 长回声
   - 场景/难度脸联动：标题/开局/平时夜班 → night；家庭 INSANE 或成员 DEMON 暴走 → hot；天亮结算/商店 → morning
   - WebAudio 短音效：难度脸升降、动作执行、新事件、选择（内部判定反馈不对外展示）
   - 首次点击 / 按键解锁；右下角 🎵 静音（localStorage 记忆） */
(function (global) {
  'use strict';
  if (!global) return;

  const SCENE_TRACK = {
    title: 'night', setup: 'night', night: 'night', hot: 'hot',
    settle: 'morning', shop: 'morning', morning: 'morning'
  };
  const TRACK_CFG = {
    night: { bpm: 104, stepBeats: 0.5, steps: 32 },
    morning: { bpm: 84, stepBeats: 0.5, steps: 32 },
    hot: { bpm: 60, stepBeats: 0.5, steps: 32 }
  };
  const MUTE_KEY = 'zhapi_family_mute_v1';

  let muted = false;
  try { muted = !!(global.localStorage && global.localStorage.getItem(MUTE_KEY) === '1'); } catch (e) { /* ignore */ }
  let currentScene = null;
  let currentTrackKey = null;
  let unlocked = false;
  let audioCtx = null;
  let bgmMaster = null;
  let activeBus = null;
  let btn = null;

  let volume = 0.7;
  function setVolume(v) { volume = Math.max(0, Math.min(1, Number(v))); try { if (bgmMaster) bgmMaster.gain.value = 0.85 * volume; } catch (e) { /* ignore */ } }
  function setMuted(force) { return toggleMute(force); }
  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ---------- 基础：AudioContext & 主总线 ---------- */
  function ensureCtx() {
    if (audioCtx) return audioCtx;
    const Ctor = global.AudioContext || global.webkitAudioContext;
    if (typeof Ctor !== 'function') return null;
    try {
      audioCtx = new Ctor();
      bgmMaster = audioCtx.createGain();
      bgmMaster.gain.value = 0.85 * volume;
      bgmMaster.connect(audioCtx.destination);
      return audioCtx;
    } catch (e) { audioCtx = null; bgmMaster = null; return null; }
  }
  function resumeCtx() {
    const c = ensureCtx();
    if (!c) return;
    try {
      if (c.state === 'suspended' && typeof c.resume === 'function') {
        const p = c.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      }
    } catch (e) { /* ignore */ }
  }

  /* ---------- 音符工具（全部连接到 bus.input） ---------- */
  function toneFreq(bus, time, freq, dur, opt) {
    if (!audioCtx || !bus || !bus.input) return;
    opt = opt || {};
    try {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = opt.type || 'sine';
      osc.frequency.setValueAtTime(Math.max(20, freq), time);
      if (opt.slideTo) {
        try { osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.slideTo), time + (opt.slideDur || dur)); } catch (e) { /* ignore */ }
      }
      if (opt.detune && osc.detune && typeof osc.detune.setValueAtTime === 'function') {
        try { osc.detune.setValueAtTime(opt.detune, time); } catch (e) { /* ignore */ }
      }
      const peak = Math.max(0.0002, opt.gain == null ? 0.04 : opt.gain);
      const attack = Math.max(0.004, opt.attack == null ? 0.01 : opt.attack);
      const end = time + Math.max(attack + 0.02, dur);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(peak, time + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g);
      g.connect(bus.input);
      osc.start(time);
      osc.stop(end + 0.03);
    } catch (e) { /* ignore */ }
  }
  function toneMidi(bus, time, midi, dur, opt) {
    toneFreq(bus, time, midiHz(midi), dur, opt);
  }
  /* 长音低频（用于高压曲嗡鸣，缓慢进出避免循环接缝咔哒） */
  function droneFreq(bus, time, freq, dur, gain) {
    if (!audioCtx || !bus || !bus.input) return;
    try {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(gain, time + Math.min(2.4, dur * 0.25));
      g.gain.setValueAtTime(gain, time + dur - 1.6);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(g);
      g.connect(bus.input);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    } catch (e) { /* ignore */ }
  }

  /* ---------- 3 段极简自作曲 ---------- */
  /* 夜班小曲：C 大调 I–V–vi–IV，单音童谣式主旋律（每拍一个音），软方波主音 + 三角波贝斯 */
  const NIGHT_BASS = { 0: 48, 4: 48, 8: 43, 12: 43, 16: 45, 20: 45, 24: 41, 28: 41 };
  const NIGHT_LEAD = {
    0: 76, 2: 79, 4: 81, 6: 79,
    8: 76, 10: 74, 12: 72,
    16: 76, 18: 79, 20: 81, 22: 84,
    24: 83, 26: 81, 28: 79, 30: 76
  };
  function scheduleNight(bus, s, t, stepDur) {
    if (NIGHT_BASS[s] != null) toneMidi(bus, t, NIGHT_BASS[s], stepDur * 3.7, { type: 'triangle', gain: 0.06, attack: 0.025 });
    if (NIGHT_LEAD[s] != null) toneMidi(bus, t, NIGHT_LEAD[s], stepDur * 1.55, { type: 'square', gain: 0.026, attack: 0.012 });
    if (s % 4 === 0) toneFreq(bus, t, 104, 0.16, { type: 'sine', gain: 0.06, attack: 0.006, slideTo: 46, slideDur: 0.12 });
    if (s % 4 === 2) toneMidi(bus, t, 96, 0.045, { type: 'triangle', gain: 0.012, attack: 0.005 });
  }
  /* 天亮小曲：C 大调 I–vi–IV–V 八音盒琶音，温柔不抢戏 */
  const MORNING_BASS = { 0: 48, 4: 48, 8: 45, 12: 45, 16: 41, 20: 41, 24: 43, 28: 43 };
  const MORNING_BELL = {
    0: 72, 2: 76, 4: 79, 6: 76,
    8: 69, 10: 72, 12: 76, 14: 72,
    16: 65, 18: 69, 20: 72, 22: 69,
    24: 67, 26: 71, 28: 74, 30: 71
  };
  function scheduleMorning(bus, s, t, stepDur) {
    if (MORNING_BASS[s] != null) toneMidi(bus, t, MORNING_BASS[s], stepDur * 3.6, { type: 'triangle', gain: 0.045, attack: 0.03 });
    if (MORNING_BELL[s] != null) toneMidi(bus, t, MORNING_BELL[s], stepDur * 3.1, { type: 'sine', gain: 0.062, attack: 0.012 });
    if (s % 8 === 0) toneMidi(bus, t, MORNING_BELL[s] + 12, stepDur * 2.8, { type: 'sine', gain: 0.018, attack: 0.02 });
  }
  /* 高压诡异曲（扎啤系列特色）：A 小调/和声小调 + ♭2 与三全音，慢速走调八音盒 + 微失谐低频嗡鸣 + 心跳 */
  const HOT_MELODY = {
    0: 69, 2: 72, 4: 76, 6: 75, 8: 72, 10: 71, 14: 69,
    16: 77, 18: 76, 20: 72, 22: 70, 24: 69, 26: 68, 28: 69
  };
  function hotBell(bus, t, midi, dur, gain) {
    const f = midiHz(midi);
    // 主音 + 微失谐副音（约 +9 音分），产生慢慢拍频的「不对劲」感
    toneFreq(bus, t, f, dur, { type: 'sine', gain: gain, attack: 0.012 });
    toneFreq(bus, t, f * 1.0052, dur * 0.92, { type: 'triangle', gain: gain * 0.34, attack: 0.018 });
  }
  function scheduleHot(bus, s, t, stepDur) {
    if (s === 0) {
      const loopDur = stepDur * TRACK_CFG.hot.steps; // 16s
      droneFreq(bus, t, 55.0, loopDur, 0.045);        // A1
      droneFreq(bus, t, 55.7, loopDur, 0.022);        // 微失谐 A1（约 0.7Hz 拍频）
      droneFreq(bus, t, 82.4, loopDur, 0.014);        // E2
    }
    // 心跳：每小节「咚-咚」（8 步 = 4 拍 = 4 秒）
    if (s % 8 === 0) toneFreq(bus, t, 64, 0.24, { type: 'sine', gain: 0.075, attack: 0.012, slideTo: 40, slideDur: 0.2 });
    if (s % 8 === 1) toneFreq(bus, t, 56, 0.2, { type: 'sine', gain: 0.045, attack: 0.012, slideTo: 36, slideDur: 0.17 });
    if (HOT_MELODY[s] != null) hotBell(bus, t, HOT_MELODY[s], 1.45, 0.06);
    if (s === 12 || s === 28) toneFreq(bus, t, 880, 1.5, { type: 'sine', gain: 0.012, attack: 0.3, slideTo: 620, slideDur: 1.2 }); // 幽灵滑音
  }
  function scheduleStep(bus, s, t, stepDur) {
    if (bus.key === 'night') scheduleNight(bus, s, t, stepDur);
    else if (bus.key === 'morning') scheduleMorning(bus, s, t, stepDur);
    else scheduleHot(bus, s, t, stepDur);
  }

  /* ---------- 循环巴士：淡入淡出 + 前瞻调度 ---------- */
  function stopBus(bus, ms) {
    if (!bus) return;
    bus.stopping = true;
    if (bus.timer) { clearInterval(bus.timer); bus.timer = null; }
    try {
      const now = audioCtx.currentTime;
      const g = bus.output.gain;
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value || 0.0001), now);
      g.linearRampToValueAtTime(0.0001, now + ms / 1000);
      setTimeout(() => { try { bus.output.disconnect(); } catch (e) { /* ignore */ } }, ms + 160);
    } catch (e) { try { bus.output.disconnect(); } catch (e2) { /* ignore */ } }
  }
  function createBus(key) {
    const c = audioCtx;
    const bus = { key, step: 0, nextTime: c.currentTime + 0.06, timer: null, stopping: false };
    bus.output = c.createGain();
    try {
      bus.output.gain.setValueAtTime(0.0001, c.currentTime);
      bus.output.gain.linearRampToValueAtTime(0.92, c.currentTime + 0.55);
    } catch (e) { bus.output.gain.value = 0.9; }
    bus.output.connect(bgmMaster);
    bus.input = c.createGain();
    bus.input.gain.value = 1;
    if (key === 'night') {
      // 夜班软方波：低通滤一下，不刺耳、不抢戏
      try {
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 2300;
        bus.input.connect(f); f.connect(bus.output);
      } catch (e) { bus.input.connect(bus.output); }
    } else if (key === 'hot') {
      bus.input.connect(bus.output);
      // 长回声：让稀疏的八音盒带一点空荡诡异
      try {
        const d = c.createDelay(1.2); d.delayTime.value = 0.56;
        const fb = c.createGain(); fb.gain.value = 0.27;
        const wet = c.createGain(); wet.gain.value = 0.24;
        bus.input.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(bus.output);
      } catch (e) { /* ignore */ }
    } else {
      bus.input.connect(bus.output);
    }
    return bus;
  }
  function pumpBus(bus) {
    if (!audioCtx || !bus || bus.stopping) return;
    const cfg = TRACK_CFG[bus.key];
    if (!cfg) return;
    const stepDur = (60 / cfg.bpm) * cfg.stepBeats;
    let guard = 0;
    while (bus.nextTime < audioCtx.currentTime + 0.24 && guard++ < 16) {
      const s = bus.step % cfg.steps;
      try { scheduleStep(bus, s, bus.nextTime, stepDur); } catch (e) { /* ignore */ }
      bus.nextTime += stepDur;
      bus.step++;
    }
    // 标签页被挂起后恢复：不要补播一堆旧音符
    if (bus.nextTime < audioCtx.currentTime - 0.8) bus.nextTime = audioCtx.currentTime + 0.06;
  }
  function startTrack(key) {
    if (!unlocked || muted) return;
    const c = ensureCtx();
    if (!c) { currentTrackKey = key; return; }
    resumeCtx();
    if (activeBus) { stopBus(activeBus, 360); activeBus = null; }
    activeBus = createBus(key);
    activeBus.timer = setInterval(() => pumpBus(activeBus), 60);
    pumpBus(activeBus);
  }
  function applyScene() {
    if (!currentScene) return;
    const key = SCENE_TRACK[currentScene] || 'night';
    if (key === currentTrackKey) return;
    currentTrackKey = key;
    if (!unlocked || muted) return;
    startTrack(key);
  }
  function setScene(scene) {
    if (!scene || scene === currentScene) return;
    currentScene = scene;
    applyScene();
  }
  function unlock() {
    const first = !unlocked;
    unlocked = true;
    resumeCtx();
    if (!first) return;
    if (!currentScene) currentScene = 'title';
    currentTrackKey = null;
    applyScene();
  }
  function toggleMute(force) {
    muted = (typeof force === 'boolean') ? force : !muted;
    try { if (global.localStorage) global.localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { /* ignore */ }
    updateButton();
    if (muted) {
      if (activeBus) { stopBus(activeBus, 150); activeBus = null; }
    } else if (unlocked && currentScene) {
      currentTrackKey = null;
      applyScene();
    }
    return muted;
  }

  /* ---------- 短音效（WebAudio 合成，与 BGM 共用 AudioContext） ---------- */
  const SFX = {
    // 难度脸升级：往下掉的「不妙」三连音
    faceUp: [
      { f: 440, t: 0.00, d: 0.11, w: 'square', g: 0.055 },
      { f: 370, t: 0.10, d: 0.12, w: 'square', g: 0.055 },
      { f: 277, t: 0.21, d: 0.24, w: 'sawtooth', g: 0.06 }
    ],
    // 难度脸降级 / 松一口气：上行三连音
    faceDown: [
      { f: 523, t: 0.00, d: 0.10, w: 'triangle', g: 0.07 },
      { f: 659, t: 0.09, d: 0.11, w: 'triangle', g: 0.07 },
      { f: 784, t: 0.19, d: 0.20, w: 'triangle', g: 0.07 }
    ],
    // 匹配（内部判定）：明亮双音
    match: [
      { f: 880, t: 0.00, d: 0.08, w: 'triangle', g: 0.085 },
      { f: 1318, t: 0.075, d: 0.18, w: 'triangle', g: 0.085 }
    ],
    // 离谱（内部判定）：下坠蜂鸣
    absurd: [
      { f: 196, t: 0.00, d: 0.14, w: 'sawtooth', g: 0.08 },
      { f: 147, t: 0.12, d: 0.18, w: 'sawtooth', g: 0.08 },
      { f: 110, t: 0.28, d: 0.26, w: 'square', g: 0.065 }
    ],
    // 新事件：快速爬升琶音
    spawn: [
      { f: 523, t: 0.00, d: 0.075, w: 'square', g: 0.05 },
      { f: 659, t: 0.08, d: 0.075, w: 'square', g: 0.05 },
      { f: 784, t: 0.16, d: 0.075, w: 'square', g: 0.05 },
      { f: 1047, t: 0.24, d: 0.14, w: 'square', g: 0.05 }
    ],
    select: [{ f: 660, t: 0.00, d: 0.06, w: 'triangle', g: 0.055 }],
    click: [{ f: 520, t: 0.00, d: 0.045, w: 'square', g: 0.028 }]
  };
  function playSfx(name) {
    if (muted) return;
    const notes = SFX[name];
    if (!notes) return;
    const c = ensureCtx();
    if (!c) return;
    resumeCtx();
    try {
      const now = c.currentTime + 0.005;
      notes.forEach(n => {
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = n.w || 'square';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        const g0 = Math.max(0.0001, n.g || 0.05);
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.exponentialRampToValueAtTime(g0, now + n.t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.03);
      });
    } catch (e) { /* ignore */ }
  }

  /* ---------- 右下角静音按钮 ---------- */
  function updateButton() {
    if (!btn) return;
    if (muted) btn.classList.add('muted'); else btn.classList.remove('muted');
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    btn.setAttribute('aria-label', muted ? '开启音乐与音效' : '静音音乐与音效');
    btn.title = muted ? '音乐与音效：已静音（点击开启）' : '音乐与音效：播放中（点击静音）';
    btn['innerHTML'] = `<span class="st-ico">${muted ? '🔇' : '🎵'}</span>`;
  }
  function initButton() {
    if (btn) return;
    if (typeof document === 'undefined' || !document.body) return;
    if (typeof document.createElement !== 'function' || typeof document.body.appendChild !== 'function') return;
    try {
      btn = document.createElement('button');
      btn.id = 'sound-toggle';
      btn.type = 'button';
      btn.className = 'sound-toggle';
      btn.addEventListener('click', (ev) => {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        unlock();
        toggleMute();
      });
      document.body.appendChild(btn);
      updateButton();
    } catch (e) { btn = null; }
  }

  global.AudioDirector = {
    setScene,
    unlock,
    toggleMute,
    playSfx,
    setVolume,
    setMuted,
    isMuted: () => muted,
    isUnlocked: () => unlocked,
    currentScene: () => currentScene,
    currentTrack: () => currentTrackKey,
    activeTrack: () => (activeBus ? activeBus.key : null),
    scenes: SCENE_TRACK,
    trackName: (key) => ({ night: '夜班小曲', hot: '高压诡异曲', morning: '天亮小曲' }[key] || key)
  };

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('pointerdown', () => unlock(), { passive: true });
    document.addEventListener('keydown', () => unlock());
    document.addEventListener('touchstart', () => unlock(), { passive: true });
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initButton);
    } else {
      initButton();
    }
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
