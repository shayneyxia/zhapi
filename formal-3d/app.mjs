import * as THREE from 'three';
import {
  buildLivingRoom, buildPlayer, buildDog, buildSofa,
  SOFA_SLOTS, ROOM_BOUNDS,
} from './models.mjs';

/* ============================================================
   扎啤家庭 · 正式版 3D 最小闭环原型
   玩家 + 客厅场景 + 可摆放沙发 + 家庭成员柴犬
   最小闭环：事件发生 → 玩家走到沙发旁 → 选择动作 → 事件解决
   ============================================================ */

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

const refs = {
  canvas: $('scene-canvas'),
  statH: $('stat-h'), statS: $('stat-s'), statB: $('stat-b'), statM: $('stat-m'),
  valH: $('val-h'), barH: $('bar-h'), noteH: $('note-h'),
  valS: $('val-s'), denS: $('den-s'), barS: $('bar-s'), noteS: $('note-s'),
  valB: $('val-b'), barB: $('bar-b'), noteB: $('note-b'),
  valM: $('val-m'), denM: $('den-m'), barM: $('bar-m'), noteM: $('note-m'),
  chipPhase: $('chip-phase'), chipSofa: $('chip-sofa'), chipDog: $('chip-dog'),
  eventCard: $('event-card'), ecTimer: $('ec-timer'), ecSteps: $('ec-steps'),
  ecPips: $('ec-pips'), ecTimerBar: $('ec-timer-bar'), ecSub: $('ec-sub'), btnGo: $('btn-go'),
  actionPanel: $('action-panel'), panelTitle: $('panel-title'), panelRemain: $('panel-remain'),
  panelPips: $('panel-pips'), actionGrid: $('action-grid'), btnLeave: $('btn-leave'),
  placeBar: $('place-bar'), slotButtons: $('slot-buttons'), btnPlaceDone: $('btn-place-done'),
  sofaAngle: $('sofa-angle'), btnRotLeft: $('btn-rot-left'), btnRotRight: $('btn-rot-right'),
  successModal: $('success-modal'), successStats: $('success-stats'),
  btnAgain: $('btn-again'), btnSuccessPlace: $('btn-success-place'),
  btnTrigger: $('btn-trigger'), btnPlace: $('btn-place'), btnReset: $('btn-reset'),
  hintBar: $('hint-bar'), toast: $('toast'), loading: $('loading-cover'),
  labels: {
    player: $('lbl-player'), dog: $('lbl-dog'), sofa: $('lbl-sofa'), event: $('lbl-event'),
    pads: {
      window: $('lbl-pad-window'), wall: $('lbl-pad-wall'), center: $('lbl-pad-center'), door: $('lbl-pad-door'),
    },
  },
};

/* ---------------- 状态 ---------------- */
const initialState = () => ({
  H: 10, B: 90, S: 480, Smax: 480, M: 160, Mmax: 160, E: 50,
  event: null, eventStats: { actions: 0, sleep: 0, budget: 0 },
  panelOpen: false, placement: false, successOpen: false, resolved: false,
  pendingInteract: false, happyT: 0,
  sofaKey: 'wall', sofaLabel: SOFA_SLOTS.wall.name, sofaAngleDeg: 0, sofaRotated: false,
  threatTarget: 0,
  lastAction: null,
});
const state = initialState();
let hotSmooth = 0;
let playerTarget = null;
let playerRoute = [];
let moveRingT = 0;
let gesture = { type: null, t: 0, dur: 0 };
let dogHome = new THREE.Vector3(0.9, 0, 1.4);
let dogPhase = 0;
let walkPhase = 0;
let sofaTween = null;
let toastTimer = null;
let autoTriggerTimer = null;
let clock = 0;

/* ---------------- 动作表（原型用基础值） ---------------- */
const ACTIONS = {
  empathy: { id: 'empathy', name: '共情倾听', emoji: '👂', sleep: 20, budget: 0, dH: 8, dB: -3, dE: 15, desc: '蹲下来安抚柴犬，让它先松口', tag: '推进 1 步' },
  diy: { id: 'diy', name: '亲自下场', emoji: '🛠️', sleep: 30, budget: 12, dH: 12, dB: 8, dE: 8, desc: '拿玩具把狗引开，顺手补好沙发破口', tag: '推进 1 步' },
  scold: { id: 'scold', name: '严厉批评', emoji: '💢', sleep: 8, budget: 0, dH: -10, dB: 7, dE: -15, desc: '立刻关闭整件事件（无视剩余步数）', tag: '直接解决' },
  ignore: { id: 'ignore', name: '冷处理', emoji: '🙈', sleep: 0, budget: 0, dH: -4, dB: 3, dE: -8, desc: '0 消耗兜底：30% 概率事件直接消失，否则推进 1 步', tag: '0 消耗' },
};
const ACTION_ORDER = ['empathy', 'diy', 'scold', 'ignore'];

function canAfford(a) {
  if (a.sleep > state.S) return false;
  if (a.budget > state.M) return false;
  return true;
}
function dogStateName(E) {
  if (E >= 50) return '平静';
  if (E >= 39) return '委屈';
  if (E >= 25) return '炸毛';
  if (E >= 10) return '冷战';
  return '暴走';
}

/* ---------------- 渲染器 / 场景 / 相机 ---------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: refs.canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  refs.loading['innerHTML'] = '<div class="loader-face">😵</div><div>WebGL 初始化失败：' + String(err && err.message || err) + '</div>';
  throw err;
}
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0c1629);
scene.fog = new THREE.Fog(0x0c1629, 28, 46);

const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
function layoutCamera() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = aspect < 0.9 ? 42 : 36;
  const target = new THREE.Vector3(0, 0.82, -0.15);
  const dir = new THREE.Vector3(0.57, 0.67, 0.86).normalize();
  const radius = 5.0;
  const tan = Math.tan(camera.fov * Math.PI / 360);
  const distH = (radius / (tan * aspect)) * 1.02;
  const distV = (radius / tan) * 1.0;
  const dist = Math.max(distH, distV, 16.2);
  camera.position.copy(target).addScaledVector(dir, dist);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(w, h, false);
}
layoutCamera();
window.addEventListener('resize', layoutCamera);

/* ---------------- 灯光（日常暖光 ↔ 事件高压伪人态冷绿光） ---------------- */
const WARM_SKY = new THREE.Color(0xffead4), HOT_SKY = new THREE.Color(0xb9f1df);
const WARM_GROUND = new THREE.Color(0x8c6b56), HOT_GROUND = new THREE.Color(0x34506a);
const WARM_KEY = new THREE.Color(0xffe2bd), HOT_KEY = new THREE.Color(0xc4f5e3);
const WARM_FILL = new THREE.Color(0xb7d2ff), HOT_FILL = new THREE.Color(0x79e1c8);
const WARM_LAMP = new THREE.Color(0xffc27d), HOT_LAMP = new THREE.Color(0x8ceccb);
const WARM_SHADE = new THREE.Color(0xffe0a8), HOT_SHADE = new THREE.Color(0xb9ffe8);

