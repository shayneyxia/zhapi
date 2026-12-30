/* 扎啤家庭 · P2-B 3D 垂直切片 · 程序化低模资产
   5 室 cutaway 户型（主卧 / 次卧 / 厨房 / 客厅 / 阳台·卫浴）、24 件可摆放家具、
   3 个角色（家长 / 儿童 / 老人）+ 柴犬。所有贴图与几何运行时生成，0 外部模型/图片依赖。 */
import { ROOMS, USES, DOORS, WALL_HEIGHT_OUTER, WALL_HEIGHT_INNER, FOOTPRINT } from './core.mjs';

export function makeCanvasTexture(THREE, w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function roundedBoxGeo(THREE, w, h, d, radius = .08, bevel = .025) {
  const r = Math.min(radius, w / 2 - .002, h / 2 - .002);
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const b = Math.min(bevel, d / 2 - .002);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(.005, d - b * 2), bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: b, bevelThickness: b, curveSegments: 5,
  });
  g.translate(0, 0, -(d - b * 2) / 2);
  g.computeVertexNormals();
  return g;
}

function plastic(THREE, color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: opts.roughness ?? .42, metalness: opts.metalness ?? 0,
    clearcoat: opts.clearcoat ?? .3, clearcoatRoughness: .45,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}
function std(THREE, color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? .75, metalness: opts.metalness ?? 0,
    emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide, depthWrite: opts.depthWrite ?? true,
  });
}
function M(THREE, geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = true;
  return m;
}
function box(THREE, w, h, d, mat, x, y, z) { return M(THREE, new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
function cyl(THREE, rt, rb, h, mat, x, y, z, seg = 14) { return M(THREE, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z); }
function sph(THREE, r, mat, x, y, z, ws = 16, hs = 12) { return M(THREE, new THREE.SphereGeometry(r, ws, hs), mat, x, y, z); }

/* ================= 贴图 ================= */
function lightWoodTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f4efe7'; ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    const tones = ['#f6f1e9', '#ede6db', '#f8f3eb', '#eae2d6'];
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = tones[r % tones.length]; ctx.fillRect(0, r * rh, w, rh - 2);
      ctx.globalAlpha = .22;
      for (let i = 0; i < 5; i++) {
        ctx.strokeStyle = i % 2 ? '#b8a894' : '#ffffff';
        ctx.lineWidth = 1.4; ctx.beginPath();
        const y = r * rh + 8 + Math.random() * (rh - 16);
        ctx.moveTo(0, y); ctx.bezierCurveTo(w * .3, y + 4, w * .6, y - 4, w, y + 1); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(120,100,80,.28)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh + rh); ctx.lineTo(w, r * rh + rh); ctx.stroke();
      const off = (r % 2 ? w * .27 : w * .66);
      ctx.beginPath(); ctx.moveTo(off, r * rh); ctx.lineTo(off, r * rh + rh); ctx.stroke();
    }
  });
}
function tileTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#f6f4ef'; ctx.fillRect(0, 0, w, h);
    const n = 4, cw = w / n, ch = h / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#efece5' : '#faf8f3';
      ctx.fillRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4);
    }
    ctx.strokeStyle = 'rgba(160,150,135,.34)'; ctx.lineWidth = 2;
    for (let i = 0; i <= n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * ch); ctx.lineTo(w, i * ch); ctx.stroke();
    }
  });
}
function windowTexture(THREE) {
  return makeCanvasTexture(THREE, 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1736'); g.addColorStop(.55, '#1d3468'); g.addColorStop(1, '#3c5c96');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 36; i++) {
      ctx.fillStyle = `rgba(255,245,210,${.3 + Math.random() * .65})`;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h * .7, Math.random() * 1.5 + .5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffe9ad'; ctx.beginPath(); ctx.arc(w * .72, h * .24, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d3468'; ctx.beginPath(); ctx.arc(w * .72 + 10, h * .24 - 5, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0b1830'; ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * .8); ctx.lineTo(w * .3, h * .7);
    ctx.lineTo(w * .55, h * .82); ctx.lineTo(w, h * .72); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  });
}
function familyPhotoTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#82beb4'); g.addColorStop(1, '#4b9088');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const faces = [
      { x: w * .28, y: h * .52, r: 58, hair: '#362824', shirt: '#e2a03d' },
      { x: w * .7, y: h * .5, r: 55, hair: '#4a2f26', shirt: '#d98f8f' },
      { x: w * .5, y: h * .8, r: 36, hair: '#5b3b2c', shirt: '#4ba69e' },
    ];
    const drawFace = (x, y, r, hair, shirt, pale = false) => {
      ctx.fillStyle = shirt;
      ctx.beginPath(); ctx.ellipse(x, y + r * 1.35, r * 1.15, r * .82, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = pale ? '#f1efe8' : '#f0c7a2';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hair;
      ctx.beginPath(); ctx.arc(x, y - r * .25, r * .96, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      for (const dx of [-r * .34, r * .34]) {
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(x + dx, y - r * .04, r * .18, r * .22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(x + dx, y - r * .04, r * .085, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#7b3535'; ctx.lineWidth = Math.max(3, r * .085); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y + r * .18, r * .32, Math.PI * .14, Math.PI * .86); ctx.stroke();
      ctx.fillStyle = 'rgba(233,138,138,.5)';
      ctx.beginPath(); ctx.arc(x - r * .52, y + r * .2, r * .14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * .52, y + r * .2, r * .14, 0, Math.PI * 2); ctx.fill();
    };
    for (const f of faces) drawFace(f.x, f.y, f.r, f.hair, f.shirt);
    // 角落里的「小叔」——正常态若不仔细看容易被忽略
    drawFace(w * .9, h * .76, 32, '#2c2a2a', '#2f4a56', true);
  });
}
function tvScreenTexture(THREE) {
  return makeCanvasTexture(THREE, 320, 200, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#162236'); g.addColorStop(.65, '#22405a'); g.addColorStop(1, '#0c1622');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fillRect(18, 18, w - 36, h - 36);
    // 背对镜头的家人剪影
    ctx.fillStyle = '#0a0f18';
    ctx.beginPath(); ctx.ellipse(w * .54, h * .68, 42, 46, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(w * .54, h * .43, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d6d0c0'; ctx.fillRect(0, h - 24, w, 24);
    ctx.fillStyle = '#c8d7ff'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('夜间新闻 · 00:00', 22, 38);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(22, h - 18, 110, 5);
  });
}
function heaterDisplayTexture(THREE) {
  return makeCanvasTexture(THREE, 192, 96, (ctx, w, h) => {
    ctx.fillStyle = '#07161c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6ef7d2'; ctx.font = 'bold 54px ui-monospace, monospace';
    ctx.fillText('42°C', 18, 64);
    ctx.fillStyle = '#35b6ff'; ctx.font = 'bold 15px sans-serif';
    ctx.fillText('恒定 · 从不改变', 18, 86);
  });
}
function pillowFaceTexture(THREE) {
  return makeCanvasTexture(THREE, 256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#f3e9d8'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6d5b4a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (const x of [w * .34, w * .66]) {
      ctx.beginPath(); ctx.arc(x, h * .4, 20, Math.PI * .15, Math.PI * .85); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(w * .5, h * .55, 38, Math.PI * .2, Math.PI * .8); ctx.stroke();
    ctx.fillStyle = 'rgba(232,160,150,.5)';
    ctx.beginPath(); ctx.arc(w * .23, h * .58, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w * .77, h * .58, 14, 0, Math.PI * 2); ctx.fill();
  });
}
function paperTexture(THREE) {
  return makeCanvasTexture(THREE, 256, 192, (ctx, w, h) => {
    ctx.fillStyle = '#fbf8f1'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,130,160,.35)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(18, 30 + i * 22); ctx.lineTo(w - 22, 30 + i * 22); ctx.stroke(); }
    ctx.fillStyle = '#33415c'; ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.fillText('我的伪人爸爸', 28, 62);
    ctx.fillStyle = '#a94040'; ctx.font = 'bold 16px "Microsoft YaHei", sans-serif';
    ctx.fillText('别写了，看镜头', 58, 146);
  });
}

