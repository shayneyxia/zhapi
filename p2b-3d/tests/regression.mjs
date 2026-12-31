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
const validUses = ['living', 'kitchen', 'master', 'second', 'balcony'];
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

// 事件 → 房间 / 提示光 / 锚点相关性回归
{
  const useCounts = Object.values(c.EVENTS).reduce((m, e) => { m[e.use] = (m[e.use] || 0) + 1; return m; }, {});
  ok(['living', 'kitchen', 'master', 'second', 'balcony'].every(u => useCounts[u] > 0), '五类房间/阳台都有事件池：' + JSON.stringify(useCounts));
  const balconyIds = ['ex_parent_laundry', 'ex_house_balcony', 'ex_house_drain', 'ex_house_mirror'];
  ok(balconyIds.every(id => c.EVENTS[id].use === 'balcony' && c.EVENTS[id].roomLock === 'balcony' && c.EVENTS[id].anchorAlt && c.FURNITURE_BY_ID[c.EVENTS[id].anchor].fit.includes('balcony') && c.FURNITURE_BY_ID[c.EVENTS[id].anchorAlt].fit.includes('balcony')), '阳台 4 件事件 use/roomLock/锚点均在阳台');
  ok(c.EVENTS.child_sick.use === 'second' && c.EVENTS.child_sick.anchor === 'childBed', '孩子半夜发烧：次卧 + 儿童床锚点');
  ok(c.EVENTS.ex_chain_sick_spread.use === 'second' && c.EVENTS.ex_chain_sick_spread.anchor === 'childBed' && c.EVENTS.ex_chain_sick_spread.anchorAlt === 'bedDouble', '孩子发烧连锁：次卧 + 儿童床锚点（备用双人床）');
  ok(c.EVENTS.ex_house_window.roomLock === 'master' && c.EVENTS.ex_house_mold.roomLock === 'second' && c.EVENTS.ex_house_fuse.roomLock === 'living' && c.EVENTS.wild_photo.roomLock === 'living', '房名/固定锚点事件已锁定对应房间');
  ok(c.isHouseEvent(c.EVENTS.kitchen_food) && c.isHouseEvent(c.EVENTS.ex_house_balcony) && c.isHouseEvent(c.EVENTS.wild_speaker), '房屋事件走绿光：厨房/阳台/无成员离谱事件');
  ok(!c.isHouseEvent(c.EVENTS.child_sick) && !c.isHouseEvent(c.EVENTS.ex_parent_meeting) && !c.isHouseEvent(c.EVENTS.ex_baby_monitor) && !c.isHouseEvent(c.EVENTS.ex_chain_dog_lamp), '成员无出场角色事件不再误判为房屋绿光');
  const allRoster = ['parent', 'partner', 'child', 'elder', 'elderY', 'baby', 'teen', 'dog', 'cat', 'gpig', 'parrot'];
  let seedBad = 0, lockBad = 0, dupRoom = 0, wildBad = 0, anchorBad = 0;
  const baseRooms = new Set(['master', 'second', 'kitchen', 'living', 'balcony']);
  for (let tier = 1; tier <= 4; tier++) {
    c.setHouseTier(tier);
    const uses = { ...c.DEFAULT_ROOM_USES };
    if (tier >= 2) uses.flex = 'kids';
    if (tier >= 3) uses.study = 'study';
    if (tier >= 4) uses.guest = 'guest';
    for (let seed = 1; seed <= 25; seed++) {
      const q = c.buildNightQueue(uses, c.makeRng(seed), null, allRoster);
      if (q.length !== 4 + tier) seedBad++;
      if (q.filter(x => c.EVENTS[x.eventId].wild).length !== 1) wildBad++;
      if (new Set(q.map(x => x.roomId)).size !== q.length) dupRoom++;
      for (const x of q) {
        const d = c.EVENTS[x.eventId];
        if (d.roomLock && d.roomLock !== x.roomId) lockBad++;
        if (baseRooms.has(x.roomId)) {
          if (d.anchor === 'photo') { if (x.roomId !== 'living') anchorBad++; continue; }
          const room = c.ROOM_BY_ID[x.roomId];
          const inRoom = (aid) => { const p = c.DEFAULT_LAYOUT[aid]; return p && p.placed && p.x >= room.x0 && p.x <= room.x1 && p.z >= room.z0 && p.z <= room.z1; };
          if (![d.anchor, d.anchorAlt].some(inRoom)) anchorBad++;
        }
      }
    }
  }
  c.setHouseTier(1);
  ok(seedBad === 0, 'H1–H4 × 25 种子：每夜事件数 5/6/7/8 保持');
  ok(wildBad === 0, '每夜保底且恰好 1 件离谱事件（替换目标房间常规事件）');
  ok(dupRoom === 0, '每夜每个房间恰好 1 件事件（含阳台）');
  ok(lockBad === 0, '所有房名/固定锚点事件只出现在锁定房间');
  ok(anchorBad === 0, '基础房间事件锚点/备用锚点均落在提示光的同一房间');
}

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

