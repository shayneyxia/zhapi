/* 扎啤家庭 · Demo 主逻辑 v2（分页开局 / 时钟时间流 / 多步骤事件 / 数值条预览） */
'use strict';

/* ================= 工具 ================= */
const $ = (sel, root) => (root || document).querySelector(sel);
const app = () => document.getElementById('app');
const modalRoot = () => document.getElementById('modal-root');
const toastRoot = () => document.getElementById('toast-root');
const pad2 = (n) => String(n).padStart(2, '0');

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick(arr) { return arr[randInt(0, arr.length - 1)]; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtSleep(min) { const m = Math.max(0, Math.round(min)); const h = Math.floor(m / 60); return h + 'h ' + (m % 60) + 'min'; }
function signed(n) { return (n > 0 ? '+' : '') + n; }
function fmtClock(elapsed) {
  const t = Math.floor((22 * 60 + elapsed) % 1440);
  return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
}
function fmtRemain(min) { const m = Math.max(0, Math.ceil(min)); return Math.floor(m / 60) + 'h' + pad2(Math.round(m % 60)) + 'm'; }

/* ================= 扎啤医院 · 几何冲刺难度脸（自绘 SVG） ================= */
const DIFFICULTY_FACES = [
  { key: 'auto',   en: 'AUTO',   cn: '自动', color: '#ffcf33', desc: '自动档 · 稳如机器人' },
  { key: 'easy',   en: 'EASY',   cn: '轻松', color: '#38c8ff', desc: '轻松 · 笑出声' },
  { key: 'normal', en: 'NORMAL', cn: '普通', color: '#4be25c', desc: '普通 · 还算平稳' },
  { key: 'hard',   en: 'HARD',   cn: '困难', color: '#ffd23f', desc: '困难 · 愁眉苦脸' },
  { key: 'harder', en: 'HARDER', cn: '更难', color: '#ff7a2f', desc: '更难 · 火气上来了' },
  { key: 'insane', en: 'INSANE', cn: '疯狂', color: '#ff5be0', desc: '疯狂 · 快压不住了' },
  { key: 'demon',  en: 'DEMON',  cn: '恶魔', color: '#ff3b4d', desc: '恶魔 · 全家炸锅' }
];
/* 整体和谐度 6 档 → EASY → DEMON；成员情绪 5 档 → EASY / HARD / HARDER / INSANE / DEMON */
const OVERALL_FACE_KEYS = ['easy', 'normal', 'hard', 'harder', 'insane', 'demon'];
const MEMBER_FACE_KEYS = ['easy', 'hard', 'harder', 'insane', 'demon'];
let faceGradSeq = 0;
function faceKeyOf(stage) {
  if (typeof stage === 'string') return DIFFICULTY_FACES.some(f => f.key === stage) ? stage : 'easy';
  return OVERALL_FACE_KEYS[clamp(Math.round(stage) || 0, 0, 5)];
}
function faceMeta(stage) {
  const key = faceKeyOf(stage);
  return DIFFICULTY_FACES.find(f => f.key === key) || DIFFICULTY_FACES[1];
}
function faceEn(stage) { return faceMeta(stage).en; }
function faceLabel(stage) { const m = faceMeta(stage); return m.en + ' · ' + m.cn; }
function faceStarSVG() {
  return `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.5 5.4 5.9.7-4.4 4 1.2 5.8L10 14.7l-5.2 2.8 1.2-5.8-4.4-4 5.9-.7z" fill="#ffd43b" stroke="#111418" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}
function faceSVG(stage) {
  const meta = faceMeta(stage);
  const key = meta.key;
  const gid = 'fg' + (++faceGradSeq);
  const grad = {
    auto:   ['#fff06a', '#ffb62c', '#ff7d1c'],
    easy:   ['#5ce4ff', '#1aa2ff', '#0a64e0'],
    normal: ['#72f562', '#22c63f', '#0b8c24'],
    hard:   ['#fff168', '#ffc12e', '#ff851a'],
    harder: ['#ffb23a', '#ff6a28', '#ff2537'],
    insane: ['#ff9bf1', '#ff42d8', '#d900b5'],
    demon:  ['#ff5964', '#e0162c', '#9d0014']
  }[key];
  const O = '#111418';
  const defs = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="${grad[0]}"/><stop offset=".55" stop-color="${grad[1]}"/><stop offset="1" stop-color="${grad[2]}"/>` +
    `</linearGradient></defs>`;
  let back = '', front = '';
  if (key === 'auto') {
    front = `<line x1="32" y1="5.5" x2="32" y2="58.5" stroke="${O}" stroke-width="2.2"/>
      <circle cx="23" cy="14.8" r="1.7" fill="${O}"/><circle cx="41" cy="14.8" r="1.7" fill="${O}"/>
      <circle cx="23" cy="49.2" r="1.7" fill="${O}"/><circle cx="41" cy="49.2" r="1.7" fill="${O}"/>
      <circle cx="21.5" cy="31" r="8.2" fill="#063d86"/><circle cx="21.5" cy="31" r="5.5" fill="#27c9ff"/><circle cx="19.4" cy="28.8" r="1.7" fill="#d7f8ff"/>
      <circle cx="42.5" cy="31" r="8.2" fill="#063d86"/><circle cx="42.5" cy="31" r="5.5" fill="#27c9ff"/><circle cx="40.4" cy="28.8" r="1.7" fill="#d7f8ff"/>`;
  } else if (key === 'easy') {
    front = `<path d="M17.5 17.8 Q22.5 14 28 16.8" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M46.5 17.8 Q41.5 14 36 16.8" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="23.6" cy="25.8" rx="4.5" ry="5.3" fill="${O}"/><circle cx="22" cy="23.8" r="1.6" fill="#fff"/>
      <ellipse cx="40.4" cy="25.8" rx="4.5" ry="5.3" fill="${O}"/><circle cx="38.8" cy="23.8" r="1.6" fill="#fff"/>
      <path d="M10.5 32.5 Q32 27 53.5 32.5 Q52.5 54 32 55.2 Q11.5 54 10.5 32.5 Z" fill="#520a21" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M21.5 50.5 Q32 42.5 42.5 50.5 Q38 54.6 32 55.2 Q26 54.6 21.5 50.5 Z" fill="#ff4f9e"/>`;
  } else if (key === 'normal') {
    front = `<path d="M16.8 16.2 Q22 12.8 27.8 15.6" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M47.2 16.2 Q42 12.8 36.2 15.6" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="23.5" cy="24" r="4.2" fill="${O}"/><circle cx="21.8" cy="22.2" r="1.5" fill="#fff"/>
      <circle cx="40.5" cy="24" r="4.2" fill="${O}"/><circle cx="38.8" cy="22.2" r="1.5" fill="#fff"/>
      <path d="M9.8 31 Q32 53.5 54.2 31" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>`;
  } else if (key === 'hard') {
    front = `<path d="M16.5 19.6 Q22 15.4 29 16.6" fill="none" stroke="${O}" stroke-width="2.9" stroke-linecap="round"/>
      <path d="M47.5 19.6 Q42 15.4 35 16.6" fill="none" stroke="${O}" stroke-width="2.9" stroke-linecap="round"/>
      <circle cx="23.8" cy="28.2" r="3.8" fill="${O}"/><circle cx="22.2" cy="26.6" r="1.4" fill="#fff"/>
      <circle cx="40.2" cy="28.2" r="3.8" fill="${O}"/><circle cx="38.6" cy="26.6" r="1.4" fill="#fff"/>
      <line x1="26.4" y1="44.5" x2="37.6" y2="44.5" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/>`;
  } else if (key === 'harder') {
    front = `<path d="M14 17.5 L29.5 24.2" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M50 17.5 L34.5 24.2" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="23.8" cy="29.2" r="3.7" fill="${O}"/><circle cx="22.2" cy="27.6" r="1.4" fill="#fff"/>
      <circle cx="40.2" cy="29.2" r="3.7" fill="${O}"/><circle cx="38.6" cy="27.6" r="1.4" fill="#fff"/>
      <path d="M19.5 46 Q32 35.8 44.5 46" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>`;
  } else if (key === 'insane') {
    front = `<path d="M11 8 L28 18.5" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>
      <path d="M53 8 L36 18.5" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>
      <circle cx="24" cy="28.2" r="3.4" fill="${O}"/><circle cx="22.5" cy="26.8" r="1.3" fill="#fff"/>
      <circle cx="40" cy="28.2" r="3.4" fill="${O}"/><circle cx="38.5" cy="26.8" r="1.3" fill="#fff"/>
      <path d="M12 36.5 Q32 30.2 52 36.5 Q49.5 56.5 32 57.4 Q14.5 56.5 12 36.5 Z" fill="#47081d" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
      <ellipse cx="32" cy="52.6" rx="8.4" ry="3.5" fill="#ff4f9e"/>`;
  } else {
    back = `<path d="M21.5 11.5 Q12.5 9.5 8.8 2 Q18 2.8 26.5 8 Z" fill="#f2f5fb" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M42.5 11.5 Q51.5 9.5 55.2 2 Q46 2.8 37.5 8 Z" fill="#f2f5fb" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`;
    front = `<path d="M13 21.2 Q22 20.5 30.5 26.2" fill="none" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M51 21.2 Q42 20.5 33.5 26.2" fill="none" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M16.5 23.8 L30 27.6 Q29.2 34.2 21.5 34 Q17 33.4 15.8 28.4 Z" fill="#2bff3e" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M47.5 23.8 L34 27.6 Q34.8 34.2 42.5 34 Q47 33.4 48.2 28.4 Z" fill="#2bff3e" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="21.5" cy="29" r="1.4" fill="#eaffd9"/><circle cx="42.5" cy="29" r="1.4" fill="#eaffd9"/>
      <rect x="16.5" y="39.5" width="31" height="12.5" rx="4.5" fill="#ffffff" stroke="${O}" stroke-width="3"/>
      <line x1="18" y1="46" x2="46" y2="46" stroke="${O}" stroke-width="2"/>
      <line x1="24" y1="41" x2="24" y2="51" stroke="${O}" stroke-width="2"/><line x1="31" y1="41" x2="31" y2="51" stroke="${O}" stroke-width="2"/><line x1="38" y1="41" x2="38" y2="51" stroke="${O}" stroke-width="2"/>
      <path d="M19 52.5 Q32 56.5 45 52.5" fill="none" stroke="#7f0012" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `<svg class="face-svg face-${key}" viewBox="0 0 64 64" aria-hidden="true">${defs}${back}<circle cx="32" cy="32" r="28.5" fill="url(#${gid})" stroke="${O}" stroke-width="3.2"/>${front}</svg>`;
}
function faceChartHTML() {
  return `<div class="face-chart">${DIFFICULTY_FACES.map(f => `<div class="fc-item">
    <div class="fc-face">${faceSVG(f.key)}</div>
    <div class="fc-en" style="color:${f.color}">${f.en}</div>
    <div class="fc-cn">${f.cn}</div>
  </div>`).join('')}</div>`;
}
function memberFaceStage(e) { if (e >= 50) return 0; if (e >= 39) return 1; if (e >= 25) return 2; if (e >= 10) return 3; return 4; }
function overallFaceStage(h) { if (h >= 30) return 0; if (h >= 10) return 1; if (h >= -9) return 2; if (h >= -29) return 3; if (h >= -49) return 4; return 5; }
const MEMBER_STATES = ['平静', '委屈', '炸毛', '冷战', '暴走'];
const OVERALL_STATES = ['平静', '疑惑', '焦虑', '生气', '爆发', '崩溃'];

/* ---------- 音频桥接：音乐切换规则配表（data.js MUSIC_RULES）↔ 音乐 / 音效 ---------- */
function audioDir() { return (typeof window !== 'undefined' && window.AudioDirector) ? window.AudioDirector : null; }
function sfx(name) { const a = audioDir(); if (a) a.playSfx(name); }
function activeWildEvents() { return (night && night.events) ? night.events.filter(e => e.status === 'active' && e.def && e.def.wild) : []; }
function musicCondHit(cond) {
  if (cond === 'always') return true;
  if (cond === 'active_wild') return activeWildEvents().length > 0;
  if (cond === 'bp_danger') return !!(night && night.B >= 130); // 三档 130–150：血压危险，切高压诡异曲（≥150 直接住院重开）
  if (cond === 'family_insane') return !!(night && overallFaceStage(night.H) >= 4);
  if (cond === 'member_demon') return !!(night && save && save.setup && save.setup.members.some(m => memberFaceStage(night.E[m.uid] == null ? 50 : night.E[m.uid]) === 4));
  if (cond === 'night_default') return true;
  return false;
}
/* 按 MUSIC_RULES 配表求当前场景该播的音轨 key：night / hot / morning */
function evaluateMusicTrack(scene) {
  const rules = MUSIC_RULES
    .filter(r => r.screen === scene || (r.screen === 'title/setup' && (scene === 'title' || scene === 'setup')))
    .slice()
    .sort((a, b) => a.priority - b.priority);
  for (const r of rules) {
    if (musicCondHit(r.cond)) return r.track;
  }
  return 'night';
}
function nightMusicScene() { return evaluateMusicTrack('night'); }
function syncAudioScene() {
  const a = audioDir();
  if (!a) return;
  const sc = (screen === 'night' || screen === 'title' || screen === 'setup' || screen === 'settle' || screen === 'shop' || screen === 'hospital') ? screen : 'title';
  a.setScene(evaluateMusicTrack(sc));
}
function wildLvForNight(n) {
  if (n <= 1) return WILD_CONFIG.tutorialLv;
  for (const band of WILD_CONFIG.lvBands) { if (n <= band[0]) return band[1]; }
  return 8;
}

/* ---------- 血压（唯一重开红线）：正常 80–120，起始 90；一档 90–110 / 二档 110–130 / 三档 130–150 / ≥150 爆炸住院重开 ---------- */
function bpTierOf(b) {
  const tiers = BP_CONFIG.tiers;
  if (b >= BP_CONFIG.max) return tiers[3];
  if (b >= 130) return tiers[2];
  if (b >= 110) return tiers[1];
  return tiers[0];
}
function bpClamp(v) { return clamp(v, BP_CONFIG.min, BP_CONFIG.max); }
function bpBarPct(b) { return clamp((b - 0) / BP_CONFIG.barMax * 100, 0, 100); }
/* 血压得分（结算权重 20%，比重不高但唯一与重开挂钩）：
   ≤90 → 100；90–110 一档 100→90；110–130 二档 90→65；130–150 三档 65→20；≥150 不结算（住院重开） */
function bpScore(b) {
  if (b <= 90) return 100;
  if (b <= 110) return Math.round((100 - (b - 90) * 0.5) * 10) / 10;
  if (b <= 130) return Math.round((90 - (b - 110) * 1.25) * 10) / 10;
  if (b < BP_CONFIG.max) return Math.round((65 - (b - 130) * 2.25) * 10) / 10;
  return 0;
}
function bpRangeText(tier) { return tier.idx === 4 ? '≥150' : tier.range; }
function bpRulesHTML() {
  const rows = BP_CONFIG.tiers.map(t => `<div class="bp-rule-row bp-t${t.idx}">
      <span class="bp-rule-bar"></span><b>${t.name}</b><span class="bp-rule-range">${t.range}</span>
      <span class="bp-rule-desc">${t.idx === 4 ? '<b>血压爆炸 → 住院半个月 → 结束游戏，清空进度重开（唯一重开红线）</b>' : t.desc}</span>
    </div>`).join('');
  return `<div class="bp-rules" title="血压配表 BP_CONFIG">
    <div class="bp-rules-title">🩺 血压刻度配表（正常 80–120 · 每夜起始 90 · 进度条 0–150）</div>
    ${rows}
    <div class="bp-rules-note">进度条按 0–150 绘制：94 会落在绿色一档中间（约 63% 位置），到 130 进红色三档，到 150 爆炸。</div>
  </div>`;
}
function captureFaces() {
  const mem = {};
  if (night && night.E) Object.keys(night.E).forEach(uid => { mem[uid] = memberFaceStage(night.E[uid]); });
  return { ov: night ? overallFaceStage(night.H) : 0, mem };
}
/* 比较操作前后的难度脸：升级播「不妙」、降级播「松口气」，返回 up/down/null */
function notifyFaceChange(before) {
  if (!night || !before) return null;
  const ovNow = overallFaceStage(night.H);
  let up = ovNow > before.ov, down = ovNow < before.ov;
  Object.keys(night.E).forEach(uid => {
    const old = before.mem[uid];
    if (old == null) return;
    const cur = memberFaceStage(night.E[uid]);
    if (cur > old) up = true;
    if (cur < old) down = true;
  });
  if (!up && !down) return null;
  const dir = up ? 'up' : 'down';
  sfx(up ? 'faceUp' : 'faceDown');
  return dir;
}

/* ================= 常量 ================= */
const SAVE_KEY = 'zhapi_family_demo_v1';
const NIGHT_TOTAL = 480;      // 22:00 → 06:00
const MIN_PER_SEC = 2.4;      // 时钟流速：2.4 夜晚分钟 / 现实秒（整夜不操作 ≈ 200 秒，计入动作耗时后一局约 140–150 秒）
const TICK_MS = 200;
const MIN_PER_TICK = MIN_PER_SEC * TICK_MS / 1000;
/* 教学夜：3 件不同难度 / 不同类型事件 + 时间快进节点（22:40 / 23:50 / 01:40）；第 3 件固定为离谱事件（高压诡异曲） */
const TUT_IDS = ['tut_emotion', 'tut_missing', 'tut_wild'];
const TUT_SKIP = [40, 110, 220];
const HOUSE_LABELS = ['一居 · 5 格', '两居 · 6 格', '两居·大 · 7 格', '三居 · 8 格'];
const HOUSE_BUDGET = [160, 180, 200, 220];
const HOUSE_INCOME = [1.00, 1.10, 1.15, 1.20];
const HOUSE_SLOTS = [2, 3, 3, 4];
const BIG_REQ = { twoRoom: 1, twoRoomBig: 2, threeRoom: 3 };
const BIG_NAMES = { 2: '两居 6 格', 3: '两居·大 7 格', 4: '三居 8 格' };

/* ================= 状态 ================= */
let save = loadSave();      // { setup, meta } | null
let screen = 'title';
let draft = null;           // 设置页草稿
let night = null;           // 当前夜局
let hospitalInfo = null;    // 血压爆炸住院重开记录
let eidSeq = 0;
let clockTimer = null;
let clockHold = false;
let uiEventIid = null;

function defaultMeta() {
  return { night: 1, money: 0, items: [], renos: [], equipped: [], houseTier: 1, car: false,
           totalNights: 0, bestGrade: '-', fatigue: { bMod: 0, eUid: null, eMod: 0 } };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw);
    if (!o || !o.setup || !o.meta) return null;
    if (!o.meta.fatigue) o.meta.fatigue = { bMod: 0, eUid: null, eMod: 0 };
    if (!o.meta.houseTier) o.meta.houseTier = 1;
    if (!Array.isArray(o.meta.equipped)) o.meta.equipped = [];
    return o;
  } catch (e) { return null; }
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}
function freshDraft() {
  return { step: 0, identity: 'dad', structure: 'couple', spouse: 'partner', templateId: 'three', custom: {} };
}
function customCount(type) { return (draft.custom && draft.custom[type]) || 0; }
function customTotal() { let t = 0; Object.keys(MEMBER_TYPES).forEach(t2 => t += customCount(t2)); return t; }
function customSetupValid() {
  const total = customTotal();
  if (total < 1 || total > 6) return { ok: false, msg: '自定义家庭需选择 1–6 位成员（推荐 3–6 位）' };
  for (const code of Object.keys(MEMBER_TYPES)) {
    if (customCount(code) > MEMBER_TYPES[code].cap) return { ok: false, msg: MEMBER_TYPES[code].short + ' 最多 ' + MEMBER_TYPES[code].cap + ' 位' };
  }
  return { ok: true, msg: '' };
}
function customMembersDef() {
  const out = [];
  for (const code of Object.keys(MEMBER_TYPES)) {
    const c = customCount(code);
    for (let i = 0; i < c; i++) {
      const nm = c > 1 ? MEMBER_TYPES[code].short + ['①', '②', '③'][i] : MEMBER_TYPES[code].short;
      out.push({ type: code, name: nm });
    }
  }
  return out;
}
function identityLabel(identity) { return identity === 'dad' ? '一家主君' : '当家主母'; }
function spouseLabel(setup) { return setup.spouse === 'wife' ? '老婆' : setup.spouse === 'husband' ? '老公' : '伴侣'; }
function structureLabel(setup) { return setup.structure === 'single' ? '单身家长' : '有伴侣'; }
function houseTierOf(meta) { return clamp((meta && meta.houseTier) || 1, 1, 4); }
function houseBudget(tier) { return HOUSE_BUDGET[clamp(tier, 1, 4) - 1]; }
function equippedSlots(meta) { return HOUSE_SLOTS[houseTierOf(meta) - 1]; }
function hasEquip(id) { return save.meta.equipped.includes(id); }
function hasReno(id) { return save.meta.renos.includes(id); }
function memberByUid(uid) { return save.setup.members.find(m => m.uid === uid); }
function buildSetupFromDraft() {
  let membersDef, templateName, room6;
  if (draft.templateId === 'custom') {
    membersDef = customMembersDef();
    templateName = '自定义家庭';
    const types = membersDef.map(m => m.type);
    if (types.some(t => t === 'ELD-O' || t === 'ELD-Y')) room6 = '老人房';
    else if (types.some(t => t.startsWith('PET-'))) room6 = '宠物房';
    else room6 = '儿童房';
  } else {
    const tpl = TEMPLATES.find(t => t.id === draft.templateId) || TEMPLATES[2];
    membersDef = tpl.members.map(m => ({ type: m.type, name: m.name }));
    templateName = tpl.name;
    room6 = tpl.room6;
  }
  const members = membersDef.map((m, i) => ({
    uid: 'm' + (i + 1), type: m.type, name: m.name,
    roomIdx: Math.max(0, ROOM5.indexOf(MEMBER_TYPES[m.type].room))
  }));
  return {
    identity: draft.identity, structure: draft.structure,
    spouse: draft.spouse || 'partner',
    templateId: draft.templateId, templateName, room6, members
  };
}

/* ================= 渲染入口 ================= */
function render() {
  const root = app();
  if (screen === 'title') root['innerHTML'] = titleHTML();
  else if (screen === 'setup') root['innerHTML'] = setupHTML();
  else if (screen === 'night') { root['innerHTML'] = nightHTML(); updateClockUI(); }
  else if (screen === 'settle') root['innerHTML'] = settleHTML();
  else if (screen === 'shop') root['innerHTML'] = shopHTML();
  else if (screen === 'hospital') root['innerHTML'] = hospitalHTML();
  syncAudioScene();
}

/* ================= 标题页 ================= */
function titleHTML() {
  const hasSave = !!(save && save.setup);
  const meta = save ? save.meta : null;
  return `<div class="screen title-screen">
    <div class="title-kicker">DEMO v2.7 · 消耗实感加重 + 主页返回 · 离谱事件 × 高压诡异曲</div>
    <div class="title-hero">
      <div class="title-face">${faceSVG('demon')}<span class="face-pill demon">DEMON</span></div>
      <div class="logo-title">扎啤家庭</div>
      <div class="logo-sub">今晚，你是这个家的<span>一家主君 / 当家主母</span></div>
    </div>
    <p class="title-desc">白天挣钱撑起这个家，夜里值班守护这个家。<br>从 22:00 到 06:00，接住每个房间依次发生的突发状况。</p>
    <div class="title-actions">
      ${hasSave ? `<button class="btn btn-primary" data-act="continue">▶ 继续值班 · 第 ${meta.night} 夜</button>` : ''}
      <button class="btn ${hasSave ? '' : 'btn-primary'}" data-act="new-game">${hasSave ? '开始新游戏（覆盖存档）' : '开始游戏'}</button>
      <button class="btn btn-ghost" data-act="show-rules">玩法说明</button>
      ${hasSave ? `<button class="btn btn-ghost btn-small" data-act="reset-save">重置存档</button>` : ''}
    </div>
    ${hasSave ? `<div class="save-brief">存档：${esc(save.setup.templateName)} · ${structureLabel(save.setup)} · ${HOUSE_LABELS[houseTierOf(meta) - 1]} · 余额 ¥${meta.money} · 已过 ${meta.totalNights} 夜</div>` : ''}
    <div class="title-foot">Demo 体验加速数值 · 难度脸自绘 × 极简自作曲 · 虚构家庭剧情，不构成医疗 / 育儿建议</div>
  </div>`;
}

/* ================= 开局设置（分页式） ================= */
function setupSteps() {
  const steps = [
    { key: 'identity', title: '身份' },
    { key: 'structure', title: '家庭结构' }
  ];
  if (draft.structure === 'couple') steps.push({ key: 'spouse', title: '伴侣称呼' });
  steps.push({ key: 'family', title: '家庭' });
  steps.push({ key: 'confirm', title: '确认' });
  return steps;
}
function setupHTML() {
  const steps = setupSteps();
  draft.step = clamp(draft.step, 0, steps.length - 1);
  const cur = steps[draft.step];
  const isCustom = draft.templateId === 'custom';
  const customValid = isCustom ? customSetupValid() : { ok: true, msg: '' };
  const stepBar = `<div class="steps-bar">${steps.map((s, i) => `<div class="step-node ${i < draft.step ? 'done' : i === draft.step ? 'now' : ''}"><span class="sn-dot">${i < draft.step ? '✓' : i + 1}</span><span class="sn-label">${s.title}</span></div>`).join('')}</div>`;

  let body = '';
  if (cur.key === 'identity') {
    const cards = [
      { v: 'dad', title: '👑 一家主君', desc: '动手能力：亲自下场睡眠 −10 min、效果 +20%｜主动技「先修再说」：免费关闭 1 个物理 / 房屋事件' },
      { v: 'mom', title: '👑 当家主母', desc: '情绪雷达：预告下一张事件的时间与标题；共情效果 +20%｜主动技「全家日程表」：接下来 2 次动作时间 −50%' }
    ].map(o => `<button class="opt-card opt-wide ${draft.identity === o.v ? 'selected' : ''}" data-act="pick-identity" data-v="${o.v}">
        <div class="oc-title">${o.title}</div><div class="oc-desc">${o.desc}</div></button>`).join('');
    body = `<div class="setup-q">今晚，你在家里是什么身份？</div><div class="opt-list">${cards}</div>
      <div class="setup-tip">身份只决定你的被动与主动技，不限制性别；伴侣称呼下一步可以自由选。</div>`;
  } else if (cur.key === 'structure') {
    const cards = [
      { v: 'couple', title: '💑 有伴侣', desc: '每夜 1 次「伴侣顶班」：不耗睡眠 / 时间，成功率随事件 Lv 100/85/70/55%；使用后当夜收益 ×0.90' },
      { v: 'single', title: '💪 单身家长', desc: '「一户人家」睡眠上限 +30 min、预算 +20；每夜 1 次「独当一面」：100% 完成当前阶段，血压 +6+Lv' }
    ].map(o => `<button class="opt-card opt-wide ${draft.structure === o.v ? 'selected' : ''}" data-act="pick-structure" data-v="${o.v}">
        <div class="oc-title">${o.title}</div><div class="oc-desc">${o.desc}</div></button>`).join('');
    body = `<div class="setup-q">家里有另一半吗？</div><div class="opt-list">${cards}</div>
      <div class="setup-tip">有伴侣 → 下一步选择伴侣称呼；单身家长 → 直接进入家庭选择。</div>`;
  } else if (cur.key === 'spouse') {
    const opts = [
      { v: 'wife', title: '👩 老婆', desc: '顶班时显示「老婆顶班」' },
      { v: 'husband', title: '👨 老公', desc: '顶班时显示「老公顶班」' },
      { v: 'partner', title: '💞 伴侣（不限性别）', desc: '不限性别 / 自由称呼，顶班时显示「伴侣顶班」' }
    ];
    const cards = opts.map(o => `<button class="opt-card opt-wide ${draft.spouse === o.v ? 'selected' : ''}" data-act="pick-spouse" data-v="${o.v}">
        <div class="oc-title">${o.title}</div><div class="oc-desc">${o.desc}</div></button>`).join('');
    body = `<div class="setup-q">怎么称呼你的另一半？</div><div class="opt-list">${cards}</div>
      <div class="setup-tip">称呼不影响数值；不论你选主君还是主母，都可以自由选择老婆 / 老公 / 伴侣。</div>`;
  } else if (cur.key === 'family') {
    const tplCards = TEMPLATES.map(t => {
      const mems = t.members.map(m => MEMBER_TYPES[m.type].emoji + m.name).join(' ');
      const stars = '★'.repeat(t.stars) + '☆'.repeat(4 - Math.min(4, t.stars));
      return `<button class="tpl-card ${draft.templateId === t.id ? 'selected' : ''}" data-act="pick-template" data-v="${t.id}">
        <div class="tpl-name"><span>${t.emoji} ${t.name}</span><span class="tpl-stars">${stars}</span></div>
        <div class="tpl-members">${mems}</div>
        <div class="tpl-feature">${t.feature}</div>
      </button>`;
    }).join('');
    const customCard = `<button class="tpl-card ${isCustom ? 'selected' : ''}" data-act="pick-template" data-v="custom" style="grid-column:1 / -1">
        <div class="tpl-name"><span>🧩 自定义家庭</span><span class="tpl-stars">1–6 位</span></div>
        <div class="tpl-members">从 10 类成员中自选：老人 70 前 / 70 后、婴儿 / 儿童 / 青少年、猫 / 狗 / 荷兰猪 / 鹦鹉 / 金鱼</div>
        <div class="tpl-feature">同类上限：荷兰猪≤3 金鱼≤3 鹦鹉≤2 猫≤2 狗≤1 婴儿≤2 其他≤2</div>
      </button>`;
    let customBox = '';
    if (isCustom) {
      const rows = Object.keys(MEMBER_TYPES).map(code => {
        const t = MEMBER_TYPES[code]; const c = customCount(code);
        return `<div class="member-row">
          <div class="member-info"><span class="member-emoji">${t.emoji}</span>
            <div><div class="member-name">${t.name} <span class="muted tiny">×${c}</span></div><div class="member-hint">${t.hint}</div></div></div>
          <div class="counter">
            <button data-act="custom-dec" data-type="${code}" ${c <= 0 ? 'disabled' : ''}>−</button>
            <span class="cnt">${c}</span>
            <button data-act="custom-inc" data-type="${code}" ${c >= t.cap ? 'disabled' : ''}>+</button>
          </div>
        </div>`;
      }).join('');
      customBox = `<div class="custom-box">${rows}
        <div class="row-between" style="margin-top:6px"><span class="small muted">已选 ${customTotal()} / 6 位（推荐 3–6 位）</span>
        <span class="small" style="color:${customValid.ok ? '#9df5c4' : '#ff98a4'}">${customValid.ok ? '✔ 配置有效' : esc(customValid.msg)}</span></div>
      </div>`;
    }
    body = `<div class="setup-q">今晚要守护一个怎样的家？</div><div class="tpl-grid">${tplCards}${customCard}</div>${customBox}`;
  } else {
    // confirm
    let membersDesc;
    if (!isCustom) {
      const tpl = TEMPLATES.find(t => t.id === draft.templateId) || TEMPLATES[2];
      membersDesc = tpl.members.map(m => `${MEMBER_TYPES[m.type].emoji}${m.name}`).join('  ');
    } else {
      membersDesc = customMembersDef().map(m => `${MEMBER_TYPES[m.type].emoji}${m.name}`).join('  ') || '（未选择）';
    }
    const spouseStr = draft.structure === 'couple' ? (draft.spouse === 'wife' ? '老婆' : draft.spouse === 'husband' ? '老公' : '伴侣（不限性别）') : '无（单身家长）';
    const tplName = isCustom ? '自定义家庭' : (TEMPLATES.find(t => t.id === draft.templateId) || TEMPLATES[2]).name;
    body = `<div class="setup-q">核对你的开局</div>
      <div class="setup-summary confirm-card">
        <div class="rc-row"><span>身份</span><b>${identityLabel(draft.identity)}</b></div>
        <div class="rc-row"><span>家庭结构</span><b>${draft.structure === 'couple' ? '有伴侣' : '单身家长'}</b></div>
        <div class="rc-row"><span>伴侣称呼</span><b>${spouseStr}</b></div>
        <div class="rc-row"><span>家庭</span><b>${esc(tplName)}</b></div>
        <div class="rc-row"><span>成员</span><b style="text-align:right">${membersDesc}</b></div>
        <div class="rc-row"><span>开局房间</span><b>一居 5 格（客厅 / 厨房 / 主卧 / 次卧 / 阳台·卫浴）</b></div>
      </div>
      <div class="setup-summary" style="margin-top:8px">
        ⏰ 夜晚 22:00 → 06:00（一局约 2.5 分钟）：时钟快速走动，事件依次发生，点击房间处理。<br>
        🧩 事件按 Lv 与房屋格数需要 1–4 个动作解决：任意方法都能推进 1 步，不同处置的效果与代价不一样，需要自己摸索。<br>
        🩺 <b style="color:#ff9daa">血压每夜从 90 起（正常 80–120）：一档 90–110 / 二档 110–130 / 三档 130–150；到 150 直接血压爆炸、住院半个月、结束游戏，只能重开</b>——它是唯一会触发重开的数值。<br>
        💰 家庭预算每夜 160 起：亲自下场 / 提前备书包要材料费，花钱摆平 / 请外援 / 送医更贵；每步真的会扣预算，进度条下方会累计「已花 ¥xx」。<br>
        📈 换房（5→6→7→8 格）会让事件需要的动作更多、Lv 更高，同时预算与收益也会提升（预算 160→180→200→220）。
      </div>
      <div class="demo-note">Demo 体验加速数值 · 第 1 夜为教学夜：时间快进引导 3 件不同难度的事件，手把手学会上手</div>`;
  }

  const last = draft.step === steps.length - 1;
  const nextDisabled = (cur.key === 'family' && isCustom && !customValid.ok);
  return `<div class="screen setup-screen">
    <div class="setup-header"><button class="btn btn-ghost btn-small" data-act="back-title">← 标题</button><h2>开局设置</h2></div>
    ${stepBar}
    <div class="setup-progress">第 ${draft.step + 1} / ${steps.length} 步 · ${cur.title}</div>
    <div class="setup-panel">${body}</div>
    <div class="setup-nav">
      ${draft.step > 0 ? `<button class="btn btn-ghost" data-act="setup-prev">← 上一步</button>` : '<span></span>'}
      ${last
        ? `<button class="btn btn-primary" data-act="start-run">🌙 开始第 1 夜</button>`
        : `<button class="btn btn-primary" data-act="setup-next" ${nextDisabled ? 'disabled' : ''}>下一步 →</button>`}
    </div>
  </div>`;
}

/* ================= 时钟组件 ================= */
function clockWidgetHTML() {
  const remain = Math.max(0, NIGHT_TOTAL - (night ? night.elapsed : 0));
  const cur = fmtClock(night ? night.elapsed : 0);
  return `<div class="clock-widget" id="clock-widget" title="夜晚时钟 22:00 → 06:00">
    <div class="clock-face">
      <svg viewBox="0 0 90 90" aria-hidden="true">
        <circle cx="45" cy="45" r="38" class="clock-track"/>
        <circle cx="45" cy="45" r="38" class="clock-arc" id="clock-arc" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 45 45)"/>
        <circle cx="45" cy="45" r="29" class="clock-inner"/>
        <g class="clock-marks">
          <line x1="45" y1="8" x2="45" y2="13"/><line x1="82" y1="45" x2="77" y2="45"/>
          <line x1="45" y1="82" x2="45" y2="77"/><line x1="8" y1="45" x2="13" y2="45"/>
        </g>
        <line x1="45" y1="45" x2="45" y2="29" class="clock-hand hour" id="clock-hand-hour" transform="rotate(300 45 45)"/>
        <line x1="45" y1="45" x2="45" y2="19" class="clock-hand min" id="clock-hand-min" transform="rotate(0 45 45)"/>
        <circle cx="45" cy="45" r="3.2" class="clock-dot"/>
      </svg>
    </div>
    <div class="clock-info"><b id="clock-time">${cur}</b><span id="clock-remain">剩 ${fmtRemain(remain)}</span></div>
  </div>`;
}
function updateClockUI() {
  if (!night || screen !== 'night') return;
  const elapsed = night.elapsed;
  const remain = Math.max(0, night.totalMin - elapsed);
  const total = 22 * 60 + elapsed;
  const hh = Math.floor(total / 60) % 24, mm = Math.floor(total % 60);
  const t = document.getElementById('clock-time'); if (t) t.textContent = pad2(hh) + ':' + pad2(mm);
  const r = document.getElementById('clock-remain'); if (r) r.textContent = '剩 ' + fmtRemain(remain);
  const arc = document.getElementById('clock-arc');
  if (arc) arc.setAttribute('stroke-dasharray', (remain / night.totalMin * 100).toFixed(2) + ' 100');
  const widget = document.getElementById('clock-widget');
  if (widget) { widget.classList.toggle('low', remain <= 120); widget.classList.toggle('mid', remain <= 240 && remain > 120); }
  const hourHand = document.getElementById('clock-hand-hour');
  if (hourHand) { const m12 = total % 720; hourHand.setAttribute('transform', 'rotate(' + (m12 / 720 * 360).toFixed(1) + ' 45 45)'); }
  const minHand = document.getElementById('clock-hand-min');
  if (minHand) { minHand.setAttribute('transform', 'rotate(' + ((total % 60) / 60 * 360).toFixed(1) + ' 45 45)'); }
  document.querySelectorAll('[data-countdown-iid]').forEach(node => {
    const ev = night.events.find(e => e.iid === node.getAttribute('data-countdown-iid'));
    if (!ev || ev.status !== 'active') { node.textContent = ''; node.classList.remove('urgent'); return; }
    const left = Math.max(0, Math.ceil(ev.expireAt - elapsed));
    node.textContent = '⏳ ' + left + 'min';
    node.classList.toggle('urgent', left <= 30);
  });
}

/* ================= 事件阶段 / 数值辅助 ================= */
function stepInfoOf(ev) {
  const total = ev.steps.length;
  const idx = Math.min(ev.stepIdx, total - 1);
  const role = ev.steps[idx];
  return { idx, total, role, label: ROLE_LABELS[role] || role, hint: ROLE_HINTS[role] || '', done: ev.stepIdx >= total };
}
function stageScale(total) { return total <= 1 ? 1 : total === 2 ? 0.65 : total === 3 ? 0.5 : 0.42; }
/* 多步骤把同一件事拆成 1–4 步：每步的睡眠 / 预算消耗按步数缩放，总消耗与单步接近但略高 */
function timeCostScale(total) { return total <= 1 ? 1 : total === 2 ? 0.65 : total === 3 ? 0.52 : 0.45; }
function patienceOf(evLike) { return clamp(70 + evLike.lv * 14 + (evLike.steps.length - 1) * 30, 80, 240); }
function buildSteps(def, lv) {
  let want = 1;
  if (lv >= 3) want++;
  if (lv >= 5) want++;
  if (lv >= 7) want++;
  want += Math.min(2, Math.max(0, houseTierOf(save.meta) - 1));
  want = clamp(want, 1, 4);
  const base = (def.plan && def.plan.length) ? def.plan.slice() : ['listen', 'reason', 'gift'];
  const roles = base.slice(0, Math.min(base.length, want));
  const fallback = ['gift', 'reason', 'listen', 'solve'];
  let fi = 0;
  let guard = 0;
  while (roles.length < want && guard++ < 12) {
    const r = fallback[fi++ % fallback.length];
    if (roles[roles.length - 1] !== r) roles.push(r);
  }
  return roles;
}

/* ================= 夜晚界面 ================= */
function roomMembers(idx) { return save.setup.members.filter(m => m.roomIdx === idx); }
function activeEvents() { return night.events.filter(e => e.status === 'active'); }
function eventsInRoom(idx) { return activeEvents().filter(e => e.roomIdx === idx); }
function eventEmoji(ev) {
  if (ev.def && ev.def.wild) return '😱';
  if (ev.memberUid) { const m = memberByUid(ev.memberUid); return m ? MEMBER_TYPES[m.type].emoji : '❗'; }
  const tags = ev.def.tags;
  if (tags.includes('网络')) return '📶';
  if (tags.includes('卫生')) return '🧹';
  if (tags.includes('水电')) return '💧';
  if (tags.includes('社交')) return '🚪';
  return '🏠';
}
function statusChips() {
  const out = [];
  const single = save.setup.structure === 'single';
  if (single) out.push(`<span class="ready-btn purple ${night.flags.soloUsed ? 'used' : 'on'}">💪 独当一面 ${night.flags.soloUsed ? '已用' : '×1'}</span>`);
  else {
    const blocked = night.affixes.some(a => a.noPartner);
    out.push(`<span class="ready-btn ${(night.flags.partnerUsed || blocked) ? 'used' : 'on'}">💑 ${spouseLabel(save.setup)}顶班 ${blocked ? '停用（出差）' : night.flags.partnerUsed ? '已用' : '×1'}</span>`);
  }
  if (save.setup.identity === 'mom') out.push(`<span class="ready-btn purple ${night.flags.skillUsed ? 'used' : 'on'}">🗓️ 全家日程表 ${night.flags.skillUsed ? '已启用' : '×1'}</span>`);
  if (save.setup.identity === 'dad') out.push(`<span class="ready-btn ${night.flags.skillUsed ? 'used' : 'on'}">🔧 先修再说 ${night.flags.skillUsed ? '已用' : '×1'}</span>`);
  if (night.affixes.some(a => a.id === 'community') && !night.flags.communityUsed) out.push(`<span class="ready-btn on">🏘️ 社区互助 ×1</span>`);
  const eq = save.meta.equipped.map(id => ITEMS.find(i => i.id === id)).filter(Boolean);
  if (eq.length) out.push(`<span class="chip">🎒 ${eq.map(i => i.emoji + i.name).join(' · ')}</span>`);
  if (save.setup.identity === 'mom' && night.momForecast) out.push(`<span class="chip purple">🔮 预告：${esc(night.momForecast)}</span>`);
  if (activeWildEvents().length) out.push(`<span class="ready-btn wild-on">😱 离谱事件进行中</span>`);
  const bpT = bpTierOf(night.B);
  out.push(`<span class="bp-chip bp-t${bpT.idx}" title="${esc(bpT.desc)}">🩺 血压 ${night.B} · ${bpT.name}${bpT.idx === 2 ? ' · 偏高' : bpT.idx === 3 ? ' · 危险！150 爆炸重开' : ''}</span>`);
  return out.join('');
}
function countdownSpan(iid) {
  const ev = night.events.find(e => e.iid === iid);
  if (!ev) return '';
  const left = Math.max(0, Math.ceil(ev.expireAt - night.elapsed));
  return `<span class="cd" data-countdown-iid="${iid}">⏳ ${left}min</span>`;
}
function roomCellHTML(idx) {
  const roomName = ROOM5[idx];
  const mems = roomMembers(idx);
  const evs = eventsInRoom(idx);
  const ev = evs[0];
  const isTutTarget = !!(ev && night.tutorial && night.tut && night.tut.currentId === ev.iid);
  const more = evs.length > 1 ? evs.length - 1 : 0;
  if (mems.length === 0 && !ev) {
    return `<div class="room-cell empty-room">
      <div class="room-head"><span class="room-name">${roomName}</span></div>
      <div class="room-main"><div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:26px;opacity:.5">🏠</div>
        <div class="room-who"><div class="room-member">空房间</div><div class="room-state">今晚很安静</div></div></div>
      <div class="room-calm">没有动静</div></div>`;
  }
  const main = mems[0];
  const e0 = main ? night.E[main.uid] : 50;
  const stg = memberFaceStage(e0);
  const fkey = MEMBER_FACE_KEYS[stg];
  const emojis = mems.map(m => MEMBER_TYPES[m.type].emoji).join('');
  const names = mems.map(m => m.name).join('、');
  const faceBox = main
    ? `<div class="room-face" title="情绪难度脸：${faceLabel(fkey)}">${faceSVG(fkey)}</div>`
    : `<div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:26px">🏠</div>`;
  const stateLine = main ? `${MEMBER_STATES[stg]} · ${faceEn(fkey)}${ev && ev.timeouts ? ' · 超时×' + ev.timeouts : ''}` : (ev && ev.def.wild ? '离谱事件' : '房屋事件');
  let evBlock = `<div class="room-calm">平静 · 没有动静</div>`;
  if (ev) {
    const info = stepInfoOf(ev);
    const stepTxt = `还需 ${Math.max(1, info.total - info.idx)}/${info.total} 个动作`;
    evBlock = `<div class="room-event"><span class="ev-ico">${eventEmoji(ev)}</span>${esc(ev.def.title)}${more ? ' +' + more : ''}</div>
      <div class="room-sub">${stepTxt} · ${countdownSpan(ev.iid)}</div>`;
  }
  return `<button class="room-cell ${ev ? 'has-event' : ''} ${ev && ev.lv >= 6 ? 'high' : ''} ${ev && ev.def.wild ? 'wild' : ''} ${isTutTarget ? 'tut-target' : ''}" data-act="open-room" data-room="${idx}">
    <div class="room-head"><span class="room-name">${roomName}</span>${ev ? `<span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>` : ''}</div>
    <div class="room-main">${faceBox}
      <div class="room-who">
        <div class="room-member"><span class="room-emoji">${emojis || '🏠'}</span>${esc(names || '房屋')}</div>
        <div class="room-state">${stateLine}</div>
      </div></div>
    ${evBlock}
  </button>`;
}
function extraRoomCellHTML(idx) {
  const tier = houseTierOf(save.meta);
  const roomIdxToTier = idx - 3; // idx5 -> tier2, idx6 -> tier3, idx7 -> tier4
  const names = [save.setup.room6 || '新房间', '书房', '客房'];
  const descs = ['对应事件 Lv −1', '学习 / 情绪事件 Lv −1', '每夜预算 +10'];
  const lockHints = ['换两居解锁', '换两居·大解锁', '换三居解锁'];
  const k = idx - 5;
  const unlocked = tier >= roomIdxToTier;
  if (!unlocked) {
    return `<div class="room-cell locked"><div>🔒 第 ${idx + 1} 格<br><span class="tiny">${lockHints[k]}</span></div></div>`;
  }
  return `<div class="room-cell extra-room">
    <div class="room-head"><span class="room-name">${esc(names[k])}</span><span class="lv-badge" style="border-color:rgba(52,224,138,.5);color:#9df5c4">已解锁</span></div>
    <div class="room-main"><div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:26px">🛏️</div>
      <div class="room-who"><div class="room-member">第 ${idx + 1} 格</div><div class="room-state">${descs[k]}</div></div></div>
    <div class="room-calm">房屋升级奖励</div></div>`;
}
function nightHTML() {
  const N = night;
  const ovStg = overallFaceStage(N.H);
  const ovKey = OVERALL_FACE_KEYS[ovStg];
  const ovMeta = faceMeta(ovKey);
  const act = activeEvents();
  const tier = houseTierOf(save.meta);
  const bpT = bpTierOf(N.B);
  const usedS = Math.max(0, Math.round(N.Smax - N.S));
  const usedM = Math.max(0, Math.round(N.Mmax - N.M));
  const ls = N.lastSpend || { sleep: 0, budget: 0 };
  const sLow = N.S < SLEEP_COEF_CONFIG.mid ? 'crit' : N.S < SLEEP_COEF_CONFIG.full ? 'low' : '';
  const mLow = N.M < N.Mmax * 0.15 ? 'crit' : N.M < N.Mmax * 0.4 ? 'low' : '';
  const affixChips = [
    `<span class="chip gold">${N.seasonal.emoji} ${N.seasonal.name}：${esc(N.seasonal.desc)}</span>`,
    ...N.affixes.map(a => `<span class="chip ${a.type === '负面' ? 'red' : a.type === '正面' ? 'green' : 'purple'}">${a.emoji} ${a.name}：${esc(a.desc)}</span>`)
  ].join('');
  const cells = [0, 1, 2, 3, 4].map(i => roomCellHTML(i)).join('') + [5, 6, 7].map(i => extraRoomCellHTML(i)).join('');

  const logRows = act.map(ev => {
    const info = stepInfoOf(ev);
    const stepTxt = `还需 ${Math.max(1, info.total - info.idx)}/${info.total} 个动作`;
    return `<button class="active-row ${ev.def.wild ? 'wild' : ''}" data-act="open-event" data-iid="${ev.iid}">
      <span class="ar-emoji">${eventEmoji(ev)}</span>
      <span class="ar-main"><span class="ar-title">${esc(ev.def.title)}</span><span class="ar-sub">${ev.def.wild ? '离谱事件 · ' : ''}${stepTxt} · Lv ${ev.lv}</span></span>
      <span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>
      ${countdownSpan(ev.iid)}
      ${ev.timeouts ? `<span class="ar-over">超时×${ev.timeouts}</span>` : ''}
    </button>`;
  }).join('');

  const breatheCd = Math.max(0, Math.ceil(N.flags.breatheNextAt - N.elapsed));
  const breatheDisabled = breatheCd > 0;
  const momSkillTxt = N.flags.scheduleCharges > 0 ? `生效中 ×${N.flags.scheduleCharges}` : (N.flags.skillUsed ? '已启用' : '2 次动作时间−50%');

  return `<div class="screen night-screen">
    <div class="topbar">
      <div class="topbar-left"><span class="night-no">第 ${N.number} 夜</span><span class="house-chip">🏠 ${HOUSE_LABELS[tier - 1]}</span></div>
      <div class="topbar-right">
        <button class="btn btn-ghost btn-small home-btn" data-act="ask-home" title="返回主页（当前夜从头开始，已结算进度保留）">🏠<span class="home-btn-txt"> 主页</span></button>
        <button class="btn btn-ghost btn-small" data-act="show-rules" title="玩法说明">?</button>
        ${clockWidgetHTML()}
      </div>
    </div>
    ${N.tutorial ? `${tutBannerHTML()}${tutorialCoachHTML()}` : `<div class="affix-bar">${affixChips}</div>`}

    <div class="hud">
      <div class="stat h"><div class="st-label">家庭和谐</div><div class="st-val">${N.H > 0 ? '+' : ''}${N.H}</div>
        <div class="st-bar"><i style="width:${clamp((N.H + 100) / 2, 0, 100)}%"></i></div><div class="hud-face" title="家庭难度脸：${faceLabel(ovKey)}（${ovMeta.desc}）">${faceSVG(ovKey)}</div></div>
      <div class="stat b tier-${bpT.idx} ${bpT.idx >= 3 ? 'danger' : ''}" title="血压 80–150：正常 80–120；一档 90–110 / 二档 110–130 / 三档 130–150 / ≥150 血压爆炸→住院半个月→结束游戏，必须重开（唯一重开红线）">
        <div class="st-label">家长血压 <span class="bp-tag bp-t${bpT.idx}">${bpT.name}${bpT.idx === 2 ? '·偏高' : bpT.idx === 3 ? '·危险' : ''}</span></div>
        <div class="st-val">${N.B}<small>/${BP_CONFIG.barMax}</small></div>
        <div class="st-bar bp-bar"><i style="width:${bpBarPct(N.B)}%"></i></div>
        <div class="bp-note">${bpT.idx === 1 ? '正常 80–120 · 150 爆炸重开' : bpT.idx === 2 ? '二档偏高 · 150 爆炸重开' : '三档危险！150 爆炸重开'}</div>
      </div>
      <div class="stat s ${sLow} ${ls.sleep > 0 ? 'burn' : ''}"><div class="st-label">睡眠时长</div><div class="st-val">${Math.round(N.S)}<small>/${N.Smax}</small></div>
        <div class="st-bar"><i style="width:${clamp(N.S / N.Smax * 100, 0, 100)}%"></i></div>
        <div class="res-note">已消耗 ${usedS}min${ls.sleep > 0 ? ` · 本次 −${ls.sleep}min` : ''}</div></div>
      <div class="stat m ${mLow} ${ls.budget > 0 ? 'burn' : ''}"><div class="st-label">家庭预算</div><div class="st-val">¥${Math.round(N.M)}<small>/${Math.round(N.Mmax)}</small></div>
        <div class="st-bar"><i style="width:${clamp(N.M / N.Mmax * 100, 0, 100)}%"></i></div>
        <div class="res-note">已花 ¥${usedM}${ls.budget > 0 ? ` · 本次 −¥${ls.budget}` : ''}</div></div>
    </div>

    <div class="status-row">${statusChips()}<span class="diff-chip diff-${ovKey}" title="家庭难度脸：${faceLabel(ovKey)}（${ovMeta.desc}）"><span class="dc-face">${faceSVG(ovKey)}</span><b style="color:${ovMeta.color}">${ovMeta.en}</b><span>${ovMeta.cn}</span></span><span class="paused-hint ${N.tutorial ? 'tut-paused' : ''}">${N.tutorial ? '⏸ 教学夜 · 时间快进' : '⏰ 时间正在流逝'}</span></div>

    <div class="grid">${cells}</div>

    <div class="toolbar">
      <button class="btn" data-act="utility-breathe" ${breatheDisabled ? 'disabled' : ''}>😮‍💨 深呼吸 <span class="cost">${breatheDisabled ? '冷却 ' + breatheCd + 'min' : '15min · B−10'}</span></button>
      <button class="btn" data-act="utility-overtime" ${night.flags.overtimeUsed >= 1 ? 'disabled' : ''}>🌙 熬夜加班 <span class="cost">60min · +¥60</span></button>
      ${save.setup.identity === 'mom' ? `<button class="btn" data-act="mom-schedule" ${night.flags.skillUsed ? 'disabled' : ''}>🗓️ 全家日程表 <span class="cost">${esc(momSkillTxt)}</span></button>` : ''}
      ${night.affixes.some(a => a.id === 'community') ? `<button class="btn" data-act="community-help" ${night.flags.communityUsed ? 'disabled' : ''}>🏘️ 社区互助 <span class="cost">1 次</span></button>` : ''}
    </div>

    <div class="active-list">
      <div class="active-list-title"><span>当前事件（${act.length}）</span><span class="muted tiny">超时未处理会闹大 · Lv 与阶段会上升</span></div>
      ${logRows || `<div class="muted small" style="padding:6px 2px">现在没有事件。时钟正在走，下一件事可能随时发生……</div>`}
    </div>

    <div class="night-foot">${N.tutorial ? '🎓 教学夜已暂停计时：跟着上方引导，点「时间快进」推进' : '🌅 时钟走到 06:00 自动结算 · 点击房间处理事件'}</div>
  </div>`;
}

/* ================= 时钟推进 ================= */
function startClock() { stopClock(); clockTimer = setInterval(() => { tickClock(MIN_PER_TICK); }, TICK_MS); }
function stopClock() { if (clockTimer) { clearInterval(clockTimer); clockTimer = null; } }

function tickClock(dt) {
  if (!night || night.done || screen !== 'night' || clockHold || night.tutorial) return; // 教学夜：时间由「快进」跳过，不自然流逝
  const step = (dt == null) ? MIN_PER_TICK : dt;
  night.elapsed = Math.min(night.totalMin, night.elapsed + step);

  let needRender = false;
  if (spawnDue()) needRender = true;

  if (night.elapsed >= night.totalMin) {
    if (needRender) render();
    dawnEnd();
    return;
  }

  const dueTimeouts = night.events.filter(e => e.status === 'active' && night.elapsed >= e.expireAt);
  if (dueTimeouts.length) {
    for (const ev of dueTimeouts) {
      if (ev.status !== 'active') continue;
      timeoutEvent(ev);
      if (screen !== 'night' || !night || night.done) return; // 血压 ≥150 已触发住院重开
      if (night.elapsed >= night.totalMin) { render(); dawnEnd(); return; }
    }
    needRender = true;
  }

  if (needRender) {
    render();
    refreshOpenEventModal();
  } else {
    updateClockUI();
  }
}
function refreshOpenEventModal() {
  if (!modalRoot().classList.contains('open') || !uiEventIid) return;
  const ev = night.events.find(e => e.iid === uiEventIid && e.status === 'active');
  if (ev) openEventPanel(ev.iid);
  else { closeModal(); toast('这件事超时了，房间已经安静下来……', 'bad', 2200); }
}

/* ================= 事件调度 ================= */
function getSeasonal(nightNum) {
  const idx = ((nightNum - 1) % 10) + 1;
  return SEASONAL_CYCLE.find(s => s.nights.includes(idx)) || SEASONAL_CYCLE[0];
}
function rollAffixes(nightNum, structure) {
  if (nightNum === 1) return [];
  const pool = ['cold_wave', 'overtime', 'payday', 'bonus', 'double_work', 'neighbor',
    structure === 'single' ? 'community' : 'partner_trip', 'kids_sleep', 'moon'];
  let count = nightNum === 2 ? 1 : (nightNum >= 5 && Math.random() < 0.5 ? 2 : 1);
  const picked = [];
  if (nightNum === 2) {
    const soft = ['kids_sleep', 'bonus', 'overtime', 'moon', 'double_work'];
    picked.push(pick(soft));
  } else {
    let tries = 0;
    while (picked.length < count && tries < 40) {
      tries++;
      const id = pick(pool);
      if (picked.includes(id)) continue;
      if (id === 'kids_sleep' && picked.includes('partner_trip')) continue;
      if (id === 'partner_trip' && picked.includes('kids_sleep')) continue;
      picked.push(id);
    }
    if (!picked.length) picked.push('bonus');
  }
  return picked.map(id => AFFIXES[id]);
}

function weightedPick(list) {
  const weights = list.map(d => {
    let w = 1;
    night.affixes.forEach(a => {
      if (a.weightBoost) Object.keys(a.weightBoost).forEach(tag => { if (d.tags.includes(tag)) w *= a.weightBoost[tag]; });
    });
    return w;
  });
  let idxs = list.map((d, i) => i).filter(i => !night.usedDefs.has(list[i].id));
  if (!idxs.length) idxs = list.map((d, i) => i);
  const total = idxs.reduce((s, i) => s + weights[i], 0);
  let r = Math.random() * total;
  for (const i of idxs) { r -= weights[i]; if (r <= 0) return list[i]; }
  return list[idxs[idxs.length - 1]];
}
function pickEventDef(t) {
  const present = new Set(save.setup.members.map(m => m.type));
  const memberDefs = EVENTS.filter(d => !d.chainOnly && !d.house && present.has(d.memberType));
  const houseDefs = EVENTS.filter(d => !d.chainOnly && d.house);
  const plannedHouse = night.pending.filter(p => { const d = EVENTS.find(e => e.id === p.defId); return d && d.house; }).length
    + night.events.filter(e => e.def.house && e.status === 'active').length;
  const freshMember = memberDefs.filter(d => !night.usedDefs.has(d.id));
  const freshHouse = houseDefs.filter(d => !night.usedDefs.has(d.id));
  let useHouse = (t == null || t >= 90) && houseDefs.length > 0 && plannedHouse < 2 && Math.random() < 0.24;
  if (!memberDefs.length) useHouse = true;
  // 单成员家庭的事件池只有 3 个：用完后优先补没出现过的房屋事件，避免同一夜重复同一件事
  if (memberDefs.length && !freshMember.length && freshHouse.length && plannedHouse < 2) useHouse = true;
  if (useHouse) return weightedPick(freshHouse.length ? freshHouse : houseDefs);
  return weightedPick(memberDefs);
}
function pickWildDef() {
  const allWild = EVENTS.filter(d => d.wild);
  const fresh = allWild.filter(d => !night.usedDefs.has(d.id));
  return pick(fresh.length ? fresh : allWild);
}
/* 每夜保底 1 件离谱事件：前 3 夜必出；中后段压轴（约夜程 55%），在场即触发高压诡异曲 */
function injectWildPending() {
  if (!night || night.tutorial) return;
  const count = Math.max(1, WILD_CONFIG.guaranteedPerNight || 1);
  for (let k = 0; k < count; k++) {
    if (!night.pending.length) break;
    const slotIdx = clamp(Math.floor(night.pending.length * (WILD_CONFIG.slotRatio || 0.55)), 1, night.pending.length - 1);
    const def = pickWildDef();
    if (!def) break;
    const slot = night.pending[slotIdx];
    night.pending[slotIdx] = { time: slot.time, defId: def.id, memberUid: null, lv: wildLvForNight(night.number), wild: true };
    night.usedDefs.add(def.id);
  }
  night.pending.sort((a, b) => a.time - b.time);
}
function buildPending() {
  const N = night;
  const n = save.setup.members.length;
  let total;
  if (N.tutorial) total = 4;
  else if (n <= 1) total = 5; else if (n === 2) total = 6; else total = 7;
  if (N.affixes.some(a => a.fewerEarly)) total = Math.max(3, total - 1);
  if (N.seasonal.id === 'summer' && save.setup.members.some(m => m.type === 'KID-C' || m.type === 'KID-T')) total += 1;

  const start = 12, end = 432, span = end - start, avg = span / total;
  const times = [];
  for (let i = 0; i < total; i++) {
    const t = Math.round(start + i * avg + avg * (0.15 + Math.random() * 0.7));
    times.push(clamp(t, 8, 440));
  }
  for (let i = 1; i < times.length; i++) if (times[i] <= times[i - 1]) times[i] = Math.min(445, times[i - 1] + 10);
  N.pending = [];
  for (const t of times) {
    const def = pickEventDef(t);
    let memberUid = null;
    if (def.memberType) {
      const same = save.setup.members.filter(m => m.type === def.memberType);
      if (same.length) memberUid = (same.length > 1 ? pick(same) : same[0]).uid;
    }
    if (!def.chainOnly) N.usedDefs.add(def.id);
    N.pending.push({ time: t, defId: def.id, memberUid, lv: null });
  }
  N.pending.sort((a, b) => a.time - b.time);
  injectWildPending();
  updateMomForecast();
}
function updateMomForecast() {
  if (!night) return;
  if (save.setup.identity !== 'mom') { night.momForecast = null; return; }
  const next = night.pending.slice().sort((a, b) => a.time - b.time)[0];
  const def = next ? EVENTS.find(d => d.id === next.defId) : null;
  night.momForecast = def ? `${def.title}（约 ${fmtClock(next.time)}）` : null;
}
function scheduleDynamic(defId, atTime, memberUid, lv) {
  night.pending.push({
    time: clamp(atTime, night.elapsed + 5, night.totalMin - 5),
    defId, memberUid: memberUid || null, lv: lv != null ? lv : null, dynamic: true
  });
  night.pending.sort((a, b) => a.time - b.time);
  updateMomForecast();
}
function spawnDue() {
  const due = night.pending.filter(p => p.time <= night.elapsed).sort((a, b) => a.time - b.time);
  if (!due.length) return false;
  night.pending = night.pending.filter(p => p.time > night.elapsed);
  const names = [], wildNames = [];
  for (const p of due) {
    const ev = addEvent(p.defId, { memberUid: p.memberUid, lv: p.lv });
    if (ev) { names.push(ev.def.title); if (ev.def.wild) wildNames.push(ev.def.title); }
  }
  if (names.length) {
    if (wildNames.length) toast('😱 离谱事件：' + wildNames.join('、') + '！', 'bad', 2800);
    const normalNames = names.filter(n => !wildNames.includes(n));
    if (normalNames.length) toast('🔔 新事件：' + normalNames.join('、'), 'info', 2400);
    sfx('spawn');
    updateMomForecast();
  }
  return names.length > 0;
}
function computeLv(def, memberUid, phase) {
  const ph = (phase == null) ? Math.min(3, Math.floor(night.elapsed / 120)) : clamp(phase, 0, 3);
  let lv = randInt(def.lv[0], def.lv[1]);
  lv += [0, 1, 1, 2][ph];
  lv += Math.floor((night.number - 1) / 4);
  const tier = houseTierOf(save.meta);
  if (tier >= 3) lv += 1;
  const tags = def.tags;
  if (night.seasonal.id === 'cnyd' && (def.memberType === 'KID-C' || def.memberType === 'KID-T')) lv += 1;
  if (night.seasonal.id === 'school' && tags.includes('学习')) lv += 1;
  if (night.seasonal.id === 'season' && tags.includes('健康')) lv += 1;
  if (night.affixes.some(a => a.noiseLv) && tags.includes('噪音')) lv += 1;
  if (hasEquip('nightlight') && tags.includes('起夜')) lv -= 1;
  if (hasEquip('earplug') && tags.includes('噪音')) lv -= 1;
  if (hasReno('sealwin') && tags.includes('噪音')) lv -= 1;
  if (hasEquip('aircleaner') && tags.includes('健康')) lv -= 1;
  if (hasReno('wifi') && def.id === 'house_wifi') lv -= 1;
  if (tier >= 2) {
    const r6 = save.setup.room6 || '';
    if (r6 === '宠物房' && tags.includes('宠物')) lv -= 1;
    if (r6 === '老人房' && (tags.includes('起夜') || tags.includes('健康'))) lv -= 1;
    if (r6 === '儿童房' && (tags.includes('学习') || (tags.includes('情绪') && !!memberUid))) lv -= 1;
  }
  if (tier >= 3 && (tags.includes('学习') || (tags.includes('情绪') && !!memberUid))) lv -= 1; // 书房
  if (memberUid) {
    const e = night.E[memberUid];
    if (e >= 25 && e <= 38) lv += 1;
    else if (e <= 24) lv += 2;
  }
  let out = clamp(Math.round(lv), 1, 8);
  if (night.tutorial) out = Math.min(out, 4); // 教学夜：最多 2 步，等级封顶 Lv4
  return out;
}
function addEvent(defId, opts) {
  opts = opts || {};
  const def = EVENTS.find(x => x.id === defId) || TUTORIAL_EVENTS.find(x => x.id === defId);
  if (!def) return null;
  let memberUid = opts.memberUid || null;
  if (!memberUid && def.memberType) {
    const same = save.setup.members.filter(m => m.type === def.memberType);
    if (same.length) {
      const free = same.filter(m => !night.events.some(e => e.status === 'active' && e.memberUid === m.uid));
      memberUid = pick(free.length ? free : same).uid;
    }
  }
  let roomIdx = 0;
  if (def.house || (def.wild && !memberUid)) roomIdx = randInt(0, ROOM5.length - 1);
  else if (memberUid) { const m = memberByUid(memberUid); if (m) roomIdx = m.roomIdx; }
  const lv = opts.lv != null ? clamp(opts.lv, 1, 8) : computeLv(def, memberUid);
  const steps = buildSteps(def, lv);
  const ev = { iid: 'e' + (++eidSeq), defId: def.id, def, memberUid, roomIdx, lv, steps, stepIdx: 0,
               status: 'active', timeouts: 0, expireAt: night.elapsed + patienceOf({ lv, steps }) };
  night.events.push(ev);
  if (!def.chainOnly) night.usedDefs.add(def.id);
  return ev;
}
function timeoutEvent(ev) {
  const N = night;
  const fsnap = captureFaces();
  ev.timeouts = (ev.timeouts || 0) + 1;
  const idx = Math.min(ev.timeouts, 3);
  const hLoss = [3, 5, 8][idx - 1], bGain = [4, 6, 10][idx - 1];
  N.H = clamp(N.H - Math.round(hLoss * (N.affixes.some(a => a.id === 'moon') ? 1.2 : 1)), -100, 100);
  N.B = bpClamp(N.B + bGain);
  N.S = Math.max(0, N.S - 25);
  N.elapsed = Math.min(N.totalMin, N.elapsed + 25);
  N.lastSpend = { sleep: 25, budget: 0 };
  if (ev.memberUid) {
    if (ev.timeouts === 2) N.E[ev.memberUid] = clamp(N.E[ev.memberUid] - 15, 0, 100);
    if (ev.timeouts >= 3) N.E[ev.memberUid] = Math.min(N.E[ev.memberUid], 10);
  }
  if (ev.timeouts === 1) {
    ev.lv = Math.min(8, ev.lv + 1);
    ev.expireAt = N.elapsed + Math.round(patienceOf(ev) * 0.7);
    if (ev.def.chainTo) scheduleDynamic(ev.def.chainTo, N.elapsed + 25, ev.memberUid);
    logLine(`「${ev.def.title}」第 1 次超时：和谐 −${hLoss}、血压 +${bGain}、睡眠 −25min、Lv +1`);
  } else if (ev.timeouts === 2) {
    ev.lv = Math.min(8, ev.lv + 2);
    ev.expireAt = N.elapsed + Math.round(patienceOf(ev) * 0.6);
    logLine(`「${ev.def.title}」第 2 次超时：和谐 −${hLoss}、血压 +${bGain}、睡眠 −25min、成员情绪 −15、Lv +2`);
  } else {
    ev.status = 'closed';
    scheduleDynamic('chain_crisis', N.elapsed + 20, null, 7);
    logLine(`「${ev.def.title}」第 3 次超时 → 家庭危机！和谐 −${hLoss}、血压 +${bGain}、睡眠 −25min、情绪触底`);
  }
  toast(`⏰ 超时：${esc(ev.def.title)} → 和谐 −${hLoss}、血压 +${bGain}、睡眠 −25min${ev.timeouts === 3 ? '，全家炸锅！' : '，Lv +' + (ev.timeouts === 1 ? 1 : 2)}`, 'bad', 2400);
  const fc = notifyFaceChange(fsnap);
  if (!fc) sfx('absurd');
  if (N.B >= BP_CONFIG.max) { hospitalGameOver(); return; }
}
function dawnEnd() {
  if (!night || night.done) return;
  const N = night;
  const left = N.events.filter(e => e.status === 'active');
  let cnt = 0;
  for (const ev of left) {
    N.H = clamp(N.H - 6, -100, 100);
    N.B = bpClamp(N.B + 6);
    N.S = Math.max(0, N.S - 25);
    if (ev.memberUid && !N.nextNightE.includes(ev.memberUid)) N.nextNightE.push(ev.memberUid);
    ev.status = 'closed';
    cnt++;
  }
  if (cnt) logLine(`夜末未了 ${cnt} 件：和谐 −6/件、血压 +6/件、睡眠 −25/件，下夜相关成员初始情绪 −10`);
  if (N.B >= BP_CONFIG.max) { hospitalGameOver(); return; }
  finishNight();
}

/* ================= 教学夜（时间快进引导 · 3 件不同难度/类型事件） ================= */
function tutActiveEvent() {
  const t = night && night.tut;
  if (!t || !t.currentId) return null;
  return night.events.find(e => e.iid === t.currentId && e.status === 'active') || null;
}
function tutBannerHTML() {
  const t = night.tut;
  const done = t ? t.done : 0;
  const active = tutActiveEvent();
  let sub;
  if (active) sub = `进行中 · 第 ${done + 1} / 3 件`;
  else if (done === 0) sub = '准备开始 · 共 3 件';
  else if (done < 3) sub = `已完成 ${done} / 3 件`;
  else sub = '全部完成 · 去结算';
  return `<div class="tut-banner"><span class="tb-em">🎓</span><span>教学夜 · 时间快进引导</span><span class="tb-sub">${sub}</span></div>`;
}
function tutorialCoachHTML() {
  const t = night.tut;
  if (!t) return '';
  const active = tutActiveEvent();
  const done = t.done;
  if (active) {
    const info = stepInfoOf(active);
    const roomName = ROOM5[active.roomIdx] || '房间';
    return `<div class="tut-coach">
      <div class="tut-coach-title">🎓 教学 · 第 ${active.def.tutStep}/3 件事进行中</div>
      <div class="tut-coach-lead">「${esc(active.def.title)}」出现在 <b style="color:#ffd166">${roomName}</b> 房间（金色描边闪烁）。<b>点击那个房间</b>打开处置面板。</div>
      <div class="tut-wait">面板顶部是四数值条；每个动作都标着 ⏱ 时间/睡眠 与 ¥预算 消耗。这个事件还需要 <b>${Math.max(1, info.total - info.idx)} 个动作</b>（共 ${info.total} 步，已完成 ${info.idx} 步）</div>
    </div>`;
  }
  if (done === 0) {
    return `<div class="tut-coach">
      <div class="tut-coach-title">🎓 教学夜 · 先认识界面</div>
      <div class="tut-coach-lead">不用干等：时间由你按「快进」跳过。用 <b>3 件不同难度、不同类型的事件</b>带你学会全部操作。</div>
      <div class="tut-legend">
        <div class="tut-legend-row"><b>📊 四数值条</b><span>和谐 H（40%）、睡眠 S（30%）、血压 B（20%）、预算 M（10%）——按权重算总分与工资；血压每夜 90 起、到 150 爆炸重开（唯一重开红线）。每步都会扣睡眠与预算，进度条下方累计显示「已消耗 / 本次消耗」。</span></div>
        <div class="tut-legend-row"><b>⏰ 右上角时钟</b><span>22:00 → 06:00。每次处置都会消耗时间（= 睡眠），到 06:00 自动结算。</span></div>
        <div class="tut-legend-row"><b>🏠 房间格</b><span>亮起的房间有事：显示 Lv、当前阶段和 ⏳ 耐心；超时会扣数值并升级。</span></div>
        <div class="tut-legend-row"><b>🧰 动作消耗</b><span>动作标着 ⏱ 时间/睡眠 与 ¥预算；悬停时只有数值条上「会变化的那一段」闪烁。</span></div>
        <div class="tut-legend-row"><b>🛠 工具栏 / 特殊处置</b><span>深呼吸、熬夜加班、主动技与顶班 / 独当一面每夜有次数限制，关键时刻救场。</span></div>
      </div>
      <button class="btn btn-primary tut-next-btn" data-act="tutorial-next">⏩ 跳过等待 · 快进到 22:40<span class="tn-sub">第 1 件事：简单 · 情绪类 · 1 阶段</span></button>
    </div>`;
  }
  const sum = t.summary || { sleep: 0, budget: 0, dH: 0, dB: 0 };
  const dh = (sum.dH > 0 ? '+' : '') + sum.dH;
  const db = (sum.dB > 0 ? '+' : '') + sum.dB;
  let lesson = '', nextLabel = '', nextSub = '';
  if (done === 1) {
    lesson = '① 界面与操作：点房间 → 打开面板 → 选动作（任意方法都能推进一步）。记住：时间就是睡眠，每一步都要算消耗。';
    nextLabel = '⏩ 时间快进到 23:50（跳过等待）';
    nextSub = '第 2 件事：中等 · 学习/物理类 · 2 阶段 · 含花钱动作';
  } else if (done === 2) {
    lesson = '② 多阶段与预算：任意方法都能推进 1 步；效果和消耗按阶段系数（×0.65 等）折算；花钱动作扣预算，怎么选更划算要自己摸索。';
    nextLabel = '⏩ 时间快进到 01:40（跳过等待）';
    nextSub = '第 3 件事：离谱事件 · 健康/荒诞 · 3 阶段 · 高消耗 + 倒计时';
  } else {
    lesson = '③ 高难与容错：盯住 ⏳ 倒计时和每步消耗（送医、通宵很贵）。顶班 / 独当一面 / 主动技可省时间；工具栏还有深呼吸与熬夜加班。';
    nextLabel = '🌅 时间快进到 06:00 · 看工资单结算';
    nextSub = '天亮后：四指标 → 总分 → 评级 → 工资 → 商店';
  }
  return `<div class="tut-coach">
    <div class="tut-coach-title">✅ 教学 · 第 ${done}/3 件事完成！</div>
    <div class="tut-summary-box">
      <div><b>⏱ 睡眠 / 时间</b>：<span class="loss">−${sum.sleep} min</span> <span class="tsum-note">动作花掉多少夜晚分钟，睡眠就少多少</span></div>
      <div><b>¥ 家庭预算</b>：${sum.budget > 0 ? `<span class="loss">−¥${sum.budget}</span>` : '<span class="gain">未花钱</span>'} <span class="tsum-note">花钱动作（花钱摆平 / 送医）扣预算，不结转</span></div>
      <div><b>📊 数值变化</b>：和谐 <span class="${sum.dH >= 0 ? 'gain' : 'loss'}">${dh}</span> · 血压 <span class="${sum.dB <= 0 ? 'gain' : 'loss'}">${db}</span> <span class="tsum-note">任意方法都能推进 1 步；不同方法的效果和代价，试过才知道</span></div>
    </div>
    <div class="tut-lesson">${lesson}</div>
    <button class="btn btn-primary tut-next-btn" data-act="tutorial-next">${nextLabel}<span class="tn-sub">${nextSub}</span></button>
  </div>`;
}
function tutorialPanelTip(ev) {
  const def = ev.def;
  if (!def || !def.tutStep) return '';
  const info = stepInfoOf(ev);
  if (def.tutStep === 1) {
    return `<div class="tut-tip">🎓 <b>教学 1/3 · 简单</b>（1 阶段）：把鼠标悬停 / 手指按住下面的动作，看顶部四个数值条——<b>只有会变化的那一段会闪烁</b>。随便选一种方法试试点下去。</div>`;
  }
  if (def.tutStep === 2) {
    if (info.idx === 0) return `<div class="tut-tip">🎓 <b>教学 2/3 · 中等</b>（需要 2 个动作）：任意方法都能推进 1 步；留意每个动作右侧的 <b>⏱ 时间</b> 与 <b>¥预算</b> 消耗。</div>`;
    return `<div class="tut-tip">🎓 <b>教学 2/3 · 还差 1 个动作</b>：随便选哪种都行——留意动作的 <b>⏱ 时间</b> 与 <b>¥预算</b> 消耗，看顶部数值条的<b>变化段闪烁</b>。</div>`;
  }
  if (info.idx === 0) return `<div class="tut-tip">🎓 <b>教学 3/3 · 离谱事件</b>（需要 3 个动作 + 高消耗）：每一步的 ⏳ 倒计时与 ⏱/¥ 消耗都要算清楚（现实值班中时钟会走，超时扣数值并升级；教学夜已暂停计时）。</div>`;
  if (info.idx === 1) return `<div class="tut-tip">🎓 <b>教学 3/3 · 还差 2 个动作</b>：每一步的消耗差别很大，留意 <b>⏱ 时间</b> 与 <b>¥预算</b>。也可以试试下方「特殊处置」：顶班 / 独当一面 / 身份主动技，能省下时间与睡眠。</div>`;
  if (info.idx === 2) return `<div class="tut-tip">🎓 <b>教学 3/3 · 最后 1 个动作</b>：注意这一步的睡眠消耗。完成后点「快进到 06:00」，看四指标如何折算成绩与工资。</div>`;
  return '';
}
function tutorialNext() {
  if (!night || !night.tutorial || screen !== 'night') return;
  const t = night.tut;
  if (!t || tutActiveEvent()) return;
  if (t.done >= 3) {
    closeModal();
    night.elapsed = night.totalMin;
    render();
    dawnEnd();
    return;
  }
  const idx = t.done; // 0 → 第 1 件（简单），1 → 第 2 件（中等），2 → 第 3 件（较难）
  const defId = TUT_IDS[idx];
  const def = TUTORIAL_EVENTS.find(d => d.id === defId);
  if (!def) return;
  night.elapsed = Math.max(night.elapsed, TUT_SKIP[idx]);
  const first = save.setup.members[0];
  const ev = addEvent(defId, { memberUid: first ? first.uid : null, lv: def.lv[0] });
  if (!ev) return;
  t.currentId = ev.iid;
  t.snapshot = { H: night.H, B: night.B, S: night.S, M: night.M };
  t.summary = null;
  sfx('spawn');
  render();
  toast(`⏩ 时间快进到 ${fmtClock(night.elapsed)}：${def.title}！`, 'info', 2200);
}
function tutorialAfterEvent(ev) {
  const t = night && night.tut;
  if (!t || t.currentId !== ev.iid) return;
  const snap = t.snapshot || { H: night.H, B: night.B, S: night.S, M: night.M };
  t.summary = {
    sleep: Math.max(0, Math.round(snap.S - night.S)),
    budget: Math.max(0, Math.round(snap.M - night.M)),
    dH: Math.round(night.H - snap.H),
    dB: Math.round(night.B - snap.B)
  };
  t.done = Math.max(t.done, ev.def.tutStep || (t.done + 1));
  t.currentId = null;
  t.snapshot = null;
}

/* ================= 开始一夜 ================= */
function startNight(nightNum) {
  stopClock();
  clockHold = false;
  closeModal();
  const setup = save.setup, meta = save.meta;
  const seasonal = getSeasonal(nightNum);
  const affixes = rollAffixes(nightNum, setup.structure);
  const af = (key) => affixes.reduce((s, a) => s + (a[key] || 0), 0);
  const tier = houseTierOf(meta);
  let Smax = 480 + (setup.structure === 'single' ? 30 : 0);
  if (hasEquip('pillow')) Smax += 60;
  if (hasReno('curtain')) Smax += 20;
  const fat = meta.fatigue || { bMod: 0, eUid: null, eMod: 0 };
  const S = Math.max(0, Smax + af('sleepMod'));
  let Mmax = houseBudget(tier) + (setup.structure === 'single' ? 20 : 0) + (tier >= 4 ? 10 : 0) + af('budgetMod');
  Mmax = Math.max(50, Mmax);
  const B = clamp(BP_CONFIG.start + af('bMod') + (fat.bMod || 0), BP_CONFIG.min, BP_CONFIG.startCap);
  const E = {};
  setup.members.forEach(m => {
    let e = 50 + af('eMod');
    if (fat && fat.eUid === m.uid) e += (fat.eMod || 0);
    E[m.uid] = clamp(e, 0, 100);
  });

  eidSeq = 0;
  night = {
    number: nightNum, tutorial: nightNum === 1, seasonal, affixes,
    H: 10, B, S, Smax, M: Mmax, Mmax, E,
    elapsed: 0, totalMin: NIGHT_TOTAL,
    pending: [], events: [], usedDefs: new Set(),
    flags: { partnerUsed: false, soloUsed: false, skillUsed: false, scheduleCharges: 0,
             breatheNextAt: 0, overtimeUsed: 0, helpUsed: 0, communityUsed: false, overdraftUsed: false },
    actionCounts: {}, overdraft: 0, logs: [], nextNightE: [], momForecast: null,
    lastSpend: { sleep: 0, budget: 0 },
    done: false, result: null
  };
  if (night.tutorial) {
    night.tut = { done: 0, currentId: null, snapshot: null, summary: null };
  } else {
    buildPending();
  }
  screen = 'night';
  render();
  if (!night.tutorial) startClock();
  persist();
}

/* ================= 处置动作计算 ================= */
/* 内部效果分类（不向玩家显示、不给任何标识，玩家需自己探索）：
   - 匹配（action.role === 当前阶段角色）：正向收益 ×1.3
   - 普通：×1.0
   - 离谱：×0.5 + 额外惩罚（H−3 / B+2 / 情绪−4）
     离谱 = 直接批评；健康事件冷处理；非健康事件送医 / 通宵陪护 */
function judgeAction(ev, action, info) {
  const tags = (ev && ev.def && ev.def.tags) || [];
  if (action.role === info.role) return { kind: 'match', mul: 1.3 };
  let absurd = false;
  if (action.id === 'scold') absurd = true;
  else if (action.id === 'ignore' && tags.includes('健康')) absurd = true;
  else if (action.id === 'er' && !tags.includes('健康')) absurd = true;
  else if (action.id === 'allnight' && !tags.includes('健康')) absurd = true;
  if (absurd) return { kind: 'absurd', mul: 0.5 };
  return { kind: 'ok', mul: 1.0 };
}

function computeAction(ev, action) {
  const tags = ev.def.tags;
  const mo = night.affixes.some(a => a.id === 'moon');
  let sleep = action.sleep;
  let budget = action.budget;
  if (action.id === 'diy' && save.setup.identity === 'dad') sleep = Math.max(15, sleep - 10);
  if (action.kind === 'event' && sleep > 0 && night.flags.scheduleCharges > 0) sleep = Math.ceil(sleep * 0.5);
  if (sleep > 0 && hasEquip('book') && tags.includes('学习')) sleep = Math.max(5, sleep - 15);
  if (sleep > 0 && hasEquip('dishwasher') && (tags.includes('家务') || tags.includes('脏乱'))) sleep = Math.ceil(sleep * 0.5);
  if (sleep > 0 && hasReno('storage') && (tags.includes('家务') || tags.includes('脏乱'))) sleep = Math.ceil(sleep * 0.8);
  if (sleep > 0 && save.meta.car && tags.includes('学习')) sleep = Math.ceil(sleep * 0.7);

  let mult = (ev.def.boost && ev.def.boost[action.id]) ? ev.def.boost[action.id] : 1;
  if (action.id === 'empathy' && save.setup.identity === 'mom') mult *= 1.2;
  if (action.id === 'diy' && save.setup.identity === 'dad') mult *= 1.2;
  if (action.id === 'prep' && tags.includes('学习')) mult = Math.max(mult, 1.5);
  if (action.id === 'chores' && (tags.includes('家务') || tags.includes('脏乱') || tags.includes('宠物'))) mult = Math.max(mult, 1.3);
  if (action.id === 'money' && (night.actionCounts.money || 0) >= 1) mult *= 0.5;

  const info = stepInfoOf(ev);
  const jd = judgeAction(ev, action, info);
  const match = jd.kind === 'match';
  const baseSc = stageScale(info.total);
  const goodMul = jd.mul; // 匹配 1.3 / 普通 1.0 / 离谱 0.5（只作用于正向收益）
  if (action.kind === 'event') {
    const cs = timeCostScale(info.total);
    sleep = sleep > 0 ? Math.max(4, Math.ceil(sleep * cs)) : 0;
    budget = budget > 0 ? Math.round(budget * cs) : budget;
  }

  let dH = Math.round(action.dH * mult * baseSc * (action.dH > 0 ? goodMul : 1));
  if (mo) dH = Math.round(dH * 1.2);
  let dB = action.dB;
  if (dB < 0) dB = Math.round(dB * baseSc * goodMul);       // 降血压是好事：吃奖励
  else if (dB > 0) dB = Math.max(1, Math.round(dB * baseSc)); // 升血压是坏事：不吃奖励、也不因离谱减半
  let dE = Math.round(action.dE * mult * baseSc * (action.dE > 0 ? goodMul : 1));
  if (action.id === 'scold' && ev.memberUid && night.E[ev.memberUid] <= 38) dE -= 6;
  if (jd.kind === 'absurd') { dH -= 3; dB += 2; dE -= 4; } // 离谱：额外惩罚 H−3 / B+2 / 情绪−4

  let disabled = false, reason = '';
  // 处置办法不再设适用性限制（任意动作都能选、都能推进）；只保留数量 / 资源限制
  if (!disabled && action.id === 'help' && (night.flags.helpUsed || 0) >= 1) { disabled = true; reason = '每夜限 1 次（已用）'; }
  if (!disabled && sleep > night.S) { disabled = true; reason = '睡眠不足'; }
  let overdraft = false;
  if (!disabled && budget > night.M) {
    if (action.id === 'er' && !night.flags.overdraftUsed) { overdraft = true; }
    else { disabled = true; reason = action.id === 'er' ? '预算不足（本夜透支已用）' : '预算不足'; }
  }
  return { sleep, budget, dH, dB, dE, disabled, reason, overdraft, mult, match, kind: jd.kind, sc: baseSc * goodMul, role: info.role };
}
function costText(sleep, budget) {
  const parts = [];
  if (sleep > 0) parts.push('⏱ ' + sleep + 'min');
  if (budget > 0) parts.push('¥' + budget);
  else if (budget < 0) parts.push('+' + (-budget) + '元');
  if (!parts.length) parts.push('免费');
  return parts.join(' · ');
}
function deltaText(dH, dB, dE) {
  const out = [];
  if (dH) out.push(`<span class="${dH > 0 ? 'up' : 'dn'}">H ${signed(dH)}</span>`);
  if (dB) out.push(`<span class="${dB < 0 ? 'up' : 'dn'}">B ${signed(dB)}</span>`);
  if (dE) out.push(`<span class="${dE > 0 ? 'up' : 'dn'}">情绪 ${signed(dE)}</span>`);
  return out.join(' · ');
}

/* ================= 事件处置面板（含数值条 & 预览） ================= */
function sheetHudHTML() {
  const N = night;
  const bpT = bpTierOf(N.B);
  const rows = [
    { k: 'h', label: '和谐', val: (N.H > 0 ? '+' : '') + N.H, pct: clamp((N.H + 100) / 2, 0, 100), color: 'var(--green)' },
    { k: 'b', label: '血压·' + bpT.name, val: `${N.B}<small>/${BP_CONFIG.barMax}</small>`, pct: bpBarPct(N.B), color: bpT.color, cls: 'bp-t' + bpT.idx },
    { k: 's', label: '睡眠', val: Math.round(N.S), pct: clamp(N.S / N.Smax * 100, 0, 100), color: 'var(--yellow)' },
    { k: 'm', label: '预算', val: '¥' + Math.round(N.M), pct: clamp(N.M / N.Mmax * 100, 0, 100), color: 'var(--blue)' }
  ];
  return `<div class="sheet-hud" id="sheet-hud">${rows.map(r => `<div class="shud ${r.cls || ''}" data-shud="${r.k}">
      <div class="shud-top"><span class="shud-label">${r.label}</span><span class="shud-preview">—</span></div>
      <div class="shud-val">${r.val}</div>
      <div class="shud-bar"><i class="shud-cur" style="width:${r.pct}%;background:${r.color}"></i><i class="shud-delta" style="left:0%;width:0%"></i></div>
    </div>`).join('')}</div>`;
}
function previewStats(btn) {
  const delta = {
    h: Number(btn.dataset.dh || 0), b: Number(btn.dataset.db || 0),
    s: Number(btn.dataset.ds || 0), m: Number(btn.dataset.dm || 0)
  };
  const N = night;
  const cur = { h: N.H, b: N.B, s: Math.round(N.S), m: Math.round(N.M) };
  const min = { h: -100, b: BP_CONFIG.min, s: 0, m: 0 };
  const max = { h: 100, b: BP_CONFIG.max, s: N.Smax, m: N.Mmax };
  const pctOf = {
    h: v => clamp((v + 100) / 2, 0, 100),
    b: v => bpBarPct(v),
    s: v => clamp(v / N.Smax * 100, 0, 100),
    m: v => clamp(v / N.Mmax * 100, 0, 100)
  };
  const goodDir = { h: 1, b: -1, s: 1, m: 1 };
  ['h', 'b', 's', 'm'].forEach(k => {
    const box = document.querySelector(`.shud[data-shud="${k}"]`);
    if (!box) return;
    box.classList.remove('previewing', 'good', 'bad', 'lethal');
    const pv = box.querySelector('.shud-preview');
    const seg = box.querySelector('.shud-delta');
    const d = delta[k];
    if (!d) {
      if (pv) pv.textContent = '—';
      if (seg) { seg.className = 'shud-delta'; seg.style.left = '0%'; seg.style.width = '0%'; }
      return;
    }
    const nv = clamp(cur[k] + d, min[k], max[k]);
    const curPct = pctOf[k](cur[k]), newPct = pctOf[k](nv);
    const left = Math.min(curPct, newPct), width = Math.abs(newPct - curPct);
    const good = d * goodDir[k] > 0;
    box.classList.add('previewing', good ? 'good' : 'bad');
    // 只让「会变化的那一段」闪烁（当前值、文字与其余量条保持静止）
    if (seg && width > 0.05) {
      seg.className = 'shud-delta on ' + (good ? 'good' : 'bad');
      seg.style.left = left.toFixed(2) + '%';
      seg.style.width = width.toFixed(2) + '%';
    }
    const prefix = k === 'h' ? 'H ' : k === 'b' ? 'B ' : k === 's' ? 'S ' : '¥';
    const ds = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d);
    if (pv) {
      if (k === 'b') {
        if (nv >= BP_CONFIG.max) { box.classList.add('lethal'); pv.textContent = `B ${ds} → 150 爆炸！住院重开`; }
        else pv.textContent = `B ${ds} → ${nv}（${bpTierOf(nv).name}）`;
      } else {
        pv.textContent = prefix + ds + ' → ' + (k === 'm' ? '¥' + nv : nv);
      }
    }
  });
}
function clearPreview() {
  document.querySelectorAll('.shud.previewing').forEach(box => {
    box.classList.remove('previewing', 'good', 'bad', 'lethal');
    const pv = box.querySelector('.shud-preview'); if (pv) pv.textContent = '—';
    const seg = box.querySelector('.shud-delta'); if (seg) { seg.className = 'shud-delta'; seg.style.left = '0%'; seg.style.width = '0%'; }
  });
}
function bindPreviewHandlers() {
  const root = modalRoot();
  if (!root) return;
  root.querySelectorAll('.act-btn[data-preview-on]').forEach(btn => {
    btn.addEventListener('mouseenter', () => previewStats(btn));
    btn.addEventListener('focus', () => previewStats(btn));
    btn.addEventListener('touchstart', () => previewStats(btn), { passive: true });
    btn.addEventListener('mouseleave', clearPreview);
    btn.addEventListener('blur', clearPreview);
    btn.addEventListener('touchend', () => setTimeout(clearPreview, 600), { passive: true });
  });
}

