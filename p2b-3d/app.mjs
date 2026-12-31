import * as THREE from 'three';
import {
  FOOTPRINT, ROOMS, ROOM_BY_ID, USES, EDITABLE_USES, FURNITURE, FURNITURE_BY_ID,
  DEFAULT_LAYOUT, RECOMMENDED_LAYOUT, DEFAULT_ROOM_USES, ACTIONS, ACTION_BY_ID, EVENTS, TUTORIAL_EVENTS,
  snapCoord, normDeg, validatePlacement, layoutConnected, evaluateLayout, hBonusForEvent,
  buildNightQueue, effectiveEventInfo, computeActionOutcome, GAIN_COEF, TIME_COEF,
  buildNavGrid, findGridPath, findNearbyWalkable, cellWalkableAt, worldToCellIndex,
  faceKeyForE, overallFaceKey, scoreStats, BASE_BUDGET, GRID, NAV_PAD,
  roomInterior, PLACE_GRID, makeRng, getNightContext,
  CHARACTERS, CHARACTER_BY_CID, FAMILY_TEMPLATES, TEMPLATE_BY_ID, CUSTOM_TEMPLATE_ID, CUSTOM_MEMBERS, CUSTOM_MEMBER_GROUPS, normalizeRoster, matchFamilyTemplate, flexUseForRoster, HOUSE_TIERS,
  FAMILY_EXPANSIONS, FAMILY_CAPACITY_BY_TIER, FAMILY_CAR_CAP_BONUS, FAMILY_CAP_MAX, FAMILY_MEMBER_REQUIRES, familyCapacity, familyMemberPrereqMissing, setupFamilyToggle, familyExpandState, expansionEventCount,
  setHouseTier, baseUse, isHouseEvent, FLEX_USES, FURNITURE_PRICES, STARTER_OWNED, FUNCTION_ITEMS, HOME_UPGRADES,
  BIG_ITEMS, ACHIEVEMENTS, DEFAULT_SETTINGS, SHOP_ITEMS, EXTRA_FURNITURE,
  SHOP_DIFF_SIZE, DAILY_SHOP_SIZE, shopDifficultyFor, shopDiffInfo, shopPrereqMet as shopCorePrereqMet, rollShopBatch, rollDailyShop,
} from './core.mjs';
import {
  buildHouse, buildParent, buildParentLady, buildPartner, buildChild, buildTeen, buildBaby,
  buildElder, buildElderY, buildDog, buildCat, buildGuineaPig, buildParrot, buildFurniture, buildEventProps, buildCar,
} from './models.mjs';

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const fmtS = (v) => `${Math.round(v)}`;
const signed = (n) => (n > 0 ? `+${n}` : `${n}`);

/* ================= 难度脸（与 Demo v2.6 同源） ================= */
let faceGradSeq = 0;
function faceSVGByKey(key) {
  const gid = 'fg' + (++faceGradSeq);
  const grad = {
    auto: ['#fff06a', '#ffb62c', '#ff7d1c'], easy: ['#5ce4ff', '#1aa2ff', '#0a64e0'],
    normal: ['#72f562', '#22c63f', '#0b8c24'], hard: ['#fff168', '#ffc12e', '#ff851a'],
    harder: ['#ffb23a', '#ff6a28', '#ff2537'], insane: ['#ff9bf1', '#ff42d8', '#d900b5'],
    demon: ['#ff5964', '#e0162c', '#9d0014'], auto2: ['#fff06a', '#ffb62c', '#ff7d1c'],
  }[key] || ['#5ce4ff', '#1aa2ff', '#0a64e0'];
  const O = '#111418';
  const defs = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${grad[0]}"/><stop offset=".55" stop-color="${grad[1]}"/><stop offset="1" stop-color="${grad[2]}"/></linearGradient></defs>`;
  let back = '', front = '';
  if (key === 'easy') {
    front = `<path d="M17.5 17.8 Q22.5 14 28 16.8" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><path d="M46.5 17.8 Q41.5 14 36 16.8" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="23.6" cy="25.8" rx="4.5" ry="5.3" fill="${O}"/><circle cx="22" cy="23.8" r="1.6" fill="#fff"/><ellipse cx="40.4" cy="25.8" rx="4.5" ry="5.3" fill="${O}"/><circle cx="38.8" cy="23.8" r="1.6" fill="#fff"/><path d="M10.5 32.5 Q32 27 53.5 32.5 Q52.5 54 32 55.2 Q11.5 54 10.5 32.5 Z" fill="#520a21" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M21.5 50.5 Q32 42.5 42.5 50.5 Q38 54.6 32 55.2 Q26 54.6 21.5 50.5 Z" fill="#ff4f9e"/>`;
  } else if (key === 'normal') {
    front = `<path d="M16.8 16.2 Q22 12.8 27.8 15.6" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><path d="M47.2 16.2 Q42 12.8 36.2 15.6" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/><circle cx="23.5" cy="24" r="4.2" fill="${O}"/><circle cx="21.8" cy="22.2" r="1.5" fill="#fff"/><circle cx="40.5" cy="24" r="4.2" fill="${O}"/><circle cx="38.8" cy="22.2" r="1.5" fill="#fff"/><path d="M9.8 31 Q32 53.5 54.2 31" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>`;
  } else if (key === 'hard') {
    front = `<path d="M16.5 19.6 Q22 15.4 29 16.6" fill="none" stroke="${O}" stroke-width="2.9" stroke-linecap="round"/><path d="M47.5 19.6 Q42 15.4 35 16.6" fill="none" stroke="${O}" stroke-width="2.9" stroke-linecap="round"/><circle cx="23.8" cy="28.2" r="3.8" fill="${O}"/><circle cx="22.2" cy="26.6" r="1.4" fill="#fff"/><circle cx="40.2" cy="28.2" r="3.8" fill="${O}"/><circle cx="38.6" cy="26.6" r="1.4" fill="#fff"/><line x1="26.4" y1="44.5" x2="37.6" y2="44.5" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/>`;
  } else if (key === 'harder') {
    front = `<path d="M14 17.5 L29.5 24.2" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/><path d="M50 17.5 L34.5 24.2" stroke="${O}" stroke-width="3.6" stroke-linecap="round"/><circle cx="23.8" cy="29.2" r="3.7" fill="${O}"/><circle cx="22.2" cy="27.6" r="1.4" fill="#fff"/><circle cx="40.2" cy="29.2" r="3.7" fill="${O}"/><circle cx="38.6" cy="27.6" r="1.4" fill="#fff"/><path d="M19.5 46 Q32 35.8 44.5 46" fill="none" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/>`;
  } else if (key === 'insane') {
    front = `<path d="M11 8 L28 18.5" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/><path d="M53 8 L36 18.5" stroke="${O}" stroke-width="3.8" stroke-linecap="round"/><circle cx="24" cy="28.2" r="3.4" fill="${O}"/><circle cx="22.5" cy="26.8" r="1.3" fill="#fff"/><circle cx="40" cy="28.2" r="3.4" fill="${O}"/><circle cx="38.5" cy="26.8" r="1.3" fill="#fff"/><path d="M12 36.5 Q32 30.2 52 36.5 Q49.5 56.5 32 57.4 Q14.5 56.5 12 36.5 Z" fill="#47081d" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="32" cy="52.6" rx="8.4" ry="3.5" fill="#ff4f9e"/>`;
  } else if (key === 'demon') {
    back = `<path d="M21.5 11.5 Q12.5 9.5 8.8 2 Q18 2.8 26.5 8 Z" fill="#f2f5fb" stroke="${O}" stroke-width="3" stroke-linejoin="round"/><path d="M42.5 11.5 Q51.5 9.5 55.2 2 Q46 2.8 37.5 8 Z" fill="#f2f5fb" stroke="${O}" stroke-width="3" stroke-linejoin="round"/>`;
    front = `<path d="M13 21.2 Q22 20.5 30.5 26.2" fill="none" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/><path d="M51 21.2 Q42 20.5 33.5 26.2" fill="none" stroke="${O}" stroke-width="3.2" stroke-linecap="round"/><path d="M16.5 23.8 L30 27.6 Q29.2 34.2 21.5 34 Q17 33.4 15.8 28.4 Z" fill="#2bff3e" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><path d="M47.5 23.8 L34 27.6 Q34.8 34.2 42.5 34 Q47 33.4 48.2 28.4 Z" fill="#2bff3e" stroke="${O}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="21.5" cy="29" r="1.4" fill="#eaffd9"/><circle cx="42.5" cy="29" r="1.4" fill="#eaffd9"/><rect x="16.5" y="39.5" width="31" height="12.5" rx="4.5" fill="#ffffff" stroke="${O}" stroke-width="3"/><line x1="18" y1="46" x2="46" y2="46" stroke="${O}" stroke-width="2"/><line x1="24" y1="41" x2="24" y2="51" stroke="${O}" stroke-width="2"/><line x1="31" y1="41" x2="31" y2="51" stroke="${O}" stroke-width="2"/><line x1="38" y1="41" x2="38" y2="51" stroke="${O}" stroke-width="2"/><path d="M19 52.5 Q32 56.5 45 52.5" fill="none" stroke="#7f0012" stroke-width="3" stroke-linecap="round"/>`;
  } else {
    front = `<line x1="32" y1="5.5" x2="32" y2="58.5" stroke="${O}" stroke-width="2.2"/><circle cx="23" cy="14.8" r="1.7" fill="${O}"/><circle cx="41" cy="14.8" r="1.7" fill="${O}"/><circle cx="23" cy="49.2" r="1.7" fill="${O}"/><circle cx="41" cy="49.2" r="1.7" fill="${O}"/><circle cx="21.5" cy="31" r="8.2" fill="#063d86"/><circle cx="21.5" cy="31" r="5.5" fill="#27c9ff"/><circle cx="19.4" cy="28.8" r="1.7" fill="#d7f8ff"/><circle cx="42.5" cy="31" r="8.2" fill="#063d86"/><circle cx="42.5" cy="31" r="5.5" fill="#27c9ff"/><circle cx="40.4" cy="28.8" r="1.7" fill="#d7f8ff"/>`;
  }
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${defs}${back}<circle cx="32" cy="32" r="28.5" fill="url(#${gid})" stroke="${O}" stroke-width="3.2"/>${front}</svg>`;
}

/* ================= 状态 ================= */
const cloneLayout = (l) => JSON.parse(JSON.stringify(l));
const cloneUses = (u) => ({ ...u });

const SAVE_KEY = 'zhapi_p2b_slice_v1';
const SAVE_PREFIX = 'zhapi_family_v3_slot_';
const ACTIVE_SLOT_KEY = 'zhapi_family_v3_active';
const SLOT_COUNT = 4;
const QA_PARAMS = new URLSearchParams(location.search);
const QA_MODE = QA_PARAMS.get('qa') === '1';
if (QA_MODE) {
  window.addEventListener('error', (ev) => {
    try {
      const msg = `JS错误：${ev.message} @ ${ev.lineno}:${ev.colno}`;
      localStorage.setItem('zhapi_qa_err', msg);
      const el = document.getElementById('toast');
      if (el) { el.textContent = msg; el.classList.remove('hidden'); el.style.opacity = '1'; }
    } catch (e) { /* ignore */ }
  });
}
function freshStats() {
  return { layoutEdits: 0, layoutEditsBeforeStart: 0, layoutEditsAfterStart: 0, useChanges: 0, undoUsed: 0, pickups: 0, interactions: 0, timeouts: 0, firstNightDone: false };
}

const state = {
  phase: 'layout', // layout | night | settle
  screen: 'home', // home | setup | game
  setup: null,
  tutorial: null, // { step, total, active }
  pendingTutorial: false,
  spouseTitle: '伴侣',
  layout: cloneLayout(DEFAULT_LAYOUT),
  roomUses: cloneUses(DEFAULT_ROOM_USES),
  effects: null,
  grid: null,
  useChangeLeft: 1,
  undoStack: [],
  H: 10, B: 90, S: 510, M: BASE_BUDGET, Mmax: BASE_BUDGET,
  members: { parent: { E: 50 }, child: { E: 50 }, elder: { E: 50 }, dog: { E: 50 } },
  dockFilter: 'all',
  dockOpen: false,
  wasd: true,
  keys: {},
  queueSeed: (Date.now() & 0x7fffffff) || 1,
  sleepPlan: { parent: 'bedDouble', child: 'childBed', elder: 'bedDouble' },
  roster: ['parent', 'child', 'elder', 'dog'],
  templateId: 'default',
  parentStyle: 'lord',
  placing: null, // { itemId, x, z, rot, valid, reason, originLayout, wasPlaced }
  roomModal: { open: false, room: 'living', pendingUse: 'living' },
  panelOpen: false,
  active: null,
  night: null,
  settle: null,
  uncanny: 'standard',
  hot: false, hotTarget: 0, hotSmooth: 0, threatReason: '',
  stats: freshStats(),
  toastTimer: 0,
  nightNo: 0,
  assetPreview: null,
  pendingPreviewEvent: null,
  previewSnapshot: null,
  showcaseAll: false,
  qa: { tab: 'events', filter: 'all' },
  slotId: 1,
  money: 0,
  houseTier: 1,
  owned: [...STARTER_OWNED],
  upgrades: [],
  carried: [],
  car: false,
  achievements: {},
  collection: { events: [], wild: [], chars: [] },
  settings: { ...DEFAULT_SETTINGS },
  nightsDone: 0,
  singleNights: 0,
  mode: 'normal',
  daily: { date: '', seed: 0, best: 0, done: false },
  endless: { active: false, night: 0, bp: 90, best: 0 },
  shopFilter: 'all',
  shopStock: { key: '', day: 0, diff: 0, size: DAILY_SHOP_SIZE, ids: [] },
  shopAvailable: false,
  familyPromptPending: false,
  hotIdle: 0,
  uiOpen: null,
};

/* ================= 渲染器 / 场景 / 相机 ================= */
const canvas = $('scene-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0c11);
const camera = new THREE.PerspectiveCamera(32, 1, .1, 80);

const cam = {
  target: new THREE.Vector3(0, .45, .2),
  theta: .58, phi: .64, dist: 12.8,
  home: { tx: 0, ty: .45, tz: .2, theta: .58, phi: .64, dist: 12.8 },
  panX: 0, panZ: 0,
  curTheta: .58, curPhi: .64, curDist: 12.8, curTarget: new THREE.Vector3(0, .45, .2),
};

/* ===== 灯光 ===== */
const hemi = new THREE.HemisphereLight(0xd9e4ff, 0x2a2118, .72);
scene.add(hemi);
const ambient = new THREE.AmbientLight(0xfff1e0, .36);
scene.add(ambient);
const warmDir = new THREE.DirectionalLight(0xffdcb6, 1.15);
warmDir.position.set(5.5, 8.5, 6.5); warmDir.castShadow = true;
warmDir.shadow.mapSize.set(1024, 1024);
warmDir.shadow.camera.left = -7; warmDir.shadow.camera.right = 7; warmDir.shadow.camera.top = 7; warmDir.shadow.camera.bottom = -7;
warmDir.shadow.camera.near = 1; warmDir.shadow.camera.far = 24; warmDir.shadow.bias = -.0006;
scene.add(warmDir);
const moonDir = new THREE.DirectionalLight(0x9db8ff, .35);
moonDir.position.set(-5, 7, 4.5); moonDir.castShadow = true;
moonDir.shadow.mapSize.set(1024, 1024);
moonDir.shadow.camera.left = -7; moonDir.shadow.camera.right = 7; moonDir.shadow.camera.top = 7; moonDir.shadow.camera.bottom = -7;
moonDir.shadow.camera.near = 1; moonDir.shadow.camera.far = 24; moonDir.shadow.bias = -.0006;
scene.add(moonDir);
const hotLightA = new THREE.PointLight(0xff3b3b, 0, 9, 2); hotLightA.position.set(1.0, 2.1, 2.0); scene.add(hotLightA);
const hotLightB = new THREE.PointLight(0x7dffd6, 0, 10, 2); hotLightB.position.set(-2.2, 2.0, 1.4); scene.add(hotLightB);
// 房屋事件：对应房间的诡异绿光
const roomGlowLight = new THREE.PointLight(0x52ffae, 0, 8.5, 2); roomGlowLight.position.set(0, 1.2, 0); scene.add(roomGlowLight);
const roomGlowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ color: 0x4dffb0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
);
roomGlowPlane.rotation.x = -Math.PI / 2; roomGlowPlane.position.y = .045; roomGlowPlane.visible = false; scene.add(roomGlowPlane);
// 摆放阶段：高亮当前房间的可用区域（与碰撞校验使用同一套内缩边界）
const placeRoomPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ color: 0x67e8a5, transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide }),
);
placeRoomPlane.rotation.x = -Math.PI / 2; placeRoomPlane.position.y = .049; placeRoomPlane.visible = false; scene.add(placeRoomPlane);

/* ===== 静态房屋（支持 H1–H4 动态切换） ===== */
let house = null;
let labelsReady = false;
let roomFloorMats = {};
let roomBorderMats = {};
let photo = null;
let basePhotoTexture = null;
function rebuildHouseVisual(tier = state.houseTier || 1) {
  if (house) scene.remove(house.group);
  house = buildHouse(THREE, tier);
  scene.add(house.group);
  roomFloorMats = house.roomFloors;
  roomBorderMats = house.roomBorders;
  photo = house.photo;
  basePhotoTexture = photo.baseTexture;
  if (photo.extra) photo.extra.visible = false;
  if (labelsReady) buildRoomChips();
}
rebuildHouseVisual(1);

/* ===== 家具网格 ===== */
const furnitureRoot = new THREE.Group(); furnitureRoot.name = 'furniture-root'; scene.add(furnitureRoot);
const furnitureMeshes = {};
for (const def of FURNITURE) {
  const m = buildFurniture(THREE, def.id);
  m.userData.itemId = def.id;
  m.visible = false;
  furnitureRoot.add(m);
  furnitureMeshes[def.id] = m;
}
// 代步车（购车后显示在车位）
const carMesh = buildCar(THREE); carMesh.visible = false; scene.add(carMesh);

// 事件道具
const props = buildEventProps(THREE);
props.group.visible = true; scene.add(props.group);
props.cold.visible = false; props.papers.visible = false; props.dim.visible = false;

/* ===== 角色 ===== */
const actors = {};
function makeActor(id, name, model, opts) {
  const root = model(THREE);
  root.name = 'actor-' + id;
  if (opts.scale) root.scale.setScalar(opts.scale);
  scene.add(root);
  const kind = opts.kind || (id === 'dog' ? 'quad' : 'human');
  const actor = {
    id, name, root, parts: root.userData, kind, isDog: kind !== 'human', x: 0, z: 1, yaw: .4,
    path: [], speed: opts.speed, onArrive: null, walkPhase: Math.random() * 6,
    gesture: 0, baseYaw: .4, eventAnim: false, faceFocus: null,
    sleeping: false, sleepY: 0, sleepSpot: null,
    home: opts.home,
  };
  root.rotation.order = 'YXZ';
  root.position.set(actor.x, 0, actor.z);
  root.rotation.y = actor.yaw;
  actors[id] = actor;
  return actor;
}
makeActor('parent', '你（家长）', buildParent, { kind: 'human', speed: 2.7, home: () => findNearbyWalkable(state.grid, -2.6, 1.15, [[0, 0], [.5, .5], [-.5, .5]], 3) });
makeActor('partner', '伴侣', buildPartner, { kind: 'human', speed: 2.6, home: () => findNearbyWalkable(state.grid, -3.5, 1.35, [[0, 0], [.5, 1], [-.5, 1], [1, .5]], 3) });
makeActor('child', '孩子', buildChild, { kind: 'human', speed: 2.5, home: () => findNearbyWalkable(state.grid, .9, -.9, [[0, 0], [.5, .5], [-.5, .5], [-1.2, .2]], 3) });
makeActor('teen', '大宝', buildTeen, { kind: 'human', speed: 2.4, home: () => findNearbyWalkable(state.grid, 1.25, -.7, [[0, 0], [.5, .5], [-.5, .5], [0, 1]], 3) });
makeActor('baby', '婴儿', buildBaby, { kind: 'human', speed: 1.25, home: () => findNearbyWalkable(state.grid, -1.85, .95, [[0, 0], [.5, .5], [-.5, .5]], 3) });
makeActor('elder', '奶奶', buildElder, { kind: 'human', speed: 1.75, home: () => findNearbyWalkable(state.grid, -2.9, -.9, [[0, 0], [.5, .5], [-.5, .5]], 3) });
makeActor('elderY', '爷爷', buildElderY, { kind: 'human', speed: 2.0, home: () => findNearbyWalkable(state.grid, -.5, .55, [[0, 0], [.5, 0], [-.5, 0], [0, .5]], 3) });
makeActor('dog', '柴犬', buildDog, { kind: 'quad', speed: 3.1, scale: 1.06, home: () => dogHomeSpot() });
makeActor('cat', '黑猫', buildCat, { kind: 'quad', speed: 3.3, scale: 1.22, home: () => petHomeSpot('catTree', 'sofa', -4.8, 1.3) });
makeActor('gpig', '荷兰猪', buildGuineaPig, { kind: 'quad', speed: 2.0, scale: 1.18, home: () => petHomeSpot('childDesk', 'childBed', .9, -1.25) });
makeActor('parrot', '鹦鹉', buildParrot, { kind: 'bird', speed: 2.9, scale: 1.2, home: () => petHomeSpot('tv', 'sofa', -4.2, .95) });
const parentActor = actors.parent;
function petHomeSpot(itemId, altId, fx, fz) {
  for (const id of [itemId, altId]) {
    const p = layoutModelSpot(id, id === 'childDesk' || id === 'childBed' ? 'second' : 'living');
    if (p) {
      const s = findNearbyWalkable(state.grid, p.x + .4, p.z + .55, [[0, 0], [.4, .4], [-.4, .4], [.4, -.4], [-.4, -.4]], 3);
      if (s) return s;
    }
  }
  return findNearbyWalkable(state.grid, fx, fz, [[0, 0], [.5, .5], [-.5, .5], [0, 1]], 3);
}

function faceDir(actor, tx, tz) { actor.yaw = Math.atan2(tx - actor.x, tz - actor.z); }
function snapActor(actor, x, z) { actor.x = x; actor.z = z; actor.path = []; actor.root.position.set(x, 0, z); actor.root.position.y = 0; actor.root.rotation.x = 0; }
function wakeActor(actor) {
  if (!actor) return;
  if (actor.sleeping) {
    actor.sleeping = false; actor.root.rotation.x = 0; actor.root.position.y = 0;
    const near = findNearbyWalkable(state.grid, actor.x, actor.z, [[0, 0]], 4);
    snapActor(actor, near.x, near.z);
  }
}
function moveActorTo(actor, tx, tz, cb) {
  wakeActor(actor);
  const path = findGridPath(state.grid, actor.x, actor.z, tx, tz);
  actor.onArrive = cb || null;
  if (!path || path.length <= 1) {
    actor.path = [];
    if (!cellWalkableAt(state.grid, tx, tz)) {
      const near = findNearbyWalkable(state.grid, tx, tz, [[0, 0]], 3);
      tx = near.x; tz = near.z;
    }
    actor.x = tx; actor.z = tz; actor.root.position.set(tx, 0, tz);
    if (actor.onArrive) { const c = actor.onArrive; actor.onArrive = null; c(); }
    return true;
  }
  actor.path = path.slice(1);
  return true;
}

function dogHomeSpot() {
  const sofa = layoutModelSpot('sofa', 'living');
  if (sofa) {
    const local = new THREE.Vector3(.35, 0, 1.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), sofa.rot * Math.PI / 180);
    return findNearbyWalkable(state.grid, sofa.x + local.x, sofa.z + local.z, [[0, 0], [.5, .5], [-.5, .5], [0, 1]], 3);
  }
  return findNearbyWalkable(state.grid, -4.8, 1.2, [[0, 0]], 3);
}
function layoutModelSpot(itemId, roomId) {
  const p = state.layout[itemId];
  if (!p || !p.placed) return null;
  const def = FURNITURE_BY_ID[itemId];
  const use = state.roomUses[roomId];
  // 物理位置所在房间判断
  let room = null;
  for (const r of ROOMS) if (p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1) room = r;
  if (!room || room.id !== roomId) return null;
  if (def.fit && !def.fit.includes(use)) {
    // 仍返回位置（放错房间不生效但仍可作为焦点模型）
  }
  return { x: p.x, z: p.z, rot: p.rot || 0 };
}
function placeActorsHome(snap = true) {
  for (const id of Object.keys(actors)) {
    const a = actors[id];
    a.root.visible = state.roster.includes(id);
    a.eventAnim = false; a.faceFocus = null; a.sleeping = false; a.sleepSpot = null; a.path = []; a.onArrive = null;
    a.root.rotation.x = 0; a.root.position.y = 0; a.root.rotation.order = 'YXZ';
    if (!a.root.visible) continue;
    if (snap) {
      const h = a.home();
      const y = a.baseYaw;
      snapActor(a, h.x, h.z);
      a.yaw = y + (id === 'dog' ? -.5 : id === 'cat' ? .25 : id === 'elder' ? -.1 : 0);
      a.root.rotation.y = a.yaw;
    }
  }
}

/* ===== 睡觉安排 & 床位拥挤度（支持 6 套家庭模板 / 2–5 人） ===== */
const HUMAN_SET = new Set(['parent', 'partner', 'child', 'teen', 'baby', 'elder', 'elderY']);
function humanIds() { return state.roster.filter((id) => HUMAN_SET.has(id)); }
const SLEEP_BEDS = {
  bedDouble: { name: '双人床', cap: 2, y: .61, zFeet: .92, spread: .42 },
  childBed: { name: '儿童床', cap: 1, y: .57, zFeet: .62, spread: .25 },
};
const FLOOR_CAP = 3;
function computeSleepInfo() {
  const placedBeds = ['bedDouble', 'childBed'].filter(id => state.layout[id] && state.layout[id].placed);
  const groups = { bedDouble: [], childBed: [], floor: [] };
  const memberInfo = {};
  const humans = humanIds();
  for (const id of humans) {
    const want = state.sleepPlan[id] || 'bedDouble';
    let bed = want;
    if (want === 'floor') bed = 'floor';
    else if (!placedBeds.includes(bed)) bed = placedBeds[0] || 'floor';
    groups[bed].push(id);
    memberInfo[id] = { wanted: want, bedId: bed };
  }
  for (const bedId of ['bedDouble', 'childBed', 'floor']) {
    const arr = groups[bedId];
    const cap = bedId === 'floor' ? FLOOR_CAP : SLEEP_BEDS[bedId].cap;
    const overload = Math.max(0, arr.length - cap);
    const tier = Math.min(2, overload);
    const mult = [1, .75, .5][tier];
    const startPenalty = [0, 15, 25][tier];
    const baseLabel = bedId === 'floor' ? '打地铺' : '舒适';
    const label = tier === 0 ? baseLabel : tier === 1 ? (bedId === 'floor' ? '地铺拥挤' : '拥挤') : (bedId === 'floor' ? '地铺太挤' : '太挤');
    arr.forEach((id, i) => {
      memberInfo[id] = { ...memberInfo[id], index: i, count: arr.length, cap, overload, tier, mult, startPenalty, label, isFloor: bedId === 'floor' };
    });
  }
  for (const id of state.roster) {
    if (!HUMAN_SET.has(id)) memberInfo[id] = { bedId: 'pet', label: '宠物位', mult: 1, startPenalty: 0, tier: 0, count: 1, cap: 1, isFloor: false };
  }
  return { groups, memberInfo, placedBeds };
}
function floorSpotFor(id) {
  const humans = humanIds();
  const idx = Math.max(0, humans.indexOf(id));
  // 客厅打地铺：头朝客厅内侧、脚朝电视墙，避开入口与主要家具
  const spots = [[-1.15, 1.25], [-.28, 1.25], [.6, 1.25], [1.35, 1.25]];
  const p = spots[idx % spots.length];
  return { x: p[0], z: p[1], yaw: Math.PI, y: .06, floor: true };
}
function sleepSpotFor(id, info) {
  if (!humanIds().includes(id)) return null;
  const mi = info.memberInfo[id];
  if (!mi || mi.isFloor) return floorSpotFor(id);
  const bed = state.layout[mi.bedId];
  if (!bed) return floorSpotFor(id);
  const cfg = SLEEP_BEDS[mi.bedId];
  let xs = [0];
  if (mi.count === 2) xs = [-cfg.spread, cfg.spread];
  else if (mi.count >= 3) xs = [-cfg.spread, 0, cfg.spread, cfg.spread * 1.8];
  const lx = xs[Math.min(mi.index, xs.length - 1)];
  const bedYaw = -(bed.rot || 0) * Math.PI / 180;
  const v = new THREE.Vector3(lx, 0, cfg.zFeet).applyAxisAngle(new THREE.Vector3(0, 1, 0), bedYaw);
  return { x: bed.x + v.x, z: bed.z + v.z, yaw: bedYaw, y: cfg.y, floor: false, bedId: mi.bedId, rot: bed.rot || 0 };
}
function putHumansToSleep() {
  const info = computeSleepInfo();
  for (const id of humanIds()) {
    const a = actors[id];
    const sp = sleepSpotFor(id, info);
    if (!a || !sp) continue;
    a.path = []; a.onArrive = null; a.eventAnim = false; a.faceFocus = null;
    a.x = sp.x; a.z = sp.z; a.yaw = sp.yaw; a.sleepY = sp.y; a.sleepSpot = sp;
    a.sleeping = true;
    a.root.position.set(sp.x, sp.y, sp.z);
    a.root.rotation.order = 'YXZ';
    a.root.rotation.set(-Math.PI / 2, sp.yaw, 0);
  }
}
function freshMembers(initE = 0, sleepInfo = null) {
  const out = {};
  for (const id of state.roster) {
    const penalty = HUMAN_SET.has(id) && sleepInfo?.memberInfo?.[id] ? sleepInfo.memberInfo[id].startPenalty : 0;
    out[id] = { E: clamp(50 - penalty + initE, 0, 100) };
  }
  return out;
}
function resolutionBonusFor(memberId) {
  if (state.phase !== 'night') return { h: 5, e: 8, mult: 1, label: '舒适' };
  const info = computeSleepInfo();
  const mi = info.memberInfo[memberId] || { mult: 1, label: '舒适' };
  return { h: Math.max(1, Math.round(5 * mi.mult)), e: Math.max(1, Math.round(8 * mi.mult)), mult: mi.mult, label: mi.label, tier: mi.tier || 0 };
}

/* ===== 相机控制（不依赖 OrbitControls） ===== */
let drag = null;
function hitFurnitureAt(e) {
  setRayFromEvent(e);
  const hits = raycaster.intersectObjects(Object.values(furnitureMeshes).filter(m => m.visible), true);
  for (const h of hits) {
    let o = h.object;
    while (o) {
      if (o.userData && o.userData.itemId) return o.userData.itemId;
      o = o.parent;
    }
  }
  return null;
}
function setupCameraControls() {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    hideTip();
    drag = { btn: e.button, shift: e.shiftKey, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now(), mode: null };
    if (e.button === 0 && state.phase === 'layout' && !state.roomModal.open && !state.panelOpen) {
      if (state.placing) {
        drag.mode = 'ghost';
        const fp = floorPointFromEvent(e);
        if (fp) tryMoveGhost(fp.x, fp.z, true);
      } else {
        const fid = hitFurnitureAt(e);
        if (fid) {
          startPlacement(fid, { fresh: false });
          drag.mode = 'ghost';
          const fp = floorPointFromEvent(e);
          if (fp) tryMoveGhost(fp.x, fp.z, true);
        }
      }
    }
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    if (drag.mode === 'ghost') {
      if (state.placing && drag.moved > 2) {
        const fp = floorPointFromEvent(e);
        if (fp) tryMoveGhost(fp.x, fp.z, true);
      }
      return;
    }
    if (drag.btn === 2 || drag.shift || drag.btn === 1) {
      if (state.placing) return;
      // 平移
      const s = cam.dist * .0011;
      const ct = Math.cos(cam.curTheta), st = Math.sin(cam.curTheta);
      cam.home.tx = clamp(cam.home.tx - (dx * ct + dy * st) * s, -3.6, 3.6);
      cam.home.tz = clamp(cam.home.tz - (-dx * st + dy * ct) * s, -2.2, 2.2);
    } else {
      cam.home.theta -= dx * .0052;
      cam.home.phi = clamp(cam.home.phi + dy * .0038, .32, 1.12);
    }
  });
  const endDrag = (e) => {
    if (!drag) return;
    const d = drag;
    const moved = d.moved, dur = performance.now() - d.t;
    drag = null;
    if (d.mode === 'ghost') {
      // 拖动结束：保留预览位置，等待「确认 / 旋转 / 取消」
      if (state.placing && moved > 2) { const fp = floorPointFromEvent(e); if (fp) tryMoveGhost(fp.x, fp.z, true); }
      return;
    }
    if (moved < 7 && dur < 650 && e.button === 0) handleClickCanvas(e);
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.home.dist = clamp(cam.home.dist * (1 + Math.sign(e.deltaY) * .075), 6.8, 18.5);
  }, { passive: false });
}
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const clickPoint = new THREE.Vector3();
function setRayFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
}
function floorPointFromEvent(e) {
  setRayFromEvent(e);
  const hit = raycaster.ray.intersectPlane(floorPlane, clickPoint);
  if (!hit) return null;
  return { x: hit.x, z: hit.z };
}
function handleClickCanvas(e) {
  if (state.roomModal.open || state.panelOpen || state.settle) return;
  const fp = floorPointFromEvent(e);
  if (!fp) return;
  if (state.phase === 'layout' && state.placing) {
    tryMoveGhost(fp.x, fp.z);
    return;
  }
  if (state.phase === 'layout') {
    // 点已摆家具进入移动（pointerdown 已优先处理，这里作兜底）
    const id = hitFurnitureAt(e);
    if (id) { startPlacement(id, { fresh: false }); return; }
  }
  if (state.phase === 'night' && !state.panelOpen) {
    if (state.active && state.active.pendingInteract) return;
    movePlayerByClick(fp.x, fp.z);
  }
}
function movePlayerByClick(wx, wz) {
  if (state.phase !== 'night' || state.panelOpen) return;
  if (state.active && state.active.pendingInteract) return;
  wakeActor(parentActor);
  parentActor.onArrive = null; parentActor.eventAnim = false; parentActor.faceFocus = null; parentActor.gesture = 0;
  const near = findNearbyWalkable(state.grid, wx, wz, [[0, 0]], 3);
  moveActorTo(parentActor, near.x, near.z, () => {
    const ev = state.active;
    if (ev && !state.panelOpen && state.phase === 'night' && !ev.pendingInteract) {
      const d = Math.hypot(parentActor.x - ev.ringPos.x, parentActor.z - ev.ringPos.z);
      if (d <= 1.05) openActionPanel();
    }
  });
  sfx('click');
}
function resetCameraHome(snap = false) {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const ext = Math.max(0, (FOOTPRINT.x1 - 5.5));
  const baseDist = aspect < .95 ? 25.2 : aspect < 1.3 ? 16.4 : 12.8;
  cam.home.tx = ext / 2; cam.home.ty = .42; cam.home.tz = .15;
  if (aspect < .95) { cam.home.theta = .5; cam.home.phi = .8; cam.home.dist = baseDist * (1 + ext * .075); cam.home.tx = ext / 2 + .2; cam.home.tz = .05; }
  else if (aspect < 1.3) { cam.home.theta = .54; cam.home.phi = .72; cam.home.dist = baseDist * (1 + ext * .065); }
  else { cam.home.theta = .58; cam.home.phi = .64; cam.home.dist = baseDist * (1 + ext * .065); }
  if (snap) { cam.curTheta = cam.home.theta; cam.curPhi = cam.home.phi; cam.curDist = cam.home.dist; cam.curTarget.set(cam.home.tx, cam.home.ty, cam.home.tz); }
}

/* ================= 家具与布局同步 ================= */
function syncFurnitureMeshes() {
  for (const def of FURNITURE) {
    const p = state.layout[def.id];
    const mesh = furnitureMeshes[def.id];
    const show = !!(p && p.placed);
    mesh.visible = show;
    if (show) {
      mesh.position.set(p.x, 0, p.z);
      mesh.rotation.y = -(p.rot || 0) * Math.PI / 180;
    }
  }
}
function flexUseForTemplate(tplId, roster = state.roster) {
  if (tplId === CUSTOM_TEMPLATE_ID) return flexUseForRoster(roster);
  if (tplId === 'zoo') return 'petRoom';
  if (tplId === 'oldyoung') return 'elderRoom';
  if (tplId === 'newparents') return 'babyRoom';
  return 'kids';
}
function ensureTierRoomUses(tier, tplId = state.templateId, roster = state.roster) {
  if (tier >= 2 && !state.roomUses.flex) state.roomUses.flex = flexUseForTemplate(tplId, roster);
  if (tier >= 3 && !state.roomUses.study) state.roomUses.study = 'study';
  if (tier >= 4 && !state.roomUses.guest) state.roomUses.guest = 'guest';
}
function applyHouseTier(tier, opts = {}) {
  const t = Math.max(1, Math.min(4, Number(tier) || 1));
  state.houseTier = t;
  setHouseTier(t);
  ensureTierRoomUses(t);
  rebuildHouseVisual(t);
  // 车辆位置：H4 停在客房前车位，否则在阳台外
  carMesh.visible = !!state.car;
  if (state.car) carMesh.position.set(t >= 4 ? 10.0 : 6.4, .02, t >= 4 ? 1.45 : 3.72);
  if (state.phase === 'layout' && state.effects) {
    state.Mmax = budgetBase(); state.M = state.Mmax;
  }
  if (opts.camera !== false) resetCameraHome(!!opts.snap);
  if ($('room-chips')) buildRoomChips();
  syncRoomColors();
  computeDerived();
  if (state.phase === 'layout') state.S = state.effects.smax;
  if (opts.commit !== false) {
    commitAll();
    if (state.screen === 'game') { updateActorBadges(); renderRoomChipsStatic(); projectLabels(); }
  }
}
function syncRoomColors(uses = state.roomUses) {
  for (const room of ROOMS) {
    const use = USES[uses[room.id]];
    if (!use) continue;
    const mat = roomFloorMats[room.id];
    if (mat) { mat.color.set(use.floorTint); }
    const bm = roomBorderMats[room.id];
    if (bm) for (const m of bm) { m.color.set(use.color); m.emissive.set(use.color); }
  }
}
function computeDerived() {
  state.effects = evalLayout(state.layout, state.roomUses);
  state.grid = buildNavGrid(state.layout, NAV_PAD);
}
function livePreviewLayout() {
  if (state.phase === 'layout' && state.placing) {
    const pl = state.placing;
    const l = cloneLayout(state.layout);
    if (pl.valid) l[pl.itemId] = { placed: true, x: pl.x, z: pl.z, rot: pl.rot };
    else if (pl.originWasPlaced) l[pl.itemId] = { ...pl.originLayout[pl.itemId] };
    return l;
  }
  return state.layout;
}
function livePreviewUses() {
  if (state.roomModal.open) {
    return { ...state.roomUses, [state.roomModal.room]: state.roomModal.pendingUse };
  }
  return state.roomUses;
}
function previewEffects() {
  return evaluateLayout(livePreviewLayout(), livePreviewUses(), getContext().mods, metaCtx());
}
function freshQueueSeed() { return ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) & 0x7fffffff) || 1; }
let _ctxCache = null;
function currentNightNo() {
  return (state.phase === 'night' || state.phase === 'settle') ? state.nightNo : state.nightNo + 1;
}
function getContext() {
  const n = currentNightNo();
  const key = `${state.queueSeed}:${n}`;
  if (!_ctxCache || _ctxCache.key !== key) {
    const ctx = getNightContext(n, state.queueSeed);
    ctx.key = key;
    _ctxCache = ctx;
  }
  return _ctxCache;
}
function currentTier() { return HOUSE_TIERS[Math.max(0, Math.min(3, (state.houseTier || 1) - 1))]; }
function budgetBase() { return (currentTier()?.budget || BASE_BUDGET) + ((state.houseTier || 1) >= 4 ? 10 : 0); }
function metaCtx() { return { carried: state.carried, upgrades: state.upgrades, car: state.car, houseTier: state.houseTier }; }
function evalLayout(layout, uses) {
  return evaluateLayout(layout, uses, getContext().mods, metaCtx());
}
function queueFor(uses, effects) {
  const raw = buildNightQueue(uses, makeRng(state.queueSeed), effects?.night || null, state.roster);
  return raw.map((q) => {
    const def = EVENTS[q.eventId];
    const roomId = q.roomId;
    const roomUse = uses[roomId] || def.use;
    const info = effectiveEventInfo(def, roomUse, effects);
    return { eventId: def.id, def, roomId, roomUse, info };
  });
}
function pushUndo(snapshotLayout) {
  state.undoStack.push({
    layout: cloneLayout(snapshotLayout || state.layout),
    roomUses: cloneUses(state.roomUses),
    useChangeLeft: state.useChangeLeft,
  });
  if (state.undoStack.length > 20) state.undoStack.shift();
}
function undoLast() {
  if (state.phase !== 'layout') { toast('夜班中不能撤销布局改动'); return; }
  if (state.placing) cancelPlacement(true);
  const snap = state.undoStack.pop();
  if (!snap) { toast('没有可撤销的改动'); return; }
  state.layout = cloneLayout(snap.layout);
  state.roomUses = cloneUses(snap.roomUses);
  state.useChangeLeft = snap.useChangeLeft;
  state.stats.undoUsed++;
  commitAll();
  toast('↶ 已撤销上一步');
  sfx('click');
}

// 推荐布局
function applyRecommended() {
  if (state.phase !== 'layout') return;
  if (state.placing) cancelPlacement(true);
  pushUndo();
  state.dockFilter = 'all';
  state.layout = cloneLayout(RECOMMENDED_LAYOUT);
  state.stats.layoutEdits++;
  if (!state.stats.firstNightDone) state.stats.layoutEditsBeforeStart++;
  else state.stats.layoutEditsAfterStart++;
  commitAll();
  toast('✨ 已套用推荐布局（本夜预估已更新）');
  sfx('select');
}

/* ================= 摆放阶段 ================= */
let ghostMesh = null, ghostPad = null;
function disposeGhost() {
  if (ghostMesh) { scene.remove(ghostMesh); ghostMesh = null; }
  if (ghostPad) { scene.remove(ghostPad); ghostPad = null; }
  placeRoomPlane.visible = false;
}
function startPlacement(itemId, { fresh = true } = {}) {
  if (state.phase !== 'layout') return;
  if (!state.dockOpen) openDock();
  if (state.roomModal.open) { closeRoomModal(); updateHUD(); }
  const def = FURNITURE_BY_ID[itemId];
  if (!def) return;
  if (state.placing && state.placing.itemId === itemId && !fresh) { /* re-grab */ }
  if (state.placing) cancelPlacement(true);
  const cur = state.layout[itemId];
  const wasPlaced = !!(cur && cur.placed);
  let x, z, rot;
  if (wasPlaced && !fresh) { x = cur.x; z = cur.z; rot = cur.rot || 0; }
  else if (wasPlaced && fresh) { x = cur.x; z = cur.z; rot = cur.rot || 0; }
  else {
    // 库存 → 放到推荐位（若合法），否则放到适配房间中心
    const rec = def.recommended;
    x = rec.x; z = rec.z; rot = rec.rot || 0;
    const v = checkPlacement(def, x, z, rot, itemId);
    if (!v.valid) {
      const fitRoom = ROOMS.find(r => def.fit.includes(state.roomUses[r.id])) || ROOMS[0];
      x = snapCoord((fitRoom.x0 + fitRoom.x1) / 2); z = snapCoord((fitRoom.z0 + fitRoom.z1) / 2); rot = 0;
    }
  }
  const originLayout = cloneLayout(state.layout);
  const originWasPlaced = wasPlaced;
  const baseEffects = evalLayout(originLayout, state.roomUses);
  // 从当前有效布局中移除该件（避免自碰撞 / 便于比较）
  state.layout[itemId] = { placed: false, x: -9, z: -9, rot: 0 };
  state.placing = { itemId, x: snapCoord(x), z: snapCoord(z), rot: normDeg(rot), valid: false, reason: '', originLayout, originWasPlaced, baseEffects };
  if (!originWasPlaced) state.stats.layoutEdits = state.stats.layoutEdits; // count on confirm only
  updateGhostValidity();
  buildGhost();
  commitVisualForPlacement();
  updateHUD();
  renderAllBuildUI();
  sfx('click');
}
function checkPlacement(def, x, z, rot, itemId) {
  return validatePlacement(state.layout, state.roomUses, def, x, z, rot, itemId);
}
function updateGhostValidity() {
  const pl = state.placing; if (!pl) return;
  const def = FURNITURE_BY_ID[pl.itemId];
  const v = checkPlacement(def, pl.x, pl.z, pl.rot, pl.itemId);
  pl.valid = v.valid; pl.reason = v.reason || '';
  const room = findRoomOfBox(def, pl.x, pl.z, pl.rot);
  pl.roomId = room ? room.id : null;
  pl.active = !!(room && def.fit.includes(state.roomUses[room.id]));
}
function findRoomOfBox(def, x, z, rot) {
  // 使用 footprint 中心点所在房间（validatePlacement 已保证整个 OBB 在房间内）
  for (const r of ROOMS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
  return null;
}
function buildGhost() {
  disposeGhost();
  const pl = state.placing; if (!pl) return;
  const def = FURNITURE_BY_ID[pl.itemId];
  const m = buildFurniture(THREE, pl.itemId);
  m.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.material = o.material.clone();
      o.material.transparent = true;
      o.material.opacity = .72;
    }
  });
  ghostMesh = m;
  ghostPad = new THREE.Mesh(
    new THREE.PlaneGeometry(def.footprint[0], def.footprint[1]),
    new THREE.MeshBasicMaterial({ color: 0x67e8a5, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }),
  );
  ghostPad.rotation.x = -Math.PI / 2;
  scene.add(ghostPad); scene.add(ghostMesh);
  updateGhostVisual();
}
function updateGhostVisual() {
  const pl = state.placing;
  if (!pl || !ghostMesh || !ghostPad) return;
  const def = FURNITURE_BY_ID[pl.itemId];
  const col = pl.valid ? (pl.active ? 0x67e8a5 : 0xffd166) : 0xff5a5a;
  ghostMesh.position.set(pl.x, 0, pl.z);
  ghostMesh.rotation.y = -(pl.rot || 0) * Math.PI / 180;
  ghostMesh.traverse((o) => {
    if (o.isMesh && o.material && o.material.transparent) {
      if (o.material.emissive) { o.material.emissive.setHex(col); o.material.emissiveIntensity = .25; }
    }
  });
  ghostPad.position.set(pl.x, .051, pl.z);
  ghostPad.rotation.z = (pl.rot || 0) * Math.PI / 180;
  ghostPad.material.color.setHex(col);
  // 当前房间可用区域高亮：与 validatePlacement 的 roomInterior 完全一致
  const room = pl.roomId ? ROOM_BY_ID[pl.roomId] : null;
  if (room) {
    const it = roomInterior(room);
    placeRoomPlane.visible = true;
    placeRoomPlane.scale.set(it.x1 - it.x0, it.z1 - it.z0, 1);
    placeRoomPlane.position.set((it.x0 + it.x1) / 2, .049, (it.z0 + it.z1) / 2);
    placeRoomPlane.material.color.setHex(col);
    placeRoomPlane.material.opacity = pl.valid ? .09 : .16;
  } else placeRoomPlane.visible = false;
  // 状态
  const st = $('pc-status');
  if (st) {
    if (!pl.valid) { st['innerHTML'] = `<span style="color:#ffadad">✗ ${pl.reason || '此处不可放置'}</span>`; }
    else if (!pl.active) { st['innerHTML'] = `<span style="color:#ffe1a1">⚠ 可放置 · 但未适配「${USES[state.roomUses[pl.roomId]].name}」不生效</span>`; }
    else { st['innerHTML'] = `<span style="color:#9df5c4">✓ 可放置 · 生效于「${USES[state.roomUses[pl.roomId]].name}」</span>`; }
  }
  const bc = $('btn-confirm-place'); if (bc) bc.disabled = !pl.valid;
  const pcName = $('pc-item-name');
  const fpos = (v) => String(Math.round(v * 100) / 100);
  if (pcName) pcName.textContent = `${def.icon} ${def.name} · ${fpos(pl.x)}, ${fpos(pl.z)} · ${pl.rot}°`;
}
function tryMoveGhost(wx, wz, silent = false) {
  const pl = state.placing; if (!pl) return;
  const nx = clamp(snapCoord(wx), FOOTPRINT.x0 + .1, FOOTPRINT.x1 - .1);
  const nz = clamp(snapCoord(wz), FOOTPRINT.z0 + .1, FOOTPRINT.z1 - .1);
  if (nx === pl.x && nz === pl.z) return;
  pl.x = nx; pl.z = nz;
  updateGhostValidity();
  updateGhostVisual();
  updatePlacementUI();
  renderPreview();
  updateHUD();
  projectLabels();
  if (!silent) sfx('click');
}
function rotateGhost(dir) {
  const pl = state.placing; if (!pl) return;
  pl.rot = normDeg(pl.rot + dir * 45);
  updateGhostValidity();
  // 旋转后若越界/重叠，尝试就近平移一格
  if (!pl.valid) {
    const def = FURNITURE_BY_ID[pl.itemId];
    // 以 5cm 步长就近寻找可放置位置（贴墙旋转后会自动靠墙对齐）
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    outer: for (let r = 1; r <= 12; r++) for (const [ux, uz] of dirs) {
      const dx = snapCoord(ux * r * PLACE_GRID), dz = snapCoord(uz * r * PLACE_GRID);
      const v = checkPlacement(def, pl.x + dx, pl.z + dz, pl.rot, pl.itemId);
      if (v.valid) { pl.x = snapCoord(pl.x + dx); pl.z = snapCoord(pl.z + dz); break outer; }
    }
    updateGhostValidity();
  }
  updateGhostVisual();
  updatePlacementUI();
  renderPreview();
  updateHUD();
  projectLabels();
}
function commitPlacement() {
  const pl = state.placing; if (!pl) return;
  updateGhostValidity();
  if (!pl.valid) {
    toast(`✗ 此处不可放置：${pl.reason || '调整位置 / 朝向后再确认'}`);
    const pc = $('place-controls'); pc?.classList.add('shake');
    setTimeout(() => pc?.classList.remove('shake'), 350);
    sfx('absurd');
    return;
  }
  pushUndo(pl.originLayout);
  state.layout[pl.itemId] = { placed: true, x: pl.x, z: pl.z, rot: pl.rot };
  state.stats.layoutEdits++;
  if (!state.stats.firstNightDone) state.stats.layoutEditsBeforeStart++; else state.stats.layoutEditsAfterStart++;
  const active = pl.active, name = FURNITURE_BY_ID[pl.itemId].name, useName = pl.roomId ? USES[state.roomUses[pl.roomId]].name : '';
  state.placing = null;
  disposeGhost();
  commitAll();
  toast(active ? `✓ ${name} 已摆进「${useName}」并生效` : `⚠ ${name} 已摆放，但「${useName}」不生效`);
  sfx('match');
}
function cancelPlacement(silent = false) {
  const pl = state.placing; if (!pl) return;
  state.layout = cloneLayout(pl.originLayout);
  state.placing = null;
  disposeGhost();
  commitAll();
  if (!silent) { toast('已取消摆放'); sfx('click'); }
}
function stowPlacing() {
  const pl = state.placing; if (!pl) return;
  // 若当前物品是已摆的，收回；若是库存中的，仅取消
  if (!pl.originWasPlaced) { cancelPlacement(); return; }
  pushUndo(pl.originLayout);
  state.layout[pl.itemId] = { placed: false, x: -9, z: -9, rot: 0 };
  state.stats.layoutEdits++;
  if (!state.stats.firstNightDone) state.stats.layoutEditsBeforeStart++; else state.stats.layoutEditsAfterStart++;
  const name = FURNITURE_BY_ID[pl.itemId].name;
  state.placing = null;
  disposeGhost();
  commitAll();
  toast(`📥 ${name} 已收回库存（本夜预估已更新）`);
  sfx('click');
}
function commitVisualForPlacement() {
  syncFurnitureMeshes();
  // 正在摆放的家具网格隐藏（由 ghost 代替）
  if (state.placing) { const m = furnitureMeshes[state.placing.itemId]; if (m) m.visible = false; }
  computeDerived();
  updateHUD();
  renderAllBuildUI();
}
function commitAll() {
  syncFurnitureMeshes();
  syncRoomColors();
  computeDerived();
  // 布局阶段把 S 展示为可睡上限
  if (state.phase === 'layout') {
    state.S = state.effects.smax;
    state.Mmax = budgetBase();
    state.M = state.Mmax;
  }
  // 夜班中房间用途不可改；确保演员不在新家具里（若在则就近挪到可行走格）
  for (const a of Object.values(actors)) {
    if (!cellWalkableAt(state.grid, a.x, a.z)) {
      const near = findNearbyWalkable(state.grid, a.x, a.z, [[0, 0]], 4);
      snapActor(a, near.x, near.z);
    }
  }
  updateHUD();
  renderAllBuildUI();
  renderRoomChipsStatic();
}

/* ================= 房间用途修改 ================= */
function openRoomModal(roomId) {
  if (state.phase !== 'layout') return;
  if (state.placing) cancelPlacement(true);
  const rmDef = ROOM_BY_ID[roomId];
  if (!rmDef || rmDef.editable === false) { toast('该房间为固定用途，不可切换'); return; }
  const rid = roomId;
  state.roomModal = { open: true, room: rid, pendingUse: state.roomUses[rid] };
  $('room-modal').classList.remove('hidden');
  renderRoomModal();
  sfx('click');
}
function closeRoomModal() {
  state.roomModal.open = false;
  $('room-modal').classList.add('hidden');
  if (state.phase === 'layout') { renderPreview(); updateHUD(); }
}
function applyRoomUseChange() {
  const rm = state.roomModal; if (!rm.open) return;
  if (state.roomUses[rm.room] === rm.pendingUse) { toast('用途没有变化'); return; }
  if (state.useChangeLeft <= 0) { toast('本夜免费改动次数已用完（可先撤销上一步）'); return; }
  pushUndo();
  state.roomUses[rm.room] = rm.pendingUse;
  state.useChangeLeft--;
  state.stats.useChanges++;
  closeRoomModal();
  commitAll();
  toast(`🚪 「${ROOM_BY_ID[rm.room].name}」用途已改为「${USES[rm.pendingUse].name}」；本夜剩余改动 ${state.useChangeLeft} 次`);
  sfx('match');
}
/* ================= 音频 / Toast ================= */
function sfx(name) {
  try { if (window.AudioDirector && window.AudioDirector.playSfx) window.AudioDirector.playSfx(name); } catch (e) { /* ignore */ }
  try { if (state.settings?.vibration && (name === 'faceUp' || name === 'absurd' || name === 'match') && navigator.vibrate) navigator.vibrate(name === 'absurd' ? [18, 30, 18] : 14); } catch (e) { /* ignore */ }
}
let toastSeq = 0;
function toast(msg, ms = 2700) {
  const el = $('toast'); if (!el) return;
  el['innerHTML'] = msg;
  el.classList.remove('hidden');
  el.style.opacity = '1';
  const seq = ++toastSeq;
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { if (seq === toastSeq) el.classList.add('hidden'); }, ms);
}
function syncAudioScene() {
  try {
    const A = window.AudioDirector; if (!A) return;
    let sceneKey = 'night';
    if (state.phase === 'settle') sceneKey = 'morning';
    else if (state.hot) sceneKey = 'hot';
    A.setScene(sceneKey);
  } catch (e) { /* ignore */ }
}
function updateMuteBtn() {
  const b = $('btn-mute'); if (!b) return;
  let muted = false;
  try { muted = !!(window.AudioDirector && window.AudioDirector.isMuted && window.AudioDirector.isMuted()); } catch (e) { /* ignore */ }
  b.textContent = muted ? '🔇 音乐' : '🔊 音乐';
  b.title = muted ? '音乐已静音' : '音乐开启';
}

/* ================= 提示气泡（点击 / 悬停才显示说明） ================= */
let tipAnchor = null;
function positionTip(anchor) {
  const tip = $('info-popover'); if (!tip || !anchor) return;
  const r = anchor.getBoundingClientRect();
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  let left = clamp(r.left + r.width / 2 - tw / 2, 8, Math.max(8, window.innerWidth - tw - 8));
  let top = r.bottom + 6;
  if (top + th > window.innerHeight - 8) top = Math.max(8, r.top - th - 6);
  tip.style.left = `${left}px`; tip.style.top = `${top}px`;
}
function showTipFor(anchor) {
  const tip = $('info-popover'); if (!tip || !anchor || !anchor.dataset.tip) return;
  tip['innerHTML'] = anchor.dataset.tip;
  tip.classList.remove('hidden');
  tipAnchor = anchor;
  positionTip(anchor);
}
function hideTip() {
  const tip = $('info-popover'); if (!tip) return;
  tip.classList.add('hidden');
  tipAnchor = null;
}
function closeMoreMenu() { $('more-menu')?.classList.add('hidden'); }
function toggleMoreMenu() {
  const m = $('more-menu'); if (!m) return;
  const willOpen = m.classList.contains('hidden');
  if (willOpen) { hideTip(); m.classList.remove('hidden'); } else m.classList.add('hidden');
}
function initTips() {
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const a = e.target.closest && e.target.closest('[data-tip]');
    if (a) showTipFor(a);
  });
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch' || !tipAnchor) return;
    const a = e.target.closest && e.target.closest('[data-tip]');
    if (a === tipAnchor) {
      const to = e.relatedTarget;
      if (!(to && tipAnchor.contains(to))) hideTip();
    }
  });
  document.addEventListener('click', (e) => {
    // 桌面鼠标由 hover 负责；触摸设备（无 hover）点击切换说明气泡
    if (window.matchMedia('(hover: hover)').matches) return;
    const a = e.target.closest && e.target.closest('.stat[data-tip], .member-card[data-tip], .chip[data-tip]');
    if (a) {
      e.stopPropagation();
      if (tipAnchor === a) hideTip(); else showTipFor(a);
    } else if (tipAnchor && !(e.target.closest && e.target.closest('#info-popover'))) hideTip();
  });
  document.addEventListener('focusin', (e) => {
    const a = e.target.closest && e.target.closest('.stat[data-tip], .chip[data-tip]');
    if (a && window.matchMedia('(hover:hover)').matches) showTipFor(a);
  });
  window.addEventListener('resize', hideTip);
  window.addEventListener('scroll', hideTip, true);
}

/* ================= 家庭成员心情面板（手机下方 / 网页右侧） ================= */
const MOOD_STATE_LABEL = { easy: '平静', normal: '疑惑', hard: '委屈', harder: '炸毛', insane: '冷战', demon: '暴走' };
function updateMoodPanel() {
  const panel = $('mood-panel'); if (!panel) return;
  const show = state.phase === 'night';
  panel.classList.toggle('hidden', !show);
  if (!show) return;
  const ev = state.active;
  const houseEv = !!(ev && isHouseEvent(ev.def));
  const sleepInfo = computeSleepInfo();
  let html = '';
  for (const id of state.roster) {
    const m = state.members[id] || { E: 50 };
    const fk = faceKeyForE(m.E);
    const st = MOOD_STATE_LABEL[fk] || '平静';
    const alert = !!(ev && ev.def.member === id);
    const low = m.E < 39;
    const isHuman = HUMAN_SET.has(id);
    const tip = `${MEMBER_SHORT[id] || id}：${st}（E ${Math.round(m.E)}）${isHuman && sleepInfo.memberInfo[id] ? `<br>床位：${sleepInfo.memberInfo[id].label}` : ''}${alert ? '<br>当前事件与该成员有关' : ''}`;
    html += `<div class="member-card${alert ? ' alert' : ''}${low ? ' low' : ''}" data-tip="${tip.replace(/"/g, '&quot;')}">${alert ? '<span class="mc-flag">❗</span>' : ''}<span class="mc-face">${faceSVGByKey(fk)}</span><span class="mc-info"><span class="mc-name">${MEMBER_SHORT[id]}</span><span class="mc-state">${alert ? '需要处理' : st}</span></span></div>`;
  }
  panel['innerHTML'] = html;
}

