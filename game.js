/* 扎啤家庭 · Demo 主逻辑（纯原生 JS，无依赖） */
'use strict';

/* ================= 工具 ================= */
const $ = (sel, root) => (root || document).querySelector(sel);
const app = () => document.getElementById('app');
const modalRoot = () => document.getElementById('modal-root');
const toastRoot = () => document.getElementById('toast-root');

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function pick(arr) { return arr[randInt(0, arr.length - 1)]; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function fmtSleep(min) { const m = Math.max(0, Math.round(min)); const h = Math.floor(m / 60); return h + 'h ' + (m % 60) + 'min'; }
function signed(n) { return (n > 0 ? '+' : '') + n; }

/* ================= 脸谱 SVG（参考几何难度脸 / 扎啤医院） ================= */
const FACE_PAL = [
  { bg: '#38e08a', br: '#11965a', ink: '#083a20' },
  { bg: '#ffd43b', br: '#c49000', ink: '#4a3400' },
  { bg: '#ff9f1c', br: '#b85f00', ink: '#4a2600' },
  { bg: '#9b8cf5', br: '#5843c4', ink: '#221a52' },
  { bg: '#ff5566', br: '#b22436', ink: '#480b14' },
  { bg: '#8f7bd8', br: '#4b3b8c', ink: '#1f1645' }
];

function faceSVG(stage) {
  const p = FACE_PAL[clamp(stage, 0, 5)];
  let features = '';
  if (stage === 0) {
    features = `<circle cx="23" cy="27" r="3.4" fill="${p.ink}"/><circle cx="41" cy="27" r="3.4" fill="${p.ink}"/>
      <path d="M20 37 Q32 48 44 37" fill="none" stroke="${p.ink}" stroke-width="3.4" stroke-linecap="round"/>`;
  } else if (stage === 1) {
    features = `<path d="M16 21 L26 25" stroke="${p.ink}" stroke-width="3" stroke-linecap="round"/><path d="M48 21 L38 25" stroke="${p.ink}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="23" cy="29" r="3.2" fill="${p.ink}"/><circle cx="41" cy="29" r="3.2" fill="${p.ink}"/>
      <path d="M24 44 Q32 38 40 44" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M47 34 q3 5 0 7 q-3 -2 0 -7z" fill="#8fe0ff"/>`;
  } else if (stage === 2) {
    features = `<path d="M15 22 L27 28" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/><path d="M49 22 L37 28" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="23" cy="30" r="3.2" fill="${p.ink}"/><circle cx="41" cy="30" r="3.2" fill="${p.ink}"/>
      <path d="M22 43 L27 39 L32 43 L37 39 L42 43" fill="none" stroke="${p.ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M8 12 L12 6 L15 12" fill="none" stroke="${p.ink}" stroke-width="2.5" stroke-linecap="round"/><path d="M56 12 L52 6 L49 12" fill="none" stroke="${p.ink}" stroke-width="2.5" stroke-linecap="round"/>`;
  } else if (stage === 3) {
    features = `<path d="M17 26 L28 26" stroke="${p.ink}" stroke-width="3.4" stroke-linecap="round"/><path d="M36 26 L47 26" stroke="${p.ink}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="26" cy="30" r="2.4" fill="${p.ink}"/><circle cx="42" cy="30" r="2.4" fill="${p.ink}"/>
      <path d="M24 42 L40 42" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (stage === 4) {
    features = `<path d="M14 20 L27 27" stroke="${p.ink}" stroke-width="3.6" stroke-linecap="round"/><path d="M50 20 L37 27" stroke="${p.ink}" stroke-width="3.6" stroke-linecap="round"/>
      <circle cx="23" cy="31" r="5.4" fill="#fff"/><circle cx="41" cy="31" r="5.4" fill="#fff"/>
      <circle cx="24" cy="32" r="2.6" fill="${p.ink}"/><circle cx="40" cy="32" r="2.6" fill="${p.ink}"/>
      <ellipse cx="32" cy="44" rx="9" ry="6" fill="#3a0a10"/>
      <path d="M8 10 q4 2 3 7" fill="none" stroke="${p.ink}" stroke-width="2.4" stroke-linecap="round"/><path d="M56 10 q-4 2 -3 7" fill="none" stroke="${p.ink}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else {
    features = `<path d="M18 23 L27 32 M27 23 L18 32" stroke="${p.ink}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M37 23 L46 32 M46 23 L37 32" stroke="${p.ink}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M22 43 Q27 38 32 43 Q37 48 42 43" fill="none" stroke="${p.ink}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M52 20 q3 5 0 8 q-3 -3 0 -8z" fill="#8fe0ff"/>`;
  }
  return `<svg class="face-svg" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="${p.bg}" stroke="${p.br}" stroke-width="3.5"/>
    ${features}
  </svg>`;
}
function memberFaceStage(e) { if (e >= 50) return 0; if (e >= 39) return 1; if (e >= 25) return 2; if (e >= 10) return 3; return 4; }
function overallFaceStage(h) { if (h >= 30) return 0; if (h >= 10) return 1; if (h >= -9) return 2; if (h >= -29) return 3; if (h >= -49) return 4; return 5; }
const MEMBER_STATES = ['平静', '委屈', '炸毛', '冷战', '暴走'];
const OVERALL_STATES = ['平静', '疑惑', '焦虑', '生气', '爆发', '崩溃'];

/* ================= 常量 ================= */
const SAVE_KEY = 'zhapi_family_demo_v1';
const WAVES = [
  { name: '入夜', time: '22:00–00:00' },
  { name: '深夜', time: '00:00–02:00' },
  { name: '凌晨', time: '02:00–04:00' },
  { name: '黎明', time: '04:00–06:00' }
];
const WAVE_LV_OFFSET = [0, 0, 1, 1];

/* ================= 状态 ================= */
let save = loadSave();      // { setup, meta } | null
let screen = 'title';
let draft = null;           // 设置页草稿
let night = null;           // 当前夜局
let eidSeq = 0;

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
    return o;
  } catch (e) { return null; }
}
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}
function freshDraft() {
  return { identity: 'dad', structure: 'couple', templateId: 'three', custom: {} };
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
    spouse: draft.identity === 'dad' ? 'wife' : 'husband',
    templateId: draft.templateId, templateName, room6, members
  };
}
function identityLabel(identity) { return identity === 'dad' ? '爸爸' : '妈妈'; }
function spouseLabel(setup) { return setup.spouse === 'wife' ? '老婆' : '老公'; }
function structureLabel(setup) { return setup.structure === 'single' ? '单身家长' : '有伴侣'; }
function equippedSlots(meta) { return meta.houseTier >= 2 ? 3 : 2; }
function hasEquip(id) { return save.meta.equipped.includes(id); }
function hasReno(id) { return save.meta.renos.includes(id); }
function memberByUid(uid) { return save.setup.members.find(m => m.uid === uid); }

/* ================= 渲染入口 ================= */
function render() {
  const root = app();
  if (screen === 'title') root.innerHTML = titleHTML();
  else if (screen === 'setup') root.innerHTML = setupHTML();
  else if (screen === 'night') root.innerHTML = nightHTML();
  else if (screen === 'settle') root.innerHTML = settleHTML();
  else if (screen === 'shop') root.innerHTML = shopHTML();
}

/* ================= 标题页 ================= */
function titleHTML() {
  const hasSave = !!(save && save.setup);
  const meta = save ? save.meta : null;
  return `<div class="screen title-screen">
    <div class="title-kicker">DEMO v0.1 · 美术参考「扎啤医院」系列</div>
    <div class="title-hero">
      <div class="title-face">${faceSVG(4)}</div>
      <div class="logo-title">扎啤家庭</div>
      <div class="logo-sub">假如你是今天的<span>爸爸 / 妈妈</span></div>
    </div>
    <p class="title-desc">白天挣钱撑起这个家，夜里值班守护这个家。<br>用 8 小时睡眠和 200 块预算，接住每个房间的突发状况。</p>
    <div class="title-actions">
      ${hasSave ? `<button class="btn btn-primary" data-act="continue">▶ 继续值班 · 第 ${meta.night} 夜</button>` : ''}
      <button class="btn ${hasSave ? '' : 'btn-primary'}" data-act="new-game">${hasSave ? '开始新游戏（覆盖存档）' : '开始游戏'}</button>
      <button class="btn btn-ghost" data-act="show-rules">玩法说明</button>
      ${hasSave ? `<button class="btn btn-ghost btn-small" data-act="reset-save">重置存档</button>` : ''}
    </div>
    ${hasSave ? `<div class="save-brief">存档：${esc(save.setup.templateName)} · ${structureLabel(save.setup)} · 余额 ¥${meta.money} · 已过 ${meta.totalNights} 夜</div>` : ''}
    <div class="title-foot">Demo 体验加速数值 · 视觉自绘 · 虚构家庭剧情，不构成医疗 / 育儿建议</div>
  </div>`;
}