function openEventPanel(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  uiEventIid = iid;
  const isSingle = save.setup.structure === 'single';
  const tags = ev.def.tags;
  const mem = ev.memberUid ? memberByUid(ev.memberUid) : null;
  const mt = mem ? MEMBER_TYPES[mem.type] : null;
  const info = stepInfoOf(ev);
  const sc = stageScale(info.total);

  const rows = ACTIONS.filter(a => a.kind === 'event').map(a => {
    const c = computeAction(ev, a);
    const cost = c.overdraft ? `⏱ ${c.sleep}min · 透支` : costText(c.sleep, c.budget);
    const delta = deltaText(c.dH, c.dB, c.dE);
    const pvAttr = c.disabled ? '' : `data-preview-on="1" data-dh="${c.dH}" data-db="${c.dB}" data-ds="${-c.sleep}" data-dm="${-c.budget}"`;
    const tipTxt = c.disabled ? '✖ ' + c.reason : a.tip;
    return `<button class="act-btn" data-act="do-action" data-iid="${iid}" data-action="${a.id}" ${pvAttr} ${c.disabled ? 'disabled' : ''}>
      <span class="ab-emoji">${a.emoji}</span>
      <div><div class="ab-name">${a.name}</div>
        <div class="ab-tip">${tipTxt}</div>
        ${delta ? `<div class="ab-delta">${delta}</div>` : ''}</div>
      <div class="ab-cost"><span class="ab-cost-label">消耗</span><b>${cost}</b></div>
    </button>`;
  }).join('');

  let special = '';
  if (isSingle) {
    const bCost = 6 + ev.lv;
    const used = night.flags.soloUsed;
    const dH = Math.round(ev.def.stdH * 0.8 * sc);
    special = `<button class="act-btn special-solo" data-act="solo-top" data-iid="${iid}" ${used ? 'disabled' : ''} ${used ? '' : `data-preview-on="1" data-dh="${dH}" data-db="${bCost}" data-ds="0" data-dm="0"`}>
      <span class="ab-emoji">💪</span>
      <div><div class="ab-name">独当一面（每夜 1 次）</div>
        <div class="ab-tip">${used ? '✖ 今晚已经用过了' : `100% 完成当前阶段 · 效果 ×80% × 阶段系数 · <b style="color:#ff9daa">血压 +${bCost}</b> · 该成员情绪 −3`}</div>
        <div class="ab-delta">当前阶段：H +${dH} · 情绪 +${Math.round(ev.def.stdE * 0.8 * sc) - 3} · B +${bCost}</div></div>
      <div class="ab-cost"><b>免费</b><br><span class="tiny muted">用血压扛</span></div>
    </button>`;
  } else {
    const rate = ev.lv <= 2 ? 100 : ev.lv <= 4 ? 85 : ev.lv <= 6 ? 70 : 55;
    const blocked = night.affixes.some(a => a.noPartner);
    const used = night.flags.partnerUsed;
    const dH = Math.round(ev.def.stdH * 0.8 * sc);
    const why = used ? '✖ 今晚已经用过了' : blocked ? '✖ 词缀「伴侣出差」：今晚不可用' : `不耗睡眠 / 时间 · 成功率 ${rate}% · 成功完成当前阶段（效果 ×80% × 阶段系数）；失败 ×40% 且情绪 −6 · 当夜收益 ×0.90`;
    special = `<button class="act-btn special" data-act="partner-top" data-iid="${iid}" ${(used || blocked) ? 'disabled' : `data-preview-on="1" data-dh="${dH}" data-db="0" data-ds="0" data-dm="0"`}>
      <span class="ab-emoji">💑</span>
      <div><div class="ab-name">${spouseLabel(save.setup)}顶班（每夜 1 次）</div>
        <div class="ab-tip">${why}</div>
        <div class="ab-delta">成功：推进 1 步 · H +${dH} · 情绪 +${Math.round(ev.def.stdE * 0.8 * sc)}</div></div>
      <div class="ab-cost"><b>收益×0.90</b><br><span class="tiny muted">用钱兜底</span></div>
    </button>`;
  }

  let dadSkill = '';
  if (save.setup.identity === 'dad') {
    const ok = ev.def.house || tags.includes('物理');
    const used = night.flags.skillUsed;
    dadSkill = `<button class="act-btn special" data-act="dad-skill" data-iid="${iid}" ${(used || !ok) ? 'disabled' : 'data-preview-on="1" data-dh="0" data-db="0" data-ds="0" data-dm="0"'}>
      <span class="ab-emoji">🔧</span>
      <div><div class="ab-name">先修再说（一家主君主动技 · 每夜 1 次）</div>
        <div class="ab-tip">${used ? '✖ 今晚已经用过了' : !ok ? '✖ 仅物理 / 房屋类事件可用' : '0 睡眠立即关闭整个事件（所有阶段）· 该成员情绪 −5'}</div></div>
      <div class="ab-cost"><b>免费</b></div>
    </button>`;
  }

  const remainingSteps = Math.max(0, info.total - info.idx);
  const stepPips = ev.steps.map((r, i) => `<span class="step-chip ${i < ev.stepIdx ? 'done' : i === ev.stepIdx ? 'now' : ''}">${i < ev.stepIdx ? '✓' : i === ev.stepIdx ? '●' : '○'}</span>`).join('');
  const stepsHtml = `<div class="stage-box">
    <div class="stage-title">还需要 <span style="color:var(--gold)">${remainingSteps}</span> 个动作解决 <span class="stage-free">任意方法都能过</span></div>
    <div class="stage-steps">${stepPips}<span class="stage-prog">已推进 ${info.idx} / ${info.total} 步</span></div>
    <div class="stage-hint">💡 随便选哪种方法都能推进 1 步（每步效果 ×${stageScale(info.total)}）；不同处置的效果与代价不一样，试过才知道。</div>
  </div>`;

  const metaChips = [
    `<span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>`,
    ...tags.map(t => `<span class="chip">${t}</span>`),
    ev.def.wild ? `<span class="chip red">😱 离谱事件</span>` : (ev.memberUid ? `<span class="chip">${mt.emoji} ${esc(mem.name)} · ${MEMBER_STATES[memberFaceStage(night.E[ev.memberUid])]}</span>` : `<span class="chip">🏠 房屋事件</span>`),
    `<span class="chip red" data-countdown-iid="${ev.iid}">⏳ ${Math.max(0, Math.ceil(ev.expireAt - night.elapsed))}min</span>`,
    ev.timeouts ? `<span class="chip red">已超时 ${ev.timeouts} 次</span>` : ''
  ].join('');

  openModal(`
    ${sheetHudHTML()}
    <div class="modal-header">
      <div><div class="modal-title">${eventEmoji(ev)} ${esc(ev.def.title)}</div><div class="ev-meta">${metaChips}</div></div>
      <button class="modal-close" data-act="close-modal">✕</button>
    </div>
    <div class="ev-desc">${esc(ev.def.desc)}</div>
    ${night.tutorial ? tutorialPanelTip(ev) : ''}
    ${stepsHtml}
    <div class="act-list">${rows}</div>
    <div class="act-sep">特殊处置（不耗睡眠 / 时间）</div>
    <div class="act-list">${special}${dadSkill}</div>
  `);
  bindPreviewHandlers();
}