// 商店：难度分档 + 每夜随机货架
{
  ok(JSON.stringify(c.SHOP_DIFF_SIZE) === '[6,8,10,12,14,16]', '商店货架件数 6/8/10/12/14/16');
  ok(c.shopDifficultyFor(1, 0) === 1 && c.shopDifficultyFor(1, 8) === 2 && c.shopDifficultyFor(1, 16) === 3 && c.shopDifficultyFor(1, 80) === 3, '难度：H1 随夜班 1→2→3 封顶');
  ok(c.shopDifficultyFor(2, 0) === 2 && c.shopDifficultyFor(3, 8) === 4 && c.shopDifficultyFor(4, 24) === 6, '难度：户型 H2/H3/H4 递进到 D6');
  ok(c.SHOP_ITEMS.every(it => c.shopItemUnlockDiff(it) >= 1 && c.shopItemUnlockDiff(it) <= 6), '58 件商品都有 1–6 级解锁难度');
  for (const tier of [1, 2, 3, 4]) {
    const nights = tier === 1 ? 0 : 24;
    const diff = c.shopDifficultyFor(tier, nights);
    const batch = c.rollShopBatch({ ownedIds: [...c.STARTER_OWNED], houseTier: tier, nightsDone: nights, seed: 42 });
    const want = c.SHOP_DIFF_SIZE[diff - 1];
    ok(batch.length === want && new Set(batch).size === batch.length, `D${diff}/H${tier} 货架恰好 ${batch.length} 件不重复`);
    ok(batch.every(id => { const it = c.SHOP_ITEMS.find(x => x.id === id); return it && !c.STARTER_OWNED.includes(id) && c.shopItemUnlockDiff(it) <= diff && c.shopPrereqMet(it, tier); }), `D${diff}/H${tier} 货架商品均达难度且满足前置`);
    if (tier < 4) {
      const nextId = tier === 1 ? 'house_2' : tier === 2 ? 'house_3' : 'house_4';
      ok(batch.includes(nextId), `H${tier} 下一档户型 ${nextId} 必上架`);
    }
  }
  const b1 = c.rollShopBatch({ ownedIds: [...c.STARTER_OWNED], houseTier: 1, nightsDone: 0, seed: 7 });
  const b1b = c.rollShopBatch({ ownedIds: [...c.STARTER_OWNED], houseTier: 1, nightsDone: 0, seed: 7 });
  const b1c = c.rollShopBatch({ ownedIds: [...c.STARTER_OWNED], houseTier: 1, nightsDone: 0, seed: 8 });
  ok(JSON.stringify(b1) === JSON.stringify(b1b), '同种子货架可复现');
  ok(JSON.stringify(b1) !== JSON.stringify(b1c), '不同种子货架不同');
  // 拥有后不再上架；下一档住宅升级后释放新一批（模拟买光上期非户型商品，但没买 house_2）
  const boughtNotHouse = b1.filter(id => id !== 'house_2');
  const b2 = c.rollShopBatch({ ownedIds: [...c.STARTER_OWNED, ...boughtNotHouse], houseTier: 1, nightsDone: 0, seed: 9 });
  ok(b2.filter(id => id !== 'house_2').every(id => !b1.includes(id)), '已拥有的上期商品不再重复上架');
  ok(b2.includes('house_2'), '未买下 house_2 时仍保底上架');
  // 可收集性：模拟不断换夜抽货架，58 件最终都能出现在货架并买齐
  const allOwned = new Set(c.STARTER_OWNED);
  let simTier = 1;
  for (let i = 0; i < 800; i++) {
    const batch = c.rollShopBatch({ ownedIds: [...allOwned], houseTier: simTier, nightsDone: 24, seed: 1000 + i });
    for (const id of batch) allOwned.add(id);
    if (allOwned.has('house_2')) simTier = Math.max(simTier, 2);
    if (allOwned.has('house_3')) simTier = Math.max(simTier, 3);
    if (allOwned.has('house_4')) simTier = Math.max(simTier, 4);
  }
  ok(c.SHOP_ITEMS.every(it => allOwned.has(it.id)), '长期夜班 + 换房可逐步买齐 58 件商店商品');
}