/* ================= 开局设置页 ================= */
function setupHTML() {
  const id = draft.identity, st = draft.structure, tplId = draft.templateId;
  const isCustom = tplId === 'custom';
  const customValid = isCustom ? customSetupValid() : { ok: true, msg: '' };

  const idCards = [
    { v: 'dad', title: '👨 爸爸', desc: '动手能力：亲自下场睡眠 −10 min、效果 +20%｜主动技「先修再说」：免费关闭 1 个物理 / 房屋事件' },
    { v: 'mom', title: '👩 妈妈', desc: '情绪雷达：每波预告 1 张事件，共情效果 +20%｜主动技「全家日程表」：本波次动作睡眠 −30%' }
  ].map(o => `<button class="opt-card ${id === o.v ? 'selected' : ''}" data-act="pick-identity" data-v="${o.v}">
      <div class="oc-title">${o.title}</div><div class="oc-desc">${o.desc}</div></button>`).join('');

  const stCards = [
    { v: 'couple', title: '💑 有伴侣', desc: '选老婆 / 老公；每夜 1 次「伴侣顶班」：不耗睡眠预算，成功率随 Lv 100/85/70/55%，当夜收益 ×0.90' },
    { v: 'single', title: '💪 单身家长', desc: '单亲爸爸 / 妈妈；「一人户」睡眠 +30 min、预算 +20；每夜 1 次「独当一面」：100% 关闭、血压 +6+Lv' }
  ].map(o => `<button class="opt-card ${st === o.v ? 'selected' : ''}" data-act="pick-structure" data-v="${o.v}">
      <div class="oc-title">${o.title}</div><div class="oc-desc">${o.desc}</div></button>`).join('');

  const tplCards = TEMPLATES.map(t => {
    const mems = t.members.map(m => MEMBER_TYPES[m.type].emoji + m.name).join(' ');
    const stars = '★'.repeat(t.stars) + '☆'.repeat(4 - Math.min(4, t.stars));
    return `<button class="tpl-card ${tplId === t.id ? 'selected' : ''}" data-act="pick-template" data-v="${t.id}">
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
      <span class="small ${customValid.ok ? 'muted' : ''}" style="color:${customValid.ok ? '' : '#ff98a4'}">${customValid.ok ? '✔ 配置有效' : esc(customValid.msg)}</span></div>
    </div>`;
  }

  // 成员预览
  let previewMembers = '';
  if (!isCustom) {
    const tpl = TEMPLATES.find(t => t.id === tplId) || TEMPLATES[2];
    previewMembers = tpl.members.map(m => `${MEMBER_TYPES[m.type].emoji}${m.name}`).join('  ');
  } else if (customValid.ok) {
    previewMembers = customMembersDef().map(m => `${MEMBER_TYPES[m.type].emoji}${m.name}`).join('  ');
  } else {
    previewMembers = '（请选择 1–6 位成员）';
  }
  const canStart = !isCustom || customValid.ok;
  const spouseText = st === 'couple' ? (id === 'dad' ? '老婆' : '老公') : '无（单身家长）';

  return `<div class="screen setup-screen">
    <div class="setup-header"><button class="btn btn-ghost btn-small" data-act="back-title">← 标题</button><h2>开局 · 今晚你是谁？</h2></div>

    <div class="section-title"><span class="num">1</span>身份</div>
    <div class="opt-grid">${idCards}</div>

    <div class="section-title"><span class="num">2</span>家庭结构</div>
    <div class="opt-grid">${stCards}</div>

    <div class="section-title"><span class="num">3</span>家庭模板 / 自定义</div>
    <div class="tpl-grid">${tplCards}${customCard}</div>
    ${customBox}

    <div class="setup-summary">
      你的开局：<b>${identityLabel(id)}</b> · <b>${st === 'couple' ? '有伴侣' : '单身家长'}</b>（伴侣：${spouseText}）<br>
      家庭：${previewMembers}<br>
      起始 5 格：客厅 / 厨房 / 主卧 / 次卧 / 阳台·卫浴（第 6 格待解锁）
    </div>
    <div class="setup-start">
      <button class="btn btn-primary btn-block" data-act="start-run" ${canStart ? '' : 'disabled'}>🌙 开始第 1 夜</button>
      <div class="demo-note">Demo 体验加速数值（道具 / 改装 / 房车约正式案 1/5–1/6 价）· 每夜 5–8 分钟</div>
    </div>
  </div>`;
}

/* ================= 夜晚界面 ================= */
function roomMembers(idx) {
  return save.setup.members.filter(m => m.roomIdx === idx);
}
function activeEvents() { return night.events.filter(e => e.status === 'active'); }
function eventsInRoom(idx) { return activeEvents().filter(e => e.roomIdx === idx); }
function eventEmoji(ev) {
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
    out.push(`<span class="ready-btn ${(night.flags.partnerUsed || blocked) ? 'used' : 'on'}">💑 伴侣顶班 ${blocked ? '停用（出差）' : night.flags.partnerUsed ? '已用' : '×1'}</span>`);
  }
  if (save.setup.identity === 'mom') out.push(`<span class="ready-btn purple ${night.flags.skillUsed ? 'used' : 'on'}">🗓️ 全家日程表 ${night.flags.skillUsed ? '已用' : '×1'}</span>`);
  if (save.setup.identity === 'dad') out.push(`<span class="ready-btn ${night.flags.skillUsed ? 'used' : 'on'}">🔧 先修再说 ${night.flags.skillUsed ? '已用' : '×1'}</span>`);
  if (night.affixes.some(a => a.id === 'community') && !night.flags.communityUsed) out.push(`<span class="ready-btn on">🏘️ 社区互助 ×1</span>`);
  const eq = save.meta.equipped.map(id => ITEMS.find(i => i.id === id)).filter(Boolean);
  if (eq.length) out.push(`<span class="chip">🎒 ${eq.map(i => i.emoji + i.name).join(' · ')}</span>`);
  if (save.setup.identity === 'mom' && night.momForecast) out.push(`<span class="chip purple">🔮 预告：下一波可能出现「${esc(night.momForecast)}」</span>`);
  return out.join('');
}

function roomCellHTML(idx) {
  const roomName = ROOM5[idx];
  const mems = roomMembers(idx);
  const evs = eventsInRoom(idx);
  const ev = evs[0];
  const more = evs.length > 1 ? evs.length - 1 : 0;
  if (mems.length === 0 && !ev) {
    return `<div class="room-cell empty-room">
      <div class="room-head"><span class="room-name">${roomName}</span></div>
      <div class="room-main"><div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:28px;opacity:.5">🏠</div>
        <div class="room-who"><div class="room-member">空房间</div><div class="room-state">今晚很安静</div></div></div>
      <div class="room-calm">没有动静</div></div>`;
  }
  const main = mems[0];
  const e0 = main ? night.E[main.uid] : 50;
  const stg = memberFaceStage(e0);
  const emojis = mems.map(m => MEMBER_TYPES[m.type].emoji).join('');
  const names = mems.map(m => m.name).join('、');
  const faceBox = main
    ? `<div class="room-face">${faceSVG(stg)}</div>`
    : `<div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:28px">🏠</div>`;
  const stateLine = main ? `${MEMBER_STATES[stg]}${ev && ev.overflow ? ' · 已溢出×' + ev.overflow : ''}` : '房屋事件';
  return `<button class="room-cell ${ev ? 'has-event' : ''} ${ev && ev.lv >= 6 ? 'high' : ''}" data-act="open-room" data-room="${idx}">
    <div class="room-head"><span class="room-name">${roomName}</span>${ev ? `<span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>` : ''}</div>
    <div class="room-main">${faceBox}
      <div class="room-who">
        <div class="room-member"><span class="room-emoji">${emojis || '🏠'}</span>${esc(names || '房屋')}</div>
        <div class="room-state">${stateLine}</div>
      </div></div>
    ${ev ? `<div class="room-event"><span class="ev-ico">${eventEmoji(ev)}</span>${esc(ev.def.title)}${more ? ' +' + more : ''}</div>`
         : `<div class="room-calm">平静 · 没有动静</div>`}
  </button>`;
}
function sixthCellHTML() {
  if (save.meta.houseTier < 2) {
    return `<div class="room-cell locked"><div>🔒 第 6 格<br><span class="tiny">换两居后解锁</span></div></div>`;
  }
  const name = save.setup.room6 || '新房间';
  return `<div class="room-cell" style="border-color:rgba(52,224,138,.45)">
    <div class="room-head"><span class="room-name">${esc(name)}</span><span class="lv-badge" style="border-color:rgba(52,224,138,.5);color:#9df5c4">已解锁</span></div>
    <div class="room-main"><div class="room-face" style="display:flex;align-items:center;justify-content:center;font-size:28px">🛏️</div>
      <div class="room-who"><div class="room-member">新房间</div><div class="room-state">对应事件 Lv −1</div></div></div>
    <div class="room-calm">换两居的奖励</div></div>`;
}