function openRoom(idx) {
  const evs = eventsInRoom(idx);
  if (evs.length === 1) { openEventPanel(evs[0].iid); return; }
  if (evs.length > 1) {
    const rows = evs.map(ev => {
      const info = stepInfoOf(ev);
      return `<button class="act-btn" data-act="open-event" data-iid="${ev.iid}">
      <span class="ab-emoji">${eventEmoji(ev)}</span>
      <div><div class="ab-name">${esc(ev.def.title)}</div><div class="ab-tip">还需 ${Math.max(1, info.total - info.idx)}/${info.total} 个动作${ev.timeouts ? ' · 已超时×' + ev.timeouts : ''}</div></div>
      <span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span></button>`;
    }).join('');
    openModal(`<div class="modal-header"><div class="modal-title">${ROOM5[idx]} · ${evs.length} 件待处理</div><button class="modal-close" data-act="close-modal">✕</button></div><div class="act-list">${rows}</div>`);
    return;
  }
  const mems = roomMembers(idx);
  if (!mems.length) { toast(`${ROOM5[idx]}：空房间，安安静静`, 'info'); return; }
  const m = mems[0];
  toast(`${ROOM5[idx]} · ${m.name}：${MEMBER_STATES[memberFaceStage(night.E[m.uid])]}（没有突发事件）`, 'info');
}