/* ================= 户型外壳 ================= */
export function buildHouse(THREE, tier = 1) {
  const group = new THREE.Group(); group.name = 'house';
  const wallMat = std(THREE, 0xf3e6d2, { roughness: .9 });
  const wallInnerMat = std(THREE, 0xf7efe2, { roughness: .88 });
  const trimMat = std(THREE, 0xfdf7ec, { roughness: .65 });
  const baseMat = std(THREE, 0x8d6339, { roughness: .9 });
  const woodMat = std(THREE, 0x7a5434, { roughness: .7 });
  const brassMat = std(THREE, 0xd9b262, { roughness: .35, metalness: .55 });

  // 地板底座（H2–H4 向右扩展，按户型拼合）
  const base = box(THREE, 11.35, .24, 6.55, baseMat, 0, -.13, 0);
  base.castShadow = true; base.receiveShadow = true; group.add(base);
  if (tier >= 2) { const b = box(THREE, 3.25, .24, 3.25, baseMat, 7.1, -.13, 1.5); b.castShadow = true; b.receiveShadow = true; group.add(b); }
  if (tier >= 3) { const b = box(THREE, 3.25, .24, 3.05, baseMat, 7.1, -.13, -1.6); b.castShadow = true; b.receiveShadow = true; group.add(b); }
  if (tier >= 4) { const b = box(THREE, 2.65, .24, 3.05, baseMat, 9.98, -.13, -1.6); b.castShadow = true; b.receiveShadow = true; group.add(b);
    const park = box(THREE, 2.65, .2, 3.2, std(THREE, 0x4a545f, { roughness: .95 }), 9.98, -.11, 1.5); park.receiveShadow = true; group.add(park);
    for (const lx of [9.35, 10.6]) group.add(box(THREE, .08, .015, 2.7, std(THREE, 0xd6c06a, { roughness: .8 }), lx, .0, 1.5, false));
  }

  // 每个房间独立地板 + 边框
  const woodTex = lightWoodTexture(THREE); woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  const tileTex = tileTexture(THREE); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  const roomFloors = {}, roomBorders = {};
  for (const room of ROOMS) {
    const use = USES[room.defaultUse];
    const w = room.x1 - room.x0 - .06, d = room.z1 - room.z0 - .06;
    const tex = (room.id === 'kitchen' || room.id === 'balcony') ? tileTex.clone() : woodTex.clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, w / 2.2), Math.max(1, d / 2.2));
    const mat = new THREE.MeshStandardMaterial({ map: tex, color: new THREE.Color(use.floorTint), roughness: .82 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((room.x0 + room.x1) / 2, .015, (room.z0 + room.z1) / 2);
    floor.receiveShadow = true; group.add(floor);
    roomFloors[room.id] = mat;
    // 房间边框色条
    const mats = [];
    const mkBorderMat = () => { const m = std(THREE, use.color, { roughness: .7, emissive: use.color, emissiveIntensity: .12 }); mats.push(m); return m; };
    const t = .075, y = .03;
    const b1 = box(THREE, w, .02, t, mkBorderMat(), (room.x0 + room.x1) / 2, y, room.z0 + .06); b1.castShadow = false;
    const b2 = box(THREE, w, .02, t, mkBorderMat(), (room.x0 + room.x1) / 2, y, room.z1 - .06); b2.castShadow = false;
    const b3 = box(THREE, t, .02, d, mkBorderMat(), room.x0 + .06, y, (room.z0 + room.z1) / 2); b3.castShadow = false;
    const b4 = box(THREE, t, .02, d, mkBorderMat(), room.x1 - .06, y, (room.z0 + room.z1) / 2); b4.castShadow = false;
    group.add(b1, b2, b3, b4);
    roomBorders[room.id] = mats;
  }

  // 外墙：后墙与左墙（高墙），右侧矮墙（cutaway）
  const backRight = tier >= 4 ? 11.3 : tier >= 3 ? 8.7 : 5.5;
  const backW = backRight + 5.65;
  const backWall = box(THREE, backW, WALL_HEIGHT_OUTER, .16, wallMat, (-5.58 + backRight) / 2, WALL_HEIGHT_OUTER / 2, -3.1);
  backWall.castShadow = false; group.add(backWall);
  const leftWall = box(THREE, .16, WALL_HEIGHT_OUTER, 6.26, wallMat, -5.5, WALL_HEIGHT_OUTER / 2, 0);
  leftWall.castShadow = false; group.add(leftWall);
  let rightLow;
  if (tier >= 4) rightLow = box(THREE, .14, .72, 3.1, wallMat, 11.3, .36, -1.6);
  else if (tier >= 3) rightLow = box(THREE, .14, .72, 6.2, wallMat, 8.7, .36, 0);
  else if (tier >= 2) rightLow = box(THREE, .14, .72, 3.2, wallMat, 8.7, .36, 1.5);
  else rightLow = box(THREE, .14, .72, 6.2, wallMat, 5.5, .36, 0);
  rightLow.castShadow = false; group.add(rightLow);
  if (tier >= 2) group.add(box(THREE, .14, .72, 3.05, wallMat, 8.7, .36, -1.6));
  // 墙顶收边、踢脚线
  group.add(box(THREE, backW + .1, .1, .24, trimMat, (-5.58 + backRight) / 2, WALL_HEIGHT_OUTER + .05, -3.1));
  group.add(box(THREE, .24, .1, 6.34, trimMat, -5.5, WALL_HEIGHT_OUTER + .05, 0));
  group.add(box(THREE, backW - .15, .13, .07, trimMat, (-5.58 + backRight) / 2, .07, -3.0));
  group.add(box(THREE, .07, .13, 6.14, trimMat, -5.4, .07, 0));
  // 墙裙线
  group.add(box(THREE, backW - .15, .055, .05, trimMat, (-5.58 + backRight) / 2, .98, -3.005));
  group.add(box(THREE, .05, .055, 6.1, trimMat, -5.405, .98, 0));

  // 后墙窗户（3 间后排房间各一扇）+ 左墙一扇小窗
  const winTex = windowTexture(THREE);
  const addWindow = (x, y, z, w, h, rotY = 0) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z); wg.rotation.y = rotY;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: winTex }));
    glass.position.z = .012; wg.add(glass);
    const fw = .07;
    wg.add(box(THREE, w + .16, fw, .1, trimMat, 0, h / 2 + fw / 2, .02));
    wg.add(box(THREE, w + .2, fw + .03, .14, trimMat, 0, -h / 2 - fw / 2, .03));
    wg.add(box(THREE, fw, h + .08, .1, trimMat, -w / 2 - fw / 2, 0, .02));
    wg.add(box(THREE, fw, h + .08, .1, trimMat, w / 2 + fw / 2, 0, .02));
    wg.add(box(THREE, .04, h, .07, trimMat, 0, 0, .035));
    wg.add(box(THREE, w, .04, .07, trimMat, 0, 0, .035));
    group.add(wg);
  };
  addWindow(-3.7, 1.38, -3.01, 1.35, 1.02);
  addWindow(0, 1.38, -3.01, 1.45, 1.02);
  addWindow(3.7, 1.38, -3.01, 1.35, 1.02);
  addWindow(-5.41, 1.42, 0.65, 1.15, .86, Math.PI / 2);
  if (tier >= 3) addWindow(7.1, 1.38, -3.01, 1.35, 1.02);
  if (tier >= 4) addWindow(10.0, 1.38, -3.01, 1.35, 1.02);

  // 内墙（cutaway 低墙）与门洞
  const innerH = WALL_HEIGHT_INNER;
  const addInnerWall = (x0, x1, z0, z1, y = innerH / 2) => {
    const w = Math.max(.08, x1 - x0), d = Math.max(.08, z1 - z0);
    const m = box(THREE, w, innerH, d, wallInnerMat, (x0 + x1) / 2, y, (z0 + z1) / 2);
    m.castShadow = true; group.add(m);
    group.add(box(THREE, w + .04, .05, d + .04, trimMat, (x0 + x1) / 2, innerH + .025, (z0 + z1) / 2, false));
  };
  // 竖墙 x=-1.9（主卧|次卧，门 z -2.55..-1.05）
  addInnerWall(-1.96, -1.84, -3.1, -2.55);
  addInnerWall(-1.96, -1.84, -1.05, -0.1);
  // 竖墙 x=1.9（次卧|厨房 门 z -2.55..-1.05；客厅|阳台 门 z .45..1.95）
  addInnerWall(1.84, 1.96, -3.1, -2.55);
  addInnerWall(1.84, 1.96, -1.05, -0.1);
  addInnerWall(1.84, 1.96, -0.1, 0.45);
  addInnerWall(1.84, 1.96, 1.95, 3.1);
  // 横墙 z=-0.1：主卧|客厅 门 x -4.45..-2.45
  addInnerWall(-5.5, -4.45, -0.16, -0.04);
  addInnerWall(-2.45, -1.9, -0.16, -0.04);
  // 次卧|客厅 门 x -1.3..0.45
  addInnerWall(-1.9, -1.3, -0.16, -0.04);
  addInnerWall(0.45, 1.9, -0.16, -0.04);
  // 厨房|阳台 门 x 2.35..4.25
  addInnerWall(1.9, 2.35, -0.16, -0.04);
  addInnerWall(4.25, 5.5, -0.16, -0.04);
  // H2–H4 扩展内墙与门洞（与核心 DOORS 一致）
  if (tier >= 2) {
    addInnerWall(5.44, 5.56, -0.1, 0.45);
    addInnerWall(5.44, 5.56, 1.95, 3.1);
  }
  if (tier >= 3) {
    addInnerWall(5.44, 5.56, -3.1, -2.55);
    addInnerWall(5.44, 5.56, -1.05, -0.1);
    addInnerWall(5.5, 5.9, -0.16, -0.04);
    addInnerWall(7.8, 8.7, -0.16, -0.04);
  }
  if (tier >= 4) {
    addInnerWall(8.64, 8.76, -3.1, -2.55);
    addInnerWall(8.64, 8.76, -1.05, -0.1);
    addInnerWall(8.7, 11.3, -0.16, -0.04);
    addInnerWall(8.64, 8.76, -0.04, 3.1, .36);
  }
  // 门洞立柱 + 门槛
  for (const d of DOORS) {
    if (d.wall === 'v') {
      for (const zz of [d.a, d.b]) {
        group.add(box(THREE, .18, innerH + .14, .1, woodMat, d.x, (innerH + .14) / 2, zz));
      }
      group.add(box(THREE, .2, .018, d.b - d.a, trimMat, d.x, .025, (d.a + d.b) / 2, false));
    } else {
      for (const xx of [d.a, d.b]) {
        group.add(box(THREE, .1, innerH + .14, .18, woodMat, xx, (innerH + .14) / 2, d.z));
      }
      group.add(box(THREE, d.b - d.a, .018, .2, trimMat, (d.a + d.b) / 2, .025, d.z, false));
    }
  }

  // ===== 入户大门（客厅前沿 cutaway 门廊：矮墙 + 门框 + 门板 + 门垫 + 门牌 + 门廊灯） =====
  {
    const doorMat = std(THREE, 0x8a4a2e, { roughness: .62, clearcoat: .15 });
    const doorPanelMat = std(THREE, 0xa65d3c, { roughness: .55, clearcoat: .2 });
    const matMat = std(THREE, 0x6b4a34, { roughness: .95 });
    const entry = new THREE.Group(); entry.name = 'front-entrance';
    const doorX = .35, wallH = .6, wallZ = 3.1;
    // 矮墙两翼（与右侧 cutaway 矮墙风格一致）
    for (const [cx, w] of [[-.305, .41], [1.005, .41]]) {
      entry.add(box(THREE, w, wallH, .14, wallMat, cx, wallH / 2, wallZ));
      entry.add(box(THREE, w + .05, .055, .19, trimMat, cx, wallH + .025, wallZ));
      entry.add(box(THREE, w + .02, .09, .16, trimMat, cx, .045, wallZ));
    }
    // 门槛与门框（加高门廊，和室内墙同比例）
    entry.add(box(THREE, 1.02, .05, .2, woodMat, doorX, .035, wallZ));
    for (const px of [-.15, .85]) entry.add(box(THREE, .11, 1.42, .19, trimMat, px, .71, wallZ));
    entry.add(box(THREE, 1.11, .13, .19, trimMat, doorX, 1.37, wallZ));
    entry.add(box(THREE, 1.01, .035, .21, woodMat, doorX, 1.29, wallZ));
    // 门板（关闭状态，面向 +z 外侧）
    entry.add(box(THREE, .84, 1.25, .075, doorMat, doorX, .66, wallZ - .015));
    const panelOut = wallZ + .028;
    entry.add(box(THREE, .58, .46, .016, doorPanelMat, doorX, .95, panelOut));
    entry.add(box(THREE, .58, .34, .016, doorPanelMat, doorX, .42, panelOut));
    entry.add(box(THREE, .5, .38, .018, doorMat, doorX, .95, panelOut + .008));
    entry.add(box(THREE, .5, .26, .018, doorMat, doorX, .42, panelOut + .008));
    // 黄铜把手 + 锁孔
    entry.add(sph(THREE, .042, brassMat, .67, .68, panelOut + .055));
    entry.add(cyl(THREE, .028, .028, .03, brassMat, .67, .68, panelOut + .032, 12));
    // 门牌 101
    const plateTex = makeCanvasTexture(THREE, 160, 72, (ctx, w, h) => {
      ctx.fillStyle = '#f8edd8'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8b6b3f'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#4a3520'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('101', w / 2, h / 2 + 2);
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(.34, .153), new THREE.MeshBasicMaterial({ map: plateTex }));
    plate.position.set(doorX, 1.37, wallZ + .1); entry.add(plate);
    // 门外台阶
    entry.add(box(THREE, 1.34, .1, .42, std(THREE, 0xb59b7d, { roughness: .92 }), doorX, -.02, wallZ + .28));
    // 门内欢迎地垫
    const matTex = makeCanvasTexture(THREE, 256, 128, (ctx, w, h) => {
      ctx.fillStyle = '#6b4a34'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#d9b262'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#f3e2c4'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('欢迎回家', w / 2, h / 2 + 2);
    });
    const doormat = new THREE.Mesh(new THREE.PlaneGeometry(.96, .46), new THREE.MeshStandardMaterial({ map: matTex, roughness: .95 }));
    doormat.rotation.x = -Math.PI / 2; doormat.position.set(doorX, .034, 2.72); doormat.receiveShadow = true; entry.add(doormat);
    // 门廊壁灯（右翼矮墙外侧）
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffc36b, emissiveIntensity: 1.7, roughness: .4 });
    entry.add(box(THREE, .04, .06, .18, brassMat, .99, .86, wallZ + .17));
    entry.add(box(THREE, .12, .17, .11, lampMat, .99, .76, wallZ + .25));
    entry.add(box(THREE, .17, .04, .16, brassMat, .99, .865, wallZ + .25));
    const entryLight = new THREE.PointLight(0xffc978, 1.8, 2.8, 2); entryLight.position.set(.99, .78, wallZ + .38); entry.add(entryLight);
    group.add(entry);
  }

  // 客厅左墙上的固定全家福（离谱事件焦点）
  const photoGroup = new THREE.Group();
  photoGroup.position.set(-5.385, 1.5, 2.55); photoGroup.rotation.y = Math.PI / 2;
  const pFrame = box(THREE, 1.02, .78, .07, woodMat, 0, 0, 0);
  photoGroup.add(pFrame);
  const photoTex = familyPhotoTexture(THREE);
  const photoMat = new THREE.MeshStandardMaterial({ map: photoTex, roughness: .5 });
  const photoMesh = new THREE.Mesh(new THREE.PlaneGeometry(.86, .63), photoMat);
  photoMesh.position.z = .045; photoGroup.add(photoMesh);
  photoGroup.add(box(THREE, .94, .71, .015, trimMat, 0, 0, .036, false));
  photoMesh.position.z = .048;
  const photoLight = new THREE.PointLight(0xff5a6a, 0, 4.5, 2);
  photoLight.position.set(0, 0, .35); photoGroup.add(photoLight);
  // 多出来的「小叔」：暗色人形剪影，只在高位离谱事件时出现
  const extra = new THREE.Group(); extra.position.set(0, 0, .06); extra.visible = false;
  const exBody = M(THREE, new THREE.ConeGeometry(.13, .34, 10), std(THREE, 0x1d2a32, { roughness: .9 }), .27, -.18, 0);
  const exHead = sph(THREE, .085, std(THREE, 0xe8e4d9, { roughness: .6 }), .27, .06, .01);
  const exEyeL = sph(THREE, .014, std(THREE, 0x111111, { roughness: .2 }), .24, .075, .075);
  const exEyeR = sph(THREE, .014, std(THREE, 0x111111, { roughness: .2 }), .30, .075, .075);
  const exMouth = M(THREE, new THREE.TorusGeometry(.032, .008, 5, 10, Math.PI), std(THREE, 0x7a2e2e, { roughness: .5 }), .27, .03, .078);
  extra.add(exBody, exHead, exEyeL, exEyeR, exMouth);
  extra.traverse(o => { if (o.isMesh) o.castShadow = false; });
  photoGroup.add(extra);
  group.add(photoGroup);

  return {
    group, roomFloors, roomBorders,
    photo: { group: photoGroup, mesh: photoMesh, mat: photoMat, light: photoLight, extra, baseTexture: photoTex },
  };
}

/* ================= 通用角色：假笑脸 ================= */
function addDollFace(THREE, head, f = 1) {
  const white = plastic(THREE, 0xfffaf1, { roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .2 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8e3c3c, roughness: .5 });
  const blush = new THREE.MeshStandardMaterial({ color: 0xf09696, roughness: .8, transparent: true, opacity: .7 });
  const hairMat = head.userData.hairMat;
  for (const s of [-1, 1]) {
    const eye = M(THREE, new THREE.SphereGeometry(.056 * f, 14, 10), white, s * .085 * f, .02 * f, .195 * f);
    eye.scale.set(.92, 1.16, .58); eye.castShadow = false; head.add(eye);
    const pupil = M(THREE, new THREE.SphereGeometry(.022 * f, 10, 8), dark, s * .082 * f, .018 * f, .232 * f);
    pupil.castShadow = false; head.add(pupil);
    const glint = M(THREE, new THREE.SphereGeometry(.006 * f, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .074 * f, .032 * f, .249 * f);
    glint.castShadow = false; head.add(glint);
    if (hairMat) {
      const brow = M(THREE, new THREE.BoxGeometry(.085 * f, .017 * f, .02), hairMat, s * .085 * f, .112 * f, .2 * f);
      brow.rotation.z = s * -.08; brow.castShadow = false; head.add(brow);
    }
    const cheek = M(THREE, new THREE.SphereGeometry(.038 * f, 8, 6), blush, s * .145 * f, -.045 * f, .175 * f);
    cheek.scale.set(1.1, .7, .35); cheek.castShadow = false; head.add(cheek);
  }
  const nose = M(THREE, new THREE.SphereGeometry(.025 * f, 8, 6), plastic(THREE, 0xf2c9a7), 0, -.025 * f, .224 * f);
  nose.scale.set(.9, 1.25, .8); nose.castShadow = false; head.add(nose);
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-.06 * f, -.072 * f, .212 * f),
    new THREE.Vector3(0, -.128 * f, .236 * f),
    new THREE.Vector3(.06 * f, -.072 * f, .212 * f),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 10, .011 * f, 5, false), mouthMat);
  smile.castShadow = false; head.add(smile);
}