/* ================= 睡觉安排弹窗 ================= */
function openSleepModal() {
  if (state.phase !== 'layout') return;
  if (state.placing) cancelPlacement(true);
  closeMoreMenu();
  hideTip();
  $('sleep-modal').classList.remove('hidden');
  renderSleepModal();
  sfx('click');
}
function closeSleepModal() { $('sleep-modal').classList.add('hidden'); }
function buildAutoSleepPlan() {
  const humans = humanIds();
  const placedBeds = ['bedDouble', 'childBed'].filter(id => state.layout[id]?.placed);
  const cap = { bedDouble: 2, childBed: 1, floor: FLOOR_CAP };
  const count = { bedDouble: 0, childBed: 0, floor: 0 };
  const pref = { baby: 'bedDouble', child: 'childBed', teen: 'childBed', elderY: 'childBed', parent: 'bedDouble', partner: 'bedDouble', elder: 'bedDouble' };
  const plan = {};
  const order = [...humans].sort((a, b) => (a === 'parent' ? -1 : b === 'parent' ? 1 : 0));
  for (const id of order) {
    let want = pref[id] || 'bedDouble';
    if (want !== 'floor' && !placedBeds.includes(want)) want = placedBeds[0] || 'floor';
    if (want !== 'floor' && count[want] < cap[want]) plan[id] = want;
    else if (want !== 'floor') {
      const other = want === 'bedDouble' ? 'childBed' : 'bedDouble';
      if (placedBeds.includes(other) && count[other] < cap[other]) plan[id] = other;
      else if (want === 'childBed' && count.bedDouble < cap.bedDouble) plan[id] = 'bedDouble';
      else plan[id] = 'floor';
    } else plan[id] = 'floor';
    count[plan[id]]++;
  }
  return plan;
}
function renderSleepModal() {
  const info = computeSleepInfo();
  const counts = { bedDouble: info.groups.bedDouble.length, childBed: info.groups.childBed.length, floor: info.groups.floor.length };
  let html = '';
  html += humanIds().map((id) => {
    const mi = info.memberInfo[id];
    const chosen = state.sleepPlan[id];
    const fk = faceKeyForE(50 - mi.startPenalty);
    const stateTxt = mi.tier ? `拥挤 ×${mi.mult}` : '';
    const btn = (bid, label) => {
      const dis = bid === 'floor' ? false : !info.placedBeds.includes(bid);
      const c = bid === 'floor' ? FLOOR_CAP : SLEEP_BEDS[bid].cap;
      return `<button type="button" class="sm-btn${chosen === bid ? ' active' : ''}" data-sleep-member="${id}" data-sleep-bed="${bid}" ${dis ? 'disabled' : ''}>${label} ${counts[bid]}/${c}</button>`;
    };
    return `<div class="sleep-member" style="min-width:0"><div class="sm-top"><span class="sm-face">${faceSVGByKey(fk)}</span>${MEMBER_SHORT[id]}${stateTxt ? `<span style="margin-left:auto;font-size:10px;color:#ffb3b3">${stateTxt}</span>` : ''}</div><div class="sm-choice">${btn('bedDouble', '🛏 双人床')}${btn('childBed', '🛏 儿童床')}${btn('floor', '🧎 打地铺')}</div></div>`;
  }).join('');
  $('sleep-body')['innerHTML'] = html;
  const crowded = humanIds().filter(id => info.memberInfo[id].tier > 0).length;
  $('sleep-summary').textContent = crowded ? `⚠ ${crowded} 人拥挤：心情下降、奖励打折` : '✓ 床位舒适';
}
function autoSleepPlan() {
  state.sleepPlan = buildAutoSleepPlan();
  renderSleepModal(); updateHUD(); renderPreview(); sfx('click');
}
function setSleepPlan(memberId, bedId) {
  if (!humanIds().includes(memberId) || !['bedDouble', 'childBed', 'floor'].includes(bedId)) return;
  if (bedId !== 'floor' && !state.layout[bedId]?.placed) return;
  state.sleepPlan[memberId] = bedId;
  renderSleepModal(); updateHUD(); renderPreview(); sfx('click');
}