/* ================= 动作结算 ================= */
function floatNum(roomIdx, text, color) {
  const cell = document.querySelector(`[data-room="${roomIdx}"]`);
  const rect = cell ? cell.getBoundingClientRect() : { left: (typeof window !== 'undefined' ? window.innerWidth : 400) / 2, top: 300, width: 0, height: 0 };
  const el = document.createElement('div');
  el.className = 'float-num';
  el.textContent = text;
  el.style.color = color || '#fff';
  el.style.left = (rect.left + rect.width / 2 + (Math.random() * 40 - 20)) + 'px';
  el.style.top = (rect.top + 18 + Math.random() * 16) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1050);
}
function moonH(v) { return night.affixes.some(a => a.id === 'moon') ? Math.round(v * 1.2) : v; }
function applyDeltas(ev, dH, dB, dE) {
  if (dH) {
    night.H = clamp(night.H + dH, -100, 100);
    if (ev) floatNum(ev.roomIdx, 'H ' + signed(dH), dH >= 0 ? '#34e08a' : '#ff5566');
  }
  if (dB) {
    const prevB = night.B;
    night.B = bpClamp(night.B + dB);
    if (ev) floatNum(ev.roomIdx, 'B ' + signed(dB), dB <= 0 ? '#5bb8ff' : '#ff5566');
    const t0 = bpTierOf(prevB), t1 = bpTierOf(night.B);
    if (t1.idx > t0.idx) logLine(`⚠ 血压升到 ${night.B}（${t1.name}${t1.idx === 3 ? ' · 危险，150 爆炸会住院重开' : ''}）`);
    else if (t1.idx < t0.idx) logLine(`血压回落到 ${night.B}（${t1.name}）`);
  }
  if (dE && ev && ev.memberUid) {
    night.E[ev.memberUid] = clamp(night.E[ev.memberUid] + dE, 0, 100);
    floatNum(ev.roomIdx, '情绪 ' + signed(dE), dE >= 0 ? '#ffd43b' : '#ff5566');
  }
}
function logLine(text) { night.logs.push(text); }
function spendTime(min) {
  if (!min || min <= 0) return;
  night.S = Math.max(0, night.S - min);
  night.elapsed = Math.min(night.totalMin, night.elapsed + min);
}
function afterEventChange(ev) {
  if (night.B >= BP_CONFIG.max) { hospitalGameOver(); return; }
  if (night.elapsed >= night.totalMin) { closeModal(); render(); dawnEnd(); return; }
  if (night.tutorial && ev && ev.status === 'closed' && ev.def.tutStep) tutorialAfterEvent(ev);
  render();
  if (ev && ev.status === 'active') openEventPanel(ev.iid);
  else closeModal();
}