/* ================= 角色：家长（一家主君） ================= */
export function buildParent(THREE) {
  const root = new THREE.Group(); root.name = 'parent';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf2c9a7, { roughness: .46, clearcoat: .28 });
  const sweater = plastic(THREE, 0xe2a03d, { roughness: .55, clearcoat: .18 });
  const pants = plastic(THREE, 0x2f5c67, { roughness: .5 });
  const shoe = plastic(THREE, 0x3c2b22, { roughness: .55 });
  const hair = plastic(THREE, 0x38261f, { roughness: .5 });
  const white = plastic(THREE, 0xfffaf1, { roughness: .3 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .115, .64, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.082, .34, 5, 10), pants, 0, -.25, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.115, 10, 8), shoe, 0, -.53, .055);
    foot.scale.set(1, .58, 1.42); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.235, .25, 6, 14), sweater, 0, .98, 0);
  torso.scale.set(1, 1, .82); rig.add(torso);
  rig.add(cyl(THREE, .15, .18, .08, white, 0, 1.28, .015, 14));
  for (let i = 0; i < 2; i++) rig.add(M(THREE, new THREE.SphereGeometry(.024, 6, 5), white, 0, 1.16 - i * .15, .195));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .29, 1.2, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.073, .26, 5, 8), sweater, 0, -.17, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.072, 8, 6), skin, 0, -.385, 0));
    pivot.rotation.z = side * .08; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .09, .1, .13, skin, 0, 1.32, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.49, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.225, 20, 14), skin, 0, 0, 0);
  skull.scale.set(1, 1.06, .96); head.add(skull);
  head.add(M(THREE, new THREE.SphereGeometry(.05, 8, 6), skin, -.225, -.01, 0));
  head.add(M(THREE, new THREE.SphereGeometry(.05, 8, 6), skin, .225, -.01, 0));
  const hairTop = M(THREE, new THREE.SphereGeometry(.238, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .025, -.012);
  hairTop.scale.set(1.01, 1.02, 1.02); head.add(hairTop);
  const hairBack = M(THREE, new THREE.SphereGeometry(.214, 14, 10), hair, 0, .04, -.09);
  hairBack.scale.set(1.02, .82, .8); head.add(hairBack);
  const fringe = M(THREE, new THREE.SphereGeometry(.075, 10, 6), hair, .06, .15, .155);
  fringe.scale.set(1.45, .55, .55); fringe.rotation.z = -.35; head.add(fringe);
  head.userData.hairMat = hair;
  addDollFace(THREE, head, 1);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

/* ================= 角色：儿童（红领巾小学生） ================= */
export function buildChild(THREE) {
  const root = new THREE.Group(); root.name = 'child';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf2c9a7, { roughness: .46, clearcoat: .28 });
  const white = plastic(THREE, 0xf8f6ef, { roughness: .5 });
  const blue = plastic(THREE, 0x3b6d9e, { roughness: .5 });
  const navy = plastic(THREE, 0x27374f, { roughness: .55 });
  const scarf = plastic(THREE, 0xd93c3c, { roughness: .55 });
  const hair = plastic(THREE, 0x23201e, { roughness: .45 });
  const shoe = plastic(THREE, 0x2c2622, { roughness: .55 });
  // 腿（短）
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .085, .42, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.06, .2, 4, 8), navy, 0, -.16, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.085, 8, 6), shoe, 0, -.33, .04);
    foot.scale.set(1, .55, 1.4); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.165, .16, 5, 10), white, 0, .67, 0);
  torso.scale.set(1, 1, .82); rig.add(torso);
  // 蓝色背带 / 校服边
  rig.add(box(THREE, .22, .06, .04, blue, 0, .78, .13));
  rig.add(box(THREE, .22, .06, .04, blue, 0, .64, .14));
  // 红领巾
  const scarfRing = M(THREE, new THREE.TorusGeometry(.125, .035, 6, 14), scarf, 0, .86, .01);
  scarfRing.rotation.x = Math.PI / 2; scarfRing.scale.set(1, .8, 1); rig.add(scarfRing);
  const scarfTail = M(THREE, new THREE.ConeGeometry(.08, .2, 6), scarf, .07, .74, .13);
  scarfTail.rotation.z = .3; rig.add(scarfTail);
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .205, .81, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.052, .17, 4, 8), white, 0, -.12, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.052, 7, 5), skin, 0, -.27, 0));
    pivot.rotation.z = side * .08; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .07, .08, .1, skin, 0, .92, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.02, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.205, 18, 14), skin, 0, 0, 0);
  skull.scale.set(1, 1.04, .95); head.add(skull);
  head.add(M(THREE, new THREE.SphereGeometry(.042, 8, 6), skin, -.205, -.01, 0));
  head.add(M(THREE, new THREE.SphereGeometry(.042, 8, 6), skin, .205, -.01, 0));
  const hairTop = M(THREE, new THREE.SphereGeometry(.222, 18, 10, 0, Math.PI * 2, 0, Math.PI * .56), hair, 0, .02, -.012);
  hairTop.scale.set(1.02, 1.02, 1.02); head.add(hairTop);
  const hairBack = M(THREE, new THREE.SphereGeometry(.205, 14, 10), hair, 0, .04, -.075);
  hairBack.scale.set(1.02, .86, .82); head.add(hairBack);
  const fringe = M(THREE, new THREE.SphereGeometry(.075, 10, 6), hair, -.04, .135, .145);
  fringe.scale.set(1.5, .5, .55); fringe.rotation.z = .25; head.add(fringe);
  head.userData.hairMat = hair;
  addDollFace(THREE, head, .95);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

/* ================= 角色：老人（花白卷发 + 宽睡衣） ================= */
export function buildElder(THREE) {
  const root = new THREE.Group(); root.name = 'elder';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf0c7a4, { roughness: .5, clearcoat: .22 });
  const pajama = plastic(THREE, 0xa58fc6, { roughness: .68, clearcoat: .1 });
  const pajama2 = plastic(THREE, 0xc9b8df, { roughness: .68, clearcoat: .1 });
  const slipper = plastic(THREE, 0x8a5a4a, { roughness: .6 });
  const whiteHair = plastic(THREE, 0xe9e7e2, { roughness: .58 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .105, .56, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.075, .27, 4, 8), pajama, 0, -.2, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.1, 8, 6), slipper, 0, -.43, .045);
    foot.scale.set(1, .55, 1.35); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.215, .22, 6, 12), pajama2, 0, .86, 0);
  torso.scale.set(1, 1, .82); rig.add(torso);
  // 开衫扣子 & 领口
  for (let i = 0; i < 3; i++) rig.add(M(THREE, new THREE.SphereGeometry(.022, 6, 5), plastic(THREE, 0xfaf1df), 0, 1.0 - i * .14, .18));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .265, 1.06, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.068, .24, 4, 8), pajama2, 0, -.15, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.064, 8, 6), skin, 0, -.34, 0));
    pivot.rotation.z = side * .1; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .085, .095, .12, skin, 0, 1.14, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.31, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.21, 18, 14), skin, 0, 0, 0);
  skull.scale.set(1, 1.05, .96); head.add(skull);
  head.add(M(THREE, new THREE.SphereGeometry(.048, 8, 6), skin, -.21, -.01, 0));
  head.add(M(THREE, new THREE.SphereGeometry(.048, 8, 6), skin, .21, -.01, 0));
  // 花白卷发（蓬松球簇）
  const curls = [[0, .17, -.03, .13], [-.15, .12, -.02, .1], [.15, .12, -.02, .1], [-.21, .02, -.04, .085], [.21, .02, -.04, .085],
    [-.12, .1, .1, .075], [.12, .1, .1, .075], [0, .07, -.15, .12], [-.18, .12, -.1, .085], [.18, .12, -.1, .085]];
  for (const [x, y, z, r] of curls) head.add(M(THREE, new THREE.SphereGeometry(r, 10, 8), whiteHair, x, y, z));
  // 小眼镜
  const glassMat = std(THREE, 0xd9b262, { roughness: .3, metalness: .55 });
  for (const s of [-1, 1]) {
    const ring = M(THREE, new THREE.TorusGeometry(.06, .009, 5, 14), glassMat, s * .085, .02, .212);
    ring.castShadow = false; head.add(ring);
  }
  head.add(box(THREE, .06, .01, .012, glassMat, 0, .02, .222));
  head.userData.hairMat = whiteHair;
  addDollFace(THREE, head, .93);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

/* ================= 宠物：柴犬 ================= */
export function buildDog(THREE) {
  const root = new THREE.Group(); root.name = 'dog';
  const rig = new THREE.Group(); root.add(rig);
  const fur = plastic(THREE, 0xd9ad79, { roughness: .62, clearcoat: .08 });
  const furLight = plastic(THREE, 0xf1ddc0, { roughness: .62 });
  const furDark = plastic(THREE, 0x7d5335, { roughness: .58 });
  const black = new THREE.MeshStandardMaterial({ color: 0x181414, roughness: .18 });
  const white = plastic(THREE, 0xfffbf2, { roughness: .28 });
  const tongue = plastic(THREE, 0xe58a8a, { roughness: .5 });
  const body = M(THREE, new THREE.CapsuleGeometry(.2, .34, 6, 12), fur, 0, .45, -.05);
  body.rotation.x = Math.PI / 2; rig.add(body);
  const chest = M(THREE, new THREE.SphereGeometry(.17, 12, 10), furLight, 0, .43, .2);
  chest.scale.set(.95, 1.05, .7); rig.add(chest);
  const head = new THREE.Group(); head.position.set(0, .64, .33); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.185, 18, 14), fur, 0, 0, 0); skull.scale.set(1, .96, .96); head.add(skull);
  for (const s of [-1, 1]) {
    const ear = M(THREE, new THREE.ConeGeometry(.08, .17, 6), furDark, s * .135, .15, -.015); ear.rotation.z = s * -.28; head.add(ear);
    const inner = M(THREE, new THREE.ConeGeometry(.042, .09, 5), tongue, s * .135, .14, .01); inner.rotation.z = s * -.28; inner.castShadow = false; head.add(inner);
  }
  const snout = M(THREE, new THREE.SphereGeometry(.105, 12, 10), furLight, 0, -.05, .17); snout.scale.set(1.12, .78, 1.2); head.add(snout);
  head.add(M(THREE, new THREE.SphereGeometry(.042, 8, 6), black, 0, -.012, .29));
  for (const s of [-1, 1]) {
    const eye = M(THREE, new THREE.SphereGeometry(.048, 12, 10), white, s * .08, .05, .15); eye.scale.set(.95, 1.1, .65); eye.castShadow = false; head.add(eye);
    const pupil = M(THREE, new THREE.SphereGeometry(.025, 10, 8), black, s * .078, .048, .182); pupil.castShadow = false; head.add(pupil);
  }
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-.05, -.098, .25), new THREE.Vector3(0, -.14, .278), new THREE.Vector3(.05, -.098, .25),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 8, .009, 5, false), black); smile.castShadow = false; head.add(smile);
  const tongueMesh = M(THREE, new THREE.SphereGeometry(.032, 8, 6), tongue, 0, -.145, .265); tongueMesh.scale.set(.8, .45, .7); head.add(tongueMesh);
  const collar = M(THREE, new THREE.TorusGeometry(.15, .033, 6, 16), plastic(THREE, 0xd95050, { roughness: .45 }), 0, .49, .27); collar.rotation.x = Math.PI / 2; rig.add(collar);
  const legs = [];
  for (const p of [[-.135, .31, .2], [.135, .31, .2], [-.135, .31, -.28], [.135, .31, -.28]]) {
    const pivot = new THREE.Group(); pivot.position.set(p[0], p[1], p[2]);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.054, .2, 4, 8), fur, 0, -.13, 0));
    const paw = M(THREE, new THREE.SphereGeometry(.07, 8, 6), furLight, 0, -.29, .02); paw.scale.set(1, .55, 1.3); pivot.add(paw);
    rig.add(pivot); legs.push(pivot);
  }
  const tail = new THREE.Group(); tail.position.set(0, .55, -.47); rig.add(tail);
  const tailMesh = M(THREE, new THREE.CapsuleGeometry(.054, .24, 4, 8), fur, 0, .12, -.04); tailMesh.rotation.x = -.55; tail.add(tailMesh);
  tail.add(M(THREE, new THREE.SphereGeometry(.06, 8, 6), furLight, 0, .25, -.12));
  tail.rotation.z = .25;
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, legs, tail };
  return root;
}

/* ================= 新角色：伴侣 / 当家主母 / 青少年 / 婴儿 / 70 前老人 ================= */
export function buildParentLady(THREE) {
  const root = new THREE.Group(); root.name = 'parentLady';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf2c9a7, { roughness: .46, clearcoat: .28 });
  const blouse = plastic(THREE, 0xe6d9c8, { roughness: .6, clearcoat: .12 });
  const apron = plastic(THREE, 0x8ba58f, { roughness: .78 });
  const skirt = plastic(THREE, 0x3f5c61, { roughness: .62 });
  const shoe = plastic(THREE, 0x3c2b22, { roughness: .55 });
  const hair = plastic(THREE, 0x2e221d, { roughness: .45 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .1, .44, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.06, .26, 4, 8), plastic(THREE, 0xefe7da, { roughness: .7 }), 0, -.18, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.09, 8, 6), shoe, 0, -.39, .045); foot.scale.set(1, .55, 1.38); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  // 长裙 + 围裙
  rig.add(M(THREE, new THREE.CylinderGeometry(.19, .31, .72, 16), skirt, 0, .56, 0));
  const torso = M(THREE, new THREE.CapsuleGeometry(.2, .22, 6, 12), blouse, 0, 1.02, 0); torso.scale.set(1, 1, .82); rig.add(torso);
  rig.add(box(THREE, .25, .52, .03, apron, 0, .84, .2));
  rig.add(box(THREE, .3, .06, .035, apron, 0, 1.08, .205));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .265, 1.2, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.06, .25, 4, 8), blouse, 0, -.16, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.06, 8, 6), skin, 0, -.36, 0));
    pivot.rotation.z = side * .1; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .082, .09, .15, skin, 0, 1.31, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.49, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.22, 20, 14), skin, 0, 0, 0); skull.scale.set(1, 1.05, .95); head.add(skull);
  // 盘发 + 发髻
  const cap = M(THREE, new THREE.SphereGeometry(.235, 18, 10, 0, Math.PI * 2, 0, Math.PI * .54), hair, 0, .03, -.015); head.add(cap);
  const backHair = M(THREE, new THREE.SphereGeometry(.22, 14, 10), hair, 0, .02, -.08); backHair.scale.set(1.02, .9, .78); head.add(backHair);
  head.add(M(THREE, new THREE.SphereGeometry(.115, 12, 10), hair, 0, .21, -.12));
  const fringe = M(THREE, new THREE.SphereGeometry(.07, 8, 6), hair, -.02, .155, .15); fringe.scale.set(1.5, .45, .5); head.add(fringe);
  head.userData.hairMat = hair;
  addDollFace(THREE, head, 1.04);
  // 围裙口袋里的锅铲
  const turner = M(THREE, new THREE.CylinderGeometry(.012, .014, .32, 6), plastic(THREE, 0xb7c0c4, { roughness: .4, metalness: .35 }), .14, .82, .22); turner.rotation.z = -.2; rig.add(turner);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

