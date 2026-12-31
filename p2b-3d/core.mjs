import { EXTRA_EVENTS, EXTRA_FURNITURE, FURNITURE_PRICES, STARTER_OWNED, FUNCTION_ITEMS, HOME_UPGRADES, BIG_ITEMS, ACHIEVEMENTS, DEFAULT_SETTINGS } from './formal-data.mjs';
export { FURNITURE_PRICES, STARTER_OWNED, FUNCTION_ITEMS, HOME_UPGRADES, BIG_ITEMS, ACHIEVEMENTS, DEFAULT_SETTINGS, EXTRA_FURNITURE };

/* 扎啤家庭 · P2-B 3D 垂直切片 · 纯数据 / 数值 / 摆放 / 寻路核心（与渲染无关）
   包含：1 户型 5 室（H1 一居）、4 种可切换房间用途、24 件家具、12 时令 + 13 事件词缀、摆放 OBB 碰撞与数值预览、
   事件队列 / 有效 Lv / 动作实际消耗与收益、0.5m 网格 A* 寻路、四指标评分。 */

export const FOOTPRINT = { x0: -5.5, x1: 5.5, z0: -3.1, z1: 3.1 };
export const EDITABLE_ROOM_IDS = ['living', 'kitchen', 'master', 'second'];
export const BASE_SMAX = 480;
export const BASE_BUDGET = 160;

export const USES = {
  living: {
    id: 'living', name: '客厅', icon: '🛋️', color: '#3f9992', floorTint: '#f2e1c6',
    eventId: 'dog_chew',
    desc: '狗啃沙发 / 全家福离谱事件；适配沙发、电视柜、茶几、落地灯',
    fitSummary: '客厅事件 H +1 · 情绪事件 H +1 · 装饰 / 事件池',
  },
  kitchen: {
    id: 'kitchen', name: '厨房', icon: '🍳', color: '#e5a152', floorTint: '#f4dec0',
    eventId: 'kitchen_food',
    desc: '冰箱食材告急；适配冰箱、燃气灶、餐桌椅、洗碗机',
    fitSummary: '食材事件 Lv−1 · 家务动作睡眠 −50% / −10% · 家庭活动 H +1',
  },
  master: {
    id: 'master', name: '主卧', icon: '🛏️', color: '#9b8ad6', floorTint: '#e9dfe9',
    eventId: 'elder_night',
    desc: '老人起夜；适配双人床、床头柜、小夜灯、助眠枕',
    fitSummary: '睡眠上限 +30 / +60 · 起夜事件 Lv−1 · 装饰',
  },
  second: {
    id: 'second', name: '次卧', icon: '📚', color: '#e78f8f', floorTint: '#f3ded8',
    eventId: 'homework',
    desc: '孩子作业写不完；适配儿童床、儿童书桌、台灯',
    fitSummary: '学习事件 Lv−1 · 学习动作睡眠 −10min · 睡眠事件 H +1',
  },
  balcony: {
    id: 'balcony', name: '阳台·卫浴', icon: '🚿', color: '#7ec8e3', floorTint: '#e2edf0',
    eventId: null, fixed: true,
    desc: '固定用途（不参与切换）；适配热水器，作为宠物活动与晾晒区',
    fitSummary: '冬季房屋事件 Lv−1（本夜暂未生效）',
  },
  kids: {
    id: 'kids', name: '儿童房·弹性房', icon: '🧸', color: '#e78f8f', floorTint: '#f3ded8', eventId: 'homework', base: 'second',
    desc: '按家庭模板命名的第 6 格：儿童房 / 老人房 / 宠物房 / 婴儿房；对应事件 Lv−1',
    fitSummary: '对应成员事件 Lv−1 · 适配儿童 / 学习家具',
  },
  elderRoom: {
    id: 'elderRoom', name: '老人房', icon: '👵', color: '#9b8ad6', floorTint: '#e9dfe9', eventId: 'elder_night', base: 'master',
    desc: '弹性老人房：起夜 / 健康事件 Lv−1；适配护理床、小夜灯、扶手',
    fitSummary: '起夜 / 健康事件 Lv−1',
  },
  petRoom: {
    id: 'petRoom', name: '宠物房', icon: '🐾', color: '#3f9992', floorTint: '#e6f0e8', eventId: 'pet_cat_zoomies', base: 'living',
    desc: '弹性宠物房：宠物事件 Lv−1；适配猫爬架、狗窝、荷兰猪笼、鸟笼',
    fitSummary: '宠物事件 Lv−1',
  },
  babyRoom: {
    id: 'babyRoom', name: '婴儿房', icon: '🍼', color: '#9b8ad6', floorTint: '#f0e6ef', eventId: 'baby_cry', base: 'master',
    desc: '弹性婴儿房：夜啼 / 健康事件 Lv−1；适配加湿器、空气净化器',
    fitSummary: '健康 / 婴儿事件 Lv−1',
  },
  study: {
    id: 'study', name: '书房', icon: '📚', color: '#e5a152', floorTint: '#f2e4cc', eventId: 'homework', base: 'second',
    desc: '第 7 格固定书房：学习 / 情绪事件 Lv−1；适配书柜、电脑桌、台灯',
    fitSummary: '学习 / 情绪事件 Lv−1',
  },
  guest: {
    id: 'guest', name: '客房', icon: '🛏️', color: '#7ec8e3', floorTint: '#e2edf0', eventId: 'child_tv', base: 'living',
    desc: '第 8 格固定客房：每夜预算再 +10；亲戚借住类事件高发',
    fitSummary: '每夜预算 +10',
  },
};
export const USE_BASE = { kids: 'second', elderRoom: 'master', petRoom: 'living', babyRoom: 'master', study: 'second', guest: 'living' };
export function baseUse(useId) { return USE_BASE[useId] || useId; }
export const EDITABLE_USES = ['living', 'kitchen', 'master', 'second'];
export const FLEX_USES = ['kids', 'elderRoom', 'petRoom', 'babyRoom'];

export const ROOMS = [
  { id: 'master', name: '主卧', x0: -5.5, x1: -1.9, z0: -3.1, z1: -0.1, editable: true, defaultUse: 'master' },
  { id: 'second', name: '次卧', x0: -1.9, x1: 1.9, z0: -3.1, z1: -0.1, editable: true, defaultUse: 'second' },
  { id: 'kitchen', name: '厨房', x0: 1.9, x1: 5.5, z0: -3.1, z1: -0.1, editable: true, defaultUse: 'kitchen' },
  { id: 'living', name: '客厅', x0: -5.5, x1: 1.9, z0: -0.1, z1: 3.1, editable: true, defaultUse: 'living' },
  { id: 'balcony', name: '阳台·卫浴', x0: 1.9, x1: 5.5, z0: -0.1, z1: 3.1, editable: false, defaultUse: 'balcony' },
];
export const ROOM_BY_ID = Object.fromEntries(ROOMS.map(r => [r.id, r]));

export const WALL_HEIGHT_OUTER = 2.05;
export const WALL_HEIGHT_INNER = 0.52;
export const DOORS = [
  { id: 'master_second', wall: 'v', x: -1.9, a: -2.55, b: -1.05, rooms: ['master', 'second'] },
  { id: 'second_kitchen', wall: 'v', x: 1.9, a: -2.55, b: -1.05, rooms: ['second', 'kitchen'] },
  { id: 'living_balcony', wall: 'v', x: 1.9, a: 0.45, b: 1.95, rooms: ['living', 'balcony'] },
  { id: 'master_living', wall: 'h', z: -0.1, a: -4.45, b: -2.45, rooms: ['master', 'living'] },
  { id: 'second_living', wall: 'h', z: -0.1, a: -1.3, b: 0.45, rooms: ['second', 'living'] },
  { id: 'kitchen_balcony', wall: 'h', z: -0.1, a: 2.35, b: 4.25, rooms: ['kitchen', 'balcony'] },
];
// 摆放合法性通过 OBB 碰撞 + 临时网格连通性校验（确保不会把门洞 / 房间堵死）
export const DOOR_ZONES = [];

/* ---------------- 正式版 H1–H4 动态户型 ---------------- */
const BASE_ROOMS = ROOMS.map(r => ({ ...r }));
const BASE_DOORS = DOORS.map(d => ({ ...d }));
export const EXTRA_ROOMS = [
  { id: 'flex', name: '弹性房', x0: 5.5, x1: 8.7, z0: -0.1, z1: 3.1, editable: true, allowedUses: FLEX_USES, defaultUse: 'kids' },
  { id: 'study', name: '书房', x0: 5.5, x1: 8.7, z0: -3.1, z1: -0.1, editable: false, allowedUses: ['study'], defaultUse: 'study' },
  { id: 'guest', name: '客房', x0: 8.7, x1: 11.3, z0: -3.1, z1: -0.1, editable: false, allowedUses: ['guest'], defaultUse: 'guest' },
];
const EXTRA_DOORS = {
  balcony_flex: { id: 'balcony_flex', wall: 'v', x: 5.5, a: 0.45, b: 1.95, rooms: ['balcony', 'flex'] },
  kitchen_study: { id: 'kitchen_study', wall: 'v', x: 5.5, a: -2.55, b: -1.05, rooms: ['kitchen', 'study'] },
  study_flex: { id: 'study_flex', wall: 'h', z: -0.1, a: 5.9, b: 7.8, rooms: ['study', 'flex'] },
  study_guest: { id: 'study_guest', wall: 'v', x: 8.7, a: -2.55, b: -1.05, rooms: ['study', 'guest'] },
};
export function setHouseTier(tier = 1) {
  const t = Math.max(1, Math.min(4, Number(tier) || 1));
  ROOMS.length = 0;
  ROOMS.push(...BASE_ROOMS.map(r => ({ ...r })));
  DOORS.length = 0;
  DOORS.push(...BASE_DOORS.map(d => ({ ...d })));
  if (t >= 2) { ROOMS.push({ ...EXTRA_ROOMS[0] }); DOORS.push({ ...EXTRA_DOORS.balcony_flex }); }
  if (t >= 3) { ROOMS.push({ ...EXTRA_ROOMS[1] }); DOORS.push({ ...EXTRA_DOORS.kitchen_study }, { ...EXTRA_DOORS.study_flex }); }
  if (t >= 4) { ROOMS.push({ ...EXTRA_ROOMS[2] }); DOORS.push({ ...EXTRA_DOORS.study_guest }); }
  for (const k of Object.keys(ROOM_BY_ID)) delete ROOM_BY_ID[k];
  for (const r of ROOMS) ROOM_BY_ID[r.id] = r;
  const xMax = t >= 4 ? 11.3 : t >= 2 ? 8.7 : 5.5;
  FOOTPRINT.x1 = xMax;
  GRID.x0 = -5.0; GRID.z0 = -2.75; GRID.cell = 0.5; GRID.rows = 12;
  GRID.cols = Math.floor((xMax - 0.45 - GRID.x0) / GRID.cell) + 1;
  EDITABLE_ROOM_IDS.length = 0;
  EDITABLE_ROOM_IDS.push('living', 'kitchen', 'master', 'second');
  if (t >= 2) EDITABLE_ROOM_IDS.push('flex');
  return t;
}