function nightHTML() {
  const N = night, w = WAVES[N.wave];
  const ovStg = overallFaceStage(N.H);
  const act = activeEvents();
  const single = save.setup.structure === 'single';
  const dots = WAVES.map((_, i) => `<span class="wave-dot ${i < N.wave ? 'done' : i === N.wave ? 'now' : ''}"></span>`).join('');
  const affixChips = [
    `<span class="chip gold">${N.seasonal.emoji} ${N.seasonal.name}：${esc(N.seasonal.desc)}</span>`,
    ...N.affixes.map(a => `<span class="chip ${a.type === '负面' ? 'red' : a.type === '正面' ? 'green' : 'purple'}">${a.emoji} ${a.name}：${esc(a.desc)}</span>`)
  ].join('');
  const statusRow = statusChips();
  const cells = [0, 1, 2, 3, 4].map(i => roomCellHTML(i)).join('') + sixthCellHTML();

  const logRows = act.map(ev => `<button class="active-row" data-act="open-event" data-iid="${ev.iid}" style="width:100%">
      <span>${eventEmoji(ev)}</span>
      <span class="ar-title">${esc(ev.def.title)}</span>
      <span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>
      ${ev.overflow ? `<span class="ar-over">溢出×${ev.overflow}</span>` : ''}
    </button>`).join('');

  return `<div class="screen night-screen">
    <div class="topbar">
      <div class="topbar-left"><span class="night-no">第 ${N.number} 夜</span><span class="wave-name">W${N.wave + 1} ${w.name} ${w.time}</span></div>
      <div class="row"><div class="wave-dots">${dots}</div><button class="btn btn-ghost btn-small" data-act="show-rules">?</button></div>
    </div>
    <div class="affix-bar">${affixChips}</div>

    <div class="hud">
      <div class="stat h"><div class="st-label">家庭和谐</div><div class="st-val">${N.H > 0 ? '+' : ''}${N.H}</div>
        <div class="st-bar"><i style="width:${clamp((N.H + 100) / 2, 0, 100)}%"></i></div><div class="hud-face">${faceSVG(ovStg)}</div></div>
      <div class="stat b ${N.B >= 85 ? 'danger' : ''}"><div class="st-label">家长血压</div><div class="st-val">${N.B}</div>
        <div class="st-bar"><i style="width:${clamp(N.B, 0, 100)}%"></i></div></div>
      <div class="stat s"><div class="st-label">睡眠时长</div><div class="st-val">${Math.round(N.S)}<small>/${N.Smax}</small></div>
        <div class="st-bar"><i style="width:${clamp(N.S / N.Smax * 100, 0, 100)}%"></i></div></div>
      <div class="stat m"><div class="st-label">家庭预算</div><div class="st-val">¥${Math.round(N.M)}</div>
        <div class="st-bar"><i style="width:${clamp(N.M / N.Mmax * 100, 0, 100)}%"></i></div></div>
    </div>

    <div class="status-row">${statusRow}<span class="paused-hint">⏸ 选动作时局内时间暂停</span></div>

    <div class="grid">${cells}</div>

    <div class="toolbar">
      <button class="btn" data-act="utility-breathe" ${night.flags.breatheWave >= 1 ? 'disabled' : ''}>😮‍💨 深呼吸 <span class="cost">15min · B−10</span></button>
      <button class="btn" data-act="utility-overtime" ${night.flags.overtimeUsed >= 1 ? 'disabled' : ''}>🌙 熬夜加班 <span class="cost">60min · +¥60</span></button>
      ${save.setup.identity === 'mom' ? `<button class="btn" data-act="mom-schedule" ${night.flags.skillUsed ? 'disabled' : ''}>🗓️ 全家日程表 <span class="cost">本波睡眠−30%</span></button>` : ''}
      ${night.affixes.some(a => a.id === 'community') ? `<button class="btn" data-act="community-help" ${night.flags.communityUsed ? 'disabled' : ''}>🏘️ 社区互助 <span class="cost">1 次</span></button>` : ''}
    </div>

    <div class="active-list">
      <div class="active-list-title"><span>本波活跃事件（${act.length}）</span><span class="muted tiny">未处理 → 关灯时溢出</span></div>
      ${logRows || `<div class="muted small" style="padding:6px 2px">暂时没有事件。可以调整状态，或直接关灯进入下一波。</div>`}
    </div>

    <div class="endwave-bar">
      <button class="btn ${act.length ? '' : 'btn-green'}" data-act="end-wave">${N.wave < 3 ? '🌑 关灯 · 进入下一波' : '🌅 天亮 · 结算工资单'}${act.length ? `（还有 ${act.length} 件未处理）` : ''}</button>
    </div>
  </div>`;
}