export function buildPartner(THREE) {
  const root = new THREE.Group(); root.name = 'partner';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf2c9a7, { roughness: .46, clearcoat: .26 });
  const cardigan = plastic(THREE, 0x6f7fb8, { roughness: .62, clearcoat: .12 });
  const shirt = plastic(THREE, 0xf4efe4, { roughness: .7 });
  const pants = plastic(THREE, 0x4b4038, { roughness: .65 });
  const shoe = plastic(THREE, 0x2c2521, { roughness: .55 });
  const hair = plastic(THREE, 0x40302a, { roughness: .5 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .105, .62, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.075, .33, 4, 8), pants, 0, -.24, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.1, 8, 6), shoe, 0, -.5, .05); foot.scale.set(1, .55, 1.4); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.215, .24, 6, 12), cardigan, 0, .97, 0); torso.scale.set(1, 1, .82); rig.add(torso);
  rig.add(box(THREE, .12, .36, .035, shirt, 0, 1.06, .175));
  for (let i = 0; i < 3; i++) rig.add(M(THREE, new THREE.SphereGeometry(.018, 6, 5), plastic(THREE, 0x3d342c), 0, 1.06 - i * .1, .2));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .275, 1.18, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.065, .25, 4, 8), cardigan, 0, -.16, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.064, 8, 6), skin, 0, -.355, 0));
    pivot.rotation.z = side * .07; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .082, .09, .16, skin, 0, 1.31, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.215, 20, 14), skin, 0, 0, 0); skull.scale.set(1, 1.06, .96); head.add(skull);
  const cap = M(THREE, new THREE.SphereGeometry(.228, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .025, -.012); head.add(cap);
  const back = M(THREE, new THREE.SphereGeometry(.21, 14, 10), hair, 0, .04, -.085); back.scale.set(1.02, .84, .8); head.add(back);
  const part = M(THREE, new THREE.SphereGeometry(.075, 10, 6), hair, .04, .16, .15); part.scale.set(1.5, .5, .55); part.rotation.z = .3; head.add(part);
  head.userData.hairMat = hair;
  addDollFace(THREE, head, 1);
  // 永远端着的马克杯
  const mug = M(THREE, new THREE.CylinderGeometry(.045, .04, .085, 12), plastic(THREE, 0xf0e9db, { roughness: .4 }), -.36, .78, .05);
  rig.add(mug);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

export function buildTeen(THREE) {
  const root = new THREE.Group(); root.name = 'teen';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf1c7a4, { roughness: .46, clearcoat: .25 });
  const jacket = plastic(THREE, 0x33486c, { roughness: .58 });
  const white = plastic(THREE, 0xf1f2ef, { roughness: .65 });
  const pants = plastic(THREE, 0x222a36, { roughness: .62 });
  const shoe = plastic(THREE, 0xe6e7e3, { roughness: .5 });
  const hair = plastic(THREE, 0x2a2320, { roughness: .5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x5f4b62, roughness: .8, transparent: true, opacity: .65 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .1, .6, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.07, .3, 4, 8), pants, 0, -.22, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.095, 8, 6), shoe, 0, -.46, .05); foot.scale.set(1, .55, 1.42); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.195, .23, 6, 12), jacket, 0, .93, 0); torso.scale.set(1, 1, .8); rig.add(torso);
  rig.add(box(THREE, .16, .3, .03, white, 0, 1.02, .17));
  rig.add(box(THREE, .04, .26, .035, jacket, 0, 1.0, .185));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .25, 1.12, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.058, .24, 4, 8), jacket, 0, -.15, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.056, 8, 6), skin, 0, -.33, 0));
    pivot.rotation.z = side * .08; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  // 手机黏在右手
  const phone = M(THREE, new THREE.BoxGeometry(.075, .14, .015), std(THREE, 0x10131a, { roughness: .25, emissive: 0x2e6da8, emissiveIntensity: .5 }), 0, -.39, .05);
  rightArm.add(phone);
  const thumb = M(THREE, new THREE.SphereGeometry(.018, 6, 5), skin, .03, -.36, .09); rightArm.add(thumb);
  rig.add(cyl(THREE, .074, .08, .13, skin, 0, 1.21, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.38, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.2, 18, 14), skin, 0, 0, 0); skull.scale.set(1, 1.06, .95); head.add(skull);
  const cap = M(THREE, new THREE.SphereGeometry(.215, 18, 10, 0, Math.PI * 2, 0, Math.PI * .58), hair, 0, .025, -.012); head.add(cap);
  const back = M(THREE, new THREE.SphereGeometry(.2, 14,10), hair, 0, .03, -.075); back.scale.set(1.02, .86, .8); head.add(back);
  const fringe = M(THREE, new THREE.SphereGeometry(.08, 10, 6), hair, -.03, .13, .14); fringe.scale.set(1.5, .6, .55); fringe.rotation.z = .25; head.add(fringe);
  head.userData.hairMat = hair;
  addDollFace(THREE, head, .96);
  // 黑眼圈
  for (const s of [-1, 1]) {
    const bag = M(THREE, new THREE.SphereGeometry(.045, 8, 6), dark, s * .082, -.005, .195);
    bag.scale.set(1.25, .55, .3); bag.castShadow = false; head.add(bag);
  }
  // 连帽卫衣的帽子
  const hood = M(THREE, new THREE.SphereGeometry(.19, 12, 8), jacket, 0, .98, -.15); hood.scale.set(1.2, .6, .55); rig.add(hood);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

export function buildBaby(THREE) {
  const root = new THREE.Group(); root.name = 'baby';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf4cdae, { roughness: .42, clearcoat: .3 });
  const onesie = plastic(THREE, 0xf2c14e, { roughness: .7 });
  const onesie2 = plastic(THREE, 0xfaf3e4, { roughness: .7 });
  const hair = plastic(THREE, 0x3b2b24, { roughness: .5 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .085, .18, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.052, .07, 4, 8), onesie, 0, -.05, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.06, 8, 6), onesie2, 0, -.105, .025); foot.scale.set(1, .6, 1.25); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.13, .12, 5, 10), onesie, 0, .28, 0); torso.scale.set(1, 1, .86); rig.add(torso);
  // 围兜
  rig.add(M(THREE, new THREE.CircleGeometry(.085, 12), onesie2, 0, .3, .13));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .155, .33, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.04, .08, 4, 8), onesie, 0, -.055, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.042, 8, 6), skin, 0, -.13, 0));
    pivot.rotation.z = side * .16; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .055, .06, .05, skin, 0, .38, 0, 10));
  const head = new THREE.Group(); head.position.set(0, .49, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.165, 20, 14), skin, 0, 0, 0); skull.scale.set(1.02, 1, .96); head.add(skull);
  const cap = M(THREE, new THREE.SphereGeometry(.172, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5), hair, 0, .03, -.01); head.add(cap);
  head.add(M(THREE, new THREE.SphereGeometry(.032, 8, 6), hair, 0, .16, .035));
  head.userData.hairMat = hair;
  addDollFace(THREE, head, 1.12);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

export function buildElderY(THREE) {
  const root = new THREE.Group(); root.name = 'elderY';
  const rig = new THREE.Group(); root.add(rig);
  const skin = plastic(THREE, 0xf0c6a2, { roughness: .5, clearcoat: .2 });
  const tracksuit = plastic(THREE, 0xc94f5c, { roughness: .55 });
  const stripe = plastic(THREE, 0xf6efe2, { roughness: .6 });
  const pants = plastic(THREE, 0xe7e2d8, { roughness: .68 });
  const shoe = plastic(THREE, 0xf3f1ec, { roughness: .55 });
  const silver = plastic(THREE, 0xdcdcd6, { roughness: .55 });
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .1, .58, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.068, .28, 4, 8), pants, 0, -.2, 0));
    const foot = M(THREE, new THREE.SphereGeometry(.09, 8, 6), shoe, 0, -.43, .045); foot.scale.set(1, .55, 1.35); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);
  const torso = M(THREE, new THREE.CapsuleGeometry(.2, .22, 6, 12), tracksuit, 0, .88, 0); torso.scale.set(1, 1, .82); rig.add(torso);
  rig.add(box(THREE, .035, .44, .035, stripe, 0, .9, .18));
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .255, 1.06, 0);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.06, .23, 4, 8), tracksuit, 0, -.15, 0));
    pivot.add(M(THREE, new THREE.SphereGeometry(.06, 8, 6), skin, 0, -.33, 0));
    pivot.rotation.z = side * .1; rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);
  rig.add(cyl(THREE, .08, .09, .12, skin, 0, 1.16, 0, 10));
  const head = new THREE.Group(); head.position.set(0, 1.33, 0); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.2, 18, 14), skin, 0, 0, 0); skull.scale.set(1, 1.05, .95); head.add(skull);
  const hairCap = M(THREE, new THREE.SphereGeometry(.21, 16, 10, 0, Math.PI * 2, 0, Math.PI * .45), silver, 0, .035, -.02); head.add(hairCap);
  for (const [x, y, z] of [[-.14,.13,.06],[.14,.13,.06],[0,.17,.08]]) head.add(M(THREE, new THREE.SphereGeometry(.065, 8, 6), silver, x, y, z));
  head.userData.hairMat = silver;
  addDollFace(THREE, head, .93);
  // 腰间小音箱
  rig.add(box(THREE, .14, .1, .08, std(THREE, 0x2c3038, { roughness: .5 }), .17, .76, .02));
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg };
  return root;
}

/* ================= 新宠物：黑猫 / 三只荷兰猪 / 鹦鹉 ================= */
export function buildCat(THREE) {
  const root = new THREE.Group(); root.name = 'cat';
  const rig = new THREE.Group(); root.add(rig);
  const fur = plastic(THREE, 0x181a20, { roughness: .24, clearcoat: .55 });
  const fur2 = plastic(THREE, 0x272a32, { roughness: .3, clearcoat: .4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: .08 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const body = M(THREE, new THREE.CapsuleGeometry(.135, .26, 6, 12), fur, 0, .28, -.03); body.rotation.x = Math.PI / 2; rig.add(body);
  const head = new THREE.Group(); head.position.set(0, .38, .23); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.135, 18, 14), fur2, 0, 0, 0); skull.scale.set(1.02, .96, .96); head.add(skull);
  for (const s of [-1, 1]) {
    const ear = M(THREE, new THREE.ConeGeometry(.065, .13, 5), fur, s * .095, .115, -.01); ear.rotation.z = s * -.16; head.add(ear);
    const eye = M(THREE, new THREE.SphereGeometry(.035, 12, 10), black, s * .055, .02, .115); eye.castShadow = false; head.add(eye);
    const glint = M(THREE, new THREE.SphereGeometry(.008, 6, 5), white, s * .05, .032, .142); glint.castShadow = false; head.add(glint);
  }
  head.add(M(THREE, new THREE.SphereGeometry(.015, 6, 5), black, 0, -.025, .14));
  const legs = [];
  for (const p of [[-.09, .17, .14], [.09, .17, .14], [-.09, .17, -.22], [.09, .17, -.22]]) {
    const pivot = new THREE.Group(); pivot.position.set(p[0], p[1], p[2]);
    pivot.add(M(THREE, new THREE.CapsuleGeometry(.035, .13, 4, 8), fur, 0, -.085, 0));
    const paw = M(THREE, new THREE.SphereGeometry(.048, 8, 6), fur2, 0, -.19, .018); paw.scale.set(1, .55, 1.25); pivot.add(paw);
    rig.add(pivot); legs.push(pivot);
  }
  const tail = new THREE.Group(); tail.position.set(0, .31, -.36); rig.add(tail);
  const tm = M(THREE, new THREE.CapsuleGeometry(.036, .28, 4, 8), fur, 0, .11, -.05); tm.rotation.x = -.6; tail.add(tm);
  tail.add(M(THREE, new THREE.SphereGeometry(.04, 8, 6), fur2, 0, .25, -.15));
  // 红色项圈与铃铛
  const collar = M(THREE, new THREE.TorusGeometry(.115, .024, 6, 16), plastic(THREE, 0xb93b3b, { roughness: .45 }), 0, .31, .16); collar.rotation.x = Math.PI / 2; rig.add(collar);
  rig.add(M(THREE, new THREE.SphereGeometry(.03, 8, 6), plastic(THREE, 0xe2bd55, { roughness: .3, metalness: .5 }), 0, .28, .275));
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, legs, tail };
  return root;
}

export function buildGuineaPig(THREE) {
  const root = new THREE.Group(); root.name = 'gpig';
  const rig = new THREE.Group(); root.add(rig);
  const palette = [0xd99a5f, 0xe6d3b8, 0x9a6a47];
  const black = new THREE.MeshStandardMaterial({ color: 0x080808, roughness: .12 });
  const heads = new THREE.Group(); heads.position.set(0, .19, .04); rig.add(heads);
  const offs = [-.25, 0, .25];
  offs.forEach((ox, i) => {
    const fur = plastic(THREE, palette[i % palette.length], { roughness: .95 });
    const light = plastic(THREE, 0xf2e6d4, { roughness: .95 });
    const body = M(THREE, new THREE.SphereGeometry(.125, 14, 10), fur, ox, .15, -.04); body.scale.set(.92, .92, 1.3); rig.add(body);
    rig.add(M(THREE, new THREE.SphereGeometry(.09, 10, 8), light, ox, .11, .03));
    // 每只的小耳朵与黑豆眼（全部装进 heads 组，转头完全同步）
    for (const s of [-1, 1]) {
      const ear = M(THREE, new THREE.SphereGeometry(.035, 8, 6), fur, ox + s * .06, .055, .11); ear.scale.set(1, 1.3, .45); heads.add(ear);
      const eye = M(THREE, new THREE.SphereGeometry(.024, 10, 8), black, ox + s * .048, .015, .135); eye.castShadow = false; heads.add(eye);
    }
    const nose = M(THREE, new THREE.SphereGeometry(.018, 8, 6), plastic(THREE, 0xc98787, { roughness: .6 }), ox, -.025, .155); heads.add(nose);
    for (const s of [-1, 1]) rig.add(M(THREE, new THREE.SphereGeometry(.04, 8, 6), light, ox + s * .075, .04, .08));
  });
  // 啃了一半的纸箱角
  const boxCard = M(THREE, new THREE.BoxGeometry(.5, .07, .28), plastic(THREE, 0xc7a579, { roughness: .95 }), 0, .035, .12);
  boxCard.rotation.y = .15; rig.add(boxCard);
  const tail = new THREE.Group(); rig.add(tail);
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head: heads, legs: [], tail };
  return root;
}