/* ---------------- 24 件家具 / 软装 ---------------- */
export const FURNITURE = [
  {
    id: 'sofa', pid: 'P015', name: '三人沙发', icon: '🛋️', fit: ['living'], footprint: [2.7, 0.9],
    effectText: '客厅事件 H 正向 +1', shortEffect: '客厅事件 H +1',
    fx: { type: 'hBonus', tags: ['living'], value: 1, sourceTag: '客厅事件' },
    default: { placed: true, x: -4.0, z: 2.5, rot: 0 }, recommended: { x: -4.0, z: 2.5, rot: 0 },
    visualTip: '四个坐垫永远像没人坐过',
  },
  {
    id: 'tv', pid: 'P016', name: '电视柜 + 电视', icon: '📺', fit: ['living'], footprint: [1.6, 0.5],
    effectText: '装饰 · 解锁电视新闻 / 动画片事件池', shortEffect: '电视事件池',
    fx: { type: 'eventPool', label: '电视新闻 / 动画片', tags: ['living'] },
    default: { placed: true, x: -5.0, z: 1.0, rot: 90 }, recommended: { x: -5.0, z: 1.0, rot: 90 },
    visualTip: '待机屏幕里映出一个背对镜头的家人',
  },
  {
    id: 'coffee', pid: 'P017', name: '茶几', icon: '☕', fit: ['living'], footprint: [1.0, 0.6],
    effectText: '装饰（玻璃面上擦不掉的掌印）', shortEffect: '装饰',
    fx: null,
    default: { placed: true, x: -1.5, z: 2.0, rot: 0 }, recommended: { x: -1.5, z: 2.0, rot: 0 },
    visualTip: '玻璃面上有擦不掉的掌印',
  },
  {
    id: 'floorLamp', pid: 'P019', name: '落地灯', icon: '💡', fit: ['living'], footprint: [0.55, 0.55],
    effectText: '情绪类事件 H 正向 +1', shortEffect: '情绪事件 H +1',
    fx: { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' },
    default: { placed: true, x: -0.5, z: 2.5, rot: 0 }, recommended: { x: -0.5, z: 2.5, rot: 0 },
    visualTip: '灯罩投下的影子总比灯高',
  },
  {
    id: 'fridge', pid: 'P023', name: '冰箱', icon: '🧊', fit: ['kitchen'], footprint: [0.75, 0.7],
    effectText: '食材类事件 Lv −1', shortEffect: '食材事件 Lv−1',
    fx: { type: 'eventLv', tags: ['food'], value: -1, sourceTag: '食材事件' },
    default: { placed: true, x: 4.5, z: -2.5, rot: 0 }, recommended: { x: 4.5, z: -2.5, rot: 0 },
    visualTip: '门上贴满同一张全家福磁贴',
  },
  {
    id: 'stove', pid: 'P024', name: '燃气灶 + 抽油烟机', icon: '🍳', fit: ['kitchen'], footprint: [1.4, 0.65],
    effectText: '家务类动作睡眠 −10%', shortEffect: '家务动作 −10%',
    fx: { type: 'actionSleepPct', tags: ['chores'], value: -0.10, sourceTag: '燃气灶' },
    default: { placed: true, x: 3.0, z: -2.5, rot: 0 }, recommended: { x: 3.0, z: -2.5, rot: 0 },
    visualTip: '蓝色火焰永远打着，从没人关',
  },
  {
    id: 'dining', pid: 'P026', name: '餐桌椅', icon: '🍽️', fit: ['kitchen', 'living'], footprint: [1.2, 1.2],
    effectText: '家庭活动 H 正向 +1', shortEffect: '家庭活动 H +1',
    fx: { type: 'hBonus', tags: ['family'], value: 1, sourceTag: '家庭活动' },
    default: { placed: true, x: 4.0, z: -1.0, rot: 0 }, recommended: { x: 4.0, z: -1.0, rot: 0 },
    visualTip: '四把椅子永远对齐，一丝不差',
  },
  {
    id: 'dishwasher', pid: 'P006', name: '洗碗机', icon: '🧼', fit: ['kitchen'], footprint: [0.7, 0.65],
    effectText: '家务类动作睡眠 −50%', shortEffect: '家务动作 −50%',
    fx: { type: 'actionSleepPct', tags: ['chores'], value: -0.50, sourceTag: '洗碗机' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 2.5, z: -1.5, rot: 0 },
    visualTip: '玻璃门后碗碟自动摆动，像有人手在擦',
  },
  {
    id: 'bedDouble', pid: 'P030', name: '双人床', icon: '🛏️', fit: ['master'], footprint: [1.7, 2.2],
    effectText: '睡眠上限 +30 min', shortEffect: '睡眠上限 +30min',
    fx: { type: 'sleepMax', value: 30, sourceTag: '双人床' },
    default: { placed: true, x: -4.5, z: -1.5, rot: 0 }, recommended: { x: -4.5, z: -1.5, rot: 0 },
    visualTip: '被褥平整得像酒店样板间，中间的凹痕却有两个',
  },
  {
    id: 'nightstand', pid: 'P032', name: '床头柜', icon: '🗄️', fit: ['master'], footprint: [0.5, 0.45],
    effectText: '装饰（抽屉永远关不严）', shortEffect: '装饰',
    fx: null,
    default: { placed: true, x: -3.0, z: -2.5, rot: 0 }, recommended: { x: -3.0, z: -2.5, rot: 0 },
    visualTip: '抽屉永远关不严',
  },
  {
    id: 'nightLight', pid: 'P001', name: '小夜灯', icon: '🍄', fit: ['master', 'second'], footprint: [0.4, 0.4],
    effectText: '起夜类事件 Lv −1', shortEffect: '起夜事件 Lv−1',
    fx: { type: 'eventLv', tags: ['night'], value: -1, sourceTag: '起夜事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: -2.5, z: -2.5, rot: 0 },
    visualTip: '奶黄色蘑菇灯罩，光晕边缘泛一点点绿',
  },
  {
    id: 'sleepPillow', pid: 'P004', name: '助眠枕', icon: '🛌', fit: ['master'], footprint: [0.55, 0.4],
    effectText: '睡眠上限 +60 min（同类取最高）', shortEffect: '睡眠上限 +60min',
    fx: { type: 'sleepMax', value: 60, sourceTag: '助眠枕' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: -3.0, z: -0.5, rot: 0 },
    visualTip: '枕面印着一张闭眼微笑的脸',
  },
  {
    id: 'childBed', pid: 'P040', name: '儿童床', icon: '🛏️', fit: ['second'], footprint: [1.0, 1.6],
    effectText: '睡眠 / 起夜类事件 H 正向 +1', shortEffect: '起夜事件 H +1',
    fx: { type: 'hBonus', tags: ['night'], value: 1, sourceTag: '睡眠事件' },
    default: { placed: true, x: 0.0, z: -2.0, rot: 90 }, recommended: { x: 0.0, z: -2.0, rot: 90 },
    visualTip: '床底有一只脚趾朝上的拖鞋',
  },
  {
    id: 'childDesk', pid: 'P035', name: '儿童书桌', icon: '✏️', fit: ['second'], footprint: [0.8, 0.8],
    effectText: '学习类动作睡眠 −10 min', shortEffect: '学习动作 −10min',
    fx: { type: 'actionSleepMin', tags: ['study'], value: -10, sourceTag: '儿童书桌' },
    default: { placed: true, x: -1.0, z: -1.0, rot: 0 }, recommended: { x: -1.0, z: -1.0, rot: 0 },
    visualTip: '桌角刻着一行「别写了，看镜头」',
  },
  {
    id: 'deskLamp', pid: 'P036', name: '台灯', icon: '🪔', fit: ['second'], footprint: [0.45, 0.45],
    effectText: '学习类事件 Lv −1', shortEffect: '学习事件 Lv−1',
    fx: { type: 'eventLv', tags: ['study'], value: -1, sourceTag: '学习事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 0.5, z: -1.0, rot: 0 },
    visualTip: '灯光下作业本上的字迹像被改过',
  },
  {
    id: 'heater', pid: 'P029', name: '热水器', icon: '🚿', fit: ['balcony'], footprint: [0.65, 0.6],
    effectText: '冬季房屋事件 Lv −1（本夜暂未生效）', shortEffect: '冬季事件 Lv−1',
    fx: { type: 'eventLv', tags: ['winter'], value: -1, sourceTag: '冬季事件' },
    default: { placed: true, x: 4.5, z: 0.5, rot: 0 }, recommended: { x: 4.5, z: 0.5, rot: 0 },
    visualTip: '显示屏温度恒定 42℃，从不变',
  },
  {
    id: 'airPurifier', pid: 'P051', name: '空气净化器', icon: '💨', fit: ['living', 'second', 'master'], footprint: [0.45, 0.45],
    effectText: '健康类事件 Lv −1（可抵消流感季 +1）', shortEffect: '健康事件 Lv−1',
    fx: { type: 'eventLv', tags: ['health'], value: -1, sourceTag: '健康事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 1.55, z: 2.65, rot: 0 },
    visualTip: '出风口永远吹着冷风，指示灯却一直是红的',
  },
  {
    id: 'washer', pid: 'P052', name: '洗衣机', icon: '🧺', fit: ['balcony'], footprint: [0.7, 0.7],
    effectText: '家务类动作睡眠 −25%', shortEffect: '家务动作 −25%',
    fx: { type: 'actionSleepPct', tags: ['chores'], value: -0.25, sourceTag: '洗衣机' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 2.65, z: 2.25, rot: 0 },
    visualTip: '滚筒里永远有件衣服转不到底',
  },
  {
    id: 'wardrobe', pid: 'P053', name: '衣柜', icon: '👔', fit: ['master', 'second'], footprint: [1.2, 0.55],
    effectText: '情绪类事件 H 正向 +1', shortEffect: '情绪事件 H +1',
    fx: { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: -1.5, z: -2.3, rot: 90 },
    visualTip: '柜门缝里夹着一截不属于任何人的袖口',
  },
  {
    id: 'bookshelf', pid: 'P054', name: '书架', icon: '📚', fit: ['second', 'living'], footprint: [1.0, 0.35],
    effectText: '学习类事件 H 正向 +1', shortEffect: '学习事件 H +1',
    fx: { type: 'hBonus', tags: ['study'], value: 1, sourceTag: '学习事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 1.1, z: -2.8, rot: 0 },
    visualTip: '每本书的书脊都朝里放，只有一本朝外',
  },
  {
    id: 'toyBox', pid: 'P055', name: '玩具箱', icon: '🧸', fit: ['second', 'living'], footprint: [0.7, 0.5],
    effectText: '家庭活动 H 正向 +1（可与餐桌叠加）', shortEffect: '家庭活动 H +1',
    fx: { type: 'hBonus', tags: ['family'], value: 1, sourceTag: '家庭活动' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 0.8, z: 2.55, rot: 0 },
    visualTip: '箱盖永远合不严，里面露出一只玻璃眼珠',
  },
  {
    id: 'catTree', pid: 'P056', name: '猫爬架', icon: '🐈', fit: ['living', 'second'], footprint: [0.8, 0.8],
    effectText: '宠物类事件 H 正向 +1', shortEffect: '宠物事件 H +1',
    fx: { type: 'hBonus', tags: ['pet'], value: 1, sourceTag: '宠物事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 0.6, z: 1.0, rot: 0 },
    visualTip: '顶层猫窝里有一圈还没塌下去的凹痕',
  },
  {
    id: 'fishTank', pid: 'P057', name: '鱼缸', icon: '🐠', fit: ['living', 'balcony'], footprint: [0.9, 0.45],
    effectText: '情绪类事件 H 正向 +1（可与落地灯叠加）', shortEffect: '情绪事件 H +1',
    fx: { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 1.2, z: 0.3, rot: 0 },
    visualTip: '鱼缸里的鱼总是面朝客厅门口，一动不动',
  },
  {
    id: 'nonSlipMat', pid: 'P058', name: '防滑垫', icon: '🩴', fit: ['balcony', 'master'], footprint: [0.9, 0.55],
    effectText: '健康类事件 H 正向 +1', shortEffect: '健康事件 H +1',
    fx: { type: 'hBonus', tags: ['health'], value: 1, sourceTag: '健康事件' },
    default: { placed: false, x: -9, z: -9, rot: 0 }, recommended: { x: 3.6, z: 2.35, rot: 0 },
    visualTip: '防滑垫上永远有一双湿脚印，从浴室走向客厅',
  },
];
FURNITURE.push(...EXTRA_FURNITURE);
FURNITURE.forEach((f, i) => { if (!f.pid) f.pid = 'P' + String(60 + i).padStart(3, '0'); if (!f.price) f.price = FURNITURE_PRICES[f.id] ?? 500; });
export const FURNITURE_BY_ID = Object.fromEntries(FURNITURE.map(f => [f.id, f]));
export const SHOP_ITEMS = [
  ...FUNCTION_ITEMS.map(x => ({ ...x, shopCategory: 'function' })),
  ...HOME_UPGRADES.map(x => ({ ...x, shopCategory: 'upgrade' })),
  ...BIG_ITEMS.map(x => ({ ...x, shopCategory: 'big' })),
  ...FURNITURE.map(f => ({ id: f.id, pid: f.pid, name: f.name, icon: f.icon, price: FURNITURE_PRICES[f.id] ?? f.price ?? 500, desc: f.effectText, effectText: f.effectText, shopCategory: 'furniture', fit: f.fit })),
];

/* ---------------- 商店：按难度分批随机货架 ----------------
   难度 = 户型 H1–H4 + 夜班资历（每 8 夜升 1 档，最多 +2），共 D1–D6。
   每档货架件数 6/8/10/12/14/16；每件商品有最低解锁难度；每夜随机抽一批，
   下一档户型（house_2 → house_3 → house_4）满足前置时必上架。 */
export const SHOP_DIFFS = [
  { level: 1, id: 'D1', name: '新手上路', desc: '起步小家 · 只想安稳过夜', shelf: 6, icon: '🌱' },
  { level: 2, id: 'D2', name: '温饱之家', desc: '夜班渐渐熟练 · 开始添置小物', shelf: 8, icon: '🏠' },
  { level: 3, id: 'D3', name: '小康人家', desc: '有了一点积蓄 · 讲究品质', shelf: 10, icon: '🛋️' },
  { level: 4, id: 'D4', name: '宽裕生活', desc: '日子宽裕起来 · 大件与家装', shelf: 12, icon: '🏡' },
  { level: 5, id: 'D5', name: '精致居家', desc: '把家过成样板间', shelf: 14, icon: '✨' },
  { level: 6, id: 'D6', name: '豪宅人生', desc: '大户型人家的日常', shelf: 16, icon: '🏘️' },
];
export const SHOP_DIFF_SIZE = SHOP_DIFFS.map(d => d.shelf);
export const DAILY_SHOP_SIZE = 4; // 每局结算后的今日货架固定 4 件，每天轮换
export function shopDifficultyFor(houseTier = 1, nightsDone = 0) {
  const t = Math.max(1, Math.min(4, Number(houseTier) || 1));
  const stage = Math.min(2, Math.max(0, Math.floor((Number(nightsDone) || 0) / 8)));
  return Math.max(1, Math.min(6, t + stage));
}
export function shopDiffInfo(level = 1) {
  return SHOP_DIFFS[Math.max(0, Math.min(SHOP_DIFFS.length - 1, (Number(level) || 1) - 1))];
}
export function shopItemUnlockDiff(it) {
  if (!it) return 1;
  if (it.shopCategory === 'big') return it.id === 'house_2' ? 1 : it.id === 'house_3' ? 2 : it.id === 'car' ? 3 : it.id === 'house_4' ? 3 : 2;
  const price = Number(it.price) || 0;
  if (it.shopCategory === 'function') return price <= 500 ? 1 : price <= 1000 ? 2 : 3;
  if (it.shopCategory === 'upgrade') return price <= 800 ? 2 : 3;
  if (price <= 500) return 1;
  if (price <= 900) return 2;
  if (price <= 1300) return 3;
  if (price <= 1800) return 4;
  return 5;
}
export function shopPrereqMet(it, houseTier = 1) {
  if (!it) return false;
  const t = Number(houseTier) || 1;
  if (it.id === 'house_2') return t === 1;
  if (it.id === 'house_3') return t === 2;
  if (it.id === 'house_4') return t === 3;
  return true;
}
export function shopNextHouseId(houseTier = 1, ownedIds = []) {
  const owned = new Set(ownedIds);
  const t = Number(houseTier) || 1;
  const id = t === 1 ? 'house_2' : t === 2 ? 'house_3' : t === 3 ? 'house_4' : null;
  if (!id || owned.has(id)) return null;
  const it = SHOP_ITEMS.find(x => x.id === id);
  return it && shopPrereqMet(it, t) ? id : null;
}
export function rollShopBatch({ ownedIds = [], houseTier = 1, nightsDone = 0, seed = 1, size = null, excludeBig = false } = {}) {
  const diff = shopDifficultyFor(houseTier, nightsDone);
  const want = Math.max(1, size == null ? SHOP_DIFF_SIZE[diff - 1] : size);
  const owned = new Set(ownedIds || []);
  const eligible = SHOP_ITEMS
    .filter(it => !(excludeBig && it.shopCategory === 'big') && !owned.has(it.id) && shopPrereqMet(it, houseTier) && shopItemUnlockDiff(it) <= diff)
    .map(it => it.id);
  const rng = makeRng((Number(seed) >>> 0) || 1);
  const pool = eligible.slice();
  const out = [];
  const nextHouse = excludeBig ? null : shopNextHouseId(houseTier, ownedIds);
  if (nextHouse && pool.includes(nextHouse)) { out.push(nextHouse); pool.splice(pool.indexOf(nextHouse), 1); }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
  }
  while (out.length < want && pool.length) out.push(pool.shift());
  // 让保底户型也随机落在货架位置，不总排第一
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
  }
  return out;
}

// 每日 4 件货架：只轮换普通商品（功能道具 / 家装 / 家具），房与车等大件走常驻区、不占 4 件名额
export function rollDailyShop({ ownedIds = [], houseTier = 1, nightsDone = 0, seed = 1 } = {}) {
  return rollShopBatch({ ownedIds, houseTier, nightsDone, seed, size: DAILY_SHOP_SIZE, excludeBig: true });
}

export const DEFAULT_LAYOUT = Object.fromEntries(FURNITURE.map(f => [
  f.id, { placed: f.default.placed, x: f.default.x, z: f.default.z, rot: f.default.rot },
]));
export const RECOMMENDED_LAYOUT = Object.fromEntries(FURNITURE.map(f => [
  f.id, { placed: f.recommended.placed !== undefined ? f.recommended.placed : true, x: f.recommended.x, z: f.recommended.z, rot: f.recommended.rot },
]));
export const DEFAULT_ROOM_USES = Object.fromEntries(ROOMS.map(r => [r.id, r.defaultUse]));

/* ---------------- 3D 新手教学事件（3 件脚本事件，不进入正式随机池 / 验收台 30 款） ---------------- */
export const TUTORIAL_EVENTS = {
  tut_emotion: {
    id: 'tut_emotion', use: 'living', title: '睡前的小情绪', icon: '🛋️', wild: false, baseLv: 2,
    member: 'parent', actor: 'parent', anchor: 'sofa', anchorAlt: 'tv', tags: ['living', 'emotion'],
    plan: ['listen'],
    short: '沙发缝里传来一声叹气，家人睡前的小情绪正等着你接住。只要 1 个动作就能安抚好。',
    wildText: null, prop: 'dim',
  },
  tut_missing: {
    id: 'tut_missing', use: 'kitchen', title: '明早要用的东西不见了', icon: '🎒', wild: false, baseLv: 4,
    member: 'parent', actor: 'parent', anchor: 'dining', anchorAlt: 'fridge', tags: ['study', 'prep', 'chores'],
    plan: ['solve', 'gift'],
    short: '明早出门要带的袋子和钥匙都不见了，餐桌上摊着一堆还没收拾的东西。需要 2 个动作。',
    wildText: null, prop: null,
  },
  tut_wild: {
    id: 'tut_wild', use: 'living', title: '离谱：全家福里多了一个人', icon: '🖼️', wild: true, baseLv: 6, house: true,
    member: null, actor: null, anchor: 'photo', anchorAlt: 'sofa', tags: ['living', 'emotion', 'wild'],
    plan: ['listen', 'solve', 'humor'],
    short: '客厅墙上的全家福里多出一个穿旧西装的人，全家都说那是「小叔」。做满 3 个动作，把他请回去。',
    wildText: '相框里的人跟着你转头，客厅灯光一下子变冷了。', prop: 'photo',
  },
};

/* ---------------- 动作 ---------------- */
export const ACTIONS = [
  {
    id: 'empathy', name: '共情倾听', emoji: '👂', role: 'listen', tags: ['listen', 'emotion'],
    sleep: 20, budget: 0, dH: 8, dB: -3, dE: 15, desc: '蹲下来先安抚，让情绪落地',
  },
  {
    id: 'diy', name: '亲自下场', emoji: '🛠️', role: 'solve', tags: ['solve', 'physical'],
    sleep: 30, budget: 12, dH: 12, dB: 8, dE: 8, desc: '动手解决 / 修好现场（材料费 ¥12）',
  },
  {
    id: 'humor', name: '幽默化解', emoji: '😄', role: 'humor', tags: ['humor', 'emotion'],
    sleep: 15, budget: 0, dH: 5, dB: -2, dE: 5, desc: '开个玩笑缓和气氛',
  },
  {
    id: 'reason', name: '共情 + 讲道理', emoji: '💬', role: 'reason', tags: ['reason', 'talk'],
    sleep: 20, budget: 0, dH: 8, dB: 3, dE: 8, desc: '把事情摊开来讲道理',
  },
  {
    id: 'scold', name: '严厉批评', emoji: '💢', role: 'scold', tags: ['special'],
    sleep: 8, budget: 0, dH: -10, dB: 7, dE: -15, desc: '应急快进：立即关闭整件事件（无视步数）',
    instantClose: true,
  },
  {
    id: 'money', name: '花钱摆平', emoji: '💸', role: 'gift', tags: ['gift'],
    sleep: 15, budget: 55, dH: 6, dB: -2, dE: 5, desc: '花 ¥55 解决；同夜第 2 次起收益减半',
  },
  {
    id: 'help', name: '请外援', emoji: '🤝', role: 'help', tags: ['help'],
    sleep: 25, budget: 40, dH: 8, dB: -5, dE: 5, desc: '花 ¥40 请人搭把手；每夜限 1 次', perNight: 1,
  },
  {
    id: 'ignore', name: '冷处理', emoji: '🙈', role: 'ignore', tags: ['special'],
    sleep: 0, budget: 0, dH: -4, dB: 3, dE: -8, desc: '0 消耗兜底：30% 事件直接消失，否则推进 1 步',
    ignore: true,
  },
  {
    id: 'er', name: '送医 / 夜间急诊', emoji: '🚑', role: 'er', tags: ['er', 'medical'],
    sleep: 90, budget: 120, dH: 15, dB: 8, dE: 10, desc: '送医院 / 夜间急诊（¥120）；很花时间与预算',
  },
  {
    id: 'prep', name: '提前备书包', emoji: '🎒', role: 'prep', tags: ['prep', 'study'],
    sleep: 20, budget: 8, dH: 4, dB: 0, dE: 4, desc: '提前准备学习用品；儿童书桌可减耗',
  },
  {
    id: 'chores', name: '一起做家务', emoji: '🧹', role: 'chores', tags: ['chores'],
    sleep: 20, budget: 0, dH: 8, dB: 2, dE: 4, desc: '一起收拾残局；洗碗机 / 燃气灶可减耗',
  },
  {
    id: 'allnight', name: '通宵陪护', emoji: '🕯️', role: 'allnight', tags: ['allnight', 'care'],
    sleep: 120, budget: 0, dH: 20, dB: 5, dE: 20, desc: '通宵守着对方；非常消耗睡眠',
  },
  {
    id: 'breathe', name: '深呼吸', emoji: '🌬️', role: 'utility', tags: ['utility'], kind: 'utility', noClose: true, perNight: 2,
    sleep: 15, budget: 0, dH: 0, dB: -10, dE: 0, desc: '不关闭事件；降血压（B 下限 80）；每夜 2 次',
  },
  {
    id: 'overtime', name: '熬夜加班', emoji: '🌙', role: 'utility', tags: ['utility'], kind: 'utility', noClose: true, perNight: 1,
    sleep: 60, budget: -60, dH: -2, dB: 5, dE: 0, desc: '不关闭事件；睡眠换 +¥60 预算；每夜 1 次',
  },
];
export const ACTION_BY_ID = Object.fromEntries(ACTIONS.map(a => [a.id, a]));

/* ---------------- 事件 ---------------- */
export const EVENTS = {
  dog_chew: {
    id: 'dog_chew', use: 'living', title: '狗啃沙发！', icon: '🐕', wild: false, baseLv: 3,
    member: 'dog', actor: 'dog', anchor: 'sofa', tags: ['living', 'pet', 'emotion'],
    plan: ['solve', 'chores'],
    short: '柴犬正在和沙发较劲，棉絮已经飞出来了。',
    wildText: null, prop: 'fluff',
  },
  child_tv: {
    id: 'child_tv', use: 'living', title: '孩子半夜偷看电视', icon: '📺', wild: false, baseLv: 4,
    member: 'child', actor: 'child', anchor: 'tv', anchorAlt: 'sofa', tags: ['living', 'emotion', 'night'],
    plan: ['listen', 'prep'],
    short: '电视亮着蓝光，孩子裹着被子装睡，遥控器还死死攥在手里。',
    wildText: null, prop: null,
  },
  sofa_spill: {
    id: 'sofa_spill', use: 'living', title: '沙发上的神秘污渍', icon: '🧽', wild: false, baseLv: 3, house: true,
    member: null, actor: null, anchor: 'sofa', tags: ['living', 'chores', 'dirt'],
    plan: ['chores', 'solve'],
    short: '沙发上多了一摊温热的黏渍，凑近还能闻到一股说不出的甜味。',
    wildText: null, prop: null,
  },
  wall_knock: {
    id: 'wall_knock', use: 'living', title: '墙里传来三下敲击', icon: '🔨', wild: false, baseLv: 4, house: true,
    member: null, actor: null, anchor: 'photo', anchorAlt: 'sofa', tags: ['living', 'noise', 'emotion'],
    plan: ['listen', 'solve'],
    short: '墙里传来三下敲击，停两秒，又敲三下——空心的墙后不该有节奏。',
    wildText: null, prop: 'dim',
  },
  kitchen_food: {
    id: 'kitchen_food', use: 'kitchen', title: '冰箱门大开，食材全遭殃', icon: '🧊', wild: false, baseLv: 5, house: true,
    member: 'parent', actor: null, anchor: 'fridge', tags: ['food', 'chores', 'health'],
    plan: ['solve', 'chores'],
    short: '半夜冰箱自己弹开，冷气混着一股怪味漫出来……',
    wildText: null, prop: 'cold',
  },
  stove_dry: {
    id: 'stove_dry', use: 'kitchen', title: '锅烧干了', icon: '🍳', wild: false, baseLv: 4, house: true,
    member: null, actor: null, anchor: 'stove', anchorAlt: 'fridge', tags: ['kitchen', 'health', 'dirt'],
    plan: ['solve', 'chores'],
    short: '灶上那口锅已经烧得发红，锅底发出细小的噼啪声，厨房里全是焦味。',
    wildText: null, prop: null,
  },
  dining_mess: {
    id: 'dining_mess', use: 'kitchen', title: '餐桌上的剩菜山', icon: '🍽️', wild: false, baseLv: 3, house: true,
    member: null, actor: null, anchor: 'dining', tags: ['kitchen', 'chores', 'dirt'],
    plan: ['chores', 'solve'],
    short: '晚饭的碗碟在桌上垒成了塔，最顶上那碗汤还在慢慢往外淌。',
    wildText: null, prop: null,
  },
  fridge_note: {
    id: 'fridge_note', use: 'kitchen', title: '冰箱上的陌生便签', icon: '📝', wild: false, baseLv: 4, house: true,
    member: null, actor: null, anchor: 'fridge', tags: ['kitchen', 'emotion'],
    plan: ['listen', 'chores'],
    short: '冰箱门上贴着便签：「今晚别开最下面那层。」字迹和你的一模一样。',
    wildText: null, prop: 'dim',
  },
  elder_night: {
    id: 'elder_night', use: 'master', title: '老人起夜找不到药', icon: '👵', wild: false, baseLv: 5,
    member: 'elder', actor: 'elder', anchor: 'nightstand', anchorAlt: 'bedDouble', tags: ['night', 'emotion', 'health'],
    plan: ['listen', 'prep'],
    short: '走廊灯没开，奶奶扶着墙在床头柜边摸来摸去。',
    wildText: null, prop: 'dim',
  },
  parent_insomnia: {
    id: 'parent_insomnia', use: 'master', title: '家长睁眼到天亮', icon: '🛌', wild: false, baseLv: 4,
    member: 'parent', actor: null, anchor: 'bedDouble', anchorAlt: 'nightstand', tags: ['night', 'emotion', 'health'],
    plan: ['listen', 'prep'],
    short: '你明明已经躺下，脑子却还在过明天早上的会——越躺越清醒，天快亮了。',
    wildText: null, prop: 'dim',
  },
  elder_pills: {
    id: 'elder_pills', use: 'master', title: '奶奶分不清药片', icon: '💊', wild: false, baseLv: 5,
    member: 'elder', actor: 'elder', anchor: 'nightstand', anchorAlt: 'bedDouble', tags: ['night', 'health', 'emotion'],
    plan: ['listen', 'prep'],
    short: '床头柜上摊着七八板药，奶奶举着两粒白色药片认真问你：「是一样的吧？」',
    wildText: null, prop: 'dim',
  },
  pillow_missing: {
    id: 'pillow_missing', use: 'master', title: '枕头又不见了', icon: '🛏️', wild: false, baseLv: 3, house: true,
    member: null, actor: null, anchor: 'bedDouble', anchorAlt: 'sleepPillow', tags: ['night', 'emotion'],
    plan: ['chores', 'listen'],
    short: '双人床上只剩一个枕头，另一个被叠得整整齐齐塞进了衣柜最上层。',
    wildText: null, prop: null,
  },
  homework: {
    id: 'homework', use: 'second', title: '孩子作业写不完', icon: '🧒', wild: false, baseLv: 5,
    member: 'child', actor: 'child', anchor: 'childDesk', tags: ['study', 'emotion'],
    plan: ['prep', 'listen'],
    short: '台灯下作业本摊开着，孩子握着笔一动不动地盯着你。',
    wildText: null, prop: 'papers',
  },
  child_tantrum: {
    id: 'child_tantrum', use: 'second', title: '孩子不肯睡觉', icon: '🧒', wild: false, baseLv: 4,
    member: 'child', actor: 'child', anchor: 'childBed', tags: ['night', 'emotion'],
    plan: ['listen', 'prep'],
    short: '孩子把被子蒙过头顶，只露出一只眼睛盯着门口：「再讲一个。」',
    wildText: null, prop: 'dim',
  },
  child_sick: {
    id: 'child_sick', use: 'second', title: '孩子半夜发烧', icon: '🌡️', wild: false, baseLv: 5,
    member: 'child', actor: 'child', anchor: 'childBed', tags: ['health', 'night'],
    plan: ['listen', 'solve'],
    short: '孩子的额头烫得吓人，体温计在黑暗里「滴」了一声。',
    wildText: null, prop: 'dim',
  },
  uniform_missing: {
    id: 'uniform_missing', use: 'second', title: '校服又不见了', icon: '👕', wild: false, baseLv: 4,
    member: 'child', actor: 'child', anchor: 'childDesk', anchorAlt: 'childBed', tags: ['study', 'emotion'],
    plan: ['prep', 'chores'],
    short: '明天要穿的校服只剩一只袖子挂在椅背上，另一只不知去了哪里。',
    wildText: null, prop: 'papers',
  },
  wild_photo: {
    id: 'wild_photo', use: 'living', title: '离谱：全家福里多了一个人', icon: '🖼️', wild: true, baseLv: 6,
    member: 'parent', actor: null, anchor: 'photo', tags: ['living', 'emotion', 'wild'],
    plan: ['listen', 'solve'],
    short: '全家都说那是「小叔」——可相框里多出来的那个人，正跟着镜头一起假笑。',
    wildText: '全家都说那是「小叔」……你也在看吗？', prop: 'photo',
  },
  wild_speaker: {
    id: 'wild_speaker', use: 'living', title: '离谱：智能音箱说你「不是人」', icon: '🔊', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'tv', anchorAlt: 'sofa', tags: ['living', 'noise', 'emotion', 'wild'],
    plan: ['listen', 'prep'],
    short: '智能音箱半夜给全家挨个算命，轮到你时停了 3 秒：「你……不是人吧。」',
    wildText: '音箱正用你的声音，继续往下念。', prop: 'cold',
  },
  wild_fridge: {
    id: 'wild_fridge', use: 'kitchen', title: '离谱：冰箱自己下单 20 斤水饺', icon: '🥟', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'fridge', tags: ['kitchen', 'food', 'wild'],
    plan: ['solve', 'chores'],
    short: '冰箱半夜自己下单，20 斤「全家福馅」速冻水饺堆满厨房，每包都印着全家假笑合影。',
    wildText: '冰箱门缝里，又滚出来一包水饺。', prop: 'cold',
  },
  wild_essay: {
    id: 'wild_essay', use: 'second', title: '离谱：作文《我的伪人爸爸》全校朗读', icon: '📖', wild: true, baseLv: 6,
    member: 'child', actor: 'child', anchor: 'childDesk', tags: ['study', 'emotion', 'wild'],
    plan: ['listen', 'prep'],
    short: '孩子的作文《我的伪人爸爸》被老师当范文全校朗读，他正认真问你「伪人」是什么意思。',
    wildText: '作文本上的字，正一行一行自己往下写。', prop: 'papers',
  },
  wild_granny: {
    id: 'wild_granny', use: 'living', title: '离谱：奶奶把广场舞队领进客厅', icon: '💃', wild: true, baseLv: 6,
    member: 'elder', actor: 'elder', anchor: 'sofa', tags: ['living', 'social', 'noise', 'wild'],
    plan: ['listen', 'chores'],
    short: '奶奶把广场舞队领进客厅，音响开到最大，门缝里挤着几张跟着节拍假笑的脸。',
    wildText: '门外的舞步声，和屋里完全同步了。', prop: 'dim',
  },
  wild_fish: {
    id: 'wild_fish', use: 'living', title: '离谱：金鱼用泡泡拼出 SOS', icon: '🐟', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'tv', anchorAlt: 'sofa', tags: ['living', 'pet', 'wild'],
    plan: ['listen', 'solve'],
    short: '电视柜上凭空多出一只鱼缸，金鱼把泡泡排成箭头，一下一下指向你。',
    wildText: '电视屏幕里，也有一条鱼在敲玻璃。', prop: 'cold',
  },
  partner_mused: {
    id: 'partner_mused', use: 'living', title: '伴侣对着关掉的电视说话', icon: '🗣️', wild: false, baseLv: 3,
    member: 'partner', actor: 'partner', anchor: 'sofa', anchorAlt: 'tv', tags: ['living', 'night', 'emotion'],
    plan: ['listen', 'chores'],
    short: '伴侣坐在沙发上对着黑屏的电视小声聊天，见你过来就立刻切回标准微笑。',
    wildText: null, prop: 'dim',
  },
  elderY_dance: {
    id: 'elderY_dance', use: 'living', title: '爷爷把广场舞音响开到最大', icon: '📻', wild: false, baseLv: 4,
    member: 'elderY', actor: 'elderY', anchor: 'tv', anchorAlt: 'sofa', tags: ['living', 'noise', 'emotion'],
    plan: ['listen', 'chores'],
    short: '爷爷把广场舞音响摆到电视柜前，音量旋钮已经拧到底了，脚步一拍不差。',
    wildText: null, prop: 'dim',
  },
  baby_cry: {
    id: 'baby_cry', use: 'master', title: '婴儿半夜睁眼干哭', icon: '👶', wild: false, baseLv: 4,
    member: 'baby', actor: 'baby', anchor: 'bedDouble', anchorAlt: 'nightstand', tags: ['night', 'health', 'emotion'],
    plan: ['listen', 'prep'],
    short: '婴儿睁着眼睛躺在床中间，哭声很响，眼角却一滴眼泪都没有。',
    wildText: null, prop: 'dim',
  },
  teen_phone: {
    id: 'teen_phone', use: 'second', title: '大宝半夜刷手机不睡', icon: '📱', wild: false, baseLv: 4,
    member: 'teen', actor: 'teen', anchor: 'childBed', anchorAlt: 'childDesk', tags: ['night', 'emotion', 'study'],
    plan: ['listen', 'prep'],
    short: '大宝把手机黏在手里，黑眼圈比台灯下的影子还深，头也不抬。',
    wildText: null, prop: 'dim',
  },
  pet_cat_zoomies: {
    id: 'pet_cat_zoomies', use: 'living', title: '黑猫在客厅无声跑酷', icon: '🐈‍⬛', wild: false, baseLv: 3,
    member: 'cat', actor: 'cat', anchor: 'catTree', anchorAlt: 'sofa', tags: ['living', 'pet', 'night'],
    plan: ['solve', 'chores'],
    short: '黑猫在客厅家具之间无声弹跳，每一次落点都分毫不差，眼睛始终盯着你。',
    wildText: null, prop: null,
  },
  pet_gpig_chew: {
    id: 'pet_gpig_chew', use: 'second', title: '三只荷兰猪同步啃纸箱', icon: '🐹', wild: false, baseLv: 3,
    member: 'gpig', actor: 'gpig', anchor: 'childDesk', anchorAlt: 'childBed', tags: ['pet', 'chores', 'dirt'],
    plan: ['chores', 'solve'],
    short: '三只荷兰猪排成一排，同步啃着纸箱，连抬头的角度都一模一样。',
    wildText: null, prop: 'papers',
  },
  pet_parrot_shout: {
    id: 'pet_parrot_shout', use: 'living', title: '鹦鹉复读你的口头禅', icon: '🦜', wild: false, baseLv: 4,
    member: 'parrot', actor: 'parrot', anchor: 'tv', anchorAlt: 'sofa', tags: ['living', 'pet', 'noise'],
    plan: ['listen', 'prep'],
    short: '鹦鹉不知何时学会了你的口头禅，正对着空气一遍遍复读，连停顿都学得一样。',
    wildText: null, prop: 'dim',
  },
  second_house_dust: {
    id: 'second_house_dust', use: 'second', title: '次卧灰尘排成小脚印', icon: '👣', wild: false, baseLv: 4, house: true,
    member: null, actor: null, anchor: 'childDesk', anchorAlt: 'childBed', tags: ['emotion', 'chores'],
    plan: ['chores', 'listen'],
    short: '次卧角落的灰尘排成一行小脚印，一路延伸到衣柜门前，然后凭空消失。',
    wildText: null, prop: 'dim',
  },
};
Object.assign(EVENTS, Object.fromEntries(EXTRA_EVENTS.map(e => [e.id, e])));
export const EVENT_BY_USE = {
  living: 'dog_chew', kitchen: 'kitchen_food', master: 'elder_night', second: 'homework',
};
export const EVENT_POOL_SIZE = Object.keys(EVENTS).length;

// 表现与事件语义对齐：房屋事件（无出场角色、且为房屋/无成员事件）走房间绿光；成员无角色出场仍按成员事件提示
export function isHouseEvent(def) {
  if (!def) return false;
  if (def.actor) return false;
  return !!def.house || !def.member;
}
// 文案/固定锚点明确指向某个房间的事件只在该房间出现，避免 H2+ 弹性房/书房/客房串房
const ROOM_LOCK_BY_ID = {
  second_house_dust: 'second', ex_house_mold: 'second',
  ex_house_window: 'master', ex_cat_door: 'master', ex_wild_mirror: 'master',
  ex_house_fuse: 'living', ex_house_floor: 'living', ex_chain_water_floor: 'living',
  wild_granny: 'living', pet_cat_zoomies: 'living', ex_parrot_flap: 'living',
  ex_wild_family: 'living', ex_wild_robotvac: 'living', ex_wild_guest: 'living',
  ex_dog_bark: 'living', ex_dog_stare: 'living', ex_dog_garden: 'living',
  ex_parent_laundry: 'balcony', ex_house_balcony: 'balcony', ex_house_drain: 'balcony', ex_house_mirror: 'balcony',
};
for (const [id, room] of Object.entries(ROOM_LOCK_BY_ID)) if (EVENTS[id]) EVENTS[id].roomLock = room;
for (const def of Object.values(EVENTS)) if (!def.roomLock && def.anchor === 'photo') def.roomLock = 'living';

/* ---------------- 时令 & 事件词缀（正式版 GDD 11 表 · 3D 切片适配版） ---------------- */
// 24 夜为一轮；同一夜可叠加多个时令（如暑假+台风季、双十一+流感季），无匹配时令即为平常夜
export const SEASONS = [
  {
    id: 'exam', name: '期末周', icon: '📝', nights: [1, 11],
    effectText: '学习类事件 Lv +1、出现率 +30%；「提前备书包」效果 ×1.2',
    fx: { lvRules: [{ tags: ['study'], value: 1 }], weights: [{ tags: ['study'], mult: 1.3 }], actionMult: { prep: 1.2 } },
  },
  {
    id: 'newyear_goods', name: '年货节', icon: '🧧', nights: [2],
    effectText: '初始预算 +30；20% 概率额外 1 张客厅（年货/快递）事件',
    fx: { initial: { M: 30 }, extraEvents: [{ prob: .2, filter: { use: 'living' } }] },
  },
  {
    id: 'lunar_new_year', name: '过年', icon: '🏮', nights: [3, 4],
    effectText: '小孩夜间事件 Lv +1、出现率 +30%；25% 概率额外 1 张客厅事件',
    fx: {
      lvRules: [{ members: ['child'], tags: ['night'], value: 1 }],
      weights: [{ members: ['child'], mult: 1.3 }],
      extraEvents: [{ prob: .25, filter: { use: 'living' } }],
    },
  },
  {
    id: 'school', name: '开学季', icon: '🎒', nights: [5, 17],
    effectText: '学习类事件 Lv +1、出现率 +40%；「提前备书包」效果 ×1.5',
    fx: { lvRules: [{ tags: ['study'], value: 1 }], weights: [{ tags: ['study'], mult: 1.4 }], actionMult: { prep: 1.5 } },
  },
  {
    id: 'season_change', name: '换季', icon: '🧣', nights: [6, 20],
    effectText: '老人事件出现率 +20%',
    fx: { weights: [{ members: ['elder'], mult: 1.2 }] },
  },
  {
    id: 'plum_rain', name: '梅雨季', icon: '🌧️', nights: [12],
    effectText: '房屋事件 Lv +1、出现率 +50%',
    fx: { lvRules: [{ house: true, value: 1 }], weights: [{ house: true, mult: 1.5 }] },
  },
  {
    id: 'summer', name: '暑假', icon: '🏖️', nights: [13, 14, 15, 16],
    effectText: '儿童事件 +1 张/夜、出现率 +30%；初始血压 +5',
    fx: { initial: { B: 5 }, weights: [{ members: ['child'], mult: 1.3 }], extraEvents: [{ prob: 1, filter: { members: ['child'] } }] },
  },
  {
    id: 'typhoon', name: '台风季', icon: '🌀', nights: [14, 15],
    effectText: '房屋事件 Lv +1、出现率 ×1.5；「停水/停电」词缀权重 +20%',
    fx: { lvRules: [{ house: true, value: 1 }], weights: [{ house: true, mult: 1.5 }], affixWeight: { blackout: 1.2 } },
  },
  {
    id: 'midautumn', name: '中秋', icon: '🥮', nights: [18],
    effectText: '额外 1 张客厅事件；正向 H 收益 +30%；初始预算 +20',
    fx: { initial: { M: 20 }, hPosMult: 1.3, extraEvents: [{ prob: 1, filter: { use: 'living' } }] },
  },
  {
    id: 'double11', name: '双十一', icon: '📦', nights: [21],
    effectText: '初始预算 +50；25% 概率额外 1 张客厅（快递/退货）事件',
    fx: { initial: { M: 50 }, extraEvents: [{ prob: .25, filter: { use: 'living' } }] },
  },
  {
    id: 'flu', name: '流感季', icon: '🤧', nights: [21, 22, 23, 24, 1, 2],
    effectText: '小孩 / 老人健康类事件 Lv +1；健康类事件出现率 +30%',
    fx: { lvRules: [{ members: ['child', 'elder'], tags: ['health'], value: 1 }], weights: [{ tags: ['health'], mult: 1.3 }] },
  },
  {
    id: 'winter_solstice', name: '冬至·数九', icon: '🥟', nights: [24],
    effectText: '全员初始心情 −5；健康 / 取暖类事件出现率 +30%',
    fx: { initial: { E: -5 }, weights: [{ tags: ['health'], mult: 1.3 }] },
  },
];

export const AFFIXES = [
  { id: 'cold_wave', name: '寒潮', icon: '🧊', type: '负面', effectText: '健康类事件出现率 +30%；房屋事件出现率 +50%', fx: { weights: [{ tags: ['health'], mult: 1.3 }, { house: true, mult: 1.5 }] } },
  { id: 'blackout', name: '停水/停电', icon: '🔌', type: '负面', effectText: '厨房事件 Lv +1、出现率 +20%', fx: { lvRules: [{ uses: ['kitchen'], value: 1 }], weights: [{ uses: ['kitchen'], mult: 1.2 }] } },
  { id: 'overtime', name: '公司加班周', icon: '💼', type: '混合', effectText: '初始睡眠 −30min；结算工资 ×1.15', fx: { initial: { S: -30 }, payMult: 1.15 } },
  { id: 'relatives', name: '亲戚借住', icon: '🧳', type: '混合', effectText: '初始预算 −20；30% 概率额外 1 张客厅事件', fx: { initial: { M: -20 }, extraEvents: [{ prob: .3, filter: { use: 'living' } }] } },
  { id: 'partner_trip', name: '伴侣出差', icon: '✈️', type: '负面', track: 'partner', effectText: '伴侣不在家：初始睡眠 −15min', fx: { initial: { S: -15 } } },
  { id: 'community_day', name: '社区互助日', icon: '🤝', type: '正面', track: 'single', effectText: '邻居搭把手：初始睡眠 +20min', fx: { initial: { S: 20 } } },
  { id: 'payday_eve', name: '工资日前夜', icon: '🏦', type: '混合', effectText: '初始预算 −50；结算工资 ×1.20', fx: { initial: { M: -50 }, payMult: 1.2 } },
  { id: 'neighbor_drill', name: '邻居装修', icon: '🚧', type: '负面', effectText: '25% 概率额外 1 张客厅 / 噪音事件', fx: { extraEvents: [{ prob: .25, filter: { use: 'living' } }] } },
  { id: 'double_ot', name: '双职工赶工', icon: '🍱', type: '混合', effectText: '初始预算 +60；初始血压 +10', fx: { initial: { M: 60, B: 10 } } },
  { id: 'rain_warning', name: '暴雨预警', icon: '⛈️', type: '负面', effectText: '房屋事件出现率 ×1.5', fx: { weights: [{ house: true, mult: 1.5 }] } },
  { id: 'bonus', name: '公司发了奖金', icon: '💰', type: '正面', effectText: '初始预算 +50', fx: { initial: { M: 50 } } },
  { id: 'early_sleep', name: '孩子早睡日', icon: '🌙', type: '正面', effectText: '本夜常规事件 −1；全员初始心情 +10', fx: { removeNormal: 1, initial: { E: 10 } } },
  { id: 'full_moon', name: '月圆夜', icon: '🌕', type: '高风险', effectText: '正面动作 H 收益 +20%；负面动作 H 惩罚 +20%', fx: { hPosMult: 1.2, hNegMult: 1.2 } },
];

/* ---------------- 角色 & 宠物图鉴 / 家庭模板（正式版 GDD 08 表 · 3D 切片适配） ---------------- */
export const CHARACTERS = [
  { id: 'parent_lord', cid: 'C01', member: 'parent', name: '家长 · 一家主君', icon: '🧑', category: '玩家', ability: '亲自下场睡眠 −10min、效果 +20%（切片：初始 HUD 造型）', look: '做旧西装混搭睡衣、僵直站姿、脖子略长 10%', variant: 'lord' },
  { id: 'parent_lady', cid: 'C02', member: 'parent', name: '家长 · 当家主母', icon: '👩', category: '玩家', ability: '共情 +20%、情绪雷达预告（切片：可切换主母造型）', look: '围裙 + 精致盘发、眼睛略大、笑意不达眼底', variant: 'lady' },
  { id: 'partner', cid: 'C03', member: 'partner', name: '伴侣', icon: '🧑‍🤝‍🧑', category: '家长伴侣', ability: '每夜 1 次顶班（切片：可同床 / 共情事件）', look: '与玩家同款脸模、永远站在灯下、站姿更僵' },
  { id: 'elderY', cid: 'C04', member: 'elderY', name: '老人 · 70 前', icon: '👴', category: '家庭成员', ability: '还能搭把手（切片：广场舞 / 搭手事件）', look: '花白卷发、广场舞服装、手脚僵硬却麻利' },
  { id: 'elder', cid: 'C05', member: 'elder', name: '老人 · 70 后', icon: '👵', category: '家庭成员', ability: '起夜多、夜间事件常客', look: '宽大睡衣、背微驼、抬头角度总比正常高 5°' },
  { id: 'baby', cid: 'C06', member: 'baby', name: '婴儿', icon: '👶', category: '家庭成员', ability: '高频夜醒：夜啼 / 发烧事件', look: '头身比 1:1.3、眼睛占脸 1/3、哭时眼睛干涩' },
  { id: 'child', cid: 'C07', member: 'child', name: '儿童', icon: '🧒', category: '家庭成员', ability: '写作业 / 家长群 / 校服事件', look: '校服 + 红领巾、笑容定格、走路像提线木偶' },
  { id: 'teen', cid: 'C08', member: 'teen', name: '青少年', icon: '🧑‍🎓', category: '家庭成员', ability: '刷手机 / 顶嘴；对严厉批评免疫', look: '校服外套、黑眼圈、手机黏在手上、翻白眼' },
  { id: 'cat', cid: 'C09', member: 'cat', name: '宠物 · 猫', icon: '🐈‍⬛', category: '宠物', ability: '夜行跑酷 / 小确幸（宠物事件）', look: '毛色过于油亮、纯黑玻璃珠眼、动作帧率略低' },
  { id: 'dog', cid: 'C10', member: 'dog', name: '宠物 · 狗', icon: '🐕', category: '宠物', ability: '拆家 / 啃沙发事件', look: '憨笑定格、尾巴摆动速度恒定不变' },
  { id: 'gpig', cid: 'C11', member: 'gpig', name: '宠物 · 荷兰猪（三只）', icon: '🐹', category: '宠物', ability: '群居同步：一次处置覆盖整组', look: '三只同款复制粘贴、同步转头、同步啃纸箱' },
  { id: 'parrot', cid: 'C12', member: 'parrot', name: '宠物 · 鹦鹉', icon: '🦜', category: '宠物', ability: '学舌复读 / 噪音事件', look: '羽毛色块生硬、头反复歪同一角度' },
  { id: 'fish', cid: 'C13', member: 'fish', name: '宠物 · 金鱼（鱼缸陈设）', icon: '🐟', category: '宠物', ability: '安静：摆放「鱼缸」家具即出现', look: '眼睛不眨、永远同一方向游、不转头', furniture: 'fishTank' },
];
export const CHARACTER_BY_CID = Object.fromEntries(CHARACTERS.map((c) => [c.cid, c]));

export const FAMILY_TEMPLATES = [
  {
    id: 'default', name: '默认值班家庭', icon: '🏠', stars: 2,
    members: ['parent', 'child', 'elder', 'dog'],
    feature: '家长 + 孩子 + 奶奶 + 柴犬：P2-B 切片原始体验家庭。',
  },
  {
    id: 'zoo', name: '家庭动物园', icon: '🐾', stars: 2,
    members: ['parent', 'cat', 'dog', 'gpig', 'parrot'],
    feature: '猫、狗、三只荷兰猪和鹦鹉；宠物事件占多数，三只荷兰猪同进同出。',
  },
  {
    id: 'oldyoung', name: '上有老下有小', icon: '🏠', stars: 4,
    members: ['parent', 'elderY', 'elder', 'baby', 'child'],
    feature: '跨代同堂：爷爷、奶奶、婴儿、儿童同住，事件并发最高；床位不够时自动打地铺。',
  },
  {
    id: 'newparents', name: '新手家长', icon: '🍼', stars: 1,
    members: ['parent', 'partner', 'baby'],
    feature: '新手爸妈 + 婴儿：双人床同睡，婴儿夜啼事件为主。',
  },
  {
    id: 'three', name: '三口之家', icon: '👨‍👩‍👦', stars: 2,
    members: ['parent', 'partner', 'child'],
    feature: '家长 + 伴侣 + 孩子：作业、家长群与伴侣夜间小事件交替出现。',
  },
  {
    id: 'second', name: '二胎家庭', icon: '👨‍👩‍👧‍👦', stars: 3,
    members: ['parent', 'partner', 'baby', 'teen'],
    feature: '二宝（婴儿）+ 大宝（青少年）：夜啼与刷手机冷战双线并行。',
  },
  {
    id: 'petkid', name: '毛孩子与娃', icon: '🧒🐱🐶', stars: 3,
    members: ['parent', 'child', 'cat', 'dog'],
    feature: '孩子 + 猫 + 狗：宠物跑酷与儿童作业事件互相催化。',
  },
];
export const TEMPLATE_BY_ID = Object.fromEntries(FAMILY_TEMPLATES.map((t) => [t.id, t]));

/* ---------------- 自定义家庭：成员池与任意组合（不按伴侣 / 单身做任何限制） ---------------- */
export const CUSTOM_TEMPLATE_ID = 'custom';
export const CUSTOM_MEMBER_GROUPS = [
  { key: 'base', name: '家长', hint: '家长固定在场，伴侣由「是否有伴侣」单独选择' },
  { key: 'elder', name: '老人', hint: '爷爷 / 奶奶可同时选，也可只选一位' },
  { key: 'child', name: '孩子', hint: '先选婴儿才会解锁儿童；青少年可单独选' },
  { key: 'pet', name: '宠物', hint: '狗 / 猫 / 荷兰猪 / 鹦鹉；金鱼摆放鱼缸后自动出现' },
];
export const CUSTOM_MEMBERS = [
  { id: 'parent', name: '家长', icon: '🧑', group: 'base', fixed: true, note: '家庭主心骨（必选）' },
  { id: 'partner', name: '伴侣', icon: '🧑‍🤝‍🧑', group: 'base', note: '占 1 个家庭成员位' },
  { id: 'elderY', name: '爷爷', icon: '👴', group: 'elder', note: '70 前 · 广场舞 / 搭把手事件' },
  { id: 'elder', name: '奶奶', icon: '👵', group: 'elder', note: '70 后 · 起夜 / 健康事件' },
  { id: 'baby', name: '婴儿', icon: '👶', group: 'child', note: '先选婴儿，才会解锁儿童 · 夜啼 / 发烧事件' },
  { id: 'child', name: '儿童', icon: '🧒', group: 'child', note: '需先有婴儿 · 作业 / 校服 / 家长群事件' },
  { id: 'teen', name: '青少年', icon: '🧑‍🎓', group: 'child', note: '刷手机 / 冷战事件' },
  { id: 'dog', name: '柴犬', icon: '🐕', group: 'pet', note: '拆家 / 啃沙发事件' },
  { id: 'cat', name: '黑猫', icon: '🐈‍⬛', group: 'pet', note: '跑酷 / 小确幸事件' },
  { id: 'gpig', name: '荷兰猪', icon: '🐹', group: 'pet', note: '三只同步行动' },
  { id: 'parrot', name: '鹦鹉', icon: '🦜', group: 'pet', note: '学舌 / 噪音事件' },
];
export const CUSTOM_MEMBER_IDS = CUSTOM_MEMBERS.map((m) => m.id);

/* ---------------- 家庭成员位：户型 / 代步车决定容量，为家人购置家当 ---------------- */
export const FAMILY_CAPACITY_BY_TIER = [5, 7, 8, 10];
export const FAMILY_CAR_CAP_BONUS = 1;
export const FAMILY_CAP_MAX = 11;
// 先有婴儿，才会有儿童（开局勾选与后续添置都生效）
export const FAMILY_MEMBER_REQUIRES = { child: 'baby' };
export function familyCapacity({ houseTier = 1, car = false } = {}) {
  const idx = Math.max(0, Math.min(FAMILY_CAPACITY_BY_TIER.length - 1, (Number(houseTier) || 1) - 1));
  return Math.min(FAMILY_CAP_MAX, FAMILY_CAPACITY_BY_TIER[idx] + (car ? FAMILY_CAR_CAP_BONUS : 0));
}
export function familyMemberPrereqMissing(id, roster = []) {
  const req = FAMILY_MEMBER_REQUIRES[id];
  if (!req) return null;
  return normalizeRoster(roster).includes(req) ? null : req;
}
export function setupFamilyToggle(roster = [], id, { capacity = familyCapacity({ houseTier: 1, car: false }) } = {}) {
  const list = normalizeRoster(roster);
  if (id === 'parent') return { ok: false, code: 'FIXED', roster: list, reason: '家长是必选成员' };
  if (!CUSTOM_MEMBER_IDS.includes(id)) return { ok: false, code: 'UNKNOWN', roster: list, reason: '未知成员' };
  const me = CUSTOM_MEMBERS.find((m) => m.id === id);
  if (list.includes(id)) {
    const dep = Object.entries(FAMILY_MEMBER_REQUIRES).find(([mid, req]) => req === id && list.includes(mid));
    if (dep) {
      const depName = CUSTOM_MEMBERS.find((m) => m.id === dep[0])?.name || dep[0];
      return { ok: false, code: 'DEPENDENT', roster: list, reason: `要先移除${depName}，才能移除${me?.name || id}` };
    }
    return { ok: true, code: 'REMOVE', roster: list.filter((x) => x !== id) };
  }
  const missingReq = familyMemberPrereqMissing(id, list);
  if (missingReq) {
    const reqName = CUSTOM_MEMBERS.find((m) => m.id === missingReq)?.name || missingReq;
    return { ok: false, code: 'PREREQ', roster: list, requires: missingReq, reason: `要先选择${reqName}，才会有${me?.name || id}` };
  }
  if (list.length >= capacity) return { ok: false, code: 'CAP', roster: list, reason: `家庭成员位已满（${list.length}/${capacity}），换更大的户型可增加位置` };
  return { ok: true, code: 'ADD', roster: normalizeRoster([...list, id]) };
}

export const FAMILY_EXPANSIONS = [
  { id: 'partner', name: '伴侣', icon: '🧑‍🤝‍🧑', group: '家长', tier: 1, car: false, cost: 500, desc: '为伴侣购置家当：多一个人同住，夜里多一个能顶班的人。' },
  { id: 'cat', name: '黑猫', icon: '🐈‍⬛', group: '宠物', tier: 1, car: false, cost: 260, desc: '为黑猫购置家当：猫爬架和小窝，半夜跑酷，也会蹭过来治愈你。' },
  { id: 'dog', name: '柴犬', icon: '🐕', group: '宠物', tier: 1, car: false, cost: 320, desc: '为柴犬购置家当：狗窝和玩具，憨笑拆家，把日子闹得热热闹闹。' },
  { id: 'elder', name: '奶奶', icon: '👵', group: '老人', tier: 2, car: false, cost: 600, desc: '为奶奶购置家当：软底鞋和老花镜，起夜多、爱操心，也最疼孩子。' },
  { id: 'gpig', name: '荷兰猪', icon: '🐹', group: '宠物', tier: 2, car: false, cost: 360, desc: '为荷兰猪购置家当：笼子和干草，三只群居同步，一次处置覆盖整组。' },
  { id: 'baby', name: '婴儿', icon: '👶', group: '孩子', tier: 2, car: false, cost: 800, desc: '为婴儿购置家当：婴儿床和奶瓶，夜啼与发烧高频，但也是全家的粘合剂。' },
  { id: 'elderY', name: '爷爷', icon: '👴', group: '老人', tier: 2, car: true, cost: 650, desc: '为爷爷购置家当：收音机和布鞋，广场舞、搭把手，偶尔也添乱。' },
  { id: 'child', name: '儿童', icon: '🧒', group: '孩子', tier: 3, car: false, cost: 1200, requires: 'baby', desc: '为儿童购置家当：书包和校服，作业、家长群接踵而至；要先有婴儿，才会有儿童。' },
  { id: 'parrot', name: '鹦鹉', icon: '🦜', group: '宠物', tier: 3, car: false, cost: 520, desc: '为鹦鹉购置家当：鸟笼和栖木，学舌、复读，清晨准点报时。' },
  { id: 'teen', name: '青少年', icon: '🧑‍🎓', group: '孩子', tier: 3, car: true, cost: 1400, desc: '为青少年购置家当：书桌和耳机，走读接送需要车，刷手机与冷战常伴。' },
];
export const FAMILY_EXPANSION_BY_ID = Object.fromEntries(FAMILY_EXPANSIONS.map((x) => [x.id, x]));

export function familyExpandState(id, { roster = [], houseTier = 1, car = false, money = 0 } = {}) {
  const def = FAMILY_EXPANSION_BY_ID[id];
  const list = normalizeRoster(roster);
  const cap = familyCapacity({ houseTier, car });
  const tier = Math.max(1, Math.min(4, Number(houseTier) || 1));
  const cash = Math.max(0, Number(money) || 0);
  if (!def) return { ok: false, code: 'UNKNOWN', def: null, cap, reason: '未知成员', label: '—' };
  if (list.includes(id)) return { ok: false, code: 'OWNED', def, cap, reason: `${def.name}已经在家`, label: '已在家' };
  if (tier < def.tier) {
    const need = HOUSE_TIERS[def.tier - 1];
    return { ok: false, code: 'TIER', def, cap, tier, reason: `需要 ${need.id} ${need.name} 户型`, label: `需 ${need.id}` };
  }
  const missingReq = familyMemberPrereqMissing(id, list);
  if (missingReq) {
    const reqDef = FAMILY_EXPANSION_BY_ID[missingReq] || CUSTOM_MEMBERS.find((m) => m.id === missingReq);
    const reqName = reqDef?.name || missingReq;
    return { ok: false, code: 'PREREQ', def, cap, tier, requires: missingReq, reason: `要先为${reqName}购置家当，才会有${def.name}`, label: `需先有${reqName}` };
  }
  if (def.car && !car) return { ok: false, code: 'CAR', def, cap, tier, reason: `需要代步车接送（${def.name}）`, label: '需代步车' };
  if (list.length >= cap) return { ok: false, code: 'CAP', def, cap, tier, reason: `家庭成员位已满（${list.length}/${cap}），换房或购车可增加位置`, label: `容量 ${list.length}/${cap}` };
  if (cash < def.cost) return { ok: false, code: 'MONEY', def, cap, tier, reason: `存款不足，还差 ¥${def.cost - cash}`, label: `差 ¥${def.cost - cash}` };
  return { ok: true, code: 'OK', def, cap, tier, reason: `可为${def.name}购置家当`, label: `为${def.name}购置家当 ¥${def.cost}` };
}
export function expansionEventCount(id) {
  return Object.values(EVENTS).filter((e) => e.member === id || e.actor === id).length;
}

export function normalizeRoster(ids = []) {
  const seen = new Set();
  const rest = [];
  for (const raw of (Array.isArray(ids) ? ids : [])) {
    const id = String(raw);
    if (id === 'parent' || !CUSTOM_MEMBER_IDS.includes(id) || seen.has(id)) continue;
    seen.add(id);
    rest.push(id);
  }
  return ['parent', ...rest];
}

export function matchFamilyTemplate(ids = []) {
  const key = [...normalizeRoster(ids)].sort().join(',');
  const matched = FAMILY_TEMPLATES.find((t) => [...t.members].sort().join(',') === key);
  return matched ? matched.id : CUSTOM_TEMPLATE_ID;
}

export function flexUseForRoster(ids = []) {
  const has = (id) => ids.includes(id);
  const hasKid = has('child') || has('teen');
  const hasElder = has('elder') || has('elderY');
  const hasPet = has('dog') || has('cat') || has('gpig') || has('parrot');
  if (has('baby') && !hasKid) return 'babyRoom';
  if (hasElder && !hasKid && !has('baby')) return 'elderRoom';
  if (hasPet && !hasElder && !hasKid && !has('baby')) return 'petRoom';
  return 'kids';
}

/* ---------------- 4 档户型（H1 当前可玩；H2–H4 为正式版方案预览） ---------------- */
export const HOUSE_TIERS = [
  {
    id: 'H1', name: '一居', tag: '初始户型', icon: '🏠', playable: true, roomsN: 5, gridText: '2 × 3 缺 1 · 约 48㎡',
    price: '初始拥有', budget: 160, income: '×1.00', carry: 2,
    feature: '5 格：主卧 / 次卧 / 厨房 / 客厅 / 阳台·卫浴；家庭成员位 5（含自己与伴侣）。',
    notes: ['4 间房可免费改用途（主卧/次卧/厨房/客厅）', '阳台固定为宠物与晾晒区', '家庭成员位 5（含自己与伴侣）：开局可选 3–4 位家人'],
    rows: [['🛏 主卧', '🛏 次卧', '🍳 厨房'], ['🛋 客厅', '🚿 阳台', '']],
  },
  {
    id: 'H2', name: '两居', tag: '第 6 格解锁', icon: '🏡', playable: false, roomsN: 6, gridText: '2 × 3 全开 · 约 68㎡',
    price: '¥2,400', budget: 180, income: '×1.10', carry: 3,
    feature: '第 6 格弹性房：按家庭阵容自动匹配儿童房 / 老人房 / 宠物房 / 婴儿房，对应事件 Lv−1；家庭成员位 7。',
    notes: ['6 格全部开房，无空置格', '多一间弹性房，可承接第 6 类用途', '预算 160 → 180，结算收益 ×1.10，携带槽 2 → 3', '家庭成员位 5 → 7，回家后可立刻为 2 位家人购置家当'],
    rows: [['🛏 主卧', '🛏 次卧', '🍳 厨房'], ['🛋 客厅', '🚿 阳台', '🧸 第 6 格 · 弹性房']],
  },
  {
    id: 'H3', name: '两居·大', tag: '第 7 格 · 书房', icon: '🏘️', playable: false, roomsN: 7, gridText: '2 × 4 缺 1 · 约 84㎡',
    price: '¥8,000（升级差价）', budget: 200, income: '×1.15', carry: 3,
    feature: '第 7 格固定为「书房」：学习 / 情绪事件 Lv−1；房屋档位 ≥3 起事件 Lv+1、阶段 +1（封顶 4 步）；家庭成员位 8。',
    notes: ['书房承接学习 / 情绪 / 加班阅读类事件', '事件难度与阶段数同步上调，长线更耐玩', '预算 200，收益 ×1.15，家庭成员位 7 → 8'],
    rows: [['🛏 主卧', '🛏 次卧', '🍳 厨房', '📚 第 7 格 · 书房'], ['🛋 客厅', '🚿 阳台', '🧸 第 6 格 · 弹性房', '']],
  },
  {
    id: 'H4', name: '三居', tag: '第 8 格 · 客房', icon: '🏚️', playable: false, roomsN: 8, gridText: '2 × 4 全开 · 约 102㎡',
    price: '¥40,000（累计）', budget: 220, income: '×1.20', carry: 4,
    feature: '第 8 格「客房」：每夜预算再 +10；事件最多 4 步；家庭成员位 10（配代步车达 11）；阳台外车位可停放代步车（3D 可见）。',
    notes: ['8 格全开：主卧 / 次卧 / 厨房 / 书房 / 客厅 / 阳台 / 弹性房 / 客房', '预算 220（客房另 +10），收益 ×1.20，携带槽 4', '家庭成员位 8 → 10；配代步车可住满 11 位成员', '三居是正式版 60–80 夜的长线目标'],
    rows: [['🛏 主卧', '🛏 次卧', '🍳 厨房', '📚 书房'], ['🛋 客厅', '🚿 阳台', '🧸 第 6 格 · 弹性房', '🛏 第 8 格 · 客房']],
  },
];

function normalizeCalendarNight(nightNo) { return (((nightNo - 1) % 24) + 24) % 24 + 1; }

function buildNightMods(seasons, affixes) {
  const mods = {
    initial: { H: 0, B: 0, S: 0, M: 0, E: 0 },
    lvRules: [], weights: [], actionMult: {}, actionMultSource: {},
    hPosMult: 1, hNegMult: 1, hPosSource: [], hNegSource: [],
    removeNormal: 0, extraEvents: [], payMult: 1, payMultSource: [],
  };
  for (const s of [...seasons, ...affixes]) {
    const fx = s.fx; if (!fx) continue;
    if (fx.initial) for (const k of Object.keys(mods.initial)) if (fx.initial[k]) mods.initial[k] += fx.initial[k];
    for (const r of (fx.lvRules || [])) mods.lvRules.push({ ...r, source: s.name });
    for (const w of (fx.weights || [])) mods.weights.push({ ...w, source: s.name });
    for (const [tag, mult] of Object.entries(fx.actionMult || {})) {
      mods.actionMult[tag] = (mods.actionMult[tag] ?? 1) * mult;
      mods.actionMultSource[tag] = s.name;
    }
    if (fx.hPosMult) { mods.hPosMult *= fx.hPosMult; mods.hPosSource.push(s.name); }
    if (fx.hNegMult) { mods.hNegMult *= fx.hNegMult; mods.hNegSource.push(s.name); }
    if (fx.removeNormal) mods.removeNormal += fx.removeNormal;
    for (const e of (fx.extraEvents || [])) mods.extraEvents.push({ ...e, source: s.name });
    if (fx.payMult) { mods.payMult *= fx.payMult; mods.payMultSource.push(s.name); }
  }
  return mods;
}

export function getNightContext(nightNo = 1, seed = 1) {
  const idx = normalizeCalendarNight(nightNo);
  const seasons = SEASONS.filter((s) => s.nights.includes(idx));
  const rng = makeRng(((seed >>> 0) ^ Math.imul(nightNo + 1, 2654435761)) >>> 0);
  const track = rng() < 0.5 ? 'single' : 'partner';
  const affixWeight = {};
  for (const s of seasons) for (const [id, mult] of Object.entries(s.fx?.affixWeight || {})) affixWeight[id] = (affixWeight[id] ?? 1) * mult;
  let candidates = AFFIXES
    .filter((a) => !a.track || a.track === track)
    .map((a) => ({ a, w: affixWeight[a.id] ?? 1 }));
  const roll = rng();
  const count = roll < 0.15 ? 0 : roll < 0.62 ? 1 : 2;
  const picked = [];
  while (picked.length < count && candidates.length) {
    const total = candidates.reduce((sum, c) => sum + c.w, 0);
    let r = rng() * total;
    let hit = candidates[candidates.length - 1];
    for (const c of candidates) { r -= c.w; if (r <= 0) { hit = c; break; } }
    picked.push(hit.a.id);
    candidates = candidates.filter((c) => c.a.id !== hit.a.id);
    // 孩子早睡日与伴侣出差互斥
    if (hit.a.id === 'partner_trip' || hit.a.id === 'early_sleep') {
      candidates = candidates.filter((c) => c.a.id !== 'partner_trip' && c.a.id !== 'early_sleep');
    }
  }
  const affixes = picked.map((id) => AFFIXES.find((a) => a.id === id)).filter(Boolean);
  return { nightNo, nightIndex: idx, seasons, affixes, mods: buildNightMods(seasons, affixes) };
}

export function weightForEvent(def, weights = []) {
  let w = 1;
  for (const wr of weights) {
    if (wr.tags && !wr.tags.some((t) => def.tags.includes(t))) continue;
    if (wr.members && !wr.members.includes(def.member)) continue;
    if (wr.uses && !wr.uses.includes(def.use)) continue;
    if (wr.house !== undefined && !!def.house !== !!wr.house) continue;
    w *= wr.mult;
  }
  return w;
}

/* ---------------- 几何 / OBB ---------------- */
// 摆放网格与墙边余量：房间边界均为 0.1m 的整数倍，0.05m 吸附 + 0.1m 余量可让任意一侧稳定贴墙
export const PLACE_GRID = 0.05;
export const PLACE_MARGIN = 0.1;
export function snapCoord(v) { return Math.round(v / PLACE_GRID) / (1 / PLACE_GRID); }
export function normDeg(d) { return (((Math.round(d / 45) * 45) % 360) + 360) % 360; }
export function roomInterior(room, margin = PLACE_MARGIN) {
  return { x0: room.x0 + margin, x1: room.x1 - margin, z0: room.z0 + margin, z1: room.z1 - margin };
}
export function obbFor(def, x, z, rotDeg) {
  const rad = rotDeg * Math.PI / 180;
  return { x, z, hw: def.footprint[0] / 2, hd: def.footprint[1] / 2, c: Math.cos(rad), s: Math.sin(rad) };
}
export function obbForRect(x0, x1, z0, z1) {
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, c: 1, s: 0 };
}
export function obbCorners(o) {
  const out = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = sx * o.hw, lz = sz * o.hd;
    out.push({ x: o.x + lx * o.c + lz * o.s, z: o.z - lx * o.s + lz * o.c });
  }
  return out;
}
export function pointInObb(px, pz, o, pad = 0) {
  const dx = px - o.x, dz = pz - o.z;
  const lx = dx * o.c - dz * o.s;
  const lz = dx * o.s + dz * o.c;
  return Math.abs(lx) <= o.hw + pad && Math.abs(lz) <= o.hd + pad;
}
export function obbOverlap(a, b, pad = 0) {
  const axes = [
    [a.c, -a.s], [a.s, a.c],
    [b.c, -b.s], [b.s, b.c],
  ];
  const dx = b.x - a.x, dz = b.z - a.z;
  for (const [ux, uz] of axes) {
    const dist = Math.abs(dx * ux + dz * uz);
    const ra = a.hw * Math.abs(ux * a.c + uz * -a.s) + a.hd * Math.abs(ux * a.s + uz * a.c);
    const rb = b.hw * Math.abs(ux * b.c + uz * -b.s) + b.hd * Math.abs(ux * b.s + uz * b.c);
    if (dist > ra + rb + pad) return false;
  }
  return true;
}
export function findRoomAt(x, z) {
  for (const r of ROOMS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.id;
  return null;
}
export function roomContainingObb(def, x, z, rotDeg) {
  const o = obbFor(def, x, z, rotDeg);
  const corners = obbCorners(o);
  for (const r of ROOMS) {
    const it = roomInterior(r);
    let ok = true;
    for (const p of corners) {
      if (p.x < it.x0 - 1e-4 || p.x > it.x1 + 1e-4 || p.z < it.z0 - 1e-4 || p.z > it.z1 + 1e-4) { ok = false; break; }
    }
    if (ok) return r.id;
  }
  return null;
}
export function validatePlacement(layout, roomUses, def, x, z, rotDeg, excludeId = null) {
  const rot = normDeg(rotDeg);
  const sx = snapCoord(x), sz = snapCoord(z);
  if (Math.abs(sx - x) > 1e-6 || Math.abs(sz - z) > 1e-6) {
    return { valid: false, roomId: null, fits: false, reason: '未对齐 5cm 网格', x, z, rot };
  }
  const roomId = roomContainingObb(def, x, z, rot);
  if (!roomId) {
    return { valid: false, roomId: null, fits: false, reason: '超出房间 / 压到墙或门', x, z, rot };
  }
  const obb = obbFor(def, x, z, rot);
  for (const other of FURNITURE) {
    if (other.id === def.id || other.id === excludeId) continue;
    const p = layout[other.id];
    if (!p || !p.placed) continue;
    const ob = obbFor(other, p.x, p.z, p.rot);
    if (obbOverlap(obb, ob, 0.03)) {
      return { valid: false, roomId, fits: false, reason: `与「${other.name}」重叠`, x, z, rot };
    }
  }
  // 连通性校验：移动后不能把任何房间 / 门洞通路堵死
  const temp = { ...layout, [def.id]: { placed: true, x, z, rot } };
  if (!layoutConnected(temp)) {
    return { valid: false, roomId, fits: false, reason: '会堵死房间通道', x, z, rot };
  }
  const fits = def.fit.includes(roomUses[roomId]);
  return {
    valid: true, roomId, fits, x, z, rot,
    reason: fits ? '可放置 · 适配当前房间' : `可放置 · 但未适配「${USES[roomUses[roomId]].name}」不生效`,
  };
}
export function layoutConnected(layout) {
  const grid = buildNavGrid(layout, NAV_PAD);
  const { cols, rows } = grid;
  const total = cols * rows;
  let start = -1;
  for (let i = 0; i < total; i++) if (!grid.blocked[i]) { start = i; break; }
  if (start < 0) return false;
  const vis = new Uint8Array(total);
  const q = [start]; vis[start] = 1;
  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi], cc = cur % cols, cr = Math.floor(cur / cols);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dc && !dr) continue;
      const nc = cc + dc, nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const ni = nr * cols + nc;
      if (grid.blocked[ni] || vis[ni]) continue;
      if (dc && dr && (grid.blocked[cr * cols + nc] || grid.blocked[nr * cols + cc])) continue;
      vis[ni] = 1; q.push(ni);
    }
  }
  for (const room of ROOMS) {
    const it = roomInterior(room, 0.26);
    let ok = false;
    for (let r = 0; r < rows && !ok; r++) for (let c = 0; c < cols; c++) {
      const w = cellToWorld(c, r);
      if (w.x >= it.x0 && w.x <= it.x1 && w.z >= it.z0 && w.z <= it.z1) {
        const i = r * cols + c;
        if (!grid.blocked[i] && vis[i]) { ok = true; break; }
      }
    }
    if (!ok) return false;
  }
  return true;
}