/* ================= 事件处置面板 ================= */
function computeAction(ev, action) {
  const tags = ev.def.tags;
  const mo = night.affixes.some(a => a.id === 'moon');
  let sleep = action.sleep;
  let budget = action.budget;
  // sleep modifiers
  if (action.id === 'diy' && save.setup.identity === 'dad') sleep = Math.max(15, sleep - 10);
  if (night.flags.scheduleActive && sleep > 0) sleep = Math.ceil(sleep * 0.7);
  if (sleep > 0 && hasEquip('book') && tags.includes('学习')) sleep = Math.max(5, sleep - 15);
  if (sleep > 0 && hasEquip('dishwasher') && (tags.includes('家务') || tags.includes('脏乱'))) sleep = Math.ceil(sleep * 0.5);
  if (sleep > 0 && hasReno('storage') && (tags.includes('家务') || tags.includes('脏乱'))) sleep = Math.ceil(sleep * 0.8);
  if (sleep > 0 && save.meta.car && tags.includes('学习')) sleep = Math.ceil(sleep * 0.7);
  // multipliers
  let mult = (ev.def.boost && ev.def.boost[action.id]) ? ev.def.boost[action.id] : 1;
  if (action.id === 'empathy' && save.setup.identity === 'mom') mult *= 1.2;
  if (action.id === 'diy' && save.setup.identity === 'dad') mult *= 1.2;
  if (action.id === 'prep' && tags.includes('学习')) mult = Math.max(mult, 1.5);
  if (action.id === 'chores' && (tags.includes('家务') || tags.includes('脏乱') || tags.includes('宠物'))) mult = Math.max(mult, 1.3);
  if (action.id === 'money' && (night.actionCounts.money || 0) >= 1) mult *= 0.5;
  let dH = Math.round(action.dH * mult);
  if (mo) dH = Math.round(dH * 1.2);
  let dB = action.dB;
  let dE = Math.round(action.dE * mult);
  if (action.id === 'scold' && ev.memberUid && night.E[ev.memberUid] <= 38) dE -= 6;

  // applicability
  let disabled = false, reason = '';
  if (action.healthOnly && !tags.includes('健康')) { disabled = true; reason = '仅健康类事件适用'; }
  if (action.allnightOnly) {
    const mt = ev.memberUid ? memberByUid(ev.memberUid).type : '';
    if (!(tags.includes('健康') && (mt === 'ELD-O' || mt === 'KID-B'))) { disabled = true; reason = '仅老人70后 / 婴儿的健康事件'; }
  }
  if (!disabled && action.perNight && (night.flags.helpUsed || 0) >= action.perNight && action.id === 'help') { disabled = true; reason = '每夜限 1 次（已用）'; }
  if (!disabled && sleep > night.S) { disabled = true; reason = '睡眠不足'; }
  let overdraft = false;
  if (!disabled && budget > night.M) {
    if (action.id === 'er' && !night.flags.overdraftUsed) { overdraft = true; }
    else { disabled = true; reason = action.id === 'er' ? '预算不足（本夜透支已用）' : '预算不足'; }
  }
  return { sleep, budget, dH, dB, dE, disabled, reason, overdraft, mult };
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

function openEventPanel(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  const isSingle = save.setup.structure === 'single';
  const tags = ev.def.tags;
  const mem = ev.memberUid ? memberByUid(ev.memberUid) : null;
  const mt = mem ? MEMBER_TYPES[mem.type] : null;

  const rows = ACTIONS.filter(a => a.kind === 'event').map(a => {
    const c = computeAction(ev, a);
    const cost = c.overdraft ? `⏱ ${c.sleep}min · 透支` : costText(c.sleep, c.budget);
    const delta = deltaText(c.dH, c.dB, c.dE);
    return `<button class="act-btn" data-act="do-action" data-iid="${iid}" data-action="${a.id}" ${c.disabled ? 'disabled' : ''}>
      <span class="ab-emoji">${a.emoji}</span>
      <div><div class="ab-name">${a.name}${c.mult > 1.001 ? ` <span class="tiny" style="color:var(--gold)">×${Math.round(c.mult * 100) / 100}</span>` : ''}</div>
        <div class="ab-tip">${c.disabled ? '✖ ' + c.reason : a.tip}</div>
        ${delta ? `<div class="ab-delta">${delta}</div>` : ''}</div>
      <div class="ab-cost"><b>${cost}</b></div>
    </button>`;
  }).join('');

  // 特殊：伴侣顶班 / 独当一面
  let special = '';
  if (isSingle) {
    const bCost = 6 + ev.lv;
    const used = night.flags.soloUsed;
    special = `<button class="act-btn special-solo" data-act="solo-top" data-iid="${iid}" ${used ? 'disabled' : ''}>
      <span class="ab-emoji">💪</span>
      <div><div class="ab-name">独当一面（每夜 1 次）</div>
        <div class="ab-tip">${used ? '✖ 今晚已经用过了' : `100% 关闭事件 · 效果为标准 ×80% · <b style="color:#ff9daa">B +${bCost}</b> · 该成员 E −3`}</div>
        <div class="ab-delta">标准：H +${Math.round(ev.def.stdH * 0.8)} · 情绪 +${Math.round(ev.def.stdE * 0.8) - 3} · B +${bCost}</div></div>
      <div class="ab-cost"><b>免费</b><br><span class="tiny muted">用血压扛</span></div>
    </button>`;
  } else {
    const rate = ev.lv <= 2 ? 100 : ev.lv <= 4 ? 85 : ev.lv <= 6 ? 70 : 55;
    const blocked = night.affixes.some(a => a.noPartner);
    const used = night.flags.partnerUsed;
    const why = used ? '✖ 今晚已经用过了' : blocked ? '✖ 词缀「伴侣出差」：今晚不可用' : `不耗睡眠 / 预算 · 成功率 ${rate}% · 成功效果 ×80% · 失败 ×40% 且 E −6 · 当夜收益 ×0.90`;
    special = `<button class="act-btn special" data-act="partner-top" data-iid="${iid}" ${(used || blocked) ? 'disabled' : ''}>
      <span class="ab-emoji">💑</span>
      <div><div class="ab-name">${spouseLabel(save.setup)}顶班（每夜 1 次）</div>
        <div class="ab-tip">${why}</div>
        <div class="ab-delta">成功：H +${Math.round(ev.def.stdH * 0.8)} · 情绪 +${Math.round(ev.def.stdE * 0.8)}</div></div>
      <div class="ab-cost"><b>收益×0.90</b><br><span class="tiny muted">用钱兜底</span></div>
    </button>`;
  }

  // 爸爸主动技
  let dadSkill = '';
  if (save.setup.identity === 'dad') {
    const ok = ev.def.house || tags.includes('物理');
    const used = night.flags.skillUsed;
    dadSkill = `<button class="act-btn special" data-act="dad-skill" data-iid="${iid}" ${(used || !ok) ? 'disabled' : ''}>
      <span class="ab-emoji">🔧</span>
      <div><div class="ab-name">先修再说（爸爸主动技 · 每夜 1 次）</div>
        <div class="ab-tip">${used ? '✖ 今晚已经用过了' : !ok ? '✖ 仅物理 / 房屋类事件可用' : '0 睡眠立即关闭事件 · 该成员 E −5'}</div></div>
      <div class="ab-cost"><b>免费</b></div>
    </button>`;
  }

  const metaChips = [
    `<span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span>`,
    ...tags.map(t => `<span class="chip">${t}</span>`),
    ev.memberUid ? `<span class="chip">${mt.emoji} ${esc(mem.name)} · ${MEMBER_STATES[memberFaceStage(night.E[ev.memberUid])]}</span>` : `<span class="chip">🏠 房屋事件</span>`,
    ev.overflow ? `<span class="chip red">已溢出 ${ev.overflow} 次</span>` : ''
  ].join('');

  openModal(`
    <div class="modal-header">
      <div><div class="modal-title">${eventEmoji(ev)} ${esc(ev.def.title)}</div><div class="ev-meta">${metaChips}</div></div>
      <button class="modal-close" data-act="close-modal">✕</button>
    </div>
    <div class="ev-desc">${esc(ev.def.desc)}</div>
    <div class="act-list">${rows}</div>
    <div class="act-sep">特殊处置（不耗睡眠 / 预算）</div>
    <div class="act-list">${special}${dadSkill}</div>
  `);
}

function openRoom(idx) {
  const evs = eventsInRoom(idx);
  if (evs.length === 1) { openEventPanel(evs[0].iid); return; }
  if (evs.length > 1) {
    const rows = evs.map(ev => `<button class="act-btn" data-act="open-event" data-iid="${ev.iid}">
      <span class="ab-emoji">${eventEmoji(ev)}</span>
      <div><div class="ab-name">${esc(ev.def.title)}</div><div class="ab-tip">${ev.def.tags.join(' / ')}${ev.overflow ? ' · 已溢出×' + ev.overflow : ''}</div></div>
      <span class="lv-badge ${ev.lv >= 6 ? 'lv-high' : ''}">Lv ${ev.lv}</span></button>`).join('');
    openModal(`<div class="modal-header"><div class="modal-title">${ROOM5[idx]} · ${evs.length} 件待处理</div><button class="modal-close" data-act="close-modal">✕</button></div><div class="act-list">${rows}</div>`);
    return;
  }
  // 无事件：给成员状态反馈
  const mems = roomMembers(idx);
  if (!mems.length) { toast(`${ROOM5[idx]}：空房间，安安静静`, 'info'); return; }
  const m = mems[0];
  toast(`${ROOM5[idx]} · ${m.name}：${MEMBER_STATES[memberFaceStage(night.E[m.uid])]}（没有突发事件）`, 'info');
}

/* ================= 夜晚引擎 ================= */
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

function startNight(nightNum) {
  const setup = save.setup, meta = save.meta;
  const seasonal = getSeasonal(nightNum);
  const affixes = rollAffixes(nightNum, setup.structure);
  const af = (key) => affixes.reduce((s, a) => s + (a[key] || 0), 0);

  const hasAffix = (id) => affixes.some(a => a.id === id);
  let Smax = 480 + (setup.structure === 'single' ? 30 : 0);
  if (hasEquip('pillow')) Smax += 60;
  if (hasReno('curtain')) Smax += 20;
  const fat = meta.fatigue || { bMod: 0, eUid: null, eMod: 0 };
  let S = Smax + af('sleepMod');
  let Mmax = (meta.houseTier >= 2 ? 220 : 200) + (setup.structure === 'single' ? 20 : 0) + af('budgetMod');
  Mmax = Math.max(50, Mmax);
  let B = 20 + af('bMod') + (fat.bMod || 0);
  B = clamp(B, 5, 100);
  const E = {};
  setup.members.forEach(m => {
    let e = 50 + af('eMod');
    if (fat && fat.eUid === m.uid) e += (fat.eMod || 0);
    E[m.uid] = clamp(e, 0, 100);
  });

  eidSeq = 0;
  night = {
    number: nightNum, wave: 0, tutorial: nightNum === 1,
    seasonal, affixes,
    H: 10, B, S, Smax, M: Mmax, Mmax, E,
    events: [], usedDefs: new Set(), forcedNext: [], pendingChain: [],
    flags: { partnerUsed: false, soloUsed: false, skillUsed: false, scheduleActive: false,
             breatheWave: 0, overtimeUsed: 0, helpUsed: 0, communityUsed: false, overdraftUsed: false },
    actionCounts: {}, overdraft: 0, logs: [], momForecast: null,
    nextNightE: [], done: false, result: null, lastSummary: null
  };
  startWave();
  screen = 'night';
  persist();
  render();
}

function waveCounts() {
  const n = save.setup.members.length;
  let counts;
  if (night.tutorial) counts = [1, 1, 1, 1];
  else if (n <= 1) counts = [1, 1, 1, 1];
  else if (n === 2) counts = [1, 1, 2, 2];
  else if (n === 3) counts = [2, 1, 2, 1];
  else counts = [2, 1, 2, 2];
  if (night.affixes.some(a => a.fewerEarly)) {
    counts[0] = Math.max(1, counts[0] - 1);
    counts[1] = Math.max(1, counts[1] - 1);
  }
  if (night.seasonal.id === 'summer' && save.setup.members.some(m => m.type === 'KID-C' || m.type === 'KID-T')) counts[1] += 1;
  return counts;
}

function eligibleDefs() {
  const present = new Set(save.setup.members.map(m => m.type));
  return EVENTS.filter(d => !d.chainOnly && (d.house ? night.wave >= 1 : present.has(d.memberType)));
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
  let total = idxs.reduce((s, i) => s + weights[i], 0);
  let r = Math.random() * total;
  for (const i of idxs) { r -= weights[i]; if (r <= 0) return list[i]; }
  return list[idxs[idxs.length - 1]];
}
function pickEventDef() {
  const present = new Set(save.setup.members.map(m => m.type));
  const memberDefs = EVENTS.filter(d => !d.chainOnly && !d.house && present.has(d.memberType));
  const houseDefs = EVENTS.filter(d => !d.chainOnly && d.house);
  const houseCount = night.events.filter(e => e.def.house).length;
  let useHouse = night.wave >= 1 && houseDefs.length > 0 && houseCount < 2 && Math.random() < 0.26;
  if (!memberDefs.length) useHouse = true;
  if (useHouse) return weightedPick(houseDefs);
  return weightedPick(memberDefs);
}

function computeLv(def, memberUid) {
  let lv = randInt(def.lv[0], def.lv[1]);
  lv += WAVE_LV_OFFSET[night.wave];
  lv += Math.floor((night.number - 1) / 4);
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
  if (save.meta.houseTier >= 2) {
    const r6 = save.setup.room6 || '';
    if (r6 === '宠物房' && tags.includes('宠物')) lv -= 1;
    if (r6 === '老人房' && (tags.includes('起夜') || tags.includes('健康'))) lv -= 1;
    if (r6 === '儿童房' && (tags.includes('学习') || (tags.includes('情绪') && !!memberUid))) lv -= 1;
  }
  if (memberUid) {
    const e = night.E[memberUid];
    if (e >= 25 && e <= 38) lv += 1;
    else if (e <= 24) lv += 2;
  }
  return clamp(Math.round(lv), 1, 8);
}

function addEvent(defId, opts) {
  opts = opts || {};
  const def = EVENTS.find(x => x.id === defId);
  if (!def) return null;
  let memberUid = opts.memberUid || null;
  if (!memberUid && def.memberType) {
    const same = save.setup.members.filter(m => m.type === def.memberType);
    if (same.length) {
      const free = same.filter(m => !night.events.some(e => e.status === 'active' && e.memberUid === m.uid));
      const from = free.length ? free : same;
      memberUid = pick(from).uid;
    }
  }
  let roomIdx = 0;
  if (def.house) roomIdx = randInt(0, ROOM5.length - 1);
  else if (memberUid) { const m = memberByUid(memberUid); if (m) roomIdx = m.roomIdx; }
  const lv = opts.lv != null ? clamp(opts.lv, 1, 8) : computeLv(def, memberUid);
  const ev = { iid: 'e' + (++eidSeq), defId: def.id, def, memberUid, roomIdx, lv, overflow: 0, status: 'active' };
  night.events.push(ev);
  if (!def.chainOnly) night.usedDefs.add(def.id);
  return ev;
}

function startWave() {
  const N = night;
  // 重新激活冷处理顺延的事件
  N.events.forEach(e => { if (e.status === 'carry') e.status = 'active'; });
  // 强制插入（家庭危机）
  while (N.forcedNext.length) { const f = N.forcedNext.shift(); addEvent(f.defId, { lv: f.lv, memberUid: f.memberUid }); }
  // 连锁事件
  while (N.pendingChain.length) { const c = N.pendingChain.shift(); addEvent(c.defId, { lv: c.lv, memberUid: c.memberUid }); }

  let active = activeEvents().length;
  const counts = waveCounts();
  let want = Math.max(0, counts[N.wave] - active);
  want = Math.min(want, Math.max(0, 3 - active));
  for (let i = 0; i < want; i++) {
    const def = pickEventDef();
    addEvent(def.id, {});
  }
  N.flags.breatheWave = 0;
  N.flags.scheduleActive = false;
  // 妈妈被动：预告
  if (save.setup.identity === 'mom') {
    const defs = eligibleDefs().filter(d => !night.usedDefs.has(d.id));
    N.momForecast = defs.length ? pick(defs).title : null;
  } else N.momForecast = null;
}

/* ================= 动作结算 ================= */
function floatNum(roomIdx, text, color) {
  const cell = document.querySelector(`[data-room="${roomIdx}"]`);
  const rect = cell ? cell.getBoundingClientRect() : { left: window.innerWidth / 2, top: 300, width: 0, height: 0 };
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
    const v = dH;
    night.H = clamp(night.H + v, -100, 100);
    if (ev) floatNum(ev.roomIdx, 'H ' + signed(v), v >= 0 ? '#34e08a' : '#ff5566');
  }
  if (dB) {
    night.B = clamp(night.B + dB, 0, 100);
    if (ev) floatNum(ev.roomIdx, 'B ' + signed(dB), dB <= 0 ? '#5bb8ff' : '#ff5566');
  }
  if (dE && ev && ev.memberUid) {
    night.E[ev.memberUid] = clamp(night.E[ev.memberUid] + dE, 0, 100);
    floatNum(ev.roomIdx, '情绪 ' + signed(dE), dE >= 0 ? '#ffd43b' : '#ff5566');
  }
}
function logLine(text) { night.logs.push(text); }