function doEventAction(iid, actionId) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  const action = ACTIONS.find(a => a.id === actionId);
  if (!ev || !action) return;

  const c = computeAction(ev, action);
  if (c.disabled) { toast(c.reason || '现在不能这样做', 'bad'); return; }
  night.lastSpend = { sleep: c.sleep, budget: c.overdraft ? 50 : c.budget };
  const fsnap = captureFaces();

  spendTime(c.sleep);
  if (c.overdraft) {
    night.M = 0;
    night.flags.overdraftUsed = true;
    night.overdraft = 50;
    night.H = clamp(night.H - 5, -100, 100);
    toast('预算不足，使用了「送医透支」：结算时扣 50 元、和谐 −5', 'bad', 2400);
  } else {
    night.M = Math.max(0, night.M - c.budget);
  }
  if (c.sleep > 0) floatNum(ev.roomIdx, '⏱ −' + c.sleep + 'min', '#ffd43b');
  if (c.budget > 0 && !c.overdraft) floatNum(ev.roomIdx, '¥ −' + c.budget, '#ff9f1c');
  if (night.flags.scheduleCharges > 0 && c.sleep > 0) night.flags.scheduleCharges -= 1;

  night.actionCounts[actionId] = (night.actionCounts[actionId] || 0) + 1;
  if (action.id === 'help') night.flags.helpUsed = (night.flags.helpUsed || 0) + 1;

  applyDeltas(ev, c.dH, c.dB, c.dE);
  if (night.B >= BP_CONFIG.max) { hospitalGameOver(); return; } // 血压 ≥150：直接爆炸住院，结束游戏

  const info = stepInfoOf(ev);
  // 任意处置办法都能推进 1 步（只限制步数）；内部按匹配/离谱缩放效果，但界面不给判定提示，让玩家自己摸索
  const vanish = action.id === 'ignore' && Math.random() < 0.3;
  if (vanish) {
    ev.status = 'closed';
  } else {
    ev.stepIdx += 1;
    if (ev.stepIdx >= ev.steps.length) ev.status = 'closed';
  }
  if (vanish) {
    logLine(`冷处理「${ev.def.title}」：它自己消失了`);
    toast('🙈 冷处理：这件事自己消失了', 'info', 2200);
  } else if (ev.status === 'closed') {
    logLine(`处理「${ev.def.title}」→ ${action.name}（${info.total}/${info.total} 步完成，时间 −${c.sleep}min${c.budget > 0 ? `，预算 −¥${c.budget}` : ''}）`);
    toast(`✅ 搞定「${ev.def.title}」！`, 'good', 2100);
  } else {
    logLine(`「${ev.def.title}」→ ${action.name}（阶段 ${ev.stepIdx}/${ev.steps.length} 完成）`);
    toast(`✅ ${action.name}：推进 ${ev.stepIdx}/${ev.steps.length}（还差 ${ev.steps.length - ev.stepIdx} 个动作）`, 'info', 2200);
  }
  const fc = notifyFaceChange(fsnap);
  if (!fc) sfx('select');
  afterEventChange(ev);
}