const hemi = new THREE.HemisphereLight(WARM_SKY, WARM_GROUND, 1.15);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(WARM_KEY, 2.35);
keyLight.position.set(4.5, 9, 6.5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.left = -8; keyLight.shadow.camera.right = 8;
keyLight.shadow.camera.top = 8; keyLight.shadow.camera.bottom = -8;
keyLight.shadow.camera.near = 0.5; keyLight.shadow.camera.far = 30;
keyLight.shadow.bias = -0.0004;
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(WARM_FILL, 0.55);
fillLight.position.set(-6, 4.5, -2);
scene.add(fillLight);
const hotLight = new THREE.PointLight(0x7ff0d0, 0, 12, 2);
hotLight.position.set(0.4, 3.9, 0.7);
scene.add(hotLight);

// 场景外圈暗色台面，让玩具屋有落点
const backdrop = new THREE.Mesh(
  new THREE.CircleGeometry(26, 48),
  new THREE.MeshStandardMaterial({ color: 0x0d1a31, roughness: .95 }),
);
backdrop.rotation.x = -Math.PI / 2; backdrop.position.y = -0.24; backdrop.receiveShadow = true; scene.add(backdrop);

/* ---------------- 模型 ---------------- */
const room = buildLivingRoom(THREE);
scene.add(room.group);
room.floor.userData.click = { type: 'floor' };

const sofa = buildSofa(THREE);
sofa.userData.click = { type: 'sofa' };
scene.add(sofa);
const cushions = sofa.userData.cushions;
const fluff = sofa.userData.fluff;

const player = buildPlayer(THREE);
scene.add(player);
player.position.set(-2.25, 0, 0.75);
player.rotation.y = 0.35;

const dog = buildDog(THREE);
dog.userData.click = { type: 'dog' };
scene.add(dog);

function applySofaSlotInitial(key) {
  const slot = SOFA_SLOTS[key] || SOFA_SLOTS.wall;
  sofa.position.set(slot.position[0], slot.position[1], slot.position[2]);
  sofa.rotation.y = slot.rotation;
  sofa.updateMatrixWorld(true);
}
applySofaSlotInitial('wall');

function sofaPoint(lx, ly, lz) {
  sofa.updateMatrixWorld(true);
  return sofa.localToWorld(new THREE.Vector3(lx, ly, lz));
}

/* 沙发旋转与站位：沙发可每次转 45°，站位要跟着朝向自动选在房间内可站立的一侧 */
function normDeg(d) {
  return (((Math.round(d / 45) * 45) % 360) + 360) % 360;
}
function sofaExtents(rotRad) {
  const c = Math.abs(Math.cos(rotRad)), s = Math.abs(Math.sin(rotRad));
  return { hx: 1.36 * c + 0.50 * s, hz: 1.36 * s + 0.50 * c };
}
function clampSofaCenter(x, z, rotRad) {
  const { hx, hz } = sofaExtents(rotRad);
  const minX = -4.1 + hx + 0.06, maxX = 4.14 - hx - 0.06;
  const minZ = -3.0 + hz + 0.06, maxZ = 3.08 - hz - 0.06;
  return {
    x: clamp(x, Math.min(minX, maxX), Math.max(minX, maxX)),
    z: clamp(z, Math.min(minZ, maxZ), Math.max(minZ, maxZ)),
  };
}
const WALK_SPOT = {
  minX: ROOM_BOUNDS.minX + 0.42, maxX: ROOM_BOUNDS.maxX - 0.42,
  minZ: ROOM_BOUNDS.minZ + 0.42, maxZ: ROOM_BOUNDS.maxZ - 0.42,
};
function localSpotInRoom(lx, lz, player) {
  const p = sofaPoint(lx, 0, lz);
  if (p.x < WALK_SPOT.minX || p.x > WALK_SPOT.maxX || p.z < WALK_SPOT.minZ || p.z > WALK_SPOT.maxZ) return null;
  if (player) {
    if (Math.abs(lx) < 1.68 && Math.abs(lz) < 0.78) return null;
  } else if (Math.abs(lx) < 1.40 && Math.abs(lz) < 0.52) return null;
  return p;
}
function pickSofaSpot(candidates, opts = {}) {
  const { player = false, avoid = null, minDist = 0.78 } = opts;
  const pick = (avoidPoint) => {
    for (const [lx, lz] of candidates) {
      const p = localSpotInRoom(lx, lz, player);
      if (!p) continue;
      if (avoidPoint && Math.hypot(p.x - avoidPoint.x, p.z - avoidPoint.z) < minDist) continue;
      return p;
    }
    return null;
  };
  let p = pick(avoid);
  if (!p && avoid) p = pick(null);
  if (p) return p;
  // 极端角落兜底：选一个能站/能捣乱的候选并夹到可行走范围
  for (const [lx, lz] of candidates) {
    if (player && Math.abs(lx) < 1.68 && Math.abs(lz) < 0.78) continue;
    if (!player && Math.abs(lx) < 1.40 && Math.abs(lz) < 0.52) continue;
    return clampToRoom(sofaPoint(lx, 0, lz));
  }
  return clampToRoom(sofaPoint(0, 0, 1.2));
}
const DOG_EVENT_SPOTS = [
  [0.55, 1.02], [-0.55, 1.02], [0, 1.08],
  [1.68, 0.24], [-1.68, 0.24], [1.68, -0.3], [-1.68, -0.3],
  [0.55, -1.02], [-0.55, -1.02],
];
const PLAYER_STAND_SPOTS = [
  [-0.85, 1.18], [0.85, 1.18],
  [-1.82, 0.28], [1.82, 0.28], [-1.82, -0.3], [1.82, -0.3],
  [-0.85, -1.12], [0.85, -1.12],
];
const DOG_IDLE_SPOTS = [
  [-0.25, 1.48], [0.25, 1.48],
  [-1.68, 0.2], [1.68, 0.2],
  [-0.25, -1.0], [0.25, -1.0],
];
function getDogEventPos() { return pickSofaSpot(DOG_EVENT_SPOTS, { player: false }); }
function getDogChewLookPos() { return sofaPoint(0.38, 0.42, -0.25); }
function getPlayerStandPos() {
  return pickSofaSpot(PLAYER_STAND_SPOTS, { player: true, avoid: getDogEventPos(), minDist: 0.8 });
}
function getDogIdlePos() { return pickSofaSpot(DOG_IDLE_SPOTS, { player: false }); }

dogHome.copy(getDogIdlePos());
dog.position.copy(dogHome);
dog.rotation.y = 0.25;

/* ---------------- 地面摆放点 / 移动指示环 ---------------- */
const padGroups = [];
for (const slot of Object.values(SOFA_SLOTS)) {
  const g = new THREE.Group();
  g.position.set(slot.position[0], 0.032, slot.position[2]);
  g.userData.click = { type: 'pad', slot: slot.key };
  const discMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .16, depthWrite: false });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(.62, 36), discMat);
  disc.rotation.x = -Math.PI / 2; g.add(disc);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.56, .66, 44), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = .006; g.add(ring);
  const inner = new THREE.Mesh(new THREE.RingGeometry(.18, .25, 24), new THREE.MeshBasicMaterial({ color: 0xfff0bd, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false }));
  inner.rotation.x = -Math.PI / 2; inner.position.y = .008; g.add(inner);
  g.visible = false;
  scene.add(g);
  padGroups.push({ key: slot.key, group: g, disc, ring, inner, discMat, ringMat, innerMat: inner.material });
}

const moveRing = new THREE.Group();
moveRing.position.y = .035; moveRing.visible = false;
const moveRingMat = new THREE.MeshBasicMaterial({ color: 0x8ef7d6, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false });
const moveRingMesh = new THREE.Mesh(new THREE.RingGeometry(.16, .23, 28), moveRingMat);
moveRingMesh.rotation.x = -Math.PI / 2; moveRing.add(moveRingMesh);
const moveDotMat = new THREE.MeshBasicMaterial({ color: 0xd9fff5, transparent: true, opacity: .65, depthWrite: false });
const moveDot = new THREE.Mesh(new THREE.CircleGeometry(.05, 16), moveDotMat);
moveDot.rotation.x = -Math.PI / 2; moveDot.position.y = .002; moveRing.add(moveDot);
scene.add(moveRing);

