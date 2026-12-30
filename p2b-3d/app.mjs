import * as THREE from 'three';
import {
  FOOTPRINT, ROOMS, ROOM_BY_ID, USES, EDITABLE_USES, FURNITURE, FURNITURE_BY_ID,
  DEFAULT_LAYOUT, RECOMMENDED_LAYOUT, DEFAULT_ROOM_USES, ACTIONS, ACTION_BY_ID, EVENTS,
  snapCoord, normDeg, validatePlacement, layoutConnected, evaluateLayout, hBonusForEvent,
  buildNightQueue, effectiveEventInfo, computeActionOutcome, GAIN_COEF, TIME_COEF,
  buildNavGrid, findGridPath, findNearbyWalkable, cellWalkableAt, worldToCellIndex,
  faceKeyForE, overallFaceKey, scoreStats, BASE_BUDGET, GRID, NAV_PAD,
} from './core.mjs';
import {
  buildHouse, buildParent, buildChild, buildElder, buildDog, buildFurniture, buildEventProps,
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

const state = {
  phase: 'layout', // layout | night | settle
  layout: cloneLayout(DEFAULT_LAYOUT),
  roomUses: cloneUses(DEFAULT_ROOM_USES),
  effects: null,
  grid: null,
  useChangeLeft: 1,
  undoStack: [],
  H: 10, B: 90, S: 510, M: BASE_BUDGET, Mmax: BASE_BUDGET,
  members: { parent: { E: 50 }, child: { E: 50 }, elder: { E: 50 }, dog: { E: 50 } },
  dockFilter: 'all',
  placing: null, // { itemId, x, z, rot, valid, reason, originLayout, wasPlaced }
  roomModal: { open: false, room: 'living', pendingUse: 'living' },
  panelOpen: false,
  active: null,
  night: null,
  settle: null,
  uncanny: 'standard',
  hot: false, hotTarget: 0, hotSmooth: 0, threatReason: '',
  stats: { layoutEdits: 0, layoutEditsBeforeStart: 0, layoutEditsAfterStart: 0, useChanges: 0, undoUsed: 0, pickups: 0, interactions: 0, timeouts: 0, firstNightDone: false },
  toastTimer: 0,
  nightNo: 0,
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

/* ===== 静态房屋 ===== */
const house = buildHouse(THREE);
scene.add(house.group);
const roomFloorMats = house.roomFloors;
const roomBorderMats = house.roomBorders;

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
// 事件道具
const props = buildEventProps(THREE);
props.group.visible = true; scene.add(props.group);
props.cold.visible = false; props.papers.visible = false; props.dim.visible = false;
const photo = house.photo;
const basePhotoTexture = photo.baseTexture;
photo.extra.visible = false;

/* ===== 角色 ===== */
const actors = {};
function makeActor(id, name, model, opts) {
  const root = model(THREE);
  root.name = 'actor-' + id;
  scene.add(root);
  const isDog = id === 'dog';
  const actor = {
    id, name, root, parts: root.userData, isDog, x: 0, z: 1, yaw: .4,
    path: [], speed: opts.speed, onArrive: null, walkPhase: Math.random() * 6,
    gesture: 0, baseYaw: .4, eventAnim: false, faceFocus: null,
    home: opts.home,
  };
  root.position.set(actor.x, 0, actor.z);
  root.rotation.y = actor.yaw;
  actors[id] = actor;
  return actor;
}
makeActor('parent', '你（家长）', buildParent, { speed: 2.7, home: () => findNearbyWalkable(state.grid, -2.6, 1.15, [[0, 0], [.5, .5], [-.5, .5]], 3) });
makeActor('child', '孩子', buildChild, { speed: 2.5, home: () => findNearbyWalkable(state.grid, .9, -.9, [[0, 0], [.5, .5], [-.5, .5], [-1.2, .2]], 3) });
makeActor('elder', '奶奶', buildElder, { speed: 1.75, home: () => findNearbyWalkable(state.grid, -2.9, -.9, [[0, 0], [.5, .5], [-.5, .5]], 3) });
makeActor('dog', '柴犬', buildDog, { speed: 3.1, home: () => dogHomeSpot() });
const parentActor = actors.parent;

function faceDir(actor, tx, tz) { actor.yaw = Math.atan2(tx - actor.x, tz - actor.z); }
function snapActor(actor, x, z) { actor.x = x; actor.z = z; actor.path = []; actor.root.position.set(x, 0, z); }
function moveActorTo(actor, tx, tz, cb) {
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
    a.eventAnim = false; a.faceFocus = null;
    if (snap) {
      const h = a.home();
      const y = a.baseYaw;
      snapActor(a, h.x, h.z);
      a.yaw = y + (id === 'dog' ? -.5 : id === 'elder' ? -.1 : 0);
      a.root.rotation.y = a.yaw;
    }
  }
}

/* ===== 相机控制（不依赖 OrbitControls） ===== */
let drag = null;
function setupCameraControls() {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    drag = { btn: e.button, shift: e.shiftKey, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: 0, t: performance.now() };
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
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
    const moved = drag.moved, dur = performance.now() - drag.t;
    const d = drag; drag = null;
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
    // 点已摆家具进入移动
    setRayFromEvent(e);
    const hits = raycaster.intersectObjects(Object.values(furnitureMeshes).filter(m => m.visible), true);
    for (const h of hits) {
      let o = h.object, id = null;
      while (o) { if (o.userData && o.userData.itemId) { id = o.userData.itemId; break; } o = o.parent; }
      if (id) { startPlacement(id, { fresh: false }); return; }
    }
  }
}
function resetCameraHome(snap = false) {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  cam.home.tx = 0; cam.home.ty = .42; cam.home.tz = .15;
  if (aspect < .95) { cam.home.theta = .5; cam.home.phi = .8; cam.home.dist = 25.2; cam.home.tx = .35; cam.home.tz = .05; }
  else if (aspect < 1.3) { cam.home.theta = .54; cam.home.phi = .72; cam.home.dist = 16.4; }
  else { cam.home.theta = .58; cam.home.phi = .64; cam.home.dist = 12.8; }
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
  state.effects = evaluateLayout(state.layout, state.roomUses);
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
  return evaluateLayout(livePreviewLayout(), livePreviewUses());
}
function queueFor(uses, effects) {
  const raw = buildNightQueue(uses);
  return raw.map((q) => {
    const def = EVENTS[q.eventId];
    const roomId = def.id === 'wild_photo' ? 'living' : q.roomId;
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
}
function startPlacement(itemId, { fresh = true } = {}) {
  if (state.phase !== 'layout') return;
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
  // 从当前有效布局中移除该件（避免自碰撞 / 便于比较）
  state.layout[itemId] = { placed: false, x: -9, z: -9, rot: 0 };
  state.placing = { itemId, x: snapCoord(x), z: snapCoord(z), rot: normDeg(rot), valid: false, reason: '', originLayout, originWasPlaced };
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
    new THREE.PlaneGeometry(def.footprint[0] + .16, def.footprint[1] + .16),
    new THREE.MeshBasicMaterial({ color: 0x67e8a5, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }),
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
  ghostPad.position.set(pl.x, .045, pl.z);
  ghostPad.rotation.z = (pl.rot || 0) * Math.PI / 180;
  ghostPad.material.color.setHex(col);
  // 状态
  const st = $('pc-status');
  if (st) {
    if (!pl.valid) { st.innerHTML = `<span style="color:#ffadad">✗ ${pl.reason || '此处不可放置'}</span>`; }
    else if (!pl.active) { st.innerHTML = `<span style="color:#ffe1a1">⚠ 可放置 · 但未适配「${USES[state.roomUses[pl.roomId]].name}」不生效</span>`; }
    else { st.innerHTML = `<span style="color:#9df5c4">✓ 可放置 · 生效于「${USES[state.roomUses[pl.roomId]].name}」</span>`; }
  }
  const bc = $('btn-confirm-place'); if (bc) bc.disabled = !pl.valid;
  const pcName = $('pc-item-name');
  if (pcName) pcName.textContent = `${def.icon} ${def.name} · ${pl.x.toFixed(1)}, ${pl.z.toFixed(1)} · ${pl.rot}°`;
}
function tryMoveGhost(wx, wz) {
  const pl = state.placing; if (!pl) return;
  pl.x = clamp(snapCoord(wx), -5.4, 5.4);
  pl.z = clamp(snapCoord(wz), -3.0, 3.0);
  updateGhostValidity();
  updateGhostVisual();
  updatePlacementUI();
  renderPreview();
  updateHUD();
  projectLabels();
  sfx('click');
}
function rotateGhost(dir) {
  const pl = state.placing; if (!pl) return;
  pl.rot = normDeg(pl.rot + dir * 45);
  updateGhostValidity();
  // 旋转后若越界/重叠，尝试就近平移一格
  if (!pl.valid) {
    const def = FURNITURE_BY_ID[pl.itemId];
    const tries = [[.5, 0], [-.5, 0], [0, .5], [0, -.5], [.5, .5], [-.5, .5], [.5, -.5], [-.5, -.5], [1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dz] of tries) {
      const v = checkPlacement(def, pl.x + dx, pl.z + dz, pl.rot, pl.itemId);
      if (v.valid) { pl.x += dx; pl.z += dz; break; }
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
    state.Mmax = BASE_BUDGET;
    state.M = BASE_BUDGET;
    state.Mmax = BASE_BUDGET;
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
  const rid = EDITABLE_USES.includes(roomId) ? roomId : 'living';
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
}
let toastSeq = 0;
function toast(msg, ms = 2700) {
  const el = $('toast'); if (!el) return;
  el.innerHTML = msg;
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
  b.textContent = muted ? '🔇' : '🔊';
  b.title = muted ? '音乐已静音（点击恢复）' : '音乐开启（点击静音）';
}

/* ================= HUD / 状态条 ================= */
const TAG_NAMES = { living: '客厅事件', emotion: '情绪类', family: '家庭活动', night: '夜间事件', study: '学习类', food: '食材类', chores: '家务类', health: '健康类', pet: '宠物类', wild: '离谱事件', winter: '冬季事件' };
function hBonusesText(eff) {
  const parts = [];
  for (const [tag, v] of Object.entries(eff.hBonus || {})) if (v) parts.push(`${TAG_NAMES[tag] || tag} +${v}（${(eff.hBonusSource[tag] || []).join('/')}）`);
  return parts;
}
function updateHUD() {
  const layoutPhase = state.phase === 'layout';
  const eff = layoutPhase && (state.placing || state.roomModal.open) ? previewEffects() : (state.effects || evaluateLayout(state.layout, state.roomUses));
  const sMax = eff.smax;
  // H
  $('val-h').textContent = signed(Math.round(state.H));
  $('bar-h').style.width = `${clamp((state.H + 100) / 200 * 100, 0, 100)}%`;
  const hb = hBonusesText(eff);
  $('note-h').textContent = hb.length ? `正向加成：${hb.slice(0, 1).join('')}${hb.length > 1 ? ` 等 ${hb.length} 项` : ''}` : 'H −100 ~ +100 · 无家具加成';
  // S
  const sVal = layoutPhase ? sMax : Math.max(0, Math.round(state.S));
  $('val-s').textContent = fmtS(sVal);
  $('den-s').textContent = `/${sMax}`;
  $('bar-s').style.width = `${clamp(sVal / Math.max(1, sMax) * 100, 0, 100)}%`;
  $('note-s').textContent = layoutPhase
    ? (eff.smaxBonus ? `基础 480 + ${eff.smaxBonus}（${eff.smaxSource}）` : '基础 480 · 库存助眠枕可 +60')
    : `本夜已睡 ${Math.max(0, sMax - sVal)} / ${sMax} min`;
  // B
  const B = Math.round(state.B);
  $('val-b').textContent = B;
  $('bar-b').style.width = `${clamp(B / 150 * 100, 0, 100)}%`;
  $('note-b').textContent = B >= 150 ? '💥 爆炸！住院重开红线' : B >= 130 ? '三档（130–150）危险！' : B >= 110 ? '二档（110–130）· 注意' : `一档（≤110）· 正常 80–120`;
  const sb = $('stat-b');
  sb.classList.toggle('warn', B >= 110 && B < 130);
  sb.classList.toggle('dead', B >= 130);
  // M
  const Mmax = state.Mmax || BASE_BUDGET;
  const Mv = layoutPhase ? Mmax : Math.max(0, Math.round(state.M));
  $('val-m').textContent = Mv;
  $('den-m').textContent = `/${Mmax}`;
  $('bar-m').style.width = `${clamp(Mv / Mmax * 100, 0, 100)}%`;
  $('note-m').textContent = layoutPhase ? `本夜预算 ¥${Mmax} · 起始` : `已花 ¥${Mmax - Mv}`;
  $('stat-m').classList.toggle('warn', !layoutPhase && Mv <= 20);
  // stats counts
  const items = Object.values(eff.items);
  const stock = items.filter(i => !i.placed).length;
  const active = items.filter(i => i.active).length;
  const placedWrong = items.filter(i => i.placed && !i.active).length;
  const usesForChip = layoutPhase && state.roomModal.open ? livePreviewUses() : state.roomUses;
  const queue = state.phase === 'night' && state.night ? state.night.queue : queueFor(usesForChip, eff);
  $('chip-layout').textContent = `生效 ${active}/16 · 库存 ${stock}` + (placedWrong ? ` · 放错 ${placedWrong}` : '');
  $('chip-layout').classList.toggle('good', active >= 9 && placedWrong === 0);
  $('chip-layout').classList.toggle('bad', placedWrong > 0);
  const totalEv = queue.length || 5;
  let doneEv = 0, processedEv = 0;
  if (state.phase === 'night' && state.night) {
    processedEv = state.night.resolvedCount;
    $('chip-events').textContent = `本夜事件 ${processedEv}/${totalEv} 已处理`;
  } else if (state.phase === 'settle' && state.settle) {
    $('chip-events').textContent = `本夜事件 ${state.settle.records.length} 件已结算`;
  } else {
    const titles = queue.map(q => `${q.def.icon}${q.def.title} Lv${q.info.lv}`).join(' · ');
    $('chip-events').textContent = `本夜事件 ${totalEv} 件：${titles}`;
    $('chip-events').title = titles;
  }
  const hotChip = $('chip-hot');
  hotChip.classList.toggle('hidden', !state.hot);
  hotChip.textContent = state.hot ? `高压 · 伪人态（${state.threatReason || '威胁'}）` : '高压 · 伪人态';
  // phase
  if (layoutPhase) $('chip-phase').textContent = `布置阶段 · 22:00 · 免费改用途 ${state.useChangeLeft} 次`;
  else if (state.phase === 'night') $('chip-phase').textContent = `夜班进行中 · 第 ${state.nightNo} 夜 · 已处理 ${processedEv}/${totalEv}`;
  else $('chip-phase').textContent = `天亮结算 · 第 ${state.nightNo} 夜`;
  // buttons
  const bStart = $('btn-start');
  bStart.disabled = state.phase !== 'layout';
  bStart.textContent = state.phase === 'layout' ? '🌙 开始夜班' : state.phase === 'night' ? '🌙 夜班进行中…' : '☀️ 已天亮';
  $('btn-rooms').disabled = state.phase !== 'layout';
  $('btn-recommend').disabled = state.phase !== 'layout';
  $('btn-undo').disabled = state.phase !== 'layout' || !state.undoStack.length;
  $('btn-undo').textContent = `↶ 撤销${state.undoStack.length ? ` (${state.undoStack.length})` : ''}`;
  $('btn-soft').textContent = `伪人强度：${state.uncanny === 'standard' ? '标准' : '柔和'}`;
  $('top-title').textContent = state.phase === 'layout' ? 'H1 一居 · 5 室布置' : state.phase === 'night' ? `H1 一居 · 夜班 · 第 ${state.nightNo} 夜` : 'H1 一居 · 天亮结算';
  document.body.dataset.phase = state.phase === 'night' ? 'night' : state.phase === 'settle' ? 'settle' : 'layout';
  document.body.dataset.hot = state.hot ? 'true' : 'false';
  updateMuteBtn();
}

/* ================= 布置面板 UI ================= */
function countFit(filter) {
  if (filter === 'all') return FURNITURE.length;
  if (filter === 'inventory') return FURNITURE.filter(f => !state.layout[f.id].placed).length;
  return FURNITURE.filter(f => f.fit.includes(filter)).length;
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
  const defs = FURNITURE.filter((def) => {
    if (f === 'all') return true;
    if (f === 'inventory') return !state.layout[def.id].placed;
    return def.fit.includes(f);
  });
  const eff = state.effects || evaluateLayout(state.layout, state.roomUses);
  list.innerHTML = defs.map((def) => {
    const p = state.layout[def.id];
    const info = eff.items[def.id];
    let stateText = '库存中', stateCls = 'stock';
    if (p.placed) {
      if (info.active) { stateText = '已生效'; stateCls = 'ok'; }
      else { stateText = '放错不生效'; stateCls = 'warn'; }
    }
    const selected = state.placing && state.placing.itemId === def.id;
    const cls = `item-card${p.placed ? (info.active ? ' placed-ok' : ' placed-warn') : ''}${selected ? ' selected' : ''}`;
    const effectLine = p.placed && !info.active
      ? `<span class="warn">⚠ ${info.reason || '放错房间不生效'}</span><br>${def.effectText}`
      : def.effectText;
    return `<button type="button" class="${cls}" data-item="${def.id}" title="${p.placed ? '点击重新摆放 / 旋转' : '点击选择后在地板或预览位置摆放'}">
      <div class="ic-top"><span class="ic-icon">${def.icon}</span><div><span class="ic-name">${def.name}</span><span class="ic-sub">${def.pid} · 适配 ${def.fit.map(x => USES[x].name).join(' / ')}</span></div><span class="ic-state ${stateCls}">${stateText}</span></div>
      <div class="ic-effect">${effectLine}</div>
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
  $('preview-chips').innerHTML = html;
  state.prevPreview = keyVal;
  const hint = $('preview-hint');
  if (state.roomModal.open) {
    const rm = state.roomModal;
    hint.innerHTML = `预览中：把「${ROOM_BY_ID[rm.room].name}」改为「${USES[rm.pendingUse].name}」<b>（尚未生效）</b>`;
  } else if (state.placing) {
    const pl = state.placing;
    hint.innerHTML = pl.valid ? `正在摆放「${FURNITURE_BY_ID[pl.itemId].name}」· 点地板移动 · ↺/↻ 旋转 45° · 预览实时更新` : `<span style="color:#ffadad">当前位置不可放置：${pl.reason || '换一处位置'}</span>`;
  } else {
    hint.innerHTML = '摆放 / 旋转 / 改用途会实时更新数值；绿=已生效，橙=放错房间不生效';
  }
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
  const ae = state.effects || evaluateLayout(state.layout, state.roomUses);
  // 左侧房间列表
  $('room-list').innerHTML = ROOMS.map((room) => {
    const isEd = EDITABLE_USES.includes(room.id);
    const cur = USES[state.roomUses[room.id]];
    const pending = room.id === rm.room ? USES[rm.pendingUse] : cur;
    const activeCnt = FURNITURE.filter(f => { const p = state.layout[f.id]; return p.placed && p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1 && ae.items[f.id].active; }).length;
    return `<button type="button" class="room-opt${room.id === rm.room ? ' selected' : ''}" data-room="${room.id}" ${isEd ? '' : 'disabled'}>
      <b>${cur.icon} ${room.name}${isEd ? '' : ' · 固定'}</b>
      <small>当前：${cur.name}${room.id === rm.room ? ` → <span style="color:#ffe1a1">${pending.name}</span>` : ''} · 生效家具 ${activeCnt} 件</small>
      <em>${isEd ? (room.id === rm.room ? '正在编辑' : '点击编辑用途') : '不可切换'}</em>
    </button>`;
  }).join('');
  // 右侧详情
  const room = ROOM_BY_ID[rm.room];
  const useOpts = EDITABLE_USES.map((uid) => {
    const u = USES[uid];
    const isCur = state.roomUses[rm.room] === uid;
    const isPend = rm.pendingUse === uid;
    return `<button type="button" class="use-opt${isCur ? ' current' : ''}${isPend ? ' pending' : ''}" data-use="${uid}">
      <b>${u.icon} ${u.name}<span class="use-tag">${isCur ? '当前' : ''}${isPend ? (isCur ? '' : '待应用') : ''}</span></b>
      <small>${u.desc}</small>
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
    const changed = String(a) !== String(b);
    return `<div>${label}：<span class="${changed ? 'up' : 'muted'}">${a}</span>${changed ? ` → <span class="up">${b}</span>` : ''}</div>`;
  };
  const itemTags = (arr, effItems) => arr.length ? arr.map(d => `<span class="tag${effItems[d.id].active ? ' bonus' : ' wild'}">${effItems[d.id].active ? '✓' : '✗'} ${d.icon}${d.name}</span>`).join('') : '<span class="muted">该房间暂无已摆家具</span>';
  $('room-detail').innerHTML = `
    <div class="rd-section"><h4>STEP 1 · 选择「${room.name}」的新用途（本夜剩余 ${state.useChangeLeft} 次）</h4><div class="use-grid">${useOpts}</div></div>
    <div class="rd-section"><h4>STEP 2 · 变化预览（确认前不会生效）</h4><div class="rd-preview">
      <div>事件池：<span class="${evChanged ? 'up' : 'muted'}">${beforeTitles}</span>${evChanged ? `<br>→ <span class="up">${afterTitles}</span>` : ''}</div>
      <div>生效家具：<span class="${activeNow.length !== activeNext.length ? 'up' : 'muted'}">${activeNow.length} 件</span>${activeNow.length !== activeNext.length ? ` → <span class="up">${activeNext.length} 件</span>` : ''}</div>
      <div class="rd-items">${itemTags(itemsNext, pe.items)}</div>
      <div style="margin-top:5px">${diffLine('睡眠上限', `${sb.smax}min`, `${sa.smax}min`)}</div>
      ${diffLine('事件 Lv / 步数', sb.lvs.join(' · '), sa.lvs.join(' · '))}
      ${diffLine('家务动作减耗', sb.chores, sa.chores)}
      ${diffLine('学习动作减耗', sb.studyMin, sa.studyMin)}
      ${diffLine('正向 H 加成', sb.hb, sa.hb)}
    </div></div>
    <div class="rd-section"><h4>STEP 3 · 确认</h4><div class="rd-preview muted">${rm.pendingUse === state.roomUses[rm.room] ? '请选择一个新的用途。' : (state.useChangeLeft > 0 ? `点击下方「确认修改用途」后立即生效；可撤销恢复，每晚仅 1 次免费改动。` : '本夜免费改动次数已用完，无法应用（可关闭后撤销上一步）。')}</div></div>`;
  $('room-quota').textContent = `本夜剩余改动次数：${state.useChangeLeft}`;
  const btn = $('btn-room-apply');
  btn.disabled = rm.pendingUse === state.roomUses[rm.room] || state.useChangeLeft <= 0;
  btn.textContent = rm.pendingUse === state.roomUses[rm.room] ? '用途未变化' : `确认改为「${USES[rm.pendingUse].name}」`;
}

/* ================= 玩家 / 服务员视野气泡 & 世界标签 ================= */
const ROOM_ANCHORS = {
  master: { x: -4.6, y: 1.86, z: -2.82 },
  second: { x: 0.85, y: 1.82, z: -2.84 },
  kitchen: { x: 4.55, y: 1.78, z: -2.82 },
  living: { x: -1.55, y: 1.22, z: 0.05 },
  balcony: { x: 4.2, y: 1.0, z: 0.75 },
};
const roomChipEls = {};
const actorBadges = {};
const _v = new THREE.Vector3();
function projectToScreen(x, y, z) {
  _v.set(x, y, z).project(camera);
  const w = window.innerWidth, h = window.innerHeight;
  return { x: (_v.x * .5 + .5) * w, y: (-_v.y * .5 + .5) * h, visible: _v.z < 1 && _v.z > -1 };
}
function initWorldLabels() {
  const rc = $('room-chips');
  rc.innerHTML = '';
  for (const room of ROOMS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'room-chip'; b.dataset.room = room.id;
    b.addEventListener('click', (e) => { e.stopPropagation(); if (state.phase === 'layout') openRoomModal(room.id); });
    rc.appendChild(b);
    roomChipEls[room.id] = b;
  }
  const ab = $('actor-badges');
  ab.innerHTML = '';
  const badgeDefs = [
    { id: 'parent', face: false }, { id: 'child', face: true }, { id: 'elder', face: true }, { id: 'dog', face: true },
  ];
  for (const bd of badgeDefs) {
    const el = document.createElement('div');
    el.className = `actor-badge${bd.face ? '' : ' parent'}`; el.dataset.actor = bd.id;
    ab.appendChild(el);
    actorBadges[bd.id] = el;
  }
  $('event-bubble').addEventListener('click', (e) => { e.stopPropagation(); goToEvent(); });
}
function renderRoomChipsStatic() {
  const eff = state.effects || evaluateLayout(state.layout, state.roomUses);
  for (const room of ROOMS) {
    const el = roomChipEls[room.id]; if (!el) continue;
    const use = USES[state.roomUses[room.id]];
    let placedCnt = 0, activeCnt = 0;
    for (const def of FURNITURE) {
      const p = state.layout[def.id];
      if (p.placed && p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1) {
        placedCnt++;
        if (eff.items[def.id].active) activeCnt++;
      }
    }
    const activeEv = state.active && state.active.roomId === room.id ? state.active : null;
    const shortName = room.id === 'balcony' ? '阳台' : room.name;
    el.style.setProperty('--rc', use.color);
    el.classList.toggle('fixed', !room.editable);
    el.classList.toggle('hot', !!activeEv);
    el.classList.toggle('active-room', state.roomModal.open && state.roomModal.room === room.id);
    const titleTxt = use.name.startsWith(shortName) ? `${use.icon} ${use.name}` : `${use.icon} ${shortName} → ${use.name}`;
    el.innerHTML = `<b><span class="rc-dot" style="color:${use.color}"></span>${titleTxt}</b>
      <small>生效 ${activeCnt} 件${placedCnt - activeCnt > 0 ? ` · <span style="color:#ffd98a">${placedCnt - activeCnt} 件无效</span>` : ''}</small>
      <em>${room.editable ? (state.phase === 'layout' ? '点改用途' : '') : '固定用途'}</em>
      ${activeEv ? `<span class="rc-badge">${activeEv.def.icon}</span>` : ''}`;
    el.title = `${room.name}（当前用途：${use.name}）\n${use.desc}\n生效家具 ${activeCnt} 件 / 已摆 ${placedCnt} 件`;
    if (activeEv) el.innerHTML += `<div class="rc-events">${activeEv.def.icon} ${activeEv.def.title}</div>`;
  }
}
function updateActorBadges() {
  const focusActor = state.active ? state.active.def.actor : null;
  for (const a of Object.values(actors)) {
    const el = actorBadges[a.id]; if (!el) continue;
    const e = state.members[a.id]?.E ?? 50;
    const fk = faceKeyForE(e);
    const stage = { easy: '平静', normal: '疑惑', hard: '委屈', harder: '炸毛', insane: '冷战', demon: '暴走' }[fk] || '平静';
    el.classList.toggle('focus', focusActor === a.id);
    el.classList.toggle('hot', state.hot);
    if (a.id === 'parent') { const pfk = state.hot ? (state.uncanny === 'soft' ? 'insane' : 'demon') : 'easy'; el.innerHTML = `<span class="ab-face">${faceSVGByKey(pfk)}</span><span class="ab-name">${state.hot ? '👀 你（伪人态）' : '🧑 你（家长）'}</span>`; }
    else el.innerHTML = `<span class="ab-face">${faceSVGByKey(fk)}</span><span><span class="ab-name">${a.id === 'dog' ? '🐕 ' : ''}${a.name}</span> <span class="ab-sub">E${Math.round(e)} ${stage}</span></span>`;
  }
}
function projectLabels() {
  // room chips
  for (const room of ROOMS) {
    const el = roomChipEls[room.id]; if (!el) continue;
    const a = ROOM_ANCHORS[room.id];
    const p = projectToScreen(a.x, a.y, a.z);
    el.style.left = `${clamp(p.x, 62, window.innerWidth - 62)}px`; el.style.top = `${clamp(p.y, 175, window.innerHeight - 150)}px`;
    el.style.display = p.visible ? '' : 'none';
  }
  // actor badges
  for (const a of Object.values(actors)) {
    const el = actorBadges[a.id]; if (!el) continue;
    const p = projectToScreen(a.x, a.isDog ? 1.18 : 1.95, a.z);
    el.style.left = `${clamp(p.x, 46, window.innerWidth - 46)}px`; el.style.top = `${clamp(p.y, 185, window.innerHeight - 120)}px`;
    el.style.display = p.visible ? '' : 'none';
  }
  // event bubble
  const ev = state.active;
  const bubble = $('event-bubble');
  if (ev && !state.panelOpen && state.phase === 'night') {
    bubble.classList.remove('hidden');
    bubble.classList.toggle('hot', state.hot || ev.def.wild);
    const p = projectToScreen(ev.ringPos.x, 1.28, ev.ringPos.z);
    const bMaxX = window.innerWidth <= 720 ? window.innerWidth - 112 : window.innerWidth - 310;
    bubble.style.left = `${clamp(p.x, 112, Math.max(112, bMaxX))}px`; bubble.style.top = `${clamp(p.y, 200, window.innerHeight - 170)}px`;
    const sec = Math.max(0, ev.timeLeft);
    bubble.innerHTML = `<span class="wb-title">${ev.def.icon} ${ev.def.title}</span><span class="wb-sub">${USES[ev.roomUse].name} · Lv${ev.info.lv} · ${ev.info.steps - ev.stepIdx}/${ev.info.steps} 步 · ⏳ ${Math.ceil(sec)}s${ev.timeoutCount ? ` · 超时×${ev.timeoutCount}` : ''}</span>`;
  } else bubble.classList.add('hidden');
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
  const eff = state.effects || evaluateLayout(state.layout, state.roomUses);
  const active = Object.values(eff.items).filter(i => i.active).length;
  const stock = Object.values(eff.items).filter(i => !i.placed).length;
  const q = queueFor(state.roomUses, eff);
  $('help-live').innerHTML = `<b>实时状态</b>：阶段 ${state.phase === 'layout' ? '布置' : state.phase === 'night' ? '夜班' : '结算'} · 生效家具 ${active}/16 · 库存 ${stock} · 睡眠上限 ${eff.smax}min · 预算 ¥${BASE_BUDGET}<br>
  本夜事件：${q.map(x => `${USES[x.roomUse].icon}${x.def.title} Lv${x.info.lv}/${x.info.steps}步`).join(' · ')}<br>
  操作统计：布局改动 ${state.stats.layoutEdits} 次（开夜前 ${state.stats.layoutEditsBeforeStart} / 开夜后 ${state.stats.layoutEditsAfterStart}）· 房间用途改动 ${state.stats.useChanges} 次 · 撤销 ${state.stats.undoUsed} 次 · 前往事件 ${state.stats.pickups} 次 · 处置动作 ${state.stats.interactions} 次 · FPS ${Math.round(fpsNow)}<br>
  资源：Three.js r170 本地模块约 676KB + 程序化几何/Canvas 贴图，无外部模型/图片/音频文件；首屏全部静态资源合计远小于 8MB。`;
  $('help-modal').classList.remove('hidden');
}
function closeHelp() { $('help-modal').classList.add('hidden'); }

/* ================= 夜班事件流程 ================= */
const MEMBER_LABEL = { parent: '🧑 家长', child: '🧒 孩子', elder: '👵 奶奶', dog: '🐕 柴犬' };
const ROLE_LABEL = { listen: '倾听', solve: '动手', chores: '家务', prep: '准备', scold: '应急', ignore: '兜底' };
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
  if (def.id === 'dog_chew') {
    const sofa = furnitureMeshes.sofa;
    if (sofa && sofa.userData.fluff) sofa.userData.fluff.visible = true;
  } else if (def.id === 'kitchen_food' || def.use === 'kitchen') {
    const p = state.layout.fridge;
    const fx = p && p.placed ? p.x : ev.focus.x;
    const fz = p && p.placed ? p.z : ev.focus.z;
    props.cold.position.set(fx, 0, fz + .1);
    props.cold.visible = true;
  } else if (def.id === 'elder_night') {
    props.dim.position.set(ev.ringPos.x, 1.05, ev.ringPos.z);
    props.dim.visible = true;
  } else if (def.id === 'homework') {
    props.papers.position.set(ev.ringPos.x, .05, ev.ringPos.z);
    props.papers.visible = true;
  } else if (def.id === 'wild_photo') {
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
    const inEvRoom = def.id === 'wild_photo'
      ? (cand.x < 1.9 && cand.z > -.1)
      : (cand.x >= room.x0 && cand.x <= room.x1 && cand.z >= room.z0 && cand.z <= room.z1);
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
  closeRoomModal();
  $('settle-modal').classList.add('hidden');
  state.phase = 'night';
  state.nightNo++;
  state.panelOpen = false; state.active = null; state.settle = null;
  state.H = 10; state.B = 90; state.Mmax = BASE_BUDGET; state.M = BASE_BUDGET;
  state.members = { parent: { E: 50 }, child: { E: 50 }, elder: { E: 50 }, dog: { E: 50 } };
  computeDerived();
  state.S = state.effects.smax;
  state.roomModal.open = false;
  const q = queueFor(state.roomUses, state.effects);
  state.night = { queue: q, spawnIndex: 0, resolvedCount: 0, records: [], activeUid: null, clock: 0, spawnAt: .9, finishAt: null };
  state.hot = false; state.hotTarget = 0; state.threatReason = '';
  hideEventProps(); resetEventPropsVisual();
  placeActorsHome(true);
  resetCameraHome();
  computeHotAndAudio();
  commitAll(); // sync furniture, effects, HUD, build UI
  updateActorBadges(); renderRoomChipsStatic(); projectLabels();
  updateEventCard();
  toast(`🌙 夜班开始！本夜 ${q.length} 件事件（含 1 件离谱事件）· 点击事件卡或气泡前往现场`, 3600);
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
  const wildTxt = ev.def.wild ? '【离谱事件】' : '';
  toast(`${wildTxt}🚨 新事件：${ev.def.icon} ${ev.def.title}（${USES[ev.roomUse].name}）· ⏳ ${ev.patience}s`, 3200);
  sfx('spawn');
}

function goToEvent() {
  const ev = state.active;
  if (!ev || state.phase !== 'night' || state.panelOpen || ev.pendingInteract) return;
  ev.pendingInteract = true;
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
  $('event-card').classList.add('hidden');
  $('event-bubble').classList.add('hidden');
  renderActionPanel();
  $('action-panel').classList.remove('hidden');
  updateHUD(); updateActorBadges(); projectLabels();
}
function closeActionPanel(leave = false) {
  if (!state.panelOpen) return;
  state.panelOpen = false;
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
  if (out.budget) arr.push(`<span class="delta neg">¥−${out.budget}</span>`);
  if (out.dE) arr.push(`<span class="delta ${out.dE > 0 ? 'pos' : 'neg'}">E ${signed(out.dE)}</span>`);
  return arr.join('');
}
function renderActionPanel() {
  const ev = state.active; if (!ev) return;
  const def = ev.def, info = ev.info;
  const remain = info.steps - ev.stepIdx;
  const memberE = state.members[def.member]?.E ?? 50;
  const use = USES[ev.roomUse];
  $('panel-eyebrow').textContent = `${use.icon} ${use.name} · ${def.wild ? '离谱事件' : '事件处置'} · Lv ${info.lv}（基础 ${def.baseLv}）`;
  $('panel-title').textContent = `${def.icon} ${def.title}`;
  const fk = faceKeyForE(memberE);
  $('panel-member').innerHTML = `${MEMBER_LABEL[def.member] || def.member} · E${Math.round(memberE)}`;
  $('panel-remain').textContent = remain > 0 ? `还需要 ${remain} 个动作解决` : '已解决';
  let pips = '';
  for (let i = 0; i < info.steps; i++) pips += `<span class="pip${i < ev.stepIdx ? ' done' : i === ev.stepIdx ? ' cur' : ''}">${i < ev.stepIdx ? '✓' : ''}</span>`;
  $('panel-pips').innerHTML = pips;
  $('panel-tip').textContent = `共 ${info.steps} 步 · 已推进 ${ev.stepIdx}/${info.steps} · 任意方法都能推进 1 步`;
  // 家具 / 事件修正标签
  const mods = [];
  for (const m of info.lvMods) mods.push(`<span class="tag">🏷 ${m.source}：${TAG_NAMES[m.tag] || m.tag} Lv${signed(m.value)}</span>`);
  if (info.hBonus > 0) mods.push(`<span class="tag bonus">💛 ${info.hBonusSources.join(' / ')}：正向 H +${info.hBonus}</span>`);
  if (def.wild) mods.push(`<span class="tag wild">⚠ 离谱事件（在场保持高压伪人态）</span>`);
  if (ev.timeoutCount > 0) mods.push(`<span class="tag wild">⏰ 已超时 ×${ev.timeoutCount}</span>`);
  $('panel-mods').innerHTML = mods.join('');
  // 动作卡
  const html = ACTIONS.map((action) => {
    const out = computeActionOutcome(action, info, state.effects);
    const noSleep = out.sleep > state.S, noBudget = out.budget > state.M;
    const expensive = noSleep || noBudget;
    const notes = out.notes.map(n => `<div class="ac-note">✦ ${n}</div>`).join('');
    return `<button type="button" class="action-card${expensive ? ' expensive' : ''}" data-action="${action.id}">
      <div class="ac-top"><span class="ac-icon">${action.emoji}</span><span class="ac-name">${action.name}</span><span class="ac-role">${ROLE_LABEL[action.role] || ''}</span></div>
      <div class="ac-tags">${action.desc}</div>
      <div class="ac-cost"><span class="${out.sleep ? '' : 'zero'}">⏱ ${out.sleep}min</span><span class="${out.budget ? '' : 'zero'}">¥${out.budget}</span></div>
      <div class="ac-delta">${actionDeltaHTML(out)}</div>
      ${notes}
      ${expensive ? `<div class="ac-warn">${noSleep ? '睡眠不足 ' : ''}${noBudget ? '预算不足' : ''}</div>` : ''}
    </button>`;
  }).join('');
  $('action-grid').innerHTML = html;
  $('btn-leave').disabled = false;
}

function doAction(actionId) {
  const ev = state.active;
  if (!ev || !state.panelOpen || state.phase !== 'night') return;
  const action = ACTION_BY_ID[actionId]; if (!action) return;
  const out = computeActionOutcome(action, ev.info, state.effects);
  if (out.sleep > state.S || out.budget > state.M) {
    toast('⏱ 睡眠或 💰 预算不足，换一个动作吧');
    sfx('absurd'); return;
  }
  applyDelta(out.dH, out.dB, -out.sleep, -out.budget, out.dE, ev.def.member);
  parentActor.gesture = .65;
  state.stats.interactions++;
  blinkStat('val-h');
  const deltaTxt = `H ${signed(out.dH)} · B ${signed(out.dB)} · 睡眠 −${out.sleep}min · 预算 −¥${out.budget} · E ${signed(out.dE)}`;
  const notesTxt = out.notes.length ? `（${out.notes.join('；')}）` : '';

  if (out.instantClose) {
    // 严厉批评：无视剩余步数，立即关闭
    ev.stepIdx = ev.info.steps;
    toast(`💢 严厉批评：事件立即结束 · ${deltaTxt}${notesTxt}`, 3400);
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
    toast(`${action.emoji} ${action.name}：${deltaTxt}${notesTxt}${extra} · 事件解决！`, 3400);
    finishEvent(ev, mode);
  } else {
    const remain = ev.info.steps - ev.stepIdx;
    toast(`${action.emoji} ${action.name}：${deltaTxt}${notesTxt}${extra} · 还差 ${remain} 个动作`, 3400);
    computeHotAndAudio();
    updateHUD(); renderActionPanel(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
    sfx('click');
  }
}

function finishEvent(ev, mode) {
  const night = state.night;
  if (!night || state.active !== ev) return;
  ev.mode = mode;
  night.records.push({
    uid: ev.uid, eventId: ev.def.id, title: ev.def.title, icon: ev.def.icon, roomId: ev.roomId, roomUse: ev.roomUse,
    baseLv: ev.def.baseLv, effLv: ev.info.lv, steps: ev.info.steps, stepIdx: ev.stepIdx, mode, timeoutCount: ev.timeoutCount,
    lvMods: ev.info.lvMods.slice(),
  });
  night.resolvedCount++;
  state.panelOpen = false;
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
  if (night.resolvedCount >= night.queue.length) {
    night.finishAt = night.clock + 1.0;
    toast('🎉 本夜全部事件处理完毕！准备天亮结算…', 2000);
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
  if (tEl) { tEl.textContent = `${m}:${String(s).padStart(2, '0')}`; tEl.classList.toggle('danger', sec <= 15); }
  const bar = $('ec-timer-bar'); if (bar) bar.style.width = `${clamp(sec / ev.patience * 100, 0, 100)}%`;
  const cs = Math.ceil(sec);
  if (cs !== ev._lastSec) {
    ev._lastSec = cs;
    const bubble = $('event-bubble');
    if (bubble && !bubble.classList.contains('hidden')) {
      const sub = bubble.querySelector('.wb-sub');
      if (sub) sub.textContent = `${USES[ev.roomUse].name} · Lv${ev.info.lv} · ${ev.info.steps - ev.stepIdx}/${ev.info.steps} 步 · ⏳ ${cs}s${ev.timeoutCount ? ` · 超时×${ev.timeoutCount}` : ''}`;
    }
    // 事件卡进度与计时在气泡中同步
    const ecSteps = $('ec-steps');
    if (ecSteps) ecSteps.textContent = `还需要 ${Math.max(0, ev.info.steps - ev.stepIdx)} 个动作解决`;
  }
}
function updateEventCard() {
  const card = $('event-card');
  const ev = state.active;
  if (!ev || state.phase !== 'night' || state.panelOpen) { card.classList.add('hidden'); return; }
  card.classList.remove('hidden');
  card.classList.toggle('wild', !!ev.def.wild);
  card.classList.toggle('hot', state.hot);
  $('ec-badge').textContent = `${USES[ev.roomUse].icon} ${USES[ev.roomUse].name}事件${ev.def.wild ? ' · 离谱' : ''}`;
  $('ec-title').textContent = `${ev.def.icon} ${ev.def.title}`;
  $('ec-sub').textContent = ev.def.wild && state.hot ? ev.def.wildText : ev.def.short;
  const tags = [];
  tags.push(`<span class="tag lv">Lv ${ev.info.lv}（基础 ${ev.def.baseLv}）</span>`);
  tags.push(`<span class="tag">${ev.info.steps} 步事件</span>`);
  for (const m of ev.info.lvMods) tags.push(`<span class="tag">🏷 ${m.source} Lv${signed(m.value)}</span>`);
  if (ev.info.hBonus > 0) tags.push(`<span class="tag bonus">💛 ${ev.info.hBonusSources.join('/')} H +${ev.info.hBonus}</span>`);
  if (ev.def.wild) tags.push('<span class="tag wild">⚠ 离谱事件</span>');
  if (ev.timeoutCount > 0) tags.push(`<span class="tag wild">⏰ 超时 ×${ev.timeoutCount}</span>`);
  $('ec-tags').innerHTML = tags.join('');
  const remain = Math.max(0, ev.info.steps - ev.stepIdx);
  $('ec-steps').textContent = `还需要 ${remain} 个动作解决`;
  let pips = '';
  for (let i = 0; i < ev.info.steps; i++) pips += `<span class="pip${i < ev.stepIdx ? ' done' : i === ev.stepIdx ? ' cur' : ''}">${i < ev.stepIdx ? '✓' : ''}</span>`;
  $('ec-pips').innerHTML = pips;
  const go = $('btn-go');
  go.disabled = !!ev.pendingInteract;
  go.textContent = ev.pendingInteract ? '🏃 赶往现场…' : '🏃 前往处理';
  updateEventTimerUI();
}

/* ================= 结算 & 流程控制 ================= */
function renderSettle() {
  const s = state.settle; if (!s) return;
  const sc = s.score;
  const eff = s.effects;
  const overallKey = overallFaceKey(state.H);
  const items = Object.values(eff.items);
  const activeCount = items.filter(i => i.active).length;
  const stockCount = items.filter(i => !i.placed).length;
  const wrongItems = FURNITURE.filter(def => { const i = eff.items[def.id]; return i.placed && !i.active; });
  $('settle-title').textContent = `🌅 第 ${s.nightNo} 夜 · 天亮结算（五件事件已处理）`;
  $('settle-summary').innerHTML = `🏠 家庭难度脸：<b>${overallKey.toUpperCase()}</b> · 总分 <b>${sc.total}</b> · 评级 <b>${sc.grade}</b> · 预计工资 <b>¥${sc.pay}</b>（基础 ¥${sc.basePay} × 睡眠系数 ${sc.sleepCoef}）\n` +
    `☀️ 天亮了，该去上班了。昨夜 5 件事件：${s.records.map(r => `${r.icon}${r.title} ${MODE_LABEL[r.mode] || r.mode}`).join('；')}\n` +
    `📊 权重：和谐 40% · 睡眠 30% · 血压 20% · 预算 10% ｜ 操作：布局改动 ${s.stats.layoutEdits} 次（开夜前 ${s.stats.layoutEditsBeforeStart} / 开夜后 ${s.stats.layoutEditsAfterStart}）· 改用途 ${s.stats.useChanges} 次 · 撤销 ${s.stats.undoUsed} 次 · 前往事件 ${s.stats.pickups} 次 · 处置 ${s.stats.interactions} 次`;
  const cards = [
    { t: '和谐 H', v: signed(state.H), sub: `得分 ${Math.round(sc.hScore)} · 权重 40%`, cls: '' },
    { t: '睡眠 S', v: `${state.S}min`, sub: `上限 ${eff.smax} · 得分 ${Math.round(sc.sScore)} · 权重 30%`, cls: '' },
    { t: '血压 B', v: `${state.B}/150`, sub: `得分 ${Math.round(sc.bScore)} · 权重 20%`, cls: state.B >= 130 ? 'down' : '' },
    { t: '预算 M', v: `¥${state.M}`, sub: `得分 ${sc.mScore} · 权重 10%`, cls: '' },
  ];
  $('settle-stats').innerHTML = cards.map(c => `<div class="ss-card"><small>${c.t}</small><b>${c.v}</b><span>${c.sub}</span></div>`).join('');
  // 布局 -> 数值回顾
  const rows = [];
  rows.push(`<div class="srow"><span>生效家具</span><span>${activeCount}/16 · 库存 ${stockCount}</span></div>`);
  rows.push(`<div class="srow"><span>睡眠上限</span><span>${eff.smax}min ${eff.smaxBonus ? `<span class="up">（基础 480 + ${eff.smaxBonus} ${eff.smaxSource}）</span>` : '<span class="muted">（基础 480）</span>'}</span></div>`);
  const lvRows = Object.entries(eff.eventLv || {}).filter(([, v]) => v);
  if (lvRows.length) for (const [tag, v] of lvRows) rows.push(`<div class="srow"><span>${TAG_NAMES[tag] || tag} Lv</span><span class="up">${signed(v)}（${eff.eventLvSource[tag]}）</span></div>`);
  else rows.push(`<div class="srow"><span>事件 Lv 降级</span><span class="muted">无</span></div>`);
  const pct = eff.actionSleepPct.chores ? Math.round(eff.actionSleepPct.chores * 100) : 0;
  rows.push(`<div class="srow"><span>家务动作睡眠</span><span>${pct ? `<span class="up">${pct}%（${eff.actionSleepPctSource.chores}）</span>` : '<span class="muted">无</span>'}</span></div>`);
  const minSt = eff.actionSleepMin.study || 0;
  rows.push(`<div class="srow"><span>学习动作睡眠</span><span>${minSt ? `<span class="up">${minSt}min（${eff.actionSleepMinSource.study}）</span>` : '<span class="muted">无</span>'}</span></div>`);
  const hb = [];
  for (const [tag, v] of Object.entries(eff.hBonus || {})) if (v) hb.push(`${TAG_NAMES[tag] || tag} +${v}（${(eff.hBonusSource[tag] || []).join('/')}）`);
  rows.push(`<div class="srow"><span>正向 H 加成</span><span>${hb.length ? `<span class="up">${hb.join('；')}</span>` : '<span class="muted">无</span>'}</span></div>`);
  if (wrongItems.length) rows.push(`<div class="srow"><span>放错不生效</span><span class="down">${wrongItems.map(d => `${d.icon}${d.name}`).join(' ')}</span></div>`);
  $('settle-layout').innerHTML = rows.join('');
  // 事件 B/A 对照
  const evRows = s.records.map(r => {
    const modTxt = r.lvMods && r.lvMods.length ? `（${r.lvMods.map(m => `${m.source} Lv${signed(m.value)}`).join('、')}）` : '';
    const diffCls = r.effLv < r.baseLv ? 'up' : r.effLv > r.baseLv ? 'down' : '';
    return `<div class="srow"><span>${r.icon} ${r.title}${modTxt}</span><span>基础 Lv${r.baseLv} → <span class="${diffCls}">Lv${r.effLv}</span> · ${r.steps}步${r.mode === 'scold' ? ' · 8min 立即关闭' : ''} · ${MODE_LABEL[r.mode] || r.mode}${r.timeoutCount ? `（超时×${r.timeoutCount}）` : ''}</span></div>`;
  }).join('');
  $('settle-events').innerHTML = evRows || '<div class="muted">本夜没有记录</div>';
}
function endNight() {
  if (state.phase !== 'night' || !state.night) return;
  const night = state.night;
  state.phase = 'settle';
  state.panelOpen = false; state.active = null;
  $('action-panel').classList.add('hidden');
  $('event-card').classList.add('hidden');
  $('event-bubble').classList.add('hidden');
  resetEventPropsVisual();
  state.hot = false; state.hotTarget = 0; state.threatReason = '';
  state.S = Math.max(0, Math.round(state.S));
  state.M = Math.max(0, Math.round(state.M));
  const score = scoreStats({ H: state.H, B: state.B, S: state.S, M: state.M, Mmax: state.Mmax });
  state.stats.firstNightDone = true;
  state.settle = { nightNo: state.nightNo, score, records: night.records.slice(), stats: { ...state.stats }, effects: state.effects, queue: night.queue };
  state.night = null;
  placeActorsHome(true);
  computeHotAndAudio(); syncAudioScene();
  renderSettle();
  $('settle-modal').classList.remove('hidden');
  updateHUD(); updateActorBadges(); renderRoomChipsStatic(); projectLabels();
  sfx('faceUp');
}
function goRedecorate() {
  if (state.phase !== 'settle') return;
  $('settle-modal').classList.add('hidden');
  state.phase = 'layout'; state.settle = null; state.night = null; state.active = null; state.panelOpen = false;
  state.H = 10; state.B = 90; state.Mmax = BASE_BUDGET; state.M = BASE_BUDGET;
  state.members = { parent: { E: 50 }, child: { E: 50 }, elder: { E: 50 }, dog: { E: 50 } };
  state.useChangeLeft = 1;
  resetEventPropsVisual();
  placeActorsHome(true);
  resetCameraHome();
  computeHotAndAudio();
  commitAll();
  updateActorBadges(); renderRoomChipsStatic(); renderAllBuildUI(); projectLabels(); updateEventCard();
  toast('↩ 回到布置：保留当前布局与房间用途，可继续调整后再次开夜');
  sfx('click');
}
function resetSlice() {
  if (state.placing) { state.layout = cloneLayout(state.placing.originLayout); state.placing = null; disposeGhost(); }
  ['settle-modal', 'help-modal', 'room-modal', 'action-panel', 'event-card', 'event-bubble'].forEach(id => $(id)?.classList.add('hidden'));
  state.phase = 'layout';
  state.layout = cloneLayout(DEFAULT_LAYOUT);
  state.roomUses = cloneUses(DEFAULT_ROOM_USES);
  state.useChangeLeft = 1; state.undoStack = [];
  state.H = 10; state.B = 90; state.M = BASE_BUDGET; state.Mmax = BASE_BUDGET; state.S = 0;
  state.members = { parent: { E: 50 }, child: { E: 50 }, elder: { E: 50 }, dog: { E: 50 } };
  state.dockFilter = 'all'; state.placing = null;
  state.roomModal = { open: false, room: 'living', pendingUse: 'living' };
  state.panelOpen = false; state.active = null; state.night = null; state.settle = null;
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.threatReason = '';
  state.nightNo = 0;
  state.stats = { layoutEdits: 0, layoutEditsBeforeStart: 0, layoutEditsAfterStart: 0, useChanges: 0, undoUsed: 0, pickups: 0, interactions: 0, timeouts: 0, firstNightDone: false };
  state.prevPreview = {};
  resetEventPropsVisual(); resetCameraHome(true);
  commitAll();
  computeHotAndAudio();
  updateActorBadges(); renderRoomChipsStatic(); updateEventCard(); projectLabels();
  toast('↺ 已重置：恢复默认布局与 4 件库存家具');
  sfx('click');
}

function toggleSoft() {
  state.uncanny = state.uncanny === 'standard' ? 'soft' : 'standard';
  document.body.classList.toggle('soft', state.uncanny === 'soft');
  updateHUD(); computeHotAndAudio();
  toast(state.uncanny === 'standard' ? '伪人强度：标准（强凝视 + 扫描线 + 镜头推近）' : '伪人强度：柔和（保留假笑与轻微偏色）');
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
    let moving = false;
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
    const activeActor = !!(ev && ev.def.actor === a.id && a.eventAnim && !moving);
    const k = Math.min(1, dt * 11);

    if (a.isDog) {
      const rig = p.rig, head = p.head, tail = p.tail, legs = p.legs;
      const baseY = rig.userData.baseY ?? (rig.userData.baseY = rig.position.y);
      let ty = baseY + Math.sin(t * 1.9 + a.walkPhase) * .008;
      let rigRX = 0, rigRZ = 0, headRX = 0, headRY = 0, tailY = Math.sin(t * 3.2) * .28;
      const legT = [0, 0, 0, 0];
      if (moving) {
        ty = baseY + Math.abs(Math.sin(a.walkPhase * 1.5)) * .035;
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
      rig.position.y = lerp(rig.position.y, ty, Math.min(1, dt * 12));
      rig.rotation.x = lerp(rig.rotation.x, rigRX, k);
      rig.rotation.z = lerp(rig.rotation.z, rigRZ, k);
      head.rotation.x = lerp(head.rotation.x, headRX, k);
      head.rotation.y = lerp(head.rotation.y, headRY, k);
      tail.rotation.y = lerp(tail.rotation.y, tailY, k);
      for (let i = 0; i < legs.length; i++) legs[i].rotation.x = lerp(legs[i].rotation.x, legT[i], k);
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
    if (!state.panelOpen) {
      ev.timeLeft -= dt;
      updateEventTimerUI();
      if (ev.timeLeft <= 0) timeoutEvent();
    }
  } else if (night.spawnIndex < night.queue.length) {
    if (night.spawnAt == null) night.spawnAt = night.clock + .5;
    if (night.clock >= night.spawnAt && !state.panelOpen) spawnNextEvent();
  } else if (night.resolvedCount >= night.queue.length) {
    if (night.finishAt == null) night.finishAt = night.clock + 1.0;
    if (night.clock >= night.finishAt) endNight();
  }
}

/* ================= 事件绑定 / 尺寸 / 启动 ================= */
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
function bindEvents() {
  window.addEventListener('resize', resize);
  $('btn-rooms').addEventListener('click', () => openRoomModal('living'));
  $('btn-recommend').addEventListener('click', applyRecommended);
  $('btn-undo').addEventListener('click', undoLast);
  $('btn-soft').addEventListener('click', toggleSoft);
  $('btn-start').addEventListener('click', startNight);
  let resetArmed = false, resetTimer = 0;
  $('btn-reset').addEventListener('click', () => {
    const b = $('btn-reset');
    if (resetArmed) { resetArmed = false; clearTimeout(resetTimer); b.classList.remove('danger-armed'); b.textContent = '↺'; resetSlice(); }
    else {
      resetArmed = true; b.classList.add('danger-armed'); b.textContent = '再点重置';
      toast('再次点击 ↺ 将重置切片（恢复默认布局 / 4 件库存 / 指标）', 2200);
      resetTimer = setTimeout(() => { resetArmed = false; b.classList.remove('danger-armed'); b.textContent = '↺'; }, 2600);
    }
  });
  $('btn-mute').addEventListener('click', () => { try { window.AudioDirector?.toggleMute(); } catch (e) { /* ignore */ } updateMuteBtn(); });
  $('btn-help').addEventListener('click', openHelp);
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
  $('btn-go').addEventListener('click', goToEvent);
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
    if (!EDITABLE_USES.includes(rid)) return;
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
  $('btn-restart-slice').addEventListener('click', resetSlice);
  // keyboard
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('help-modal').classList.contains('hidden')) closeHelp();
      else if (state.roomModal.open) { closeRoomModal(); renderPreview(); }
      else if (state.placing) cancelPlacement(false);
      else if (state.panelOpen) closeActionPanel(true);
    } else if (state.placing && (e.key === 'r' || e.key === 'R')) { rotateGhost(e.shiftKey ? -1 : 1); }
    else if (state.placing && (e.key === 'Enter')) { commitPlacement(); }
  });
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
  updateAtmosphere(dt, t);
  updateCamera(dt);
  updateActors(dt, t);
  updateEventRuntime(dt);
  projectLabels();
  renderer.render(scene, camera);
}

function boot() {
  setupCameraControls();
  initWorldLabels();
  bindEvents();
  resize();
  resetCameraHome(true);
  computeDerived();
  state.S = state.effects.smax;
  state.M = BASE_BUDGET; state.Mmax = BASE_BUDGET;
  syncFurnitureMeshes();
  syncRoomColors();
  placeActorsHome(true);
  state.hot = false; state.hotTarget = 0; state.hotSmooth = 0; state.nightMix = 0;
  syncAudioScene();
  updateHUD();
  renderAllBuildUI();
  renderRoomChipsStatic();
  updateActorBadges();
  projectLabels();
  lastT = performance.now();
  requestAnimationFrame(animate);
  requestAnimationFrame(() => {
    setTimeout(() => { $('loading-cover').classList.add('done'); }, 220);
  });
  // 调试钩子（仅本地验收用，不参与游戏逻辑）
  window.__p2b = { state, actors, startNight, spawnNextEvent, endNight, resetSlice, applyRecommended, openRoomModal, startPlacement, commitPlacement, rotateGhost, goToEvent, openActionPanel, doAction, renderActionPanel, evaluateLayout, queueFor, computeDerived };
}
boot();