function usePartnerTop(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.partnerUsed) { toast('今晚已经用过伴侣顶班了', 'bad'); return; }
  if (night.affixes.some(a => a.noPartner)) { toast('「伴侣出差」：今晚没人顶班', 'bad'); return; }
  const rate = ev.lv <= 2 ? 1 : ev.lv <= 4 ? 0.85 : ev.lv <= 6 ? 0.70 : 0.55;
  const ok = Math.random() < rate;
  const info = stepInfoOf(ev);
  const sc = stageScale(info.total);
  const fsnap = captureFaces();
  night.flags.partnerUsed = true;
  night.lastSpend = { sleep: 0, budget: 0 };
  let dH, dE;
  if (ok) {
    dH = moonH(Math.round(ev.def.stdH * 0.8 * sc));
    dE = Math.round(ev.def.stdE * 0.8 * sc);
    ev.stepIdx += 1;
    if (ev.stepIdx >= ev.steps.length) ev.status = 'closed';
    logLine(`${spouseLabel(save.setup)}顶班「${ev.def.title}」→ 成功（推进 1 步，收益 ×0.90）`);
    toast(`${spouseLabel(save.setup)}出手：成功完成这一步！今晚收益 ×0.90`, 'good', 2200);
  } else {
    dH = moonH(Math.round(ev.def.stdH * 0.4 * sc));
    dE = Math.round(ev.def.stdE * 0.4 * sc) - 6;
    logLine(`${spouseLabel(save.setup)}顶班「${ev.def.title}」→ 翻车（没推进，收益 ×0.90）`);
    toast(`${spouseLabel(save.setup)}搞砸了……这一步没推进，今晚收益 ×0.90`, 'bad', 2200);
  }
  applyDeltas(ev, dH, 0, dE);
  notifyFaceChange(fsnap);
  sfx(ok ? 'match' : 'absurd');
  afterEventChange(ev);
}
function useSoloTop(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.soloUsed) { toast('今晚已经用过独当一面了', 'bad'); return; }
  const info = stepInfoOf(ev);
  const sc = stageScale(info.total);
  const fsnap = captureFaces();
  night.flags.soloUsed = true;
  night.lastSpend = { sleep: 0, budget: 0 };
  const bCost = 6 + ev.lv;
  const dH = moonH(Math.round(ev.def.stdH * 0.8 * sc));
  const dE = Math.round(ev.def.stdE * 0.8 * sc) - 3;
  applyDeltas(ev, dH, bCost, dE);
  if (night.B >= BP_CONFIG.max) { hospitalGameOver(); return; }
  ev.stepIdx += 1;
  if (ev.stepIdx >= ev.steps.length) ev.status = 'closed';
  logLine(`独当一面「${ev.def.title}」→ 完成当前阶段，血压 +${bCost}`);
  toast(`独当一面：硬扛完成 1 步！血压 +${bCost}`, 'info', 2000);
  const fc = notifyFaceChange(fsnap);
  if (!fc) sfx('select');
  afterEventChange(ev);
}
function useDadSkill(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.skillUsed) { toast('「先修再说」今晚用过了', 'bad'); return; }
  if (!(ev.def.house || ev.def.tags.includes('物理'))) { toast('只能用于物理 / 房屋类事件', 'bad'); return; }
  const fsnap = captureFaces();
  night.flags.skillUsed = true;
  night.lastSpend = { sleep: 0, budget: 0 };
  if (ev.memberUid) night.E[ev.memberUid] = clamp(night.E[ev.memberUid] - 5, 0, 100);
  ev.status = 'closed';
  logLine(`先修再说（一家主君主动技）关闭「${ev.def.title}」`);
  toast('先修再说：三下五除二，修好了！', 'good');
  const fc = notifyFaceChange(fsnap);
  if (!fc) sfx('select');
  afterEventChange(ev);
}

function doUtility(kind) {
  const fsnap = captureFaces();
  if (kind === 'breathe') {
    const cd = Math.ceil(night.flags.breatheNextAt - night.elapsed);
    if (cd > 0) { toast(`深呼吸冷却中（还需 ${cd} 分钟）`, 'bad'); return; }
    if (night.S < 15) { toast('睡眠不足', 'bad'); return; }
    spendTime(15);
    night.lastSpend = { sleep: 15, budget: 0 };
    night.flags.breatheNextAt = night.elapsed + 90;
    const prevB = night.B;
    night.B = bpClamp(night.B - 10);
    const bTxt = prevB === night.B ? '已到正常下限 80' : `血压 −${prevB - night.B}（${night.B}）`;
    logLine(`深呼吸 15 分钟：${bTxt}`);
    toast(`深呼吸：${bTxt}，时间 −15min`, 'info');
    notifyFaceChange(fsnap);
    sfx('select');
    if (night.elapsed >= night.totalMin) { render(); dawnEnd(); return; }
    render();
  } else if (kind === 'overtime') {
    if (night.flags.overtimeUsed >= 1) { toast('今晚已经加过班了', 'bad'); return; }
    if (night.S < 60) { toast('睡眠不足', 'bad'); return; }
    night.flags.overtimeUsed = 1;
    spendTime(60);
    night.lastSpend = { sleep: 60, budget: 0 };
    night.M += 60;
    night.H = clamp(night.H + moonH(-2), -100, 100);
    const prevB = night.B;
    night.B = bpClamp(night.B + 5);
    logLine(`熬夜加班 60 分钟：预算 +60，和谐 −2，血压 +${night.B - prevB}（${night.B}）`);
    toast(`熬夜加班：预算 +60，血压 +${night.B - prevB}，时间 −60min`, 'info');
    notifyFaceChange(fsnap);
    if (night.B >= BP_CONFIG.max) { hospitalGameOver(); return; }
    if (night.elapsed >= night.totalMin) { render(); dawnEnd(); return; }
    render();
  } else if (kind === 'mom-schedule') {
    if (save.setup.identity !== 'mom') return;
    if (night.flags.skillUsed) { toast('「全家日程表」今晚用过了', 'bad'); return; }
    night.flags.skillUsed = true;
    night.flags.scheduleCharges = 2;
    toast('全家日程表：接下来 2 次事件动作时间 −50%！', 'good');
    logLine('全家日程表（当家主母主动技）：接下来 2 次动作时间 −50%');
    sfx('select');
    render();
  }
}
function useCommunity() {
  if (night.flags.communityUsed) return;
  night.flags.communityUsed = true;
  sfx('select');
  const low = activeEvents().filter(e => e.lv <= 3).sort((a, b) => a.lv - b.lv)[0];
  if (low) {
    low.status = 'closed';
    logLine(`社区互助日：邻居帮忙免费关闭「${low.def.title}」`);
    toast(`社区互助：邻居帮你搞定了「${low.def.title}」`, 'good', 2200);
  } else {
    night.S = Math.min(night.Smax, night.S + 20);
    toast('社区互助：没有 Lv≤3 的事件，换成睡眠 +20min', 'info');
  }
  render();
}