// 动作阶段/隐蔽匹配
const evInfo = c.effectiveEventInfo(c.EVENTS.homework, 'kids', effAll);
const out = c.computeActionOutcome(c.ACTION_BY_ID.prep, evInfo, effAll);
ok(out.hiddenMatch === true && out.dH > 0 && out.sleep >= 4, '对症行为隐藏 ×1.3 且扣睡眠正常');
const out2 = c.computeActionOutcome(c.ACTION_BY_ID.scold, evInfo, effAll);
ok(out2.instantClose === true && out2.dH === -10 && out2.sleep === 8, '严厉批评固定 8min/H−10 立即关闭');

// 完整 14 动作（12 处置 + 2 实用）
const ACT_IDS = ['empathy', 'diy', 'humor', 'reason', 'scold', 'money', 'help', 'ignore', 'er', 'prep', 'chores', 'allnight', 'breathe', 'overtime'];
ok(c.ACTIONS.length === 14 && ACT_IDS.every(id => c.ACTION_BY_ID[id]), '恢复完整 14 个动作（12 处置 + 2 实用）');
ok(c.ACTION_BY_ID.help.perNight === 1 && c.ACTION_BY_ID.breathe.noClose === true && c.ACTION_BY_ID.overtime.noClose === true, '请外援/深呼吸/熬夜加班次数与不关闭标记');
const money1 = c.computeActionOutcome(c.ACTION_BY_ID.money, evInfo, effAll, { moneyUses: 0 });
const money2 = c.computeActionOutcome(c.ACTION_BY_ID.money, evInfo, effAll, { moneyUses: 1 });
ok(money1.dH > money2.dH && money2.notes.some(n => n.includes('第 2 次')), '花钱摆平同夜第 2 次起收益减半');
const oEr = c.computeActionOutcome(c.ACTION_BY_ID.er, evInfo, effAll);
ok(oEr.hiddenAbsurd === true && oEr.dH < c.computeActionOutcome(c.ACTION_BY_ID.er, { ...evInfo, tags: ['health'] }, effAll).dH, '非健康事件送急诊判离谱并受罚');
const oNight = c.computeActionOutcome(c.ACTION_BY_ID.allnight, evInfo, effAll);
ok(oNight.hiddenAbsurd === true, '非健康事件通宵陪护判离谱');
const oBreath = c.computeActionOutcome(c.ACTION_BY_ID.breathe, evInfo, effAll);
ok(oBreath.utility === true && oBreath.noClose === true && oBreath.dB === -10 && oBreath.sleep === 15, '深呼吸 15min/B−10 且不关闭事件');
const oOT = c.computeActionOutcome(c.ACTION_BY_ID.overtime, evInfo, effAll);
ok(oOT.utility === true && oOT.budget === -60 && oOT.sleep === 60 && oOT.dH === -2 && oOT.dB === 5, '熬夜加班 60min 换 +¥60 预算且不关闭事件');