export function buildParrot(THREE) {
  const root = new THREE.Group(); root.name = 'parrot';
  const rig = new THREE.Group(); root.add(rig);
  const green = plastic(THREE, 0x39b56b, { roughness: .5 });
  const red = plastic(THREE, 0xd94b4b, { roughness: .5 });
  const blue = plastic(THREE, 0x398fd9, { roughness: .5 });
  const yellow = plastic(THREE, 0xf2c94c, { roughness: .45 });
  const orange = plastic(THREE, 0xf08c35, { roughness: .45 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: .15 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const body = M(THREE, new THREE.CapsuleGeometry(.12, .2, 6, 12), green, 0, .32, 0); body.scale.set(1, 1, .9); rig.add(body);
  rig.add(M(THREE, new THREE.SphereGeometry(.1, 10, 8), red, 0, .32, .065));
  const head = new THREE.Group(); head.position.set(0, .52, .02); rig.add(head);
  const skull = M(THREE, new THREE.SphereGeometry(.135, 18, 14), green, 0, 0, 0); head.add(skull);
  const crest = M(THREE, new THREE.ConeGeometry(.055, .15, 6), yellow, 0, .14, -.04); crest.rotation.x = -.45; head.add(crest);
  // 大弯喙
  const beak = M(THREE, new THREE.ConeGeometry(.055, .13, 8), orange, 0, -.02, .15); beak.rotation.x = Math.PI / 2; head.add(beak);
  head.add(M(THREE, new THREE.SphereGeometry(.035, 8, 6), orange, 0, -.055, .12));
  for (const s of [-1, 1]) {
    const eye = M(THREE, new THREE.SphereGeometry(.03, 10, 8), black, s * .075, .025, .095); eye.castShadow = false; head.add(eye);
    const glint = M(THREE, new THREE.SphereGeometry(.007, 6, 5), white, s * .07, .035, .12); glint.castShadow = false; head.add(glint);
  }
  // 双翼（可扇动）
  const mkWing = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .115, .36, -.02);
    const w = M(THREE, new THREE.CapsuleGeometry(.055, .2, 4, 8), blue, side * .045, -.08, -.04); w.rotation.z = side * .3; w.rotation.x = -.25; pivot.add(w);
    pivot.rotation.z = side * .12; rig.add(pivot); return pivot;
  };
  const leftWing = mkWing(-1), rightWing = mkWing(1);
  const tail = new THREE.Group(); tail.position.set(0, .23, -.1); rig.add(tail);
  for (const [dx, mat, len] of [[-.035, red, .22], [0, blue, .28], [.035, yellow, .22]]) {
    const f = M(THREE, new THREE.ConeGeometry(.035, len, 5), mat, dx, -.07, -.12); f.rotation.x = -2.65; tail.add(f);
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * .055, .17, .01);
    pivot.add(cyl(THREE, .014, .016, .11, orange, 0, -.055, 0, 6));
    pivot.add(box(THREE, .075, .018, .085, orange, 0, -.115, .025));
    rig.add(pivot); legs.push(pivot);
  }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { rig, head, legs, tail, wings: [leftWing, rightWing] };
  return root;
}

/* ================= 24 件可摆放家具 / 软装 ================= */
const woodA = { color: 0xb98a5b, roughness: .62 };
const woodB = { color: 0x7d5a3b, roughness: .66 };

function buildSofa(THREE) {
  const root = new THREE.Group();
  const fabric = plastic(THREE, 0x3f9992, { roughness: .86, clearcoat: .04 });
  const fabricLight = plastic(THREE, 0x4ba8a0, { roughness: .86, clearcoat: .04 });
  const wood = plastic(THREE, 0x6f4a2f, { roughness: .6 });
  const mustard = plastic(THREE, 0xf0b64a, { roughness: .75, clearcoat: .1 });
  const coral = plastic(THREE, 0xe88770, { roughness: .75, clearcoat: .1 });
  const fluffMat = plastic(THREE, 0xfff7e9, { roughness: .95 });
  for (const [x, z] of [[-1.0, -.27], [1.0, -.27], [-1.0, .27], [1.0, .27]]) root.add(cyl(THREE, .05, .04, .16, wood, x, .08, z, 8));
  root.add(M(THREE, roundedBoxGeo(THREE, 2.34, .26, .82, .12, .035), fabric, 0, .27, 0));
  for (const s of [-1, 1]) root.add(M(THREE, roundedBoxGeo(THREE, .27, .58, .84, .12, .035), fabric, s * 1.19, .52, -.02));
  const back = M(THREE, roundedBoxGeo(THREE, 2.32, .82, .24, .13, .035), fabric, 0, .82, -.33); back.rotation.x = -.06; root.add(back);
  for (const s of [-1, 1]) {
    const bc = M(THREE, roundedBoxGeo(THREE, .98, .5, .18, .14, .035), fabricLight, s * .5, .88, -.2); bc.rotation.x = -.12; root.add(bc);
  }
  const cushions = [];
  for (const s of [-1, 1]) {
    const seat = M(THREE, roundedBoxGeo(THREE, .98, .18, .64, .13, .035), fabricLight, s * .5, .48, .04);
    root.add(seat); cushions.push(seat);
  }
  const p1 = M(THREE, roundedBoxGeo(THREE, .42, .42, .15, .14, .045), mustard, .78, .72, .0); p1.rotation.set(-.18, .12, -.16); root.add(p1);
  const p2 = M(THREE, roundedBoxGeo(THREE, .38, .38, .14, .13, .045), coral, -.76, .7, .02); p2.rotation.set(-.2, -.15, .18); root.add(p2);
  const fluff = new THREE.Group(); fluff.visible = false;
  [[.45, .58, .35, .11], [.64, .55, .4, .085], [.32, .56, .39, .07], [.58, .68, .14, .075], [.78, .56, .3, .06]].forEach(([x, y, z, r], i) => {
    const f = M(THREE, new THREE.SphereGeometry(r, 8, 6), fluffMat, x, y, z);
    f.scale.set(1.2, .75, 1.05); f.rotation.set(i * .7, i * .4, 0); fluff.add(f);
  });
  const bite = M(THREE, new THREE.CircleGeometry(.15, 16), std(THREE, 0x1e5550, { roughness: .9 }), .56, .478, .355);
  bite.rotation.x = -Math.PI / 2; bite.scale.set(1.3, .6, 1); fluff.add(bite);
  root.add(fluff);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.userData = { fluff, cushions };
  return root;
}

function buildTv(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0x9a6d47, { ...woodA });
  root.add(M(THREE, roundedBoxGeo(THREE, 1.55, .36, .44, .06, .025), wood, 0, .3, 0));
  for (const x of [-.62, .62]) root.add(cyl(THREE, .045, .04, .12, plastic(THREE, 0x4d3523), x, .06, 0, 8));
  root.add(box(THREE, .62, .035, .02, std(THREE, 0xd8b88a), -.36, .31, .23));
  root.add(box(THREE, .62, .035, .02, std(THREE, 0xd8b88a), .36, .31, .23));
  root.add(cyl(THREE, .035, .045, .16, plastic(THREE, 0x222222), 0, .57, -.08, 8));
  const bezel = box(THREE, 1.32, .75, .075, plastic(THREE, 0x14171c, { roughness: .3 }), 0, 1.0, -.04);
  root.add(bezel);
  const screenMat = new THREE.MeshBasicMaterial({ map: tvScreenTexture(THREE) });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.22, .66), screenMat);
  screen.position.set(0, 1.0, .0); root.add(screen);
  root.add(box(THREE, 1.5, .07, .46, wood, 0, .51, 0));
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  root.userData = { screen, screenMat };
  return root;
}

function buildCoffee(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0xa87b52, { ...woodA });
  const glassMat = plastic(THREE, 0xa9dbe0, { roughness: .18, clearcoat: .7, transparent: true, opacity: .62 });
  const top = M(THREE, roundedBoxGeo(THREE, .98, .055, .58, .12, .018), glassMat, 0, .43, 0); top.castShadow = false; root.add(top);
  root.add(M(THREE, roundedBoxGeo(THREE, .86, .05, .46, .08, .018), wood, 0, .37, 0));
  for (const [x, z] of [[-.4, -.22], [.4, -.22], [-.4, .22], [.4, .22]]) root.add(cyl(THREE, .03, .035, .36, wood, x, .18, z, 8));
  // 玻璃面上的掌印
  const printMat = std(THREE, 0xffffff, { roughness: .4, transparent: true, opacity: .32 });
  for (const [x, z] of [[-.18, .05], [.02, -.06], [.17, .09]]) {
    const pr = M(THREE, new THREE.CircleGeometry(.045, 10), printMat, x, .462, z, false);
    pr.rotation.x = -Math.PI / 2; pr.scale.set(.7, 1.2, 1); root.add(pr);
  }
  return root;
}

function buildFloorLamp(THREE) {
  const root = new THREE.Group();
  const brass = plastic(THREE, 0xd9b262, { roughness: .35, metalness: .55 });
  const wood = plastic(THREE, 0x6f4a2f);
  root.add(cyl(THREE, .22, .26, .07, wood, 0, .035, 0, 18));
  root.add(cyl(THREE, .026, .03, 1.38, brass, 0, .74, 0, 10));
  const shadeMat = std(THREE, 0xffe0a8, { emissive: 0xffb65e, emissiveIntensity: 1.5, roughness: .7, transparent: true, opacity: .94, side: THREE.DoubleSide });
  const shade = M(THREE, new THREE.CylinderGeometry(.2, .34, .4, 18, 1, true), shadeMat, 0, 1.56, 0); shade.castShadow = true; root.add(shade);
  const light = new THREE.PointLight(0xffc27d, 14, 4.5, 2);
  light.position.set(0, 1.5, 0); root.add(light);
  root.userData = { light, shadeMat };
  return root;
}

function buildFridge(THREE) {
  const root = new THREE.Group();
  const bodyMat = plastic(THREE, 0xf1f3ef, { roughness: .34, clearcoat: .45 });
  const lineMat = std(THREE, 0xb9c1c4, { roughness: .4 });
  root.add(M(THREE, roundedBoxGeo(THREE, .72, 1.55, .64, .09, .035), bodyMat, 0, .8, 0));
  root.add(box(THREE, .69, .025, .03, lineMat, 0, 1.06, .325));
  root.add(box(THREE, .025, .5, .03, lineMat, 0, 1.31, .326));
  root.add(cyl(THREE, .018, .018, .34, plastic(THREE, 0x9aa4a8, { roughness: .3, metalness: .5 }), -.28, 1.3, .345, 8));
  root.add(cyl(THREE, .018, .018, .42, plastic(THREE, 0x9aa4a8, { roughness: .3, metalness: .5 }), -.28, .76, .345, 8));
  for (const y of [.06, 1.56]) for (const x of [-.25, .25]) root.add(cyl(THREE, .03, .03, .06, std(THREE, 0x4d4d4d), x, y, 0, 6));
  // 磁贴全家福小照片
  const mag = [0xe98d75, 0x6fb3a5, 0xf0c15c, 0xb28bd6];
  for (let i = 0; i < 5; i++) {
    root.add(box(THREE, .09, .075, .012, std(THREE, mag[i % mag.length], { roughness: .5 }), -.18 + (i % 3) * .15, 1.22 - Math.floor(i / 3) * .15, .327));
  }
  const mist = new THREE.Group(); mist.visible = false;
  const mistMat = std(THREE, 0x9ef7d2, { roughness: .8, transparent: true, opacity: .42, emissive: 0x4fe0b5, emissiveIntensity: .6 });
  for (const [x, y, z, r] of [[.2, .45, .46, .15], [-.1, .75, .5, .12], [.32, .95, .45, .1], [0, .25, .38, .1]]) mist.add(M(THREE, new THREE.SphereGeometry(r, 8, 6), mistMat, x, y, z));
  const coldLight = new THREE.PointLight(0x7ff0cf, 0, 3.5, 2); coldLight.position.set(0, .9, .6); mist.add(coldLight);
  root.add(mist);
  root.userData = { mist, coldLight };
  return root;
}

function buildStove(THREE) {
  const root = new THREE.Group();
  const cabinet = plastic(THREE, 0xf2eadc, { roughness: .5 });
  const steel = plastic(THREE, 0xbfc5c7, { roughness: .38, metalness: .35 });
  const dark = plastic(THREE, 0x2d3136, { roughness: .35 });
  root.add(M(THREE, roundedBoxGeo(THREE, 1.36, .8, .58, .05, .025), cabinet, 0, .46, 0));
  root.add(box(THREE, 1.38, .06, .61, steel, 0, .89, 0));
  root.add(box(THREE, .56, .04, .02, std(THREE, 0xdce0e2), -.32, .5, .3));
  root.add(box(THREE, .56, .04, .02, std(THREE, 0xdce0e2), .32, .5, .3));
  for (const x of [-.33, .33]) {
    root.add(cyl(THREE, .17, .17, .025, dark, x, .935, .02, 18));
    root.add(cyl(THREE, .12, .12, .02, steel, x, .955, .02, 18));
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x4fc3ff });
    const flame = new THREE.Mesh(new THREE.TorusGeometry(.075, .018, 6, 18), flameMat);
    flame.rotation.x = Math.PI / 2; flame.position.set(x, .975, .02); root.add(flame);
    const flame2 = new THREE.Mesh(new THREE.TorusGeometry(.035, .012, 5, 14), new THREE.MeshBasicMaterial({ color: 0x9be6ff }));
    flame2.rotation.x = Math.PI / 2; flame2.position.set(x, .982, .02); root.add(flame2);
  }
  // 抽油烟机
  const hood = M(THREE, new THREE.CylinderGeometry(.28, .62, .3, 4, 1), steel, 0, 1.62, 0);
  hood.rotation.y = Math.PI / 4; hood.scale.set(1.4, 1, .62); root.add(hood);
  root.add(box(THREE, .32, .52, .26, steel, 0, 2.0, -.04));
  root.userData = { flames: root.children.filter(o => o.isMesh && o.geometry && o.geometry.type === 'TorusGeometry') };
  return root;
}

function buildDining(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0xb98a5b, { ...woodA });
  const cream = plastic(THREE, 0xf3ead9, { roughness: .55 });
  root.add(M(THREE, roundedBoxGeo(THREE, .86, .07, .86, .08, .025), wood, 0, .76, 0));
  root.add(cyl(THREE, .07, .09, .7, wood, 0, .37, 0, 10));
  root.add(M(THREE, roundedBoxGeo(THREE, .56, .05, .56, .04, .02), wood, 0, .05, 0));
  const chairDefs = [[-.6, 0, Math.PI / 2], [.6, 0, -Math.PI / 2], [0, -.6, 0], [0, .6, Math.PI]];
  for (const [x, z, ry] of chairDefs) {
    const ch = new THREE.Group(); ch.position.set(x, 0, z); ch.rotation.y = ry;
    ch.add(M(THREE, roundedBoxGeo(THREE, .32, .055, .32, .05, .02), cream, 0, .45, 0));
    ch.add(box(THREE, .32, .34, .055, cream, 0, .67, -.15));
    for (const [lx, lz] of [[-.12, -.12], [.12, -.12], [-.12, .12], [.12, .12]]) ch.add(cyl(THREE, .022, .025, .42, wood, lx, .21, lz, 6));
    root.add(ch);
  }
  // 桌上同款全家福小卡
  const card = M(THREE, new THREE.PlaneGeometry(.16, .12), new THREE.MeshBasicMaterial({ map: familyPhotoTexture(THREE) }), 0, .82, .04);
  card.rotation.x = -Math.PI / 2; root.add(card);
  return root;
}