/* ================= 家庭成员模板 / 角色图鉴 ================= */
const CHAR_BY_MEMBER = {};
for (const c of CHARACTERS) if (!CHAR_BY_MEMBER[c.member]) CHAR_BY_MEMBER[c.member] = c;
function structureForRoster(roster = []) {
  return normalizeRoster(roster).includes('partner') ? 'couple' : 'single';
}
function customTemplateFor(roster = state.roster) {
  const members = normalizeRoster(roster);
  const names = members.map((id) => MEMBER_LABEL[id] || MEMBER_SHORT[id] || id).join('、');
  return {
    id: CUSTOM_TEMPLATE_ID, name: '自定义家庭', icon: '🧩', stars: Math.min(5, members.length),
    members, feature: `自由组合：${names}（伴侣、老人、孩子、宠物任意搭配）`,
  };
}
function templateForState(templateId = state.templateId, roster = state.roster) {
  if (templateId === CUSTOM_TEMPLATE_ID || !TEMPLATE_BY_ID[templateId]) return customTemplateFor(roster);
  return TEMPLATE_BY_ID[templateId];
}
function familyMemberToggleHTML(selected, attr = 'data-family-member') {
  const sel = new Set(normalizeRoster(selected));
  return CUSTOM_MEMBER_GROUPS.map((g) => {
    const members = CUSTOM_MEMBERS.filter((m) => m.group === g.key);
    const btns = members.map((m) => {
      const on = sel.has(m.id);
      return `<button type="button" class="fb-btn${on ? ' on' : ''}${m.fixed ? ' fixed' : ''}" ${attr}="${m.id}" ${m.fixed ? 'disabled aria-disabled="true"' : ''} title="${m.note}"><span class="fb-ico">${m.icon}</span><span class="fb-name">${m.name}</span><span class="fb-check">${on ? (m.fixed ? '固定' : '✓') : ''}</span></button>`;
    }).join('');
    return `<div class="fb-group"><div class="fb-group-head"><b>${g.name}</b><small>${g.hint}</small></div><div class="fb-items">${btns}</div></div>`;
  }).join('');
}
function closeFamilyModal() { $('family-modal')?.classList.add('hidden'); }
function hasMissingFamilyCandidates() {
  return FAMILY_EXPANSIONS.some((def) => !state.roster.includes(def.id));
}
function flushFamilyPromptAfterHome() {
  if (!state.familyPromptPending) return;
  state.familyPromptPending = false;
  if (state.phase !== 'layout' || state.mode !== 'normal' || state.assetPreview) return;
  if (!hasMissingFamilyCandidates()) return;
  openFamilyModal();
  toast('🏡 新家已经准备好成员位：可为想添的家人购置家当', 3200);
}
function openFamilyModal() {
  if (state.phase !== 'layout') { toast('夜班中不能添置家当，天亮后再试'); return; }
  if (state.assetPreview) { toast('验收台中请用角色页签切换出场'); return; }
  if (state.placing) cancelPlacement(true);
  closeMoreMenu(); hideTip(); closeSleepModal();
  renderFamilyModal();
  $('family-modal').classList.remove('hidden');
  sfx('click');
}
function familyCapNow() {
  return familyCapacity({ houseTier: state.houseTier, car: state.car });
}
function familyExpandCardHTML(def, modeOk) {
  const st = familyExpandState(def.id, { roster: state.roster, houseTier: state.houseTier, car: state.car, money: state.money });
  if (st.code === 'OWNED') return '';
  const can = st.ok && modeOk;
  const cls = can ? 'ok' : st.code === 'MONEY' ? 'poor' : 'locked';
  const tierLabel = `H${def.tier} ${HOUSE_TIERS[def.tier - 1]?.name || ''}`.trim();
  const evN = expansionEventCount(def.id);
  const label = st.ok && !modeOk ? '仅普通模式' : can ? `为${def.name}购置家当 ¥${def.cost}` : st.label;
  const stateTxt = can ? `¥${def.cost}` : (st.ok ? '仅普通模式' : st.reason);
  const reqDef = def.requires ? (FAMILY_EXPANSIONS.find((x) => x.id === def.requires) || CUSTOM_MEMBERS.find((x) => x.id === def.requires)) : null;
  const needReq = def.requires && !state.roster.includes(def.requires);
  return `<div class="fx-card ${cls}">
    <span class="fx-ico">${def.icon}</span>
    <div class="fx-main">
      <div class="fx-line"><b>${def.name}</b><span class="fx-group">${def.group}</span><span class="fx-events">解锁 ${evN} 个事件</span></div>
      <small>${def.desc}</small>
      <div class="fx-req"><span class="fx-tag">${tierLabel}</span>${def.car ? '<span class="fx-tag car">🚗 需代步车</span>' : ''}${needReq ? `<span class="fx-tag req">🔒 需先有${reqDef?.name || def.requires}</span>` : ''}<span class="fx-state${can ? ' ok' : ''}">${stateTxt}</span></div>
    </div>
    <button type="button" class="btn btn-small ${can ? 'btn-primary' : 'btn-ghost'} fx-btn" data-expand-member="${def.id}" ${can ? '' : 'disabled'}>${label}</button>
  </div>`;
}
function renderFamilyModal() {
  const tpl = templateForState();
  const cap = familyCapNow();
  const count = state.roster.length;
  const over = Math.max(0, count - cap);
  const modeOk = state.mode === 'normal';
  $('family-current')['innerHTML'] = `<b>${tpl.icon} ${tpl.name}</b> <span class="family-count">${count} 位成员</span> <button type="button" class="sm-btn${state.parentStyle === 'lord' ? ' active' : ''}" data-parent-style="lord">🧑 主君</button> <button type="button" class="sm-btn${state.parentStyle === 'lady' ? ' active' : ''}" data-parent-style="lady">👩 主母</button>`;
  const capEl = $('family-capacity');
  if (capEl) {
    const pct = Math.min(100, Math.round(count / Math.max(1, cap) * 100));
    const tierNo = Math.max(1, Math.min(4, Number(state.houseTier) || 1));
    const nextNo = Math.min(4, tierNo + 1);
    const nextTip = tierNo < 4 ? `升级 H${nextNo} 家庭成员位 ${familyCapacity({ houseTier: nextNo, car: state.car })}` : (state.car ? 'H4 + 代步车已满配 11 位' : `配代步车家庭成员位 ${familyCapacity({ houseTier: 4, car: true })}`);
    const nextLine = state.mode === 'normal'
      ? (over ? `已超出 ${over} 位：${nextTip} 后可继续添置` : count >= cap ? `成员位已满 · ${nextTip}` : nextTip)
      : '每日挑战 / 无尽夜班中不能添置家当，普通模式再来';
    capEl['innerHTML'] = `<div class="fc-bar-head"><span>家庭成员位 <b>${count} / ${cap}</b></span><span class="fc-bar-car">${state.car ? `🚗 代步车 +${FAMILY_CAR_CAP_BONUS}` : `🚗 购车再 +${FAMILY_CAR_CAP_BONUS}`}</span></div>
      <div class="fc-bar${over ? ' over' : ''}"><i style="width:${pct}%"></i></div>
      <div class="fc-bar-foot">${nextLine} · 成员位阶梯 H1 ${FAMILY_CAPACITY_BY_TIER[0]} / H2 ${FAMILY_CAPACITY_BY_TIER[1]} / H3 ${FAMILY_CAPACITY_BY_TIER[2]} / H4 ${FAMILY_CAPACITY_BY_TIER[3]} · 金鱼由鱼缸自动入驻</div>`;
  }
  const list = $('family-expand-list');
  if (list) {
    const missing = FAMILY_EXPANSIONS.filter((d) => !state.roster.includes(d.id));
    const sorted = missing.map((def, i) => {
      const st = familyExpandState(def.id, { roster: state.roster, houseTier: state.houseTier, car: state.car, money: state.money });
      const rank = st.ok ? 0 : st.code === 'MONEY' ? 1 : 2;
      return { def, rank, i };
    }).sort((a, b) => a.rank - b.rank || a.def.tier - b.def.tier || a.i - b.i);
    const avail = sorted.filter((x) => familyExpandState(x.def.id, { roster: state.roster, houseTier: state.houseTier, car: state.car, money: state.money }).ok && modeOk).length;
    const cnt = $('family-expand-count'); if (cnt) cnt.textContent = missing.length ? `· 可添置 ${avail} / ${missing.length}` : '';
    list['innerHTML'] = sorted.length ? sorted.map((x) => familyExpandCardHTML(x.def, modeOk)).join('') : `<div class="fx-all">🎉 家里的 ${FAMILY_CAP_MAX} 位成员已经到齐，这个家满员了。</div>`;
  }
  const rc = $('family-roster-count'); if (rc) rc.textContent = `· ${count} 位`;
  $('family-roster')['innerHTML'] = state.roster.map((id) => {
    const c = id === 'parent' ? CHARACTER_BY_CID[state.parentStyle === 'lady' ? 'C02' : 'C01'] : CHAR_BY_MEMBER[id];
    const icon = id === 'parent' && state.parentStyle === 'lady' ? '👩' : (c?.icon || MEMBER_SHORT[id] || '👤');
    const nm = c?.name || MEMBER_SHORT[id] || id;
    return `<div class="fr-card"><span class="fr-icon">${icon}</span><b>${nm}</b></div>`;
  }).join('');
  const note = $('family-expand-note');
  if (note) {
    note.innerHTML = `<b>规则</b> 家庭成员位由户型与代步车决定（成员位阶梯 H1 ${FAMILY_CAPACITY_BY_TIER[0]} · H2 ${FAMILY_CAPACITY_BY_TIER[1]} · H3 ${FAMILY_CAPACITY_BY_TIER[2]} · H4 ${FAMILY_CAPACITY_BY_TIER[3]} · 代步车 +${FAMILY_CAR_CAP_BONUS}，上限 ${FAMILY_CAP_MAX}）。换房 / 买车增加成员位后，回家可立刻为家人购置家当，之后任一布置阶段也能从「⋯ → 添置家当」继续添置；新成员会立刻入住 3D 家、进入睡觉安排与夜班事件池。婴儿先于儿童：要先为婴儿购置家当，才会有儿童。金鱼的专属位在「鱼缸」家具，摆放后自动加入图鉴。`;
  }
  ['family-templates', 'family-builder', 'family-catalog'].forEach((id) => $(id)?.classList.add('hidden'));
}
function rebuildParentForStyle(style) {
  const a = actors.parent;
  if (!a || (a.modelStyle || 'lord') === style) return;
  const oldRoot = a.root;
  scene.remove(oldRoot);
  const root = style === 'lady' ? buildParentLady(THREE) : buildParent(THREE);
  root.name = 'actor-parent';
  root.rotation.order = 'YXZ';
  scene.add(root);
  a.root = root; a.parts = root.userData; a.modelStyle = style;
  a.sleeping = false; a.path = []; a.onArrive = null; a.eventAnim = false; a.faceFocus = null;
  root.visible = state.roster.includes('parent');
}
function applyParentStyle(style) {
  if (state.phase !== 'layout' || !['lord', 'lady'].includes(style)) return;
  if (state.parentStyle === style && (actors.parent.modelStyle || 'lord') === style) return;
  state.parentStyle = style;
  rebuildParentForStyle(style);
  placeActorsHome(true);
  computeDerived(); updateHUD(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
  renderFamilyModal();
  toast(style === 'lady' ? '👩 已切换：当家主母' : '🧑 已切换：一家主君');
  sfx('click');
}
function applyFamilyRoster(memberIds, opts = {}) {
  if (state.phase !== 'layout' && !opts.force) { toast('夜班中不能更换家庭成员'); return false; }
  const roster = normalizeRoster(memberIds);
  const tplId = opts.templateId || matchFamilyTemplate(roster);
  if (state.placing) cancelPlacement(true);
  closeRoomModal();
  state.templateId = tplId;
  state.roster = roster;
  state.structure = structureForRoster(roster);
  state.showcaseAll = false;
  applySpouseTitle(state.spouseTitle || '伴侣');
  state.members = freshMembers(0);
  state.sleepPlan = buildAutoSleepPlan();
  resetEventPropsVisual();
  computeDerived();
  placeActorsHome(true);
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); renderPreview(); renderAllBuildUI(); projectLabels(); updateEventCard();
  if (!opts.silent) {
    const tpl = templateForState();
    saveProgress();
    renderFamilyModal();
    toast(`🧩 已更新家庭：${tpl.icon} ${tpl.name} · ${roster.length} 位成员`, 2400);
    sfx('click');
  }
  return true;
}
function applyFamilyTemplate(id, opts = {}) {
  if (state.phase !== 'layout') { toast('夜班中不能更换家庭模板'); return; }
  const tpl = TEMPLATE_BY_ID[id]; if (!tpl) return;
  applyFamilyRoster(tpl.members, { ...opts, templateId: id });
}
function expandFamilyMember(id) {
  if (state.phase !== 'layout') { toast('夜班中不能添置家当，天亮后再试'); return false; }
  if (state.mode !== 'normal') { toast('每日挑战 / 无尽夜班中不能添置家当，普通模式再来'); sfx('absurd'); return false; }
  if (state.assetPreview) { toast('验收台中请用角色页签切换出场'); return false; }
  const st = familyExpandState(id, { roster: state.roster, houseTier: state.houseTier, car: state.car, money: state.money });
  if (!st.ok) { toast(`🔒 ${st.reason}`, 2600); sfx('absurd'); return false; }
  const def = st.def;
  const beforeMoney = state.money;
  state.money -= def.cost;
  const ok = applyFamilyRoster([...state.roster, id], { silent: true, force: true });
  if (!ok) { state.money = beforeMoney; return false; }
  collectRosterChars();
  checkAchievements();
  computeDerived();
  updateHUD();
  if (state.mode === 'normal') saveProgress(); else mergeMetaOnly();
  renderFamilyModal();
  const capAfter = familyCapacity({ houseTier: state.houseTier, car: state.car });
  toast(`🧺 已为${def.name}购置家当（−¥${def.cost}）· ${def.icon} ${def.name}搬进了这个家！家庭成员 ${state.roster.length}/${capAfter}${state.roster.length >= capAfter ? ' · 成员位已满，换房/买车可继续添置' : ''}`, 3600);
  sfx('faceUp');
  return true;
}
function toggleFamilyMember(id) {
  if (state.phase !== 'layout') { toast('夜班中不能更换家庭成员，天亮后再试'); return; }
  if (id === 'parent') { toast('家长是必选成员'); return; }
  if (!CUSTOM_MEMBERS.some((m) => m.id === id)) return;
  const set = new Set(state.roster);
  if (set.has(id)) set.delete(id); else set.add(id);
  applyFamilyRoster([...set]);
}

/* ================= 户型图鉴 H1–H4 ================= */
function closeLayoutModal() { $('layout-modal')?.classList.add('hidden'); }
function openLayoutModal() {
  closeMoreMenu(); hideTip();
  renderLayoutModal();
  $('layout-modal').classList.remove('hidden');
  sfx('click');
}
function renderLayoutModal() {
  const list = $('layout-list'); if (!list) return;
  list['innerHTML'] = HOUSE_TIERS.map((t) => {
    const cols = Math.max(...t.rows.map(r => r.length));
    const cells = t.rows.flat().map((c) => {
      if (!c) return '<div class="fp-cell empty">—（缺格）</div>';
      let cls = 'fp-cell';
      if (c.includes('书房')) cls += ' study';
      else if (c.includes('弹性房')) cls += ' extra';
      else if (c.includes('客房')) cls += ' guest';
      return `<div class="${cls}">${c}</div>`;
    }).join('');
    return `<div class="layout-item ${t.playable ? 'current' : 'future'}">
      <div class="layout-item-head"><b>${t.icon} ${t.id} ${t.name}</b><span class="li-tag ${t.playable ? 'ok' : ''}">${t.playable ? '当前' : '商店可升级'}</span><span class="li-price">${t.price}</span></div>
      <div class="li-grid">${t.roomsN} 格 · ¥${t.budget}/夜 · 收益 ${t.income} · 槽 ${t.carry}</div>
      <div class="floorplan" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${cells}</div>
    </div>`;
  }).join('');
}

/* ================= 资产验收台：事件试演 / 场景道具 / 角色宠物 ================= */
const QA_PLAN_LABEL = { listen: '倾听', reason: '讲道理', solve: '动手解决', humor: '幽默', gift: '花预算', prep: '提前准备', chores: '家务', er: '送医', allnight: '通宵', help: '请外援' };
const FIXED_SCENE_PROPS = [
  ['🚪', '入户大门', '客厅前沿：门廊矮墙 + 深木门板 + 黄铜把手 + 101 门牌 + 欢迎地垫 + 台阶 + 门廊壁灯'],
  ['🖼️', '固定全家福', '客厅左墙相框；离谱事件「全家福多了一个人」触发时多出小叔暗影与红光'],
  ['🪟', '窗户 ×4', '后墙 3 扇夜景窗（主卧/次卧/厨房）+ 客厅左墙 1 扇窗，夜空玻璃材质'],
  ['🧱', '墙体 / 内墙 / 门洞 ×6', '外墙 2.05m、内墙 0.52m；6 处门洞按房间连通关系留口'],
  ['🏠', '地板 / 房间边界', '5 个房间独立地板贴图与颜色边框：主卧/次卧/厨房/客厅/阳台'],
  ['🕯️', '事件舞台道具', '冷光（厨房/冷柜事件）、纸箱（荷兰猪/杂物）、暗光（夜间事件）、沙发破口（狗啃沙发）、小叔暗影+红灯光（离谱全家福）'],
  ['🎨', '伪人态与灯光', '日常暖黄主光 + 高压伪人态冷绿扫描线/暗角/镜头推近；由离谱事件 / 血压 / 和谐度自动触发'],
];
function closeQAModal() { $('qa-modal')?.classList.add('hidden'); }
function openQAModal() {
  if (state.phase !== 'layout') { toast('验收台需在布置阶段打开（先退出夜班 / 试演）'); return; }
  if (state.placing) cancelPlacement(true);
  closeMoreMenu(); hideTip(); closeRoomModal(); closeSleepModal(); closeFamilyModal();
  renderQAModal();
  $('qa-modal').classList.remove('hidden');
  sfx('click');
}
function qaCounts() {
  const all = Object.values(EVENTS);
  return { all: all.length, wild: all.filter(e => e.wild).length, normal: all.filter(e => !e.wild).length, house: all.filter(e => e.house).length, member: all.filter(e => e.member).length };
}
function renderQAModal() {
  const c = qaCounts();
  $('qa-count-events').textContent = `${c.all}（${c.normal} 常规 / ${c.wild} 离谱）`;
  for (const b of document.querySelectorAll('#qa-tabs .qa-tab')) b.classList.toggle('active', b.dataset.qaTab === state.qa.tab);
  for (const tab of ['events', 'props', 'cast']) $('qa-pane-' + tab)?.classList.toggle('hidden', state.qa.tab !== tab);
  if (state.qa.tab === 'events') renderQAEvents();
  else if (state.qa.tab === 'props') renderQAProps();
  else renderQACast();
}
function renderQAEvents() {
  const all = Object.values(EVENTS);
  const f = state.qa.filter;
  const list = all.filter(e => f === 'all' ? true : f === 'wild' ? e.wild : f === 'normal' ? !e.wild : f === 'house' ? e.house : f === 'member' ? e.member : true);
  const chips = [['all', '全部 ' + all.length], ['normal', '常规 ' + all.filter(e => !e.wild).length], ['wild', '离谱 ' + all.filter(e => e.wild).length], ['house', '房屋事件 ' + all.filter(e => e.house).length], ['member', '成员事件 ' + all.filter(e => e.member).length]];
  let html = `<div class="qa-filter">${chips.map(([k, label]) => `<button type="button" class="qa-chip${f === k ? ' active' : ''}" data-qa-filter="${k}">${label}</button>`).join('')}</div>`;
  html += list.map((e) => {
    const plan = (e.plan || []).map(r => QA_PLAN_LABEL[r] || r).join(' → ');
    const roomName = USES[e.use]?.name || e.use;
    const memberTxt = e.member ? `成员 ${MEMBER_LABEL[e.member] || e.member}` : '房屋事件（无指定成员）';
    const actorTxt = e.actor ? ` / 出场 ${MEMBER_SHORT[e.actor] || e.actor}` : '';
    const propTxt = e.prop === 'cold' ? '冷光' : e.prop === 'papers' ? '纸箱/纸张' : e.prop === 'dim' ? '暗光' : e.prop === 'fluff' ? '沙发破口' : e.prop === 'photo' ? '全家福小叔+红光' : (e.use === 'kitchen' ? '冷光（厨房默认）' : '无额外道具');
    const tags = (e.tags || []).map(t => `<span class="qa-tag">${TAG_NAMES[t] || t}</span>`).join('');
    return `<div class="qa-row${e.wild ? ' wild' : ''}">
      <span class="q-ico">${e.icon}</span>
      <div class="qa-main">
        <div class="qa-title">${e.title}${e.wild ? '<span class="qa-tag wild">离谱</span>' : ''}${e.house ? '<span class="qa-tag">房屋</span>' : ''}<span class="qa-tag">${roomName}</span><span class="qa-tag">Lv${e.baseLv}</span>${tags}</div>
        <div class="qa-desc">${e.short || e.wildText || ''}</div>
        <div class="qa-meta">${memberTxt}${actorTxt} · 阶段序列：${plan || '—'} · 道具：${propTxt}${e.anchor ? ` · 焦点家具：${FURNITURE_BY_ID[e.anchor]?.name || e.anchor}` : ''}</div>
      </div>
      <button type="button" class="btn btn-primary btn-small" data-qa-play="${e.id}">▶ 试演</button>
    </div>`;
  }).join('');
  $('qa-pane-events')['innerHTML'] = html;
}
function renderQAProps() {
  const placed = FURNITURE.filter(d => state.layout[d.id]?.placed).length;
  let html = `<div class="qa-toolbar"><button type="button" class="btn btn-small" data-qa-action="scene-home">⌂ 回全屋视角</button><button type="button" class="btn btn-small" data-qa-action="recommend">✨ 套用推荐布局</button><small>家具 ${placed}/${FURNITURE.length} 已摆放 · 点击「摆放 / 查看」进入场景摆放或定位，Esc 取消返回</small></div>`;
  html += `<div class="qa-sec">固定场景与事件道具（${FIXED_SCENE_PROPS.length} 类）</div><div class="qa-prop-grid">`;
  html += FIXED_SCENE_PROPS.map(([ico, name, desc]) => `<div class="qa-prop"><b>${ico} ${name} <span class="qa-tag ok">已存在</span></b><small>${desc}</small></div>`).join('');
  html += `</div><div class="qa-sec">可摆放家具（${FURNITURE.length} 件 · 程序化低模 + 数值效果）</div><div class="qa-prop-grid">`;
  html += FURNITURE.map((d) => {
    const p = state.layout[d.id]?.placed;
    const fit = (d.fit || []).map(u => USES[u]?.name || u).join(' / ');
    return `<div class="qa-prop"><b>${d.icon || '🪑'} ${d.name} <span class="qa-tag ${p ? 'ok' : ''}">${p ? '已摆放' : '库存'}</span></b><small>适配：${fit || '任意房间'} · ${d.effectText || '装饰'}</small><div class="qa-prop-foot"><button type="button" class="btn btn-small" data-qa-place="${d.id}">${p ? '定位 / 重摆' : '摆放查看'}</button></div></div>`;
  }).join('');
  html += `</div>`;
  $('qa-pane-props')['innerHTML'] = html;
}
function renderQACast() {
  const activeCount = state.roster.length;
  let html = `<div class="qa-toolbar"><button type="button" class="btn btn-primary btn-small" data-qa-action="showcase">🧑‍🤝‍🧑 全员同框（11 个 3D 模型）</button><button type="button" class="btn btn-small" data-qa-fish="1">🐟 摆放鱼缸（金鱼）</button><small>当前在场 ${activeCount} 位；点击卡片按钮切换家庭 / 造型并关闭验收台查看场景</small></div>`;
  html += `<div class="qa-cast-grid">${CHARACTERS.map((c) => {
    const isFish = c.member === 'fish';
    const isParent = c.member === 'parent';
    const active = isFish ? !!(state.layout.fishTank?.placed) : isParent ? ((c.cid === 'C01' && state.parentStyle === 'lord') || (c.cid === 'C02' && state.parentStyle === 'lady')) : state.roster.includes(c.member);
    let btn;
    if (isFish) btn = `<button type="button" class="btn btn-small qa-cast-btn" data-qa-fish="1">🐟 摆放鱼缸查看</button>`;
    else if (isParent) btn = `<button type="button" class="btn btn-small qa-cast-btn" data-qa-style="${c.variant}">${state.parentStyle === c.variant ? '当前造型' : '切换此造型'}</button>`;
    else btn = `<button type="button" class="btn btn-small qa-cast-btn" data-qa-member="${c.member}">${active ? '已出场 · 切回场景查看' : '切换家庭出场'}</button>`;
    return `<div class="qa-cast${active ? ' active' : ''}"><b>${c.icon} ${c.cid} ${c.name}<span class="qa-tag ${active ? 'ok' : ''}">${active ? '在场' : '未出场'}</span></b><small>${c.category} · ${c.ability}</small><small>伪人造型：${c.look}</small>${btn}</div>`;
  }).join('')}</div>`;
  $('qa-pane-cast')['innerHTML'] = html;
}
function qaTemplateFor(member) {
  return FAMILY_TEMPLATES.filter(t => t.id !== 'default' && t.members.includes(member)).sort((a, b) => a.members.length - b.members.length)[0] || FAMILY_TEMPLATES[0];
}
function qaTemplateForEvent(def) {
  const need = [];
  if (def.member && def.member !== 'parent') need.push(def.member);
  if (def.actor && def.actor !== 'parent' && !need.includes(def.actor)) need.push(def.actor);
  if (!need.length) return null;
  return FAMILY_TEMPLATES.find(t => t.id !== 'default' && need.every(m => t.members.includes(m))) || FAMILY_TEMPLATES.find(t => need.every(m => t.members.includes(m))) || null;
}
function placeCastLineup() {
  const pos = {
    parent: [-3.25, 1.15], partner: [-3.95, 1.45], elderY: [-1.75, .8], baby: [-2.45, .65],
    elder: [-2.95, -.9], child: [.55, -.75], teen: [1.25, -.55], gpig: [1.15, -1.45],
    dog: [-4.35, 1.55], cat: [-1.05, 1.1], parrot: [-.15, 1.0],
  };
  for (const [id, p] of Object.entries(pos)) {
    const a = actors[id]; if (!a) continue;
    a.root.visible = true; a.eventAnim = false; a.faceFocus = null; a.sleeping = false; a.path = []; a.onArrive = null;
    snapActor(a, p[0], p[1]);
    a.yaw = .16; a.root.rotation.set(0, .16, 0); a.root.position.y = 0;
  }
}
function showcaseAllCast() {
  if (state.phase !== 'layout') return;
  if (state.placing) cancelPlacement(true);
  closeQAModal();
  state.showcaseAll = true;
  state.roster = ['parent', 'partner', 'child', 'teen', 'baby', 'elder', 'elderY', 'dog', 'cat', 'gpig', 'parrot'];
  state.members = freshMembers(0);
  state.sleepPlan = buildAutoSleepPlan();
  resetEventPropsVisual();
  computeDerived();
  placeActorsHome(false);
  placeCastLineup();
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); renderPreview(); renderAllBuildUI(); projectLabels(); updateEventCard();
  toast('🧑‍🤝‍🧑 全员同框：7 个人形角色 + 4 只宠物（金鱼请点「摆放鱼缸」查看）', 3400);
  sfx('click');
}
function entrySnapshot() {
  return {
    roster: [...state.roster], templateId: state.templateId, parentStyle: state.parentStyle,
    sleepPlan: { ...state.sleepPlan }, members: JSON.parse(JSON.stringify(state.members)),
    nightNo: state.nightNo, showcaseAll: state.showcaseAll, stats: JSON.parse(JSON.stringify(state.stats)),
  };
}
function startAssetPreview(eventId) {
  const def = EVENTS[eventId]; if (!def) return;
  if (state.phase !== 'layout') { toast('请先结束当前夜班或试演'); return; }
  if (state.placing) cancelPlacement(true);
  const snap = entrySnapshot();
  state.previewSnapshot = snap;
  const tpl = qaTemplateForEvent(def);
  const need = [];
  if (def.member && def.member !== 'parent') need.push(def.member);
  if (def.actor && def.actor !== 'parent' && !need.includes(def.actor)) need.push(def.actor);
  if (state.showcaseAll) {
    if (tpl) applyFamilyTemplate(tpl.id, { silent: true });
    else applyFamilyTemplate('default', { silent: true });
  } else if (tpl && !need.every(m => state.roster.includes(m))) {
    applyFamilyTemplate(tpl.id, { silent: true });
  }
  closeQAModal();
  state.pendingPreviewEvent = def.id;
  startNight();
  state.assetPreview = { eventId: def.id, title: def.title, icon: def.icon };
  updatePreviewBanner();
  toast(`🧪 试演事件：${def.icon} ${def.title} · 点击地板「前往」处理，或点顶部「退出试演」返回布置`, 3800);
  sfx('click');
}
function exitAssetPreview(auto = false) {
  const pv = state.assetPreview; if (!pv) return;
  const snap = state.previewSnapshot;
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeMoreMenu();
  $('settle-modal')?.classList.add('hidden');
  $('action-panel')?.classList.add('hidden');
  $('event-card')?.classList.add('hidden');
  $('event-bubble')?.classList.add('hidden');
  state.assetPreview = null; state.pendingPreviewEvent = null; state.previewSnapshot = null;
  state.phase = 'layout'; state.night = null; state.settle = null; state.active = null;
  state.panelOpen = false; state.keys = {};
  document.body.classList.remove('panel-open', 'dock-open');
  if (snap) {
    state.roster = snap.roster; state.templateId = snap.templateId; state.parentStyle = snap.parentStyle;
    state.sleepPlan = snap.sleepPlan; state.members = snap.members; state.nightNo = snap.nightNo;
    state.showcaseAll = snap.showcaseAll; state.stats = snap.stats;
    if (actors.parent && (actors.parent.modelStyle || 'lord') !== state.parentStyle) rebuildParentForStyle(state.parentStyle);
  }
  resetEventPropsVisual();
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
  state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax;
  computeDerived();
  state.S = state.effects.smax;
  placeActorsHome(true);
  if (state.showcaseAll) placeCastLineup();
  resetCameraHome(true);
  computeHotAndAudio(); syncAudioScene();
  commitAll();
  updateActorBadges(); renderRoomChipsStatic(); renderAllBuildUI(); projectLabels(); updateEventCard();
  updatePreviewBanner();
  toast(auto ? `✅ 试演完成：${pv.icon} ${pv.title} · 已返回布置` : `已退出试演：${pv.icon} ${pv.title}`, 3000);
  sfx('click');
}
function updatePreviewBanner() {
  const b = $('preview-banner'); if (!b) return;
  const pv = state.assetPreview;
  b.classList.toggle('hidden', !pv);
  if (pv) $('preview-banner-text').textContent = `🧪 资产试演：${pv.icon} ${pv.title}`;
}