function doEventAction(iid, actionId) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  const action = ACTIONS.find(a => a.id === actionId);
  if (!ev || !action) return;
  const c = computeAction(ev, action);
  if (c.disabled) { toast(c.reason || '现在不能这样做', 'bad'); return; }

  // 扣资源
  const sleepBefore = night.S;
  night.S = Math.max(0, night.S - c.sleep);
  if (c.overdraft) {
    // 送医透支：花光剩余预算，记 50 元透支，额外 H -5
    night.M = 0;
    night.flags.overdraftUsed = true;
    night.overdraft = 50;
    night.H = clamp(night.H - 5, -100, 100);
    toast('预算不足，使用了「送医透支」：结算时扣 50 元、和谐 −5', 'bad', 2400);
  } else {
    night.M = Math.max(0, night.M - c.budget);
  }
  if (c.sleep > 0) floatNum(ev.roomIdx, 'S −' + c.sleep + 'm', '#ffd43b');
  if (c.budget > 0 && !c.overdraft) floatNum(ev.roomIdx, '¥ −' + c.budget, '#ff9f1c');

  // 记录次数
  night.actionCounts[actionId] = (night.actionCounts[actionId] || 0) + 1;
  if (action.id === 'help') night.flags.helpUsed = (night.flags.helpUsed || 0) + 1;

  // 应用效果
  applyDeltas(ev, c.dH, c.dB, c.dE);

  // 关闭 / 冷处理
  if (action.id === 'ignore') {
    logLine(`冷处理「${ev.def.title}」：和谐 ${signed(c.dH)}，血压 ${signed(c.dB)}`);
    if (Math.random() < 0.3) {
      ev.status = 'closed';
      toast('冷处理成功：这件事自己消失了', 'info');
    } else if (night.wave < 3) {
      ev.status = 'carry';
      ev.lv = Math.min(8, ev.lv + 1);
      toast('没躲过去：事件顺延到下一波，Lv +1', 'bad');
    } else {
      ev.status = 'closed';
      toast('冷处理到了天亮……', 'info');
    }
  } else {
    ev.status = 'closed';
    logLine(`处理「${ev.def.title}」→ ${action.name}（睡眠 −${c.sleep}min，预算 ${c.budget > 0 ? '−¥' + c.budget : c.budget < 0 ? '+¥' + (-c.budget) : '0'}）`);
  }
  closeModal();
  if (night.H <= -50 || night.B >= 100) { crashAndFinish(); return; }
  render();
}

function usePartnerTop(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.partnerUsed) { toast('今晚已经用过伴侣顶班了', 'bad'); return; }
  if (night.affixes.some(a => a.noPartner)) { toast('「伴侣出差」：今晚没人顶班', 'bad'); return; }
  const rate = ev.lv <= 2 ? 1 : ev.lv <= 4 ? 0.85 : ev.lv <= 6 ? 0.70 : 0.55;
  const ok = Math.random() < rate;
  night.flags.partnerUsed = true;
  const mult = ok ? 0.8 : 0.4;
  let dH = moonH(Math.round(ev.def.stdH * mult));
  let dE = Math.round(ev.def.stdE * mult);
  if (!ok) dE -= 6;
  applyDeltas(ev, dH, 0, dE);
  ev.status = 'closed';
  logLine(`${spouseLabel(save.setup)}顶班「${ev.def.title}」→ ${ok ? '成功' : '翻车'}（收益 ×0.90）`);
  closeModal();
  toast(ok ? `${spouseLabel(save.setup)}出手：成功搞定！今晚收益 ×0.90` : `${spouseLabel(save.setup)}搞砸了……效果打折，今晚收益 ×0.90`, ok ? 'good' : 'bad', 2200);
  if (night.H <= -50 || night.B >= 100) { crashAndFinish(); return; }
  render();
}

function useSoloTop(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.soloUsed) { toast('今晚已经用过独当一面了', 'bad'); return; }
  night.flags.soloUsed = true;
  const bCost = 6 + ev.lv;
  const dH = moonH(Math.round(ev.def.stdH * 0.8));
  const dE = Math.round(ev.def.stdE * 0.8) - 3;
  applyDeltas(ev, dH, bCost, dE);
  ev.status = 'closed';
  logLine(`独当一面「${ev.def.title}」→ 血压 +${bCost}，硬扛成功`);
  closeModal();
  toast(`独当一面：硬扛成功！血压 +${bCost}`, 'info', 2000);
  if (night.H <= -50 || night.B >= 100) { crashAndFinish(); return; }
  render();
}

function useDadSkill(iid) {
  const ev = night.events.find(e => e.iid === iid && e.status === 'active');
  if (!ev) return;
  if (night.flags.skillUsed) { toast('「先修再说」今晚用过了', 'bad'); return; }
  if (!(ev.def.house || ev.def.tags.includes('物理'))) { toast('只能用于物理 / 房屋类事件', 'bad'); return; }
  night.flags.skillUsed = true;
  if (ev.memberUid) night.E[ev.memberUid] = clamp(night.E[ev.memberUid] - 5, 0, 100);
  ev.status = 'closed';
  logLine(`先修再说（爸爸主动技）关闭「${ev.def.title}」`);
  closeModal();
  toast('先修再说：三下五除二，修好了！', 'good');
  render();
}

function doUtility(kind) {
  if (kind === 'breathe') {
    if (night.flags.breatheWave >= 1) { toast('本波次已经深呼吸过了', 'bad'); return; }
    if (night.S < 15) { toast('睡眠不足', 'bad'); return; }
    night.flags.breatheWave = 1;
    night.S -= 15;
    night.B = clamp(night.B - 10, 0, 100);
    logLine('深呼吸 15 分钟：血压 −10');
    toast('深呼吸：血压 −10，睡眠 −15min', 'info');
  } else if (kind === 'overtime') {
    if (night.flags.overtimeUsed >= 1) { toast('今晚已经加过班了', 'bad'); return; }
    if (night.S < 60) { toast('睡眠不足', 'bad'); return; }
    night.flags.overtimeUsed = 1;
    night.S -= 60;
    night.M += 60;
    night.H = clamp(night.H - 2, -100, 100);
    night.B = clamp(night.B + 5, 0, 100);
    logLine('熬夜加班 60 分钟：预算 +60，和谐 −2，血压 +5');
    toast('熬夜加班：预算 +60，血压 +5', 'info');
    if (night.B >= 100) { crashAndFinish(); return; }
  } else if (kind === 'mom-schedule') {
    if (save.setup.identity !== 'mom') return;
    if (night.flags.skillUsed) { toast('「全家日程表」今晚用过了', 'bad'); return; }
    night.flags.skillUsed = true;
    night.flags.scheduleActive = true;
    toast('全家日程表：本波次所有动作睡眠 −30%！', 'good');
    logLine('全家日程表（妈妈主动技）：本波次睡眠消耗 −30%');
  }
  render();
}