/* ---------------- 布局 → 数值预览 ---------------- */
export function evaluateLayout(layout, roomUses, nightMods = null, meta = null) {
  const effects = {
    smaxBonus: 0, smaxSource: null, smaxValue: 0,
    eventLv: {}, eventLvSource: {},
    actionSleepPct: {}, actionSleepPctSource: {},
    actionSleepMin: {}, actionSleepMinSource: {},
    hBonus: {}, hBonusSource: {},
    eventPools: [],
    items: {},
  };
  for (const def of FURNITURE) {
    const p = layout[def.id];
    const placed = !!(p && p.placed);
    const roomId = placed ? findRoomAt(p.x, p.z) : null;
    const use = roomId ? roomUses[roomId] : null;
    let active = false, reason = '';
    if (!placed) reason = '库存中';
    else if (!roomId) reason = '在房间外';
    else if (!use) reason = '未识别房间';
    else if (!def.fit.includes(use) && !def.fit.includes(baseUse(use))) reason = `未适配「${USES[use].name}」不生效`;
    else active = true;
    effects.items[def.id] = { placed, active, roomId, use, reason };
    if (!active || !def.fx) continue;
    const fx = def.fx;
    if (fx.type === 'sleepMax') {
      if (fx.value > effects.smaxBonus) {
        effects.smaxBonus = fx.value; effects.smaxSource = def.name; effects.smaxValue = fx.value;
      }
    } else if (fx.type === 'eventLv') {
      for (const tag of fx.tags) {
        const cur = effects.eventLv[tag] ?? 0;
        if (fx.value < cur) { effects.eventLv[tag] = fx.value; effects.eventLvSource[tag] = def.name; }
      }
    } else if (fx.type === 'actionSleepPct') {
      for (const tag of fx.tags) {
        const cur = effects.actionSleepPct[tag] ?? 0;
        if (fx.value < cur) { effects.actionSleepPct[tag] = fx.value; effects.actionSleepPctSource[tag] = def.name; }
      }
    } else if (fx.type === 'actionSleepMin') {
      for (const tag of fx.tags) {
        const cur = effects.actionSleepMin[tag] ?? 0;
        if (fx.value < cur) { effects.actionSleepMin[tag] = fx.value; effects.actionSleepMinSource[tag] = def.name; }
      }
    } else if (fx.type === 'hBonus') {
      for (const tag of fx.tags) {
        effects.hBonus[tag] = (effects.hBonus[tag] ?? 0) + fx.value;
        if (!effects.hBonusSource[tag]) effects.hBonusSource[tag] = [];
        effects.hBonusSource[tag].push(def.name);
      }
    } else if (fx.type === 'eventPool') {
      effects.eventPools.push({ item: def.name, label: fx.label });
    }
  }
  if (meta) {
    const addLv = (tag, value, source) => {
      const cur = effects.eventLv[tag] ?? 0;
      if (value < cur) { effects.eventLv[tag] = value; effects.eventLvSource[tag] = source; }
    };
    const addMin = (tag, value, source) => {
      const cur = effects.actionSleepMin[tag] ?? 0;
      if (value < cur) { effects.actionSleepMin[tag] = value; effects.actionSleepMinSource[tag] = source; }
    };
    for (const id of (meta.carried || [])) {
      const it = FUNCTION_ITEMS.find(x => x.id === id);
      if (!it || !it.fx) continue;
      const fx = it.fx;
      if (fx.type === 'sleepMax' && fx.value > effects.smaxBonus) { effects.smaxBonus = fx.value; effects.smaxSource = fx.sourceTag; effects.smaxValue = fx.value; }
      else if (fx.type === 'eventLv') for (const tag of fx.tags) addLv(tag, fx.value, fx.sourceTag);
      else if (fx.type === 'actionSleepMin') for (const tag of fx.tags) addMin(tag, fx.value, fx.sourceTag);
      else if (fx.type === 'actionSleepPct') for (const tag of fx.tags) {
        effects.actionSleepPct[tag] = (effects.actionSleepPct[tag] ?? 0) + fx.value;
        effects.actionSleepPctSource[tag] = [effects.actionSleepPctSource[tag], fx.sourceTag].filter(Boolean).join(' + ');
      }
    }
    for (const id of (meta.upgrades || [])) {
      if (id === 'up_curtain' && 20 > effects.smaxBonus) { effects.smaxBonus = 20; effects.smaxSource = '主卧遮光窗帘'; effects.smaxValue = 20; }
      else if (id === 'up_storage') {
        effects.actionSleepPct.chores = (effects.actionSleepPct.chores ?? 0) - 0.20;
        effects.actionSleepPctSource.chores = [effects.actionSleepPctSource.chores, '客厅收纳墙'].filter(Boolean).join(' + ');
      } else if (id === 'up_window') addLv('noise', -1, '阳台封窗');
      else if (id === 'up_wifi') addLv('wifi', -1, '全屋网络升级');
    }
    if (meta.car) {
      effects.actionSleepPct.study = (effects.actionSleepPct.study ?? 0) - 0.30;
      effects.actionSleepPctSource.study = '代步车';
    }
    effects.houseTier = meta.houseTier || nightMods?.houseTier || 1;
  }
  effects.smax = BASE_SMAX + effects.smaxBonus;
  effects.night = nightMods;
  return effects;
}
export function hBonusForEvent(tags, effects) {
  let total = 0; const sources = [];
  for (const tag of tags) {
    if (effects.hBonus[tag]) {
      total += effects.hBonus[tag];
      for (const s of (effects.hBonusSource[tag] || [])) if (!sources.includes(s)) sources.push(s);
    }
  }
  return { value: total, sources };
}