/* ---------------- 工具：房间边界 / 沙发碰撞 ---------------- */
function clampToRoom(v) {
  v.x = clamp(v.x, ROOM_BOUNDS.minX + 0.38, ROOM_BOUNDS.maxX - 0.38);
  v.z = clamp(v.z, ROOM_BOUNDS.minZ + 0.38, ROOM_BOUNDS.maxZ - 0.38);
  return v;
}
function pushOutOfSofa(pos) {
  sofa.updateMatrixWorld(true);
  const local = sofa.worldToLocal(pos.clone());
  const hx = 1.34 + 0.26, hz = 0.44 + 0.26;
  if (Math.abs(local.x) < hx && Math.abs(local.z) < hz) {
    const dx = hx - Math.abs(local.x);
    const dz = hz - Math.abs(local.z);
    if (dz <= dx) local.z = (local.z >= 0 ? 1 : -1) * hz;
    else local.x = (local.x >= 0 ? 1 : -1) * hx;
    return sofa.localToWorld(local);
  }
  return pos;
}
function avoidSofaPoint(p) {
  let q = clampToRoom(p.clone());
  q.y = 0;
  for (let i = 0; i < 3; i++) {
    const pushed = pushOutOfSofa(q);
    pushed.y = 0;
    clampToRoom(pushed);
    if (pushed.distanceToSquared(q) < 1e-6) break;
    q = pushed;
  }
  // 若因房间边界仍卡在沙发碰撞盒内，沿沙发局部坐标滑到边界外
  sofa.updateMatrixWorld(true);
  let local = sofa.worldToLocal(q.clone());
  const hx = 1.62, hz = 0.72;
  if (Math.abs(local.x) < hx && Math.abs(local.z) < hz) {
    local.z = local.z >= 0 ? hz + 0.04 : -hz - 0.04;
    let world = clampToRoom(sofa.localToWorld(local));
    local = sofa.worldToLocal(world.clone());
    if (Math.abs(local.x) < hx && Math.abs(local.z) < hz) {
      local.x = local.x >= 0 ? hx + 0.04 : -hx - 0.04;
      world = clampToRoom(sofa.localToWorld(local));
    }
    q = world; q.y = 0;
  }
  return clampToRoom(q);
}
function segmentHitsRect(a, b, minX, maxX, minZ, maxZ) {
  const dx = b.x - a.x, dz = b.z - a.z;
  let t0 = 0, t1 = 1;
  for (const [p, d, mn, mx] of [[a.x, dx, minX, maxX], [a.z, dz, minZ, maxZ]]) {
    if (Math.abs(d) < 1e-6) {
      if (p < mn || p > mx) return false;
    } else {
      let ta = (mn - p) / d, tb = (mx - p) / d;
      if (ta > tb) { const tmp = ta; ta = tb; tb = tmp; }
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) return false;
    }
  }
  return t0 <= t1;
}
// 玩家从起点到终点的绕行路线：若直线穿过沙发，就用 4 个外扩角点做可见性最短路
function buildPlayerRoute(start, end) {
  sofa.updateMatrixWorld(true);
  const s = sofa.worldToLocal(pushOutOfSofa(start.clone()));
  const e = sofa.worldToLocal(end.clone());
  const hx = 1.34 + 0.30, hz = 0.44 + 0.30;
  if (!segmentHitsRect(s, e, -hx, hx, -hz, hz)) return [end.clone()];
  const margin = 0.24;
  const nodes = [
    { x: s.x, z: s.z },
    { x: e.x, z: e.z },
    { x: -(hx + margin), z: -(hz + margin) },
    { x: hx + margin, z: -(hz + margin) },
    { x: hx + margin, z: hz + margin },
    { x: -(hx + margin), z: hz + margin },
  ];
  const n = nodes.length;
  const dist = new Array(n).fill(Infinity);
  const prev = new Array(n).fill(-1);
  const used = new Array(n).fill(false);
  dist[0] = 0;
  for (let iter = 0; iter < n; iter++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!used[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || !Number.isFinite(dist[u])) break;
    used[u] = true;
    for (let v = 0; v < n; v++) {
      if (used[v] || v === u) continue;
      if (segmentHitsRect(nodes[u], nodes[v], -hx, hx, -hz, hz)) continue;
      const w = Math.hypot(nodes[u].x - nodes[v].x, nodes[u].z - nodes[v].z);
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  if (!Number.isFinite(dist[1])) return [end.clone()];
  const idxs = [];
  let cur = 1;
  while (cur !== -1 && idxs.length < 24) { idxs.push(cur); cur = prev[cur]; }
  idxs.reverse();
  const route = [];
  for (let i = 1; i < idxs.length; i++) {
    const nd = nodes[idxs[i]];
    let wp = sofa.localToWorld(new THREE.Vector3(nd.x, 0, nd.z));
    wp.y = 0;
    wp = clampToRoom(wp);
    route.push(wp);
  }
  if (!route.length) route.push(end.clone());
  route[route.length - 1].copy(end);
  return route;
}

/* ---------------- UI：HUD / Toast / 渲染 ---------------- */
function toast(msg, kind = 'info', ms = 2200) {
  clearTimeout(toastTimer);
  refs.toast.textContent = msg;
  refs.toast.className = `toast ${kind}`;
  toastTimer = setTimeout(() => { refs.toast.classList.add('hidden'); }, ms);
}
function flashBurn(kind) {
  const el = kind === 's' ? refs.statS : refs.statM;
  el.classList.remove('burn');
  void el.offsetWidth;
  el.classList.add('burn');
  setTimeout(() => el.classList.remove('burn'), 620);
}
function pipsHTML(total, done) {
  let h = '';
  for (let i = 0; i < total; i++) {
    h += `<span class="pip ${i < done ? 'done' : i === done ? 'current' : ''}"></span>`;
  }
  return h;
}
function formatTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function updateHUD() {
  refs.valH.textContent = signed(state.H);
  refs.barH.style.width = `${clamp((state.H + 100) / 200 * 100, 0, 100)}%`;
  refs.noteH.textContent = '核心四指标 H · 事件与动作改变';

  refs.valS.textContent = Math.round(state.S);
  refs.denS.textContent = `/${state.Smax}`;
  refs.barS.style.width = `${clamp(state.S / state.Smax * 100, 0, 100)}%`;
  refs.noteS.textContent = `已消耗 ${Math.max(0, Math.round(state.Smax - state.S))}min${state.lastAction && state.lastAction.sleep > 0 ? ` · 本次 −${state.lastAction.sleep}min` : ''}`;
  refs.statS.classList.toggle('low', state.S < 300 && state.S >= 240);
  refs.statS.classList.toggle('crit', state.S < 240);

  refs.valB.textContent = Math.round(state.B);
  refs.barB.style.width = `${clamp(state.B / 150 * 100, 0, 100)}%`;
  const bTier = state.B < 110 ? 1 : state.B < 130 ? 2 : 3;
  refs.statB.classList.toggle('t2', bTier === 2);
  refs.statB.classList.toggle('t3', bTier === 3);
  refs.barB.style.background = bTier === 1 ? '#34e08a' : bTier === 2 ? '#ffd166' : '#ff5566';
  refs.noteB.textContent = bTier === 1 ? '一档 · 正常 80–120 · 150 爆炸重开' : bTier === 2 ? '二档 · 偏高 · 150 爆炸重开' : '三档 · 危险！150 爆炸重开';

  refs.valM.textContent = Math.round(state.M);
  refs.denM.textContent = `/${Math.round(state.Mmax)}`;
  refs.barM.style.width = `${clamp(state.M / state.Mmax * 100, 0, 100)}%`;
  refs.noteM.textContent = `已花 ¥${Math.max(0, Math.round(state.Mmax - state.M))}${state.lastAction && state.lastAction.budget > 0 ? ` · 本次 −¥${state.lastAction.budget}` : ''}`;
  refs.statM.classList.toggle('low', state.M < state.Mmax * 0.4 && state.M >= state.Mmax * 0.15);
  refs.statM.classList.toggle('crit', state.M < state.Mmax * 0.15);

  refs.chipPhase.textContent = state.event ? '事件高压 · 伪人态' : '日常态';
  refs.chipPhase.classList.toggle('hot', !!state.event);
  refs.chipSofa.textContent = `🛋 沙发：${state.sofaLabel}`;
  refs.chipDog.textContent = `🐕 柴犬 · ${dogStateName(state.E)} · 情绪 E ${state.E}`;
  refs.chipDog.classList.toggle('hot', state.event || state.E < 25);
  refs.chipDog.classList.toggle('demon', state.E < 10);

  refs.btnTrigger.disabled = !!state.event;
  refs.btnTrigger.textContent = state.event ? '事件进行中…' : state.resolved ? '🔁 再来一次' : '▶ 触发事件';
  refs.btnPlace.textContent = state.placement ? '✓ 完成摆放' : '🛋 摆放沙发';
}

function updateHint() {
  let text;
  if (state.successOpen) text = '最小闭环完成：事件发生 → 玩家到场 → 处置 → 解决';
  else if (state.panelOpen) text = '选择一种处置动作：任意方法都能推进 1 步；严厉批评可直接关闭事件';
  else if (state.placement) text = '点击发光摆放点，或直接点击地板自由摆放沙发；完成后点「完成摆放」';
  else if (state.event) text = state.pendingInteract ? '🏃 正在赶往客厅沙发…' : '事件发生！点击「前往处理」、狗狗或沙发，让玩家走过去';
  else text = '点击地板移动玩家 · 点击狗狗打招呼 · 点击沙发或「摆放沙发」调整位置';
  refs.hintBar.textContent = text;
}

function setBodyState() {
  const s = state.successOpen ? 'resolved' : state.panelOpen ? 'panel' : state.placement ? 'placing' : state.event ? 'event' : 'idle';
  document.body.dataset.state = s;
  document.body.dataset.hot = state.event ? 'true' : 'false';
  document.body.classList.toggle('hot', !!state.event);
}

function updateLabelsText() {
  refs.labels.player.textContent = '你 · 一家主君';
  refs.labels.dog.textContent = `🐕 柴犬 · ${dogStateName(state.E)}${state.event ? ' · 事件中' : ''}`;
  refs.labels.sofa.textContent = state.placement
    ? `🛋 沙发 · ${state.sofaLabel}（点击地板自由摆放）`
    : `🛋 沙发 · ${state.sofaLabel} · 点击摆放`;
  const slotNames = { window: '1 · 靠窗位', wall: '2 · 主墙位', center: '3 · 客厅中央', door: '4 · 门边' };
  for (const k of Object.keys(slotNames)) {
    const el = refs.labels.pads[k];
    if (!el) continue;
    el.textContent = `${slotNames[k]}${state.sofaKey === k && !state.sofaRotated ? ' ✓' : ''}`;
  }
}

function updateEventCard() {
  if (!state.event) {
    refs.eventCard.classList.add('hidden');
    return;
  }
  if (state.placement || state.panelOpen || state.successOpen) {
    refs.eventCard.classList.add('hidden');
    return;
  }
  refs.eventCard.classList.remove('hidden');
  const ev = state.event;
  refs.ecTimer.textContent = formatTime(ev.timeLeft);
  refs.ecTimerBar.style.width = `${clamp(ev.timeLeft / ev.timeMax * 100, 0, 100)}%`;
  const remain = Math.max(0, ev.stepsTotal - ev.step);
  const remainText = `还需要 ${remain} 个动作解决`;
  refs.ecSteps.textContent = remainText;
  refs.ecPips['innerHTML'] = pipsHTML(ev.stepsTotal, ev.step);
  refs.panelRemain.textContent = remainText;
  refs.panelPips['innerHTML'] = pipsHTML(ev.stepsTotal, ev.step);
}

/* ---------------- 动作面板 ---------------- */
function costText(a) {
  const main = a.sleep > 0 ? `⏱ ${a.sleep}min` : '0min';
  const sub = a.budget > 0 ? `¥${a.budget}` : '免费';
  return `<div class="act-cost"><b>${main}</b>${sub}</div>`;
}
function deltaChips(a) {
  const chip = (label, val, goodPositive) => {
    if (!val) return `<span class="delta neu">${label} 0</span>`;
    const up = val > 0;
    const good = goodPositive ? up : !up;
    return `<span class="delta ${good ? 'up' : 'dn'}">${label} ${signed(val)}</span>`;
  };
  return `<div class="act-deltas">${chip('H', a.dH, true)}${chip('B', a.dB, false)}${chip('情绪 E', a.dE, true)}</div>`;
}
function renderActionPanel() {
  if (!state.event) return;
  const ev = state.event;
  refs.panelTitle.textContent = ev.title;
  const remain = Math.max(0, ev.stepsTotal - ev.step);
  refs.panelRemain.textContent = `还需要 ${remain} 个动作解决`;
  refs.panelPips['innerHTML'] = pipsHTML(ev.stepsTotal, ev.step);
  refs.actionGrid['innerHTML'] = ACTION_ORDER.map((id) => {
    const a = ACTIONS[id];
    const ok = canAfford(a);
    return `<button type="button" class="act-card ${id === 'scold' ? 'scold' : ''}" data-action="${id}" ${ok ? '' : 'disabled'}>
      <div class="act-head"><span>${a.emoji} ${a.name}</span><span class="act-tag">${ok ? a.tag : '资源不足'}</span></div>
      ${costText(a)}
      ${deltaChips(a)}
      <div class="act-desc">${a.desc}</div>
    </button>`;
  }).join('');
}

function openActionPanel() {
  if (!state.event || state.panelOpen) return;
  if (state.placement) exitPlacement(true);
  state.panelOpen = true;
  state.pendingInteract = false;
  refs.actionPanel.classList.remove('hidden');
  refs.eventCard.classList.add('hidden');
  renderActionPanel();
  updateEventCard();
  updateHint();
  updateLabelsText();
  setBodyState();
  toast('🎯 已到达客厅沙发：选择处置动作', 'info', 1800);
}
function closeActionPanel() {
  if (!state.panelOpen) return;
  state.panelOpen = false;
  refs.actionPanel.classList.add('hidden');
  updateEventCard();
  updateHint();
  updateLabelsText();
  setBodyState();
}

/* ---------------- 事件流程 ---------------- */
function triggerEvent() {
  if (state.event) return;
  if (state.placement) exitPlacement(true);
  if (state.successOpen) hideSuccess();
  state.successOpen = false;
  state.resolved = false;
  state.event = { title: '狗啃沙发！', stepsTotal: 2, step: 0, timeMax: 75, timeLeft: 75, timeouts: 0 };
  state.eventStats = { actions: 0, sleep: 0, budget: 0 };
  state.panelOpen = false;
  state.pendingInteract = false;
  state.threatTarget = 1;
  fluff.visible = true;
  document.body.classList.add('hot');
  refs.actionPanel.classList.add('hidden');
  updateHUD();
  updateEventCard();
  updateHint();
  updateLabelsText();
  setBodyState();
  toast('❗ 客厅事件：狗啃沙发！点击「前往处理」让玩家走过去', 'bad', 3200);
}

function timeoutEvent() {
  if (!state.event) return;
  state.event.timeouts += 1;
  state.event.timeLeft = 45;
  state.H = clamp(state.H - 3, -100, 100);
  state.B = clamp(state.B + 4, 80, 150);
  state.S = Math.max(0, state.S - 25);
  state.eventStats.sleep += 25;
  state.lastAction = { sleep: 25, budget: 0 };
  flashBurn('s');
  updateHUD();
  updateEventCard();
  toast('⏰ 超时！狗把沙发拆得更起劲了（H−3 · B+4 · 睡眠−25min）', 'bad', 2800);
}

function hideSuccess() {
  state.successOpen = false;
  refs.successModal.classList.add('hidden');
  setBodyState();
  updateHint();
}
function finishEvent(method) {
  if (!state.event) return;
  const stats = { ...state.eventStats };
  const total = state.event.stepsTotal;
  state.event = null;
  state.panelOpen = false;
  state.pendingInteract = false;
  state.resolved = true;
  state.successOpen = true;
  state.happyT = 2.6;
  state.threatTarget = 0;
  fluff.visible = false;
  refs.actionPanel.classList.add('hidden');
  refs.eventCard.classList.add('hidden');
  refs.successStats['innerHTML'] = `
    <div class="suc-stat"><small>本次动作</small><b>${stats.actions} 次 · 剩余 0 / ${total} 步</b></div>
    <div class="suc-stat"><small>睡眠消耗</small><b>−${stats.sleep} min（累计 ${Math.max(0, Math.round(state.Smax - state.S))}min）</b></div>
    <div class="suc-stat"><small>预算消耗</small><b>−¥${stats.budget}（累计 ¥${Math.max(0, Math.round(state.Mmax - state.M))}）</b></div>
    <div class="suc-stat"><small>柴犬情绪 E（辅助变量）</small><b>E ${state.E} · ${dogStateName(state.E)}</b></div>
    <div class="suc-stat"><small>沙发位置</small><b>${state.sofaLabel}</b></div>
    <div class="suc-stat"><small>解决方式</small><b>${method === 'scold' ? '严厉批评 · 直接关闭' : method === 'ignore' ? '冷处理 · 自己消失' : '到场处置'}</b></div>`;
  refs.successModal.classList.remove('hidden');
  gesture = { type: 'celebrate', t: 0, dur: 1.5 };
  dogHome.copy(getDogIdlePos());
  updateHUD();
  updateHint();
  updateLabelsText();
  setBodyState();
  toast('🎉 事件解决！客厅恢复日常态', 'good', 2600);
}

function doAction(id) {
  const a = ACTIONS[id];
  if (!state.event || !state.panelOpen || !a) return;
  if (!canAfford(a)) { toast('资源不足，无法选择这个动作', 'bad', 1800); return; }
  state.H = clamp(state.H + a.dH, -100, 100);
  state.B = clamp(state.B + a.dB, 80, 150);
  state.S = Math.max(0, state.S - a.sleep);
  state.M = Math.max(0, state.M - a.budget);
  state.E = clamp(state.E + a.dE, 0, 100);
  state.lastAction = { sleep: a.sleep, budget: a.budget };
  state.eventStats.actions += 1;
  state.eventStats.sleep += a.sleep;
  state.eventStats.budget += a.budget;
  if (a.sleep > 0) flashBurn('s');
  if (a.budget > 0) flashBurn('m');
  gesture = { type: id, t: 0, dur: 0.95 };

  let method = 'actions';
  let resolved = false;
  if (id === 'scold') {
    state.event.step = state.event.stepsTotal;
    method = 'scold';
    resolved = true;
  } else if (id === 'ignore' && Math.random() < 0.3) {
    state.event.step = state.event.stepsTotal;
    method = 'ignore';
    resolved = true;
  } else {
    state.event.step = Math.min(state.event.stepsTotal, state.event.step + 1);
    resolved = state.event.step >= state.event.stepsTotal;
  }
  updateHUD();
  if (resolved) {
    finishEvent(method);
    return;
  }
  const remain = state.event.stepsTotal - state.event.step;
  renderActionPanel();
  updateEventCard();
  updateLabelsText();
  toast(`${a.emoji} ${a.name}：推进 ${state.event.step}/${state.event.stepsTotal}（还差 ${remain} 个动作）`, 'good', 2000);
}

/* ---------------- 玩家移动到事件 / 到达 ---------------- */
function setPlayerTarget(point, pending = false) {
  const p = avoidSofaPoint(point);
  playerRoute = buildPlayerRoute(player.position, p);
  playerTarget = playerRoute.shift() || null;
  state.pendingInteract = pending;
  moveRing.position.set(p.x, 0.035, p.z);
  moveRing.visible = !!playerTarget;
  moveRingT = 0;
}
function goToEvent() {
  if (!state.event || state.panelOpen || state.successOpen) return;
  if (state.placement) exitPlacement(true);
  const stand = getPlayerStandPos();
  const dist = Math.hypot(stand.x - player.position.x, stand.z - player.position.z);
  if (dist < 0.28) { openActionPanel(); return; }
  setPlayerTarget(stand, true);
  updateHint();
  updateLabelsText();
  toast('🏃 正在走向客厅沙发…', 'info', 1500);
}

/* ---------------- 摆放模式 ---------------- */
function computeSofaLabel() {
  const base = state.sofaKey === 'custom' ? '自由摆放' : (SOFA_SLOTS[state.sofaKey]?.name || SOFA_SLOTS.wall.name);
  return state.sofaRotated ? `${base} · ${state.sofaAngleDeg}°` : base;
}
function updateSlotActive() {
  const isActive = (key) => key === state.sofaKey && !state.sofaRotated;
  for (const btn of refs.slotButtons.querySelectorAll('[data-slot]')) {
    btn.classList.toggle('active', isActive(btn.dataset.slot));
  }
  for (const p of padGroups) {
    const active = isActive(p.key);
    p.ringMat.color.setHex(active ? 0x34e08a : 0xffd166);
    p.innerMat.color.setHex(active ? 0xd9fff5 : 0xfff0bd);
    p.ringMat.opacity = active ? 1 : 0.9;
    p.discMat.opacity = active ? 0.24 : 0.14;
  }
  if (refs.sofaAngle) refs.sofaAngle.textContent = `${state.sofaAngleDeg}°`;
}
function initSlotButtons() {
  refs.slotButtons['innerHTML'] = Object.values(SOFA_SLOTS).map((s) =>
    `<button type="button" class="slot-btn" data-slot="${s.key}"><b>${s.name}</b><span>${s.desc}</span></button>`,
  ).join('');
  refs.slotButtons.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-slot]');
    if (btn) placeSofaAtSlot(btn.dataset.slot);
  });
}
function startSofaTween(pos, rot, followDog, dur = 0.4) {
  sofaTween = {
    p0: sofa.position.clone(), r0: sofa.rotation.y,
    p1: new THREE.Vector3(pos[0], pos[1], pos[2]), r1: rot,
    t: 0, dur, followDog: !!followDog,
  };
}
function placeSofaAtSlot(key, silent = false) {
  const slot = SOFA_SLOTS[key];
  if (!slot) return;
  state.sofaKey = key;
  state.sofaAngleDeg = normDeg(slot.rotation * 180 / Math.PI);
  state.sofaRotated = false;
  state.sofaLabel = computeSofaLabel();
  startSofaTween(slot.position, slot.rotation, !state.event);
  updateSlotActive();
  updateHUD();
  updateLabelsText();
  if (!state.event) dogHome.copy(getDogIdlePosFromSlot(slot));
  if (!silent) toast(`🛋 沙发已摆放到：${slot.name}`, 'good', 1800);
}
function getDogIdlePosFromSlot(slot) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(slot.position[0], slot.position[1], slot.position[2]),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotation),
    new THREE.Vector3(1, 1, 1),
  );
  return new THREE.Vector3(-0.25, 0, 1.55).applyMatrix4(m);
}
function placeSofaFree(point) {
  const rotRad = state.sofaAngleDeg * Math.PI / 180;
  let x = Math.round(point.x / 0.2) * 0.2;
  let z = Math.round(point.z / 0.2) * 0.2;
  // 朝向 0° 时前侧要留出站位；任何角度都按旋转后的外接矩形夹在房间地板内
  if (state.sofaAngleDeg === 0) z = Math.min(z, 1.55);
  let c = clampSofaCenter(x, z, rotRad);
  x = Math.round(c.x / 0.2) * 0.2;
  z = Math.round(c.z / 0.2) * 0.2;
  c = clampSofaCenter(x, z, rotRad);
  x = c.x; z = c.z;
  state.sofaKey = 'custom';
  state.sofaRotated = state.sofaAngleDeg !== 0;
  state.sofaLabel = computeSofaLabel();
  startSofaTween([x, 0, z], rotRad, !state.event);
  updateSlotActive();
  updateHUD();
  updateLabelsText();
  toast(`🛋 沙发自由摆放在 (${x.toFixed(1)}, ${z.toFixed(1)})${state.sofaAngleDeg ? ` · 朝向 ${state.sofaAngleDeg}°` : ''}`, 'good', 1800);
}
function rotateSofa(deltaDeg) {
  if (!state.placement) return;
  const targetDeg = normDeg(state.sofaAngleDeg + deltaDeg);
  const targetRad = targetDeg * Math.PI / 180;
  const basePos = sofaTween ? sofaTween.p1 : sofa.position;
  const c = clampSofaCenter(basePos.x, basePos.z, targetRad);
  const moved = Math.hypot(c.x - basePos.x, c.z - basePos.z) > 0.06;
  state.sofaAngleDeg = targetDeg;
  if (moved) state.sofaKey = 'custom';
  const baseDeg = state.sofaKey === 'custom' ? 0 : normDeg(SOFA_SLOTS[state.sofaKey].rotation * 180 / Math.PI);
  state.sofaRotated = targetDeg !== baseDeg;
  state.sofaLabel = computeSofaLabel();
  startSofaTween([c.x, 0, c.z], targetRad, !state.event, 0.26);
  updateSlotActive();
  updateHUD();
  updateLabelsText();
  const dirText = deltaDeg < 0 ? '逆时针' : '顺时针';
  toast(`🔄 沙发${dirText}旋转 45° → 朝向 ${targetDeg}°${moved ? '（已自动向内避让）' : ''}`, 'info', 1500);
}
function enterPlacement() {
  if (state.panelOpen) return;
  if (state.successOpen) hideSuccess();
  state.placement = true;
  for (const p of padGroups) p.group.visible = true;
  refs.placeBar.classList.remove('hidden');
  refs.eventCard.classList.add('hidden');
  updateSlotActive();
  updateHUD();
  updateHint();
  updateLabelsText();
  setBodyState();
  toast('🛋 摆放模式：选点或点地板摆放，可每次旋转 45°', 'info', 2300);
}
function exitPlacement(silent = false) {
  if (!state.placement) return;
  state.placement = false;
  for (const p of padGroups) p.group.visible = false;
  refs.placeBar.classList.add('hidden');
  updateEventCard();
  updateHUD();
  updateHint();
  updateLabelsText();
  setBodyState();
  if (!silent) toast(`✓ 摆放完成：沙发在「${state.sofaLabel}」`, 'good', 1800);
}