function useCommunity() {
  if (night.flags.communityUsed) return;
  night.flags.communityUsed = true;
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

/* ================= 波次结束 / 溢出 ================= */
function confirmEndWave() {
  const act = activeEvents();
  if (!act.length) { proceedEndWave(); return; }
  const lastWave = night.wave === 3;
  const rows = act.map(ev => {
    const nextOv = ev.overflow + 1;
    const idx = Math.min(nextOv, 3);
    const hLoss = [3, 5, 8][idx - 1], bGain = [4, 6, 10][idx - 1];
    return `<div class="small" style="padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.08)">
      <b>${esc(ev.def.title)}</b>（Lv ${ev.lv}）→ 第 ${nextOv} 次溢出：睡眠 −25min、和谐 −${hLoss}、血压 +${bGain}${nextOv === 2 ? '、成员情绪 −15、Lv+2' : nextOv >= 3 ? '、家庭危机！' : '、顺延 Lv+1'}${lastWave ? '；夜末未了额外和谐 −6 / 血压 +6' : ''}
    </div>`;
  }).join('');
  openModal(`<div class="modal-header"><div class="modal-title">关灯前，还有 ${act.length} 件没处理</div><button class="modal-close" data-act="close-modal">✕</button></div>
    <div class="ev-desc">现在进入下一波，未处理的事件会发生「溢出」：</div>
    <div style="margin-top:6px">${rows}</div>
    <div class="modal-footer"><button class="btn btn-ghost" data-act="close-modal">再处理一下</button><button class="btn btn-primary" data-act="confirm-endwave">确认关灯</button></div>`);
}

function applyWaveEnd() {
  const N = night;
  const active = activeEvents();
  const lines = [];
  let sleepPenalty = active.length * 25;

  for (const ev of active) {
    ev.overflow += 1;
    const idx = Math.min(ev.overflow, 3);
    const hLoss = [3, 5, 8][idx - 1], bGain = [4, 6, 10][idx - 1];
    N.H = clamp(N.H + Math.round(hLoss * -1 * (N.affixes.some(a => a.id === 'moon') ? 1.2 : 1)), -100, 100);
    N.B = clamp(N.B + bGain, 0, 100);
    if (ev.overflow === 2 && ev.memberUid) N.E[ev.memberUid] = clamp(N.E[ev.memberUid] - 15, 0, 100);
    if (ev.overflow >= 3) {
      if (ev.memberUid) N.E[ev.memberUid] = Math.min(N.E[ev.memberUid], 10);
      if (N.wave < 3) N.forcedNext.push({ defId: 'chain_crisis', lv: 7 });
      ev.status = 'crisis';
    } else {
      ev.lv = Math.min(8, ev.lv + (ev.overflow === 1 ? 1 : 2));
    }
    if (ev.overflow === 1 && ev.def.chainTo) N.pendingChain.push({ defId: ev.def.chainTo, lv: Math.min(8, ev.lv + 1), memberUid: ev.memberUid });
    lines.push(`${ev.def.title}（Lv${ev.lv}）第${ev.overflow}次溢出：睡眠 −25min · 和谐 −${hLoss} · 血压 +${bGain}` + (ev.overflow === 1 ? ' · 顺延 Lv+1' : ev.overflow === 2 ? ' · 成员情绪 −15 · Lv+2' : ' · 家庭危机！'));
  }

  // 扣睡眠 / 透支
  if (sleepPenalty > 0) {
    if (N.S >= sleepPenalty) {
      N.S -= sleepPenalty;
    } else {
      const D = sleepPenalty - N.S;
      N.S = 0;
      const stages = Math.ceil(D / 30);
      N.B = clamp(N.B + stages * 4, 0, 100);
      save.setup.members.forEach(m => { N.E[m.uid] = clamp(N.E[m.uid] - 2 * stages, 0, 100); });
      lines.push(`强制起夜睡眠不足：透支 ${D} 分钟 → 血压 +${stages * 4}、全员情绪 −${2 * stages}`);
      if (D >= 60) {
        lines.push('透支 ≥ 60 分钟 → 家长宕机！');
        return { lines, crash: true };
      }
    }
  }

  // 夜末未了（W4 结束仍活跃）
  if (N.wave === 3) {
    const left = N.events.filter(e => e.status === 'active' || e.status === 'crisis');
    let cnt = 0;
    for (const ev of left) {
      N.H = clamp(N.H - 6, -100, 100);
      N.B = clamp(N.B + 6, 0, 100);
      if (ev.memberUid && !N.nextNightE.includes(ev.memberUid)) N.nextNightE.push(ev.memberUid);
      ev.status = 'closed';
      cnt++;
    }
    if (cnt) lines.push(`夜末未了 ${cnt} 件：额外和谐 −6 / 件、血压 +6 / 件，下夜相关成员初始情绪 −10`);
  }

  let crash = false;
  if (N.H <= -50 || N.B >= 100) { crash = true; lines.push('和谐 / 血压触底 → 家长宕机！'); }
  return { lines, crash };
}

function proceedEndWave() {
  const N = night;
  closeModal();
  const res = applyWaveEnd();
  N.lastSummary = res.lines;
  if (res.crash) { finishNight(true); return; }
  if (N.wave === 3) { finishNight(false); return; }
  N.wave += 1;
  startWave();
  render();
  showFlipOverlay(res.lines);
}

function showFlipOverlay(lines) {
  const w = WAVES[night.wave];
  const div = document.createElement('div');
  div.className = 'flip-overlay';
  div.innerHTML = `<div class="flip-card">
    <div class="fc-wave">W${night.wave + 1} · ${w.name}</div>
    <div class="fc-time">${w.time}</div>
    <div class="fc-list">${lines.length ? lines.map(l => `<div class="bad">• ${esc(l)}</div>`).join('') : `<div class="good">• 上一波全部处理完毕，安稳翻页。</div>`}
      <div class="good" style="margin-top:4px">• 新一波事件已出现（${activeEvents().length} 件活跃）</div></div>
    <div class="fc-tip">点击任意处继续 · 局内时间已暂停</div>
  </div>`;
  document.body.appendChild(div);
  const close = () => { if (div.parentNode) div.remove(); };
  div.addEventListener('click', close);
  setTimeout(close, 2600);
}

function crashAndFinish() {
  closeModal();
  finishNight(true);
}

/* ================= 结算 ================= */
function nextNightNote(fatigue, S, hasNextE) {
  const parts = [];
  if (fatigue.bMod > 0) parts.push(`下夜初始血压 +${fatigue.bMod}`);
  if (fatigue.bMod < 0) parts.push(`下夜初始血压 ${fatigue.bMod}`);
  if (hasNextE) parts.push('下夜相关成员初始情绪 −10');
  return parts.length ? '下一夜：' + parts.join('；') : '下一夜：没有额外疲劳惩罚。';
}

function finishNight(crash) {
  const N = night;
  N.done = true;
  const setup = save.setup, meta = save.meta;
  let result;
  if (crash) {
    result = {
      crash: true, gradeKey: 'CRASH', stamp: '崩盘', gradeName: '家长宕机',
      raw: { H: N.H, B: N.B, S: Math.round(N.S), M: Math.max(0, Math.round(N.M)), Smax: N.Smax, Mmax: N.Mmax },
      scores: null, total: null, basePay: 40, income: 40,
      breakdown: [], diary: [pick(DIARY.CRASH), `今晚撑到了第 ${N.wave + 1} 波（${WAVES[N.wave].name}）。工资：¥40 的「宕机补贴」。`],
      nextNote: '下一夜：状态清零，重新开始。',
      nightNo: N.number
    };
    meta.fatigue = { bMod: 0, eUid: null, eMod: 0 };
  } else {
    const Hs = clamp((N.H + 80) / 1.6, 0, 100);
    const Ss = clamp(Math.round(N.S / 480 * 100), 0, 100);
    const Bs = clamp(100 - N.B, 0, 100);
    const Ms = clamp(Math.round(N.M / N.Mmax * 100), 0, 100);
    const total = Math.round(0.4 * Hs + 0.3 * Ss + 0.2 * Bs + 0.1 * Ms);
    let gradeKey = 'D';
    if (total >= 90) gradeKey = 'S'; else if (total >= 80) gradeKey = 'A'; else if (total >= 65) gradeKey = 'B'; else if (total >= 50) gradeKey = 'C';
    const base = GRADE_TABLE[gradeKey].pay;
    const houseMult = meta.houseTier >= 2 ? 1.10 : 1.00;
    const carMult = meta.car ? 1.05 : 1.00;
    const sleepCoef = N.S >= 300 ? 1.00 : N.S >= 240 ? 0.85 : 0.70;
    const affixCoef = N.affixes.reduce((m, a) => m * (a.incomeMult || 1), 1);
    const partnerCoef = N.flags.partnerUsed ? 0.90 : 1.00;
    let income = base * houseMult * carMult * sleepCoef * affixCoef * partnerCoef;
    income -= N.overdraft || 0;
    income = Math.max(0, Math.round(income / 10) * 10);

    // 疲劳（下一夜）
    let bMod = N.S < 240 ? 20 : N.S < 300 ? 10 : N.S >= 420 ? -5 : 0;
    let eUid = N.nextNightE.length ? N.nextNightE[0] : null;
    if (N.S < 240 && !eUid && setup.members.length) eUid = pick(setup.members).uid;
    const fatigue = { bMod, eUid, eMod: eUid ? -10 : 0 };
    meta.fatigue = fatigue;

    const diary = [
      pick(DIARY[gradeKey]),
      `今晚睡了 ${fmtSleep(Math.round(N.S))}，预算剩 ¥${Math.round(N.M)}，家庭和谐 ${N.H >= 0 ? '+' : ''}${N.H}，家长血压 ${N.B}。`
    ];
    if (N.logs.length) diary.push('关键时刻：' + N.logs.slice(-2).join('；'));
    result = {
      crash: false, gradeKey, stamp: gradeKey, gradeName: GRADE_TABLE[gradeKey].label,
      raw: { H: N.H, B: N.B, S: Math.round(N.S), M: Math.round(N.M), Smax: N.Smax, Mmax: N.Mmax },
      scores: { H: Math.round(Hs * 10) / 10, S: Ss, B: Bs, M: Ms },
      total, basePay: base,
      breakdown: { houseMult, carMult, sleepCoef, affixCoef, partnerCoef, overdraft: N.overdraft || 0 },
      income, diary,
      nextNote: nextNightNote(fatigue, N.S, !!eUid),
      nightNo: N.number
    };
  }

  meta.money += result.income;
  meta.totalNights += 1;
  if (!result.crash) {
    const order = ['S', 'A', 'B', 'C', 'D'];
    if (meta.bestGrade === '-' || order.indexOf(result.gradeKey) < order.indexOf(meta.bestGrade)) meta.bestGrade = result.gradeKey;
  }
  meta.night = N.number + 1;
  N.result = result;
  persist();
  screen = 'settle';
  render();
}

function settleHTML() {
  const r = night.result;
  const raw = r.raw;
  const gradeKey = r.crash ? 'CRASH' : r.gradeKey;
  const stampClass = r.crash ? 'crash' : '';
  let scoresHtml = '';
  if (r.scores) {
    const rows = [
      { n: '家庭和谐', v: r.scores.H, color: 'var(--green)', extra: 'H ' + (raw.H > 0 ? '+' : '') + raw.H },
      { n: '睡眠得分', v: r.scores.S, color: 'var(--yellow)', extra: Math.round(raw.S) + ' min' },
      { n: '血压得分', v: r.scores.B, color: 'var(--blue)', extra: 'B ' + raw.B },
      { n: '预算得分', v: r.scores.M, color: 'var(--purple)', extra: '¥' + raw.M + '/' + raw.Mmax }
    ];
    scoresHtml = `<div class="score-rows">${rows.map(x => `<div class="score-row">
        <span class="sr-name">${x.n}</span><span class="sr-val">${x.extra}</span>
        <span class="sr-bar"><i style="width:${clamp(x.v, 0, 100)}%;background:${x.color}"></i></span>
        <span class="sr-val" style="width:42px">${Math.round(x.v)} 分</span></div>`).join('')}</div>`;
  } else {
    scoresHtml = `<div class="score-rows">
      <div class="score-row"><span class="sr-name">家庭和谐</span><span class="sr-val">H ${raw.H > 0 ? '+' : ''}${raw.H}</span></div>
      <div class="score-row"><span class="sr-name">家长血压</span><span class="sr-val">B ${raw.B}</span></div>
      <div class="score-row"><span class="sr-name">睡眠时长</span><span class="sr-val">${raw.S} min</span></div>
      <div class="score-row"><span class="sr-name">家庭预算</span><span class="sr-val">¥${raw.M}</span></div></div>`;
  }
  let formulaHtml = '';
  if (!r.crash) {
    const b = r.breakdown;
    formulaHtml = `<div class="pay-formula">
      基础收益 <b>¥${r.basePay}</b>（${r.gradeKey} 档） × 户型 <b>${b.houseMult.toFixed(2)}</b> × 车辆 <b>${b.carMult.toFixed(2)}</b> × 睡眠 <b>${b.sleepCoef.toFixed(2)}</b> × 词缀 <b>${b.affixCoef.toFixed(2)}</b> × 伴侣 <b>${b.partnerCoef.toFixed(2)}</b>${b.overdraft ? ` − 透支 <b>¥${b.overdraft}</b>` : ''} = <b>¥${r.income}</b>
    </div>`;
  } else {
    formulaHtml = `<div class="pay-formula">家长宕机：本夜固定补贴 <b>¥40</b>（不叠加睡眠 / 伴侣惩罚）。</div>`;
  }
  return `<div class="screen settle-screen">
    <div class="settle-head"><div><div class="small muted">第 ${r.nightNo} 夜 · 清晨 06:00</div><h2 style="font-size:21px;font-weight:900">🧾 今日工资单</h2></div>
      <button class="btn btn-ghost btn-small" data-act="show-rules">?</button></div>
    <div class="pay-card">
      <div class="row-between">
        <div><div class="small muted">第 ${r.nightNo} 夜 评级</div><div style="font-size:18px;font-weight:900">${r.gradeName}</div>
          ${r.total != null ? `<div class="muted small">总分 <b style="color:var(--gold);font-size:20px">${r.total}</b> / 100</div>` : `<div class="muted small">崩盘 · 提前收工</div>`}</div>
        <div class="grade-stamp ${stampClass}"><div class="gs-letter">${r.stamp}</div><div class="gs-sub">${r.crash ? '家长宕机' : GRADE_TABLE[r.gradeKey].label}</div></div>
      </div>
      ${scoresHtml}
      ${formulaHtml}
      <div class="total-line"><span class="tl-label">本夜白天收益到账（累加到余额）</span><span class="tl-val">¥${r.income}</span></div>
      <div class="row-between" style="margin-top:6px"><span class="small muted">当前余额</span><span class="small" style="font-weight:800;color:var(--gold)">¥${save.meta.money}</span></div>
      <div class="diary-box">${r.diary.map(l => '📔 ' + esc(l)).join('\n')}</div>
      <div class="next-night-note">${esc(r.nextNote)}</div>
    </div>
    <div class="settle-actions">
      <button class="btn" data-act="share-image">🖼 保存工资单图片</button>
      <button class="btn btn-primary" data-act="to-shop">🛒 去商店 →</button>
    </div>
  </div>`;
}

/* ================= 商店 ================= */
function shopHTML() {
  const meta = save.meta;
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
    if (b.locked) {
      return `<div class="shop-card locked"><div class="sc-top"><span class="sc-name">${b.emoji} ${b.name}</span><span class="sc-price">正式版</span></div>
        <div class="sc-desc">${b.desc}</div><div class="sc-foot"><button class="btn" disabled>正式版开放</button></div></div>`;
    }
    let owned = false, label = '购买 ¥' + b.price;
    if (b.id === 'twoRoom') { owned = meta.houseTier >= 2; label = owned ? '已入住两居' : '换房 ¥' + b.price; }
    if (b.id === 'car') { owned = meta.car; label = owned ? '已有代步车' : '购买 ¥' + b.price; }
    return `<div class="shop-card ${owned ? 'owned' : ''}">
      <div class="sc-top"><span class="sc-name">${b.emoji} ${b.name}</span><span class="sc-price">${owned ? '已拥有' : '¥' + b.price}</span></div>
      <div class="sc-desc">${b.desc}</div>
      <div class="sc-foot">${owned ? `<span class="tiny" style="color:#9df5c4">✓ 已拥有</span>` : `<button class="btn btn-primary" data-act="buy-big" data-id="${b.id}" ${meta.money < b.price ? 'disabled' : ''}>${label}</button>`}</div></div>`;
  }).join('');

  const eqNames = meta.equipped.map(id => { const it = ITEMS.find(i => i.id === id); return it ? it.emoji + it.name : ''; }).join(' · ') || '（未携带，点道具卡「携带」）';

  return `<div class="screen shop-screen">
    <div class="shop-head"><div><div class="small muted">第 ${meta.night} 夜前 · 家庭账本</div><h2 style="font-size:21px;font-weight:900">🛒 商店 · 改造这个家</h2></div><div class="wallet">¥${meta.money}</div></div>
    <div class="equipped-bar">🎒 携带槽 ${meta.equipped.length}/${slots}：${eqNames}</div>
    <div class="section-title">🧸 道具（永久，携带生效）</div>
    <div class="shop-grid">${itemsHtml}</div>
    <div class="section-title">🏠 家装改造（一次购买，永久生效）</div>
    <div class="shop-grid">${renosHtml}</div>
    <div class="section-title">🏡 大件 / 房车（5→8 格）</div>
    <div class="shop-grid">${bigsHtml}</div>
    <div class="shop-note">Demo 体验加速数值：道具 / 改装 / 房车价格约为正式案的 1/5–1/6；正式版数值见可行性分析 v3.1。两居解锁第 6 格（${esc(save.setup.room6 || '新房间')}），两居·大 / 三居在正式版开放。</div>
    <div class="shop-bottom"><button class="btn btn-primary" data-act="next-night">🌙 开始第 ${meta.night} 夜 →</button></div>
  </div>`;
}

