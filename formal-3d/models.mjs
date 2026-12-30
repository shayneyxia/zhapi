/* 扎啤家庭 · 正式版 3D 最小闭环原型
   程序化低模代表资产：客厅场景 / 玩家（一家主君）/ 沙发 / 柴犬
   风格：模拟人生式 3/4 俯视塑料玩具屋 + 伪人风假笑凝视
   全部几何与贴图运行时生成，无外部模型/图片依赖。
*/
export const SOFA_SLOTS = {
  window: { key: 'window', name: '靠窗位', desc: '窗边暖光', position: [-1.65, 0, -2.35], rotation: 0 },
  wall: { key: 'wall', name: '主墙位', desc: '默认 · 背靠照片墙', position: [1.45, 0, -2.35], rotation: 0 },
  center: { key: 'center', name: '客厅中央', desc: '紧挨地毯中心', position: [-0.25, 0, 0.35], rotation: 0 },
  door: { key: 'door', name: '门边', desc: '靠近出入口', position: [2.55, 0, 1.45], rotation: -Math.PI / 2 },
};

export const ROOM_BOUNDS = { minX: -4.05, maxX: 4.25, minZ: -3.0, maxZ: 3.1 };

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

function woodTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d6a670';
    ctx.fillRect(0, 0, w, h);
    const rows = 8, rh = h / rows;
    const tones = ['#d9aa74', '#cfa06a', '#ddb17b', '#c99a64'];
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = tones[r % tones.length];
      ctx.fillRect(0, r * rh, w, rh - 2);
      // 木纹
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 7; i++) {
        ctx.strokeStyle = i % 2 ? '#8e6138' : '#f2c998';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        const y = r * rh + 8 + Math.random() * (rh - 16);
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * .3, y + 4, w * .6, y - 4, w, y + 1);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(93,62,34,.42)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, r * rh + rh); ctx.lineTo(w, r * rh + rh); ctx.stroke();
      // 错缝
      const offset = (r % 2 ? w * .27 : w * .68);
      ctx.beginPath(); ctx.moveTo(offset, r * rh); ctx.lineTo(offset, r * rh + rh); ctx.stroke();
    }
  });
}