/* ================= 首页 / 存档 / 开局向导 / 新手教学 ================= */
const TUTORIAL_COPY = [
  { title: '睡前的小情绪', tip: '点「前往」或走到客厅，处理掉它。' },
  { title: '明早要用的东西不见了', tip: '做满 2 个动作；⏱ 睡眠、¥ 预算。' },
  { title: '离谱：全家福里多了一个人', tip: '做满 3 个动作送走他。' },
];
let activeSlot = 1;
function slotKey(i) { return SAVE_PREFIX + i; }
function readSlotRaw(i) {
  try {
    const raw = localStorage.getItem(slotKey(i)); if (!raw) return null;
    const d = JSON.parse(raw); if (!d) return null;
    return d;
  } catch (e) { return null; }
}
function getSavedGame(slot = activeSlot) {
  const d = readSlotRaw(slot);
  if (!d) return null;
  if (d.v === 1) return { v: 3, layout: d.layout, roomUses: d.roomUses, roster: d.roster, templateId: d.templateId, parentStyle: d.parentStyle, spouseTitle: d.spouseTitle, sleepPlan: d.sleepPlan, nightNo: d.nightNo, stats: d.stats, savedAt: d.savedAt };
  return d;
}
function writeSlotData(slot, data) { localStorage.setItem(slotKey(slot), JSON.stringify({ ...data, v: 3, savedAt: Date.now() })); }
function initSlots() {
  activeSlot = Math.max(1, Math.min(SLOT_COUNT, parseInt(localStorage.getItem(ACTIVE_SLOT_KEY) || '1', 10) || 1));
  // 旧版单存档迁移到槽 1
  if (!readSlotRaw(1)) {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.v === 1) writeSlotData(1, { layout: d.layout, roomUses: d.roomUses, roster: d.roster, templateId: d.templateId, parentStyle: d.parentStyle, spouseTitle: d.spouseTitle, sleepPlan: d.sleepPlan, nightNo: d.nightNo || 0, stats: d.stats || freshStats() });
      }
    } catch (e) { /* ignore */ }
  }
  state.slotId = activeSlot;
  const sv = getSavedGame(activeSlot); if (sv) applyMetaFromSave(sv);
}
function setActiveSlot(i) {
  activeSlot = Math.max(1, Math.min(SLOT_COUNT, Number(i) || 1));
  state.slotId = activeSlot;
  try { localStorage.setItem(ACTIVE_SLOT_KEY, String(activeSlot)); } catch (e) { /* ignore */ }
}
function metaSnapshot() {
  return {
    money: state.money, houseTier: state.houseTier, owned: [...state.owned], upgrades: [...state.upgrades],
    carried: [...state.carried], car: !!state.car, achievements: { ...state.achievements },
    collection: { events: [...state.collection.events], wild: [...state.collection.wild], chars: [...state.collection.chars] },
    settings: { ...state.settings }, nightsDone: state.nightsDone, singleNights: state.singleNights,
    mode: state.mode, daily: { ...state.daily }, endless: { ...state.endless },
    shopStock: { ...state.shopStock, ids: [...(state.shopStock.ids || [])] },
  };
}
function applyMetaFromSave(s) {
  state.money = Math.max(0, Number(s.money) || 0);
  state.houseTier = Math.max(1, Math.min(4, Number(s.houseTier) || 1));
  state.owned = Array.isArray(s.owned) && s.owned.length ? [...new Set(['parent', ...STARTER_OWNED, ...s.owned])].filter(x => x !== 'parent') : [...STARTER_OWNED];
  state.upgrades = Array.isArray(s.upgrades) ? [...s.upgrades] : [];
  state.carried = Array.isArray(s.carried) ? [...s.carried] : [];
  state.car = !!s.car || state.owned.includes('car');
  state.achievements = s.achievements && typeof s.achievements === 'object' ? { ...s.achievements } : {};
  const col = s.collection || {};
  state.collection = { events: [...new Set(col.events || [])], wild: [...new Set(col.wild || [])], chars: [...new Set(col.chars || [])] };
  state.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  state.nightsDone = Math.max(0, Number(s.nightsDone) || 0);
  state.singleNights = Math.max(0, Number(s.singleNights) || 0);
  state.daily = { date: '', seed: 0, best: 0, done: false, ...(s.daily || {}) };
  state.endless = { active: false, night: 0, bp: 90, best: 0, ...(s.endless || {}) };
  const st = s.shopStock && typeof s.shopStock === 'object' ? s.shopStock : {};
  state.shopStock = {
    key: String(st.key || ''), day: Math.max(0, Number(st.day) || 0),
    diff: Number(st.diff) || 0, size: DAILY_SHOP_SIZE,
    ids: Array.isArray(st.ids) ? st.ids.filter(id => SHOP_ITEMS.some(it => it.id === id)) : [],
  };
  state.shopAvailable = false;
}
function mergeMetaOnly() {
  try {
    const prev = readSlotRaw(state.slotId) || { v: 3, layout: cloneLayout(DEFAULT_LAYOUT), roomUses: cloneUses(DEFAULT_ROOM_USES), nightNo: 0, stats: freshStats() };
    writeSlotData(state.slotId, {
      ...prev,
      achievements: { ...state.achievements },
      collection: { events: [...state.collection.events], wild: [...state.collection.wild], chars: [...state.collection.chars] },
      settings: { ...state.settings }, daily: { ...state.daily }, endless: { ...state.endless },
      shopStock: { ...state.shopStock, ids: [...(state.shopStock.ids || [])] },
      savedAt: Date.now(),
    });
  } catch (e) { /* ignore */ }
}
function saveProgress(force = false) {
  try {
    if (state.assetPreview || state.screen !== 'game') return;
    if (state.mode !== 'normal') { mergeMetaOnly(); updateHomeContinue(); return; }
    if (!force && state.phase !== 'layout') { mergeMetaOnly(); return; }
    writeSlotData(state.slotId, {
      ...metaSnapshot(),
      layout: state.layout, roomUses: state.roomUses, roster: state.roster, templateId: state.templateId,
      parentStyle: state.parentStyle, spouseTitle: state.spouseTitle, sleepPlan: state.sleepPlan,
      nightNo: state.nightNo, stats: state.stats, structure: state.structure, queueSeed: state.queueSeed,
    });
    updateHomeContinue();
  } catch (e) { /* ignore */ }
}
function slotSummary(d) {
  if (!d) return null;
  const tpl = templateForState(d.templateId || matchFamilyTemplate(d.roster || []), d.roster || ['parent']);
  const tier = HOUSE_TIERS[Math.max(0, Math.min(3, (d.houseTier || 1) - 1))];
  return { night: Math.max(1, (d.nightNo || 0) + 1), tpl, tier, money: d.money || 0, achievements: Object.keys(d.achievements || {}).length, events: (d.collection?.events || []).length, savedAt: d.savedAt || 0, mode: d.mode || 'normal' };
}
function updateHomeContinue() {
  const b = $('btn-home-continue'); if (!b) return;
  const s = getSavedGame();
  b.disabled = !s;
  const info = $('home-save-info');
  const sum = slotSummary(s);
  if (info) info.textContent = sum ? `· 存档 ${activeSlot} · 第 ${sum.night} 夜 · ¥${sum.money}` : '· 暂无存档';
  const metaDaily = (s && s.daily) || state.daily || {};
  const metaEndless = (s && s.endless) || state.endless || {};
  const dailyInfo = $('btn-home-daily'); if (dailyInfo) {
    const done = metaDaily.date === todayKey() && metaDaily.done;
    dailyInfo.textContent = done ? `📅 每日挑战 · 已完成 ${metaDaily.best} 分` : '📅 每日挑战';
  }
  const endlessInfo = $('btn-home-endless'); if (endlessInfo) endlessInfo.textContent = `♾ 无尽夜班${metaEndless.best ? ` · 最高 ${metaEndless.best} 夜` : ''}`;
}
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) || 1; }
function applySettingsToRuntime() {
  const st = state.settings || DEFAULT_SETTINGS;
  state.uncanny = st.uncanny === 'soft' ? 'soft' : 'standard';
  document.body.classList.toggle('soft', state.uncanny === 'soft');
  state.wasd = st.wasd !== false;
  const q = st.quality || 'high';
  try { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'low' ? .85 : q === 'medium' ? 1.3 : 1.75)); } catch (e) { /* ignore */ }
  try { window.AudioDirector?.setVolume?.((Number(st.volume) || 0) / 100); } catch (e) { /* ignore */ }
  if (typeof st.muted === 'boolean') { try { window.AudioDirector?.setMuted?.(st.muted); } catch (e) { /* ignore */ } }
  updateMuteBtn();
}
function collectRosterChars() {
  const set = new Set(state.collection.chars || []);
  for (const c of CHARACTERS) {
    if (c.member === 'parent' || state.roster.includes(c.member)) set.add(c.cid);
    if (c.member === 'fish' && state.owned.includes('fishTank')) set.add(c.cid);
  }
  state.collection.chars = [...set];
}
function unlockAchievement(id) {
  if (!ACHIEVEMENTS.some(a => a.id === id) || state.achievements[id]) return false;
  state.achievements[id] = Date.now();
  const a = ACHIEVEMENTS.find(x => x.id === id);
  toast(`🏅 成就解锁：${a.icon} ${a.name}（+${a.points} 点）`, 3400);
  sfx('faceUp');
  return true;
}
function checkAchievements(opts = {}) {
  const col = state.collection;
  const owned = new Set(state.owned);
  if (state.nightsDone >= 1) unlockAchievement('first_morning');
  if (opts.grade === 'S') unlockAchievement('first_s');
  if (opts.noTimeout) unlockAchievement('no_timeout');
  if (col.wild.length >= 12) unlockAchievement('wild_12');
  if ((state.hotIdle || 0) >= 10) unlockAchievement('not_human');
  if (state.houseTier >= 2) unlockAchievement('new_home');
  if (state.houseTier >= 3) unlockAchievement('study_home');
  if (state.houseTier >= 4) unlockAchievement('eight_rooms');
  if (state.singleNights >= 30) unlockAchievement('single_30');
  if (state.nightsDone >= 20) unlockAchievement('twenty_nights');
  if (col.events.length >= 100) unlockAchievement('event_100');
  if (FURNITURE.every(f => owned.has(f.id))) unlockAchievement('furniture_44');
  const all58 = FURNITURE.every(f => owned.has(f.id)) && FUNCTION_ITEMS.every(i => owned.has(i.id)) && HOME_UPGRADES.every(i => owned.has(i.id)) && state.car && state.houseTier >= 4;
  if (all58) unlockAchievement('all_58');
  if (state.car) unlockAchievement('bought_car');
  if (col.chars.length >= 13) unlockAchievement('char_13');
  if (state.daily.done && state.daily.date === todayKey()) unlockAchievement('daily_first');
  if ((state.endless.best || 0) >= 5) unlockAchievement('endless_5');
  if ((state.endless.best || 0) >= 10) unlockAchievement('endless_10');
  if (state.owned.length > STARTER_OWNED.length) unlockAchievement('first_purchase');
  if (HOME_UPGRADES.every(i => state.upgrades.includes(i.id))) unlockAchievement('all_home');
}
function closeAllMetaModals() {
  ['slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal', 'mode-modal'].forEach(id => $(id)?.classList.add('hidden'));
}
function showScreen(name) {
  state.screen = name;
  document.body.dataset.screen = name;
  $('home-screen')?.classList.toggle('hidden', name !== 'home');
  $('setup-screen')?.classList.toggle('hidden', name !== 'setup');
  if (name === 'home') { updateHomeContinue(); closeMoreMenu?.(); hideTip(); }
  if (name === 'home' || name === 'setup') { $('tutorial-card')?.classList.add('hidden'); }
}
function applySpouseTitle(title) {
  state.spouseTitle = title || '伴侣';
  MEMBER_SHORT.partner = state.spouseTitle;
  MEMBER_LABEL.partner = `🧑‍🤝‍🧑 ${state.spouseTitle}`;
}
function resetGameState() {
  if (state.placing) { state.layout = cloneLayout(state.placing.originLayout); state.placing = null; disposeGhost(); }
  ['settle-modal', 'help-modal', 'room-modal', 'sleep-modal', 'family-modal', 'qa-modal', 'layout-modal', 'more-menu', 'action-panel', 'event-card', 'event-bubble', 'slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal', 'mode-modal'].forEach(id => $(id)?.classList.add('hidden'));
  state.phase = 'layout';
  state.layout = cloneLayout(DEFAULT_LAYOUT);
  state.roomUses = cloneUses(DEFAULT_ROOM_USES);
  state.useChangeLeft = 1; state.undoStack = [];
  state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax; state.S = 0;
  state.roster = ['parent', 'child', 'elder', 'dog'];
  state.templateId = 'default';
  state.parentStyle = 'lord';
  applySpouseTitle('伴侣');
  if (actors.parent && (actors.parent.modelStyle || 'lord') !== 'lord') rebuildParentForStyle('lord');
  state.sleepPlan = { parent: 'bedDouble', child: 'childBed', elder: 'bedDouble' };
  state.members = freshMembers(0);
  state.stats = freshStats();
  state.nightNo = 0; state.active = null; state.night = null; state.settle = null;
  state.panelOpen = false; state.keys = {}; state.placing = null;
  state.assetPreview = null; state.pendingPreviewEvent = null; state.previewSnapshot = null;
  state.showcaseAll = false; state.tutorial = null; state.pendingTutorial = false;
  state.roomModal = { open: false, room: 'living', pendingUse: 'living' };
  state.dockFilter = 'all'; state.dockOpen = false;
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
  state.structure = 'couple'; state.mode = 'normal'; state.hotIdle = 0;
  document.body.classList.remove('panel-open', 'dock-open');
  ['action-panel', 'event-card', 'event-bubble', 'settle-modal'].forEach(id => $(id)?.classList.add('hidden'));
  $('preview-banner')?.classList.add('hidden');
  resetEventPropsVisual();
  computeDerived();
  state.S = state.effects.smax;
}
function applyQaBootstrap() {
  if (!QA_MODE) return;
  if (QA_PARAMS.has('money')) state.money = Math.max(0, Number(QA_PARAMS.get('money')) || 0);
  if (QA_PARAMS.get('all') === '1') {
    state.money = Math.max(state.money, 200000);
    state.owned = [...new Set([...STARTER_OWNED, ...FURNITURE.map(f => f.id), ...FUNCTION_ITEMS.map(i => i.id), ...HOME_UPGRADES.map(i => i.id), ...BIG_ITEMS.map(i => i.id)])];
    state.upgrades = HOME_UPGRADES.map(i => i.id);
    state.carried = FUNCTION_ITEMS.slice(0, 2).map(i => i.id);
  }
}
function resetMetaForNewSlot() {
  state.money = 0; state.houseTier = 1; state.owned = [...STARTER_OWNED]; state.upgrades = []; state.carried = []; state.car = false;
  state.achievements = {}; state.collection = { events: [], wild: [], chars: [] };
  state.nightsDone = 0; state.singleNights = 0;
  state.daily = { date: '', seed: 0, best: 0, done: false };
  state.endless = { active: false, night: 0, bp: 90, best: 0 };
  state.shopStock = { key: '', day: 0, diff: 0, size: DAILY_SHOP_SIZE, ids: [] };
  state.shopAvailable = false;
  state.familyPromptPending = false;
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  state.hotIdle = 0;
}
function beginNewGame(draft, beginTutorial, opts = {}) {
  if (!draft) return;
  if (opts.slotId) setActiveSlot(opts.slotId);
  if (state.placing) cancelPlacement(true);
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeQAModal(); closeMoreMenu(); closeAllMetaModals();
  state.setup = null;
  showScreen('game');
  resetGameState();
  if (!opts.keepMeta) resetMetaForNewSlot();
  if (state.mode !== 'daily') applyQaBootstrap();
  // 每日挑战固定 H1、固定卡组前不继承家产（但保留成就 / 图鉴 / 设置）
  if (opts.mode === 'daily') { state.houseTier = 1; state.owned = [...STARTER_OWNED]; state.upgrades = []; state.carried = []; state.car = false; }
  state.mode = opts.mode || 'normal';
  setHouseTier(state.houseTier || 1);
  rebuildHouseVisual(state.houseTier || 1);
  carMesh.visible = !!state.car;
  state.parentStyle = draft.identity === 'lady' ? 'lady' : 'lord';
  rebuildParentForStyle(state.parentStyle);
  // 家庭成员：每日挑战/显式 templateId 优先；否则使用向导的自由组合阵容
  let rosterToUse, tplId;
  if (opts.templateId && TEMPLATE_BY_ID[opts.templateId]) {
    tplId = opts.templateId;
    rosterToUse = [...TEMPLATE_BY_ID[tplId].members];
  } else if (Array.isArray(draft.roster) && draft.roster.length) {
    rosterToUse = normalizeRoster(draft.roster);
    tplId = matchFamilyTemplate(rosterToUse);
  } else {
    tplId = TEMPLATE_BY_ID[draft.templateId] ? draft.templateId : 'default';
    rosterToUse = [...TEMPLATE_BY_ID[tplId].members];
  }
  state.structure = structureForRoster(rosterToUse);
  applySpouseTitle(rosterToUse.includes('partner') ? (draft.spouse || '伴侣') : '伴侣');
  applyFamilyRoster(rosterToUse, { silent: true, templateId: tplId });
  ensureTierRoomUses(state.houseTier || 1, tplId, rosterToUse);
  syncRoomColors();
  state.stats = freshStats(); state.useChangeLeft = 1; state.undoStack = [];
  state.H = 10; state.B = 90; state.nightNo = 0;
  computeDerived();
  state.Mmax = budgetBase(); state.M = state.Mmax; state.S = state.effects.smax;
  state.phase = 'layout';
  if (opts.mode === 'daily') {
    const date = opts.date || todayKey();
    const seed = hashStr('zhapi-daily-' + date);
    state.queueSeed = seed;
    const prevDaily = state.daily && state.daily.date === date ? state.daily : { ...state.daily, best: 0, done: false, grade: '', score: 0 };
    state.daily = { ...prevDaily, date, seed, done: false, templateId: tplId, attempts: (prevDaily.attempts || 0) + 1 };
    state.stats.daily = true;
  }
  if (opts.mode === 'endless') {
    state.queueSeed = state.queueSeed || freshQueueSeed();
    state.endless = { ...state.endless, active: true, night: 0, bp: 90, best: state.endless.best || 0, failed: false };
  }
  resetEventPropsVisual();
  placeActorsHome(true);
  resetCameraHome(true);
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0;
  applySettingsToRuntime();
  computeHotAndAudio(); syncAudioScene();
  collectRosterChars(); checkAchievements();
  commitAll(); updateActorBadges(); renderRoomChipsStatic(); renderAllBuildUI(); projectLabels(); updateEventCard(); updateHUD();
  if (beginTutorial && state.mode === 'normal') startTutorialNight();
  else {
    saveProgress();
    const tpl = templateForState(state.templateId, state.roster);
    const modeTxt = state.mode === 'daily' ? '📅 每日挑战' : state.mode === 'endless' ? '♾ 无尽夜班' : '🏠 已就位';
    toast(`${modeTxt} · ${tpl.icon} ${tpl.name}`, 2400);
    sfx('match');
  }
}
function startTutorialNight() {
  if (state.phase !== 'layout') { toast('请先结束当前夜班，再开始新手教学'); return; }
  if (state.placing) cancelPlacement(true);
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeQAModal(); closeMoreMenu(); hideTip();
  showScreen('game');
  $('settle-modal')?.classList.add('hidden');
  state.tutorialPrevNightNo = state.nightNo;
  state.pendingTutorial = true;
  startNight();
  toast('🎓 新手教学：跟着左上角提示做', 3200);
  sfx('faceUp');
}
function updateTutorialCard() {
  const card = $('tutorial-card'); if (!card) return;
  const tut = state.tutorial, night = state.night;
  if (!tut || !night || state.phase !== 'night') { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  const done = night.resolvedCount;
  const activeIdx = state.active ? Math.max(0, Math.min(2, night.spawnIndex - 1)) : Math.min(2, done);
  const copy = TUTORIAL_COPY[activeIdx];
  const displayNo = state.active ? activeIdx + 1 : Math.min(3, done + 1);
  $('tc-step').textContent = `${displayNo} / 3`;
  $('tc-title').textContent = copy.title;
  $('tc-tip').textContent = copy.tip;
  $('tc-progress').textContent = [0, 1, 2].map((i) => (i < done ? '✓' : (state.active && i === activeIdx) ? '●' : '○')).join(' ');
}
function openHomeOverlay() { showScreen('home'); resetCameraHome(true); updateHomeContinue(); }
function goHomeFromGame(force = false) {
  if (state.assetPreview) exitAssetPreview(true);
  if (state.phase === 'night') {
    if (!force && !window.confirm('夜班进行中，返回首页将放弃本夜（已保存的布局 / 家庭会保留）。确定返回？')) return;
    state.nightNo = Math.max(0, state.nightNo - 1);
    state.phase = 'layout'; state.night = null; state.active = null; state.panelOpen = false; state.keys = {};
    $('action-panel')?.classList.add('hidden'); $('event-card')?.classList.add('hidden'); $('event-bubble')?.classList.add('hidden');
    state.tutorial = null; state.pendingTutorial = false;
    resetEventPropsVisual(); state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
    state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax;
    computeDerived(); state.S = state.effects.smax;
    placeActorsHome(true); computeHotAndAudio(); commitAll(); updateActorBadges(); renderRoomChipsStatic(); projectLabels(); updateEventCard();
  } else if (state.phase === 'settle') {
    $('settle-modal')?.classList.add('hidden');
    state.phase = 'layout'; state.settle = null; state.night = null; state.active = null;
    state.tutorial = null; hideTutorialCard?.();
    state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax;
    computeDerived(); state.S = state.effects.smax;
    placeActorsHome(true); computeHotAndAudio(); commitAll(); updateActorBadges(); renderRoomChipsStatic(); projectLabels(); updateEventCard();
  }
  state.familyPromptPending = false;
  if (state.phase === 'layout') saveProgress();
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeQAModal(); closeMoreMenu(); hideTip();
  closeHelp(); closeLayoutModal(); closeAllMetaModals();
  document.body.classList.remove('panel-open');
  $('action-panel')?.classList.add('hidden'); $('event-card')?.classList.add('hidden'); $('event-bubble')?.classList.add('hidden');
  $('settle-modal')?.classList.add('hidden');
  showScreen('home');
  resetCameraHome(true);
  syncAudioScene(); updateHUD(); updateActorBadges(); projectLabels(); renderRoomChipsStatic();
  sfx('click');
}
// 任何场合一键退出回主页（不弹确认，跨过所有弹窗 / 向导 / 夜班 / 结算 / 预览）
function quickHome() {
  if (state.assetPreview) exitAssetPreview(true);
  if (state.screen === 'setup') { cancelSetup(); showScreen('home'); updateHomeContinue(); return; }
  goHomeFromGame(true);
  closeAllMetaModals(); closeHelp(); closeLayoutModal();
  showScreen('home');
  updateHomeContinue();
}
function hideTutorialCard() { $('tutorial-card')?.classList.add('hidden'); }
function continueFromSave(slot = activeSlot) {
  const s = getSavedGame(slot);
  if (!s) { toast('该存档为空，先开始新游戏吧'); return; }
  setActiveSlot(slot);
  if (state.placing) cancelPlacement(true);
  state.setup = null;
  showScreen('game');
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeQAModal(); closeMoreMenu(); hideTip(); closeAllMetaModals();
  $('settle-modal')?.classList.add('hidden');
  applyMetaFromSave(s);
  applyQaBootstrap();
  state.phase = 'layout';
  state.layout = { ...cloneLayout(DEFAULT_LAYOUT), ...(s.layout || {}) };
  state.roomUses = { ...cloneUses(DEFAULT_ROOM_USES), ...(s.roomUses || {}) };
  state.roster = normalizeRoster((Array.isArray(s.roster) ? s.roster : ['parent', 'child', 'elder', 'dog']).filter(id => !!actors[id] || id === 'parent'));
  state.templateId = (s.templateId === CUSTOM_TEMPLATE_ID || TEMPLATE_BY_ID[s.templateId]) ? s.templateId : matchFamilyTemplate(state.roster);
  state.structure = structureForRoster(state.roster);
  state.houseTier = Math.max(1, Math.min(4, Number(s.houseTier) || 1));
  setHouseTier(state.houseTier);
  ensureTierRoomUses(state.houseTier, state.templateId, state.roster);
  rebuildHouseVisual(state.houseTier);
  syncRoomColors();
  state.parentStyle = s.parentStyle === 'lady' ? 'lady' : 'lord';
  rebuildParentForStyle(state.parentStyle);
  applySpouseTitle(s.spouseTitle || '伴侣');
  state.sleepPlan = s.sleepPlan && typeof s.sleepPlan === 'object' ? { ...s.sleepPlan } : buildAutoSleepPlan();
  state.nightNo = Math.max(0, Number(s.nightNo) || 0);
  state.stats = { ...freshStats(), ...(s.stats || {}) };
  state.queueSeed = Number(s.queueSeed) || freshQueueSeed();
  state.mode = 'normal';
  state.familyPromptPending = false;
  state.showcaseAll = false; state.assetPreview = null; state.pendingPreviewEvent = null; state.previewSnapshot = null;
  state.tutorial = null; state.pendingTutorial = false; state.tutorialPrevNightNo = 0;
  state.settle = null; state.night = null; state.active = null; state.panelOpen = false; state.keys = {};
  state.undoStack = []; state.useChangeLeft = 1;
  state.members = freshMembers(0);
  state.H = 10; state.B = 90;
  if (state.car) { carMesh.visible = true; carMesh.position.set(state.houseTier >= 4 ? 10.0 : 6.4, .02, state.houseTier >= 4 ? 1.45 : 3.72); } else carMesh.visible = false;
  applySettingsToRuntime();
  computeDerived();
  state.Mmax = budgetBase(); state.M = state.Mmax; state.S = state.effects.smax;
  placeActorsHome(true); resetEventPropsVisual(); resetCameraHome(true);
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
  collectRosterChars();
  computeHotAndAudio(); syncAudioScene();
  commitAll(); updateActorBadges(); renderRoomChipsStatic(); renderAllBuildUI(); projectLabels(); updateEventCard(); updateHUD();
  const tpl = templateForState(state.templateId, state.roster);
  toast(`▶ 存档 ${slot} · 第 ${state.nightNo + 1} 夜`, 2200);
  sfx('select');
}
function resetSaveFromHome() {
  const btn = $('btn-home-reset');
  const s = getSavedGame();
  if (s && btn && btn.dataset.armed !== '1') {
    btn.dataset.armed = '1';
    btn.textContent = '再点一次确认重置';
    setTimeout(() => { if (btn) { btn.dataset.armed = ''; btn.textContent = '🗑 重置存档'; } }, 3200);
    toast('再次点击「重置存档」确认清空存档与进度', 2400);
    return;
  }
  if (btn) { btn.dataset.armed = ''; btn.textContent = '🗑 重置存档'; }
  try { localStorage.removeItem(slotKey(activeSlot)); } catch (e) { /* ignore */ }
  resetMetaForNewSlot();
  resetGameState();
  setHouseTier(1); rebuildHouseVisual(1); carMesh.visible = false;
  placeActorsHome(true); resetCameraHome(true); computeHotAndAudio();
  showScreen('home');
  updateHomeContinue();
  toast(`🗑 存档 ${activeSlot} 已重置`, 2000);
  sfx('click');
}
/* ---- 开局向导：身份 → 家庭成员（预设 + 自由勾选）→ 伴侣称呼（有伴侣时）→ 确认 ---- */
const SETUP_DEFAULT_ROSTER = ['parent', 'partner'];
function setupCapacity() { return familyCapacity({ houseTier: 1, car: false }); }
function setupDraft() {
  if (!state.setup) state.setup = { step: 0, identity: 'lord', spouse: '伴侣', templateId: 'custom', roster: [...SETUP_DEFAULT_ROSTER] };
  const s = state.setup;
  if (!Array.isArray(s.roster) || !s.roster.length) s.roster = [...SETUP_DEFAULT_ROSTER];
  s.roster = normalizeRoster(s.roster);
  const cap = setupCapacity();
  if (s.roster.length > cap) {
    const keep = s.roster.filter((id) => id === 'parent' || id === 'partner').slice(0, cap);
    for (const id of s.roster) { if (keep.length >= cap) break; if (!keep.includes(id)) keep.push(id); }
    s.roster = normalizeRoster(keep);
  }
  s.templateId = matchFamilyTemplate(s.roster);
  return s;
}
function setupStepsList() {
  const s = setupDraft();
  return ['identity', 'partner', ...(s.roster.includes('partner') ? ['spouseName'] : []), 'family', 'confirm'];
}
function openSetup() {
  state.setup = { step: 0, identity: 'lord', spouse: '伴侣', templateId: 'custom', roster: [...SETUP_DEFAULT_ROSTER] };
  showScreen('setup');
  renderSetup();
  sfx('click');
}
function renderSetup() {
  const s = setupDraft();
  const keys = setupStepsList();
  s.step = Math.max(0, Math.min(keys.length - 1, s.step));
  const step = keys[s.step];
  const stepNames = { identity: '你的角色', partner: '是否有伴侣', family: '家庭成员', spouseName: '伴侣称呼', confirm: '确认' };
  const nums = ['①', '②', '③', '④', '⑤'];
  const dots = keys.map((k, i) => `<span class="setup-step${i === s.step ? ' active' : (i < s.step ? ' done' : '')}">${nums[i]} ${stepNames[k]}</span>`).join('');
  $('setup-steps')['innerHTML'] = dots;
  const cap = setupCapacity();
  const hasPartner = s.roster.includes('partner');
  const left = Math.max(0, cap - s.roster.length);
  let html = '';
  if (step === 'identity') {
    html = `<div class="setup-grid">
      ${[['lord', '🧑 一家主君', '旧西装 + 睡衣'], ['lady', '👩 当家主母', '围裙 + 盘发']].map(([v, n, d]) => `<button type="button" class="setup-opt${s.identity === v ? ' selected' : ''}" data-setup-pick="identity" data-val="${v}"><b>${n}<span class="so-tag">${s.identity === v ? '✓' : ''}</span></b><small>${d}</small></button>`).join('')}
    </div>`;
  } else if (step === 'partner') {
    html = `<div class="setup-grid">
      <button type="button" class="setup-opt${hasPartner ? ' selected' : ''}" data-setup-pick="partner" data-val="yes"><b>💞 有伴侣<span class="so-tag">${hasPartner ? '✓' : ''}</span></b><small>伴侣会占 1 个家庭成员位，下一步选择称呼（老婆 / 老公 / 伴侣）。</small></button>
      <button type="button" class="setup-opt${!hasPartner ? ' selected' : ''}" data-setup-pick="partner" data-val="no"><b>🧍 单身家长<span class="so-tag">${!hasPartner ? '✓' : ''}</span></b><small>跳过伴侣称呼，直接进入家庭成员选择；可以多选 1 位家人。</small></button>
    </div>`;
  } else if (step === 'family') {
    const fixedChips = [
      `<span class="sf-chip fixed"><span class="sf-ico">${s.identity === 'lady' ? '👩' : '🧑'}</span><b>自己 · ${s.identity === 'lady' ? '当家主母' : '一家主君'}</b></span>`,
      hasPartner ? `<span class="sf-chip fixed"><span class="sf-ico">🧑‍🤝‍🧑</span><b>伴侣 · ${s.spouse}</b><small>占 1 位</small></span>` : '',
    ].join('');
    const groupsHtml = CUSTOM_MEMBER_GROUPS.filter((g) => g.key !== 'base').map((g) => {
      const members = CUSTOM_MEMBERS.filter((m) => m.group === g.key);
      const btns = members.map((m) => {
        const on = s.roster.includes(m.id);
        const locked = m.id === 'child' && !s.roster.includes('baby');
        const full = !on && !locked && s.roster.length >= cap;
        const checkTxt = on ? '✓' : locked ? '🔒 先选婴儿' : full ? '已满' : '';
        const cls = `fb-btn${on ? ' on' : ''}${locked && !on ? ' locked' : ''}${full ? ' full' : ''}`;
        return `<button type="button" class="${cls}" data-setup-member="${m.id}" title="${locked && !on ? '要先选择婴儿，才会有儿童' : m.note}"><span class="fb-ico">${m.icon}</span><span class="fb-name">${m.name}</span><span class="fb-check">${checkTxt}</span></button>`;
      }).join('');
      return `<div class="fb-group"><div class="fb-group-head"><b>${g.name}</b><small>${g.hint}</small></div><div class="fb-items">${btns}</div></div>`;
    }).join('');
    html = `<div class="setup-family">
      <div class="setup-slots">${fixedChips}<span class="sf-chip count"><b>家庭成员位 ${s.roster.length} / ${cap}</b><small>${left > 0 ? `还可选择 ${left} 位` : '已满，可在换房后继续添置'}</small></span></div>
      <div class="family-builder">${groupsHtml}</div>
      <div class="setup-family-note">家庭成员位共 ${cap} 个（含自己与伴侣）。勾选想一起生活的人；婴儿先解锁，选了婴儿才能选儿童。进入游戏后，在任一布置阶段都能从「⋯ → 添置家当」继续为家人购置家当。</div>
    </div>`;
  } else if (step === 'spouseName') {
    html = `<div class="setup-grid three">
      ${[['老婆', '👩 老婆'], ['老公', '👨 老公'], ['伴侣', '🧑‍🤝‍🧑 伴侣']].map(([v, n]) => `<button type="button" class="setup-opt${s.spouse === v ? ' selected' : ''}" data-setup-pick="spouse" data-val="${v}"><b>${n}<span class="so-tag">${s.spouse === v ? '✓' : ''}</span></b></button>`).join('')}
    </div>`;
  } else {
    const memNames = s.roster.map(id => `${MEMBER_LABEL[id] || MEMBER_SHORT[id] || id}`).join('、');
    html = `<div class="setup-confirm">
        <div class="sc-row"><span>你的角色</span><span>${s.identity === 'lady' ? '👩 当家主母' : '🧑 一家主君'}</span></div>
        <div class="sc-row"><span>伴侣</span><span>${hasPartner ? '有伴侣 · ' + s.spouse : '单身家长'}</span></div>
        <div class="sc-row"><span>家庭成员</span><span>${s.roster.length} / ${cap} · ${memNames}</span></div>
        <div class="sc-row"><span>存档</span><span>💾 ${activeSlot} / 4</span></div>
      </div>
      <div class="setup-final-actions">
        <button type="button" class="btn btn-primary" data-setup-finish="tutorial">🎓 新手教学</button>
        <button type="button" class="btn" data-setup-finish="skip">跳过，直接布置</button>
      </div>`;
  }
  $('setup-body')['innerHTML'] = html;
  $('btn-setup-prev').disabled = s.step === 0;
  $('btn-setup-next').style.display = step === 'confirm' ? 'none' : '';
  $('setup-hint').textContent = step === 'confirm' ? '确认后开始第 1 夜' : step === 'family' ? `已选 ${s.roster.length}/${cap}${left > 0 ? ` · 还可选 ${left} 位` : ' · 已满'}` : step === 'partner' ? '有伴侣 / 单身家长' : step === 'spouseName' ? '选择伴侣称呼' : `${s.step + 1} / ${keys.length}`;
  $('btn-setup-next').disabled = step === 'family' && s.roster.length === 0;
}
function setupPick(kind, val) {
  const s = setupDraft();
  if (kind === 'identity') s.identity = val === 'lady' ? 'lady' : 'lord';
  else if (kind === 'spouse') s.spouse = val;
  else if (kind === 'partner') {
    const has = val === 'yes';
    const extras = s.roster.filter((id) => id !== 'parent' && id !== 'partner');
    let next = normalizeRoster(['parent', ...(has ? ['partner'] : []), ...extras]);
    const cap = setupCapacity();
    if (next.length > cap) {
      const drop = next[next.length - 1];
      const dropName = MEMBER_LABEL[drop] || MEMBER_SHORT[drop] || drop;
      next = next.slice(0, cap);
      toast(`家庭成员位共 ${cap} 个，已移出「${dropName}」`, 2400);
    }
    s.roster = next;
    s.templateId = matchFamilyTemplate(s.roster);
    if (!has) s.spouse = s.spouse || '伴侣';
  } else if (kind === 'member') {
    const res = setupFamilyToggle(s.roster, val, { capacity: setupCapacity() });
    if (!res.ok) { toast(`🔒 ${res.reason}`, 2400); sfx('absurd'); return; }
    s.roster = res.roster;
    s.templateId = matchFamilyTemplate(s.roster);
  } else return;
  renderSetup();
  sfx('click');
}
function setupNext() {
  const s = setupDraft(); const keys = setupStepsList();
  if (s.step >= keys.length - 1) return;
  s.step++; renderSetup(); sfx('click');
}
function setupPrev() {
  const s = setupDraft(); if (s.step <= 0) return;
  s.step--; renderSetup(); sfx('click');
}
function cancelSetup() {
  state.setup = null;
  showScreen('home');
  resetCameraHome(true);
  sfx('click');
}

/* ================= HUD / 状态条 ================= */
const TAG_NAMES = { living: '客厅事件', emotion: '情绪类', family: '家庭活动', night: '夜间事件', study: '学习类', food: '食材类', chores: '家务类', dirt: '脏乱类', noise: '噪音类', health: '健康类', pet: '宠物类', wild: '离谱事件', winter: '冬季事件' };
function hBonusesText(eff) {
  const parts = [];
  for (const [tag, v] of Object.entries(eff.hBonus || {})) if (v) parts.push(`${TAG_NAMES[tag] || tag} +${v}（${(eff.hBonusSource[tag] || []).join('/')}）`);
  return parts;
}
const MEMBER_SHORT = { parent: '你', partner: '伴侣', child: '孩子', teen: '大宝', baby: '二宝', elder: '奶奶', elderY: '爷爷', dog: '狗', cat: '猫', gpig: '荷兰猪', parrot: '鹦鹉', fish: '金鱼' };
function renderNightContextChips() {
  const ctx = getContext();
  const cf = $('chip-family');
  if (cf) {
    cf.classList.remove('hidden');
    if (state.showcaseAll) {
      cf.textContent = '🧑‍🤝‍🧑 全员同框（验收）';
      cf.dataset.tip = '<b>全员同框验收</b><br>7 个人形角色 + 4 只宠物同时出场；金鱼通过摆放鱼缸查看。';
      cf.title = '全员同框（验收）';
    } else {
      const tpl = templateForState();
      const capNow = familyCapNow();
      cf.textContent = `${tpl.icon} ${tpl.name}`;
      const names = state.roster.map((id) => `${MEMBER_LABEL[id] || MEMBER_SHORT[id] || id}`).join('、');
      cf.dataset.tip = `<b>${tpl.icon} ${tpl.name}</b><br>成员（${state.roster.length}/${capNow}）：${names}<br>${tpl.feature}<br>「⋯ → 添置家当」可为家人购置家当`;
      cf.title = `${tpl.name}：${names}（${state.roster.length}/${capNow}）`;
    }
  }
  const cs = $('chip-season'); const ca = $('chip-affix');
  if (cs) {
    if (ctx.seasons.length) {
      cs.classList.remove('hidden');
      cs.textContent = ctx.seasons.map((s) => `${s.icon}${s.name}`).join(' · ');
      cs.title = `时令：${ctx.seasons.map((s) => `${s.name}｜${s.effectText}`).join('\n')}`;
      cs.dataset.tip = `<b>时令</b>（第 ${ctx.nightIndex} 夜）<br>${ctx.seasons.map((s) => `${s.icon} ${s.name}：${s.effectText}`).join('<br>')}`;
    } else { cs.classList.add('hidden'); cs.textContent = ''; delete cs.dataset.tip; }
  }
  if (ca) {
    if (ctx.affixes.length) {
      ca.classList.remove('hidden');
      ca.textContent = ctx.affixes.map((a) => `${a.icon}${a.name}`).join(' · ');
      ca.title = `事件词缀：${ctx.affixes.map((a) => `${a.name}（${a.type}）｜${a.effectText}`).join('\n')}`;
      ca.dataset.tip = `<b>事件词缀</b><br>${ctx.affixes.map((a) => `${a.icon} ${a.name}（${a.type}）：${a.effectText}`).join('<br>')}`;
    } else { ca.classList.add('hidden'); ca.textContent = ''; delete ca.dataset.tip; }
  }
}
function updateHUD() {
  if (!state.effects) return;
  const layoutPhase = state.phase === 'layout';
  const eff = layoutPhase && (state.placing || state.roomModal.open) ? previewEffects() : (state.effects || evalLayout(state.layout, state.roomUses));
  const sMax = eff.smax;
  const H = Math.round(state.H);
  $('val-h').textContent = signed(H);
  $('bar-h').style.width = `${clamp((state.H + 100) / 200 * 100, 0, 100)}%`;
  const hb = hBonusesText(eff);
  const sVal = layoutPhase ? sMax : Math.max(0, Math.round(state.S));
  $('val-s').textContent = fmtS(sVal);
  $('den-s').textContent = `/${sMax}`;
  $('bar-s').style.width = `${clamp(sVal / Math.max(1, sMax) * 100, 0, 100)}%`;
  const B = Math.round(state.B);
  $('val-b').textContent = B;
  $('bar-b').style.width = `${clamp(B / 150 * 100, 0, 100)}%`;
  const sb = $('stat-b');
  sb.classList.toggle('warn', B >= 110 && B < 130);
  sb.classList.toggle('dead', B >= 130);
  const Mmax = state.Mmax || budgetBase();
  const Mv = layoutPhase ? Mmax : Math.max(0, Math.round(state.M));
  $('val-m').textContent = Mv;
  $('den-m').textContent = `/${Mmax}`;
  $('bar-m').style.width = `${clamp(Mv / Mmax * 100, 0, 100)}%`;
  $('stat-m').classList.toggle('warn', !layoutPhase && Mv <= 20);
  // 说明默认不显示：点击（手机）/ 悬停（桌面）数值卡才出现
  const sleepInfo = computeSleepInfo();
  const sleepLine = humanIds().map(id => `${MEMBER_SHORT[id]}·${sleepInfo.memberInfo[id].label}`).join(' ');
  $('stat-h').dataset.tip = `<b>家庭和谐 H：${signed(H)}</b>（−100 ~ +100，权重 40%）${hb.length ? `<br>正向加成：${hb.join('；')}` : '<br>暂无家具正向加成'}`;
  $('stat-s').dataset.tip = layoutPhase
    ? `<b>睡眠上限：${sMax}min</b><br>基础 480min${eff.smaxBonus ? ` + ${eff.smaxBonus}min（${eff.smaxSource}）` : '（无加成）'}<br>床位：${sleepLine}`
    : `<b>睡眠：${sVal} / ${sMax}min</b><br>本夜已消耗 ${Math.max(0, sMax - sVal)}min<br>床位：${sleepLine}`;
  $('stat-b').dataset.tip = `<b>家长血压：${B} / 150</b><br>正常 80–120；一档 ≤110 / 二档 110–130 / 三档 130–150<br>≥150 血压爆炸住院重开（唯一红线）`;
  $('stat-m').dataset.tip = `<b>家庭预算：¥${Mv} / ¥${Mmax}</b><br>${layoutPhase ? '开夜前不消耗预算' : `本夜已花 ¥${Mmax - Mv}`}`;
  // 计数（仅用于抽屉角标与验收信息）
  const items = Object.values(eff.items);
  const stock = items.filter(i => !i.placed).length;
  const active = items.filter(i => i.active).length;
  const wrong = items.filter(i => i.placed && !i.active).length;
  $('chip-layout').textContent = `生效 ${active}/${FURNITURE.length} · 库存 ${stock}` + (wrong ? ` · 放错 ${wrong}` : '');
  const usesForChip = layoutPhase && state.roomModal.open ? livePreviewUses() : state.roomUses;
  const queue = state.phase === 'night' && state.night ? state.night.queue : queueFor(usesForChip, eff);
  const totalEv = queue.length;
  let processedEv = 0;
  if (state.phase === 'night' && state.night) {
    processedEv = state.night.resolvedCount;
    $('chip-events').textContent = `本夜事件 ${processedEv}/${totalEv} 已处理`;
  } else if (state.phase === 'settle' && state.settle) {
    $('chip-events').textContent = `本夜事件 ${state.settle.records.length} 件已结算`;
  } else $('chip-events').textContent = `本夜事件 ${totalEv} 件`;
  const hotChip = $('chip-hot');
  hotChip.classList.toggle('hidden', !state.hot);
  hotChip.textContent = state.hot ? `高压 · ${state.threatReason || '伪人态'}` : '高压 · 伪人态';
  if (layoutPhase) $('chip-phase').textContent = '布置 · 22:00';
  else if (state.phase === 'night') $('chip-phase').textContent = `第 ${state.nightNo} 夜 · ${processedEv}/${totalEv}`;
  else $('chip-phase').textContent = `第 ${state.nightNo} 夜 · 天亮`;
  // 按钮
  const bStart = $('btn-start');
  bStart.disabled = state.phase !== 'layout';
  bStart.textContent = state.phase === 'layout' ? '☀️ 开始值班' : state.phase === 'night' ? '值班中…' : '已天亮';
  for (const id of ['btn-sleep', 'btn-rooms', 'btn-recommend', 'btn-family', 'btn-qa']) { const el = $(id); if (el) el.disabled = state.phase !== 'layout'; }
  updatePreviewBanner();
  updateTutorialCard();
  $('btn-undo').disabled = state.phase !== 'layout' || !state.undoStack.length;
  $('btn-undo').textContent = `↶${state.undoStack.length ? ` ${state.undoStack.length}` : ''}`;
  $('btn-undo').title = `撤销（${state.undoStack.length}/20）`;
  $('btn-soft').textContent = `伪人态：${state.uncanny === 'standard' ? '标准' : '柔和'}`;
  const bWasd = $('btn-wasd'); if (bWasd) bWasd.textContent = `⌨️ 键盘：${state.wasd ? '开' : '关'}`;
  const tier = currentTier();
  const modeTag = state.mode === 'daily' ? ' · 📅每日' : state.mode === 'endless' ? ` · ♾无尽${state.endless.night || 0}` : '';
  $('top-title').textContent = (state.phase === 'layout' ? `${tier.id} ${tier.name}` : state.phase === 'night' ? `第 ${state.nightNo} 夜` : '天亮') + modeTag;
  const mc = $('chip-money');
  if (mc) {
    mc.textContent = `💰 ¥${state.money}`;
    mc.dataset.tip = `<b>家庭账户：¥${state.money}</b><br>每夜工资入账后可在家商店购买 58 件道具 / 家装 / 家具 / 户型 / 代步车。`;
  }
  const bag = $('chip-bag');
  if (bag) {
    const cap = tier.carry;
    bag.classList.toggle('hidden', !state.carried.length);
    bag.textContent = `🎒 携带 ${state.carried.length}/${cap}`;
    bag.dataset.tip = `<b>随身携带（${state.carried.length}/${cap}）</b><br>${state.carried.map(id => { const it = FUNCTION_ITEMS.find(x => x.id === id); return it ? it.icon + it.name + '：' + it.effectText : id; }).join('<br>') || '点击顶层「🛒 商店」或在⋯菜单购买功能道具并携带'}`;
  }
  document.body.dataset.phase = state.phase === 'night' ? 'night' : state.phase === 'settle' ? 'settle' : 'layout';
  document.body.dataset.hot = state.hot ? 'true' : 'false';
  const fab = $('fab-badge'); if (fab) fab.textContent = stock;
  updateMuteBtn();
  updateMoodPanel();
  renderNightContextChips();
}

/* ================= 布置面板 UI ================= */
function ownedFurniture() { return FURNITURE.filter(f => state.owned.includes(f.id)); }
function countFit(filter) {
  const owned = ownedFurniture();
  if (filter === 'all') return owned.length;
  const placingId = state.placing ? state.placing.itemId : null;
  if (filter === 'inventory') return owned.filter(f => !state.layout[f.id].placed && f.id !== placingId).length;
  return owned.filter(f => f.fit.includes(filter) || f.fit.includes(baseUse(filter))).length;
}
function renderDockTabs() {
  const tabs = $('dock-tabs').querySelectorAll('.tab');
  tabs.forEach((t) => {
    const f = t.dataset.filter;
    t.classList.toggle('active', f === state.dockFilter);
    const span = t.querySelector('span');
    if (span) span.textContent = countFit(f);
  });
  $('tab-inv-count').textContent = countFit('inventory');
}
function renderItemList() {
  const list = $('item-list'); if (!list) return;
  const f = state.dockFilter;
  const placingId = state.placing ? state.placing.itemId : null;
  const defs = ownedFurniture().filter((def) => {
    if (f === 'all') return true;
    if (f === 'inventory') return !state.layout[def.id].placed && def.id !== placingId;
    return def.fit.includes(f) || def.fit.includes(baseUse(f));
  });
  const eff = state.effects || evalLayout(state.layout, state.roomUses);
  list['innerHTML'] = defs.map((def) => {
    const p = state.layout[def.id];
    const info = eff.items[def.id];
    let stateText = '库存中', stateCls = 'stock';
    if (p.placed) {
      if (info.active) { stateText = '已生效'; stateCls = 'ok'; }
      else { stateText = '放错不生效'; stateCls = 'warn'; }
    }
    const selected = state.placing && state.placing.itemId === def.id;
    const cls = `item-card${p.placed ? (info.active ? ' placed-ok' : ' placed-warn') : ''}${selected ? ' selected' : ''}`;
    return `<button type="button" class="${cls}" data-item="${def.id}" title="${p.placed ? '点击重新摆放 / 旋转' : '点击选择后在地板或预览位置摆放'}">
      <div class="ic-top"><span class="ic-icon">${def.icon}</span><div><span class="ic-name">${def.name}</span></div><span class="ic-state ${stateCls}">${stateText}</span></div>
    </button>`;
  }).join('') || '<div class="panel-tip" style="padding:12px">该分类下没有家具</div>';
}
function updatePlacementUI() {
  const pc = $('place-controls');
  if (state.placing) {
    pc.classList.remove('hidden');
    updateGhostVisual();
  } else {
    pc.classList.add('hidden');
  }
  const selId = state.placing ? state.placing.itemId : null;
  $('item-list')?.querySelectorAll('.item-card').forEach((c) => c.classList.toggle('selected', c.dataset.item === selId));
  if (state.dockOpen) updateDockMetrics();
}
function renderPreview() {
  const pe = previewEffects();
  const uses = livePreviewUses();
  const queue = queueFor(uses, pe);
  const effItems = pe.items;
  const chips = [];
  const keyVal = {};
  const add = (key, html, cls = '') => { keyVal[key] = html; chips.push({ key, html, cls }); };
  add('smax', `🛏 睡眠上限 <b>${pe.smax}min</b> <span class="pc-src">${pe.smaxBonus ? `+${pe.smaxBonus} ${pe.smaxSource}` : '无加成'}</span>`, pe.smaxBonus ? '' : 'none');
  const evFor = (tag) => queue.find(q => q.def.tags.includes(tag));
  for (const [key, label, tag] of [['study', '📚 学习事件', 'study'], ['night', '🌙 起夜事件', 'night'], ['food', '🧊 食材事件', 'food']]) {
    const q = evFor(tag) || queue.find(x => x.eventId === (tag === 'study' ? 'homework' : tag === 'night' ? 'elder_night' : 'kitchen_food'));
    const def = tag === 'study' ? EVENTS.homework : tag === 'night' ? EVENTS.elder_night : EVENTS.kitchen_food;
    const info = q ? q.info : effectiveEventInfo(def, def.use, pe);
    const mod = info.lvMods[0];
    add(key, `${label} <b>Lv${info.lv} · ${info.steps}步</b> <span class="pc-src">${mod ? `Lv${mod.value} ${mod.source}` : '无降级'}</span>`, mod ? '' : 'none');
  }
  const choresPct = pe.actionSleepPct.chores || 0;
  add('chores', `🧹 家务动作 <b>${choresPct ? `睡眠 ${Math.round(choresPct * 100)}%` : '无减耗'}</b> <span class="pc-src">${choresPct ? pe.actionSleepPctSource.chores : '洗碗机 −50% / 燃气灶 −10%'}</span>`, choresPct ? '' : 'none');
  const studyMin = pe.actionSleepMin.study || 0;
  add('studyMin', `📖 学习动作 <b>${studyMin ? `睡眠 ${studyMin}min` : '无减耗'}</b> <span class="pc-src">${studyMin ? pe.actionSleepMinSource.study : '儿童书桌 −10min'}</span>`, studyMin ? '' : 'none');
  const hb = hBonusesText(pe);
  add('hbonus', `💛 正向 H 加成 <b>${hb.length ? hb.join('；') : '无'}</b>`, hb.length ? '' : 'none');
  const activeCount = Object.values(effItems).filter(i => i.active).length;
  const wrongCount = Object.values(effItems).filter(i => i.placed && !i.active).length;
  if (wrongCount > 0) add('wrong', `⚠ 放错房间不生效 <b>${wrongCount} 件</b> <span class="pc-src">移到适配房间即生效</span>`, 'warn');
  else add('active', `✅ 生效家具 <b>${activeCount} / 16</b> <span class="pc-src">库存 ${Object.values(effItems).filter(i => !i.placed).length} 件</span>`, 'none');
  const evHtml = `🎬 本夜事件（${queue.length} 件）：${queue.map(q => `<b>${USES[q.roomUse].name}·${q.def.title}</b> Lv${q.info.lv}/${q.info.steps}步`).join(' · ')}`;
  add('events', evHtml, 'events');

  const prev = state.prevPreview || {};
  const html = chips.map(c => `<span class="preview-chip ${c.cls}${prev[c.key] !== undefined && prev[c.key] !== c.html ? ' changed' : ''}" data-pkey="${c.key}">${c.html}</span>`).join('');
  $('preview-chips')['innerHTML'] = html;
  state.prevPreview = keyVal;

  const base = state.placing ? (state.placing.baseEffects || state.effects) : state.effects;
  const baseActive = base ? Object.values(base.items).filter(i => i.active).length : activeCount;
  const stockCount = Object.values(effItems).filter(i => !i.placed).length;
  let brief = `🛏 ${pe.smax}min`;
  if (base && base.smax !== pe.smax) brief = `🛏 ${base.smax} → ${pe.smax}min`;
  if (state.roomModal.open) {
    const rm = state.roomModal;
    brief += ` · ${USES[rm.pendingUse].name} ${baseActive}→${activeCount}`;
  } else if (baseActive !== activeCount) {
    brief += ` · 生效 ${baseActive}→${activeCount}/${FURNITURE.length}`;
  } else {
    brief += ` · 生效 ${activeCount}/${FURNITURE.length}`;
  }
  if (wrongCount > 0) brief += ` · ⚠${wrongCount}`;
  if (state.placing) {
    const pl = state.placing;
    brief += pl.valid ? ` · 摆放中：${FURNITURE_BY_ID[pl.itemId].name}` : ` · 不可放置`;
  }
  $('preview-brief').textContent = brief;
  $('preview-summary').dataset.tip = chips.map(c => c.html).join('<br>');
  if (state.dockOpen) updateDockMetrics();
}

/* ================= 房间用途弹窗 ================= */
function roomMiniStats(uses, eff) {
  const tags = [['study', EVENTS.homework], ['night', EVENTS.elder_night], ['food', EVENTS.kitchen_food]];
  const lvs = tags.map(([tag, def]) => {
    const info = effectiveEventInfo(def, def.use, eff);
    return `${TAG_NAMES[tag]} Lv${info.lv}/${info.steps}步`;
  });
  const hb = hBonusesText(eff);
  return {
    lvs,
    smax: eff.smax,
    chores: eff.actionSleepPct.chores ? `−${Math.round(-eff.actionSleepPct.chores * 100)}%` : '无',
    studyMin: eff.actionSleepMin.study ? `${eff.actionSleepMin.study}min` : '无',
    hb: hb.length ? hb.join('；') : '无',
  };
}
function renderRoomModal() {
  const rm = state.roomModal; if (!rm.open) return;
  const layout = livePreviewLayout();
  const usesPrev = livePreviewUses();
  const pe = previewEffects();
  const ae = state.effects || evalLayout(state.layout, state.roomUses);
  // 左侧房间列表
  $('room-list')['innerHTML'] = ROOMS.map((room) => {
    const isEd = room.editable !== false;
    const cur = USES[state.roomUses[room.id]];
    const pending = room.id === rm.room ? USES[rm.pendingUse] : cur;
    const changed = room.id === rm.room && pending.id !== cur.id;
    const useTxt = cur.name !== room.name ? cur.name : '';
    const sub = changed ? `${useTxt || room.name} → <span style="color:#ffe1a1">${pending.name}</span>` : useTxt;
    return `<button type="button" class="room-opt${room.id === rm.room ? ' selected' : ''}" data-room="${room.id}" ${isEd ? '' : 'disabled'}>
      <b>${cur.icon} ${room.name}${isEd ? '' : ' · 固定'}</b>
      ${sub ? `<small>${sub}</small>` : ''}
    </button>`;
  }).join('');
  // 右侧详情
  const room = ROOM_BY_ID[rm.room];
  const allowedUses = room.allowedUses || EDITABLE_USES;
  const useOpts = allowedUses.map((uid) => {
    const u = USES[uid];
    const isCur = state.roomUses[rm.room] === uid;
    const isPend = rm.pendingUse === uid;
    return `<button type="button" class="use-opt${isCur ? ' current' : ''}${isPend ? ' pending' : ''}" data-use="${uid}">
      <b>${u.icon} ${u.name}<span class="use-tag">${isCur ? '当前' : ''}${isPend ? (isCur ? '' : '待应用') : ''}</span></b>
    </button>`;
  }).join('');
  // 变化预览
  const qBefore = queueFor(state.roomUses, ae);
  const qAfter = queueFor(usesPrev, pe);
  const beforeTitles = qBefore.map(q => `${USES[q.roomUse].icon}${q.def.title}`).join(' / ');
  const afterTitles = qAfter.map(q => `${USES[q.roomUse].icon}${q.def.title}`).join(' / ');
  const evChanged = beforeTitles !== afterTitles;
  const inRoom = (layout, roomId) => FURNITURE.filter((def) => {
    const p = layout[def.id];
    return p && p.placed && p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1;
  });
  const itemsNow = inRoom(state.layout, room.id);
  const itemsNext = inRoom(layout, room.id);
  const activeNow = itemsNow.filter(d => ae.items[d.id].active);
  const activeNext = itemsNext.filter(d => pe.items[d.id].active);
  const sb = roomMiniStats(state.roomUses, ae);
  const sa = roomMiniStats(usesPrev, pe);
  const diffLine = (label, a, b) => {
    if (String(a) === String(b)) return '';
    return `<div>${label}：<span class="up">${a} → ${b}</span></div>`;
  };
  const itemTags = (arr, effItems) => arr.length ? arr.map(d => `<span class="tag${effItems[d.id].active ? ' bonus' : ' wild'}">${effItems[d.id].active ? '✓' : '✗'} ${d.icon}${d.name}</span>`).join('') : '<span class="muted">暂无家具</span>';
  const diffs = [
    diffLine('睡眠上限', `${sb.smax}min`, `${sa.smax}min`),
    diffLine('事件 Lv / 步数', sb.lvs.join(' · '), sa.lvs.join(' · ')),
    diffLine('家务减耗', sb.chores, sa.chores),
    diffLine('学习减耗', sb.studyMin, sa.studyMin),
    diffLine('正向 H', sb.hb, sa.hb),
  ].filter(Boolean).join('');
  const itemChanged = itemsNext.map(d => `${d.id}:${pe.items[d.id].active}`).join('|') !== itemsNow.map(d => `${d.id}:${ae.items[d.id].active}`).join('|');
  $('room-detail')['innerHTML'] = `
    <div class="rd-section"><h4>选择用途</h4><div class="use-grid">${useOpts}</div></div>
    <div class="rd-section"><h4>变化预览</h4><div class="rd-preview">
      <div>事件池：<span class="${evChanged ? 'up' : 'muted'}">${evChanged ? '有变化' : '不变'}</span></div>
      <div>生效家具：<span class="${activeNow.length !== activeNext.length ? 'up' : 'muted'}">${activeNow.length}${activeNow.length !== activeNext.length ? ` → ${activeNext.length}` : ''} 件</span></div>
      ${itemChanged ? `<div class="rd-items">${itemTags(itemsNext, pe.items)}</div>` : ''}
      ${diffs || '<div class="muted">无数值变化</div>'}
    </div></div>`;
  $('room-quota').textContent = `剩余改动：${state.useChangeLeft}`;
  const btn = $('btn-room-apply');
  btn.disabled = rm.pendingUse === state.roomUses[rm.room] || state.useChangeLeft <= 0;
  btn.textContent = rm.pendingUse === state.roomUses[rm.room] ? '确认修改' : `确认改为「${USES[rm.pendingUse].name}」`;
}

/* ================= 玩家 / 服务员视野气泡 & 世界标签 ================= */
const ROOM_ANCHORS = {
  master: { x: -4.6, y: 1.86, z: -2.82 },
  second: { x: 0.85, y: 1.82, z: -2.84 },
  kitchen: { x: 4.55, y: 1.78, z: -2.82 },
  living: { x: -1.55, y: 1.22, z: 0.05 },
  balcony: { x: 4.2, y: 1.0, z: 0.75 },
  flex: { x: 6.3, y: 1.18, z: 0.25 },
  study: { x: 7.05, y: 1.66, z: -2.85 },
  guest: { x: 9.95, y: 1.66, z: -2.85 },
};
const roomChipEls = {};
const actorBadges = {};
const _v = new THREE.Vector3();
function projectToScreen(x, y, z) {
  _v.set(x, y, z).project(camera);
  const w = window.innerWidth, h = window.innerHeight;
  return { x: (_v.x * .5 + .5) * w, y: (-_v.y * .5 + .5) * h, visible: _v.z < 1 && _v.z > -1 };
}
function buildRoomChips() {
  const rc = $('room-chips'); if (!rc) return;
  rc['innerHTML'] = '';
  for (const k of Object.keys(roomChipEls)) delete roomChipEls[k];
  for (const room of ROOMS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'room-chip'; b.dataset.room = room.id;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (state.phase === 'layout') openRoomModal(room.id); });
    rc.appendChild(b);
    roomChipEls[room.id] = b;
  }
}
function initWorldLabels() {
  buildRoomChips();
  labelsReady = true;
  $('event-bubble').addEventListener('click', (e) => { e.stopPropagation(); goToEvent(); });
}
function renderRoomChipsStatic() {
  const ev = state.active;
  const houseEv = !!(ev && isHouseEvent(ev.def));
  for (const room of ROOMS) {
    const el = roomChipEls[room.id]; if (!el) continue;
    const use = USES[state.roomUses[room.id]];
    const activeEv = ev && ev.roomId === room.id ? ev : null;
    const shortName = room.id === 'balcony' ? '阳台' : room.name;
    el.style.setProperty('--rc', use.color);
    el.classList.toggle('fixed', !room.editable);
    el.classList.toggle('hot', !!activeEv && !houseEv);
    el.classList.toggle('house-alert', !!activeEv && houseEv);
    el.classList.toggle('tut-target', !!state.tutorial && !!activeEv);
    el.classList.toggle('active-room', state.roomModal.open && state.roomModal.room === room.id);
    el['innerHTML'] = `<b><span class="rc-dot" style="color:${use.color}"></span>${use.icon} ${shortName}</b>`;
    el.title = `${room.name} · ${use.name}${room.editable ? '（布置阶段点击可改用途）' : '（固定）'}\n${use.desc}`;
  }
}
function updateActorBadges() {
  updateMoodPanel();
}
function projectLabels() {
  // room chips
  for (const room of ROOMS) {
    const el = roomChipEls[room.id]; if (!el) continue;
    const a = ROOM_ANCHORS[room.id];
    const p = projectToScreen(a.x, a.y, a.z);
    el.style.left = `${clamp(p.x, 56, window.innerWidth - 56)}px`; el.style.top = `${clamp(p.y, 132, window.innerHeight - 130)}px`;
    el.style.display = p.visible ? '' : 'none';
  }
  // 事件提示去重：不再渲染场景气泡；定位仅靠房间轻微脉冲（房屋事件为诡异绿光）
  $('event-bubble').classList.add('hidden');
  // ghost tip
  const gt = $('ghost-tip');
  if (state.placing && ghostMesh) {
    gt.classList.remove('hidden');
    gt.classList.toggle('bad', !state.placing.valid);
    gt.classList.toggle('good', state.placing.valid && state.placing.active);
    const p = projectToScreen(state.placing.x, 1.35, state.placing.z);
    gt.style.left = `${clamp(p.x, 100, window.innerWidth - 100)}px`; gt.style.top = `${clamp(p.y, 180, window.innerHeight - 240)}px`;
    const def = FURNITURE_BY_ID[state.placing.itemId];
    const useName = state.placing.roomId ? USES[state.roomUses[state.placing.roomId]].name : '房间外';
    gt.textContent = !state.placing.valid ? `✗ ${state.placing.reason || '不可放置'}` : state.placing.active ? `✓ ${def.name} · ${useName} 生效` : `⚠ 未适配 ${useName} · 不生效`;
  } else gt.classList.add('hidden');
}