/* ================= 弹层 / Toast ================= */
function openModal(html) {
  const root = modalRoot();
  root.innerHTML = `<div class="modal-mask" data-act="close-modal"></div><div class="modal-sheet" role="dialog" aria-modal="true">${html}</div>`;
  root.classList.add('open');
}
function closeModal() {
  const root = modalRoot();
  root.classList.remove('open');
  root.innerHTML = '';
}
function toast(msg, type, ms) {
  const root = toastRoot();
  const el = document.createElement('div');
  el.className = 'toast ' + (type || 'info');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.remove(); }, ms || 1900);
}

function openRules() {
  openModal(`<div class="modal-header"><div class="modal-title">📖 玩法说明</div><button class="modal-close" data-act="close-modal">✕</button></div>
    <div class="rules">
      <h4>一句话</h4>
      <div>白天挣钱养家，夜里值班守家。用 <span class="k">家长睡眠</span> 和 <span class="k">家庭预算</span> 处理各个房间的突发状况，天亮结算 <span class="k">四指标</span> 换工资。</div>
      <h4>四指标</h4>
      <ul>
        <li><span class="k">家庭和谐 H</span>（−100~+100，初 +10）：≤ −50 当夜崩盘。</li>
        <li><span class="k">家长血压 B</span>（0–100，初 20）：≥ 100 当夜崩盘；≥ 85 每波次末 +2。</li>
        <li><span class="k">睡眠 S</span>（每夜 480 min，单身 +30）：每个动作扣 15–120 min；未处理事件强制起夜 25 min / 件。</li>
        <li><span class="k">家庭预算 M</span>（每夜 200 元起，单身 +20）：花钱动作扣预算；不结转。</li>
      </ul>
      <h4>一局流程</h4>
      <ul>
        <li>一夜 = 4 波次（入夜 / 深夜 / 凌晨 / 黎明）。<span class="k">读牌、选动作时局内时间暂停</span>，没有实时倒计时。</li>
        <li>点击有事件的房间 → 选处置动作（扣睡眠 / 预算，影响 H / B / 成员情绪）。</li>
        <li>点「关灯 · 进入下一波」时，未处理事件<span class="k">溢出</span>：强制起夜 25min/件、和谐 −3、血压 +4、顺延 Lv+1；二次溢出更痛、三次触发「家庭危机」。</li>
      </ul>
      <h4>评分 → 工资</h4>
      <div>总分 = 0.40×H分 + 0.30×S分 + 0.20×B分 + 0.10×M分；S≥90 / A 80–89 / B 65–79 / C 50–64 / D&lt;50。<br>
      工资 = 基础（S 600 / A 450 / B 320 / C 180 / D 80）× 户型 × 车辆 × 睡眠系数（<300 为 0.85，<240 为 0.70）× 词缀 × 伴侣系数（用顶班 ×0.90）− 透支。</div>
      <h4>家庭结构</h4>
      <ul>
        <li><span class="k">有伴侣</span>：每夜 1 次「伴侣顶班」：不耗睡眠预算，成功率按 Lv 100/85/70/55%，当夜收益 ×0.90。</li>
        <li><span class="k">单身家长</span>：「一人户」睡眠 +30 min、预算 +20；每夜 1 次「独当一面」：100% 关闭，血压 +6+Lv、该成员情绪 −3。</li>
      </ul>
      <h4>元进程</h4>
      <div>工资买道具（可携带，2→3 槽）、家装改造、换两居（5→6 格，预算 220、收益 ×1.10）、代步车（收益 ×1.05）。</div>
      <h4>Demo 说明</h4>
      <div class="muted">Demo 体验加速数值（道具 / 房车约正式案 1/5–1/6 价）；全套规则见《设计可行性分析 v3.1》。美术参考 B 站「扎啤医院」系列，全部自绘；剧情虚构，不构成医疗 / 育儿建议。</div>
    </div>`);
}