/* ---------------- 夜班事件队列 / 有效 Lv ---------------- */
export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function buildNightQueue(roomUses, rng = Math.random, nightMods = null, roster = null) {
  const rosterSet = roster ? new Set(roster) : null;
  const allowed = (def) => {
    if (!rosterSet) return true;
    if (def.member && def.member !== 'parent' && !rosterSet.has(def.member)) return false;
    if (def.actor && def.actor !== 'parent' && !rosterSet.has(def.actor)) return false;
    return true;
  };
  const normalByUse = {}, wildByUse = {};
  for (const def of Object.values(EVENTS)) {
    if (!allowed(def)) continue;
    const bucket = def.wild ? wildByUse : normalByUse;
    (bucket[def.use] ||= []).push(def.id);
  }
  const fallbackPool = Object.values(EVENTS).filter((d) => !d.wild && allowed(d)).map((d) => d.id);
  const weights = nightMods?.weights || [];
  const used = new Set();
  const roomIds = ROOMS.map((r) => r.id);
  const roomLockOf = (def) => def?.roomLock || (def?.anchor === 'photo' ? 'living' : null);
  const roomMatches = (def, rid) => { const lock = roomLockOf(def); return !lock || lock === rid; };
  const roomOfUse = (use, def = null) => {
    const base = baseUse(use);
    const lock = def ? roomLockOf(def) : null;
    const cands = roomIds.filter((rid) => baseUse(roomUses[rid]) === base && (!lock || rid === lock));
    if (!cands.length) return null;
    return cands.find((rid) => rid === base) || cands[0];
  };
  const pickWeighted = (pool, useWeights = weights, rid = null, strictRoom = false) => {
    if (!pool || !pool.length) return null;
    let arr = pool.filter((id) => !used.has(id));
    if (!arr.length) arr = pool.slice();
    if (rid && strictRoom) {
      const strict = arr.filter((id) => roomMatches(EVENTS[id], rid));
      if (strict.length) arr = strict;
    }
    const ws = arr.map((id) => Math.max(0.01, weightForEvent(EVENTS[id], useWeights)));
    const total = ws.reduce((a, b) => a + b, 0);
    let r = rng() * total;
    let idx = arr.length - 1;
    for (let j = 0; j < arr.length; j++) { r -= ws[j]; if (r <= 0) { idx = j; break; } }
    const id = arr[idx];
    used.add(id);
    return id;
  };
  // 每夜每个房间各 1 件事件（含阳台）；离谱事件保底并替换目标房间的常规事件，总事件数保持 4 + 户型档位
  const wildPool = [];
  for (const [u, ids] of Object.entries(wildByUse)) {
    for (const id of ids) {
      const def = EVENTS[id];
      if (roomOfUse(u, def)) wildPool.push(id);
    }
  }
  let wildId = null, wildRoom = null;
  if (wildPool.length) {
    const avail = wildPool.filter((id) => !used.has(id));
    const pick = pickWeighted(avail.length ? avail : wildPool, []);
    if (pick) { wildId = pick; wildRoom = roomOfUse(EVENTS[pick].use, EVENTS[pick]) || roomIds[0]; used.add(wildId); }
  }
  if (!wildId && EVENTS.wild_photo) {
    const fallbackRoom = roomOfUse('living', EVENTS.wild_photo);
    if (fallbackRoom) { wildId = 'wild_photo'; wildRoom = fallbackRoom; }
  }
  const queue = [];
  for (const rid of roomIds) {
    if (rid === wildRoom && wildId) { queue.push({ eventId: wildId, roomId: rid }); continue; }
    const use = baseUse(roomUses[rid]);
    let evId = pickWeighted(normalByUse[use], weights, rid, true);
    if (!evId) evId = pickWeighted(fallbackPool, weights, rid, true);
    if (!evId) evId = pickWeighted(fallbackPool, weights, rid, false);
    if (evId) queue.push({ eventId: evId, roomId: rid });
  }
  if (wildId && !queue.some((x) => x.eventId === wildId)) {
    const idx = queue.findIndex((x) => x.roomId === wildRoom);
    if (idx >= 0) queue[idx] = { eventId: wildId, roomId: wildRoom };
    else queue.push({ eventId: wildId, roomId: wildRoom });
  }
  // 孩子早睡日等：减少常规事件（保留保底离谱事件）
  for (let k = 0; k < (nightMods?.removeNormal || 0); k++) {
    for (let j = queue.length - 1; j >= 0; j--) {
      if (!EVENTS[queue[j].eventId].wild) { queue.splice(j, 1); break; }
    }
  }
  // 时令 / 词缀追加事件（年货节、亲戚借住、暑假、邻居装修、中秋等）
  for (const spec of (nightMods?.extraEvents || [])) {
    if (rng() > (spec.prob ?? 1)) continue;
    const f = spec.filter || {};
    const cands = Object.values(EVENTS).filter((def) => {
      if (def.wild || used.has(def.id) || !allowed(def)) return false;
      if (!roomOfUse(def.use, def)) return false;
      if (f.use && def.use !== f.use) return false;
      if (f.members && !f.members.includes(def.member)) return false;
      if (f.tags && !f.tags.some((t) => def.tags.includes(t))) return false;
      if (f.house !== undefined && !!def.house !== !!f.house) return false;
      return true;
    });
    if (!cands.length) continue;
    const ws = cands.map((d) => Math.max(0.01, weightForEvent(d, weights)));
    const total = ws.reduce((a, b) => a + b, 0);
    let r = rng() * total, pick = cands[cands.length - 1];
    for (let j = 0; j < cands.length; j++) { r -= ws[j]; if (r <= 0) { pick = cands[j]; break; } }
    used.add(pick.id);
    queue.push({ eventId: pick.id, roomId: roomOfUse(pick.use, pick) || EDITABLE_ROOM_IDS[0], extra: true, source: spec.source || '' });
  }
  return queue;
}
export function effectiveEventInfo(def, dynamicRoomUse, effects) {
  const mods = [];
  let lv = def.baseLv;
  for (const tag of def.tags) {
    const m = effects.eventLv[tag];
    if (m) {
      mods.push({ tag, value: m, source: effects.eventLvSource[tag] || '' });
      lv += m;
    }
  }
  // 时令 / 事件词缀 Lv 规则（按标签、成员、房间用途、房屋事件过滤）
  const nightRules = effects.night?.lvRules || [];
  for (const r of nightRules) {
    if (r.tags && !r.tags.some((t) => def.tags.includes(t))) continue;
    if (r.members && !r.members.includes(def.member)) continue;
    if (r.uses && !r.uses.includes(dynamicRoomUse)) continue;
    if (r.house !== undefined && !!def.house !== !!r.house) continue;
    lv += r.value;
    mods.push({ tag: '时令/词缀', value: r.value, source: r.source || '时令词缀' });
  }
  const roomUseMods = {
    kids: { tags: ['study', 'emotion'], value: -1, source: '弹性儿童房' },
    elderRoom: { tags: ['night', 'health'], value: -1, source: '弹性老人房' },
    petRoom: { tags: ['pet'], value: -1, source: '弹性宠物房' },
    babyRoom: { tags: ['health', 'emotion'], value: -1, source: '弹性婴儿房' },
    study: { tags: ['study', 'emotion'], value: -1, source: '书房' },
  }[dynamicRoomUse];
  if (roomUseMods && def.tags.some(t => roomUseMods.tags.includes(t))) {
    lv += roomUseMods.value; mods.push({ tag: roomUseMods.tags[0], value: roomUseMods.value, source: roomUseMods.source });
  }
  let houseExtraStep = 0;
  if ((effects.houseTier || 1) >= 3) {
    lv += 1; houseExtraStep = 1;
    mods.push({ tag: '大户型', value: 1, source: '两居·大/三居：全体事件 Lv+1' });
  }
  lv = Math.max(1, Math.min(8, lv));
  const steps = Math.max(1, Math.min(4, 1 + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0) + (lv >= 7 ? 1 : 0) + houseExtraStep));
  const patience = Math.max(55, Math.min(100, 40 + lv * 8));
  const hb = hBonusForEvent(def.tags, effects);
  return { lv, steps, lvMods: mods, patience, hBonus: hb.value, hBonusSources: hb.sources, roomUse: dynamicRoomUse, tags: def.tags, plan: def.plan, member: def.member };
}
export const GAIN_COEF = { 1: 1.0, 2: 0.65, 3: 0.50, 4: 0.42 };
export const TIME_COEF = { 1: 1.0, 2: 0.65, 3: 0.52, 4: 0.45 };