function windowTexture(THREE) {
  return makeCanvasTexture(THREE, 384, 448, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#08142f'); g.addColorStop(.55, '#162957'); g.addColorStop(1, '#314d83');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 星星
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(255,245,210,${0.35 + Math.random() * 0.65})`;
      const r = Math.random() * 1.8 + .6;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h * .72, r, 0, Math.PI * 2); ctx.fill();
    }
    // 月亮
    ctx.fillStyle = '#ffe9ad';
    ctx.beginPath(); ctx.arc(w * .72, h * .24, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#162957';
    ctx.beginPath(); ctx.arc(w * .72 + 16, h * .24 - 8, 28, 0, Math.PI * 2); ctx.fill();
    // 远处屋顶剪影
    ctx.fillStyle = '#0c1a36';
    ctx.beginPath(); ctx.moveTo(0, h);
    ctx.lineTo(0, h * .78); ctx.lineTo(w * .2, h * .68); ctx.lineTo(w * .36, h * .8);
    ctx.lineTo(w * .55, h * .7); ctx.lineTo(w * .76, h * .82); ctx.lineTo(w, h * .7); ctx.lineTo(w, h);
    ctx.closePath(); ctx.fill();
    // 远处暖灯窗
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#ffd27d' : '#ffb765';
      ctx.fillRect(30 + i * 48, h * .84 + (i % 3) * 6, 8, 10);
    }
  });
}

function rugTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 384, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const rr = (x, y, ww, hh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + ww - r, y); ctx.quadraticCurveTo(x + ww, y, x + ww, y + r);
      ctx.lineTo(x + ww, y + hh - r); ctx.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh);
      ctx.lineTo(x + r, y + hh); ctx.quadraticCurveTo(x, y + hh, x, y + hh - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    };
    rr(6, 6, w - 12, h - 12, 54); ctx.fillStyle = '#f0dfc8'; ctx.fill();
    ctx.lineWidth = 18; ctx.strokeStyle = '#e59d82'; ctx.stroke();
    rr(34, 34, w - 68, h - 68, 36); ctx.lineWidth = 8; ctx.strokeStyle = '#3f9992'; ctx.stroke();
    rr(66, 66, w - 132, h - 132, 24); ctx.fillStyle = '#f7ecd9'; ctx.fill();
    // 中央几何太阳纹
    ctx.save(); ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = '#e3b368'; ctx.lineWidth = 7;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 28, Math.sin(a) * 22); ctx.lineTo(Math.cos(a) * 70, Math.sin(a) * 54); ctx.stroke();
    }
    ctx.fillStyle = '#e99a83'; ctx.beginPath(); ctx.ellipse(0, 0, 30, 23, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
}

function familyPhotoTexture(THREE) {
  return makeCanvasTexture(THREE, 512, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7fbab0'); g.addColorStop(1, '#4b9088');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const faces = [
      { x: w * .3, y: h * .52, r: 62, hair: '#362824', shirt: '#e2a03d' },
      { x: w * .7, y: h * .5, r: 58, hair: '#4a2f26', shirt: '#d98f8f' },
      { x: w * .5, y: h * .78, r: 40, hair: '#5b3b2c', shirt: '#4ba69e' },
    ];
    for (const f of faces) {
      // 肩膀
      ctx.fillStyle = f.shirt;
      ctx.beginPath(); ctx.ellipse(f.x, f.y + f.r * 1.35, f.r * 1.15, f.r * .82, 0, Math.PI, 0); ctx.fill();
      // 脸
      ctx.fillStyle = '#f0c7a2';
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      // 头发
      ctx.fillStyle = f.hair;
      ctx.beginPath(); ctx.arc(f.x, f.y - f.r * .25, f.r * .96, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
      // 眼睛：圆、直视镜头
      for (const dx of [-f.r * .34, f.r * .34]) {
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(f.x + dx, f.y - f.r * .04, f.r * .18, f.r * .22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(f.x + dx, f.y - f.r * .04, f.r * .085, 0, Math.PI * 2); ctx.fill();
      }
      // 固定假笑
      ctx.strokeStyle = '#7b3535'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(f.x, f.y + f.r * .18, f.r * .3, Math.PI * .16, Math.PI * .84); ctx.stroke();
      ctx.fillStyle = 'rgba(233,138,138,.55)';
      ctx.beginPath(); ctx.arc(f.x - f.r * .52, f.y + f.r * .18, f.r * .14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(f.x + f.r * .52, f.y + f.r * .18, f.r * .14, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function makePlastic(THREE, color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color, roughness: opts.roughness ?? .42, metalness: 0, clearcoat: opts.clearcoat ?? .32,
    clearcoatRoughness: .45, emissive: opts.emissive ?? 0x000000, emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent, opacity: opts.opacity ?? 1,
  });
}

export function roundedBoxGeo(THREE, w, h, d, radius = .08, bevel = .025) {
  const r = Math.min(radius, w / 2 - .001, h / 2 - .001);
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

function mesh(THREE, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/* ================= 客厅场景（固定建筑与软装） ================= */
export function buildLivingRoom(THREE) {
  const group = new THREE.Group();
  group.name = 'living-room';

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1e2cc, roughness: .9 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0xe7cfb2, roughness: .85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbf3e6, roughness: .65 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x7a5434, roughness: .72 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9b262, roughness: .35, metalness: .65 });

  // 地板底座 + 木地板贴图
  const base = mesh(THREE, new THREE.BoxGeometry(8.6, .22, 6.4), new THREE.MeshStandardMaterial({ color: 0x8d6339, roughness: .9 }), 0, -.12, 0);
  base.castShadow = false; base.receiveShadow = true; group.add(base);
  const wood = woodTexture(THREE);
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping; wood.repeat.set(2.2, 1.6);
  const floorMat = new THREE.MeshStandardMaterial({ map: wood, roughness: .78 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.42, 6.24), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = .012; floor.receiveShadow = true; group.add(floor);
  group.userData.floorMesh = floor;

  // 后墙 / 左墙（截面玩具屋：不挡镜头）
  const backWall = mesh(THREE, new THREE.BoxGeometry(8.6, 2.8, .18), wallMat, 0, 1.4, -3.1);
  backWall.castShadow = false; group.add(backWall);
  const leftWall = mesh(THREE, new THREE.BoxGeometry(.18, 2.8, 6.38), wallMat, -4.22, 1.4, 0);
  leftWall.castShadow = false; group.add(leftWall);
  // 墙裙与护墙线
  const backWain = mesh(THREE, new THREE.BoxGeometry(8.42, 1.05, .05), wainscotMat, 0, .53, -2.985);
  backWain.castShadow = false; group.add(backWain);
  const leftWain = mesh(THREE, new THREE.BoxGeometry(.05, 1.05, 6.2), wainscotMat, -4.105, .53, 0);
  leftWain.castShadow = false; group.add(leftWain);
  const railB = mesh(THREE, new THREE.BoxGeometry(8.46, .08, .09), trimMat, 0, 1.08, -2.96); railB.castShadow = false; group.add(railB);
  const railL = mesh(THREE, new THREE.BoxGeometry(.09, .08, 6.24), trimMat, -4.08, 1.08, 0); railL.castShadow = false; group.add(railL);
  const baseB = mesh(THREE, new THREE.BoxGeometry(8.46, .16, .1), trimMat, 0, .08, -2.95); baseB.castShadow = false; group.add(baseB);
  const baseL = mesh(THREE, new THREE.BoxGeometry(.1, .16, 6.24), trimMat, -4.07, .08, 0); baseL.castShadow = false; group.add(baseL);
  // 墙顶收边（玩具屋切面）
  const capB = mesh(THREE, new THREE.BoxGeometry(8.68, .12, .26), trimMat, 0, 2.84, -3.1); group.add(capB);
  const capL = mesh(THREE, new THREE.BoxGeometry(.26, .12, 6.46), trimMat, -4.22, 2.84, 0); group.add(capL);

  // 地毯
  const rugTex = rugTexture(THREE);
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: .95, transparent: true, alphaTest: .08 });
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 2.55), rugMat);
  rug.rotation.x = -Math.PI / 2; rug.position.set(-.15, .02, .35); rug.receiveShadow = true; group.add(rug);

  // 窗户
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-1.45, 1.72, -2.985);
  const winTex = windowTexture(THREE);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.42), new THREE.MeshBasicMaterial({ map: winTex }));
  glass.position.z = .02; windowGroup.add(glass);
  const frameMat = trimMat;
  const fTop = mesh(THREE, new THREE.BoxGeometry(1.78, .1, .14), frameMat, 0, .76, .04);
  const fBot = mesh(THREE, new THREE.BoxGeometry(1.86, .12, .2), frameMat, 0, -.76, .08);
  const fL = mesh(THREE, new THREE.BoxGeometry(.1, 1.58, .14), frameMat, -.84, 0, .04);
  const fR = mesh(THREE, new THREE.BoxGeometry(.1, 1.58, .14), frameMat, .84, 0, .04);
  const mV = mesh(THREE, new THREE.BoxGeometry(.055, 1.42, .08), frameMat, 0, 0, .06);
  const mH = mesh(THREE, new THREE.BoxGeometry(1.55, .055, .08), frameMat, 0, 0, .06);
  windowGroup.add(fTop, fBot, fL, fR, mV, mH);
  // 窗帘
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0xd98f86, roughness: .92 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const fold = mesh(THREE, new THREE.CylinderGeometry(.07, .1, 2.1, 8), curtainMat, side * (.98 + i * .1), -.05, .16 + i * .03);
      fold.scale.z = .65; windowGroup.add(fold);
    }
  }
  const rod = mesh(THREE, new THREE.CylinderGeometry(.035, .035, 2.5, 10), brass, 0, 1.06, .2);
  rod.rotation.z = Math.PI / 2; windowGroup.add(rod);
  windowGroup.add(mesh(THREE, new THREE.SphereGeometry(.07, 10, 8), brass, -1.27, 1.06, .2));
  windowGroup.add(mesh(THREE, new THREE.SphereGeometry(.07, 10, 8), brass, 1.27, 1.06, .2));
  group.add(windowGroup);

  // 全家福相框（伪人风：全家同一张脸，直视镜头假笑）
  const photoGroup = new THREE.Group();
  photoGroup.position.set(2.2, 1.82, -2.985);
  const frameOuter = mesh(THREE, new THREE.BoxGeometry(1.28, .98, .09), woodDark, 0, 0, 0);
  photoGroup.add(frameOuter);
  const photoMat = new THREE.MeshStandardMaterial({ map: familyPhotoTexture(THREE), roughness: .55 });
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), photoMat);
  photo.position.z = .052; photoGroup.add(photo);
  const innerLine = mesh(THREE, new THREE.BoxGeometry(1.17, .87, .02), trimMat, 0, 0, .045);
  photoGroup.add(innerLine);
  photo.position.z = .062;
  group.add(photoGroup);

  // 落地灯
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-3.35, 0, -2.2);
  lampGroup.add(mesh(THREE, new THREE.CylinderGeometry(.3, .36, .09, 20), woodDark, 0, .045, 0));
  lampGroup.add(mesh(THREE, new THREE.CylinderGeometry(.035, .04, 1.78, 10), brass, 0, .95, 0));
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0xffe0a8, emissive: 0xffb65e, emissiveIntensity: 1.5, roughness: .7,
    transparent: true, opacity: .95, side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.24, .42, .46, 20, 1, true), shadeMat);
  shade.position.y = 1.95; shade.castShadow = true; lampGroup.add(shade);
  const lampLight = new THREE.PointLight(0xffc27d, 28, 7, 2);
  lampLight.position.set(0, 1.9, .05); lampLight.castShadow = false; lampGroup.add(lampLight);
  group.add(lampGroup);

  // 绿植
  const plantGroup = new THREE.Group();
  plantGroup.position.set(3.42, 0, -2.25);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc97a58, roughness: .58 });
  plantGroup.add(mesh(THREE, new THREE.CylinderGeometry(.26, .2, .46, 14), potMat, 0, .23, 0));
  plantGroup.add(mesh(THREE, new THREE.CylinderGeometry(.22, .22, .05, 14), new THREE.MeshStandardMaterial({ color: 0x5e3d2d, roughness: 1 }), 0, .47, 0));
  const trunk = mesh(THREE, new THREE.CylinderGeometry(.035, .055, .85, 8), new THREE.MeshStandardMaterial({ color: 0x6f5439, roughness: .9 }), 0, .85, 0);
  plantGroup.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4e9b66, roughness: .62 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x67b87c, roughness: .62 });
  const leafDefs = [
    [0, 1.45, 0, 1.1, 0, 0.2], [.38, 1.32, .1, .8, 0, -.5], [-.36, 1.22, -.05, .85, 0, .6],
    [.1, 1.62, -.22, .7, .5, 0], [-.1, 1.55, .26, .7, -.45, 0], [.28, 1.52, -.12, .65, .2, -.6],
  ];
  leafDefs.forEach((d, i) => {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(.27, 12, 8), i % 2 ? leafMat2 : leafMat);
    leaf.scale.set(1.35, .32, .8);
    leaf.position.set(d[0], d[1], d[2]); leaf.rotation.set(d[3], d[4], d[5]);
    leaf.castShadow = true; plantGroup.add(leaf);
  });
  group.add(plantGroup);

  // 踢脚线阴影、家具落地阴影由灯光处理
  return { group, lampLight, lampShade: shade, lampShadeMat: shadeMat, floor };
}

/* ================= 玩家：一家主君（伪人偶塑料风） ================= */
export function buildPlayer(THREE) {
  const root = new THREE.Group(); root.name = 'player';
  const rig = new THREE.Group(); root.add(rig);
  const skin = makePlastic(THREE, 0xf2c9a7, { roughness: .46, clearcoat: .28 });
  const sweater = makePlastic(THREE, 0xe2a03d, { roughness: .55, clearcoat: .18 });
  const pants = makePlastic(THREE, 0x2f5c67, { roughness: .5 });
  const shoe = makePlastic(THREE, 0x3c2b22, { roughness: .55 });
  const hair = makePlastic(THREE, 0x38261f, { roughness: .5 });
  const white = makePlastic(THREE, 0xfffaf1, { roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .2 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x8e3c3c, roughness: .5 });
  const blush = new THREE.MeshStandardMaterial({ color: 0xf09696, roughness: .8, transparent: true, opacity: .72 });

  // 腿
  const mkLeg = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .115, .64, 0);
    const leg = mesh(THREE, new THREE.CapsuleGeometry(.082, .34, 5, 10), pants, 0, -.25, 0);
    pivot.add(leg);
    const foot = mesh(THREE, new THREE.SphereGeometry(.115, 12, 9), shoe, 0, -.53, .055);
    foot.scale.set(1, .58, 1.42); pivot.add(foot);
    rig.add(pivot); return pivot;
  };
  const leftLeg = mkLeg(-1), rightLeg = mkLeg(1);

  // 躯干
  const torso = mesh(THREE, new THREE.CapsuleGeometry(.235, .25, 8, 16), sweater, 0, .98, 0);
  torso.scale.set(1, 1, .82); rig.add(torso);
  // 衬衫领 + 纽扣
  const collar = mesh(THREE, new THREE.CylinderGeometry(.15, .18, .08, 14), white, 0, 1.28, .015);
  rig.add(collar);
  for (let i = 0; i < 2; i++) rig.add(mesh(THREE, new THREE.SphereGeometry(.024, 8, 6), white, 0, 1.16 - i * .15, .195));

  // 手臂
  const mkArm = (side) => {
    const pivot = new THREE.Group(); pivot.position.set(side * .29, 1.2, 0);
    const sleeve = mesh(THREE, new THREE.CapsuleGeometry(.073, .26, 5, 10), sweater, 0, -.17, 0);
    pivot.add(sleeve);
    const hand = mesh(THREE, new THREE.SphereGeometry(.072, 10, 8), skin, 0, -.385, 0);
    pivot.add(hand);
    pivot.rotation.z = side * .08;
    rig.add(pivot); return pivot;
  };
  const leftArm = mkArm(-1), rightArm = mkArm(1);

  // 头
  const neck = mesh(THREE, new THREE.CylinderGeometry(.09, .1, .13, 12), skin, 0, 1.32, 0);
  rig.add(neck);
  const head = new THREE.Group(); head.position.set(0, 1.49, 0); rig.add(head);
  const skull = mesh(THREE, new THREE.SphereGeometry(.225, 28, 20), skin, 0, 0, 0);
  skull.scale.set(1, 1.06, .96); head.add(skull);
  // 耳朵
  head.add(mesh(THREE, new THREE.SphereGeometry(.05, 10, 8), skin, -.225, -.01, 0));
  head.add(mesh(THREE, new THREE.SphereGeometry(.05, 10, 8), skin, .225, -.01, 0));
  // 头发（顶部 + 后脑）
  const hairTop = mesh(THREE, new THREE.SphereGeometry(.238, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), hair, 0, .025, -.012);
  hairTop.scale.set(1.01, 1.02, 1.02); head.add(hairTop);
  const hairBack = mesh(THREE, new THREE.SphereGeometry(.214, 18, 12), hair, 0, .04, -.09);
  hairBack.scale.set(1.02, .82, .8); head.add(hairBack);
  const fringe = mesh(THREE, new THREE.SphereGeometry(.075, 12, 8), hair, .06, .15, .155);
  fringe.scale.set(1.45, .55, .55); fringe.rotation.z = -.35; head.add(fringe);

  // 五官（+Z 为正面）
  const eyes = [];
  for (const s of [-1, 1]) {
    const eye = mesh(THREE, new THREE.SphereGeometry(.056, 16, 12), white, s * .085, .02, .195);
    eye.scale.set(.92, 1.16, .58); eye.castShadow = false; head.add(eye);
    const pupil = mesh(THREE, new THREE.SphereGeometry(.022, 12, 10), dark, s * .082, .018, .232);
    pupil.castShadow = false; head.add(pupil);
    const glint = mesh(THREE, new THREE.SphereGeometry(.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .074, .032, .249);
    glint.castShadow = false; head.add(glint);
    const brow = mesh(THREE, new THREE.BoxGeometry(.085, .017, .02), hair, s * .085, .112, .2);
    brow.rotation.z = s * -.08; brow.castShadow = false; head.add(brow);
    const cheek = mesh(THREE, new THREE.SphereGeometry(.038, 10, 8), blush, s * .145, -.045, .175);
    cheek.scale.set(1.1, .7, .35); cheek.castShadow = false; head.add(cheek);
    eyes.push(pupil);
  }
  const nose = mesh(THREE, new THREE.SphereGeometry(.025, 10, 8), skin, 0, -.025, .224);
  nose.scale.set(.9, 1.25, .8); head.add(nose);
  // 固定微笑
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-.06, -.072, .212),
    new THREE.Vector3(0, -.128, .236),
    new THREE.Vector3(.06, -.072, .212),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 12, .011, 6, false), mouthMat);
  smile.castShadow = false; head.add(smile);

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  root.userData = { rig, head, leftArm, rightArm, leftLeg, rightLeg, torso, eyes };
  return root;
}

/* ================= 家庭成员：柴犬（玩具塑料 + 玻璃珠眼） ================= */
export function buildDog(THREE) {
  const root = new THREE.Group(); root.name = 'dog';
  const rig = new THREE.Group(); root.add(rig);
  const fur = makePlastic(THREE, 0xd9ad79, { roughness: .62, clearcoat: .08 });
  const furLight = makePlastic(THREE, 0xf1ddc0, { roughness: .62 });
  const furDark = makePlastic(THREE, 0x7d5335, { roughness: .58 });
  const black = new THREE.MeshStandardMaterial({ color: 0x181414, roughness: .18 });
  const white = makePlastic(THREE, 0xfffbf2, { roughness: .28 });
  const tongue = makePlastic(THREE, 0xe58a8a, { roughness: .5 });

  // 身体（沿 Z 轴）
  const body = mesh(THREE, new THREE.CapsuleGeometry(.215, .36, 8, 14), fur, 0, .48, -.05);
  body.rotation.x = Math.PI / 2; body.scale.set(1, 1, .98); rig.add(body);
  const chest = mesh(THREE, new THREE.SphereGeometry(.18, 16, 12), furLight, 0, .46, .22);
  chest.scale.set(.95, 1.05, .7); rig.add(chest);

  // 头
  const head = new THREE.Group(); head.position.set(0, .69, .36); rig.add(head);
  const skull = mesh(THREE, new THREE.SphereGeometry(.2, 22, 16), fur, 0, 0, 0);
  skull.scale.set(1, .96, .96); head.add(skull);
  // 耳朵
  for (const s of [-1, 1]) {
    const ear = mesh(THREE, new THREE.ConeGeometry(.085, .19, 7), furDark, s * .145, .16, -.015);
    ear.rotation.z = s * -.28; ear.rotation.x = -.1; head.add(ear);
    const inner = mesh(THREE, new THREE.ConeGeometry(.045, .1, 6), tongue, s * .145, .15, .015);
    inner.rotation.z = s * -.28; inner.castShadow = false; head.add(inner);
  }
  // 口鼻
  const snout = mesh(THREE, new THREE.SphereGeometry(.115, 16, 12), furLight, 0, -.055, .185);
  snout.scale.set(1.12, .78, 1.2); head.add(snout);
  const nose = mesh(THREE, new THREE.SphereGeometry(.045, 12, 10), black, 0, -.015, .315);
  nose.scale.set(1.15, .85, .85); head.add(nose);
  // 眼睛（大、玻璃珠感、直视镜头）
  for (const s of [-1, 1]) {
    const eye = mesh(THREE, new THREE.SphereGeometry(.052, 14, 12), white, s * .085, .055, .16);
    eye.scale.set(.95, 1.1, .65); eye.castShadow = false; head.add(eye);
    const pupil = mesh(THREE, new THREE.SphereGeometry(.027, 12, 10), black, s * .083, .052, .196);
    pupil.castShadow = false; head.add(pupil);
    const glint = mesh(THREE, new THREE.SphereGeometry(.007, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .074, .066, .214);
    glint.castShadow = false; head.add(glint);
  }
  // 腮红
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xe99b92, roughness: .85, transparent: true, opacity: .65 });
  for (const s of [-1, 1]) {
    const cheek = mesh(THREE, new THREE.SphereGeometry(.032, 8, 6), blushMat, s * .145, -.02, .13);
    cheek.scale.set(1, .6, .3); cheek.castShadow = false; head.add(cheek);
  }
  // 固定微笑 + 小舌头
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-.055, -.105, .27),
    new THREE.Vector3(0, -.15, .3),
    new THREE.Vector3(.055, -.105, .27),
  );
  const smile = new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 10, .009, 5, false), black);
  smile.castShadow = false; head.add(smile);
  const tongueMesh = mesh(THREE, new THREE.SphereGeometry(.035, 10, 8), tongue, 0, -.155, .285);
  tongueMesh.scale.set(.8, .45, .7); tongueMesh.castShadow = false; head.add(tongueMesh);

  // 项圈
  const collar = mesh(THREE, new THREE.TorusGeometry(.16, .035, 8, 18), makePlastic(THREE, 0xd95050, { roughness: .45 }), 0, .53, .29);
  collar.rotation.x = Math.PI / 2; rig.add(collar);
  const tag = mesh(THREE, new THREE.SphereGeometry(.045, 10, 8), makePlastic(THREE, 0xf2c14e, { roughness: .3 }), 0, .45, .33);
  rig.add(tag);

  // 四条腿
  const legs = [];
  const legPositions = [[-.145, .33, .22], [.145, .33, .22], [-.145, .33, -.3], [.145, .33, -.3]];
  for (const p of legPositions) {
    const pivot = new THREE.Group(); pivot.position.set(p[0], p[1], p[2]);
    const leg = mesh(THREE, new THREE.CapsuleGeometry(.058, .22, 4, 8), fur, 0, -.15, 0);
    pivot.add(leg);
    const paw = mesh(THREE, new THREE.SphereGeometry(.075, 10, 8), furLight, 0, -.32, .025);
    paw.scale.set(1, .55, 1.3); pivot.add(paw);
    rig.add(pivot); legs.push(pivot);
  }

  // 尾巴
  const tail = new THREE.Group(); tail.position.set(0, .59, -.5); rig.add(tail);
  const tailMesh = mesh(THREE, new THREE.CapsuleGeometry(.058, .26, 5, 8), fur, 0, .13, -.04);
  tailMesh.rotation.x = -.55; tail.add(tailMesh);
  const tailTip = mesh(THREE, new THREE.SphereGeometry(.065, 10, 8), furLight, 0, .27, -.13);
  tail.add(tailTip);
  tail.rotation.z = .25;

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  root.userData = { rig, head, legs, tail, body, collar };
  return root;
}

/* ================= 客厅家具：可摆放沙发 ================= */
export function buildSofa(THREE) {
  const root = new THREE.Group(); root.name = 'sofa';
  const fabric = makePlastic(THREE, 0x3f9992, { roughness: .86, clearcoat: .04 });
  const fabricLight = makePlastic(THREE, 0x4ba8a0, { roughness: .86, clearcoat: .04 });
  const wood = makePlastic(THREE, 0x6f4a2f, { roughness: .6 });
  const mustard = makePlastic(THREE, 0xf0b64a, { roughness: .75, clearcoat: .1 });
  const coral = makePlastic(THREE, 0xe88770, { roughness: .75, clearcoat: .1 });
  const fluffMat = makePlastic(THREE, 0xfff7e9, { roughness: .95 });

  // 木腿
  for (const [x, z] of [[-1.0, -.27], [1.0, -.27], [-1.0, .27], [1.0, .27]]) {
    root.add(mesh(THREE, new THREE.CylinderGeometry(.05, .04, .16, 8), wood, x, .08, z));
  }
  // 底座
  const base = mesh(THREE, roundedBoxGeo(THREE, 2.34, .26, .86, .12, .035), fabric, 0, .27, 0);
  root.add(base);
  // 扶手
  for (const s of [-1, 1]) {
    const arm = mesh(THREE, roundedBoxGeo(THREE, .27, .58, .88, .12, .035), fabric, s * 1.19, .52, -.02);
    root.add(arm);
  }
  // 靠背框
  const back = mesh(THREE, roundedBoxGeo(THREE, 2.32, .82, .24, .13, .035), fabric, 0, .82, -.35);
  back.rotation.x = -.06; root.add(back);
  // 靠背垫
  for (const s of [-1, 1]) {
    const bc = mesh(THREE, roundedBoxGeo(THREE, .98, .5, .18, .14, .035), fabricLight, s * .5, .88, -.21);
    bc.rotation.x = -.12; root.add(bc);
  }
  // 坐垫
  const cushions = [];
  for (const s of [-1, 1]) {
    const seat = mesh(THREE, roundedBoxGeo(THREE, .98, .18, .66, .13, .035), fabricLight, s * .5, .48, .04);
    root.add(seat); cushions.push(seat);
  }
  // 抱枕
  const p1 = mesh(THREE, roundedBoxGeo(THREE, .42, .42, .15, .14, .045), mustard, .78, .72, .0);
  p1.rotation.set(-.18, .12, -.16); root.add(p1);
  const p2 = mesh(THREE, roundedBoxGeo(THREE, .38, .38, .14, .13, .045), coral, -.76, .7, .02);
  p2.rotation.set(-.2, -.15, .18); root.add(p2);

  // 被啃破洞的棉絮（事件时显示）
  const fluff = new THREE.Group(); fluff.visible = false;
  const fluffDefs = [[.45, .58, .37, .12], [.64, .55, .43, .09], [.32, .56, .42, .075], [.58, .68, .15, .08], [.78, .56, .32, .065], [.25, .5, .3, .055]];
  fluffDefs.forEach(([x, y, z, r], i) => {
    const f = mesh(THREE, new THREE.SphereGeometry(r, 10, 8), fluffMat, x, y, z);
    f.scale.set(1.2, .75, 1.05); f.rotation.set(i * .7, i * .4, 0); fluff.add(f);
  });
  const biteMark = mesh(THREE, new THREE.CircleGeometry(.16, 20), new THREE.MeshStandardMaterial({ color: 0x1e5550, roughness: .9 }), .56, .478, .375);
  biteMark.rotation.x = -Math.PI / 2; biteMark.scale.set(1.3, .6, 1); fluff.add(biteMark);
  root.add(fluff);

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.userData = { fluff, cushions, fabricMats: [fabric, fabricLight] };
  return root;
}