// 自定义家庭：任意勾选成员，不按伴侣 / 单身做任何限制
ok(c.CUSTOM_MEMBERS.length === 11 && ['parent', 'partner', 'elderY', 'elder', 'child', 'teen', 'baby', 'dog', 'cat', 'gpig', 'parrot'].every(id => c.CUSTOM_MEMBER_IDS.includes(id)), '自定义家庭成员池覆盖家长 / 伴侣 / 老人 / 孩子 / 宠物');
const couplePets = c.normalizeRoster(['partner', 'dog', 'cat', 'gpig', 'parrot']);
ok(couplePets.includes('parent') && couplePets.includes('partner') && couplePets.includes('dog') && couplePets.includes('cat'), '有伴侣同时选择宠物合法（不再互斥）');
ok(c.matchFamilyTemplate(couplePets) === 'custom', '非预设组合自动识别为自定义家庭');
ok(c.normalizeRoster([]).join(',') === 'parent' && c.normalizeRoster(['dog', 'parent', 'dog', 'fish']).join(',') === 'parent,dog', '家长必选、去重并过滤无效成员');
ok(c.matchFamilyTemplate(c.TEMPLATE_BY_ID.three.members) === 'three' && c.matchFamilyTemplate(c.TEMPLATE_BY_ID.zoo.members) === 'zoo', '恰好等于预设时自动匹配预设模板');
ok(c.flexUseForRoster(couplePets) === 'petRoom' && c.flexUseForRoster(['parent', 'partner', 'child', 'dog']) === 'kids', '自定义阵容的第 6 格弹性房用途按成员自动推导');
c.setHouseTier(1);
const customQ = c.buildNightQueue(c.DEFAULT_ROOM_USES, c.makeRng(7), null, couplePets);
ok(customQ.length === 5 && customQ.every(q => { const d = c.EVENTS[q.eventId]; return [d.member, d.actor].every(m => !m || m === 'parent' || couplePets.includes(m)); }), '自定义家庭夜班事件池严格按实际成员过滤');

// 静态文件断言
const app = fs.readFileSync(new URL('../app.mjs', import.meta.url), 'utf8');
ok((app.match(/SLOT_COUNT = 4/g) || []).length === 1, '4 存档槽常量');
ok(app.includes('zhapi_family_v3_slot_'), '存档槽 key 前缀');
ok(app.includes('function buyShopItem') && app.includes('function toggleCarryItem'), '商店购买与携带接口存在');
ok(app.includes('function ensureShopStock') && app.includes('DAILY_SHOP_SIZE') && app.includes('function openShopFromSettle') && app.includes('function leaveShopToHome') && app.includes('function shopDayNumber') && !app.includes('rerollShopStock') && !app.includes('data-shop-reroll'), '商店改为每局结算后一次、每日固定 4 件轮换，无换一批');
ok(app.includes('btn-settle-shop') && app.includes('btn-shop-leave') && app.includes('回家 · 下一关') && app.includes('开始值班'), '结算与商店引导：分享 / 去商店 / 回家·下一关，回家后开始值班进入下一关');
const daily4a = c.rollDailyShop({ ownedIds: [...c.STARTER_OWNED], houseTier: 1, nightsDone: 0, seed: 11 });
const daily4b = c.rollDailyShop({ ownedIds: [...c.STARTER_OWNED], houseTier: 1, nightsDone: 0, seed: 12 });
ok(c.DAILY_SHOP_SIZE === 4 && daily4a.length === 4 && new Set(daily4a).size === 4 && JSON.stringify(daily4a) !== JSON.stringify(daily4b), '每日货架固定恰好 4 件且随日期种子轮换');
ok(daily4a.every(id => c.SHOP_ITEMS.find(x => x.id === id)?.shopCategory !== 'big') && daily4b.every(id => c.SHOP_ITEMS.find(x => x.id === id)?.shopCategory !== 'big'), '每日 4 件不含房 / 车大件');
const bigShopItems = c.SHOP_ITEMS.filter(it => it.shopCategory === 'big');
ok(bigShopItems.length === 4 && ['house_2', 'house_3', 'house_4', 'car'].every(id => bigShopItems.some(it => it.id === id)), '房 / 车 4 个大件走常驻区');