/* ================= 帮助 / 验收信息 ================= */
let fpsNow = 60;
function openHelp() {
  $('help-modal').classList.remove('hidden');
}
function closeHelp() { $('help-modal').classList.add('hidden'); }

/* ================= 夜班事件流程 ================= */
const MEMBER_LABEL = { parent: '🧑 家长', partner: '🧑‍🤝‍🧑 伴侣', child: '🧒 孩子', teen: '🧑‍🎓 大宝（青少年）', baby: '👶 二宝（婴儿）', elder: '👵 奶奶', elderY: '👴 爷爷', dog: '🐕 柴犬', cat: '🐈‍⬛ 黑猫', gpig: '🐹 荷兰猪（三只）', parrot: '🦜 鹦鹉', fish: '🐟 金鱼' };
const ROLE_LABEL = { listen: '倾听', solve: '动手', humor: '气氛', reason: '讲理', scold: '应急', gift: '花钱', help: '外援', ignore: '兜底', er: '急诊', prep: '准备', chores: '家务', allnight: '陪护', utility: '实用' };
const MODE_LABEL = { solved: '✅ 解决', scold: '💢 批评止损', ignore: '🙈 冷处理', timeout: '⏰ 超时失控' };

function applyDelta(dH, dB, dS, dM, dE, memberId) {
  state.H = clamp(state.H + (dH || 0), -100, 100);
  state.B = clamp(state.B + (dB || 0), 0, 150);
  state.S = Math.max(0, state.S + (dS || 0));
  state.M = Math.max(0, state.M + (dM || 0));
  if (memberId && state.members[memberId]) state.members[memberId].E = clamp(state.members[memberId].E + (dE || 0), 0, 100);
  updateHUD();
}
function blinkStat(id) {
  const el = $(id); if (!el) return;
  const card = el.closest('.stat');
  if (card) { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); }
}

function computeHotAndAudio() {
  const reasons = [];
  if (state.phase === 'night') {
    if (state.active && state.active.def.wild) reasons.push('离谱事件');
    if (state.H <= -30) reasons.push('和谐告急');
    if (state.B >= 130) reasons.push('血压危险');
    if (Object.values(state.members).some(m => m.E < 10)) reasons.push('成员暴走');
  }
  state.hot = reasons.length > 0;
  state.hotTarget = state.hot ? 1 : 0;
  state.threatReason = reasons.slice(0, 2).join(' / ');
  document.body.dataset.hot = state.hot ? 'true' : 'false';
  const chip = $('chip-hot');
  if (chip) {
    chip.classList.toggle('hidden', !state.hot);
    chip.textContent = state.hot ? `高压 · 伪人态（${state.threatReason}）` : '高压 · 伪人态';
  }
  syncAudioScene();
}

function hideEventProps() { resetEventPropsVisual(); }
function renderAllBuildUI() { renderDockTabs(); renderItemList(); updatePlacementUI(); renderPreview(); }
function updateDockMetrics() {
  const dock = $('build-dock'); if (!dock) return;
  const h = Math.max(110, dock.offsetHeight || 0);
  document.documentElement.style.setProperty('--dockH', `${h}px`);
}
function updateFurnitureFab() {
  const fab = $('btn-furniture'); if (!fab) return;
  const on = state.phase === 'layout' && state.dockOpen;
  fab.classList.toggle('active', on);
  fab.setAttribute('aria-expanded', on ? 'true' : 'false');
}
function openDock() {
  if (state.phase !== 'layout') return;
  state.dockOpen = true;
  document.body.classList.add('dock-open');
  updateDockMetrics();
  updateFurnitureFab();
}
function closeDock() {
  if (state.placing) cancelPlacement(true);
  state.dockOpen = false;
  document.body.classList.remove('dock-open');
  updateDockMetrics();
  updateFurnitureFab();
}
function toggleDock() {
  if (state.phase !== 'layout') return;
  if (state.dockOpen) closeDock(); else openDock();
  sfx('click');
}
function toggleWasd() {
  state.wasd = !state.wasd;
  state.keys = {};
  updateHUD();
  toast(state.wasd ? '⌨️ 键盘：开' : '⌨️ 键盘：关', 1600);
  sfx('click');
}
function anyOverlayOpen() {
  return ['help-modal', 'sleep-modal', 'room-modal', 'settle-modal', 'more-menu', 'family-modal', 'qa-modal', 'layout-modal', 'slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal'].some((id) => {
    const el = $(id); return el && !el.classList.contains('hidden');
  });
}
function moveDirOfKey(key) {
  switch (key) {
    case 'w': case 'arrowup': return 'w';
    case 'a': case 'arrowleft': return 'a';
    case 's': case 'arrowdown': return 's';
    case 'd': case 'arrowright': return 'd';
    default: return null;
  }
}
function resetEventPropsVisual() {
  props.cold.visible = false;
  props.papers.visible = false;
  props.dim.visible = false;
  photo.extra.visible = false;
  photo.light.intensity = 0;
  if (photo.mat && photo.mat.color) photo.mat.color.setRGB(1, 1, 1);
  for (const def of FURNITURE) {
    const m = furnitureMeshes[def.id];
    if (m && m.userData && m.userData.fluff) m.userData.fluff.visible = false;
  }
}
function setupEventProps(ev) {
  resetEventPropsVisual();
  const def = ev.def;
  const prop = def.prop !== undefined ? def.prop : (def.use === 'kitchen' ? 'cold' : null);
  if (prop === 'fluff') {
    const sofa = furnitureMeshes.sofa;
    if (sofa && sofa.userData.fluff && ev.focus.modelItem === 'sofa') sofa.userData.fluff.visible = true;
  } else if (prop === 'cold') {
    props.cold.position.set(ev.focus.x, 0, ev.focus.z + .1);
    props.cold.visible = true;
  } else if (prop === 'dim') {
    props.dim.position.set(ev.ringPos.x, 1.05, ev.ringPos.z);
    props.dim.visible = true;
  } else if (prop === 'papers') {
    props.papers.position.set(ev.ringPos.x, .05, ev.ringPos.z);
    props.papers.visible = true;
  } else if (prop === 'photo') {
    photo.extra.visible = true;
    photo.light.intensity = 3.2;
  }
}
function calcEventGeometry(ev) {
  const def = ev.def;
  const room = ROOM_BY_ID[ev.roomId] || ROOM_BY_ID.living;
  let focus = { x: (room.x0 + room.x1) / 2, z: (room.z0 + room.z1) / 2, modelItem: null, isPhoto: false };
  if (def.anchor === 'photo') {
    focus = { x: -4.35, z: 2.45, modelItem: null, isPhoto: true };
  } else {
    for (const aid of [def.anchor, def.anchorAlt]) {
      if (!aid) continue;
      const p = state.layout[aid];
      if (p && p.placed) {
        const inRoom = p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1;
        if (inRoom) { focus = { x: p.x, z: p.z, modelItem: aid, isPhoto: false }; break; }
      }
    }
  }
  ev.focus = focus;
  // 成员站位
  let actorSpot = null;
  const actorId = def.actor;
  if (actorId) {
    const modelPos = focus.modelItem ? state.layout[focus.modelItem] : null;
    const rot = modelPos ? -(modelPos.rot || 0) * Math.PI / 180 : 0;
    let localCandidates = [[0, .9], [.8, .5], [-.8, .5], [0, 1.2]];
    if (actorId === 'dog' && focus.modelItem === 'sofa') localCandidates = [[.35, 1.05], [0, 1.1], [-.35, 1.05], [1.0, .95], [1.2, .4]];
    else if (actorId === 'child' && focus.modelItem === 'childDesk') localCandidates = [[0, .9], [.65, .55], [-.65, .55], [.7, -.1], [-.7, -.1]];
    else if (actorId === 'elder') localCandidates = [[.55, .55], [-.55, .55], [.6, -.35], [-.6, -.35], [0, .95], [0, -.9]];
    const worldOffsets = localCandidates.map(([lx, lz]) => {
      const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      return [v.x, v.z];
    });
    const s = findNearbyWalkable(state.grid, focus.x, focus.z, worldOffsets, 3);
    actorSpot = { x: s.x, z: s.z, actorId };
  }
  ev.actorSpot = actorSpot;
  // 焦点地面圈（前景可站位置）
  const ringOffs = [[0, .8], [.55, .65], [-.55, .65], [.8, 0], [-.8, 0], [0, -.75], [.9, .95], [-.9, .95], [0, 1.25], [1.25, .9], [-1.25, .9], [1.5, 0], [-1.5, 0]];
  const rp = findNearbyWalkable(state.grid, focus.x, focus.z, ringOffs, 3);
  ev.ringPos = { x: rp.x, z: rp.z };
  // 玩家站位：与事件成员错开、尽量在物理房间内、距焦点约 1.2–1.5m
  const pOffs = [[0, 1.25], [1.05, .95], [-1.05, .95], [1.4, .25], [-1.4, .25], [1.15, 1.4], [-1.15, 1.4], [0, 1.75], [1.85, 1.0], [-1.85, 1.0], [1.2, -.75], [-1.2, -.75]];
  let best = null, bestScore = -Infinity;
  for (const [dx, dz] of pOffs) {
    const tx = focus.x + dx, tz = focus.z + dz;
    const idx = worldToCellIndex(tx, tz);
    let cand = null;
    if (idx.exact && !state.grid.blocked[idx.r * state.grid.cols + idx.c]) {
      cand = { x: state.grid.x0 + idx.c * state.grid.cell, z: state.grid.z0 + idx.r * state.grid.cell };
    } else cand = findNearbyWalkable(state.grid, tx, tz, [[0, 0]], 2);
    if (!cand) continue;
    const inEvRoom = cand.x >= room.x0 && cand.x <= room.x1 && cand.z >= room.z0 && cand.z <= room.z1;
    const sameActor = actorSpot && Math.hypot(cand.x - actorSpot.x, cand.z - actorSpot.z) < .5;
    const dist = Math.hypot(cand.x - focus.x, cand.z - focus.z);
    const score = (inEvRoom ? 6 : 0) + (sameActor ? -12 : 0) - Math.abs(dist - 1.4) * 1.4 + (dx >= 0 ? .2 : 0);
    if (score > bestScore) { bestScore = score; best = cand; }
  }
  ev.playerSpot = best || findNearbyWalkable(state.grid, focus.x, focus.z + 1.3, [[0, 0]], 3);
}