/* ---------------- 重置 ---------------- */
function resetAll(auto = false) {
  clearTimeout(autoTriggerTimer);
  Object.assign(state, initialState());
  state.event = null;
  state.panelOpen = false; state.placement = false; state.successOpen = false; state.resolved = false;
  playerTarget = null;
  playerRoute = [];
  gesture = { type: null, t: 0, dur: 0 };
  refs.actionPanel.classList.add('hidden');
  refs.placeBar.classList.add('hidden');
  refs.successModal.classList.add('hidden');
  refs.eventCard.classList.add('hidden');
  for (const p of padGroups) p.group.visible = false;
  fluff.visible = false;
  moveRing.visible = false;
  document.body.classList.remove('hot');
  hotSmooth = 0;
  document.documentElement.style.setProperty('--hot', '0');
  sofaTween = null;
  applySofaSlotInitial('wall');
  state.sofaKey = 'wall'; state.sofaAngleDeg = 0; state.sofaRotated = false; state.sofaLabel = SOFA_SLOTS.wall.name;
  dogHome.copy(getDogIdlePos());
  dog.position.copy(dogHome); dog.rotation.y = 0.25;
  player.position.set(-2.25, 0, 0.75); player.rotation.y = 0.35;
  updateSlotActive();
  updateHUD();
  updateEventCard();
  updateHint();
  updateLabelsText();
  setBodyState();
  toast('↺ 已重置客厅与数值', 'info', 1500);
  if (auto) scheduleAutoTrigger(700);
}