ok(app.includes('function startDailyChallenge') && app.includes('function startEndlessRun'), '每日挑战与无尽接口存在');
ok(app.includes('function renderShareCanvas'), '分享图 Canvas');
ok(app.includes('isHouseEvent') && !app.includes('!ev.def.actor') && !app.includes('!state.active.def.actor') && !app.includes('!active.def.actor'), '事件提示光类型统一由 isHouseEvent 判定（成员无角色出场不误走绿光）');
ok(app.includes('ev.focus.modelItem === \'sofa\''), '沙发破口道具仅在焦点确实为沙发时展示');
const models = fs.readFileSync(new URL('../models.mjs', import.meta.url), 'utf8');
let builders = 0; for (const f of c.FURNITURE) if (models.includes(f.id + ': build') || models.includes('function build' + f.id[0].toUpperCase())) builders++;
ok(builders >= 20, '扩展家具 builder 已接线（抽样 ' + builders + '）');
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(['slots-modal', 'shop-modal', 'achievements-modal', 'collection-modal', 'settings-modal', 'share-modal', 'btn-home-daily', 'btn-home-endless', 'btn-share', 'shop-shelf'].every(id => html.includes(id)), '新 UI 入口全部存在');
ok(html.includes('id="btn-share"') && html.includes('id="btn-settle-shop"') && html.includes('id="btn-redecorate"') && html.includes('id="btn-shop-leave"') && !html.includes('id="btn-settle-home"') && !html.includes('id="btn-restart-slice"') && !html.includes('id="btn-shop-menu"'), '结算页为 分享图 / 去商店 / 回家·下一关；商店离开键为 回家·下一关');
ok(html.includes('settle-hero') && html.includes('settle-grade') && html.includes('settle-roast') && !html.includes('settle-summary') && !html.includes('settle-layout') && !html.includes('settle-events'), '结算页精简为评分 + 吐槽 + 四维');
ok(html.includes('id="family-builder"') && app.includes('familyMemberToggleHTML') && app.includes('data-setup-member') && app.includes('data-family-member') && app.includes('function applyFamilyRoster') && app.includes('function toggleFamilyMember'), '自定义家庭勾选 UI 与逻辑已接入开局向导和家庭成员弹窗');
ok(html.includes('id="shop-permanent"') && app.includes('function renderShopPermanent') && app.includes('rollDailyShop') && app.includes('isPermanentBig') && app.includes('常驻大件') && app.includes('每档限购一次'), '商店常驻大件区（房 / 车）独立于每日 4 件已接入');
ok(app.includes("if (it.id === 'house_2') return state.houseTier >= 2") && app.includes("if (it.id === 'house_3') return state.houseTier >= 3") && app.includes("if (it.id === 'house_4') return state.houseTier >= 4") && app.includes("if (it.id === 'car') return state.car") && app.includes('本存档已购买过（每档限购一次）'), '每个存档每档房和车只能购买一次（已购不可重复购买）');
ok(!app.includes('setupTemplatesFor') && !app.includes('setupTemplatesFor') && app.includes("['identity', 'partner', ...(s.roster.includes('partner') ? ['spouseName'] : []), 'family', 'confirm']") && app.includes('data-setup-pick="partner" data-val="yes"') && app.includes('data-setup-pick="partner" data-val="no"') && app.includes('setupFamilyToggle') && app.includes('setup-family-note') && app.includes('家庭成员位 ${s.roster.length} / ${cap}') && app.includes('先选婴儿'), '开局向导改为 你的角色 → 是否有伴侣 → 伴侣称呼（无则跳过）→ 家庭成员按 5 个成员位勾选，婴儿先于儿童');
ok((app.match(/FAMILY_TEMPLATES\.map/g) || []).length === 0 && !html.includes('setup-presets'), '开局家庭成员页不再展示预设模板，改为自由勾选');
ok(app.includes('function settleRoastLine') && !app.includes('权重：和谐 40%') && !app.includes('settle-layout'), '结算不再输出长段回顾');
ok(!html.includes('存档槽') && !app.includes('存档槽'), '玩家界面统一使用「存档」');
ok((html.match(/class="help-step"/g) || []).length === 6, '玩法说明精简为 6 条');
ok(!html.includes('home-scene-hint') && !html.includes('setup-lead'), '首页与向导冗余说明已移除');
ok(html.includes('id="btn-quick-home"') && app.includes('function quickHome') && app.includes('btn-quick-home') && app.includes('goHomeFromGame(true)'), '任何场合一键退出回主页入口与逻辑已接入');
const cssClean = fs.readFileSync(new URL('../clean-ui.css', import.meta.url), 'utf8');
ok(cssClean.includes('.quick-home') && cssClean.includes('body[data-screen="home"] .quick-home{display:none'), '快捷主页按钮在所有页面/弹窗之上且首页隐藏');
ok(app.includes('action-card') && app.includes('action.kind === \'utility\'') && app.includes('actionUsedCount') && app.includes('state.night = { queue: q, spawnIndex: 0, resolvedCount: 0, records: [], activeUid: null, clock: 0, spawnAt, finishAt: null, ctx, mode: state.mode, actionUses: {} }'), '14 动作面板渲染与每夜次数记录已接线');