function buildDishwasher(THREE) {
  const root = new THREE.Group();
  const bodyMat = plastic(THREE, 0xe5e8e6, { roughness: .32, clearcoat: .4 });
  const steel = plastic(THREE, 0xaeb6ba, { roughness: .34, metalness: .4 });
  root.add(M(THREE, roundedBoxGeo(THREE, .68, .82, .58, .06, .025), bodyMat, 0, .47, 0));
  root.add(box(THREE, .66, .07, .04, steel, 0, .85, .285));
  root.add(box(THREE, .5, .16, .02, std(THREE, 0x2a3740, { roughness: .3 }), 0, .88, .298));
  root.add(sph(THREE, .018, std(THREE, 0x34e08a, { emissive: 0x34e08a, emissiveIntensity: 1.2 }), .23, .92, .305));
  // 玻璃圆门 + 碗碟剪影
  const glassMat = plastic(THREE, 0x6ea8b0, { roughness: .16, clearcoat: .7, transparent: true, opacity: .62 });
  const ring = M(THREE, new THREE.TorusGeometry(.22, .035, 8, 22), steel, 0, .48, .3); root.add(ring);
  const glass = M(THREE, new THREE.CircleGeometry(.21, 22), glassMat, 0, .48, .302, false); root.add(glass);
  const plateMat = std(THREE, 0xfaf6ec, { roughness: .4 });
  for (const [x, y, r] of [[-.06, .50, .12], [.08, .44, .1], [.0, .57, .07]]) {
    const p = M(THREE, new THREE.CylinderGeometry(r, r, .02, 16), plateMat, x, y, .312, false);
    p.rotation.x = Math.PI / 2; root.add(p);
  }
  const glow = new THREE.PointLight(0x9ef7d8, 0, 2.4, 2); glow.position.set(0, .55, .6); root.add(glow);
  root.userData = { glow };
  return root;
}

function buildBedDouble(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0x9d714a, { ...woodA });
  const cream = plastic(THREE, 0xf2ebe0, { roughness: .8, clearcoat: .05 });
  const blanket = plastic(THREE, 0x4f9ca1, { roughness: .78, clearcoat: .08 });
  const pillow = plastic(THREE, 0xfffaf0, { roughness: .82, clearcoat: .05 });
  const frame = M(THREE, roundedBoxGeo(THREE, 1.68, .26, 2.16, .08, .03), wood, 0, .2, 0); root.add(frame);
  root.add(M(THREE, roundedBoxGeo(THREE, 1.7, .82, .14, .08, .03), wood, 0, .6, -1.03));
  root.add(M(THREE, roundedBoxGeo(THREE, 1.56, .22, 1.98, .12, .035), cream, 0, .43, .0));
  const bl = M(THREE, roundedBoxGeo(THREE, 1.54, .1, 1.32, .09, .035), blanket, 0, .55, .3); root.add(bl);
  root.add(box(THREE, 1.56, .06, .18, plastic(THREE, 0xf1e4cc, { roughness: .8 }), 0, .55, -.42));
  for (const s of [-1, 1]) {
    const p = M(THREE, roundedBoxGeo(THREE, .62, .13, .38, .14, .04), pillow, s * .38, .58, -.72);
    p.rotation.x = -.08; root.add(p);
    // 两个凹陷（伪人风：明明没人躺）
    const dent = M(THREE, new THREE.CircleGeometry(.16, 14), std(THREE, 0x9b8f7e, { roughness: .8, transparent: true, opacity: .28 }), s * .34, .61, -.19, false);
    dent.rotation.x = -Math.PI / 2; dent.scale.set(1, .7, 1); root.add(dent);
  }
  for (const [x, z] of [[-.72, -.95], [.72, -.95], [-.72, .95], [.72, .95]]) root.add(cyl(THREE, .045, .04, .12, plastic(THREE, 0x4d3523), x, .06, z, 8));
  return root;
}

function buildNightstand(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0xa87b52, { ...woodA });
  const top = plastic(THREE, 0x8b6240, { ...woodB });
  root.add(M(THREE, roundedBoxGeo(THREE, .48, .4, .42, .045, .02), wood, 0, .3, 0));
  root.add(box(THREE, .52, .05, .45, top, 0, .53, 0));
  root.add(box(THREE, .38, .13, .025, std(THREE, 0xcaa071), 0, .33, .222));
  root.add(sph(THREE, .025, plastic(THREE, 0xd9b262, { metalness: .5, roughness: .3 }), 0, .33, .245));
  for (const [x, z] of [[-.19, -.16], [.19, -.16], [-.19, .16], [.19, .16]]) root.add(cyl(THREE, .022, .025, .12, plastic(THREE, 0x5c4029), x, .06, z, 6));
  // 关不严的抽屉缝隙
  root.add(box(THREE, .39, .015, .03, std(THREE, 0x2c241d), 0, .245, .224));
  return root;
}

function buildNightLight(THREE) {
  const root = new THREE.Group();
  const baseMat = plastic(THREE, 0xf3e3b8, { roughness: .5 });
  const capMat = std(THREE, 0xffe8a6, { emissive: 0xffc85e, emissiveIntensity: 1.4, roughness: .55, side: THREE.DoubleSide });
  root.add(cyl(THREE, .09, .12, .05, baseMat, 0, .025, 0, 14));
  root.add(cyl(THREE, .025, .035, .12, baseMat, 0, .1, 0, 8));
  const cap = M(THREE, new THREE.SphereGeometry(.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * .55), capMat, 0, .17, 0);
  cap.scale.set(1, .78, 1); root.add(cap);
  for (const [x, z] of [[.11, .06], [-.1, .08], [.02, -.13], [-.12, -.06]]) root.add(sph(THREE, .022, capMat, x, .16, z, 6, 5));
  const light = new THREE.PointLight(0xffd88a, 4, 2.4, 2); light.position.set(0, .2, 0); root.add(light);
  root.userData = { light, capMat };
  return root;
}

function buildSleepPillow(THREE) {
  const root = new THREE.Group();
  const mat = plastic(THREE, 0xf3e9d8, { roughness: .88, clearcoat: .02 });
  const body = M(THREE, roundedBoxGeo(THREE, .55, .16, .4, .17, .055), mat, 0, .09, 0);
  root.add(body);
  const faceMat = new THREE.MeshBasicMaterial({ map: pillowFaceTexture(THREE) });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.47, .32), faceMat);
  face.rotation.x = -Math.PI / 2; face.position.set(0, .172, 0); root.add(face);
  return root;
}

function buildChildBed(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0xc79c6b, { ...woodA });
  const cream = plastic(THREE, 0xf4eee4, { roughness: .82, clearcoat: .04 });
  const blanket = plastic(THREE, 0x7db3d8, { roughness: .8 });
  const pillow = plastic(THREE, 0xfffaf2, { roughness: .84 });
  root.add(M(THREE, roundedBoxGeo(THREE, .98, .22, 1.58, .07, .025), wood, 0, .17, 0));
  root.add(M(THREE, roundedBoxGeo(THREE, 1.0, .58, .1, .06, .025), wood, 0, .47, -.76));
  root.add(M(THREE, roundedBoxGeo(THREE, .9, .18, 1.42, .1, .03), cream, 0, .35, 0));
  const bl = M(THREE, roundedBoxGeo(THREE, .88, .08, .92, .08, .03), blanket, 0, .44, .24); root.add(bl);
  const p = M(THREE, roundedBoxGeo(THREE, .5, .11, .28, .12, .035), pillow, 0, .46, -.53); root.add(p);
  // 一只脚趾朝上的拖鞋
  const slipper = M(THREE, new THREE.CapsuleGeometry(.045, .1, 4, 8), plastic(THREE, 0xe98d8d, { roughness: .7 }), .25, .11, .68);
  slipper.rotation.z = Math.PI / 2; root.add(slipper);
  for (const [x, z] of [[-.42, -.68], [.42, -.68], [-.42, .68], [.42, .68]]) root.add(cyl(THREE, .03, .03, .1, plastic(THREE, 0x5d422a), x, .05, z, 6));
  return root;
}

function buildChildDesk(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0xb98a5b, { ...woodA });
  const topMat = plastic(THREE, 0xd2a878, { ...woodA });
  const paperMat = std(THREE, 0xdad1c0, { roughness: .7 });
  // 书桌
  root.add(M(THREE, roundedBoxGeo(THREE, .76, .055, .46, .05, .02), topMat, 0, .63, -.14));
  for (const [x, z] of [[-.32, -.32], [.32, -.32], [-.32, .04], [.32, .04]]) root.add(cyl(THREE, .026, .03, .6, wood, x, .31, z, 6));
  root.add(box(THREE, .58, .11, .03, std(THREE, 0xca9c6c), 0, .53, .07));
  // 桌上作业本
  const paper = M(THREE, new THREE.PlaneGeometry(.36, .27), new THREE.MeshBasicMaterial({ map: paperTexture(THREE) }), .06, .665, -.14);
  paper.rotation.x = -Math.PI / 2; paper.rotation.z = .08; root.add(paper);
  root.add(box(THREE, .04, .018, .14, plastic(THREE, 0xe8c15c, { roughness: .5 }), -.17, .674, -.13));
  // 椅子
  const chair = new THREE.Group(); chair.position.set(0, 0, .25);
  chair.add(M(THREE, roundedBoxGeo(THREE, .32, .05, .3, .05, .02), plastic(THREE, 0x6ea8b5, { roughness: .6 }), 0, .4, 0));
  chair.add(box(THREE, .32, .3, .05, plastic(THREE, 0x6ea8b5, { roughness: .6 }), 0, .6, .14));
  for (const [x, z] of [[-.12, -.11], [.12, -.11], [-.12, .11], [.12, .11]]) chair.add(cyl(THREE, .022, .025, .38, wood, x, .19, z, 6));
  root.add(chair);
  // 桌角刻字（伪人风）
  const textTex = makeCanvasTexture(THREE, 128, 32, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h); ctx.fillStyle = '#5b3925'; ctx.font = 'bold 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('别写了，看镜头', 4, 22);
  });
  const carve = new THREE.Mesh(new THREE.PlaneGeometry(.24, .06), new THREE.MeshBasicMaterial({ map: textTex, transparent: true }));
  carve.rotation.x = -Math.PI / 2; carve.position.set(-.08, .664, .02); root.add(carve);
  root.userData = { paper };
  return root;
}

function buildDeskLamp(THREE) {
  const root = new THREE.Group();
  const brass = plastic(THREE, 0xcdb07a, { roughness: .35, metalness: .5 });
  root.add(cyl(THREE, .1, .12, .035, brass, 0, .018, 0, 14));
  root.add(cyl(THREE, .018, .022, .26, brass, 0, .15, 0, 8));
  const arm = M(THREE, new THREE.CylinderGeometry(.016, .018, .22, 8), brass, .06, .29, 0); arm.rotation.z = -.55; root.add(arm);
  const shadeMat = std(THREE, 0xffe6b0, { emissive: 0xffc96a, emissiveIntensity: 1.6, roughness: .55, side: THREE.DoubleSide });
  const shade = M(THREE, new THREE.CylinderGeometry(.055, .13, .14, 14, 1, true), shadeMat, .12, .36, 0); shade.rotation.z = -.25; root.add(shade);
  const light = new THREE.PointLight(0xffd48a, 4.5, 2.5, 2); light.position.set(.1, .31, 0); root.add(light);
  root.userData = { light, shadeMat };
  return root;
}

function buildHeater(THREE) {
  const root = new THREE.Group();
  const bodyMat = plastic(THREE, 0xeef1f0, { roughness: .34, clearcoat: .4 });
  const steel = plastic(THREE, 0xb6bfc2, { roughness: .35, metalness: .4 });
  root.add(cyl(THREE, .24, .24, 1.08, bodyMat, 0, .58, 0, 20));
  root.add(cyl(THREE, .25, .25, .06, steel, 0, 1.12, 0, 20));
  root.add(cyl(THREE, .25, .25, .06, steel, 0, .05, 0, 20));
  const dispMat = new THREE.MeshBasicMaterial({ map: heaterDisplayTexture(THREE) });
  const disp = new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), dispMat);
  disp.position.set(0, .82, .242); root.add(disp);
  root.add(cyl(THREE, .028, .028, .32, steel, -.16, 1.28, 0, 8));
  root.add(cyl(THREE, .028, .028, .3, steel, .16, 1.27, 0, 8));
  root.add(cyl(THREE, .045, .045, .02, std(THREE, 0x34e08a, { emissive: 0x34e08a, emissiveIntensity: .9 }), .16, .6, .245, 10));
  root.userData = { disp };
  return root;
}

function buildAirPurifier(THREE) {
  const root = new THREE.Group();
  const white = plastic(THREE, 0xf1f3ef, { roughness: .42, clearcoat: .35 });
  const dark = plastic(THREE, 0x242a30, { roughness: .6 });
  const steel = plastic(THREE, 0xb8c1c5, { roughness: .35, metalness: .35 });
  root.add(M(THREE, roundedBoxGeo(THREE, .38, .72, .3, .09, .03), white, 0, .38, 0));
  root.add(box(THREE, .24, .2, .015, dark, 0, .5, .158));
  for (const yy of [.44, .5, .56]) root.add(box(THREE, .2, .018, .012, steel, 0, yy, .167));
  root.add(cyl(THREE, .13, .13, .05, dark, 0, .755, 0, 18));
  root.add(cyl(THREE, .09, .09, .02, steel, 0, .785, 0, 18));
  root.add(sph(THREE, .022, new THREE.MeshStandardMaterial({ color: 0xff5252, emissive: 0xff3030, emissiveIntensity: 1.6 }), .12, .68, .16, 10, 8));
  root.add(box(THREE, .1, .02, .02, plastic(THREE, 0x7ee6c1, { emissive: 0x3ad39b, emissiveIntensity: .7, roughness: .5 }), -.1, .68, .16));
  return root;
}