function startNight() {
  if (state.phase !== 'layout') return;
  if (state.placing) cancelPlacement(true);
  state.dockOpen = false; document.body.classList.remove('dock-open');
  updateDockMetrics(); updateFurnitureFab();
  closeRoomModal(); closeSleepModal(); closeFamilyModal(); closeMoreMenu(); hideTip();
  $('settle-modal').classList.add('hidden');
  state.phase = 'night';
  state.nightNo++;
  state.panelOpen = false; state.active = null; state.settle = null;
  document.body.classList.remove('panel-open');
  state.keys = {};
  computeDerived();
  const ctx = getContext();
  const init = ctx.mods.initial;
  const sleepInfo = computeSleepInfo();
  state.members = freshMembers(init.E, sleepInfo);
  state.H = 10 + init.H;
  let startB = 90 + init.B;
  if (state.mode === 'endless' && state.endless.night > 0) startB = (Number(state.endless.bp) || 90) + init.B;
  state.B = clamp(startB, 80, 149);
  state.Mmax = Math.max(20, budgetBase() + init.M);
  state.M = state.Mmax;
  state.S = Math.max(0, state.effects.smax + init.S);
  state.roomModal.open = false;
  const q = queueFor(state.roomUses, state.effects);
  const tutorialOn = !!state.pendingTutorial;
  state.pendingTutorial = false;
  let spawnAt = .9;
  if (state.pendingPreviewEvent && EVENTS[state.pendingPreviewEvent]) {
    const def = EVENTS[state.pendingPreviewEvent];
    const rid = ['living', 'kitchen', 'master', 'second'].find(r => state.roomUses[r] === def.use) || (Object.prototype.hasOwnProperty.call(state.roomUses, def.use) ? def.use : 'living');
    const roomUse = state.roomUses[rid];
    q.length = 0;
    q.push({ eventId: def.id, def, roomId: rid, roomUse, info: effectiveEventInfo(def, roomUse, state.effects) });
    spawnAt = .3;
  }
  if (tutorialOn) {
    q.length = 0;
    const defs = [TUTORIAL_EVENTS.tut_emotion, TUTORIAL_EVENTS.tut_missing, TUTORIAL_EVENTS.tut_wild];
    const targetSteps = [1, 2, 3];
    defs.forEach((def, i) => {
      const roomId = def.use === 'kitchen' ? 'kitchen' : 'living';
      const roomUse = state.roomUses[roomId] || def.use;
      const base = effectiveEventInfo(def, roomUse, { ...state.effects, night: null });
      q.push({ eventId: def.id, def, roomId, roomUse, info: { ...base, lv: def.baseLv, lvMods: [], steps: targetSteps[i], patience: 999 } });
    });
    spawnAt = .7;
    state.tutorial = { step: 0, total: 3, active: true, prevNightNo: state.tutorialPrevNightNo || 0 };
  } else {
    state.tutorial = null;
    hideTutorialCard();
  }
  // 无尽模式：每 5 夜一次大事件夜（额外保底 1 件离谱事件）
  if (state.mode === 'endless' && state.nightNo % 5 === 0) {
    const wilds = Object.values(EVENTS).filter(d => d.wild);
    const def = wilds[(state.nightNo / 5 - 1) % wilds.length];
    const roomId = EDITABLE_ROOM_IDS.find(r => baseUse(state.roomUses[r]) === baseUse(def.use)) || 'living';
    q.push({ eventId: def.id, def, roomId, roomUse: state.roomUses[roomId], info: effectiveEventInfo(def, state.roomUses[roomId], state.effects), bigNight: true });
  }
  state.night = { queue: q, spawnIndex: 0, resolvedCount: 0, records: [], activeUid: null, clock: 0, spawnAt, finishAt: null, ctx, mode: state.mode, actionUses: {} };
  state.hotIdle = 0;
  state.hot = false; state.hotTarget = 0; state.threatReason = '';
  hideEventProps(); resetEventPropsVisual();
  resetCameraHome();
  computeHotAndAudio();
  commitAll(); // sync furniture / effects / HUD / build UI
  placeActorsHome(true);
  putHumansToSleep(); // 夜间所有人躺在自己的床位上（柴犬睡客厅）
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); projectLabels(); updateEventCard();
  const crowded = humanIds().filter(id => sleepInfo.memberInfo[id].tier > 0).length;
  const ctxLabel = [...ctx.seasons.map(s => `${s.icon}${s.name}`), ...ctx.affixes.map(a => `${a.icon}${a.name}`)].join(' · ') || '平常夜';
  if (crowded > 0) toast(`🌙 第 ${state.nightNo} 夜 · ${ctxLabel}｜${crowded} 人床位拥挤；本夜 ${q.length} 件事件`, 4200);
  else toast(`🌙 第 ${state.nightNo} 夜 · ${ctxLabel}｜本夜 ${q.length} 件事件 · 点击地板或 WASD/方向键移动`, 4200);
  sfx('click');
}

function spawnNextEvent() {
  const night = state.night;
  if (!night || state.phase !== 'night') return;
  if (night.spawnIndex >= night.queue.length) { night.finishAt = night.finishAt ?? night.clock + .7; return; }
  const item = night.queue[night.spawnIndex++];
  const ev = {
    uid: `n${state.nightNo}_${night.spawnIndex}`, def: item.def, roomId: item.roomId, roomUse: item.roomUse,
    info: item.info, stepIdx: 0, timeLeft: item.info.patience, patience: item.info.patience,
    timeoutCount: 0, mode: null, pendingInteract: false, _lastSec: -1,
  };
  calcEventGeometry(ev);
  night.activeUid = ev.uid;
  state.active = ev;
  state.panelOpen = false;
  setupEventProps(ev);
  if (ev.def.actor) {
    const a = actors[ev.def.actor];
    a.eventAnim = true; a.faceFocus = { ...ev.focus };
    moveActorTo(a, ev.actorSpot.x, ev.actorSpot.z, () => {
      faceDir(a, ev.focus.x, ev.focus.z);
      a.eventAnim = true;
    });
  }
  computeHotAndAudio();
  updateHUD(); renderRoomChipsStatic(); updateActorBadges(); updateEventCard(); projectLabels();
  if (state.tutorial) {
    updateTutorialCard();
    toast(`🎓 教学 ${night.spawnIndex} / 3：${ev.def.icon} ${ev.def.title}（${USES[ev.roomUse].name}）· 不计时`, 3000);
  } else {
    const wildTxt = ev.def.wild ? '【离谱事件】' : '';
    toast(`${wildTxt}🚨 新事件：${ev.def.icon} ${ev.def.title}（${USES[ev.roomUse].name}）· ⏳ ${ev.patience}s`, 3200);
  }
  sfx('spawn');
}

function goToEvent() {
  const ev = state.active;
  if (!ev || state.phase !== 'night' || state.panelOpen || ev.pendingInteract) return;
  ev.pendingInteract = true;
  state.keys = {};
  const dist = Math.hypot(parentActor.x - ev.playerSpot.x, parentActor.z - ev.playerSpot.z);
  if (dist > .9) state.stats.pickups++;
  updateEventCard();
  sfx('select');
  moveActorTo(parentActor, ev.playerSpot.x, ev.playerSpot.z, () => {
    if (state.active !== ev || state.phase !== 'night') return;
    ev.pendingInteract = false;
    faceDir(parentActor, ev.focus.x, ev.focus.z);
    parentActor.gesture = .45;
    openActionPanel();
  });
  projectLabels();
}
function openActionPanel() {
  const ev = state.active;
  if (!ev || state.phase !== 'night') return;
  state.panelOpen = true;
  state.keys = {};
  document.body.classList.add('panel-open');
  $('event-card').classList.add('hidden');
  $('event-bubble').classList.add('hidden');
  hideTip();
  renderActionPanel();
  $('action-panel').classList.remove('hidden');
  updateHUD(); updateActorBadges(); projectLabels();
}
function closeActionPanel(leave = false) {
  if (!state.panelOpen) return;
  state.panelOpen = false;
  document.body.classList.remove('panel-open');
  $('action-panel').classList.add('hidden');
  if (leave) {
    toast('已离开现场，事件倒计时继续…');
    updateEventCard(); renderRoomChipsStatic(); projectLabels();
  }
  sfx('click');
}
function actionDeltaHTML(out) {
  const arr = [];
  if (out.dH) arr.push(`<span class="delta ${out.dH > 0 ? 'pos' : 'neg'}">H ${signed(out.dH)}</span>`);
  if (out.dB) arr.push(`<span class="delta ${out.dB < 0 ? 'pos' : 'neg'}">B ${signed(out.dB)}</span>`);
  arr.push(`<span class="delta neg">S −${out.sleep}min</span>`);
  if (out.budget) arr.push(`<span class="delta ${out.budget < 0 ? 'pos' : 'neg'}">${out.budget < 0 ? `预算 +¥${-out.budget}` : `预算 −¥${out.budget}`}</span>`);
  if (out.dE) arr.push(`<span class="delta ${out.dE > 0 ? 'pos' : 'neg'}">E ${signed(out.dE)}</span>`);
  return arr.join('');
}
// 实用动作受当前数值约束：深呼吸最低降到 B=80
function stateAdjustedOutcome(out, action) {
  if (action.id !== 'breathe') return out;
  const drop = Math.min(Math.abs(out.dB), Math.max(0, state.B - 80));
  return { ...out, dB: -drop };
}
function actionUseLimit(action) {
  if (action.perNight) return action.perNight;
  return 0;
}
function actionUsedCount(action) {
  return (state.night && state.night.actionUses && state.night.actionUses[action.id]) || 0;
}
function actionBudgetText(out) {
  return out.budget < 0 ? `+¥${-out.budget}` : `¥${out.budget}`;
}
function deltaSummary(out) {
  return `H ${signed(out.dH)} · B ${signed(out.dB)} · 睡眠 −${out.sleep}min · ${out.budget < 0 ? `预算 +¥${-out.budget}` : `预算 −¥${out.budget}`} · E ${signed(out.dE)}`;
}
function renderActionPanel() {
  const ev = state.active; if (!ev) return;
  const def = ev.def, info = ev.info;
  const remain = info.steps - ev.stepIdx;
  const memberE = state.members[def.member]?.E ?? 50;
  const use = USES[ev.roomUse];
  $('panel-eyebrow').textContent = `${use.icon} ${use.name} · Lv ${info.lv}`;
  $('panel-title').textContent = `${def.icon} ${def.title}`;
  const memberTxt = def.member ? (MEMBER_LABEL[def.member] || def.member) : '🏠 房屋事件';
  $('panel-member')['innerHTML'] = isHouseEvent(def) && def.member ? `🏠 房屋事件 · ${memberTxt}` : memberTxt;
  $('panel-remain').textContent = remain > 0 ? `还需要 ${remain} 个动作解决` : '已解决';
  let pips = '';
  for (let i = 0; i < info.steps; i++) pips += `<span class="pip${i < ev.stepIdx ? ' done' : i === ev.stepIdx ? ' cur' : ''}">${i < ev.stepIdx ? '✓' : ''}</span>`;
  $('panel-pips')['innerHTML'] = pips;
  $('panel-tip').textContent = '';
  // 家具 / 事件修正标签
  const mods = [];
  for (const m of info.lvMods) mods.push(`<span class="tag">🏷 ${m.source}：${TAG_NAMES[m.tag] || m.tag} Lv${signed(m.value)}</span>`);
  if (info.hBonus > 0) mods.push(`<span class="tag bonus">💛 ${info.hBonusSources.join(' / ')}：正向 H +${info.hBonus}</span>`);
  if (def.wild) mods.push(`<span class="tag wild">⚠ 离谱事件（在场保持高压伪人态）</span>`);
  if (ev.timeoutCount > 0) mods.push(`<span class="tag wild">⏰ 已超时 ×${ev.timeoutCount}</span>`);
  $('panel-mods')['innerHTML'] = mods.join('');
  // 动作卡：12 个处置动作 + 2 个实用动作
  const moneyUses = actionUsedCount(ACTION_BY_ID.money);
  const html = ACTIONS.map((action) => {
    const base = computeActionOutcome(action, info, state.effects, { moneyUses });
    const out = stateAdjustedOutcome(base, action);
    const limit = actionUseLimit(action);
    const used = actionUsedCount(action);
    const exhausted = limit > 0 && used >= limit;
    const noSleep = out.sleep > state.S;
    const noBudget = out.budget > 0 && out.budget > state.M;
    const blocked = exhausted || noSleep || noBudget;
    const notes = out.notes.map(n => `<div class="ac-note">✦ ${n}</div>`).join('');
    const limitTxt = limit > 0 ? `<span class="ac-limit${exhausted ? ' out' : ''}">${exhausted ? `已用完 ${used}/${limit}` : `本夜 ${used}/${limit}`}</span>` : '';
    const warn = exhausted ? `本夜次数已用完（${limit} 次）` : `${noSleep ? '睡眠不足 ' : ''}${noBudget ? '预算不足' : ''}`;
    return `<button type="button" class="action-card${action.kind === 'utility' ? ' utility' : ''}${blocked ? ' expensive' : ''}" data-action="${action.id}"${exhausted ? ' disabled' : ''}>
      <div class="ac-top"><span class="ac-icon">${action.emoji}</span><span class="ac-name">${action.name}</span><span class="ac-role">${ROLE_LABEL[action.role] || ''}</span></div>
      <div class="ac-tags">${action.desc}</div>
      <div class="ac-cost"><span class="${out.sleep ? '' : 'zero'}">⏱ ${out.sleep}min</span><span class="${out.budget ? '' : 'zero'}">${actionBudgetText(out)}</span>${limitTxt}</div>
      <div class="ac-delta">${actionDeltaHTML(out)}</div>
      ${notes}
      ${blocked ? `<div class="ac-warn">${warn}</div>` : ''}
    </button>`;
  }).join('');
  $('action-grid')['innerHTML'] = html;
  $('btn-leave').disabled = false;
}

function doAction(actionId) {
  const ev = state.active;
  if (!ev || !state.panelOpen || state.phase !== 'night') return;
  const action = ACTION_BY_ID[actionId]; if (!action) return;
  const night = state.night;
  if (!night) return;
  const limit = actionUseLimit(action);
  if (limit > 0 && actionUsedCount(action) >= limit) {
    toast(`本夜「${action.name}」已用完（限 ${limit} 次）`);
    sfx('absurd'); return;
  }
  const base = computeActionOutcome(action, ev.info, state.effects, { moneyUses: actionUsedCount(ACTION_BY_ID.money) });
  const out = stateAdjustedOutcome(base, action);
  if (out.sleep > state.S || (out.budget > 0 && out.budget > state.M)) {
    toast('⏱ 睡眠或 💰 预算不足，换一个动作吧');
    sfx('absurd'); return;
  }
  night.actionUses[action.id] = (night.actionUses[action.id] || 0) + 1;
  applyDelta(out.dH, out.dB, -out.sleep, -out.budget, out.dE, ev.def.member);
  if (state.B >= 150) {
    state.bloodCrash = true;
    toast('🚨 血压 150 爆炸！住院半个月——立即结束本夜', 3400);
    finishEvent(ev, 'timeout');
    if (state.phase === 'night' && state.night) endNight();
    return;
  }
  parentActor.gesture = .65;
  state.stats.interactions++;
  blinkStat('val-h');
  const deltaTxt = deltaSummary(out);

  // 实用动作：不推进步数、不关闭事件，当前面板保持打开
  if (out.utility || action.noClose) {
    const extraTxt = action.id === 'breathe' ? (out.dB === 0 ? ' · 血压已在下限' : '') : '';
    toast(`${action.emoji} ${action.name}：${deltaTxt}${extraTxt} · 事件仍在，继续处置`, 3000);
    computeHotAndAudio();
    updateHUD(); renderActionPanel(); updateActorBadges();
    sfx('click');
    return;
  }

  if (out.instantClose) {
    // 严厉批评：无视剩余步数，立即关闭
    ev.stepIdx = ev.info.steps;
    toast(`💢 严厉批评：事件立即结束 · ${deltaTxt}`, 3400);
    finishEvent(ev, 'scold');
    return;
  }
  let closed = false;
  let vanish = false;
  let extra = '';
  if (out.ignore) {
    vanish = Math.random() < 0.3;
    if (vanish) { closed = true; extra = ' · 事件直接消失'; }
    else { ev.stepIdx++; extra = ` · 没走开，推进 1 步（${ev.stepIdx}/${ev.info.steps}）`; }
  } else {
    ev.stepIdx++;
  }
  if (ev.stepIdx >= ev.info.steps) closed = true;

  if (closed) {
    const mode = out.ignore ? 'ignore' : 'solved';
    let bonusTxt = '';
    if (mode === 'solved') {
      const rb = resolutionBonusFor(ev.def.member);
      bonusTxt = ` · 解决奖励 H+${rb.h} E+${rb.e}${rb.mult < 1 ? `（床位${rb.label} ×${rb.mult}）` : ''}`;
    }
    toast(`${action.emoji} ${action.name}：${deltaTxt}${extra} · 事件解决！${bonusTxt}`, 3600);
    finishEvent(ev, mode);
  } else {
    const remain = ev.info.steps - ev.stepIdx;
    toast(`${action.emoji} ${action.name}：${deltaTxt}${extra} · 还差 ${remain} 个动作`, 3400);
    computeHotAndAudio();
    updateHUD(); renderActionPanel(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
    sfx('click');
  }
}

function finishEvent(ev, mode) {
  const night = state.night;
  if (!night || state.active !== ev) return;
  ev.mode = mode;
  let rb = null;
  if (mode === 'solved') {
    rb = resolutionBonusFor(ev.def.member);
    applyDelta(rb.h, 0, 0, 0, rb.e, ev.def.member);
  }
  if (!state.collection.events.includes(ev.def.id)) state.collection.events.push(ev.def.id);
  if (ev.def.wild && !state.collection.wild.includes(ev.def.id)) state.collection.wild.push(ev.def.id);
  collectRosterChars();
  checkAchievements();
  night.records.push({
    uid: ev.uid, eventId: ev.def.id, title: ev.def.title, icon: ev.def.icon, roomId: ev.roomId, roomUse: ev.roomUse,
    baseLv: ev.def.baseLv, effLv: ev.info.lv, steps: ev.info.steps, stepIdx: ev.stepIdx, mode, timeoutCount: ev.timeoutCount,
    lvMods: ev.info.lvMods.slice(), resolutionBonus: rb,
  });
  night.resolvedCount++;
  state.panelOpen = false;
  document.body.classList.remove('panel-open');
  $('action-panel').classList.add('hidden');
  $('event-card').classList.add('hidden');
  $('event-bubble').classList.add('hidden');
  state.active = null;
  night.activeUid = null;
  hideEventProps(); resetEventPropsVisual();
  // 让事件成员回家（柴犬 / 孩子 / 奶奶）
  for (const id of ['child', 'elder', 'dog']) {
    const a = actors[id];
    if (a.eventAnim) {
      a.eventAnim = false; a.faceFocus = null;
      const h = a.home();
      setTimeout(() => {
        if (state.phase === 'night' && !a.path.length) moveActorTo(a, h.x, h.z, null);
      }, 500 + Math.random() * 400);
    }
  }
  computeHotAndAudio();
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
  if (state.tutorial) updateTutorialCard();
  if (night.resolvedCount >= night.queue.length) {
    night.finishAt = night.clock + 1.0;
    toast(state.tutorial ? '🎓 三件教学事件全部解决！准备天亮结算…' : '🎉 本夜全部事件处理完毕！准备天亮结算…', 2200);
    sfx('faceUp');
  } else {
    night.spawnAt = night.clock + 1.0;
    sfx('faceUp');
  }
}

function fmtPen(pen) {
  return `H ${signed(pen.H)} · B ${signed(pen.B)} · E ${signed(pen.E)}`;
}
function timeoutEvent() {
  const ev = state.active;
  if (!ev || state.phase !== 'night') return;
  ev.timeoutCount++;
  const tier = Math.min(3, ev.timeoutCount);
  const pen = tier === 1 ? { H: -6, B: 5, E: -6 } : tier === 2 ? { H: -10, B: 8, E: -10 } : { H: -14, B: 12, E: -14 };
  applyDelta(pen.H, pen.B, 0, 0, pen.E, ev.def.member);
  state.stats.timeouts++;
  sfx('absurd');
  if (tier >= 3) {
    toast(`⏰ 第三次超时！${ev.def.title} 失控并自动结束（${fmtPen(pen)}）`, 3600);
    finishEvent(ev, 'timeout');
    return;
  }
  ev.timeLeft = ev.patience;
  toast(`⏰ 超时！${ev.def.title} 仍未解决（超时 ${tier}/3）· ${fmtPen(pen)} · 计时重置，再超时惩罚加重`, 3600);
  computeHotAndAudio();
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); updateEventCard(); projectLabels();
}

function updateEventTimerUI() {
  const ev = state.active; if (!ev) return;
  const sec = Math.max(0, ev.timeLeft);
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  const tEl = $('ec-timer');
  if (state.tutorial) {
    if (tEl) { tEl.textContent = '教学'; tEl.classList.remove('danger'); }
  } else if (tEl) {
    tEl.textContent = `${m}:${String(s).padStart(2, '0')}`;
    tEl.classList.toggle('danger', sec <= 15);
  }
  const go = $('btn-go');
  if (go && !ev.pendingInteract) go.textContent = '前往';
}
function updateEventCard() {
  const card = $('event-card');
  const ev = state.active;
  if (!ev || state.phase !== 'night' || state.panelOpen) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  card.classList.toggle('wild', !!ev.def.wild);
  card.classList.toggle('hot', state.hot);
  const icon = $('ec-icon'); if (icon) icon.textContent = ev.def.icon;
  card.setAttribute('aria-label', state.tutorial ? `教学事件：${ev.def.title}，点击前往` : `事件：${ev.def.title}，剩余 ${Math.ceil(ev.timeLeft)} 秒，点击前往`);
  card.title = `${ev.def.title}（${USES[ev.roomUse].name}）`;
  const go = $('btn-go');
  go.disabled = !!ev.pendingInteract;
  go.textContent = ev.pendingInteract ? '赶路…' : '前往';
  updateEventTimerUI();
}

/* ================= 结算 & 流程控制 ================= */
function settleRoastLine(s, sc) {
  const total = s.queue.length || 0;
  const solved = s.records.filter(r => r.mode === 'solved').length;
  const timeout = s.records.filter(r => r.mode === 'timeout').length;
  let first;
  if (s.collapsed) first = '血压先一步替你请了病假，住院半个月起步。';
  else if (total && solved === total && timeout === 0) first = '一屋子事全被你稳稳收拾了，家里安静得像样板间。';
  else if (total && solved >= Math.ceil(total * .7)) first = '大场面都压下去了，只有角落还留着点狼狈。';
  else if (total && solved === 0) first = '一屋子事几乎全砸在手里，天亮才想起自己还没喘口气。';
  else first = '手忙脚乱好歹撑到了天亮，家还在，人也还在。';
  let second;
  if (s.collapsed) second = '今天别去上班了，先在公司群里学会怎么请假。';
  else if (sc.grade === 'S' || sc.grade === 'A') second = '带着这点余裕去上班，工位上的破事都显得眉清目秀。';
  else if (state.S < 240) second = '就睡这么点还要去上班，今天的你只能靠咖啡续命。';
  else if (state.B >= 130) second = '血压还没降下来就要去上班，路上记得深呼吸。';
  else second = '先去上班吧，至少工位不会比家里更离谱。';
  return `${first}${second}`;
}
function renderSettle() {
  const s = state.settle; if (!s) return;
  const sc = s.score;
  let title;
  if (s.collapsed) title = `😵 血压爆表 · 第 ${s.nightNo} 夜`;
  else if (s.tutorialDone) title = '🎓 新手教学完成';
  else if (s.mode === 'daily') title = '📅 每日挑战';
  else if (s.mode === 'endless') title = s.endlessFailed ? `♾ 无尽结束 · 撑过 ${s.endlessNight} 夜` : `♾ 无尽第 ${s.endlessNight} 夜`;
  else title = `🌅 第 ${s.nightNo} 夜 · 天亮了`;
  $('settle-title').textContent = title;
  const gradeEl = $('settle-grade');
  if (gradeEl) {
    gradeEl.textContent = sc.grade;
    gradeEl.className = `settle-grade grade-${sc.grade}`;
  }
  const totalEl = $('settle-total'); if (totalEl) totalEl.textContent = String(sc.total);
  const wageEl = $('settle-wage'); if (wageEl) wageEl.textContent = s.collapsed ? '工资 ¥0' : `工资 ¥${s.reward ?? sc.pay}`;
  const roastEl = $('settle-roast'); if (roastEl) roastEl.textContent = settleRoastLine(s, sc);
  const cards = [
    { t: '💛 和谐', v: signed(state.H), warn: state.H < 0 },
    { t: '😴 睡眠', v: `${state.S}m`, warn: state.S < 240 },
    { t: '🩺 血压', v: `${state.B}`, warn: state.B >= 130 },
    { t: '💸 预算', v: `¥${state.M}`, warn: false },
  ];
  $('settle-stats')['innerHTML'] = cards.map(c => `<div class="ss-card${c.warn ? ' warn' : ''}"><small>${c.t}</small><b>${c.v}</b></div>`).join('');
  const bR = $('btn-redecorate');
  if (bR) bR.textContent = (s.mode === 'daily' || (s.mode === 'endless' && s.endlessFailed)) ? '🏠 返回首页' : '🏠 回家 · 下一关';
  const bShop = $('btn-settle-shop');
  if (bShop) {
    const canShop = state.shopAvailable && s.mode !== 'daily' && !(s.mode === 'endless' && s.endlessFailed);
    bShop.classList.toggle('hidden', !canShop);
    bShop.disabled = !canShop;
  }
}
function endNight() {
  if (state.phase !== 'night' || !state.night) return;
  const night = state.night;
  const wasTutorial = !!state.tutorial;
  const wasDaily = state.mode === 'daily';
  const wasEndless = state.mode === 'endless';
  state.phase = 'settle';
  state.panelOpen = false; state.active = null; state.keys = {};
  document.body.classList.remove('panel-open');
  $('action-panel').classList.add('hidden');
  $('event-card').classList.add('hidden');
  $('event-bubble').classList.add('hidden');
  hideTip();
  resetEventPropsVisual();
  state.hot = false; state.hotTarget = 0; state.threatReason = '';
  state.S = Math.max(0, Math.round(state.S));
  state.M = Math.max(0, Math.round(state.M));
  const score = scoreStats({ H: state.H, B: state.B, S: state.S, M: state.M, Mmax: state.Mmax });
  const nightMods = state.effects?.night;
  if (nightMods && nightMods.payMult && nightMods.payMult !== 1) {
    score.payBeforeMult = score.pay;
    score.payMult = nightMods.payMult;
    score.payMultSource = nightMods.payMultSource || [];
    score.pay = Math.round(score.pay * nightMods.payMult / 10) * 10;
  }
  // 户型收益倍率 + 代步车收益 ×1.05
  const tier = currentTier();
  const houseMult = parseFloat(String(tier.income).replace('×', '')) || 1;
  const carMult = state.car ? 1.05 : 1;
  score.houseMult = houseMult; score.carMult = carMult;
  score.payBeforeHouse = score.pay;
  score.pay = Math.round(score.pay * houseMult * carMult / 10) * 10;
  score.incomeText = `${tier.id} ${tier.name} ×${houseMult}${state.car ? ' · 代步车 ×1.05' : ''}`;
  let reward = score.pay;
  const collapsed = state.B >= 150 || !!state.bloodCrash;
  if (collapsed) { reward = 0; score.pay = 0; score.collapsed = true; }
  const recordAll = night.records.length >= night.queue.length;
  const noTimeout = (night.records.every(r => !r.timeoutCount) && recordAll);
  state.stats.firstNightDone = true;
  if (wasTutorial) {
    const prev = state.tutorial?.prevNightNo || 0;
    if (prev > 0) state.nightNo = prev;
    state.tutorial = null;
    hideTutorialCard();
  }
  state.nightsDone = (state.nightsDone || 0) + 1;
  if (state.structure === 'single') state.singleNights = (state.singleNights || 0) + 1;
  state.money = Math.max(0, Math.round((state.money || 0) + (wasDaily ? 0 : reward)));
  if (wasDaily) {
    const prevBest = Math.max(0, state.daily.best || 0);
    state.daily = { ...state.daily, done: true, best: Math.max(prevBest, score.total), score: score.total, grade: score.grade };
  }
  if (wasEndless) {
    if (!collapsed) {
      const doneN = state.endless.night + 1;
      state.endless.night = doneN;
      state.endless.bp = Math.max(80, Math.min(149, Math.round(state.B - 15)));
      state.endless.best = Math.max(state.endless.best || 0, doneN);
    } else {
      state.endless.failed = true;
    }
  }
  collectRosterChars();
  checkAchievements({ grade: score.grade, noTimeout });
  state.settle = {
    nightNo: state.nightNo, score, records: night.records.slice(), stats: { ...state.stats }, effects: state.effects,
    queue: night.queue, ctx: night.ctx || getContext(), tutorialDone: wasTutorial, mode: state.mode,
    collapsed, daily: wasDaily, endless: wasEndless, endlessNight: wasEndless ? state.endless.night : 0,
    reward, noTimeout, money: state.money, endlessFailed: wasEndless && collapsed,
  };
  state.bloodCrash = false;
  state.night = null;
  state.shopAvailable = !(wasDaily || (wasEndless && collapsed));
  placeActorsHome(true);
  computeHotAndAudio(); syncAudioScene();
  renderSettle();
  $('settle-modal').classList.remove('hidden');
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
  // 普通模式 / 无尽推进：立即写档
  if (state.mode === 'normal') saveProgress(true);
  else mergeMetaOnly();
  updateHomeContinue();
  sfx('faceUp');
}
function goRedecorate() {
  if (state.phase !== 'settle') return;
  if (state.mode === 'daily' || (state.mode === 'endless' && state.settle?.endlessFailed)) {
    state.mode = 'normal'; state.endless.active = false;
    goHomeFromGame();
    return;
  }
  $('settle-modal').classList.add('hidden');
  $('shop-modal')?.classList.add('hidden');
  state.shopAvailable = false;
  closeSleepModal(); closeMoreMenu(); hideTip();
  state.phase = 'layout'; state.settle = null; state.night = null; state.active = null; state.panelOpen = false;
  state.keys = {}; state.tutorial = null; state.pendingTutorial = false; hideTutorialCard();
  document.body.classList.remove('panel-open');
  state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax;
  state.members = freshMembers(0);
  state.useChangeLeft = 1;
  if (!state.assetPreview) state.queueSeed = freshQueueSeed();
  resetEventPropsVisual();
  placeActorsHome(true);
  resetCameraHome();
  computeHotAndAudio(); syncAudioScene();
  commitAll();
  updateActorBadges(); renderRoomChipsStatic(); renderAllBuildUI(); projectLabels(); updateEventCard();
  saveProgress();
  if (state.mode === 'endless') {
    $('btn-redecorate').textContent = '🌙 继续下一夜（无尽）';
    state.H = 10; state.B = clamp(state.endless.bp || 90, 80, 149); state.Mmax = budgetBase(); state.M = state.Mmax; updateHUD();
  }
  toast('🏠 已回家：调整布局与家人床位，点「开始值班」进入下一关');
  sfx('click');
}
function resetSlice() {
  if (state.placing) { state.layout = cloneLayout(state.placing.originLayout); state.placing = null; disposeGhost(); }
  ['settle-modal', 'help-modal', 'room-modal', 'sleep-modal', 'family-modal', 'qa-modal', 'layout-modal', 'more-menu', 'action-panel', 'event-card', 'event-bubble'].forEach(id => $(id)?.classList.add('hidden'));
  state.assetPreview = null; state.pendingPreviewEvent = null; state.previewSnapshot = null; state.showcaseAll = false;
  state.mode = 'normal'; state.endless.active = false;
  resetMetaForNewSlot();
  setHouseTier(1); rebuildHouseVisual(1); carMesh.visible = false;
  state.tutorial = null; state.pendingTutorial = false; hideTutorialCard();
  state.stats = freshStats();
  $('preview-banner')?.classList.add('hidden');
  state.phase = 'layout';
  state.layout = cloneLayout(DEFAULT_LAYOUT);
  state.roomUses = cloneUses(DEFAULT_ROOM_USES);
  applySettingsToRuntime();
  state.sleepPlan = { parent: 'bedDouble', child: 'childBed', elder: 'bedDouble' };
  state.useChangeLeft = 1; state.undoStack = [];
  state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax; state.S = 0;
  state.roster = ['parent', 'child', 'elder', 'dog'];
  state.templateId = 'default';
  state.parentStyle = 'lord';
  if (actors.parent && (actors.parent.modelStyle || 'lord') !== 'lord') rebuildParentForStyle('lord');
  state.members = freshMembers(0);
  state.dockFilter = 'all'; state.dockOpen = false; state.placing = null; state.keys = {};
  document.body.classList.remove('panel-open', 'dock-open');
  state.roomModal = { open: false, room: 'living', pendingUse: 'living' };
  state.panelOpen = false; state.active = null; state.night = null; state.settle = null;
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
  state.nightNo = 0;
  state.queueSeed = freshQueueSeed();
  state.stats = { layoutEdits: 0, layoutEditsBeforeStart: 0, layoutEditsAfterStart: 0, useChanges: 0, undoUsed: 0, pickups: 0, interactions: 0, timeouts: 0, firstNightDone: false };
  state.prevPreview = {};
  resetEventPropsVisual(); resetCameraHome(true);
  commitAll();
  computeHotAndAudio();
  applyHouseTier(1, { camera: true, commit: false, snap: true });
  updateActorBadges(); renderRoomChipsStatic(); updateEventCard(); projectLabels();
  updateDockMetrics(); updateFurnitureFab(); hideTip();
  toast('↺ 已重置');
  sfx('click');
}

function toggleSoft() {
  state.uncanny = state.uncanny === 'standard' ? 'soft' : 'standard';
  document.body.classList.toggle('soft', state.uncanny === 'soft');
  updateHUD(); computeHotAndAudio();
  toast(state.uncanny === 'standard' ? '伪人态：标准' : '伪人态：柔和');
  sfx('click');
}