/* ---------------- 点击 / 悬停 ---------------- */
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pointerNdc(e) {
  const r = refs.canvas.getBoundingClientRect();
  ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  return ndc;
}
function findClickInfo(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData.click) return cur.userData.click;
    cur = cur.parent;
  }
  return null;
}
function pickAt(e) {
  raycaster.setFromCamera(pointerNdc(e), camera);
  const list = [room.floor, sofa, dog];
  if (state.placement) for (const p of padGroups) list.push(p.group);
  const hits = raycaster.intersectObjects(list, true);
  for (const hit of hits) {
    const click = findClickInfo(hit.object);
    if (click) return { click, point: hit.point.clone(), object: hit.object };
  }
  return null;
}
refs.canvas.addEventListener('pointermove', (e) => {
  if (state.panelOpen || state.successOpen) { refs.canvas.style.cursor = 'default'; return; }
  const hit = pickAt(e);
  refs.canvas.style.cursor = hit ? 'pointer' : 'default';
});
let downPos = null;
refs.canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0) return;
  downPos = { x: e.clientX, y: e.clientY };
});
refs.canvas.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  downPos = null;
  if (moved > 8) return;
  if (state.panelOpen || state.successOpen) return;
  const hit = pickAt(e);
  if (!hit) return;
  const { type, slot } = hit.click;
  if (state.placement) {
    if (type === 'pad') placeSofaAtSlot(slot);
    else if (type === 'floor') placeSofaFree(hit.point);
    return;
  }
  if (state.event && (type === 'dog' || type === 'sofa')) {
    // 事件期间点击狗狗 / 沙发：自动走到沙发旁并打开处置面板
    goToEvent();
    return;
  }
  if (type === 'floor') {
    state.pendingInteract = false;
    setPlayerTarget(hit.point, false);
    return;
  }
  if (type === 'dog') {
    const dir = new THREE.Vector3(player.position.x - dog.position.x, 0, player.position.z - dog.position.z);
    if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
    dir.normalize().multiplyScalar(0.72);
    setPlayerTarget(dog.position.clone().add(dir), false);
    toast(`🐕 汪！柴犬看起来${dogStateName(state.E)}`, 'info', 1400);
    return;
  }
  if (type === 'sofa') enterPlacement();
});