export function computeActionOutcome(action, evInfo, effects, opts = {}) {
  const night = effects?.night || null;
  const applyNightMods = (out) => {
    if (night) {
      const actEntries = Object.entries(night.actionMult || {})
        .filter(([tag, mult]) => mult !== 1 && (action.tags.includes(tag) || action.id === tag));
      if (actEntries.length) {
        const mult = actEntries.reduce((m, [, v]) => m * v, 1);
        if (out.dH > 0) out.dH *= mult;
        if (out.dB < 0) out.dB *= mult;
        if (out.dE > 0) out.dE *= mult;
        out.notes.push(`${night.actionMultSource?.[actEntries[0][0]] || '时令词缀'} 动作效果 ×${mult}`);
      }
      if (out.dH > 0 && night.hPosMult && night.hPosMult !== 1) {
        out.dH *= night.hPosMult;
        out.notes.push(`${(night.hPosSource || []).join('/') || '词缀'} H 收益 ×${night.hPosMult}`);
      } else if (out.dH < 0 && night.hNegMult && night.hNegMult !== 1) {
        out.dH *= night.hNegMult;
        out.notes.push(`${(night.hNegSource || []).join('/') || '词缀'} H 惩罚 ×${night.hNegMult}`);
      }
    }
    out.dH = Math.round(out.dH); out.dB = Math.round(out.dB); out.dE = Math.round(out.dE);
    return out;
  };
  // 实用动作：不关闭事件、不推进步数，直接结算数值
  if (action.kind === 'utility' || action.noClose) {
    const out = {
      actionId: action.id, sleep: action.sleep || 0, budget: action.budget || 0,
      dH: action.dH || 0, dB: action.dB || 0, dE: action.dE || 0,
      instantClose: false, ignore: false, noClose: true, utility: true,
      notes: [], hiddenMatch: false, hiddenAbsurd: false,
    };
    if (action.id === 'breathe') out.notes.push('不关闭事件 · B 下限 80');
    if (action.id === 'overtime') out.notes.push('不关闭事件 · 用睡眠换 +¥60 预算');
    return applyNightMods(out);
  }
  if (action.id === 'scold') {
    return applyNightMods({
      actionId: 'scold', sleep: 8, budget: 0, dH: -10, dB: 7, dE: -15,
      instantClose: true, ignore: false, notes: ['固定 8min · 不随阶段 / 家具缩放'],
      hiddenMatch: false, hiddenAbsurd: false,
    });
  }
  if (action.id === 'ignore') {
    const absurd = (evInfo.tags || []).some(t => t === 'health');
    return applyNightMods({
      actionId: 'ignore', sleep: 0, budget: 0, dH: absurd ? -7 : -4, dB: absurd ? 5 : 3, dE: absurd ? -12 : -8,
      instantClose: false, ignore: true, notes: ['0 消耗 · 30% 直接消失', ...(absurd ? ['健康事件冷处理将追加惩罚'] : [])],
      hiddenMatch: false, hiddenAbsurd: absurd,
    });
  }
  const tScale = TIME_COEF[evInfo.steps] ?? 1;
  const gScale = GAIN_COEF[evInfo.steps] ?? 1;
  let sleep = Math.round(action.sleep * tScale);
  let budget = Math.round(action.budget * tScale);
  const notes = [];
  if (action.tags.includes('chores') && effects.actionSleepPct.chores) {
    const pct = effects.actionSleepPct.chores;
    sleep = Math.round(sleep * (1 + pct));
    notes.push(`${effects.actionSleepPctSource.chores || '家具'} 睡眠 ${Math.round(pct * 100)}%`);
  }
  if (action.tags.includes('study') && effects.actionSleepPct.study) {
    const pct = effects.actionSleepPct.study;
    sleep = Math.round(sleep * (1 + pct));
    notes.push(`${effects.actionSleepPctSource.study || '代步车'} 学习动作睡眠 ${Math.round(pct * 100)}%`);
  }
  if (action.tags.includes('study') && effects.actionSleepMin.study) {
    const mod = effects.actionSleepMin.study;
    sleep = Math.max(4, sleep + mod);
    notes.push(`${effects.actionSleepMinSource.study || '家具'} 睡眠 ${mod}min`);
  }
  sleep = Math.max(4, sleep);
  const tags = evInfo.tags || [];
  const hiddenMatch = !!(action.role && evInfo.plan && evInfo.plan.includes(action.role));
  // 隐藏离谱判定：非健康事件送急诊 / 通宵陪护 → ×0.5 且额外受罚（界面不提示）
  const hiddenAbsurd = (action.id === 'er' || action.id === 'allnight') && !tags.includes('health');
  let hiddenMult = hiddenMatch ? 1.3 : hiddenAbsurd ? 0.5 : 1.0;
  if (action.id === 'money' && (opts.moneyUses || 0) >= 1) {
    hiddenMult *= 0.5;
    notes.push('花钱摆平：同夜第 2 次起收益减半');
  }
  const scaleGain = (val, positiveIsGood) => {
    if (!val) return 0;
    const isPositive = positiveIsGood ? val > 0 : val < 0;
    return isPositive ? val * gScale * hiddenMult : val;
  };
  let dH = scaleGain(action.dH, true);
  let dB = scaleGain(action.dB, false);
  let dE = scaleGain(action.dE, true);
  if (hiddenAbsurd) {
    dH -= 3; dB += 2; dE -= 4;
    notes.push('离谱判定：额外 H−3 / B+2 / E−4');
  }
  let hBonusApplied = 0;
  if (dH > 0 && evInfo.hBonus > 0) {
    hBonusApplied = evInfo.hBonus;
    dH += hBonusApplied;
    notes.push(`家具加成 H +${hBonusApplied}（${(evInfo.hBonusSources || []).join(' / ')}）`);
  }
  return applyNightMods({
    actionId: action.id, sleep, budget,
    dH, dB, dE,
    instantClose: false, ignore: false, notes, hiddenMatch, hiddenAbsurd, hBonusApplied,
  });
}