function buildWasher(THREE) {
  const root = new THREE.Group();
  const white = plastic(THREE, 0xeef1f0, { roughness: .34, clearcoat: .45 });
  const dark = plastic(THREE, 0x20262c, { roughness: .45 });
  const steel = plastic(THREE, 0xaeb8bc, { roughness: .3, metalness: .45 });
  root.add(M(THREE, roundedBoxGeo(THREE, .66, .82, .62, .07, .03), white, 0, .44, 0));
  const ring = M(THREE, new THREE.TorusGeometry(.19, .035, 12, 28), steel, 0, .43, .318); root.add(ring);
  const glass = M(THREE, new THREE.CylinderGeometry(.165, .165, .035, 28), new THREE.MeshStandardMaterial({ color: 0x2b4c58, roughness: .15, metalness: .25, emissive: 0x1b6c72, emissiveIntensity: .35 }), 0, .43, .32);
  glass.rotation.x = Math.PI / 2; root.add(glass);
  root.add(box(THREE, .6, .12, .04, dark, 0, .74, .3));
  root.add(cyl(THREE, .045, .045, .035, steel, .2, .74, .33, 16));
  root.add(box(THREE, .13, .045, .02, new THREE.MeshStandardMaterial({ color: 0x8ff2d0, emissive: 0x42cfa0, emissiveIntensity: .8 }), -.15, .74, .33));
  // 滚筒里模糊的一团衣服
  root.add(sph(THREE, .115, plastic(THREE, 0xd6c3a8, { roughness: .9 }), -.03, .41, .335, 10, 8));
  return root;
}

function buildWardrobe(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0x8f623e, { ...woodA });
  const doorMat = plastic(THREE, 0xa5774e, { ...woodA });
  const brass = plastic(THREE, 0xd9b262, { roughness: .32, metalness: .55 });
  root.add(M(THREE, roundedBoxGeo(THREE, 1.16, 1.8, .5, .05, .025), wood, 0, .93, 0));
  root.add(box(THREE, 1.2, .08, .56, wood, 0, 1.86, 0));
  root.add(box(THREE, 1.04, 1.66, .025, doorMat, -.27, .95, .258));
  root.add(box(THREE, 1.04, 1.66, .025, doorMat, .27, .95, .258));
  root.add(box(THREE, .018, 1.62, .035, plastic(THREE, 0x3a2a1f, { roughness: .8 }), 0, .95, .264));
  root.add(box(THREE, .04, .26, .05, brass, -.07, .98, .29));
  root.add(box(THREE, .04, .26, .05, brass, .07, .98, .29));
  // 门缝夹着的一截袖口
  root.add(box(THREE, .1, .16, .04, plastic(THREE, 0xc9d5e4, { roughness: .9 }), .015, .86, .28));
  for (const [x, z] of [[-.48, -.18], [.48, -.18], [-.48, .18], [.48, .18]]) root.add(cyl(THREE, .035, .04, .08, wood, x, .04, z, 8));
  return root;
}

function buildBookshelf(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0x7f5838, { ...woodA });
  const back = plastic(THREE, 0x6a472c, { roughness: .85 });
  const shelfMat = plastic(THREE, 0x9a6c46, { ...woodA });
  root.add(box(THREE, .96, 1.35, .045, back, 0, .69, -.155));
  root.add(box(THREE, .05, 1.36, .32, wood, -.475, .69, 0));
  root.add(box(THREE, .05, 1.36, .32, wood, .475, .69, 0));
  root.add(box(THREE, .96, .06, .32, wood, 0, 1.35, 0));
  root.add(box(THREE, .96, .06, .32, wood, 0, .03, 0));
  for (const yy of [.36, .69, 1.02]) root.add(box(THREE, .9, .045, .29, shelfMat, 0, yy, 0));
  const palette = [0xc95f4a, 0x4f84b8, 0xd6a64a, 0x5f9c75, 0x8b6bb0, 0xd7d2c4, 0x3f5568, 0xb85f7a];
  let row = 0, x = -.39;
  for (const yy of [.22, .55, .88]) {
    x = -.39;
    for (let i = 0; i < 6; i++) {
      const w = .08 + ((i * 7 + row * 3) % 4) * .015;
      const h = .2 + ((i * 5 + row * 2) % 4) * .025;
      const mat = plastic(THREE, palette[(i + row * 3) % palette.length], { roughness: .8 });
      root.add(box(THREE, w, h, .2, mat, x + w / 2, yy + h / 2, .01));
      x += w + .022;
    }
    row++;
  }
  // 唯一一本书脊朝外的书
  root.add(box(THREE, .16, .05, .2, plastic(THREE, 0xe8dcc0, { roughness: .9 }), .25, 1.075, .03));
  return root;
}

function buildToyBox(THREE) {
  const root = new THREE.Group();
  const body = plastic(THREE, 0x4f9fb5, { roughness: .62 });
  const lid = plastic(THREE, 0xe2a24b, { roughness: .6 });
  root.add(M(THREE, roundedBoxGeo(THREE, .66, .36, .46, .06, .025), body, 0, .19, 0));
  const lidMesh = M(THREE, roundedBoxGeo(THREE, .68, .07, .48, .04, .02), lid, -.02, .385, -.02);
  lidMesh.rotation.x = -.16; root.add(lidMesh);
  root.add(sph(THREE, .09, plastic(THREE, 0xd95959, { roughness: .55 }), .18, .43, .07, 12, 10));
  root.add(box(THREE, .13, .13, .13, plastic(THREE, 0xe5c85b, { roughness: .65 }), -.16, .43, .02));
  root.add(box(THREE, .1, .1, .1, plastic(THREE, 0x7db37e, { roughness: .65 }), .02, .42, -.04));
  // 露出一只玻璃眼珠的小玩偶
  root.add(sph(THREE, .085, plastic(THREE, 0xe9dccb, { roughness: .82 }), -.06, .475, .1, 10, 8));
  root.add(sph(THREE, .018, new THREE.MeshBasicMaterial({ color: 0x1b1b1b }), -.03, .49, .175, 8, 6));
  return root;
}

function buildCatTree(THREE) {
  const root = new THREE.Group();
  const carpet = plastic(THREE, 0xcbb79d, { roughness: .96 });
  const post = plastic(THREE, 0xe3d6c1, { roughness: .92 });
  const dark = plastic(THREE, 0x76604c, { roughness: .9 });
  const mint = plastic(THREE, 0x9fd6c7, { roughness: .72 });
  root.add(M(THREE, roundedBoxGeo(THREE, .74, .08, .74, .08, .03), dark, 0, .04, 0));
  root.add(cyl(THREE, .06, .065, 1.05, post, -.23, .56, -.2, 12));
  root.add(cyl(THREE, .06, .065, .72, post, .22, .4, .18, 12));
  root.add(M(THREE, roundedBoxGeo(THREE, .6, .065, .52, .08, .03), carpet, -.05, .68, -.06));
  // 顶层猫窝
  const bed = M(THREE, new THREE.CylinderGeometry(.25, .22, .14, 18), mint, -.05, 1.18, -.06); root.add(bed);
  root.add(cyl(THREE, .19, .19, .05, plastic(THREE, 0x746a5d, { roughness: .95 }), -.05, 1.24, -.06, 18));
  // 摇晃的小球
  root.add(cyl(THREE, .012, .012, .24, post, .34, .78, .14, 6));
  root.add(sph(THREE, .075, plastic(THREE, 0xd8736a, { roughness: .65 }), .34, .64, .14, 12, 10));
  return root;
}

function buildFishTank(THREE) {
  const root = new THREE.Group();
  const wood = plastic(THREE, 0x6e4a32, { roughness: .7 });
  const steel = plastic(THREE, 0xbfc8ca, { roughness: .3, metalness: .4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xa6e0e6, roughness: .1, metalness: .05, transparent: true, opacity: .28, depthWrite: false });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f9eae, roughness: .2, transparent: true, opacity: .42, emissive: 0x1a6c78, emissiveIntensity: .35 });
  root.add(M(THREE, roundedBoxGeo(THREE, .86, .52, .42, .04, .02), wood, 0, .26, 0));
  root.add(box(THREE, .78, .34, .015, plastic(THREE, 0x2c2018, { roughness: .8 }), 0, .27, .216));
  root.add(box(THREE, .84, .48, .04, glassMat, 0, .78, -.19));
  root.add(box(THREE, .84, .48, .04, glassMat, 0, .78, .19));
  root.add(box(THREE, .04, .48, .38, glassMat, -.42, .78, 0));
  root.add(box(THREE, .04, .48, .38, glassMat, .42, .78, 0));
  root.add(box(THREE, .88, .05, .42, steel, 0, .53, 0));
  root.add(box(THREE, .88, .05, .42, steel, 0, 1.03, 0));
  root.add(box(THREE, .78, .3, .34, waterMat, 0, .8, 0));
  // 金鱼与气泡
  root.add(sph(THREE, .06, plastic(THREE, 0xf08a3c, { roughness: .45 }), .12, .78, .02, 12, 8));
  const tail = M(THREE, new THREE.ConeGeometry(.055, .1, 8), plastic(THREE, 0xf5a623, { roughness: .5 }), .2, .78, .02); tail.rotation.z = Math.PI / 2; root.add(tail);
  for (const [x, y, r] of [[-.18, .82, .022], [-.21, .9, .016], [-.16, .95, .012]]) root.add(sph(THREE, r, plastic(THREE, 0xd9f5f2, { transparent: true, opacity: .55, roughness: .1 }), x, y, .06, 8, 6));
  const glow = new THREE.PointLight(0x5fd6dc, 2.2, 2.2, 2); glow.position.set(0, .85, .15); root.add(glow);
  root.userData = { glow };
  return root;
}

function buildNonSlipMat(THREE) {
  const root = new THREE.Group();
  const base = plastic(THREE, 0x5e8c86, { roughness: .95 });
  const stripe = plastic(THREE, 0xa9cfc4, { roughness: .92 });
  root.add(M(THREE, roundedBoxGeo(THREE, .86, .035, .5, .12, .02), base, 0, .018, 0));
  for (let i = 0; i < 5; i++) root.add(M(THREE, roundedBoxGeo(THREE, .08, .018, .38, .03, .015), stripe, -.3 + i * .15, .042, 0));
  // 边缘卷起 + 一双湿脚印
  const curl = M(THREE, new THREE.CylinderGeometry(.035, .035, .48, 10), base, -.445, .045, 0); curl.rotation.x = Math.PI / 2; root.add(curl);
  const printMat = plastic(THREE, 0x385b58, { roughness: .45 });
  for (const [x, z] of [[.16, -.07], [.16, .09]]) {
    root.add(M(THREE, roundedBoxGeo(THREE, .12, .012, .075, .03, .012), printMat, x, .045, z));
    root.add(M(THREE, roundedBoxGeo(THREE, .075, .012, .05, .02, .012), printMat, x, .045, z + (z < 0 ? -.065 : .065)));
  }
  return root;
}