/* ---------------- UI 按钮事件 ---------------- */
refs.btnTrigger.addEventListener('click', () => { if (!state.event) triggerEvent(); });
refs.btnPlace.addEventListener('click', () => { if (state.placement) exitPlacement(); else enterPlacement(); });
refs.btnPlaceDone.addEventListener('click', () => exitPlacement());
refs.btnRotLeft.addEventListener('click', () => rotateSofa(-45));
refs.btnRotRight.addEventListener('click', () => rotateSofa(45));
refs.btnReset.addEventListener('click', () => resetAll(true));
refs.btnGo.addEventListener('click', goToEvent);
refs.btnLeave.addEventListener('click', closeActionPanel);
refs.btnAgain.addEventListener('click', () => { if (state.successOpen) hideSuccess(); triggerEvent(); });
refs.btnSuccessPlace.addEventListener('click', () => { if (state.successOpen) hideSuccess(); enterPlacement(); });
refs.actionGrid.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn || btn.disabled) return;
  doAction(btn.dataset.action);
});

/* ---------------- 3D 投影标签 ---------------- */
const projectV = new THREE.Vector3();
function placeLabel(el, worldPos, visible) {
  if (!el) return;
  if (!visible) { el.classList.add('hidden'); return; }
  projectV.copy(worldPos).project(camera);
  if (projectV.z > 1) { el.classList.add('hidden'); return; }
  const x = (projectV.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-projectV.y * 0.5 + 0.5) * window.innerHeight;
  el.classList.remove('hidden');
  el.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}