/* ================= 结算 ================= */
function nextNightNote(fatigue, hasNextE) {
  const parts = [];
  if (fatigue.bMod > 0) parts.push(`下夜初始血压 +${fatigue.bMod}`);
  if (fatigue.bMod < 0) parts.push(`下夜初始血压 ${fatigue.bMod}`);
  if (hasNextE) parts.push('下夜相关成员初始情绪 −10');
  return parts.length ? '下一夜：' + parts.join('；') : '下一夜：没有额外疲劳惩罚。';
}
/* 血压 ≥150：唯一重开红线 —— 住院半个月、结束游戏、清空进度，必须重开 */
function hospitalGameOver() {
  if (!night || night.done) return;
  const N = night;
  N.done = true;
  stopClock();
  closeModal();
  const metaSnap = save ? { totalNights: save.meta.totalNights, money: save.meta.money, houseTier: save.meta.houseTier, bestGrade: save.meta.bestGrade } : null;
  hospitalInfo = { nightNo: N.number, elapsed: fmtClock(N.elapsed), B: N.B, meta: metaSnap };
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  save = null;
  screen = 'hospital';
  render();
  toast('🚨 血压爆炸！住院半个月，游戏结束——只能重新开始', 'bad', 3200);
}
function hospitalHTML() {
  const info = hospitalInfo || { nightNo: 1, elapsed: '--:--', B: BP_CONFIG.max, meta: null };
  const tierRows = BP_CONFIG.tiers.map(t => `<div class="hospital-tier bp-t${t.idx}">
      <b>${t.name}</b><span>${t.range}</span><em>${t.desc}</em>
    </div>`).join('');
  return `<div class="screen hospital-screen">
    <div class="hospital-top">🚑 血压爆炸 · 住院半个月</div>
    <div class="hospital-card">
      <div class="hospital-emoji">🏥</div>
      <h2>血压冲到 ${BP_CONFIG.max}，倒下了！</h2>
      <div class="hospital-lead">第 ${info.nightNo} 夜 · ${info.elapsed}，家长血压触到 <b>150</b> 爆炸线——当场被送进医院，需要<b>住院半个月</b>。</div>
      <div class="hospital-why">这半个月上不了班，也顾不上家：<b>游戏结束</b>。<br>余额、道具、换房与全部进度清零，只能从头再来。</div>
      <div class="hospital-rule">🩺 <b>血压是唯一会触发重开的数值</b>：和谐 / 睡眠 / 预算再差也只会少拿工资；只有血压到 <b>150</b> 会直接结束游戏。它在工资结算里只占 20%，但决定你能不能继续玩下去。</div>
      <div class="hospital-tiers">${tierRows}</div>
      ${info.meta ? `<div class="hospital-meta">本局进度：已守 ${info.meta.totalNights || 0} 夜 · 余额 ¥${info.meta.money || 0} · ${HOUSE_LABELS[(info.meta.houseTier || 1) - 1] || ''} · 最佳 ${info.meta.bestGrade || '-'} → 全部清空</div>` : ''}
      <button class="btn btn-danger hospital-restart" data-act="hospital-restart">🔄 重新开始（从头再来）</button>
      <button class="btn btn-ghost btn-small" data-act="go-home" style="margin-top:8px;width:100%">🏠 返回主页</button>
      <div class="tiny muted">没有「继续」与读档：血压爆炸后必须重开新游戏。</div>
    </div>
  </div>`;
}
function finishNight() {
  stopClock();
  const N = night;
  if (!N || N.done) return;
  N.done = true;
  const setup = save.setup, meta = save.meta;
  const tier = houseTierOf(meta);
  const Hs = clamp((N.H + 80) / 1.6, 0, 100);
  const Ss = clamp(Math.round(N.S / 480 * 100), 0, 100);
  const Bs = clamp(bpScore(N.B), 0, 100);
  const Ms = clamp(Math.round(N.M / N.Mmax * 100), 0, 100);
  const total = Math.round(0.4 * Hs + 0.3 * Ss + 0.2 * Bs + 0.1 * Ms);
  let gradeKey = 'D';
  if (total >= 90) gradeKey = 'S'; else if (total >= 80) gradeKey = 'A'; else if (total >= 65) gradeKey = 'B'; else if (total >= 50) gradeKey = 'C';
  const base = GRADE_TABLE[gradeKey].pay;
  const houseMult = HOUSE_INCOME[tier - 1];
  const carMult = meta.car ? 1.05 : 1.00;
  const sleepCoef = N.S >= SLEEP_COEF_CONFIG.full ? SLEEP_COEF_CONFIG.fullMul : N.S >= SLEEP_COEF_CONFIG.mid ? SLEEP_COEF_CONFIG.midMul : SLEEP_COEF_CONFIG.lowMul;
  const affixCoef = N.affixes.reduce((m, a) => m * (a.incomeMult || 1), 1);
  const partnerCoef = N.flags.partnerUsed ? 0.90 : 1.00;
  let income = base * houseMult * carMult * sleepCoef * affixCoef * partnerCoef;
  income -= N.overdraft || 0;
  income = Math.max(0, Math.round(income / 10) * 10);

  let bMod = N.S < SLEEP_COEF_CONFIG.mid ? 20 : N.S < SLEEP_COEF_CONFIG.full ? 10 : N.S >= 420 ? -5 : 0;
  let eUid = N.nextNightE.length ? N.nextNightE[0] : null;
  if (N.S < SLEEP_COEF_CONFIG.mid && !eUid && setup.members.length) eUid = pick(setup.members).uid;
  const fatigue = { bMod, eUid, eMod: eUid ? -10 : 0 };
  meta.fatigue = fatigue;
  const bpT = bpTierOf(N.B);

  const diary = [
    pick(DIARY[gradeKey]),
    `今晚睡了 ${fmtSleep(Math.round(N.S))}，预算剩 ¥${Math.round(N.M)}，家庭和谐 ${N.H >= 0 ? '+' : ''}${N.H}，家长血压 ${N.B}（${bpT.name}）。`
  ];
  if (N.logs.length) diary.push('关键时刻：' + N.logs.slice(-2).join('；'));
  const result = {
    gradeKey, stamp: gradeKey, gradeName: GRADE_TABLE[gradeKey].label,
    raw: { H: N.H, B: N.B, S: Math.round(N.S), M: Math.round(N.M), Smax: N.Smax, Mmax: N.Mmax },
    scores: { H: Math.round(Hs * 10) / 10, S: Ss, B: Bs, M: Ms },
    total, basePay: base,
    breakdown: { houseMult, carMult, sleepCoef, affixCoef, partnerCoef, overdraft: N.overdraft || 0 },
    income, diary,
    nextNote: nextNightNote(fatigue, !!eUid),
    nightNo: N.number
  };

  meta.money += result.income;
  meta.totalNights += 1;
  const order = ['S', 'A', 'B', 'C', 'D'];
  if (meta.bestGrade === '-' || order.indexOf(result.gradeKey) < order.indexOf(meta.bestGrade)) meta.bestGrade = result.gradeKey;
  meta.night = N.number + 1;
  N.result = result;
  persist();
  screen = 'settle';
  render();
}

/* 晚上成就 → 白天上班表现：让玩家看懂「昨晚怎么过 → 今天在公司什么样 → 工资怎么来」 */
function dayStorySleep(raw) {
  const s = Math.round(raw.S), txt = fmtSleep(s);
  if (s >= 420) return { ico: '😄', mood: '神采奕奕', story: `昨晚睡了 ${txt}，一觉到天亮。早上自然醒、准点到工位，思路清爽，老板路过还夸你今天气色真好。` };
  if (s >= 300) return { ico: '🙂', mood: '还算精神', story: `昨晚睡了 ${txt}，早上灌了杯美式勉强续命，开会时还能跟上节奏，没被点名。` };
  if (s >= 240) return { ico: '😪', mood: '昏昏欲睡', story: `昨晚睡了 ${txt}。早上在工位打瞌睡，被老板撞见骂了两句。` };
  return { ico: '🥱', mood: '严重缺觉', story: `昨晚只睡了 ${txt}。上午开会直接睡着，被老板当众点名批评，全组都看着你。` };
}
function dayStoryBP(raw) {
  const b = raw.B, t = bpTierOf(b);
  if (b <= 110) return { ico: '😌', mood: '血压正常', story: `昨晚血压 ${b}（${t.name} · 正常 80–120），稳得很。今天开会全程和颜悦色，还主动表扬了下属。离 150 爆炸红线还远，但别浪。` };
  if (b < 130) return { ico: '😤', mood: '偏高但忍住了', story: `昨晚血压 ${b}（${t.name} · 偏高 110–130），离爆炸红线还有 20 多。上午下属交了个烂方案，你忍住了，没有骂下属。` };
  return { ico: '🤬', mood: '三档危险', story: `昨晚血压飙到 ${b}（${t.name} · 危险 130–150），只差 ${150 - b} 就爆炸住院了——头还是晕的，上午差点在工位摔杯子，被 HR 约去喝茶。` };
}
function dayStoryH(raw) {
  const h = raw.H, hs = h >= 0 ? '+' + h : '' + h;
  if (h >= 50) return { ico: '😆', mood: '心情大好', story: `昨晚家里其乐融融（和谐 ${hs}）。你带着好心情出门，客户都夸你今天特别好说话。` };
  if (h >= 25) return { ico: '😊', mood: '心里踏实', story: `昨晚家里和和气气（和谐 ${hs}）。想到晚上回家有人等，干活都轻快了。` };
  if (h >= 5) return { ico: '😐', mood: '还算平稳', story: `昨晚家里小磕小碰（和谐 ${hs}）。白天上班偶尔走神，想着家里那点事。` };
  if (h >= -15) return { ico: '😔', mood: '心事重重', story: `昨晚家里闹了点不愉快（和谐 ${hs}）。你把心事带去了工位，同事都不敢大声说话。` };
  return { ico: '😡', mood: '火气未消', story: `昨晚家里还压着火（和谐 ${hs}）。你满脑子都是家里的事，开会时差点接错了话。` };
}
function dayStoryBudget(raw) {
  const m = Math.round(raw.M), max = raw.Mmax, ratio = max > 0 ? m / max : 0;
  if (ratio >= 0.7) return { ico: '😋', mood: '手头宽裕', story: `昨晚预算还剩 ¥${m}（共 ¥${max}）。中午给自己加了个鸡腿，顺手请同事喝了杯咖啡。` };
  if (ratio >= 0.4) return { ico: '🍜', mood: '精打细算', story: `昨晚预算花了不少，还剩 ¥${m}（共 ¥${max}）。今天午饭点个素面加卤蛋。` };
  if (ratio >= 0.15) return { ico: '🥲', mood: '钱包吃紧', story: `昨晚预算只剩 ¥${m}（共 ¥${max}）。今天中午只能去食堂啃馒头。` };
  return { ico: '🫠', mood: '身无分文', story: `昨晚预算见底了（¥${m} / ¥${max}）。今早连咖啡都没舍得买，靠公司免费速溶续命。` };
}
function dayStoryCards(r) {
  if (!r.scores) return [];
  const s = dayStorySleep(r.raw), bp = dayStoryBP(r.raw), hm = dayStoryH(r.raw), bd = dayStoryBudget(r.raw);
  return [
    { key: 'S', icon: '🛏', name: '精神（睡眠）', weight: '30%', score: Math.round(r.scores.S), bar: r.scores.S, color: 'var(--yellow)', title: `昨晚睡了 ${fmtSleep(Math.round(r.raw.S))}`, d: s },
    { key: 'B', icon: '🩺', name: '脾气（血压 · 唯一重开红线）', weight: '20%', score: Math.round(r.scores.B), bar: r.scores.B, color: 'var(--blue)', title: `昨晚血压 ${r.raw.B} · ${bpTierOf(r.raw.B).name}（正常 80–120 · 150 爆炸重开）`, d: bp },
    { key: 'H', icon: '🏠', name: '心态（和谐）', weight: '40%', score: Math.round(r.scores.H), bar: r.scores.H, color: 'var(--green)', title: `昨晚家庭和谐 ${r.raw.H >= 0 ? '+' : ''}${r.raw.H}`, d: hm },
    { key: 'M', icon: '👛', name: '钱包（预算）', weight: '10%', score: Math.round(r.scores.M), bar: r.scores.M, color: 'var(--purple)', title: `昨晚预算剩 ¥${Math.round(r.raw.M)} / ¥${r.raw.Mmax}`, d: bd }
  ];
}

function settleHTML() {
  const r = night.result;
  const raw = r.raw;
  const cards = dayStoryCards(r);
  const storyHtml = cards.length ? `<div class="day-section-title">🕗 早上 8:30 · 你坐在工位上……</div>
    <div class="day-cards">${cards.map(c => `<div class="day-card">
      <div class="dc-head"><span class="dc-name">${c.icon} ${c.name} <span class="dc-mood">${c.d.ico} ${c.d.mood}</span></span><span class="dc-score">${c.score} 分 · 占工资 ${c.weight}</span></div>
      <div class="dc-night">${esc(c.title)}</div>
      <div class="dc-bar"><i style="width:${clamp(c.bar, 0, 100)}%;background:${c.color}"></i></div>
      <div class="dc-story">${esc(c.d.story)}</div>
    </div>`).join('')}</div>
    <div class="day-link">↑ 昨晚的四个表现 → 今天上班的四个状态 → 按权重（和谐 40% / 睡眠 30% / 血压 20% / 预算 10%）换算成上方的「今日上班工资」。</div>` : '';
  const b = r.breakdown;
  const formulaHtml = `<div class="pay-formula">
      上班工资算法：<b>¥${r.basePay}</b>（昨夜 ${r.gradeKey} 档日薪）× 住得舒服 <b>${b.houseMult.toFixed(2)}</b>（户型）× 有车 <b>${b.carMult.toFixed(2)}</b> × 没睡好扣钱 <b>${b.sleepCoef.toFixed(2)}</b> × 今日特殊 <b>${b.affixCoef.toFixed(2)}</b> × 伴侣帮忙 <b>${b.partnerCoef.toFixed(2)}</b>${b.overdraft ? ` − 透支 <b>¥${b.overdraft}</b>` : ''} = 今日到账 <b>¥${r.income}</b>
    </div>`;
  return `<div class="screen settle-screen">
    <div class="settle-head"><div><div class="small muted">第 ${r.nightNo} 夜 · 清晨 06:00</div><h2 style="font-size:22px;font-weight:900">☀️ 天亮了，该去上班了</h2><div class="small muted" style="margin-top:3px">昨晚的值班成绩，决定了你今天在公司里的样子。</div></div>
      <div class="head-btns"><button class="btn btn-ghost btn-small" data-act="go-home">🏠 主页</button><button class="btn btn-ghost btn-small" data-act="show-rules">?</button></div></div>
    <div class="pay-card">
      <div class="row-between">
        <div><div class="small muted">昨夜综合表现（第 ${r.nightNo} 夜）</div><div style="font-size:18px;font-weight:900">${r.gradeName}</div>
          <div class="muted small">总分 <b style="color:var(--gold);font-size:20px">${r.total}</b> / 100</div></div>
        <div class="grade-stamp"><div class="gs-letter">${r.stamp}</div><div class="gs-sub">${GRADE_TABLE[r.gradeKey].label}</div></div>
      </div>
      <div class="total-line"><span class="tl-label">💼 今日上班工资到账</span><span class="tl-val">¥${r.income}</span></div>
      <div class="row-between" style="margin-top:6px"><span class="small muted">当前余额</span><span class="small" style="font-weight:800;color:var(--gold)">¥${save.meta.money}</span></div>
      ${storyHtml}
      ${formulaHtml}
      <div class="diary-box">${r.diary.map(l => '📔 ' + esc(l)).join('\n')}</div>
      <div class="next-night-note">${esc(r.nextNote)}</div>
    </div>
    <div class="settle-actions">
      <button class="btn" data-act="share-image">🖼 保存今日工资单</button>
      <button class="btn btn-primary" data-act="to-shop">🛒 下班顺路买点东西 →</button>
    </div>
  </div>`;
}

/* ================= 商店 ================= */
function bigReqTier(id) { return BIG_REQ[id] || 0; }
function shopHTML() {
  const meta = save.meta;
  const tier = houseTierOf(meta);
  const slots = equippedSlots(meta);
  const itemsHtml = ITEMS.map(it => {
    const owned = meta.items.includes(it.id);
    const eq = meta.equipped.includes(it.id);
    let foot = '';
    if (!owned) {
      foot = `<button class="btn btn-primary" data-act="buy-item" data-id="${it.id}" ${meta.money < it.price ? 'disabled' : ''}>购买 ¥${it.price}</button>`;
    } else {
      foot = `<button class="btn ${eq ? 'btn-green' : ''}" data-act="equip-item" data-id="${it.id}" ${(!eq && meta.equipped.length >= slots) ? 'disabled' : ''}>${eq ? '✓ 携带中（点击卸下）' : (meta.equipped.length >= slots ? '携带槽已满' : '携带')}</button>`;
    }
    return `<div class="shop-card ${owned ? 'owned' : ''}">
      <div class="sc-top"><span class="sc-name">${it.emoji} ${it.name}</span><span class="sc-price">${owned ? '已拥有' : '¥' + it.price}</span></div>
      <div class="sc-desc">${it.desc}</div>
      <div class="sc-foot">${foot}</div></div>`;
  }).join('');

  const renosHtml = RENOS.map(r => {
    const owned = meta.renos.includes(r.id);
    return `<div class="shop-card ${owned ? 'owned' : ''}">
      <div class="sc-top"><span class="sc-name">${r.emoji} ${r.name}</span><span class="sc-price">${owned ? '已生效' : '¥' + r.price}</span></div>
      <div class="sc-desc">${r.desc}</div>
      <div class="sc-foot">${owned ? `<span class="tiny" style="color:#9df5c4">✓ 已改造</span>` : `<button class="btn btn-primary" data-act="buy-reno" data-id="${r.id}" ${meta.money < r.price ? 'disabled' : ''}>购买 ¥${r.price}</button>`}</div></div>`;
  }).join('');

  const bigsHtml = BIGS.map(b => {
    const req = bigReqTier(b.id); // 需要当前档位 = req，购买后升到 req+1
    const nextTier = req + 1;
    const owned = tier >= nextTier;
    let btn;
    if (owned) btn = `<span class="tiny" style="color:#9df5c4">✓ 已拥有</span>`;
    else if (tier < req) btn = `<button class="btn" disabled>需先升到 ${HOUSE_LABELS[req - 1]}</button>`;
    else btn = `<button class="btn btn-primary" data-act="buy-big" data-id="${b.id}" ${meta.money < b.price ? 'disabled' : ''}>${b.id === 'twoRoom' ? '换房' : '购买'} ¥${b.price}</button>`;
    return `<div class="shop-card ${owned ? 'owned' : ''}">
      <div class="sc-top"><span class="sc-name">${b.emoji} ${b.name}</span><span class="sc-price">${owned ? '已拥有' : '¥' + b.price}</span></div>
      <div class="sc-desc">${b.desc}</div>
      <div class="sc-foot">${btn}</div></div>`;
  }).join('');

  const eqNames = meta.equipped.map(id => { const it = ITEMS.find(i => i.id === id); return it ? it.emoji + it.name : ''; }).filter(Boolean).join(' · ') || '（未携带，点道具卡「携带」）';

  return `<div class="screen shop-screen">
    <div class="shop-head"><div><div class="small muted">第 ${meta.night} 夜前 · 家庭账本</div><h2 style="font-size:21px;font-weight:900">🛒 商店 · 改造这个家</h2></div><div class="head-btns"><button class="btn btn-ghost btn-small" data-act="go-home">🏠 主页</button><div class="wallet">¥${meta.money}</div></div></div>
    <div class="equipped-bar">🏠 ${HOUSE_LABELS[tier - 1]} · 预算 ${houseBudget(tier)} · 收益 ×${HOUSE_INCOME[tier - 1].toFixed(2)} · 携带槽 ${meta.equipped.length}/${slots}</div>
    <div class="equipped-bar">🎒 已携带：${eqNames}</div>
    <div class="section-title">🧸 道具（永久，携带生效）</div>
    <div class="shop-grid">${itemsHtml}</div>
    <div class="section-title">🏠 家装改造（一次购买，永久生效）</div>
    <div class="shop-grid">${renosHtml}</div>
    <div class="section-title">🏡 换房 · 大件（5→8 格，越大家越忙）</div>
    <div class="shop-grid">${bigsHtml}</div>
    <div class="shop-note">换房会同时提升预算 / 收益 / 携带槽，并让之后的事件阶段更多、Lv 更高（5 格基础 → 8 格最多 4 步）。Demo 体验加速数值：价格约为正式案 1/5–1/6。</div>
    <div class="shop-bottom"><button class="btn btn-primary" data-act="next-night">🌙 开始第 ${meta.night} 夜 →</button></div>
  </div>`;
}

/* ================= 弹层 / Toast ================= */
function openModal(html) {
  const root = modalRoot();
  root['innerHTML'] = `<div class="modal-mask" data-act="close-modal"></div><div class="modal-sheet" role="dialog" aria-modal="true">${html}</div>`;
  root.classList.add('open');
}
function closeModal() {
  const root = modalRoot();
  root.classList.remove('open');
  root['innerHTML'] = '';
  clockHold = false;
  uiEventIid = null;
}
function toast(msg, type, ms) {
  const root = toastRoot();
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, ms || 1900);
}

