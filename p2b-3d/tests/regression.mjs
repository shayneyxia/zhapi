import fs from 'fs';
import * as c from '../core.mjs';
let fail = 0;
const ok = (cond, msg) => { if (!cond) { console.log('FAIL', msg); fail++; } else console.log('ok', msg); };

ok(Object.keys(c.EVENTS).length === 100, '事件总数 100');
ok(Object.values(c.EVENTS).filter(e => e.wild).length === 12, '离谱事件 12');
ok(Object.values(c.EVENTS).filter(e => !e.wild).length === 88, '常规事件 88');
ok(c.FURNITURE.length === 44, '家具 44');
const cats = c.SHOP_ITEMS.reduce((m, x) => { m[x.shopCategory] = (m[x.shopCategory] || 0) + 1; return m; }, {});
ok(c.SHOP_ITEMS.length === 58 && cats.function === 6 && cats.upgrade === 4 && cats.big === 4 && cats.furniture === 44, '商店 58 = 6/4/4/44 ' + JSON.stringify(cats));
ok(c.ACHIEVEMENTS.length === 20, '成就 20');
ok(c.ROOMS.length === 5 && c.ROOMS.length === 5, '初始 H1 5 室');

// 事件数据合法性
const validUses = ['living', 'kitchen', 'master', 'second'];
const validActors = ['parent', 'partner', 'child', 'teen', 'baby', 'elder', 'elderY', 'dog', 'cat', 'gpig', 'parrot'];
const validRoles = ['listen', 'solve', 'chores', 'prep'];
let badEv = 0;
for (const e of Object.values(c.EVENTS)) {
  if (!e.id || !e.title || !e.icon || !e.short || !validUses.includes(e.use)) { badEv++; console.log(' bad fields', e.id); continue; }
  if (e.actor && !validActors.includes(e.actor)) { badEv++; console.log(' bad actor', e.id, e.actor); }
  if (e.member && e.member !== 'fish' && !c.CHARACTERS.some(ch => ch.member === e.member)) { badEv++; console.log(' bad member', e.id, e.member); }
  const anchorOk = ['photo'].includes(e.anchor) || !!c.FURNITURE_BY_ID[e.anchor];
  if (!anchorOk) { badEv++; console.log(' bad anchor', e.id, e.anchor); }
  if (!Array.isArray(e.plan) || !e.plan.length || e.plan.some(r => !validRoles.includes(r))) { badEv++; console.log(' bad plan', e.id, e.plan); }
  if (!Array.isArray(e.tags) || !e.tags.length) { badEv++; console.log(' bad tags', e.id); }
}
ok(badEv === 0, '100 事件字段/锚点/成员/plan 合法');
ok(new Set(Object.values(c.EVENTS).map(e => e.title)).size === 100, '100 事件标题唯一');

// 布局与路径回归（H1–H4）
for (let tier = 1; tier <= 4; tier++) {
  c.setHouseTier(tier);
  const uses = { ...c.DEFAULT_ROOM_USES };
  if (tier >= 2) uses.flex = tier === 2 ? 'petRoom' : 'kids';
  if (tier >= 3) uses.study = 'study';
  if (tier >= 4) uses.guest = 'guest';
  ok(c.ROOMS.length === 4 + tier, `H${tier} 房间数 ${c.ROOMS.length}`);
  for (const [name, layout] of [['default', c.DEFAULT_LAYOUT], ['recommended', c.RECOMMENDED_LAYOUT]]) {
    let bad = 0;
    for (const def of c.FURNITURE) {
      const p = layout[def.id]; if (!p || !p.placed) continue;
      const v = c.validatePlacement(layout, uses, def, p.x, p.z, p.rot, def.id);
      if (!v.valid) { bad++; console.log('  invalid', tier, name, def.id, p.x, p.z, p.rot, v.reason); }
    }
    ok(bad === 0, `H${tier} ${name} 布局全合法`);
    ok(c.layoutConnected(layout), `H${tier} ${name} 连通`);
    const grid = c.buildNavGrid(layout, c.NAV_PAD);
    let pathsOk = true;
    for (const r of c.ROOMS) {
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      const near = c.findNearbyWalkable(grid, cx, cz, [[0, 0]], 4);
      const start = c.findNearbyWalkable(grid, -2.6, 1.15, [[0, 0]], 4);
      if (!c.findGridPath(grid, start.x, start.z, near.x, near.z)) { pathsOk = false; console.log('  no path', tier, r.id); }
    }
    ok(pathsOk, `H${tier} ${name} 五/六/七/八室可达`);
    // 全可走格连通：不允许家具缝隙孤岛（可到达即可走出）
    {
      const vis = new Uint8Array(grid.cols * grid.rows); let comps = 0;
      for (let i = 0; i < grid.cols * grid.rows; i++) {
        if (grid.blocked[i] || vis[i]) continue; comps++;
        const q = [i]; vis[i] = 1;
        for (let qi = 0; qi < q.length; qi++) {
          const cur = q[qi], cc = cur % grid.cols, cr = Math.floor(cur / grid.cols);
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
            if (!dc && !dr) continue; const nc = cc + dc, nr = cr + dr;
            if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue; const ni = nr * grid.cols + nc;
            if (grid.blocked[ni] || vis[ni]) continue;
            if (dc && dr && (grid.blocked[cr * grid.cols + nc] || grid.blocked[nr * grid.cols + cc])) continue;
            vis[ni] = 1; q.push(ni);
          }
        }
      }
      ok(comps === 1, `H${tier} ${name} 全可走格单一连通分量`);
    }
  }
  const modsNull = null;
  const roster = ['parent', 'partner', 'child', 'elder', 'elderY', 'baby', 'teen', 'dog', 'cat', 'gpig', 'parrot'];
  const q = c.buildNightQueue(uses, c.makeRng(7), modsNull, roster);
  ok(q.length === 4 + tier, `H${tier} 基础事件数 ${q.length} = ${4 + tier}`);
  const allowedIds = new Set(c.ROOMS.map(r => r.id));
  ok(q.every(x => allowedIds.has(x.roomId)), `H${tier} 事件房间合法`);
  // 家庭过滤：无某成员时绝不出现该成员事件
  const q2 = c.buildNightQueue(uses, c.makeRng(11), modsNull, ['parent', 'child']);
  ok(q2.every(x => { const d = c.EVENTS[x.eventId]; return (!d.member || d.member === 'parent' || ['parent', 'child'].includes(d.member)) && (!d.actor || d.actor === 'parent' || ['parent', 'child'].includes(d.actor)); }), `H${tier} 家庭模板过滤成员事件`);
  const eff = c.evaluateLayout(c.DEFAULT_LAYOUT, uses, null, { carried: [], upgrades: [], car: false, houseTier: tier });
  const info = c.effectiveEventInfo(c.EVENTS.homework, c.baseUse('study'), eff);
  if (tier >= 3) ok(eff.houseTier === tier && info.lvMods.some(m => m.tag === '大户型'), `H${tier} 大户型事件 Lv+1`);
}