function updateWorldLabels() {
  const cleanScene = !state.panelOpen && !state.successOpen;
  // 事件高压：只留玩家与事件气泡；摆放模式：只留摆放点标签；普通态：玩家/柴犬/沙发
  placeLabel(refs.labels.player, new THREE.Vector3(player.position.x, 1.98, player.position.z), cleanScene && !state.placement);
  placeLabel(refs.labels.dog, new THREE.Vector3(dog.position.x, 1.12, dog.position.z), cleanScene && !state.event && !state.placement);
  placeLabel(refs.labels.sofa, sofaPoint(0, 1.28, -0.12), cleanScene && !state.event && !state.placement);
  placeLabel(refs.labels.event, new THREE.Vector3(dog.position.x, 1.68, dog.position.z), cleanScene && !!state.event && !state.placement);
  for (const slot of Object.values(SOFA_SLOTS)) {
    placeLabel(refs.labels.pads[slot.key], new THREE.Vector3(slot.position[0], 0.62, slot.position[2]), state.placement);
  }
}

/* ---------------- 角色与灯光动画 ---------------- */
function updateLights(dt) {
  const t = clamp(hotSmooth, 0, 1);
  hemi.color.copy(WARM_SKY).lerp(HOT_SKY, t);
  hemi.groundColor.copy(WARM_GROUND).lerp(HOT_GROUND, t);
  hemi.intensity = lerp(1.15, 0.96, t);
  keyLight.color.copy(WARM_KEY).lerp(HOT_KEY, t);
  keyLight.intensity = lerp(2.35, 1.92, t);
  fillLight.color.copy(WARM_FILL).lerp(HOT_FILL, t);
  fillLight.intensity = lerp(0.55, 0.44, t);
  room.lampLight.color.copy(WARM_LAMP).lerp(HOT_LAMP, t);
  room.lampLight.intensity = lerp(26, 11, t);
  room.lampShadeMat.color.copy(WARM_SHADE).lerp(HOT_SHADE, t);
  room.lampShadeMat.emissive.copy(WARM_LAMP).lerp(HOT_LAMP, t);
  room.lampShadeMat.emissiveIntensity = lerp(1.5, 0.95, t);
  hotLight.intensity = t * 19;
  renderer.toneMappingExposure = lerp(1.04, 1.0, t);
  document.documentElement.style.setProperty('--hot', t.toFixed(3));
}

const IDENTITY_Q = new THREE.Quaternion();
const qBefore = new THREE.Quaternion();
const qAfter = new THREE.Quaternion();
function updateHeadStare(head, amount, dt) {
  if (amount < 0.02) {
    head.quaternion.slerp(IDENTITY_Q, Math.min(1, dt * 4));
    return;
  }
  qBefore.copy(head.quaternion);
  head.lookAt(camera.position);
  qAfter.copy(head.quaternion);
  head.quaternion.copy(qBefore).slerp(qAfter, Math.min(1, dt * 4.2 * amount));
}

function updatePlayer(dt, t) {
  const P = player.userData;
  let moving = false;
  if (playerTarget) {
    const dx = playerTarget.x - player.position.x;
    const dz = playerTarget.z - player.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.055) {
      moving = true;
      const step = Math.min(dist, 2.25 * dt);
      player.position.x += (dx / dist) * step;
      player.position.z += (dz / dist) * step;
      const pushed = pushOutOfSofa(player.position.clone());
      player.position.x = pushed.x; player.position.z = pushed.z; player.position.y = 0;
      clampToRoom(player.position);
      player.rotation.y = lerpAngle(player.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 11));
      walkPhase += dt * 9.2;
    } else {
      player.position.x = playerTarget.x; player.position.z = playerTarget.z; player.position.y = 0;
      if (playerRoute.length > 0) {
        playerTarget = playerRoute.shift();
      } else {
        playerTarget = null;
        moveRing.visible = false;
        if (state.pendingInteract && state.event && !state.panelOpen) {
          const stand = getPlayerStandPos();
          const standDist = Math.hypot(player.position.x - stand.x, player.position.z - stand.z);
          if (standDist > 0.7) {
            // 走到一半时沙发被挪走了：自动改走去新位置，避免远程打开面板
            setPlayerTarget(stand, true);
          } else {
            state.pendingInteract = false;
            openActionPanel();
          }
        }
      }
    }
  }
  // 行走 / 待机基础姿态
  if (moving) {
    const sw = Math.sin(walkPhase);
    P.leftLeg.rotation.x = sw * 0.55;
    P.rightLeg.rotation.x = -sw * 0.55;
    P.leftArm.rotation.x = -sw * 0.5;
    P.rightArm.rotation.x = sw * 0.5;
    P.rig.position.y = Math.abs(Math.sin(walkPhase * 2)) * 0.025;
  } else {
    P.leftLeg.rotation.x = lerp(P.leftLeg.rotation.x, 0, Math.min(1, dt * 10));
    P.rightLeg.rotation.x = lerp(P.rightLeg.rotation.x, 0, Math.min(1, dt * 10));
    P.leftArm.rotation.x = lerp(P.leftArm.rotation.x, 0, Math.min(1, dt * 9));
    P.rightArm.rotation.x = lerp(P.rightArm.rotation.x, 0, Math.min(1, dt * 9));
    P.rig.position.y = Math.sin(t * 1.7) * 0.012;
  }
  // 动作手势
  if (gesture.type) {
    gesture.t += dt;
    const k = clamp(gesture.t / gesture.dur, 0, 1);
    const env = Math.sin(Math.min(1, k) * Math.PI);
    if (gesture.type === 'empathy') {
      P.rig.position.y = -0.1 * env + (moving ? P.rig.position.y : 0);
      P.leftArm.rotation.x = -1.1 * env;
      P.rightArm.rotation.x = -1.1 * env;
    } else if (gesture.type === 'diy') {
      P.leftArm.rotation.x = -1.55 * env + Math.sin(t * 22) * 0.15 * env;
      P.rightArm.rotation.x = -1.55 * env - Math.sin(t * 22) * 0.15 * env;
    } else if (gesture.type === 'scold') {
      P.rightArm.rotation.x = -2.35 * env;
      P.leftArm.rotation.x = 0.25 * env;
      P.rig.position.y = Math.abs(Math.sin(t * 16)) * 0.025 * env;
    } else if (gesture.type === 'ignore') {
      P.leftArm.rotation.x = -0.4 * env;
      P.rightArm.rotation.x = -0.4 * env;
      P.rig.position.y = Math.sin(t * 5) * 0.02 * env;
    } else if (gesture.type === 'celebrate') {
      P.leftArm.rotation.x = -2.6 * env + Math.sin(t * 10) * 0.15;
      P.rightArm.rotation.x = -2.6 * env - Math.sin(t * 10) * 0.15;
      P.rig.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.09;
    }
    if (gesture.t >= gesture.dur) gesture.type = null;
  }
  // 伪人凝视：只让主角（玩家）在高压/面板打开时转头盯着镜头（假笑恒定）；捣乱成员专心捣乱
  const stare = clamp(hotSmooth, 0, 1) * (state.panelOpen || !moving ? 1 : 0.25);
  if (!moving || state.panelOpen) {
    updateHeadStare(P.head, stare, dt);
  } else {
    P.head.quaternion.slerp(IDENTITY_Q, Math.min(1, dt * 5));
  }
}