/* ================= 正式版：代步车与 20 件扩展家具 ================= */
export function buildCar(THREE) {
  const g = new THREE.Group(); g.name = 'family-car';
  const body = std(THREE, 0x6f8f9f, { roughness: .45, metalness: .25 });
  const dark = std(THREE, 0x222a30, { roughness: .35, metalness: .5 });
  const glass = std(THREE, 0x3a5a6b, { roughness: .15, metalness: .4, emissive: 0x213848, emissiveIntensity: .4 });
  g.add(M(THREE, roundedBoxGeo(THREE, 2.2, .55, 1.1, .14, .05), body, 0, .52, 0));
  g.add(M(THREE, roundedBoxGeo(THREE, 1.15, .5, 1.0, .12, .05), body, -.1, .95, 0));
  g.add(box(THREE, 1.0, .34, 1.02, glass, -.1, .97, 0));
  for (const [x, z] of [[-.7, .55], [-.7, -.55], [.7, .55], [.7, -.55]]) {
    const w = cyl(THREE, .24, .24, .18, dark, x, .26, z, 16); w.rotation.x = Math.PI / 2; g.add(w);
  }
  for (const z of [-.34, .34]) g.add(sph(THREE, .07, std(THREE, 0xfff3c4, { emissive: 0xffd27a, emissiveIntensity: 1.2 }), 1.1, .56, z));
  // 后座三个同款人头枕（伪人风细节）
  for (const z of [-.28, 0, .28]) g.add(M(THREE, new THREE.SphereGeometry(.11, 10, 8), std(THREE, 0xe8e1d4, { roughness: .8 }), -.35, 1.02, z));
  return g;
}
function buildRug(THREE) {
  const g = new THREE.Group();
  const red = std(THREE, 0x8d3f37, { roughness: .95 });
  g.add(box(THREE, 2.15, .035, 1.45, red, 0, .025, 0));
  g.add(box(THREE, 1.85, .012, 1.15, std(THREE, 0xd8b08a, { roughness: .95 }), 0, .048, 0));
  g.add(box(THREE, .7, .014, .3, std(THREE, 0x5f2c2a), 0, .056, 0));
  return g;
}
function buildRobotVacuum(THREE) {
  const g = new THREE.Group();
  g.add(cyl(THREE, .23, .23, .08, std(THREE, 0x2d3238, { roughness: .4 }), 0, .06, 0, 20));
  g.add(cyl(THREE, .13, .13, .02, std(THREE, 0x11151a, { roughness: .2 }), 0, .105, 0, 20));
  g.add(cyl(THREE, .045, .045, .022, std(THREE, 0x48d6ff, { emissive: 0x2ec8ff, emissiveIntensity: 1.4 }), 0, .12, -.06, 14));
  return g;
}
function buildWallClock(THREE) {
  const g = new THREE.Group();
  const face = cyl(THREE, .22, .22, .045, std(THREE, 0xf4ead7, { roughness: .6 }), 0, .95, 0, 24); face.rotation.x = Math.PI / 2; g.add(face);
  const rim = cyl(THREE, .25, .25, .03, std(THREE, 0x6b4428, { roughness: .5 }), 0, .95, -.025, 24); rim.rotation.x = Math.PI / 2; g.add(rim);
  g.add(box(THREE, .018, .13, .012, std(THREE, 0x222222), 0, .99, .03));
  g.add(box(THREE, .1, .016, .012, std(THREE, 0x222222), .04, .94, .03));
  return g;
}
function buildMicrowave(THREE) {
  const g = new THREE.Group();
  const white = std(THREE, 0xe9e6df, { roughness: .55 });
  g.add(box(THREE, .76, .46, .5, white, 0, .28, 0));
  g.add(box(THREE, .5, .32, .02, std(THREE, 0x20262b, { roughness: .2 }), -.1, .28, .255));
  g.add(box(THREE, .38, .22, .012, std(THREE, 0x8a6a45, { emissive: 0xffdc9a, emissiveIntensity: .25 }), -.1, .28, .27));
  g.add(box(THREE, .05, .3, .035, std(THREE, 0xc8c4bb), .28, .28, .26));
  return g;
}
function buildCoffeeMachine(THREE) {
  const g = new THREE.Group();
  const metal = std(THREE, 0x3a3f45, { roughness: .35, metalness: .45 });
  g.add(box(THREE, .38, .48, .36, metal, -.03, .25, 0));
  g.add(box(THREE, .26, .06, .28, std(THREE, 0x1c2024), .14, .30, 0));
  g.add(cyl(THREE, .07, .055, .12, std(THREE, 0xf3eadf, { roughness: .4 }), .14, .12, 0, 16));
  g.add(cyl(THREE, .02, .02, .04, std(THREE, 0xb6c5cf, { metalness: .6 }), .14, .39, 0, 12));
  return g;
}
function buildWaterPurifier(THREE) {
  const g = new THREE.Group();
  g.add(box(THREE, .5, .58, .4, std(THREE, 0xf0f2f3, { roughness: .5 }), 0, .3, 0));
  g.add(box(THREE, .12, .05, .18, std(THREE, 0x556169, { metalness: .4 }), 0, .61, -.02));
  g.add(cyl(THREE, .025, .025, .14, std(THREE, 0xb8c8d2, { metalness: .6 }), 0, .55, .2, 10));
  return g;
}
function buildHumidifier(THREE) {
  const g = new THREE.Group();
  g.add(cyl(THREE, .17, .2, .38, std(THREE, 0xeaf4f6, { roughness: .35, transparent: true, opacity: .9 }), 0, .21, 0, 18));
  g.add(cyl(THREE, .09, .09, .03, std(THREE, 0x92d4e4, { emissive: 0x7fd6e8, emissiveIntensity: .8 }), 0, .42, 0, 16));
  g.add(sph(THREE, .1, std(THREE, 0xffffff, { transparent: true, opacity: .25 }), 0, .52, 0));
  return g;
}
function buildMirror(THREE) {
  const g = new THREE.Group();
  g.add(box(THREE, .42, 1.45, .08, std(THREE, 0x5a3d27, { roughness: .6 }), 0, .76, 0));
  g.add(box(THREE, .34, 1.32, .02, std(THREE, 0xa9c7d4, { roughness: .1, metalness: .6, emissive: 0x324d5c, emissiveIntensity: .25 }), 0, .76, .055));
  g.add(box(THREE, .5, .06, .26, std(THREE, 0x4c3320), 0, .04, 0));
  return g;
}
function buildBookcase(THREE) {
  const g = new THREE.Group();
  const wood = std(THREE, 0x5e4029, { roughness: .7 });
  g.add(box(THREE, .96, 1.35, .36, wood, 0, .69, 0));
  for (const y of [.38, .72, 1.06]) g.add(box(THREE, .86, .025, .34, std(THREE, 0x3d2919), 0, y, .01));
  const cols = [0x8a3d36, 0x355a6e, 0x8f7136, 0x4d6a42, 0x6e4b77];
  for (let i = 0; i < 5; i++) g.add(box(THREE, .11, .28, .24, std(THREE, cols[i], { roughness: .85 }), -.34 + i * .17, .52, .05));
  for (let i = 0; i < 5; i++) g.add(box(THREE, .11, .26, .24, std(THREE, cols[(i + 2) % 5], { roughness: .85 }), -.34 + i * .17, .88, .05));
  return g;
}
function buildComputerDesk(THREE) {
  const g = new THREE.Group();
  const wood = std(THREE, 0x7b5a3c, { roughness: .7 });
  g.add(box(THREE, 1.05, .06, .62, wood, 0, .72, 0));
  for (const x of [-.46, .46]) g.add(box(THREE, .07, .7, .56, wood, x, .36, 0));
  g.add(box(THREE, .56, .36, .04, std(THREE, 0x171c21, { roughness: .25 }), 0, .98, -.14));
  g.add(box(THREE, .5, .3, .012, std(THREE, 0x4e7e8f, { emissive: 0x3c7389, emissiveIntensity: .5 }), 0, .98, -.115));
  g.add(box(THREE, .5, .025, .16, std(THREE, 0xd9d4c9), 0, .77, .12));
  g.add(box(THREE, .28, .12, .03, std(THREE, 0x9c3a3a), .31, .82, .1));
  return g;
}
function buildNursingBed(THREE) {
  const g = new THREE.Group();
  const frame = std(THREE, 0xbfc7cb, { roughness: .4, metalness: .35 });
  g.add(box(THREE, 1.38, .18, 1.96, frame, 0, .32, 0));
  g.add(box(THREE, 1.24, .2, 1.82, std(THREE, 0xd9e3e4, { roughness: .9 }), 0, .48, 0));
  g.add(box(THREE, 1.0, .12, .42, std(THREE, 0xf5f1e8), 0, .62, -.68));
  for (const x of [-.64, .64]) {
    for (const z of [-.55, 0, .55]) g.add(cyl(THREE, .022, .022, .55, frame, x, .68, z, 10));
    g.add(box(THREE, .04, .04, 1.25, frame, x, .93, 0));
  }
  return g;
}
function buildGrabBar(THREE) {
  const g = new THREE.Group();
  const metal = std(THREE, 0xc7d1d6, { roughness: .18, metalness: .8 });
  for (const z of [-.28, .28]) g.add(cyl(THREE, .025, .025, .5, metal, 0, .32, z, 10));
  const bar = cyl(THREE, .032, .032, .7, metal, 0, .55, 0, 12); bar.rotation.x = Math.PI / 2; g.add(bar);
  return g;
}
function buildMedicineBox(THREE) {
  const g = new THREE.Group();
  g.add(box(THREE, .46, .3, .32, std(THREE, 0xf2f0ea, { roughness: .5 }), 0, .17, 0));
  g.add(box(THREE, .16, .05, .015, std(THREE, 0xd13b3b), 0, .2, .17));
  g.add(box(THREE, .05, .16, .015, std(THREE, 0xd13b3b), 0, .2, .17));
  return g;
}
function buildDogBed(THREE) {
  const g = new THREE.Group();
  const rim = std(THREE, 0x7a5b45, { roughness: .95 });
  g.add(cyl(THREE, .46, .46, .14, rim, 0, .09, 0, 20));
  g.add(cyl(THREE, .36, .36, .05, std(THREE, 0xd8c3a5, { roughness: .95 }), 0, .17, 0, 20));
  // 窝垫上印着一只闭眼的狗
  g.add(cyl(THREE, .13, .13, .01, std(THREE, 0x8a6a4f), 0, .2, 0, 14));
  return g;
}
function buildGpigCage(THREE) {
  const g = new THREE.Group();
  const base = std(THREE, 0x3f7d6a, { roughness: .6 });
  g.add(box(THREE, .86, .1, .5, base, 0, .06, 0));
  const wire = std(THREE, 0xb9c4c9, { roughness: .35, metalness: .5 });
  for (let i = 0; i < 6; i++) g.add(cyl(THREE, .012, .012, .36, wire, -.4 + i * .16, .28, -.23, 6));
  for (let i = 0; i < 4; i++) g.add(cyl(THREE, .012, .012, .86, wire, 0, .28, -.16 + i * .11, 6));
  g.add(box(THREE, .86, .025, .5, wire, 0, .46, 0));
  g.add(sph(THREE, .07, std(THREE, 0xd8b48a), -.2, .17, .06));
  g.add(sph(THREE, .065, std(THREE, 0xc49a6c), 0, .17, -.04));
  g.add(sph(THREE, .07, std(THREE, 0xe2c39d), .2, .17, .05));
  return g;
}
function buildBirdCage(THREE) {
  const g = new THREE.Group();
  const wire = std(THREE, 0xc7c2b0, { roughness: .35, metalness: .5 });
  g.add(cyl(THREE, .26, .28, .08, std(THREE, 0x5f4633), 0, .06, 0, 16));
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    g.add(cyl(THREE, .012, .012, .72, wire, Math.cos(a) * .23, .46, Math.sin(a) * .23, 6));
  }
  g.add(cyl(THREE, .02, .02, .48, std(THREE, 0x7a4d31), 0, .52, 0, 8));
  g.add(M(THREE, new THREE.TorusGeometry(.2, .018, 6, 18), wire, 0, .84, 0));
  g.add(sph(THREE, .06, std(THREE, 0x43b05d), .04, .55, 0));
  return g;
}
function buildSoundMat(THREE) {
  const g = new THREE.Group();
  g.add(box(THREE, 1.8, .05, 1.3, std(THREE, 0x3d4654, { roughness: .98 }), 0, .035, 0));
  for (let i = 0; i < 4; i++) g.add(box(THREE, .35, .012, 1.1, std(THREE, 0x2c3440, { roughness: .98 }), -.62 + i * .41, .066, 0));
  return g;
}
function buildPhotoFrame(THREE) {
  const g = new THREE.Group();
  const wood = std(THREE, 0x6b4a2f, { roughness: .6 });
  g.add(box(THREE, .6, .48, .06, wood, 0, .62, 0));
  g.add(box(THREE, .5, .38, .02, std(THREE, 0x8ea6a1, { roughness: .4 }), 0, .62, .045));
  for (const [x, c] of [[-.14, 0xe8d1b0], [0, 0xd8b48e], [.14, 0xe2bea2]]) g.add(sph(THREE, .055, std(THREE, c), x, .65, .07));
  g.add(box(THREE, .16, .04, .22, wood, 0, .02, 0));
  return g;
}
function buildDiffuser(THREE) {
  const g = new THREE.Group();
  g.add(cyl(THREE, .08, .1, .18, std(THREE, 0xdcecf0, { roughness: .2, transparent: true, opacity: .8 }), 0, .11, 0, 16));
  for (let i = 0; i < 5; i++) {
    const stick = cyl(THREE, .008, .008, .32, std(THREE, 0x6b4a34), 0, .34, 0, 6);
    stick.rotation.z = (i - 2) * .16; g.add(stick);
  }
  return g;
}
function buildBalloon(THREE) {
  const g = new THREE.Group();
  const cols = [0xe5534b, 0x4c9be8, 0xf1c84b];
  for (let i = 0; i < 3; i++) {
    const bx = (i - 1) * .16, by = 1.1 + (i === 1 ? .12 : 0), bz = (i % 2 ? .05 : -.04);
    const b = sph(THREE, .13, std(THREE, cols[i], { roughness: .35 }), bx, by, bz, 14, 10); b.scale.y = 1.2; g.add(b);
    g.add(cyl(THREE, .004, .004, by - .05, std(THREE, 0xd9d4c9), bx, (by - .05) / 2, bz, 4));
  }
  g.add(cyl(THREE, .02, .02, .04, std(THREE, 0x888888), 0, .02, 0, 8));
  return g;
}

export const FURNITURE_BUILDERS = {
  sofa: buildSofa, tv: buildTv, coffee: buildCoffee, floorLamp: buildFloorLamp,
  fridge: buildFridge, stove: buildStove, dining: buildDining, dishwasher: buildDishwasher,
  bedDouble: buildBedDouble, nightstand: buildNightstand, nightLight: buildNightLight,
  sleepPillow: buildSleepPillow, childBed: buildChildBed, childDesk: buildChildDesk,
  deskLamp: buildDeskLamp, heater: buildHeater,
  airPurifier: buildAirPurifier, washer: buildWasher, wardrobe: buildWardrobe, bookshelf: buildBookshelf,
  toyBox: buildToyBox, catTree: buildCatTree, fishTank: buildFishTank, nonSlipMat: buildNonSlipMat,
  rug: buildRug, robotVacuum: buildRobotVacuum, wallClock: buildWallClock, microwave: buildMicrowave,
  coffeeMachine: buildCoffeeMachine, waterPurifier: buildWaterPurifier, humidifier: buildHumidifier,
  mirror: buildMirror, bookcase: buildBookcase, computerDesk: buildComputerDesk, nursingBed: buildNursingBed,
  grabBar: buildGrabBar, medicineBox: buildMedicineBox, dogBed: buildDogBed, gpigCage: buildGpigCage,
  birdCage: buildBirdCage, soundMat: buildSoundMat, photoFrame: buildPhotoFrame, diffuser: buildDiffuser, balloon: buildBalloon,
};

export function buildFurniture(THREE, id) {
  const fn = FURNITURE_BUILDERS[id];
  if (!fn) throw new Error('Unknown furniture ' + id);
  const g = fn(THREE);
  g.name = 'furniture-' + id;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

// 事件道具：厨房冷气 / 作业纸团 / 起夜微光
export function buildEventProps(THREE) {
  const group = new THREE.Group();
  // 冷气团
  const cold = new THREE.Group(); cold.visible = false;
  const coldMat = std(THREE, 0xa8f7de, { roughness: .7, transparent: true, opacity: .38, emissive: 0x4fe0b5, emissiveIntensity: .6 });
  for (const [x, y, z, r] of [[0, .35, 0, .22], [.3, .65, .15, .17], [-.25, .85, -.1, .14], [.1, 1.05, .05, .1]]) {
    cold.add(M(THREE, new THREE.SphereGeometry(r, 10, 8), coldMat, x, y, z));
  }
  const coldLight = new THREE.PointLight(0x8cf5d3, 9, 4, 2); coldLight.position.set(0, .9, .15); cold.add(coldLight);
  group.add(cold);
  // 作业纸团
  const papers = new THREE.Group(); papers.visible = false;
  const paperMat = std(THREE, 0xf8f4ea, { roughness: .85 });
  for (const [x, y, z, r] of [[-.4, .08, .25, .09], [.35, .08, .3, .075], [.15, .08, -.25, .08], [-.2, .08, -.3, .07]]) {
    const p = M(THREE, new THREE.IcosahedronGeometry(r, 0), paperMat, x, y, z); papers.add(p);
  }
  group.add(papers);
  // 起夜微光（暗蓝）
  const dim = new THREE.PointLight(0x6d86c8, 6, 4, 2); dim.position.set(0, 1.1, 0); group.add(dim);
  return { group, cold, papers, dim };
}