// 加成/道具/家装/代步车
c.setHouseTier(4);
const uses4 = { ...c.DEFAULT_ROOM_USES, flex: 'kids', study: 'study', guest: 'guest' };
const effAll = c.evaluateLayout(c.RECOMMENDED_LAYOUT, uses4, null, { carried: ['char_pillow', 'char_earplugs'], upgrades: ['up_curtain', 'up_storage', 'up_window', 'up_wifi'], car: true, houseTier: 4 });
const effDish = c.evaluateLayout(c.DEFAULT_LAYOUT, uses4, null, { carried: ['char_dishwasher'], upgrades: ['up_storage'], car: false, houseTier: 4 });
ok(Math.abs(effDish.actionSleepPct.chores - (-0.8)) < 1e-6, '随身洗碗机+燃气灶+收纳墙 家务 −80% → ' + effDish.actionSleepPct.chores);
ok(effAll.smax === 540, '助眠枕/遮光窗帘取最高睡眠上限 540 → ' + effAll.smax);
ok(effAll.eventLv.noise === -1, '耳塞/封窗噪音事件 Lv−1');
ok(effAll.eventLv.night === -1, '小夜灯家具起夜 Lv−1');
ok(Math.abs(effAll.actionSleepPct.chores - (-0.7)) < 1e-6, '洗碗机+燃气灶取最高 +收纳墙 −70% → ' + effAll.actionSleepPct.chores);
ok(Math.abs(effAll.actionSleepPct.study - (-0.3)) < 1e-6, '代步车学习动作时间 ×0.7');
const sc = c.scoreStats({ H: 10, B: 90, S: 510, M: 230, Mmax: 230 });
ok(sc.total === 83 && sc.grade === 'A', '评分公式 83/A → ' + sc.total + '/' + sc.grade);

// 动作阶段/隐蔽匹配
const evInfo = c.effectiveEventInfo(c.EVENTS.homework, 'kids', effAll);
const out = c.computeActionOutcome(c.ACTION_BY_ID.prep, evInfo, effAll);
ok(out.hiddenMatch === true && out.dH > 0 && out.sleep >= 4, '对症行为隐藏 ×1.3 且扣睡眠正常');
const out2 = c.computeActionOutcome(c.ACTION_BY_ID.scold, evInfo, effAll);
ok(out2.instantClose === true && out2.dH === -10 && out2.sleep === 8, '严厉批评固定 8min/H−10 立即关闭');

// 静态文件断言
const app = fs.readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
ok((app.match(/SLOT_COUNT = 4/g) || []).length === 1, '4 存档槽常量');
ok(app.includes('zhapi_family_v3_slot_'), '存档槽 key 前缀');
ok(app.includes('function buyShopItem') && app.includes('function toggleCarryItem'), '商店购买与携带接口存在');
ok(app.includes('function startDailyChallenge') && app.includes('function startEndlessRun'), '每日挑战与无尽接口存在');
ok(app.includes('function renderShareCanvas'), '分享图 Canvas');
const models = fs.readFileSync(new URL('../models.mjs', import.meta.url), 'utf8');
let builders = 0; for (const f of c.FURNITURE) if (models.includes(f.id + ': build') || models.includes('function build' + f.id[0].toUpperCase())) builders++;
ok(builders >= 20, '扩展家具 builder 已接线（抽样 ' + builders + '）');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(['slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal', 'btn-home-daily', 'btn-home-endless', 'btn-share'].every(id => html.includes(id)), '新 UI 入口全部存在');

console.log(fail ? ('FAILED ' + fail) : 'ALL FORMAL REGRESSION PASS');
process.exit(fail ? 1 : 0);