/* ================= 灯光 / 相机 / 角色动画 ================= */
const COL = {
  hemiDay: new THREE.Color(0xd9e4ff), hemiNight: new THREE.Color(0x8fa8d8), hemiHot: new THREE.Color(0x7fffd0),
  white: new THREE.Color(0xffffff), ambHot: new THREE.Color(0xbfffe8),
  moonNight: new THREE.Color(0x9db8ff), moonHot: new THREE.Color(0x7dffd0),
};
const tmpC = new THREE.Color();
const HOT_SKEW = [['sofa', .09, .05, 1.6], ['coffee', .05, .03, 2.4], ['dining', .07, .04, 1.3], ['nightstand', .04, .02, 2.8], ['childDesk', .05, .03, 1.6], ['tv', .03, 0, -1.2]];
function updateAtmosphere(dt, t) {
  const target = state.hot ? 1 : 0;
  state.hotSmooth += (target - state.hotSmooth) * Math.min(1, dt * 2.3);
  const std = state.uncanny === 'standard' ? 1 : .32;
  const hot = state.hotSmooth * std;
  document.body.style.setProperty('--hotT', state.hotSmooth.toFixed(3));
  state.nightMix = lerp(state.nightMix || 0, state.phase === 'night' ? 1 : 0, Math.min(1, dt * 2.2));
  const nm = state.nightMix;
  hemi.color.copy(tmpC.copy(COL.hemiDay).lerp(COL.hemiNight, nm).lerp(COL.hemiHot, hot * .85));
  hemi.intensity = lerp(.8, .36, nm) + hot * .07;
  ambient.color.copy(tmpC.copy(COL.white).lerp(COL.ambHot, hot));
  ambient.intensity = lerp(.40, .19, nm) + hot * .035;
  warmDir.intensity = lerp(1.08, .16, nm) * (1 - hot * .78);
  moonDir.color.copy(tmpC.copy(COL.moonNight).lerp(COL.moonHot, hot));
  moonDir.intensity = lerp(.25, 1.1, nm) * (1 + hot * .35);
  hotLightA.intensity = hot * (11 + Math.sin(t * 3.1) * 3);
  hotLightB.intensity = hot * (7 + Math.sin(t * 2.3 + 1) * 2);
  renderer.toneMappingExposure = lerp(1.06, 1.0, nm) + hot * .05;
  // 房屋事件（无出场角色，且属于房屋/无成员事件）：对应房间发出诡异绿光
  const houseEv = state.phase === 'night' && state.active && isHouseEvent(state.active.def) ? state.active : null;
  if (houseEv) {
    const room = ROOM_BY_ID[houseEv.roomId] || ROOM_BY_ID.living;
    const w = room.x1 - room.x0 - .1, d = room.z1 - room.z0 - .1;
    const cx = (room.x0 + room.x1) / 2, cz = (room.z0 + room.z1) / 2;
    roomGlowPlane.visible = true; roomGlowLight.visible = true;
    roomGlowPlane.scale.set(w, d, 1);
    roomGlowPlane.position.set(cx, .045, cz);
    roomGlowPlane.material.opacity = (.105 + Math.sin(t * 3.3) * .035) + hot * .05;
    roomGlowLight.position.set(cx, 1.25, cz);
    roomGlowLight.intensity = 5.2 + Math.sin(t * 4.1) * 1.8 + hot * 2.2;
  } else {
    roomGlowPlane.visible = false; roomGlowLight.visible = false;
  }
  if (photo.extra.visible) {
    photo.light.intensity = 2.6 + hot * 2.4 + Math.sin(t * 27) * 1.1;
    if (photo.mat && photo.mat.color) photo.mat.color.setRGB(1, .82, .82);
  } else if (photo.mat && photo.mat.color) {
    photo.mat.color.setRGB(1, 1, 1);
  }
  // 伪人态：家具轻微错位（离开高压后精确归位）
  for (const [id, dx, dz, drot] of HOT_SKEW) {
    const p = state.layout[id]; const m = furnitureMeshes[id];
    if (!p || !p.placed || !m) continue;
    const baseRot = -(p.rot || 0) * Math.PI / 180;
    m.position.x = p.x + hot * dx; m.position.z = p.z + hot * dz;
    m.rotation.y = baseRot + hot * drot * Math.PI / 180;
    m.rotation.z = hot * Math.sin(t * 1.7 + p.x * 1.3) * .012;
  }
  // 电视待机闪烁
  const tv = furnitureMeshes.tv;
  if (tv && tv.visible && tv.userData.screenMat) {
    try { tv.userData.screenMat.emissiveIntensity = lerp(.9, .45, nm) + Math.sin(t * 19) * .06 + hot * .25; } catch (e) { /* ignore */ }
  }
}
function updateCamera(dt) {
  const k = 1 - Math.exp(-dt * 6);
  cam.curTheta = lerp(cam.curTheta, cam.home.theta, k);
  cam.curPhi = lerp(cam.curPhi, cam.home.phi, k);
  const std = state.uncanny === 'standard' ? 1 : .35;
  const push = 1 - .06 * state.hotSmooth * std * (state.nightMix || 0);
  cam.curDist = lerp(cam.curDist, cam.home.dist * push, k);
  cam.curTarget.x = lerp(cam.curTarget.x, cam.home.tx, k);
  cam.curTarget.y = lerp(cam.curTarget.y, cam.home.ty, k);
  cam.curTarget.z = lerp(cam.curTarget.z, cam.home.tz, k);
  const cp = Math.cos(cam.curPhi), sp = Math.sin(cam.curPhi);
  camera.position.set(
    cam.curTarget.x + cam.curDist * cp * Math.sin(cam.curTheta),
    cam.curTarget.y + cam.curDist * sp,
    cam.curTarget.z + cam.curDist * cp * Math.cos(cam.curTheta),
  );
  camera.lookAt(cam.curTarget);
  const fovT = 32 - 1.3 * state.hotSmooth * std * (state.nightMix || 0);
  camera.fov = lerp(camera.fov, fovT, Math.min(1, dt * 3));
  camera.updateProjectionMatrix();
}
function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
function updateActors(dt, t) {
  const ev = state.active;
  const hotStare = state.hotSmooth * (state.uncanny === 'standard' ? 1 : .18);
  for (const a of Object.values(actors)) {
    const root = a.root, p = a.parts;
    if (!root.visible) continue;
    // 躺在床上：横向平躺，不做行走 / 待机动作
    if (a.kind === 'human' && a.sleeping) {
      root.position.set(a.x, a.sleepY || .6, a.z);
      root.rotation.order = 'YXZ';
      root.rotation.x = -Math.PI / 2; root.rotation.y = a.yaw; root.rotation.z = 0;
      const ks = Math.min(1, dt * 10);
      const rigS = p.rig;
      if (rigS) rigS.position.y = lerp(rigS.position.y, rigS.userData.baseY ?? 0, ks);
      for (const key of ['leftArm', 'rightArm']) if (p[key]) p[key].rotation.x = lerp(p[key].rotation.x, .12, ks);
      for (const key of ['leftLeg', 'rightLeg']) if (p[key]) p[key].rotation.x = lerp(p[key].rotation.x, 0, ks);
      if (p.head) { p.head.rotation.x = lerp(p.head.rotation.x, 0, ks); p.head.rotation.y = lerp(p.head.rotation.y, 0, ks); }
      continue;
    }
    let moving = false;
    // 电脑端键盘自由移动（左手 WASD / 方向键；夜班且未打开处置面板/二级页面）
    if (a.id === 'parent' && state.phase === 'night' && !state.panelOpen && state.wasd && !anyOverlayOpen() && !(state.active && state.active.pendingInteract)) {
      const kx = (state.keys.d ? 1 : 0) - (state.keys.a ? 1 : 0);
      const kz = (state.keys.w ? 1 : 0) - (state.keys.s ? 1 : 0);
      if (kx || kz) {
        wakeActor(a);
        if (a.path.length) { a.path = []; a.onArrive = null; }
        const ct = Math.cos(cam.curTheta), st = Math.sin(cam.curTheta);
        let dx = kx * ct - kz * st;
        let dz = -kx * st - kz * ct;
        const len = Math.hypot(dx, dz) || 1;
        dx /= len; dz /= len;
        const step = a.speed * dt;
        const nx = a.x + dx * step, nz = a.z + dz * step;
        if (cellWalkableAt(state.grid, nx, nz)) { a.x = nx; a.z = nz; }
        else if (cellWalkableAt(state.grid, nx, a.z)) { a.x = nx; }
        else if (cellWalkableAt(state.grid, a.x, nz)) { a.z = nz; }
        a.yaw = lerpAngle(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
        a.walkPhase += dt * a.speed * 2.5;
        a.eventAnim = false; moving = true;
      }
    }
    if (a.path.length) {
      moving = true;
      const wp = a.path[0];
      const dx = wp.x - a.x, dz = wp.z - a.z;
      const d = Math.hypot(dx, dz);
      const step = a.speed * dt;
      if (d <= step || d < .001) { a.x = wp.x; a.z = wp.z; a.path.shift(); }
      else { a.x += dx / d * step; a.z += dz / d * step; a.yaw = lerpAngle(a.yaw, Math.atan2(dx, dz), Math.min(1, dt * 9)); }
      a.walkPhase += dt * a.speed * 2.5;
      if (!a.path.length) {
        const cb = a.onArrive; a.onArrive = null;
        if (cb) cb();
      }
    }
    root.position.x = a.x; root.position.z = a.z; root.rotation.y = a.yaw;
    root.position.y = lerp(root.position.y, 0, Math.min(1, dt * 10));
    root.rotation.x = lerp(root.rotation.x, 0, Math.min(1, dt * 10));
    const activeActor = !!(ev && ev.def.actor === a.id && a.eventAnim && !moving);
    const k = Math.min(1, dt * 11);

    if (a.kind !== 'human') {
      const rig = p.rig, head = p.head, tail = p.tail, legs = p.legs || [];
      const wings = p.wings || [];
      const baseY = rig ? (rig.userData.baseY ?? (rig.userData.baseY = rig.position.y)) : 0;
      let ty = baseY + Math.sin(t * 1.9 + a.walkPhase) * .008;
      let rigRX = 0, rigRZ = 0, headRX = 0, headRY = 0, tailY = Math.sin(t * 3.2) * .28;
      const legT = [0, 0, 0, 0];
      if (moving) {
        ty = baseY + (a.kind === 'bird' ? .06 + Math.abs(Math.sin(a.walkPhase * 1.6)) * .03 : Math.abs(Math.sin(a.walkPhase * 1.5)) * .035);
        legT[0] = Math.sin(a.walkPhase) * .55; legT[1] = -Math.sin(a.walkPhase) * .55;
        legT[2] = -Math.sin(a.walkPhase) * .55; legT[3] = Math.sin(a.walkPhase) * .55;
        tailY = Math.sin(t * 10) * .45;
      } else if (activeActor) {
        ty = baseY + Math.abs(Math.sin(t * 7.5)) * .055;
        rigRX = .07 + Math.sin(t * 12) * .03; rigRZ = Math.sin(t * 10) * .03;
        headRX = .1 + Math.sin(t * 17) * .12; headRY = Math.sin(t * 10.5) * .14;
        tailY = Math.sin(t * 18) * .8;
        legT[0] = -.25 + Math.sin(t * 15) * .35; legT[1] = -.2 + Math.sin(t * 15 + 1.3) * .3;
        legT[2] = .08 + Math.sin(t * 14) * .16; legT[3] = .05 + Math.sin(t * 14 + .8) * .14;
      }
      if (rig) {
        rig.position.y = lerp(rig.position.y, ty, Math.min(1, dt * 12));
        rig.rotation.x = lerp(rig.rotation.x, rigRX, k);
        rig.rotation.z = lerp(rig.rotation.z, rigRZ, k);
      }
      if (head) {
        head.rotation.x = lerp(head.rotation.x, headRX, k);
        head.rotation.y = lerp(head.rotation.y, headRY, k);
        if (a.id === 'parrot' && !moving && !activeActor) head.rotation.z = lerp(head.rotation.z, Math.sin(t * 1.2) * .32 + .05, k);
      }
      if (tail) tail.rotation.y = lerp(tail.rotation.y, tailY, k);
      for (let i = 0; i < legs.length; i++) legs[i].rotation.x = lerp(legs[i].rotation.x, legT[i], k);
      for (let i = 0; i < wings.length; i++) {
        const side = i === 0 ? -1 : 1;
        const flap = moving || activeActor ? Math.sin(t * 16 + i * .4) * .55 : Math.sin(t * 2.2) * .06;
        wings[i].rotation.z = lerp(wings[i].rotation.z, side * (.12 + flap), k);
      }
      continue;
    }

    // 人类角色
    const rig = p.rig, head = p.head, la = p.leftArm, ra = p.rightArm, ll = p.leftLeg, rl = p.rightLeg;
    const baseY = rig.userData.baseY ?? (rig.userData.baseY = rig.position.y);
    let rigY = baseY + Math.sin(t * 1.6 + a.walkPhase) * .007;
    let rigRX = 0, rigRZ = 0, headTX = 0, headTY = Math.sin(t * .8) * .035;
    let laT = .04, raT = .04, llT = 0, rlT = 0;
    if (moving) {
      const sw = Math.sin(a.walkPhase) * .55;
      laT = sw; raT = -sw; llT = -Math.sin(a.walkPhase) * .48; rlT = Math.sin(a.walkPhase) * .48;
      rigY = baseY + Math.abs(Math.sin(a.walkPhase)) * .018;
    } else if (a.gesture > 0) {
      a.gesture = Math.max(0, a.gesture - dt);
      const g = Math.min(1, a.gesture / .28);
      laT = -.95 * g + Math.sin(t * 18) * .08; raT = -.85 * g + Math.cos(t * 16) * .08;
    }
    if (activeActor) {
      const aid = a.id;
      if (aid === 'child') {
        rigY = baseY + Math.sin(t * 8) * .018;
        rigRX = .05;
        headTX = .22 + Math.sin(t * 10) * .045; headTY = -.14 + Math.sin(t * 5) * .03;
        raT = -1.02 + Math.sin(t * 13) * .16; laT = -.9 + Math.sin(t * 11 + 1) * .1;
      } else if (aid === 'elder') {
        rigY = baseY + Math.abs(Math.sin(t * 2.1)) * .014;
        rigRZ = Math.sin(t * 1.6) * .03;
        headTY = Math.sin(t * 1.9) * .32; headTX = -.05 + Math.sin(t * 2.6) * .03;
        laT = -.22 + Math.sin(t * 2.6) * .16; raT = -.16 + Math.sin(t * 2.1 + 1) * .12;
      }
    }
    // 主角：标准伪人态下转头盯镜头（其他角色只做自己的事，不回头）
    if (a.id === 'parent' && hotStare > .02) {
      const dx = camera.position.x - a.x, dy = camera.position.y - 1.25, dz = camera.position.z - a.z;
      const worldAng = Math.atan2(dx, dz) - a.yaw;
      let local = ((worldAng + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      local = clamp(local, -2.15, 2.15);
      headTY = lerp(headTY, local * .82, hotStare);
      headTX = lerp(headTX, -.06 + Math.sin(t * 1.5) * .035, hotStare);
      rigRZ = lerp(rigRZ, Math.sin(t * 2.2) * .008, hotStare);
    }
    rig.position.y = lerp(rig.position.y, rigY, k);
    rig.rotation.x = lerp(rig.rotation.x, rigRX, k);
    rig.rotation.z = lerp(rig.rotation.z, rigRZ, k);
    head.rotation.x = lerp(head.rotation.x, headTX, k);
    head.rotation.y = lerp(head.rotation.y, headTY, k);
    la.rotation.x = lerp(la.rotation.x, laT, k);
    ra.rotation.x = lerp(ra.rotation.x, raT, k);
    ll.rotation.x = lerp(ll.rotation.x, llT, k);
    rl.rotation.x = lerp(rl.rotation.x, rlT, k);
    // 主角肩膀微微僵硬
    if (a.id === 'parent' && hotStare > .02) {
      la.rotation.z = lerp(la.rotation.z, -.03 * hotStare, k);
      ra.rotation.z = lerp(ra.rotation.z, .03 * hotStare, k);
    } else {
      la.rotation.z = lerp(la.rotation.z, 0, k);
      ra.rotation.z = lerp(ra.rotation.z, 0, k);
    }
  }
}
function updateEventRuntime(dt) {
  if (state.phase !== 'night' || !state.night) return;
  const night = state.night;
  night.clock += dt;
  if (state.active) {
    const ev = state.active;
    if (!state.panelOpen && !state.tutorial) {
      ev.timeLeft -= dt;
      updateEventTimerUI();
      if (ev.timeLeft <= 0) timeoutEvent();
    }
  } else if (night.spawnIndex < night.queue.length) {
    if (night.spawnAt == null) night.spawnAt = night.clock + .5;
    if (night.clock >= night.spawnAt && !state.panelOpen) spawnNextEvent();
  } else if (night.resolvedCount >= night.queue.length) {
    if (night.finishAt == null) night.finishAt = night.clock + 1.0;
    if (night.clock >= night.finishAt) {
      if (state.assetPreview) exitAssetPreview(true);
      else endNight();
    }
  }
}

/* ================= 事件绑定 / 尺寸 / 启动 ================= */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}

/* ================= 正式版：存档 / 商店 / 成就 / 图鉴 / 设置 / 分享 / 每日&无尽 ================= */
const DAILY_TEMPLATE_IDS = ['three', 'default', 'oldyoung', 'petkid'];
function openMetaModal(id) {
  if (state.screen === 'home') { const sv = getSavedGame(activeSlot); if (sv) applyMetaFromSave(sv); }
  closeAllMetaModals(); closeMoreMenu(); hideTip();
  if (id === 'slots-modal') renderSlotsModal();
  if (id === 'shop-modal') renderShopModal();
  if (id === 'achievements-modal') renderAchievementsModal();
  if (id === 'collection-modal') renderCollectionModal();
  if (id === 'settings-modal') renderSettingsModal();
  const el = $(id); if (el) el.classList.remove('hidden');
  sfx('click');
}
function closeMetaModal(id) { $(id)?.classList.add('hidden'); }

function renderSlotsModal() {
  const list = $('slots-list'); if (!list) return;
  list['innerHTML'] = Array.from({ length: SLOT_COUNT }, (_, k) => {
    const i = k + 1;
    const d = getSavedGame(i);
    const sum = slotSummary(d);
    const active = i === activeSlot;
    if (!d) {
      return `<div class="slot-card empty${active ? ' active' : ''}">
        <div class="slot-head"><b>💾 存档 ${i}</b>${active ? '<span class="slot-cur">当前</span>' : ''}</div>
        <div class="slot-empty-txt">空</div>
        <div class="slot-actions"><button type="button" class="btn btn-primary btn-small" data-slot-new="${i}">新建</button>${active ? '' : `<button type="button" class="btn btn-small" data-slot-focus="${i}">设为当前</button>`}</div>
      </div>`;
    }
    return `<div class="slot-card${active ? ' active' : ''}">
      <div class="slot-head"><b>💾 存档 ${i}</b>${active ? '<span class="slot-cur">当前</span>' : ''}<span class="slot-night">第 ${sum.night} 夜</span></div>
      <div class="slot-main"><span class="slot-tier">${sum.tier.icon} ${sum.tier.id} ${sum.tier.name}</span><span>${sum.tpl.icon} ${sum.tpl.name}</span></div>
      <div class="slot-meta"><span>¥${sum.money}</span><span>🏅 ${sum.achievements}/20</span><span>📖 ${sum.events}/100</span></div>
      <div class="slot-actions">
        <button type="button" class="btn btn-primary btn-small" data-slot-continue="${i}">▶ 继续</button>
        <button type="button" class="btn btn-small" data-slot-new="${i}">覆盖</button>
        ${active ? '' : `<button type="button" class="btn btn-small" data-slot-focus="${i}">设为当前</button>`}
        <button type="button" class="btn btn-small btn-ghost" data-slot-delete="${i}">🗑 删除</button>
      </div>
    </div>`;
  }).join('');
  updateHomeContinue();
}
function exportAllSlots() {
  const obj = { app: 'zhapi-family', v: 3, exportedAt: Date.now(), activeSlot, slots: {} };
  for (let i = 1; i <= SLOT_COUNT; i++) { const d = readSlotRaw(i); if (d) obj.slots[i] = d; }
  downloadBlob(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }), 'zhapi-family-saves.json');
  toast('⬇ 已导出全部存档 JSON', 2200);
}
function importAllSlots(text) {
  try {
    const obj = JSON.parse(text);
    let n = 0;
    if (obj && obj.slots && typeof obj.slots === 'object') {
      for (let i = 1; i <= SLOT_COUNT; i++) if (obj.slots[i]) { writeSlotData(i, { ...obj.slots[i], v: 3 }); n++; }
    } else if (obj && (obj.layout || obj.v)) {
      writeSlotData(activeSlot, { ...obj, v: 3 }); n = 1;
    }
    if (!n) throw new Error('no slots');
    initSlots(); updateHomeContinue();
    toast(`✅ 已导入 ${n} 个存档`, 2600);
    if (!$('slots-modal')?.classList.contains('hidden')) renderSlotsModal();
    if (!$('settings-modal')?.classList.contains('hidden')) renderSettingsModal();
  } catch (e) { toast('❌ 导入失败：不是有效的存档 JSON', 2600); sfx('absurd'); }
}
function downloadBlob(blob, filename) {
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (e) { /* ignore */ }
}

/* ---- 商店：按难度分批随机货架 ---- */
const SHOP_TABS = [['all', '全部'], ['function', '🎒 功能道具'], ['upgrade', '🏠 家装'], ['furniture', '🪑 家具']];
function shopAllOwnedIds() {
  const ids = new Set([...(state.owned || []), ...(state.upgrades || [])]);
  if (state.car) ids.add('car');
  return [...ids];
}
function shopDayNumber() {
  // 每过完一局（第 N 夜天亮）算新的一天；同一天内货架固定 4 件，不做「换一批」
  return Math.max(1, Number(state.nightsDone) || 1);
}
function shopStockKey() {
  const day = shopDayNumber();
  const extra = state.mode === 'daily' ? `:${state.daily?.date || ''}` : '';
  return `${state.mode}${extra}:DAY${day}`;
}
function ensureShopStock(force = false) {
  const key = shopStockKey();
  const day = shopDayNumber();
  const cur = state.shopStock || {};
  const valid = Array.isArray(cur.ids) && cur.ids.length === DAILY_SHOP_SIZE && cur.ids.every(id => SHOP_ITEMS.some(it => it.id === id));
  if (!force && cur.key === key && cur.day === day && cur.size === DAILY_SHOP_SIZE && valid) return;
  const diff = shopDifficultyFor(state.houseTier, state.nightsDone);
  const seed = hashStr(`daily-shop|${state.slotId}|${state.mode}|${day}|d${diff}`);
  const ids = rollDailyShop({ ownedIds: shopAllOwnedIds(), houseTier: state.houseTier, nightsDone: state.nightsDone, seed });
  state.shopStock = { key, day, diff, size: DAILY_SHOP_SIZE, ids };
}
function shopShelfItems() {
  ensureShopStock();
  return state.shopStock.ids.map(id => SHOP_ITEMS.find(it => it.id === id)).filter(Boolean);
}
function openShopFromSettle() {
  if (state.phase !== 'settle' || !state.settle) { toast('🛒 每局结算后可逛一次商店，先开始值班吧', 2400); return; }
  if (state.mode === 'daily' || (state.mode === 'endless' && state.settle.endlessFailed)) return;
  if (!state.shopAvailable) { toast('🛒 这一局已经逛过商店了，回家准备下一关吧', 2200); return; }
  state.shopAvailable = false;
  $('settle-modal').classList.add('hidden');
  closeMoreMenu(); hideTip(); closeAllMetaModals();
  ensureShopStock();
  renderShopModal();
  $('shop-modal').classList.remove('hidden');
  sfx('click');
}
function leaveShopToHome() {
  const shop = $('shop-modal'); if (!shop || shop.classList.contains('hidden')) return;
  shop.classList.add('hidden');
  state.shopAvailable = false;
  if (state.phase === 'settle') goRedecorate();
  flushFamilyPromptAfterHome();
}
function shopItemOwned(it) {
  if (it.shopCategory === 'big') {
    if (it.id === 'house_2') return state.houseTier >= 2;
    if (it.id === 'house_3') return state.houseTier >= 3;
    if (it.id === 'house_4') return state.houseTier >= 4;
    if (it.id === 'car') return state.car;
  }
  if (it.shopCategory === 'upgrade') return state.upgrades.includes(it.id) || state.owned.includes(it.id);
  return state.owned.includes(it.id);
}
function shopPrereqMet(it) { return shopCorePrereqMet(it, state.houseTier); }
function renderShopPermanent() {
  const el = $('shop-permanent'); if (!el) return;
  const tier = currentTier();
  const lockTxt = { house_2: '需当前 H1 一居', house_3: '需先换两居', house_4: '需先升级两居·大' };
  const cards = BIG_ITEMS.map((it) => {
    const owned = shopItemOwned(it);
    const prereq = shopPrereqMet(it);
    const can = !owned && prereq && state.money >= it.price;
    let action;
    if (owned) action = '<span class="shop-owned">✅ 已拥有 · 本存档限购 1 次</span>';
    else if (!prereq) action = `<span class="shop-lock">🔒 ${lockTxt[it.id] || '需先满足前置'}</span>`;
    else action = `<button type="button" class="btn btn-small ${can ? 'btn-primary' : ''}" data-shop-buy="${it.id}" ${can ? '' : 'disabled'}>${can ? '购买' : '余额不足'} ¥${it.price}</button>`;
    return `<div class="sp-card${owned ? ' owned' : ''}${!owned && !prereq ? ' locked' : ''}">
      <div class="sp-ico">${it.icon || '🏡'}</div>
      <div class="sp-main">
        <b>${it.name} <em>¥${it.price}</em>${owned ? '<span class="sp-owned-tag">已购</span>' : ''}</b>
        <small>${it.desc || ''}</small>
        <div class="sp-action">${action}</div>
      </div>
    </div>`;
  }).join('');
  el['innerHTML'] = `<div class="sp-head"><b>🏡 常驻大件</b><span>当前 ${tier.icon} ${tier.id} ${tier.name} · 每个存档每档房 / 车只能购买一次，不占今日 4 件名额</span></div><div class="sp-grid">${cards}</div>`;
}
function renderShopModal() {
  ensureShopStock();
  renderShopPermanent();
  const shelf = shopShelfItems();
  const diffInfo = shopDiffInfo(state.shopStock.diff);
  const moneyEl = $('shop-money'); if (moneyEl) moneyEl.textContent = `¥${state.money}`;
  const counts = {};
  for (const it of shelf) counts[it.shopCategory] = (counts[it.shopCategory] || 0) + 1;
  const tabs = $('shop-tabs');
  if (tabs) tabs['innerHTML'] = SHOP_TABS.map(([id, label]) => {
    const n = id === 'all' ? shelf.length : (counts[id] || 0);
    return `<button type="button" class="shop-tab${state.shopFilter === id ? ' active' : ''}" data-shop-tab="${id}">${label} ${n}</button>`;
  }).join('');
  const shelfEl = $('shop-shelf');
  if (shelfEl) {
    const day = state.shopStock.day || shopDayNumber();
    shelfEl['innerHTML'] = `<div class="shop-diff">
      <span class="sd-icon">🛒</span>
      <div class="sd-main"><b>今日货架 · ${shelf.length} 件</b><span>第 ${day} 天 · 每天轮换 · 每局结算后可逛一次</span></div>
      <span class="shop-fixed-tag">固定 ${DAILY_SHOP_SIZE} 件</span>
    </div>`;
  }
  const list = $('shop-list'); if (!list) return;
  const items = shelf.filter(it => state.shopFilter === 'all' || it.shopCategory === state.shopFilter);
  if (!items.length) {
    list['innerHTML'] = `<div class="shop-empty">${shelf.length ? '本类暂无商品' : '今日货架已售罄，下一局结算再来'}</div>`;
  } else list['innerHTML'] = items.map((it) => {
    const owned = shopItemOwned(it);
    const prereq = shopPrereqMet(it);
    const can = !owned && prereq && state.money >= it.price;
    const carried = state.carried.includes(it.id);
    const cat = it.shopCategory === 'function' ? '🎒 功能道具' : it.shopCategory === 'upgrade' ? '🏠 家装' : it.shopCategory === 'big' ? '🏡 大件' : '🪑 家具';
    const desc = it.effectText || it.desc || '';
    let btn = '';
    if (owned) btn = '<span class="shop-owned">✅ 已售罄 · 已拥有</span>';
    else if (!prereq) btn = `<span class="shop-lock">🔒 需先 ${it.id === 'house_3' ? '换两居' : it.id === 'house_4' ? '升级两居·大' : '满足条件'}</span>`;
    else btn = `<button type="button" class="btn btn-small ${can ? 'btn-primary' : ''}" data-shop-buy="${it.id}" ${can ? '' : 'disabled'}>${can ? '购买' : '余额不足'} ¥${it.price}</button>`;
    const carryBtn = (it.shopCategory === 'function' && owned) ? `<button type="button" class="btn btn-small ${carried ? 'btn-primary' : 'btn-ghost'}" data-shop-carry="${it.id}">${carried ? '🎒 携带中（点击卸下）' : '🎒 携带生效'}</button>` : '';
    return `<div class="shop-item${owned ? ' owned' : ''}">
      <div class="si-icon">${it.icon || '📦'}</div>
      <div class="si-main">
        <div class="si-name">${it.name} <em>${cat} · ${it.pid || ''}</em></div>
        <div class="si-desc">${desc}</div>
        <div class="si-actions">${btn}${carryBtn}</div>
      </div>
      <div class="si-price">¥${it.price}</div>
    </div>`;
  }).join('');
  const carry = $('shop-carry');
  if (carry) {
    const slots = currentTier().carry;
    const ownedFn = FUNCTION_ITEMS.filter(x => state.owned.includes(x.id));
    carry['innerHTML'] = `<h3>🎒 携带槽 ${state.carried.length} / ${slots}</h3>
      <div class="carry-list">${ownedFn.length ? ownedFn.map(it => {
        const on = state.carried.includes(it.id);
        return `<button type="button" class="carry-chip${on ? '' : ' off'}" data-shop-carry="${it.id}">${on ? '🎒' : '➕'} ${it.icon} ${it.name}${on ? ' ✕' : ''}</button>`;
      }).join('') : '<span class="muted">暂无功能道具</span>'}</div>
      <div class="carry-summary"><div>成员 ${state.roster.length} · ${currentTier().icon} ${currentTier().id} · 预算 ¥${budgetBase()}</div><div>存款 ¥${state.money}</div></div>`;
  }
}
function buyShopItem(id) {
  if (state.phase !== 'settle') { toast('🛒 商店只在每局结算后开放一次，买完回家准备下一关'); return; }
  ensureShopStock();
  const it = SHOP_ITEMS.find(x => x.id === id); if (!it) return;
  if (shopItemOwned(it)) { toast(it.shopCategory === 'big' ? '🏡 该大件本存档已购买过（每档限购一次）' : '已经拥有该商品'); return; }
  const isPermanentBig = it.shopCategory === 'big';
  if (!isPermanentBig && !state.shopStock.ids.includes(id)) { toast('今日货架没有该商品，明天轮换后再来', 2400); sfx('absurd'); return; }
  if (!shopPrereqMet(it)) { toast('🔒 需按 H1 → H2 → H3 → H4 顺序升级户型'); sfx('absurd'); return; }
  const capBefore = familyCapacity({ houseTier: state.houseTier, car: state.car });
  if (state.money < it.price) { toast(`💰 余额不足：还差 ¥${it.price - state.money}（完成夜班赚取工资）`, 2600); sfx('absurd'); return; }
  if (state.placing) cancelPlacement(true);
  state.money -= it.price;
  state.owned.push(id);
  if (it.shopCategory === 'upgrade') { if (!state.upgrades.includes(id)) state.upgrades.push(id); }
  if (it.shopCategory === 'function') {
    if (state.carried.length < currentTier().carry) state.carried.push(id);
  }
  let familyCapGain = '';
  if (it.shopCategory === 'big') {
    if (id === 'house_2') applyHouseTier(2, { snap: true });
    else if (id === 'house_3') applyHouseTier(3, { snap: true });
    else if (id === 'house_4') applyHouseTier(4, { snap: true });
    else if (id === 'car') {
      state.car = true; carMesh.visible = true;
      carMesh.position.set(state.houseTier >= 4 ? 10.0 : 6.4, .02, state.houseTier >= 4 ? 1.45 : 3.72);
    }
    const capAfter = familyCapacity({ houseTier: state.houseTier, car: state.car });
    if (capAfter > capBefore) {
      familyCapGain = ` · 家庭成员位 ${capBefore}→${capAfter}`;
      if (state.mode === 'normal' && hasMissingFamilyCandidates()) {
        state.familyPromptPending = true;
        familyCapGain += '，回家后可立刻为家人购置家当';
      }
    }
  }
  if (it.shopCategory === 'furniture') {
    if (!state.layout[id]) state.layout[id] = { placed: false, x: -9, z: -9, rot: 0 };
    if (!state.layout[id].placed) { state.layout[id].x = -9; state.layout[id].z = -9; state.layout[id].rot = 0; }
  }
  computeDerived();
  if (state.phase === 'layout') { state.S = state.effects.smax; state.Mmax = budgetBase(); state.M = state.Mmax; }
  collectRosterChars(); checkAchievements();
  commitAll(); renderAllBuildUI();
  if (state.mode === 'normal') saveProgress(); else mergeMetaOnly();
  renderShopModal(); updateHUD();
  const capLine = it.shopCategory === 'big' ? ` · 家庭成员位 ${familyCapacity({ houseTier: state.houseTier, car: state.car })}` : '';
  toast(`🛒 已购买：${it.icon} ${it.name}（−¥${it.price}）${it.shopCategory === 'furniture' ? ' · 已放入家具抽屉' : ''}${it.shopCategory === 'big' ? familyCapGain : capLine}`, 3800);
  sfx('match');
}
function toggleCarryItem(id) {
  if (!state.owned.includes(id)) { toast('需要先购买该功能道具'); return; }
  const idx = state.carried.indexOf(id);
  if (idx >= 0) state.carried.splice(idx, 1);
  else {
    const cap = currentTier().carry;
    if (state.carried.length >= cap) { toast(`🎒 携带槽已满（${cap} 个）；升级户型可增加携带槽`); sfx('absurd'); return; }
    state.carried.push(id);
  }
  computeDerived();
  if (state.phase === 'layout') state.S = state.effects.smax;
  commitAll(); if (state.mode === 'normal') saveProgress(); else mergeMetaOnly();
  renderShopModal(); updateHUD();
  sfx('click');
}

/* ---- 成就 ---- */
function renderAchievementsModal() {
  const el = $('achievements-list'); if (!el) return;
  const pts = ACHIEVEMENTS.filter(a => state.achievements[a.id]).reduce((s, a) => s + a.points, 0);
  const totalPts = ACHIEVEMENTS.reduce((s, a) => s + a.points, 0);
    el['innerHTML'] = `<div class="ach-head"><b>${Object.keys(state.achievements).length} / ${ACHIEVEMENTS.length}</b><span>${pts} / ${totalPts} 点</span></div>` +
    ACHIEVEMENTS.map(a => {
      const got = !!state.achievements[a.id];
      return `<div class="ach-item${got ? ' got' : ''}"><div class="ach-ico">${got ? a.icon : '🔒'}</div><div class="ach-main"><b>${a.name} <em>+${a.points}</em></b><span>${a.desc}</span></div><div class="ach-state">${got ? '已解锁' : ''}</div></div>`;
    }).join('');
}