function updateDog(dt, t) {
  const D = dog.userData;
  if (state.happyT > 0) state.happyT = Math.max(0, state.happyT - dt);
  const target = state.event ? getDogEventPos() : dogHome;
  const dx = target.x - dog.position.x;
  const dz = target.z - dog.position.z;
  const dist = Math.hypot(dx, dz);
  let moving = false;
  if (dist > 0.11) {
    moving = true;
    const step = Math.min(dist, 2.45 * dt);
    dog.position.x += (dx / dist) * step;
    dog.position.z += (dz / dist) * step;
    dog.position.y = 0;
    clampToRoom(dog.position);
    dog.rotation.y = lerpAngle(dog.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 10));
    dogPhase += dt * 10;
  } else if (state.event) {
    const look = getDogChewLookPos();
    const lx = look.x - dog.position.x, lz = look.z - dog.position.z;
    dog.rotation.y = lerpAngle(dog.rotation.y, Math.atan2(lx, lz), Math.min(1, dt * 6));
  }
  // 四肢与尾巴
  if (moving) {
    const s = Math.sin(dogPhase);
    D.legs.forEach((leg, i) => {
      const dir = i === 0 || i === 3 ? 1 : -1;
      leg.rotation.x = s * 0.65 * dir;
    });
    D.rig.position.y = Math.abs(Math.sin(dogPhase * 2)) * 0.03;
  } else {
    D.legs.forEach((leg) => { leg.rotation.x = lerp(leg.rotation.x, 0, Math.min(1, dt * 9)); });
    if (state.event) {
      D.rig.position.y = Math.sin(t * 16) * 0.012;
    } else if (state.happyT > 0) {
      D.rig.position.y = Math.abs(Math.sin(t * 7)) * 0.035;
    } else {
      D.rig.position.y = Math.sin(t * 2.1) * 0.01;
    }
  }
  const wagSpeed = state.event ? 4.5 : state.happyT > 0 ? 12 : 7.5;
  D.tail.rotation.z = 0.25 + Math.sin(t * wagSpeed) * (state.event ? 0.16 : 0.28);
  D.rig.rotation.z = state.event ? Math.sin(t * 15) * 0.028 : 0;
  // 捣乱者专心捣乱：不回头凝视镜头，只对着沙发小幅啃咬/晃动；只有主角会转头看镜头
  if (state.event && !moving) {
    D.head.rotation.x = lerp(D.head.rotation.x, 0.07 + Math.sin(t * 16) * 0.075, Math.min(1, dt * 10));
    D.head.rotation.y = lerp(D.head.rotation.y, Math.sin(t * 8) * 0.045, Math.min(1, dt * 10));
    D.head.rotation.z = 0;
  } else {
    D.head.rotation.x = lerp(D.head.rotation.x, moving ? 0 : Math.sin(t * 2.1) * 0.025, Math.min(1, dt * 6));
    D.head.rotation.y = lerp(D.head.rotation.y, 0, Math.min(1, dt * 6));
    D.head.rotation.z = lerp(D.head.rotation.z, 0, Math.min(1, dt * 6));
  }
}

function updateSofa(dt, t) {
  if (sofaTween) {
    sofaTween.t += dt;
    const k = clamp(sofaTween.t / sofaTween.dur, 0, 1);
    const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    sofa.position.lerpVectors(sofaTween.p0, sofaTween.p1, e);
    // 旋转走最短角（315° → 0° 应顺时针转 45°，而不是倒转 315°）
    const dRot = Math.atan2(Math.sin(sofaTween.r1 - sofaTween.r0), Math.cos(sofaTween.r1 - sofaTween.r0));
    sofa.rotation.y = sofaTween.r0 + dRot * e;
    if (k >= 1) {
      sofa.position.copy(sofaTween.p1);
      sofa.rotation.y = sofaTween.r1;
      sofa.updateMatrixWorld(true);
      if (sofaTween.followDog && !state.event) dogHome.copy(getDogIdlePos());
      sofaTween = null;
    }
  }
  if (state.event) {
    fluff.visible = true;
    const s = 1 + Math.sin(t * 14) * 0.035;
    fluff.scale.setScalar(s);
    fluff.position.y = Math.sin(t * 19) * 0.008;
    if (cushions[1]) cushions[1].rotation.z = Math.sin(t * 18) * 0.028;
    if (cushions[0]) cushions[0].rotation.z = Math.sin(t * 16 + 1) * 0.012;
  } else {
    fluff.visible = false;
    if (cushions[1]) cushions[1].rotation.z = lerp(cushions[1].rotation.z, 0, Math.min(1, dt * 8));
    if (cushions[0]) cushions[0].rotation.z = lerp(cushions[0].rotation.z, 0, Math.min(1, dt * 8));
  }
}

function updatePadsAndRing(dt, t) {
  if (state.placement) {
    padGroups.forEach((p, i) => {
      const active = p.key === state.sofaKey && !state.sofaRotated;
      const s = 1 + Math.sin(t * 3.2 + i * 1.3) * (active ? 0.075 : 0.045);
      p.group.scale.setScalar(s);
      p.ring.rotation.z = t * (active ? 0.9 : 0.45);
    });
  }
  if (moveRing.visible) {
    moveRingT += dt;
    const s = 1 + Math.sin(moveRingT * 8) * 0.14;
    moveRing.scale.setScalar(s);
    moveRingMat.opacity = clamp(0.85 - moveRingT * 0.28, 0.25, 0.85);
  }
}

/* ---------------- 主循环 ---------------- */
let prevTime = 0;
function update(dt, t) {
  clock = t;
  // 事件计时（面板打开 / 摆放模式 / 成功弹窗时暂停）
  if (state.event && !state.panelOpen && !state.placement && !state.successOpen) {
    state.event.timeLeft -= dt;
    if (state.event.timeLeft <= 0) timeoutEvent();
    refs.ecTimer.textContent = formatTime(state.event.timeLeft);
    refs.ecTimerBar.style.width = `${clamp(state.event.timeLeft / state.event.timeMax * 100, 0, 100)}%`;
  }
  // 霓虹/冷绿高压过渡
  hotSmooth += (state.threatTarget - hotSmooth) * Math.min(1, dt * 3.1);
  updateLights(dt);
  updateSofa(dt, t);
  updatePlayer(dt, t);
  updateDog(dt, t);
  updatePadsAndRing(dt, t);
  player.updateMatrixWorld(true);
  dog.updateMatrixWorld(true);
  updateWorldLabels();
}

renderer.setAnimationLoop((nowMs) => {
  const t = nowMs / 1000;
  const dt = prevTime ? Math.min(0.05, Math.max(0, t - prevTime)) : 0.016;
  prevTime = t;
  update(dt, t);
  renderer.render(scene, camera);
});

/* ---------------- 启动 ---------------- */
initSlotButtons();
updateSlotActive();
updateHUD();
updateEventCard();
updateHint();
updateLabelsText();
setBodyState();

requestAnimationFrame(() => {
  setTimeout(() => refs.loading.classList.add('done'), 260);
});

// 加载后自动触发一次事件：打开页面即可看到「事件在空间里发生」
function scheduleAutoTrigger(delay = 1150) {
  clearTimeout(autoTriggerTimer);
  autoTriggerTimer = setTimeout(() => {
    if (state.event || state.panelOpen || state.successOpen) return;
    if (state.placement) { scheduleAutoTrigger(900); return; }
    triggerEvent();
  }, delay);
}
scheduleAutoTrigger(1150);

// 调试与验收用只读状态（不影响玩法）
window.__zhapi3d = {
  getState() {
    return {
      state: document.body.dataset.state,
      hot: document.body.dataset.hot,
      H: state.H, B: state.B, S: state.S, Smax: state.Smax, M: state.M, Mmax: state.Mmax, E: state.E,
      event: state.event ? { ...state.event } : null,
      eventStats: { ...state.eventStats },
      sofaKey: state.sofaKey, sofaLabel: state.sofaLabel,
      sofaAngleDeg: state.sofaAngleDeg, sofaRotated: state.sofaRotated,
      sofaPosition: sofa.position.toArray(),
      sofaRotationY: sofa.rotation.y,
      playerPosition: player.position.toArray(),
      dogPosition: dog.position.toArray(),
      panelOpen: state.panelOpen, placement: state.placement, successOpen: state.successOpen,
    };
  },
};