function openRules() {
  if (screen === 'night') clockHold = true;
  openModal(`<div class="modal-header"><div class="modal-title">📖 玩法说明</div><button class="modal-close" data-act="close-modal">✕</button></div>
    <div class="rules">
      <h4>一句话</h4>
      <div>你是今晚的<span class="k">一家主君 / 当家主母</span>。从 22:00 到 06:00，用时间与预算接住家里依次发生的突发状况，天亮结算四指标换工资。</div>
      <h4>时钟与时间</h4>
      <ul>
        <li>右上角时钟显示当前时间：<span class="k">22:00 → 06:00</span>（高亮弧线 = 本局剩余时间；时钟约 <span class="k">2.4 夜晚分钟 / 现实秒</span>，一局约 2.5 分钟）。</li>
        <li><span class="k">第 1 夜为教学夜</span>：暂停计时、用「时间快进」跳过等待；3 件事件（简单情绪 → 中等学习/物理 → 离谱事件）依次介绍界面、操作、数值条与任务消耗。第 2 夜起正式计时。</li>
        <li>处置动作会额外消耗时间（操作后时钟立即向前跳），并同步减少「睡眠时长」。</li>
        <li>时钟走到 06:00 自动收工结算；还有没处理完的事按「夜末未了」扣分。</li>
      </ul>
      <h4>事件怎么发生</h4>
      <ul>
        <li>事件不再按波次同时出现：每夜的事件总数基本固定，但会在 22:00–06:00 之间<span class="k">随机间隔依次发生</span>，新事件弹出提示。</li>
        <li>每个事件都有<span class="k">倒计时</span>。超时不处理：强制起夜 25min、和谐 −3、血压 +4、Lv +1 并刷新倒计时；二次超时更痛；三次超时触发「家庭危机」。</li>
        <li><span class="k">😱 离谱事件</span>：每夜必出 1 件（第 1 夜是教学压轴，第 2 夜 Lv5、第 3 夜 Lv6，之后随夜次升到 Lv8）；高 Lv、3–4 步。离谱事件在场时配乐立即切「高压诡异曲」，处理完或关闭后回落。前 3 夜必出。</li>
      </ul>
      <h4>多步骤事件（核心）</h4>
      <ul>
        <li>事件按 Lv 与<span class="k">房屋格数</span>拆成 1–4 个阶段。</li>
        <li><span class="k">不限制处置办法，只限制步数</span>：任意动作都能推进 1 步（做满阶段数就算解决）；预算 / 睡眠不足或次数用完时才会置灰。</li>
        <li>不同处置办法的效果与代价<span class="k">不一样</span>——界面不会提示哪种更有效，自己试、自己记，摸索出顺手的处理方式。</li>
        <li>多步骤事件每一步的效果会按阶段系数（×0.65 / ×0.5 / ×0.42）分摊，别指望一步到位。</li>
        <li>处置面板顶部固定悬浮四数值条；悬停 / 聚焦动作时，<span class="k">只有量条上「会变化的那一段」闪烁</span>（利好绿 / 变差红），文字与数值静态显示。</li>
      </ul>
      <h4>四指标（⚠️ 血压是唯一重开红线）</h4>
      <ul>
        <li><span class="k">家庭和谐 H</span>（−100~+100，初 +10）：再低也不会结束游戏，只会拉低和谐得分与工资（≤ −30 还会切高压诡异曲）。</li>
        <li><span class="k" style="color:#ff7c8e">⚠️ 家长血压 B（80–150，每夜起始 90）—— 唯一会触发重开的数值</span>：正常 80–120；<b>一档 90–110</b>；<b>二档 110–130</b>（偏高，血压分开始下降）；<b>三档 130–150</b>（危险，配乐切高压诡异曲）；<b>≥ 150 直接血压爆炸 → 住院半个月 → 结束游戏</b>，余额、道具、换房与进度全部清空，只能从头重开。它在工资结算里只占 20%，但决定你能不能继续玩下去。</li>
        <li><span class="k">睡眠时长 S</span>（每夜 480 min，单身 +30）：动作耗时、超时都会扣减；夜末剩余 &lt;300 收益 ×0.85，&lt;240 ×0.70。进度条下方会累计显示「已消耗多少 min / 本次消耗」。</li>
        <li><span class="k">家庭预算 M</span>（一居 160 起：两居 180 / 两居·大 200 / 三居 220）：花钱动作与材料费都扣预算（亲自下场 ¥12、提前备书包 ¥8、花钱摆平 ¥55、请外援 ¥40、送医 ¥120）；不结转。进度条显示剩余 / 上限与「已花多少」。</li>
      </ul>
      ${bpRulesHTML()}
      <h4>家庭结构与称呼</h4>
      <ul>
        <li>身份：<span class="k">一家主君</span>（亲自下场 −10min / +20%，主动技「先修再说」）或 <span class="k">当家主母</span>（预告下一张事件、共情 +20%，主动技「全家日程表」：2 次动作时间 −50%）。</li>
        <li><span class="k">有伴侣</span>：可选老婆 / 老公 / 伴侣（不限性别）；每夜 1 次「顶班」：不耗时间，成功率按 Lv，成功完成当前阶段，当夜收益 ×0.90。</li>
        <li><span class="k">单身家长</span>：睡眠上限 +30min、预算 +20；每夜 1 次「独当一面」：100% 完成当前阶段，血压 +6+Lv、情绪 −3。</li>
      </ul>
      <h4>评分 → 上班工资</h4>
      <div>总分 = 0.40×H分 + 0.30×S分 + 0.20×B分 + 0.10×M分；S≥90 / A 80–89 / B 65–79 / C 50–64 / D&lt;50。<br>
      B分（血压分）：≤90 → 100；90–110 一档 100→90；110–130 二档 90→65；130–150 三档 65→20；≥150 住院重开不结算。<br>
      天亮后这些分数会变成你今天上班的状态：睡得好精神好、血压低头脑清醒、家里和谐心态稳、预算有余中午加鸡腿——状态越好，老板开的今日工资越高。<br>
      工资 = 基础（S 600 / A 450 / B 320 / C 180 / D 80）× 户型（1.00 / 1.10 / 1.15 / 1.20）× 车辆 × 睡眠系数 × 词缀 × 伴侣系数 − 透支。</div>
      <h4>换房与难度</h4>
      <div>5 格（一居）→ 6 格（两居）→ 7 格（两居·大）→ 8 格（三居）：预算 160→180→200→220（三居客房再 +10）、收益 1.00→1.10→1.15→1.20、携带槽 2→3→3→4；同时事件阶段数随房屋格数增加（最多 4 步）、高阶房屋事件 Lv +1。越大的家，事越多越复杂。</div>
      <h4>难度脸表情与音乐</h4>
      ${faceChartHTML()}
      <div class="small" style="margin-top:8px;line-height:1.7">
        表情系统参考「扎啤医院」系列的<b>几何冲刺难度脸</b>（全部自绘）：<b>家庭和谐度</b>决定右上角的家庭难度脸 EASY → NORMAL → HARD → HARDER → INSANE → DEMON；每位成员的情绪也会戴着自己的难度脸（平静 EASY / 委屈 HARD / 炸毛 HARDER / 冷战 INSANE / 暴走 DEMON）；图鉴里的 AUTO 为参考图例。
      </div>
      <div class="small" style="margin-top:6px;line-height:1.7">
        🎵 音乐切换规则（详见配表 <b>MUSIC_RULES</b> / 音乐切换规则配表.xlsx）：结算与商店 → <b>天亮小曲</b>；血压爆炸住院画面 → <b>高压诡异曲</b>（M09）；标题、开局与默认夜班 → <b>夜班小曲</b>；夜班中命中任一高压条件 → <b>高压诡异曲</b>（优先级从高到低：① 😱 离谱事件在场 ② 血压 B ≥ 130（三档 130–150）③ 家庭难度脸 INSANE / DEMON（H ≤ −30）④ 任一成员 DEMON 暴走（E &lt; 10））。3 段配乐均为 WebAudio 实时合成的原创极简自作曲；右下角 🎵 可随时静音；难度脸升降、选择、新事件有短音效。
      </div>
      <h4>Demo 说明</h4>
      <div class="muted">Demo 体验加速数值（道具 / 房车约正式案 1/5–1/6 价）；美术参考 B 站「扎啤医院」系列，全部自绘；配乐为原创极简自作曲（WebAudio 实时合成）；剧情虚构，不构成医疗 / 育儿建议。</div>
    </div>`);
}

/* ================= 分享图 ================= */
function makeShareImage() {
  const r = night.result;
  const c = document.getElementById('share-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = 720, H = 960;
  const grd = ctx.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, '#101b37'); grd.addColorStop(1, '#0a0f1f');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 56px "Microsoft YaHei", sans-serif';
  ctx.fillText('扎啤家庭', 54, 106);
  ctx.fillStyle = '#cfe0ff'; ctx.font = '700 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('天亮了，该去上班了', 56, 144);
  ctx.fillStyle = '#93a4cc'; ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText(`第 ${r.nightNo} 夜 · 昨夜值班 → 今日上班`, 56, 196);

  ctx.beginPath(); ctx.arc(576, 118, 66, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.textAlign = 'center'; ctx.font = '900 70px "Microsoft YaHei", sans-serif';
  ctx.fillText(r.stamp, 576, 130);
  ctx.font = '700 18px "Microsoft YaHei", sans-serif';
  ctx.fillText(r.gradeName, 576, 164);
  ctx.textAlign = 'left';

  let y = 250;
  const rows = [['家庭和谐', r.scores.H, '#34e08a'], ['睡眠得分', r.scores.S, '#ffd43b'], ['血压得分', r.scores.B, '#5bb8ff'], ['预算得分', r.scores.M, '#a78bfa']];
  rows.forEach(row => {
    ctx.fillStyle = '#cfe0ff'; ctx.font = '700 22px "Microsoft YaHei", sans-serif'; ctx.fillText(row[0], 60, y);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; roundRect(ctx, 190, y - 20, 400, 20, 10); ctx.fill();
    ctx.fillStyle = row[2]; roundRect(ctx, 190, y - 20, 400 * clamp(row[1], 0, 100) / 100, 20, 10); ctx.fill();
    ctx.fillStyle = '#eaf1ff'; ctx.font = '800 22px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(row[1]) + '', 690, y); ctx.textAlign = 'left';
    y += 52;
  });
  ctx.fillStyle = '#ffd166'; ctx.font = '900 40px "Microsoft YaHei", sans-serif';
  ctx.fillText(`总分 ${r.total} / 100`, 60, y + 26); y += 76;
  ctx.fillStyle = '#9df5c4'; ctx.font = '900 46px "Microsoft YaHei", sans-serif';
  ctx.fillText(`今日上班工资 ¥${r.income}`, 60, y + 20); y += 64;

  ctx.font = '21px "Microsoft YaHei", sans-serif';
  const shareCards = dayStoryCards(r);
  const diaryText = shareCards.length ? shareCards.map(c => c.d.story).join(' ') : r.diary.slice(0, 3).join('  ');
  const dLines = wrapCanvasText(ctx, diaryText, W - 104 - 40);
  const shown = dLines.slice(0, 6);
  if (dLines.length > 6 && shown.length) shown[shown.length - 1] = shown[shown.length - 1].slice(0, -1) + '…';
  const boxH = 26 + shown.length * 30 + 12;
  ctx.fillStyle = 'rgba(255,255,255,.06)'; roundRect(ctx, 52, y, W - 104, boxH, 18); ctx.fill();
  ctx.fillStyle = '#dbe6ff';
  shown.forEach((ln, i) => ctx.fillText(ln, 72, y + 36 + i * 30));
  y += boxH + 36;

  ctx.fillStyle = '#93a4cc'; ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText('昨晚的值班成绩，决定了今天上班的状态与工资。', 56, Math.min(y + 6, H - 78));
  ctx.fillStyle = '#64739b'; ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillText('扎啤家庭 Demo v2.7 · 消耗实感加重 · 虚构剧情', 56, H - 46);

  const url = c.toDataURL('image/png');
  openModal(`<div class="modal-header"><div class="modal-title">🖼 今日工资单分享图</div><button class="modal-close" data-act="close-modal">✕</button></div>
    <div style="text-align:center"><img src="${url}" alt="今日工资单分享图" style="width:100%;border-radius:12px;border:1px solid var(--line)"/>
    <div style="margin-top:10px"><a class="btn btn-primary" download="zhapi-family-night-${r.nightNo}.png" href="${url}">下载 PNG</a></div>
    <div class="muted tiny" style="margin-top:6px">也可以长按图片保存</div></div>`);
}
function wrapCanvasText(ctx, text, maxWidth) {
  const out = []; let cur = '';
  for (const ch of String(text)) {
    if (ch === '\n') { out.push(cur); cur = ''; continue; }
    if (cur && ctx.measureText(cur + ch).width > maxWidth) { out.push(cur); cur = ch; }
    else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

/* ================= 商店购买 ================= */
function buyItem(id) {
  const it = ITEMS.find(i => i.id === id); if (!it) return;
  if (save.meta.items.includes(id)) return;
  if (save.meta.money < it.price) { toast('余额不足', 'bad'); return; }
  save.meta.money -= it.price; save.meta.items.push(id);
  persist(); render(); toast(`购买成功：${it.emoji} ${it.name}`, 'good');
}
function toggleEquip(id) {
  const meta = save.meta;
  if (!meta.items.includes(id)) return;
  const idx = meta.equipped.indexOf(id);
  if (idx >= 0) { meta.equipped.splice(idx, 1); }
  else {
    if (meta.equipped.length >= equippedSlots(meta)) { toast('携带槽已满，先卸下一件', 'bad'); return; }
    meta.equipped.push(id);
  }
  persist(); render();
}
function buyReno(id) {
  const r = RENOS.find(x => x.id === id); if (!r) return;
  if (save.meta.renos.includes(id)) return;
  if (save.meta.money < r.price) { toast('余额不足', 'bad'); return; }
  save.meta.money -= r.price; save.meta.renos.push(id);
  persist(); render(); toast(`已改造：${r.emoji} ${r.name}`, 'good');
}
function buyBig(id) {
  const meta = save.meta;
  const req = BIG_REQ[id];
  if (!req) return;
  const b = BIGS.find(x => x.id === id);
  const tier = houseTierOf(meta);
  const nextTier = req + 1;
  if (tier >= nextTier) return;
  if (tier < req) { toast(`需要先升到 ${HOUSE_LABELS[req - 1]}`, 'bad'); return; }
  if (meta.money < b.price) { toast(`余额不足（需要 ¥${b.price}）`, 'bad'); return; }
  meta.money -= b.price;
  meta.houseTier = nextTier;
  persist(); render();
  toast(`换房成功：${BIG_NAMES[nextTier]}！预算 ${houseBudget(nextTier)} / 收益 ×${HOUSE_INCOME[nextTier - 1].toFixed(2)} / 携带槽 ${HOUSE_SLOTS[nextTier - 1]}；之后事件更复杂了`, 'good', 3000);
}

/* ================= 主流程 ================= */
function startNewGameFlow() {
  if (save && save.setup) {
    openModal(`<div class="modal-header"><div class="modal-title">开始新游戏？</div><button class="modal-close" data-act="close-modal">✕</button></div>
      <div class="ev-desc">当前存档（第 ${save.meta.night} 夜 · ¥${save.meta.money}）会被清空。</div>
      <div class="modal-footer"><button class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-danger" data-act="confirm-new-game">覆盖存档并重开</button></div>`);
    return;
  }
  goSetup();
}
function goSetup() {
  stopClock();
  closeModal();
  save = null;
  hospitalInfo = null;
  draft = freshDraft();
  screen = 'setup';
  render();
}
function beginRun() {
  if (!draft) return;
  if (draft.templateId === 'custom' && !customSetupValid().ok) { toast(customSetupValid().msg, 'bad'); return; }
  const setup = buildSetupFromDraft();
  save = { setup, meta: defaultMeta() };
  persist();
  startNight(1);
}
function continueRun() {
  if (!save || !save.setup) return;
  startNight(save.meta.night);
}

/* ================= 全局点击委托 ================= */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  switch (act) {
    // 标题
    case 'new-game': startNewGameFlow(); break;
    case 'confirm-new-game': closeModal(); goSetup(); break;
    case 'hospital-restart': stopClock(); closeModal(); goSetup(); break;
    case 'ask-home': {
      if (screen === 'night') clockHold = true;
      const curN = (save && save.meta) ? save.meta.night : (night ? night.number : 1);
      openModal(`<div class="modal-header"><div class="modal-title">🏠 返回主页？</div><button class="modal-close" data-act="close-modal">✕</button></div>
        <div class="ev-desc">当前是第 ${curN} 夜。返回主页后可以点「继续值班」重开这一夜：<b>本夜未结算的进度会从头开始</b>；已结算的余额、道具、换房与夜数不受影响。</div>
        <div class="modal-footer"><button class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-primary" data-act="confirm-home">🏠 返回主页</button></div>`);
      break;
    }
    case 'confirm-home': closeModal(); stopClock(); clockHold = false; screen = 'title'; render(); toast('已返回主页：点「继续值班」可重开当前夜', 'info', 2400); break;
    case 'go-home': closeModal(); stopClock(); clockHold = false; screen = 'title'; render(); break;
    case 'continue': continueRun(); break;
    case 'reset-save':
      openModal(`<div class="modal-header"><div class="modal-title">重置存档？</div><button class="modal-close" data-act="close-modal">✕</button></div>
        <div class="ev-desc">会清空当前家庭、余额与全部道具。此操作不可撤回。</div>
        <div class="modal-footer"><button class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-danger" data-act="confirm-reset">确认重置</button></div>`);
      break;
    case 'confirm-reset': stopClock(); localStorage.removeItem(SAVE_KEY); save = null; closeModal(); screen = 'title'; render(); toast('存档已重置', 'info'); break;
    case 'show-rules': openRules(); break;
    case 'back-title': stopClock(); closeModal(); screen = 'title'; render(); break;
    // 设置（分页）
    case 'pick-identity': draft.identity = el.dataset.v; render(); break;
    case 'pick-structure': draft.structure = el.dataset.v; render(); break;
    case 'pick-spouse': draft.spouse = el.dataset.v; render(); break;
    case 'pick-template': draft.templateId = el.dataset.v; render(); break;
    case 'custom-inc': {
      const t = el.dataset.type; const cap = MEMBER_TYPES[t].cap;
      if (customCount(t) >= cap) { toast('该类成员已达上限', 'bad'); break; }
      if (customTotal() >= 6) { toast('最多 6 位成员', 'bad'); break; }
      draft.custom[t] = customCount(t) + 1; render(); break;
    }
    case 'custom-dec': { const t = el.dataset.type; draft.custom[t] = Math.max(0, customCount(t) - 1); render(); break; }
    case 'setup-next': {
      const steps = setupSteps();
      const cur = steps[draft.step];
      if (cur && cur.key === 'family' && draft.templateId === 'custom' && !customSetupValid().ok) { toast(customSetupValid().msg, 'bad'); break; }
      draft.step = Math.min(steps.length - 1, draft.step + 1); render(); break;
    }
    case 'setup-prev': draft.step = Math.max(0, draft.step - 1); render(); break;
    case 'start-run': beginRun(); break;
    case 'tutorial-next': tutorialNext(); break;
    // 夜晚
    case 'open-room': openRoom(Number(el.dataset.room)); break;
    case 'open-event': closeModal(); openEventPanel(el.dataset.iid); break;
    case 'close-modal': closeModal(); break;
    case 'do-action': doEventAction(el.dataset.iid, el.dataset.action); break;
    case 'partner-top': usePartnerTop(el.dataset.iid); break;
    case 'solo-top': useSoloTop(el.dataset.iid); break;
    case 'dad-skill': useDadSkill(el.dataset.iid); break;
    case 'utility-breathe': doUtility('breathe'); break;
    case 'utility-overtime': doUtility('overtime'); break;
    case 'mom-schedule': doUtility('mom-schedule'); break;
    case 'community-help': useCommunity(); break;
    // 结算 / 商店
    case 'share-image': makeShareImage(); break;
    case 'to-shop': screen = 'shop'; render(); break;
    case 'buy-item': buyItem(el.dataset.id); break;
    case 'equip-item': toggleEquip(el.dataset.id); break;
    case 'buy-reno': buyReno(el.dataset.id); break;
    case 'buy-big': buyBig(el.dataset.id); break;
    case 'next-night': startNight(save.meta.night); break;
    default: break;
  }
});

/* ================= 启动 ================= */
render();