/* ---- 图鉴 ---- */
function renderCollectionModal() {
  const el = $('collection-body'); if (!el) return;
  const collected = new Set(state.collection.events);
  const allEvents = Object.values(EVENTS);
  const wilds = allEvents.filter(e => e.wild);
  const ownedSet = new Set(state.owned);
  const pct = (a, b) => Math.round(a / Math.max(1, b) * 100);
  const evPct = pct(collected.size, allEvents.length), wildPct = pct(state.collection.wild.length, wilds.length), fPct = pct(FURNITURE.filter(f => ownedSet.has(f.id)).length, FURNITURE.length), cPct = pct(state.collection.chars.length, CHARACTERS.length);
  const eventCards = allEvents.map((e, i) => {
    const got = collected.has(e.id);
    return `<div class="col-ev${got ? ' got' : ' locked'}${e.wild ? ' wild' : ''}" title="${got ? e.short : '尚未处置收集'}"><span>${got ? e.icon : '❔'}</span><b>${got ? e.title : '未收集'}</b><em>#${String(i + 1).padStart(3, '0')}${e.wild ? ' 离谱' : ''}</em></div>`;
  }).join('');
  const furnCards = FURNITURE.map(f => {
    const got = ownedSet.has(f.id);
    return `<div class="col-furn${got ? ' got' : ''}"><span>${got ? f.icon : '🔒'}</span><b>${got ? f.name : '未拥有'}</b><em>${f.effectText}</em></div>`;
  }).join('');
  const charCards = CHARACTERS.map(c => {
    const got = state.collection.chars.includes(c.cid);
    return `<div class="col-char${got ? ' got' : ''}"><span>${got ? c.icon : '🔒'}</span><b>${c.cid} · ${got ? c.name : '未遇见'}</b><em>${c.category}</em></div>`;
  }).join('');
  const faceKeys = ['auto', 'easy', 'normal', 'hard', 'harder', 'insane', 'demon'];
  const faces = faceKeys.map(k => `<div class="col-face">${faceSVGByKey(k)}<b>${k.toUpperCase()}</b></div>`).join('');
  el['innerHTML'] = `
    <div class="col-summary">
      <div><small>事件卡</small><b>${collected.size} / ${allEvents.length}</b><i><u style="width:${evPct}%"></u></i><span>${evPct}%</span></div>
      <div><small>离谱事件</small><b>${state.collection.wild.length} / ${wilds.length}</b><i><u style="width:${wildPct}%"></u></i><span>${wildPct}%</span></div>
      <div><small>家具收藏</small><b>${FURNITURE.filter(f => ownedSet.has(f.id)).length} / ${FURNITURE.length}</b><i><u style="width:${fPct}%"></u></i><span>${fPct}%</span></div>
      <div><small>角色 / 宠物</small><b>${state.collection.chars.length} / ${CHARACTERS.length}</b><i><u style="width:${cPct}%"></u></i><span>${cPct}%</span></div>
      <div><small>难度脸</small><b>7 / 7</b><i><u style="width:100%"></u></i><span>已收录</span></div>
    </div>
    <div class="col-section"><h3>😱 离谱 ${state.collection.wild.length}/${wilds.length}</h3><div class="col-wild">${wilds.map(e => `<div class="col-wild-card${collected.has(e.id) ? ' got' : ''}"><b>${collected.has(e.id) ? e.icon + ' ' + e.title : '❔ ？？？'}</b><span>${collected.has(e.id) ? e.short : '未解锁'}</span></div>`).join('')}</div></div>
    <div class="col-section"><h3>🎭 事件</h3><div class="col-events">${eventCards}</div></div>
    <div class="col-section"><h3>🪑 家具</h3><div class="col-furniture">${furnCards}</div></div>
    <div class="col-section"><h3>👪 角色</h3><div class="col-chars">${charCards}</div></div>
    <div class="col-section"><h3>🎯 难度脸</h3><div class="col-faces">${faces}</div></div>`;
}

/* ---- 设置 ---- */
function renderSettingsModal() {
  const el = $('settings-body'); if (!el) return;
  const st = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  el['innerHTML'] = `
    <div class="set-row"><label>🔊 音量 <b id="set-volume-val">${st.muted ? 0 : st.volume}%</b></label><input type="range" min="0" max="100" step="5" data-setting="volume" value="${st.volume}"></div>
    <div class="set-row"><label>🎨 画质</label><div class="set-opts">${[['low', '低'], ['medium', '中'], ['high', '高']].map(([v, n]) => `<button type="button" class="btn btn-small${st.quality === v ? ' btn-primary' : ''}" data-setting-quality="${v}">${n}</button>`).join('')}</div></div>
    <div class="set-row"><label>👁 伪人态</label><div class="set-opts"><button type="button" class="btn btn-small${st.uncanny === 'standard' ? ' btn-primary' : ''}" data-setting-uncanny="standard">标准</button><button type="button" class="btn btn-small${st.uncanny === 'soft' ? ' btn-primary' : ''}" data-setting-uncanny="soft">柔和</button></div></div>
    <div class="set-row"><label><input type="checkbox" data-setting="autoRotate" ${st.autoRotate !== false ? 'checked' : ''}> 镜头自动旋转</label></div>
    <div class="set-row"><label><input type="checkbox" data-setting="vibration" ${st.vibration !== false ? 'checked' : ''}> 震动反馈</label></div>
    <div class="set-row"><label><input type="checkbox" data-setting="wasd" ${st.wasd !== false ? 'checked' : ''}> 键盘移动</label></div>
    <div class="set-row set-data"><label>💾 存档 ${activeSlot}/4</label><div class="set-opts"><button type="button" class="btn btn-small" data-settings-action="slots">存档</button><button type="button" class="btn btn-small" data-settings-action="export">导出</button><button type="button" class="btn btn-small" data-settings-action="import">导入</button></div></div>`;
}
function handleSettingChange(el) {
  const key = el.dataset.setting;
  if (!key) return;
  let val;
  if (el.type === 'checkbox') val = el.checked;
  else if (el.type === 'range') val = Number(el.value);
  else val = el.value;
  state.settings[key] = val;
  applySettingsToRuntime();
  mergeMetaOnly();
  const vol = $('set-volume-val'); if (vol && key === 'volume') vol.textContent = `${val}%`;
  updateHUD();
  if (key === 'uncanny') computeHotAndAudio();
  sfx('click');
}

/* ---- 分享图 ---- */
function openShareModal() {
  if (!state.settle) { toast('结算后才可以生成分享图'); return; }
  renderShareCanvas();
  $('share-modal')?.classList.remove('hidden');
}
function renderShareCanvas() {
  const cv = $('share-canvas'); if (!cv) return;
  const ctx = cv.getContext('2d');
  const W = 720, H = 960;
  ctx.clearRect(0, 0, W, H);
  // 背景渐变
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#121823'); bg.addColorStop(1, '#070a10');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // 3D 场景快照（裁剪中间区域）
  try {
    renderer.render(scene, camera);
    const gl = renderer.domElement;
    const sw = gl.width, sh = gl.height;
    const cropH = Math.min(sh, sw * (420 / W));
    ctx.drawImage(gl, 0, Math.max(0, (sh - cropH) / 2), sw, cropH, 0, 70, W, 420);
  } catch (e) { /* ignore */ }
  // 渐变遮罩
  const fade = ctx.createLinearGradient(0, 300, 0, 540);
  fade.addColorStop(0, 'rgba(10,14,20,0)'); fade.addColorStop(1, 'rgba(10,14,20,.98)');
  ctx.fillStyle = fade; ctx.fillRect(0, 300, W, 260);
  // 标题
  ctx.fillStyle = '#f6ecd9'; ctx.font = 'bold 44px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('扎啤家庭 · 值班工资单', 42, 58);
  ctx.fillStyle = '#9db4c8'; ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText(`FAMILY NIGHT SHIFT · ${new Date().toLocaleDateString('zh-CN')}`, 44, 92);
  const s = state.settle; const sc = s.score || {};
  // 难度脸贴纸
  const key = overallFaceKey(state.H);
  const palette = { easy: '#1aa2ff', normal: '#22c63f', hard: '#ffb62c', harder: '#ff6a28', insane: '#ff42d8', demon: '#e0162c' }[key] || '#ffb62c';
  ctx.beginPath(); ctx.arc(608, 470, 62, 0, Math.PI * 2); ctx.fillStyle = palette; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#111418'; ctx.stroke();
  ctx.fillStyle = '#111418'; ctx.font = 'bold 28px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(key.toUpperCase(), 608, 480);
  ctx.fillStyle = '#f6ecd9'; ctx.font = 'bold 46px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(s.mode === 'endless' ? `♾ 无尽第 ${s.endlessNight} 夜` : s.mode === 'daily' ? '📅 每日挑战' : `🌅 第 ${s.nightNo} 夜 · 天亮了`, 42, 468);
  ctx.fillStyle = '#9db4c8'; ctx.font = '24px "Microsoft YaHei", sans-serif';
  ctx.fillText(`${currentTier().id} ${currentTier().name} · ${templateForState().name || '家庭'} · ${state.roster.length} 位成员`, 44, 506);
  // 评分卡
  const grade = sc.grade || 'C';
  const gradeCol = { S: '#ffd75e', A: '#6fe39b', B: '#5cc8ff', C: '#cfd6e0', D: '#ff7c7c' }[grade] || '#fff';
  ctx.fillStyle = 'rgba(255,255,255,.06)'; roundRect(ctx, 42, 560, 636, 170, 22); ctx.fill();
  ctx.fillStyle = gradeCol; ctx.font = 'bold 96px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText(grade, 68, 668);
  ctx.fillStyle = '#f6ecd9'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif';
  ctx.fillText(`${sc.total} 分 · 工资 ¥${sc.pay}`, 190, 632);
  ctx.font = '22px "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#b9c8d8';
  ctx.fillText(`和谐 ${signed(Math.round(state.H))} · 睡眠 ${Math.round(state.S)}/${s.effects?.smax || 480}min`, 190, 668);
  ctx.fillText(`血压 ${Math.round(state.B)}/150 · 预算 ¥${Math.round(state.M)} · 已解决 ${s.records.filter(r => r.mode === 'solved').length}/${s.records.length} 件`, 190, 698);
  ctx.fillText(`家庭账户 ¥${s.money ?? state.money} · 成就 ${Object.keys(state.achievements).length}/20`, 64, 745);
  // 事件列表
  ctx.fillStyle = '#f6ecd9'; ctx.font = 'bold 26px "Microsoft YaHei", sans-serif';
  ctx.fillText('今晚处理的事件', 44, 790);
  ctx.font = '22px "Microsoft YaHei", sans-serif'; ctx.fillStyle = '#cfd6e0';
  const lines = s.records.slice(0, 5).map(r => `${r.icon} ${r.title} · ${MODE_LABEL[r.mode] || r.mode}`);
  lines.forEach((ln, i) => { if (ln.length > 26) ln = ln.slice(0, 25) + '…'; ctx.fillText(ln, 48, 832 + i * 30); });
  // 底部
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 920, W, 40);
  ctx.fillStyle = '#7f93a8'; ctx.font = '18px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('扎啤家庭 · 3D 家庭值班 Roguelike · 「你在看吗？」', W / 2, 946);
  const a = $('btn-share-download'); if (a) a.href = cv.toDataURL('image/png');
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---- 每日挑战 / 无尽夜班 ---- */
function startDailyChallenge() {
  if (state.phase === 'night') { toast('夜班进行中，先结束当前夜班'); return; }
  const date = todayKey();
  const saved = getSavedGame(activeSlot);
  applyMetaFromSave(saved || {});
  if (state.daily.date === date && state.daily.done) {
    toast(`📅 今日每日挑战已完成：${state.daily.grade || ''} 档 ${state.daily.best} 分，明天 05:00 刷新`, 3200);
    sfx('click'); return;
  }
  const seed = hashStr('zhapi-daily-' + date);
  const tplId = DAILY_TEMPLATE_IDS[seed % DAILY_TEMPLATE_IDS.length];
  const tpl = TEMPLATE_BY_ID[tplId];
  const structure = tpl.members.includes('partner') ? 'couple' : 'single';
  beginNewGame({ identity: 'lord', structure, spouse: '伴侣', templateId: tplId }, false, { mode: 'daily', keepMeta: true, templateId: tplId, date });
  state.queueSeed = seed; _ctxCache = null;
  applyRecommended();
  state.Mmax = budgetBase(); state.M = state.Mmax; state.S = state.effects.smax;
  updateHUD();
  toast(`📅 每日挑战 · ${tpl.icon} ${tpl.name}`, 2800);
}
function startEndlessRun() {
  if (state.phase === 'night') { toast('夜班进行中，先结束当前夜班'); return; }
  const saved = getSavedGame(activeSlot);
  if (saved) continueFromSave(activeSlot);
  else beginNewGame({ identity: 'lord', structure: 'couple', spouse: '伴侣', templateId: 'default' }, false, { mode: 'normal' });
  state.mode = 'endless';
  state.screen = 'game'; showScreen('game');
  state.endless = { ...(state.endless || {}), active: true, night: 0, bp: 90, failed: false, best: Math.max(0, state.endless?.best || 0) };
  state.nightNo = 0; state.phase = 'layout'; state.night = null; state.settle = null; state.active = null;
  state.H = 10; state.B = 90; state.Mmax = budgetBase(); state.M = state.Mmax;
  state.queueSeed = freshQueueSeed(); _ctxCache = null;
  state.stats = { ...freshStats(), endless: true };
  computeDerived(); state.S = state.effects.smax;
  placeActorsHome(true); commitAll(); renderAllBuildUI(); updateActorBadges(); renderRoomChipsStatic(); projectLabels(); updateEventCard(); updateHUD();
  toast('♾ 无尽夜班开始：血压跨夜继承，每 5 夜大事件', 3200);
  sfx('faceUp');
}

function initFormalUI() {
  if (QA_MODE) {
    const qb = document.createElement('button');
    qb.id = 'qa-end-night'; qb.type = 'button'; qb.textContent = 'QA 结算当前夜';
    qb.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;padding:6px 10px;font-size:11px;background:#7a2c2c;color:#fff;border:1px solid #ff9a9a;border-radius:8px';
    qb.addEventListener('click', () => { if (state.phase === 'night' && state.night) { state.night.resolvedCount = state.night.queue.length; endNight(); } else if (state.phase === 'settle') { endNight; } });
    document.body.appendChild(qb);
  }
  $('btn-home-slots')?.addEventListener('click', () => openMetaModal('slots-modal'));
  $('btn-home-achievements')?.addEventListener('click', () => openMetaModal('achievements-modal'));
  $('btn-home-collection')?.addEventListener('click', () => openMetaModal('collection-modal'));
  $('btn-home-settings')?.addEventListener('click', () => openMetaModal('settings-modal'));
  $('btn-achievements-menu')?.addEventListener('click', () => openMetaModal('achievements-modal'));
  $('btn-collection-menu')?.addEventListener('click', () => openMetaModal('collection-modal'));
  $('btn-settings-menu')?.addEventListener('click', () => openMetaModal('settings-modal'));
  $('btn-home-daily')?.addEventListener('click', startDailyChallenge);
  $('btn-home-endless')?.addEventListener('click', startEndlessRun);
  $('btn-share')?.addEventListener('click', openShareModal);
  $('btn-slots-export')?.addEventListener('click', exportAllSlots);

  document.addEventListener('click', (e) => {
    const cl = e.target.closest && e.target.closest('[data-close-meta]');
    if (cl) { closeMetaModal(cl.dataset.closeMeta); return; }
    if (e.target.matches && e.target.matches('.modal')) {
      if (e.target.id === 'shop-modal') { leaveShopToHome(); return; }
      if (e.target.id === 'slots-modal' || e.target.id === 'achievements-modal' || e.target.id === 'collection-modal' || e.target.id === 'settings-modal' || e.target.id === 'share-modal') { e.target.classList.add('hidden'); }
    }
    const cont = e.target.closest && e.target.closest('[data-slot-continue]');
    if (cont) { closeMetaModal('slots-modal'); continueFromSave(Number(cont.dataset.slotContinue)); return; }
    const foc = e.target.closest && e.target.closest('[data-slot-focus]');
    if (foc) { setActiveSlot(Number(foc.dataset.slotFocus)); renderSlotsModal(); toast(`当前存档：${activeSlot}`, 1600); return; }
    const nw = e.target.closest && e.target.closest('[data-slot-new]');
    if (nw) {
      const slot = Number(nw.dataset.slotNew);
      if (getSavedGame(slot) && !window.confirm(`存档 ${slot} 已有进度，确定用新家庭覆盖吗？`)) return;
      setActiveSlot(slot); closeMetaModal('slots-modal'); openSetup();
      return;
    }
    const del = e.target.closest && e.target.closest('[data-slot-delete]');
    if (del) {
      const slot = Number(del.dataset.slotDelete);
      if (!window.confirm(`确定删除存档 ${slot}？此操作不可撤销`)) return;
      try { localStorage.removeItem(slotKey(slot)); } catch (err) { /* ignore */ }
      if (slot === activeSlot) { resetMetaForNewSlot(); resetGameState(); setHouseTier(1); rebuildHouseVisual(1); carMesh.visible = false; showScreen('home'); }
      renderSlotsModal(); updateHomeContinue(); toast(`🗑 已删除存档 ${slot}`, 2000); return;
    }
    const stab = e.target.closest && e.target.closest('[data-shop-tab]');
    if (stab) { state.shopFilter = stab.dataset.shopTab; renderShopModal(); return; }
    const sbuy = e.target.closest && e.target.closest('[data-shop-buy]');
    if (sbuy) { buyShopItem(sbuy.dataset.shopBuy); return; }
    const scarry = e.target.closest && e.target.closest('[data-shop-carry]');
    if (scarry) { toggleCarryItem(scarry.dataset.shopCarry); return; }
    const qset = e.target.closest && e.target.closest('[data-setting-quality]');
    if (qset) { state.settings.quality = qset.dataset.settingQuality; applySettingsToRuntime(); mergeMetaOnly(); renderSettingsModal(); toast(`画质：${state.settings.quality}`, 1600); return; }
    const uset = e.target.closest && e.target.closest('[data-setting-uncanny]');
    if (uset) { state.settings.uncanny = uset.dataset.settingUncanny; applySettingsToRuntime(); mergeMetaOnly(); computeHotAndAudio(); updateHUD(); renderSettingsModal(); return; }
    const sact = e.target.closest && e.target.closest('[data-settings-action]');
    if (sact) {
      const a = sact.dataset.settingsAction;
      if (a === 'slots') openMetaModal('slots-modal');
      else if (a === 'export') exportAllSlots();
      else if (a === 'import') $('settings-import-file')?.click();
      return;
    }
  });
  $('settings-body')?.addEventListener('change', (e) => {
    const el = e.target.closest && e.target.closest('[data-setting]');
    if (el) handleSettingChange(el);
  });
  $('settings-import-file')?.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    f.text().then(importAllSlots).catch(() => toast('❌ 读取文件失败', 2200));
    e.target.value = '';
  });
}

function bindEvents() {
  window.addEventListener('resize', () => { resize(); updateDockMetrics(); });
  $('btn-rooms').addEventListener('click', () => openRoomModal('living'));
  $('btn-sleep').addEventListener('click', openSleepModal);
  $('btn-sleep-close').addEventListener('click', closeSleepModal);
  $('sleep-modal').addEventListener('click', (e) => { if (e.target === $('sleep-modal')) closeSleepModal(); });
  $('sleep-body').addEventListener('click', (e) => {
    const b = e.target.closest('.sm-btn'); if (!b || b.disabled) return;
    setSleepPlan(b.dataset.sleepMember, b.dataset.sleepBed);
  });
  $('btn-sleep-auto').addEventListener('click', autoSleepPlan);
  $('btn-recommend').addEventListener('click', applyRecommended);
  $('btn-family').addEventListener('click', openFamilyModal);
  $('btn-family-close').addEventListener('click', closeFamilyModal);
  $('btn-qa').addEventListener('click', openQAModal);
  $('btn-qa-close').addEventListener('click', closeQAModal);
  $('btn-preview-exit').addEventListener('click', () => exitAssetPreview(false));
  $('btn-home-new').addEventListener('click', () => {
    const sv = getSavedGame(activeSlot);
    if (sv && !window.confirm(`存档 ${activeSlot} 已有进度，开始新游戏会覆盖它。继续？`)) return;
    openSetup();
  });
  $('btn-home-continue').addEventListener('click', () => continueFromSave(activeSlot));
  $('btn-home-tutorial').addEventListener('click', () => {
    if (getSavedGame()) { continueFromSave(); startTutorialNight(); }
    else beginNewGame({ identity: 'lord', structure: 'single', spouse: '伴侣', templateId: 'default' }, true);
  });
  $('btn-home-layouts').addEventListener('click', openLayoutModal);
  $('btn-layouts').addEventListener('click', openLayoutModal);
  $('btn-layout-close').addEventListener('click', closeLayoutModal);
  $('layout-modal').addEventListener('click', (e) => {
    if (e.target === $('layout-modal') || e.target.closest('[data-layout-close]')) closeLayoutModal();
  });
  $('btn-home-help').addEventListener('click', () => openHelp());
  $('btn-home-reset').addEventListener('click', resetSaveFromHome);
  $('btn-setup-cancel').addEventListener('click', cancelSetup);
  $('btn-setup-prev').addEventListener('click', setupPrev);
  $('btn-setup-next').addEventListener('click', setupNext);
  $('setup-screen').addEventListener('click', (e) => {
    const mem = e.target.closest('[data-setup-member]');
    if (mem) { setupPick('member', mem.dataset.setupMember); return; }
    const pick = e.target.closest('[data-setup-pick]');
    if (pick) { setupPick(pick.dataset.setupPick, pick.dataset.val); return; }
    const fin = e.target.closest('[data-setup-finish]');
    if (fin) { beginNewGame(setupDraft(), fin.dataset.setupFinish === 'tutorial'); }
  });
  $('btn-home-back').addEventListener('click', () => { closeMoreMenu(); goHomeFromGame(); });
  $('btn-quick-home')?.addEventListener('click', quickHome);
  $('btn-replay-tutorial').addEventListener('click', () => { closeMoreMenu(); startTutorialNight(); });
  $('btn-settle-shop')?.addEventListener('click', openShopFromSettle);
  $('btn-shop-leave')?.addEventListener('click', leaveShopToHome);
  $('qa-modal').addEventListener('click', (e) => {
    if (e.target === $('qa-modal')) { closeQAModal(); return; }
    const tab = e.target.closest('[data-qa-tab]');
    if (tab) { state.qa.tab = tab.dataset.qaTab; renderQAModal(); sfx('click'); return; }
    const flt = e.target.closest('[data-qa-filter]');
    if (flt) { state.qa.filter = flt.dataset.qaFilter; renderQAEvents(); sfx('click'); return; }
    const play = e.target.closest('[data-qa-play]');
    if (play) { startAssetPreview(play.dataset.qaPlay); return; }
    const place = e.target.closest('[data-qa-place]');
    if (place) {
      closeQAModal();
      openDock();
      startPlacement(place.dataset.qaPlace);
      toast('🪑 验收摆放：拖动 / 旋转查看该家具，Esc 取消返回', 2600);
      return;
    }
    const fish = e.target.closest('[data-qa-fish]');
    if (fish) {
      closeQAModal();
      openDock();
      startPlacement('fishTank');
      toast('🐟 已进入鱼缸摆放：放到客厅即可查看金鱼，Esc 取消返回', 2600);
      return;
    }
    const style = e.target.closest('[data-qa-style]');
    if (style) { applyParentStyle(style.dataset.qaStyle); closeQAModal(); return; }
    const member = e.target.closest('[data-qa-member]');
    if (member) {
      const tpl = qaTemplateFor(member.dataset.qaMember);
      closeQAModal();
      applyFamilyTemplate(tpl.id);
      return;
    }
    const act = e.target.closest('[data-qa-action]');
    if (act) {
      const a = act.dataset.qaAction;
      if (a === 'scene-home') { closeQAModal(); resetCameraHome(); toast('⌂ 已回到全屋视角', 1800); }
      else if (a === 'recommend') { closeQAModal(); applyRecommended(); }
      else if (a === 'showcase') showcaseAllCast();
    }
  });
  $('family-modal').addEventListener('click', (e) => {
    if (e.target === $('family-modal')) { closeFamilyModal(); return; }
    const ex = e.target.closest('[data-expand-member]');
    if (ex) { expandFamilyMember(ex.dataset.expandMember); return; }
    const mem = e.target.closest('[data-family-member]');
    if (mem) { toggleFamilyMember(mem.dataset.familyMember); return; }
    if (e.target.closest('[data-family-clear]')) { applyFamilyRoster(['parent']); return; }
    const tpl = e.target.closest('[data-template]');
    if (tpl) { applyFamilyTemplate(tpl.dataset.template); return; }
    const ps = e.target.closest('[data-parent-style]');
    if (ps) { applyParentStyle(ps.dataset.parentStyle); }
  });
  $('btn-undo').addEventListener('click', undoLast);
  $('btn-soft').addEventListener('click', toggleSoft);
  $('btn-wasd').addEventListener('click', toggleWasd);
  $('btn-start').addEventListener('click', startNight);
  $('btn-more').addEventListener('click', (e) => { e.stopPropagation(); toggleMoreMenu(); });
  document.addEventListener('click', (e) => {
    if (!(e.target.closest && (e.target.closest('#more-menu') || e.target.closest('#btn-more')))) closeMoreMenu();
  });
  $('btn-furniture').addEventListener('click', toggleDock);
  $('preview-summary').addEventListener('click', () => {
    const bar = $('preview-bar'); if (!bar) return;
    const ex = bar.classList.toggle('expanded');
    $('preview-toggle-label').textContent = ex ? '收起 ▴' : '详情 ▾';
    updateDockMetrics();
    sfx('click');
  });
  let resetArmed = false, resetTimer = 0;
  $('btn-reset').addEventListener('click', () => {
    const b = $('btn-reset');
    if (resetArmed) {
      resetArmed = false; clearTimeout(resetTimer); b.classList.remove('danger-armed'); b.textContent = '↺ 重置切片';
      closeMoreMenu(); resetSlice();
    } else {
      resetArmed = true; b.classList.add('danger-armed'); b.textContent = '↺ 再点一次确认重置';
      toast('再次点击「重置」将恢复默认布局 / 4 件库存 / 指标', 2200);
      resetTimer = setTimeout(() => { resetArmed = false; b.classList.remove('danger-armed'); b.textContent = '↺ 重置切片'; }, 2600);
    }
  });
  $('btn-mute').addEventListener('click', () => { try { window.AudioDirector?.toggleMute(); } catch (e) { /* ignore */ } updateMuteBtn(); });
  $('btn-help').addEventListener('click', () => { closeMoreMenu(); openHelp(); });
  $('btn-help-close').addEventListener('click', closeHelp);
  $('help-modal').addEventListener('click', (e) => { if (e.target === $('help-modal')) closeHelp(); });
  // dock tabs
  $('dock-tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab'); if (!t) return;
    state.dockFilter = t.dataset.filter;
    renderDockTabs(); renderItemList(); sfx('click');
  });
  // item list
  $('item-list').addEventListener('click', (e) => {
    const c = e.target.closest('.item-card'); if (!c) return;
    if (state.phase !== 'layout') return;
    startPlacement(c.dataset.item, { fresh: true });
    sfx('select');
  });
  $('btn-rot-left').addEventListener('click', () => { rotateGhost(-1); sfx('click'); });
  $('btn-rot-right').addEventListener('click', () => { rotateGhost(1); sfx('click'); });
  $('btn-confirm-place').addEventListener('click', commitPlacement);
  $('btn-stow').addEventListener('click', stowPlacing);
  $('btn-cancel-place').addEventListener('click', () => cancelPlacement(false));
  // camera buttons
  $('btn-zoom-out').addEventListener('click', () => { cam.home.dist = clamp(cam.home.dist * 1.12, 6.8, 18.5); sfx('click'); });
  $('btn-zoom-in').addEventListener('click', () => { cam.home.dist = clamp(cam.home.dist * .89, 6.8, 18.5); sfx('click'); });
  $('btn-cam-home').addEventListener('click', () => { resetCameraHome(); toast('⌂ 已回到全屋视角'); sfx('click'); });
  // event card
  $('btn-go').addEventListener('click', (e) => { e.stopPropagation(); goToEvent(); });
  $('event-card').addEventListener('click', (e) => {
    if (e.target.closest('#btn-go')) return;
    goToEvent();
  });
  $('event-bubble').addEventListener('click', (e) => { e.stopPropagation(); goToEvent(); });
  // action panel
  $('btn-leave').addEventListener('click', () => closeActionPanel(true));
  $('action-grid').addEventListener('click', (e) => {
    const c = e.target.closest('.action-card'); if (!c) return;
    doAction(c.dataset.action);
  });
  // room modal
  $('btn-room-close').addEventListener('click', () => { closeRoomModal(); renderPreview(); sfx('click'); });
  $('room-modal').addEventListener('click', (e) => { if (e.target === $('room-modal')) { closeRoomModal(); renderPreview(); } });
  $('room-list').addEventListener('click', (e) => {
    const c = e.target.closest('.room-opt'); if (!c || c.disabled) return;
    const rid = c.dataset.room;
    if (!ROOM_BY_ID[rid] || ROOM_BY_ID[rid].editable === false) return;
    state.roomModal.room = rid; state.roomModal.pendingUse = state.roomUses[rid];
    renderRoomModal(); renderPreview(); renderRoomChipsStatic(); updateHUD(); sfx('click');
  });
  $('room-detail').addEventListener('click', (e) => {
    const c = e.target.closest('.use-opt'); if (!c) return;
    state.roomModal.pendingUse = c.dataset.use;
    renderRoomModal(); renderPreview(); updateHUD(); sfx('click');
  });
  $('btn-room-apply').addEventListener('click', applyRoomUseChange);
  // settle modal
  $('btn-redecorate').addEventListener('click', goRedecorate);
  // keyboard
  window.addEventListener('keydown', (e) => {
    const k = (e.key || '').toLowerCase();
    if (e.key === 'Escape') {
      if (state.screen === 'setup') { cancelSetup(); return; }
      const metaModals = ['slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal'];
      const openMeta = metaModals.find(id => { const el = $(id); return el && !el.classList.contains('hidden'); });
      if (openMeta) { if (openMeta === 'shop-modal') leaveShopToHome(); else closeMetaModal(openMeta); return; }
      if (!$('layout-modal').classList.contains('hidden')) closeLayoutModal();
      else if (!$('help-modal').classList.contains('hidden')) closeHelp();
      else if (!$('qa-modal').classList.contains('hidden')) closeQAModal();
      else if (!$('family-modal').classList.contains('hidden')) closeFamilyModal();
      else if (!$('sleep-modal').classList.contains('hidden')) closeSleepModal();
      else if (state.roomModal.open) closeRoomModal();
      else if (!$('more-menu').classList.contains('hidden')) closeMoreMenu();
      else if (state.placing) cancelPlacement(false);
      else if (state.panelOpen) closeActionPanel(true);
      return;
    }
    if (state.placing && (k === 'r' || k === 'e')) { rotateGhost(e.shiftKey && k === 'r' ? -1 : 1); return; }
    if (state.placing && k === 'q') { rotateGhost(-1); return; }
    if (state.placing && e.key === 'Enter') { commitPlacement(); return; }
    const dir = moveDirOfKey(k);
    if (dir && state.wasd && state.phase === 'night' && !state.panelOpen && !anyOverlayOpen()) {
      if (state.active && state.active.pendingInteract) return;
      state.keys[dir] = true;
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    const dir = moveDirOfKey((e.key || '').toLowerCase());
    if (state.keys) { delete state.keys[dir || (e.key || '').toLowerCase()]; }
  });
  window.addEventListener('blur', () => { state.keys = {}; });
}

/* ================= 动画主循环 ================= */
let lastT = performance.now();
let fpsAcc = 0, fpsFrames = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  const t = now / 1000;
  fpsAcc += dt; fpsFrames++;
  if (fpsAcc >= .5) {
    fpsNow = fpsFrames / fpsAcc; fpsAcc = 0; fpsFrames = 0;
    const f = $('chip-fps'); if (f) f.textContent = `FPS ${Math.round(fpsNow)}`;
  }
  if ((state.screen === 'home' || state.screen === 'setup') && state.settings.autoRotate !== false) cam.theta += dt * .045;
  updateAtmosphere(dt, t);
  updateCamera(dt);
  updateActors(dt, t);
  updateEventRuntime(dt);
  if (state.phase === 'night' && state.hot && !state.panelOpen) {
    state.hotIdle = (state.hotIdle || 0) + dt;
    if (state.hotIdle >= 10 && !state.achievements.not_human) checkAchievements();
  } else if (state.phase !== 'night') state.hotIdle = 0;
  projectLabels();
  renderer.render(scene, camera);
}

function boot() {
  setupCameraControls();
  initWorldLabels();
  initTips();
  bindEvents();
  initFormalUI();
  initSlots();
  applySettingsToRuntime();
  if (typeof ResizeObserver !== 'undefined') {
    try { new ResizeObserver(() => updateDockMetrics()).observe($('build-dock')); } catch (e) { /* ignore */ }
  }
  resize();
  resetCameraHome(true);
  computeDerived();
  state.S = state.effects.smax;
  state.M = budgetBase(); state.Mmax = budgetBase();
  syncFurnitureMeshes();
  syncRoomColors();
  placeActorsHome(true);
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.nightMix = 0;
  document.body.classList.remove('dock-open', 'panel-open');
  syncAudioScene();
  updateHUD();
  renderAllBuildUI();
  renderRoomChipsStatic();
  updateActorBadges();
  projectLabels();
  updateDockMetrics();
  updateFurnitureFab();
  showScreen('home');
  updateHomeContinue();
  window.addEventListener('beforeunload', () => { try { saveProgress(); } catch (e) { /* ignore */ } });
  window.addEventListener('pagehide', () => { try { saveProgress(); } catch (e) { /* ignore */ } });
  lastT = performance.now();
  requestAnimationFrame(animate);
  requestAnimationFrame(() => {
    setTimeout(() => { $('loading-cover').classList.add('done'); }, 220);
  });
  // 调试钩子（仅本地验收用，不参与游戏逻辑）
  window.__p2b = { state, actors, startNight, spawnNextEvent, endNight, resetSlice, applyRecommended, openRoomModal, startPlacement, commitPlacement, rotateGhost, goToEvent, openActionPanel, doAction, renderActionPanel, evaluateLayout, queueFor, computeDerived, computeSleepInfo, putHumansToSleep, setSleepPlan, movePlayerByClick, toggleDock, toggleWasd, applyFamilyTemplate, applyParentStyle, openFamilyModal, renderFamilyModal, expandFamilyMember }; 
}
boot();