/* ================= 分享图（Canvas） ================= */
function makeShareImage() {
  const r = night.result;
  const c = document.getElementById('share-canvas');
  if (!c) return;
  const ctx = c.getContext('2d');
  const W = 720, H = 960;
  const grd = ctx.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, '#101b37'); grd.addColorStop(1, '#0a0f1f');
  ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
  // decorative border
  ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 4; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.font = '900 56px "Microsoft YaHei", sans-serif';
  ctx.fillText('扎啤家庭', 54, 106);
  ctx.fillStyle = '#cfe0ff'; ctx.font = '700 24px "Microsoft YaHei", sans-serif';
  ctx.fillText('假如你是今天的爸爸 / 妈妈', 56, 144);
  ctx.fillStyle = '#93a4cc'; ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText(`第 ${r.nightNo} 夜 · 今日工资单`, 56, 196);

  // grade circle
  ctx.beginPath(); ctx.arc(576, 118, 66, 0, Math.PI * 2);
  ctx.strokeStyle = r.crash ? '#ff5566' : '#ffd166'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = r.crash ? '#ff5566' : '#ffd166'; ctx.textAlign = 'center'; ctx.font = '900 70px "Microsoft YaHei", sans-serif';
  ctx.fillText(r.crash ? '崩' : r.stamp, 576, 130);
  ctx.font = '700 18px "Microsoft YaHei", sans-serif';
  ctx.fillText(r.gradeName, 576, 164);
  ctx.textAlign = 'left';

  // stats bars
  let y = 250;
  if (r.scores) {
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
  } else {
    ctx.fillStyle = '#ff8d9a'; ctx.font = '900 40px "Microsoft YaHei", sans-serif';
    ctx.fillText('家长宕机 · 提前收工', 60, y + 10); y += 80;
  }
  ctx.fillStyle = '#9df5c4'; ctx.font = '900 46px "Microsoft YaHei", sans-serif';
  ctx.fillText(`今日到账 ¥${r.income}`, 60, y + 20); y += 64;

  // diary（按实际字宽换行，最多 6 行，超出加省略号）
  ctx.font = '21px "Microsoft YaHei", sans-serif';
  const diaryText = r.diary.slice(0, 3).join('  ');
  const dLines = wrapCanvasText(ctx, diaryText, W - 104 - 40);
  const shown = dLines.slice(0, 6);
  if (dLines.length > 6 && shown.length) shown[shown.length - 1] = shown[shown.length - 1].slice(0, -1) + '…';
  const boxH = 26 + shown.length * 30 + 12;
  ctx.fillStyle = 'rgba(255,255,255,.06)'; roundRect(ctx, 52, y, W - 104, boxH, 18); ctx.fill();
  ctx.fillStyle = '#dbe6ff';
  shown.forEach((ln, i) => ctx.fillText(ln, 72, y + 36 + i * 30));
  y += boxH + 36;

  ctx.fillStyle = '#93a4cc'; ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText('用 8 小时睡眠和 200 块预算，接住每个房间的突发状况。', 56, Math.min(y + 6, H - 78));
  ctx.fillStyle = '#64739b'; ctx.font = '18px "Microsoft YaHei", sans-serif';
  ctx.fillText('扎啤家庭 Demo v0.1 · 美术参考「扎啤医院」系列 · 虚构剧情', 56, H - 46);

  const url = c.toDataURL('image/png');
  openModal(`<div class="modal-header"><div class="modal-title">🖼 工资单分享图</div><button class="modal-close" data-act="close-modal">✕</button></div>
    <div style="text-align:center"><img src="${url}" alt="工资单分享图" style="width:100%;border-radius:12px;border:1px solid var(--line)"/>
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
  if (id === 'twoRoom') {
    if (meta.houseTier >= 2) return;
    if (meta.money < 2500) { toast('余额不足（需要 ¥2500）', 'bad'); return; }
    meta.money -= 2500; meta.houseTier = 2;
    persist(); render();
    toast(`换房成功！第 6 格解锁：${save.setup.room6}（预算 220 / 收益 ×1.10 / 携带槽 2→3）`, 'good', 2600);
  } else if (id === 'car') {
    if (meta.car) return;
    if (meta.money < 1800) { toast('余额不足（需要 ¥1800）', 'bad'); return; }
    meta.money -= 1800; meta.car = true;
    persist(); render(); toast('喜提代步车：收益 ×1.05，学习 / 上学类动作睡眠 −30%', 'good', 2400);
  }
}

/* ================= 开局 / 主流程 ================= */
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
  save = null;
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
    case 'continue': continueRun(); break;
    case 'reset-save':
      openModal(`<div class="modal-header"><div class="modal-title">重置存档？</div><button class="modal-close" data-act="close-modal">✕</button></div>
        <div class="ev-desc">会清空当前家庭、余额与全部道具。此操作不可撤回。</div>
        <div class="modal-footer"><button class="btn btn-ghost" data-act="close-modal">取消</button><button class="btn btn-danger" data-act="confirm-reset">确认重置</button></div>`);
      break;
    case 'confirm-reset': localStorage.removeItem(SAVE_KEY); save = null; closeModal(); screen = 'title'; render(); toast('存档已重置', 'info'); break;
    case 'show-rules': openRules(); break;
    case 'back-title': screen = 'title'; render(); break;
    // 设置
    case 'pick-identity': draft.identity = el.dataset.v; render(); break;
    case 'pick-structure': draft.structure = el.dataset.v; render(); break;
    case 'pick-template': draft.templateId = el.dataset.v; render(); break;
    case 'custom-inc': {
      const t = el.dataset.type; const cap = MEMBER_TYPES[t].cap;
      if (customCount(t) >= cap) { toast('该类成员已达上限', 'bad'); break; }
      if (customTotal() >= 6) { toast('最多 6 位成员', 'bad'); break; }
      draft.custom[t] = customCount(t) + 1; render(); break;
    }
    case 'custom-dec': { const t = el.dataset.type; draft.custom[t] = Math.max(0, customCount(t) - 1); render(); break; }
    case 'start-run': beginRun(); break;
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
    case 'end-wave': confirmEndWave(); break;
    case 'confirm-endwave': closeModal(); proceedEndWave(); break;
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