/* ---------------- 网格寻路（0.5m，21×12） ---------------- */
export const GRID = { cols: 21, rows: 12, cell: 0.5, x0: -5.0, z0: -2.75 };
export const NAV_PAD = 0.22;

function wallBlocked(x, z) {
  const doorOk = (id, v) => { const d = DOORS.find(t => t.id === id); return d ? v >= d.a && v <= d.b : false; };
  if (Math.abs(x + 1.9) <= 0.32 && z < -0.1 && !doorOk('master_second', z)) return true;
  if (Math.abs(x - 1.9) <= 0.32) {
    if (z < -0.1) { if (!doorOk('second_kitchen', z)) return true; }
    else { if (!doorOk('living_balcony', z)) return true; }
  }
  if (Math.abs(z + 0.1) <= 0.32 && x < 5.5) {
    if (x < -1.9) { if (!doorOk('master_living', x)) return true; }
    else if (x <= 1.9) { if (!doorOk('second_living', x)) return true; }
    else { if (!doorOk('kitchen_balcony', x)) return true; }
  }
  if (Math.abs(x - 5.5) <= 0.32) {
    if (z < -0.1) { if (DOORS.some(d => d.id === 'kitchen_study') && !doorOk('kitchen_study', z)) return true; }
    else { if (DOORS.some(d => d.id === 'balcony_flex') && !doorOk('balcony_flex', z)) return true; }
  }
  if (Math.abs(z + 0.1) <= 0.32 && x > 5.5 && x < 8.7) {
    if (DOORS.some(d => d.id === 'study_flex') && !doorOk('study_flex', x)) return true;
  }
  if (Math.abs(x - 8.7) <= 0.32) {
    if (z < -0.1) { if (DOORS.some(d => d.id === 'study_guest') && !doorOk('study_guest', z)) return true; }
    else if (DOORS.some(d => d.id === 'study_guest')) return true;
  }
  return false;
}
export function buildNavGrid(layout, actorPad = NAV_PAD) {
  const { cols, rows, cell, x0, z0 } = GRID;
  const blocked = new Uint8Array(cols * rows);
  const obstacles = [];
  for (const def of FURNITURE) {
    const p = layout[def.id];
    if (p && p.placed) obstacles.push({ def, obb: obbFor(def, p.x, p.z, p.rot) });
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = x0 + c * cell, z = z0 + r * cell;
      let b = 0;
      if (x < FOOTPRINT.x0 + 0.45 || x > FOOTPRINT.x1 - 0.45 || z < FOOTPRINT.z0 + 0.45 || z > FOOTPRINT.z1 - 0.45) b = 1;
      if (!b && !ROOMS.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) b = 1;
      if (!b && wallBlocked(x, z)) b = 1;
      if (!b) {
        for (const o of obstacles) {
          if (pointInObb(x, z, o.obb, actorPad)) { b = 1; break; }
        }
      }
      blocked[r * cols + c] = b ? 1 : 0;
    }
  }
  // 只保留最大连通分量：家具缝隙里形成的孤岛格标为不可走，保证「可到达即可走出」不留单向死角
  const comp = new Int32Array(cols * rows).fill(-1);
  let bestId = -1, bestSize = 0, compCount = 0;
  for (let i = 0; i < cols * rows; i++) {
    if (blocked[i] || comp[i] >= 0) continue;
    const id = compCount++;
    const q = [i]; comp[i] = id; let size = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const cur = q[qi]; size++;
      const cc = cur % cols, cr = Math.floor(cur / cols);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = cc + dc, nr = cr + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (blocked[ni] || comp[ni] >= 0) continue;
        if (dc && dr && (blocked[cr * cols + nc] || blocked[nr * cols + cc])) continue;
        comp[ni] = id; q.push(ni);
      }
    }
    if (size > bestSize) { bestSize = size; bestId = id; }
  }
  if (compCount > 1) for (let i = 0; i < cols * rows; i++) if (!blocked[i] && comp[i] !== bestId) blocked[i] = 1;
  return { cols, rows, cell, x0, z0, blocked };
}
export function cellToWorld(c, r) {
  return { x: GRID.x0 + c * GRID.cell, z: GRID.z0 + r * GRID.cell };
}
export function worldToCellIndex(x, z) {
  const c = Math.round((x - GRID.x0) / GRID.cell);
  const r = Math.round((z - GRID.z0) / GRID.cell);
  return {
    c: Math.max(0, Math.min(GRID.cols - 1, c)),
    r: Math.max(0, Math.min(GRID.rows - 1, r)),
    exact: c >= 0 && c < GRID.cols && r >= 0 && r < GRID.rows,
  };
}
export function nearestOpenCell(grid, c, r, maxR = 6) {
  if (c >= 0 && c < grid.cols && r >= 0 && r < grid.rows && !grid.blocked[r * grid.cols + c]) return { c, r };
  let best = null, bestD = Infinity;
  for (let rad = 1; rad <= maxR; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const nc = c + dc, nr = r + dr;
        if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
        if (grid.blocked[nr * grid.cols + nc]) continue;
        const d = dc * dc + dr * dr;
        if (d < bestD) { bestD = d; best = { c: nc, r: nr }; }
      }
    }
    if (best) return best;
  }
  return null;
}
export function findGridPath(grid, startX, startZ, endX, endZ) {
  const s0 = worldToCellIndex(startX, startZ);
  const e0 = worldToCellIndex(endX, endZ);
  const s = nearestOpenCell(grid, s0.c, s0.r);
  const e = nearestOpenCell(grid, e0.c, e0.r);
  if (!s || !e) return null;
  const { cols, rows } = grid;
  const N = cols * rows;
  const start = s.r * cols + s.c, goal = e.r * cols + e.c;
  const gScore = new Float32Array(N).fill(Infinity);
  const fScore = new Float32Array(N).fill(Infinity);
  const came = new Int32Array(N).fill(-1);
  const closed = new Uint8Array(N);
  const open = [start];
  gScore[start] = 0;
  fScore[start] = Math.hypot(e.c - s.c, e.r - s.r);
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (fScore[open[i]] < fScore[open[bi]]) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (cur === goal) break;
    if (closed[cur]) continue;
    closed[cur] = 1;
    const cc = cur % cols, cr = Math.floor(cur / cols);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (!dc && !dr) continue;
        const nc = cc + dc, nr = cr + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const ni = nr * cols + nc;
        if (grid.blocked[ni] || closed[ni]) continue;
        if (dc && dr) {
          // 斜向移动不允许穿墙角
          if (grid.blocked[cr * cols + nc] || grid.blocked[nr * cols + cc]) continue;
        }
        const step = (dc && dr) ? 1.4142 : 1;
        const ng = gScore[cur] + step;
        if (ng < gScore[ni]) {
          gScore[ni] = ng;
          fScore[ni] = ng + Math.hypot(e.c - nc, e.r - nr);
          came[ni] = cur;
          open.push(ni);
        }
      }
    }
  }
  if (came[goal] === -1 && goal !== start) return null;
  const path = [];
  let cur = goal;
  let guard = 0;
  while (cur !== -1 && guard++ < 500) {
    const c = cur % cols, r = Math.floor(cur / cols);
    const w = cellToWorld(c, r);
    path.push(w);
    if (cur === start) break;
    cur = came[cur];
  }
  path.reverse();
  if (!path.length) return null;
  // 终点替换为最近可行走格中心（避免把角色塞进家具）
  return path;
}
export function findNearbyWalkable(grid, x, z, preferOffsets = [[0, 0]], maxR = 3) {
  for (const [dx, dz] of preferOffsets) {
    const idx = worldToCellIndex(x + dx, z + dz);
    if (idx.exact && !grid.blocked[idx.r * grid.cols + idx.c]) return cellToWorld(idx.c, idx.r);
    const near = nearestOpenCell(grid, idx.c, idx.r, maxR);
    if (near) return cellToWorld(near.c, near.r);
  }
  const idx = worldToCellIndex(x, z);
  const near = nearestOpenCell(grid, idx.c, idx.r, 6);
  return near ? cellToWorld(near.c, near.r) : { x: 0, z: 1.0 };
}
export function cellWalkableAt(grid, x, z) {
  const idx = worldToCellIndex(x, z);
  if (!idx.exact) return false;
  return !grid.blocked[idx.r * grid.cols + idx.c];
}