// 家庭成员位 / 添置家当：容量由户型 / 代步车决定，先有婴儿才会有儿童
ok(c.FAMILY_CAPACITY_BY_TIER.join(',') === '5,7,8,10' && c.FAMILY_CAP_MAX === 11 && c.FAMILY_CAR_CAP_BONUS === 1, '家庭成员位阶梯 H1 5 / H2 7 / H3 8 / H4 10，上限 11，代步车 +1');
ok(c.familyCapacity({ houseTier: 1, car: false }) === 5 && c.familyCapacity({ houseTier: 2, car: false }) === 7 && c.familyCapacity({ houseTier: 3, car: true }) === 9 && c.familyCapacity({ houseTier: 4, car: false }) === 10 && c.familyCapacity({ houseTier: 4, car: true }) === 11 && c.familyCapacity({ houseTier: 9, car: true }) === 11, 'familyCapacity 按户型与代步车计算并封顶 11');
ok(c.FAMILY_EXPANSIONS.length === 10 && c.FAMILY_EXPANSIONS.every(x => c.CUSTOM_MEMBER_IDS.includes(x.id) && x.id !== 'parent' && x.cost > 0 && x.tier >= 1 && x.tier <= 4), '家庭成员候选池 10 名（除家长外的全部成员），带户型门槛与费用');
ok(c.FAMILY_EXPANSIONS.filter(x => x.car).map(x => x.id).sort().join(',') === 'elderY,teen', '爷爷与青少年需要代步车接送');
const babyDef = c.FAMILY_EXPANSIONS.find(x => x.id === 'baby'), childDef = c.FAMILY_EXPANSIONS.find(x => x.id === 'child');
ok(babyDef.tier === 2 && babyDef.cost === 800 && childDef.tier === 3 && childDef.cost === 1200 && childDef.requires === 'baby' && c.FAMILY_EXPANSIONS.indexOf(babyDef) < c.FAMILY_EXPANSIONS.indexOf(childDef), '解锁顺序：婴儿 H2 ¥800 先于儿童 H3 ¥1200，儿童需先有婴儿');
ok(c.FAMILY_MEMBER_REQUIRES.child === 'baby' && c.familyMemberPrereqMissing('child', ['parent']) === 'baby' && c.familyMemberPrereqMissing('child', ['parent', 'baby']) === null, '婴儿→儿童前置判定');
// 开局家庭成员勾选（初始容量 5：有伴侣占 1 位可再选 3 人；单身可再选 4 人）
{
  const a = c.setupFamilyToggle(['parent', 'partner'], 'child');
  ok(!a.ok && a.code === 'PREREQ', '开局没有婴儿时不能勾选儿童');
  const b = c.setupFamilyToggle(['parent', 'partner'], 'baby');
  ok(b.ok && b.roster.includes('baby'), '开局可先勾选婴儿');
  const d = c.setupFamilyToggle(b.roster, 'child');
  ok(d.ok && d.roster.includes('child'), '选了婴儿之后儿童解锁');
  const e = c.setupFamilyToggle(['parent', 'partner', 'baby', 'child'], 'baby');
  ok(!e.ok && e.code === 'DEPENDENT', '有儿童时不能单独移除婴儿');
  const r1 = ['parent', 'partner'];
  const r2 = c.setupFamilyToggle(r1, 'elder').roster;
  const r3 = c.setupFamilyToggle(r2, 'dog').roster;
  const r4 = c.setupFamilyToggle(r3, 'cat').roster;
  ok(r4.length === 5 && c.setupFamilyToggle(r4, 'gpig').code === 'CAP', '有伴侣时家庭容量 5：可选 3 位家人，第 4 位提示已满');
  const s2 = c.setupFamilyToggle(['parent'], 'elder').roster;
  const s3 = c.setupFamilyToggle(s2, 'dog').roster;
  const s4 = c.setupFamilyToggle(s3, 'cat').roster;
  const s5 = c.setupFamilyToggle(s4, 'gpig').roster;
  ok(s5.length === 5 && c.setupFamilyToggle(s5, 'parrot').code === 'CAP', '单身家长时可选择 4 位家人，第 5 位提示已满');
}
const baseR = ['parent', 'partner', 'elder', 'dog']; // 4 人，无婴儿 / 儿童
const sp = c.familyExpandState('partner', { roster: ['parent', 'elder', 'dog'], houseTier: 1, car: false, money: 500 });
ok(sp.ok && sp.def && sp.def.id === 'partner' && sp.cap === 5, 'H1（3/5）可为伴侣购置家当');
ok(c.familyExpandState('partner', { roster: ['parent', 'elder', 'dog'], houseTier: 1, car: false, money: 499 }).code === 'MONEY', '存款不足时不能购置家当');
ok(c.familyExpandState('baby', { roster: baseR, houseTier: 1, car: false, money: 9999 }).code === 'TIER', 'H1 不能为 H2 的婴儿购置家当');
ok(c.familyExpandState('child', { roster: baseR, houseTier: 3, car: false, money: 9999 }).code === 'PREREQ', 'H3 没有婴儿时不能为儿童购置家当');
ok(c.familyExpandState('child', { roster: [...baseR, 'baby'], houseTier: 3, car: false, money: 9999 }).ok, 'H3 已有婴儿后可为儿童购置家当');
ok(c.familyExpandState('elderY', { roster: baseR, houseTier: 2, car: false, money: 9999 }).code === 'CAR' && c.familyExpandState('teen', { roster: baseR, houseTier: 3, car: false, money: 9999 }).code === 'CAR', '爷爷 / 青少年缺代步车被拦截');
const full5 = ['parent', 'partner', 'elder', 'dog', 'gpig'];
ok(c.familyExpandState('cat', { roster: full5, houseTier: 1, car: false, money: 9999 }).code === 'CAP', '家庭成员位已满时不能继续购置家当');
ok(c.familyExpandState('cat', { roster: full5, houseTier: 2, car: false, money: 9999 }).ok && c.familyExpandState('elderY', { roster: full5, houseTier: 2, car: true, money: 9999 }).ok, '换两居 / 购车后解锁更多家庭成员位');
ok(c.familyExpandState('cat', { roster: full5, houseTier: 1, car: true, money: 9999 }).ok, '代步车 +1 成员位可提前添置一位');
const allR = [...c.CUSTOM_MEMBER_IDS];
ok(c.FAMILY_EXPANSIONS.every(x => c.familyExpandState(x.id, { roster: allR, houseTier: 4, car: true, money: 999999 }).code === 'OWNED'), '全员 11 位在家时全部候选显示已在家');
ok(c.expansionEventCount('cat') > 0 && c.expansionEventCount('partner') > 0 && c.expansionEventCount('teen') > 0, '新成员有专属事件可解锁');
const house2Item = c.SHOP_ITEMS.find(x => x.id === 'house_2');
ok(house2Item && house2Item.price === 2400 && c.HOUSE_TIERS[1].price === '¥2,400' && house2Item.desc.includes('家庭成员位 5→7'), '两居降价到 ¥2,400，早期即可体验户型扩张');
ok(app.includes('function expandFamilyMember') && app.includes('function familyExpandCardHTML') && app.includes('data-expand-member') && app.includes('familyExpandState(id, { roster: state.roster, houseTier: state.houseTier, car: state.car, money: state.money })') && app.includes('购置家当'), '添置家当函数、校验、购置家当文案与点击入口已接线');
ok(app.includes('function flushFamilyPromptAfterHome') && app.includes('familyPromptPending = true') && app.includes('flushFamilyPromptAfterHome();') && app.includes('家庭成员位 ${capBefore}→${capAfter}'), '换房 / 买车扩容后回家自动弹出添置家当界面');
ok(html.includes('id="family-capacity"') && html.includes('id="family-expand-list"') && html.includes('id="family-expand-note"') && html.includes('id="family-expand-count"') && html.includes('添置家当') && !html.includes('家庭扩张') && !html.includes('迎接') && !html.includes('招募'), '添置家当 UI 容器与文案存在，不再使用招募/迎接/家庭扩张包装');
ok(cssClean.includes('.fx-card') && cssClean.includes('.fc-bar') && cssClean.includes('.family-expand-list') && cssClean.includes('.setup-slots') && cssClean.includes('.fb-btn.locked'), '添置家当与开家庭成员位样式已加入');

console.log(fail ? ('FAILED ' + fail) : 'ALL FORMAL REGRESSION PASS');
process.exit(fail ? 1 : 0);