/* ---------------- 评分（沿用 03 表） ---------------- */
export function memberFaceStage(e) {
  if (e >= 50) return 0; if (e >= 39) return 1; if (e >= 25) return 2; if (e >= 10) return 3; return 4;
}
export const MEMBER_FACE_KEYS = ['easy', 'normal', 'hard', 'harder', 'insane', 'demon'];
export const MEMBER_FACE_CHART = {
  easy: { en: 'EASY', cn: '平静', color: '#3aa8ff' },
  normal: { en: 'NORMAL', cn: '疑惑', color: '#39c94a' },
  hard: { en: 'HARD', cn: '委屈', color: '#ffbf2e' },
  harder: { en: 'HARDER', cn: '炸毛', color: '#ff7a2e' },
  insane: { en: 'INSANE', cn: '冷战', color: '#ff42d8' },
  demon: { en: 'DEMON', cn: '暴走', color: '#ff3b4e' },
};
export function faceKeyForE(e) { return MEMBER_FACE_KEYS[memberFaceStage(e)]; }
export function overallFaceKey(h) {
  if (h >= 30) return 'easy';
  if (h >= 10) return 'normal';
  if (h >= -9) return 'hard';
  if (h >= -29) return 'harder';
  if (h >= -49) return 'insane';
  return 'demon';
}
export function scoreStats({ H, B, S, M, Mmax = BASE_BUDGET }) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hScore = clamp((H + 80) / 1.6, 0, 100);
  const sScore = clamp(S / 480 * 100, 0, 100);
  let bScore;
  if (B <= 90) bScore = 100;
  else if (B <= 110) bScore = 100 - (B - 90) * 0.5;
  else if (B <= 130) bScore = 90 - (B - 110) * 1.25;
  else bScore = 65 - (B - 130) * 2.25;
  bScore = clamp(bScore, 0, 100);
  const mScore = clamp(Math.round(M / Mmax * 100), 0, 100);
  const total = Math.round(0.40 * hScore + 0.30 * sScore + 0.20 * bScore + 0.10 * mScore);
  const grade = total >= 90 ? 'S' : total >= 80 ? 'A' : total >= 65 ? 'B' : total >= 50 ? 'C' : 'D';
  const basePay = { S: 600, A: 450, B: 320, C: 180, D: 80 }[grade];
  const sleepCoef = S >= 300 ? 1 : S >= 240 ? 0.85 : 0.70;
  const pay = Math.round(basePay * 1.0 * sleepCoef / 10) * 10;
  return { hScore, sScore, bScore, mScore, total, grade, basePay, sleepCoef, pay };
}

setHouseTier(1);
