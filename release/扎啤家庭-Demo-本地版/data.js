/* 扎啤家庭 · Demo 数据表（所有可调数值集中于此） */
'use strict';

const ROOM5 = ['客厅', '厨房', '主卧', '次卧', '阳台·卫浴'];

/* 处置阶段角色（多步骤事件） */
const ROLE_LABELS = {
  listen: '先倾听', reason: '再讲道理', solve: '动手解决', humor: '换个气氛',
  gift: '花钱 / 买礼物收尾', prep: '提前准备', chores: '一起收拾', er: '先送医', allnight: '通宵陪护', help: '请外援'
};
const ROLE_HINTS = {
  listen: '用「共情倾听」接住情绪',
  reason: '用「共情 + 讲道理」把事说开',
  solve: '用「亲自下场」把问题解决',
  humor: '用「幽默化解」换个气氛',
  gift: '用「花钱摆平」收尾（会花预算）',
  prep: '用「提前备书包」把准备做足',
  chores: '用「一起做家务」收拾残局',
  er: '用「送医 / 夜间急诊」先处理健康问题',
  allnight: '用「通宵陪护」守到底'
};

/* 10 类家庭成员 */
const MEMBER_TYPES = {
  'ELD-Y':  { code: 'ELD-Y',  name: '老人 · 70岁前', short: '老人70前', emoji: '👴', room: '厨房',      cap: 2, hint: '广场舞 / 带娃 / 保健品 / 亲戚群', passive: '还能搭把手' },
  'ELD-O':  { code: 'ELD-O',  name: '老人 · 70岁后', short: '老人70后', emoji: '👵', room: '次卧',      cap: 2, hint: '起夜 / 吃药 / 防跌倒 / 忘性大', passive: '起夜多' },
  'KID-B':  { code: 'KID-B',  name: '婴儿',          short: '婴儿',     emoji: '👶', room: '主卧',      cap: 2, hint: '夜啼 / 尿布 / 吐奶 / 发烧',   passive: '高频夜醒' },
  'KID-C':  { code: 'KID-C',  name: '儿童',          short: '儿童',     emoji: '🧒', room: '次卧',      cap: 2, hint: '作业 / 家长群 / 校服 / 手工', passive: '家长群常客' },
  'KID-T':  { code: 'KID-T',  name: '青少年',        short: '青少年',   emoji: '🧑', room: '次卧',      cap: 2, hint: '手机 / 冷战 / 考试 / 顶嘴',   passive: '叛逆期' },
  'PET-CAT':{ code: 'PET-CAT',name: '宠物 · 猫',     short: '猫',       emoji: '🐱', room: '阳台·卫浴', cap: 2, hint: '夜跑酷 / 掉毛 / 打翻杯子',    passive: '夜行侠' },
  'PET-DOG':{ code: 'PET-DOG',name: '宠物 · 狗',     short: '狗',       emoji: '🐶', room: '客厅',      cap: 1, hint: '拆家 / 吠叫 / 要遛 / 叼东西', passive: '拆家王' },
  'PET-GPIG':{code: 'PET-GPIG',name:'宠物 · 荷兰猪', short: '荷兰猪',   emoji: '🐹', room: '次卧',      cap: 3, hint: '啃纸箱 / 越狱 / 半夜叫',      passive: '群居小可爱' },
  'PET-BIRD':{ code:'PET-BIRD',name: '宠物 · 鹦鹉',  short: '鹦鹉',     emoji: '🦜', room: '阳台·卫浴', cap: 2, hint: '学舌爆雷 / 乱飞 / 尖叫',      passive: '学舌机器' },
  'PET-FISH':{ code:'PET-FISH',name: '宠物 · 金鱼',  short: '金鱼',     emoji: '🐟', room: '阳台·卫浴', cap: 3, hint: '换水 / 水温 / 鱼缸漏水',      passive: '安静的邻居' },
};

/* 6 套家庭模板 */
const TEMPLATES = [
  {
    id: 'zoo', name: '家庭动物园', stars: 2, emoji: '🐾',
    members: [
      { type: 'PET-CAT', name: '咪咪' }, { type: 'PET-DOG', name: '旺财' },
      { type: 'PET-GPIG', name: '豚大' }, { type: 'PET-GPIG', name: '豚二' }, { type: 'PET-GPIG', name: '豚三' }
    ],
    feature: '宠物事件约 70%，没有作业与家长群；小确幸多，治愈系。',
    room6: '宠物房'
  },
  {
    id: 'oldyoung', name: '上有老下有小', stars: 4, emoji: '🏠',
    members: [
      { type: 'ELD-Y', name: '爷爷' }, { type: 'ELD-Y', name: '奶奶' }, { type: 'ELD-O', name: '太奶奶' },
      { type: 'KID-B', name: '二宝' }, { type: 'KID-C', name: '大宝' }
    ],
    feature: '跨代同堂，事件并发最高；健康 / 起夜 / 学习三线并行。推荐熟练玩家。',
    room6: '老人房'
  },
  {
    id: 'newparents', name: '新手家长', stars: 1, emoji: '🍼',
    members: [{ type: 'KID-B', name: '宝宝' }],
    feature: '教学模板：事件池单一，适合第一次值班。',
    room6: '儿童房'
  },
  {
    id: 'three', name: '三口之家', stars: 2, emoji: '👨‍👩‍👦',
    members: [{ type: 'KID-C', name: '小明' }],
    feature: '均衡入门：儿童事件约 55% + 房屋事件 20%。',
    room6: '儿童房'
  },
  {
    id: 'second', name: '二胎家庭', stars: 3, emoji: '👨‍👩‍👧‍👦',
    members: [{ type: 'KID-B', name: '二宝' }, { type: 'KID-C', name: '大宝' }],
    feature: '双孩并发，大小宝事件交替出现。',
    room6: '儿童房'
  },
  {
    id: 'petkid', name: '毛孩子与娃', stars: 3, emoji: '🧒🐱🐶',
    members: [{ type: 'KID-C', name: '小明' }, { type: 'PET-CAT', name: '咪咪' }, { type: 'PET-DOG', name: '旺财' }],
    feature: '宠物 × 儿童催化连锁（作业本被狗叼走 → 家长群点名）。',
    room6: '宠物房'
  }
];

/* 46 张事件卡：成员事件 30（10 类 ×3）+ 房屋 8 + 离谱事件 6 + 连锁/危机 2 */
const EVENTS = [
  /* ---------- ELD-Y 老人 70 前 ---------- */
  { id: 'eldy_music', plan: ["listen","humor","reason"], title: '广场舞音响扰民', memberType: 'ELD-Y', tags: ['噪音', '情绪'], lv: [1, 3], stdH: 8, stdE: 6,
    boost: { humor: 1.5, reason: 1.2 }, desc: '晚上十点，客厅音响准时响起《最炫民族风》，楼下已经开始捶天花板。' },
  { id: 'eldy_cook', plan: ["listen","reason","solve"], title: '抢着做饭带娃观念冲突', memberType: 'ELD-Y', tags: ['情绪', '家务'], lv: [2, 4], stdH: 10, stdE: 7,
    boost: { reason: 1.3, empathy: 1.2 }, desc: '老人坚持“我们当年都这么带”，和你的育儿方式正面冲突。' },
  { id: 'eldy_egg', plan: ["listen","reason","gift"], title: '保健品讲座领鸡蛋', memberType: 'ELD-Y', tags: ['金钱', '荒诞'], lv: [2, 4], stdH: 10, stdE: 6,
    boost: { reason: 1.3, humor: 1.3 }, desc: '爸妈兴冲冲拎回三盒“量子磁疗蛋”，说讲座老师讲了，能治百病。' },

  /* ---------- ELD-O 老人 70 后 ---------- */
  { id: 'eldo_nightlight', plan: ["listen","solve","prep"], title: '起夜开灯晃醒全家', memberType: 'ELD-O', tags: ['起夜', '睡眠'], lv: [2, 4], stdH: 8, stdE: 6,
    boost: { empathy: 1.2 }, desc: '凌晨两点，主卧灯“啪”地亮了，全家人同时睁眼。' },
  { id: 'eldo_pills', plan: ["listen","reason","er"], title: '忘吃药 / 重复吃药', memberType: 'ELD-O', tags: ['健康'], lv: [3, 5], stdH: 10, stdE: 6,
    boost: { reason: 1.3 }, desc: '奶奶盯着药盒发愁：“我到底吃没吃过？”然后又倒出一把。' },
  { id: 'eldo_fall', plan: ["er","allnight","solve"], title: '浴室防跌倒', memberType: 'ELD-O', tags: ['健康'], lv: [4, 6], stdH: 12, stdE: 8,
    boost: { diy: 1.2 }, desc: '浴室传来“咚”的一声，老人扶着墙说没事——但地砖上全是水。' },

  /* ---------- KID-B 婴儿 ---------- */
  { id: 'kidb_cry', plan: ["listen","solve","humor"], title: '夜啼不睡', memberType: 'KID-B', tags: ['情绪', '睡眠'], lv: [1, 4], stdH: 8, stdE: 6,
    boost: { empathy: 1.3 }, desc: '凌晨一点，婴儿的哭声准时响起，像定了闹钟。' },
  { id: 'kidb_diaper', plan: ["solve","chores","gift"], title: '换尿布', memberType: 'KID-B', tags: ['家务'], lv: [1, 3], stdH: 8, stdE: 5,
    boost: { diy: 1.2 }, desc: '纸尿裤又满了，小祖宗正蹬着腿抗议。' },
  { id: 'kidb_fever', plan: ["er","allnight","listen"], title: '半夜发烧 38.5℃', memberType: 'KID-B', tags: ['健康'], lv: [3, 5], stdH: 12, stdE: 8,
    boost: { er: 1.3, empathy: 1.2 }, desc: '体温计亮起 38.5℃，孩子脸红扑扑的。' },

  /* ---------- KID-C 儿童 ---------- */
  { id: 'kidc_homework', plan: ["listen","reason","gift"], title: '作业本被狗叼走', memberType: 'KID-C', tags: ['学习', '荒诞'], lv: [2, 4], stdH: 10, stdE: 7,
    boost: { diy: 1.2 }, chainTo: 'kidc_group', desc: '儿子说作业本被狗叼走了——你看着狗窝里那团纸，一时不知该信谁。' },
  { id: 'kidc_group', plan: ["listen","reason","gift","solve"], title: '家长群 @所有人', memberType: 'KID-C', tags: ['学习', '社交'], lv: [3, 5], stdH: 12, stdE: 8,
    boost: { reason: 1.3, empathy: 1.2 }, chainOnly: true, desc: '19:02，家长群弹出一条 @所有人：“今天有 3 位同学作业未交，请家长私聊我。”' },
  { id: 'kidc_uniform', plan: ["listen","solve","prep"], title: '校服失踪', memberType: 'KID-C', tags: ['学习', '物理'], lv: [2, 4], stdH: 8, stdE: 6,
    boost: { diy: 1.2 }, desc: '明早七点要穿校服，现在整套校服人间蒸发。' },

  /* ---------- KID-T 青少年 ---------- */
  { id: 'kidt_phone', plan: ["listen","reason","gift"], title: '被窝里熬夜玩手机', memberType: 'KID-T', tags: ['情绪', '学习'], lv: [2, 5], stdH: 10, stdE: 8,
    boost: { reason: 1.2, empathy: 1.2 }, desc: '凌晨，被窝里透出幽幽蓝光，还传来压低的笑声。' },
  { id: 'kidt_coldwar', plan: ["listen","reason","gift","solve"], title: '关门冷战', memberType: 'KID-T', tags: ['情绪'], lv: [3, 5], stdH: 12, stdE: 8,
    boost: { empathy: 1.3 }, desc: '“砰”的一声，房门在他身后关上，还上了锁。' },
  { id: 'kidt_exam', plan: ["listen","reason","humor"], title: '月考排名滑坡', memberType: 'KID-T', tags: ['学习', '情绪'], lv: [2, 4], stdH: 10, stdE: 7,
    boost: { reason: 1.2, empathy: 1.2 }, desc: '月考成绩发下来了，孩子把卷子反扣在桌上，一言不发。' },

  /* ---------- PET-CAT ---------- */
  { id: 'cat_zoomies', plan: ["solve","humor","chores"], title: '凌晨跑酷', memberType: 'PET-CAT', tags: ['宠物', '睡眠'], lv: [1, 3], stdH: 6, stdE: 4,
    boost: { humor: 1.5 }, desc: '凌晨三点，猫在走廊里开始百米冲刺，还带急转弯。' },
  { id: 'cat_hairball', plan: ["chores","solve"], title: '吐毛球', memberType: 'PET-CAT', tags: ['宠物', '脏乱'], lv: [1, 3], stdH: 6, stdE: 4,
    boost: { chores: 1.3 }, desc: '地毯上多了一团毛球，猫一脸无辜地看着你。' },
  { id: 'cat_knock', plan: ["chores","solve","gift"], title: '打翻水杯', memberType: 'PET-CAT', tags: ['宠物', '脏乱'], lv: [1, 3], stdH: 6, stdE: 4,
    boost: { chores: 1.2 }, desc: '猫爪一挥，水杯在键盘旁完美翻倒。' },

  /* ---------- PET-DOG ---------- */
  { id: 'dog_chew', plan: ["solve","chores","reason"], title: '拆家', memberType: 'PET-DOG', tags: ['宠物', '脏乱'], lv: [2, 4], stdH: 10, stdE: 6,
    boost: { diy: 1.2 }, desc: '拖鞋、沙发角和半个遥控器，都整齐地摆在狗窝门口。' },
  { id: 'dog_bark', plan: ["listen","humor","chores"], title: '吠叫扰邻', memberType: 'PET-DOG', tags: ['宠物', '噪音'], lv: [2, 4], stdH: 8, stdE: 6,
    boost: { humor: 1.3 }, desc: '门外一有脚步声，狗就条件反射地开始独唱。' },
  { id: 'dog_walk', plan: ["solve","chores"], title: '吵着要遛', memberType: 'PET-DOG', tags: ['宠物', '家务'], lv: [1, 3], stdH: 6, stdE: 5,
    boost: { diy: 1.2 }, desc: '狗叼着牵引绳蹲在门口，尾巴快摇成螺旋桨。' },

  /* ---------- PET-GPIG 荷兰猪 ---------- */
  { id: 'gpig_chew', plan: ["chores","solve","prep"], title: '啃纸箱 / 电线', memberType: 'PET-GPIG', tags: ['宠物', '脏乱'], lv: [1, 3], stdH: 6, stdE: 5,
    boost: { chores: 1.3 }, desc: '纸箱又被啃出一个圆洞，电线也有点危险。' },
  { id: 'gpig_escape', plan: ["solve","humor","chores"], title: '越狱', memberType: 'PET-GPIG', tags: ['宠物', '荒诞'], lv: [1, 3], stdH: 6, stdE: 5,
    boost: { humor: 1.5 }, desc: '荷兰猪把笼门顶开，在客厅里开始了越狱行动。' },
  { id: 'gpig_noise', plan: ["solve","chores"], title: '半夜吱吱叫', memberType: 'PET-GPIG', tags: ['宠物', '睡眠'], lv: [1, 2], stdH: 5, stdE: 4,
    boost: { empathy: 1.2 }, desc: '笼子里传来一阵急促的“吱吱”声，看样子是饿了。' },

  /* ---------- PET-BIRD 鹦鹉 ---------- */
  { id: 'bird_talk', plan: ["listen","humor","prep"], title: '学舌爆雷', memberType: 'PET-BIRD', tags: ['宠物', '荒诞'], lv: [1, 4], stdH: 8, stdE: 5,
    boost: { humor: 1.5 }, desc: '鹦鹉突然把你昨天吐槽老板的话，当着全家的面复读了一遍。' },
  { id: 'bird_fly', plan: ["solve","chores"], title: '乱飞撞窗', memberType: 'PET-BIRD', tags: ['宠物', '物理'], lv: [2, 4], stdH: 8, stdE: 5,
    boost: { diy: 1.2 }, desc: '鹦鹉不肯回笼，在客厅里横冲直撞，“咚”地撞上了窗户。' },
  { id: 'bird_cage', plan: ["listen","humor","prep"], title: '不肯进笼', memberType: 'PET-BIRD', tags: ['宠物', '情绪'], lv: [1, 3], stdH: 6, stdE: 5,
    boost: { empathy: 1.2 }, desc: '到了睡觉时间，鹦鹉站在吊灯上，怎么叫都不下来。' },

  /* ---------- PET-FISH 金鱼 ---------- */
  { id: 'fish_water', plan: ["solve","chores"], title: '换水', memberType: 'PET-FISH', tags: ['宠物', '家务'], lv: [1, 2], stdH: 5, stdE: 4,
    boost: { diy: 1.2 }, desc: '鱼缸水有些浑了，金鱼游得有气无力。' },
  { id: 'fish_temp', plan: ["solve","prep","reason"], title: '水温 / 缺氧', memberType: 'PET-FISH', tags: ['宠物', '突发'], lv: [2, 4], stdH: 6, stdE: 4,
    boost: { reason: 1.2 }, desc: '金鱼全浮在水面喘气——水温太高，氧气不够了。' },
  { id: 'fish_leak', plan: ["solve","chores","gift"], title: '鱼缸漏水', memberType: 'PET-FISH', tags: ['宠物', '房屋'], lv: [3, 5], stdH: 10, stdE: 6,
    boost: { diy: 1.2 }, desc: '鱼缸底渗出水来，地板已经湿了一圈。' },

  /* ---------- 房屋事件 8 ---------- */
  { id: 'house_pipe', plan: ["solve","gift","chores"], title: '水管爆了', house: true, tags: ['房屋', '水电'], lv: [4, 6], stdH: 12, stdE: 0,
    boost: { diy: 1.2 }, chainTo: 'chain_downstairs', desc: '厨房水槽下突然“砰”的一声，水柱直奔天花板。' },
  { id: 'house_power', plan: ["solve","prep"], title: '跳闸', house: true, tags: ['房屋', '水电'], lv: [2, 4], stdH: 8, stdE: 0,
    boost: { diy: 1.2 }, desc: '全屋瞬间漆黑——又跳闸了。' },
  { id: 'house_toilet', plan: ["solve","gift","chores"], title: '马桶堵了', house: true, tags: ['房屋', '卫生'], lv: [2, 4], stdH: 8, stdE: 0,
    boost: { diy: 1.2 }, desc: '马桶水位缓缓上升，你感到一阵不祥。' },
  { id: 'house_ac', plan: ["solve","gift","reason"], title: '热水器 / 空调坏了', house: true, tags: ['房屋', '家电'], lv: [3, 5], stdH: 10, stdE: 0,
    boost: { diy: 1.2 }, desc: '热水器发出一声异响，然后彻底沉默。' },
  { id: 'house_wifi', plan: ["solve","reason"], title: 'WiFi 断了', house: true, tags: ['房屋', '网络'], lv: [2, 3], stdH: 6, stdE: 0,
    boost: { diy: 1.2 }, desc: 'WiFi 图标变成了一颗黄叹号，全家同时抬起了头。' },
  { id: 'house_lock', plan: ["solve","gift"], title: '门锁坏了', house: true, tags: ['房屋', '门窗'], lv: [3, 5], stdH: 10, stdE: 0,
    boost: { diy: 1.2 }, desc: '门锁转了半天，钥匙就是拔不出来了。' },
  { id: 'house_pest', plan: ["chores","solve","gift"], title: '蟑螂 / 老鼠出没', house: true, tags: ['房屋', '卫生'], lv: [2, 4], stdH: 8, stdE: 0,
    boost: { chores: 1.2 }, desc: '厨房角落，一只小强和你对视了三秒。' },
  { id: 'house_faucet', plan: ["solve","chores"], title: '忘关水龙头', house: true, tags: ['房屋', '水电'], lv: [1, 3], stdH: 6, stdE: 0,
    boost: { diy: 1.2 }, desc: '阳台传来哗哗水声——水龙头又忘了关。' },

  /* ---------- 离谱事件 6（wild：任何家庭都可能发生；每夜必出 1 件；在场即切高压诡异曲） ---------- */
  { id: 'wild_pillsoup', wild: true, plan: ["solve","er","allnight","listen"], title: '离谱：爷爷把保健品炖成了一锅汤', tags: ['健康', '荒诞'], lv: [5, 7], stdH: 12, stdE: 8,
    boost: { er: 1.2 }, desc: '爷爷把三盒“量子磁疗丸”、两罐蛋白粉和一把枸杞倒进砂锅，说这是祖传大补汤。现在全家舌头麻得像通了电，他自己正对着吊灯打军体拳。' },
  { id: 'wild_robot', wild: true, plan: ["listen","solve","humor","gift"], title: '离谱：扫地机器人吞了作业本，还开始背课文', tags: ['学习', '荒诞'], lv: [5, 7], stdH: 12, stdE: 7,
    boost: { diy: 1.2 }, desc: '扫地机器人把孩子的作业本卷进肚子，卡在客厅中间用电子音循环播放《静夜思》。孩子说正好不用写了，明早老师要验收的是机器人。' },
  { id: 'wild_parrot', wild: true, plan: ["humor","listen","gift","reason"], title: '离谱：鹦鹉半夜在业主群连发 30 条语音', tags: ['社交', '荒诞', '噪音'], lv: [5, 7], stdH: 12, stdE: 8,
    boost: { humor: 1.4 }, desc: '鹦鹉学会了你吐槽物业的那句话，半夜抢过手机在业主群连发 30 条 60 秒语音，最后还 @ 了全体业主和居委会主任。' },
  { id: 'wild_ghost', wild: true, plan: ["listen","solve","humor","prep"], title: '离谱：楼上半夜弹珠声，可楼上没人住', tags: ['噪音', '荒诞', '睡眠'], lv: [5, 7], stdH: 12, stdE: 9,
    boost: { humor: 1.2 }, desc: '凌晨两点，天花板准时响起弹珠落地和桌椅拖动的声音。物业确认楼上已经空置三年——但你家猫已经仰头盯了半小时。' },
  { id: 'wild_catstove', wild: true, plan: ["solve","chores","humor","gift"], title: '离谱：猫开了燃气灶，还给自己煮了包泡面', tags: ['脏乱', '荒诞', '突发'], lv: [5, 7], stdH: 12, stdE: 7,
    boost: { diy: 1.2, humor: 1.2 }, desc: '厨房突然传来水开声：猫踩着灶台旋钮开了火，把整包泡面连包装扔进锅里，正蹲在锅边等面熟。' },
  { id: 'wild_relatives', wild: true, plan: ["listen","humor","reason","gift"], title: '离谱：亲戚群午夜召开批斗大会', tags: ['社交', '情绪', '荒诞'], lv: [5, 7], stdH: 12, stdE: 8,
    boost: { humor: 1.3 }, desc: '七大姑八大姨在亲戚群连发 99+ 条语音，从你的工资盘点到孩子的成绩，最后一致建议你明天辞职回家考编。' },

  /* ---------- 连锁 / 危机 2 ---------- */
  { id: 'chain_downstairs', plan: ["listen","reason","gift"], title: '楼下投诉', house: true, tags: ['房屋', '社交'], lv: [4, 4], stdH: 10, stdE: 0,
    boost: { reason: 1.2 }, chainOnly: true, desc: '楼下邻居来敲门：“你们家是不是漏水了？”' },
  { id: 'chain_crisis', plan: ["listen","reason","gift","solve"], title: '家庭危机', house: true, tags: ['情绪', '危机'], lv: [7, 7], stdH: 15, stdE: 0,
    boost: { empathy: 1.2 }, chainOnly: true, desc: '所有人同时爆发了。今晚，这个家需要你撑住。' }
];

/* 教学夜专用：3 个不同难度 / 不同类型的事件（不进入随机事件池）
   tutStep: 1 = 简单情绪类（1 阶段）；2 = 中等学习/物理类（2 阶段，含花钱）；3 = 离谱事件（3 阶段，高消耗 + 高压诡异曲） */
const TUTORIAL_EVENTS = [
  { id: 'tut_emotion', tutStep: 1, plan: ['listen'], title: '睡前小情绪', tags: ['情绪'], lv: [2, 2], stdH: 8, stdE: 15,
    boost: { empathy: 1.2 }, desc: '夜深了，家里有人翻来覆去睡不着，小声叹着气——不是身体不舒服，是心里憋着点事。' },
  { id: 'tut_missing', tutStep: 2, plan: ['solve', 'gift'], title: '明早要用的东西不见了', tags: ['学习', '物理'], lv: [4, 4], stdH: 10, stdE: 8,
    boost: { diy: 1.2 }, desc: '明早出门要用的东西突然找不到了——柜子翻遍也没有，现买还来得及吗？' },
  { id: 'tut_wild', tutStep: 3, wild: true, plan: ['listen', 'er', 'allnight'], title: '离谱事件：保健品当饭吃', tags: ['健康', '荒诞'], lv: [6, 6], stdH: 12, stdE: 10,
    boost: { er: 1.2, empathy: 1.2 }, desc: '爷爷把三盒“量子磁疗丸”当晚饭吃了，现在正对着吊灯打军体拳，说自己能看见 WiFi 信号——全家的血压跟着一起上来了。' }
];

/* 处置动作（budget > 0 为花费；budget < 0 为收入；sleep 为分钟） */
const ACTIONS = [
  { id: 'empathy', role: 'listen', name: '共情倾听', emoji: '👂', sleep: 20, budget: 0, dH: 8, dB: -3, dE: 15, kind: 'event', tip: '多花点时间听对方说；当家主母使用时效果 +20%' },
  { id: 'diy', role: 'solve', name: '亲自下场', emoji: '🛠️', sleep: 30, budget: 12, dH: 12, dB: 8, dE: 8, kind: 'event', tip: '卷起袖子亲自上手（材料费 ¥12）；一家主君睡眠 −10 min、效果 +20%' },
  { id: 'humor', role: 'humor', name: '幽默化解', emoji: '😄', sleep: 15, budget: 0, dH: 5, dB: -2, dE: 5, kind: 'event', tip: '用玩笑缓和一下气氛' },
  { id: 'reason', role: 'reason', name: '共情 + 讲道理', emoji: '💬', sleep: 20, budget: 0, dH: 8, dB: 3, dE: 8, kind: 'event', tip: '把事情摊开来讲道理' },
  { id: 'scold', role: 'scold', name: '直接批评', emoji: '💢', sleep: 15, budget: 0, dH: -6, dB: 5, dE: -12, kind: 'event', tip: '语气很重，可能会伤到对方' },
  { id: 'money', role: 'gift', name: '花钱摆平', emoji: '💸', sleep: 15, budget: 55, dH: 6, dB: -2, dE: 5, kind: 'event', tip: '花 ¥55 解决；同夜第 2 次起收益减半' },
  { id: 'help', role: 'help', name: '请外援', emoji: '🤝', sleep: 25, budget: 40, dH: 8, dB: -5, dE: 5, kind: 'event', perNight: 1, tip: '花 ¥40 请人搭把手；每夜限 1 次' },
  { id: 'ignore', role: 'ignore', name: '冷处理', emoji: '🙈', sleep: 0, budget: 0, dH: -4, dB: 3, dE: -8, kind: 'event', tip: '先放着不管；有一定概率自己消失' },
  { id: 'er', role: 'er', name: '送医 / 夜间急诊', emoji: '🚑', sleep: 90, budget: 120, dH: 15, dB: 8, dE: 10, kind: 'event', healthOnly: true, tip: '送医院 / 夜间急诊 ¥120；很花时间与预算，可透支 50 元一次' },
  { id: 'prep', role: 'prep', name: '提前备书包', emoji: '🎒', sleep: 20, budget: 8, dH: 4, dB: 0, dE: 4, kind: 'event', tip: '提前把东西准备齐全（¥8）' },
  { id: 'chores', role: 'chores', name: '一起做家务', emoji: '🧹', sleep: 20, budget: 0, dH: 8, dB: 2, dE: 4, kind: 'event', tip: '动手把残局收拾干净' },
  { id: 'allnight', role: 'allnight', name: '通宵陪护', emoji: '🕯️', sleep: 120, budget: 0, dH: 20, dB: 5, dE: 20, kind: 'event', allnightOnly: true, tip: '通宵守着对方；非常消耗睡眠' },
  { id: 'breathe', name: '深呼吸', emoji: '😮‍💨', sleep: 15, budget: 0, dH: 0, dB: -10, dE: 0, kind: 'utility', perWave: 1, noClose: true, tip: '不关闭事件，每 90 分钟可用 1 次' },
  { id: 'overtime', name: '熬夜加班', emoji: '🌙', sleep: 60, budget: -60, dH: -2, dB: 5, dE: 0, kind: 'utility', perNight: 1, noClose: true, tip: '用睡眠换 +60 元预算，每夜 1 次' }
];

/* 时令词缀（Demo 简化：10 夜循环） */
const SEASONAL_CYCLE = [
  { nights: [1, 2],  id: 'none',   name: '平常夜', emoji: '🌱', desc: '没有时令词缀，平稳的一夜。' },
  { nights: [3, 4],  id: 'cnyd',   name: '过年',   emoji: '🧨', desc: '小孩 / 青少年不肯睡，儿童 / 青少年事件 Lv +1。' },
  { nights: [5],     id: 'school', name: '开学季', emoji: '📚', desc: '作业 / 校服 / 早起事件扎堆，学习类事件 Lv +1。' },
  { nights: [6],     id: 'season', name: '换季',   emoji: '🍂', desc: '老人 / 婴儿容易不舒服，健康类事件 Lv +1。' },
  { nights: [7, 8, 9, 10], id: 'summer', name: '暑假', emoji: '☀️', desc: '孩子全天在家——若家有儿童 / 青少年，每夜额外 +1 张该类事件。' }
];

/* 事件词缀 */
const AFFIXES = {
  cold_wave:   { id: 'cold_wave',   name: '寒潮',       emoji: '🥶', type: '负面', desc: '健康类事件被抽中的权重 ×2。', weightBoost: { '健康': 2 } },
  overtime:    { id: 'overtime',    name: '公司加班周', emoji: '🏢', type: '混合', desc: '初始睡眠 −30 min；当夜收益 ×1.15。', sleepMod: -30, incomeMult: 1.15 },
  payday:      { id: 'payday',      name: '工资日前夜', emoji: '💸', type: '混合', desc: '初始预算 −50 元；当夜收益 ×1.20。', budgetMod: -50, incomeMult: 1.20 },
  bonus:       { id: 'bonus',       name: '公司发了奖金', emoji: '🧧', type: '正面', desc: '初始预算 +50 元。', budgetMod: 50 },
  double_work: { id: 'double_work', name: '双职工赶工', emoji: '⏰', type: '混合', desc: '初始预算 +60 元；初始血压 +10（起始 90 → 100）。', budgetMod: 60, bMod: 10 },
  neighbor:    { id: 'neighbor',    name: '邻居装修',   emoji: '🔨', type: '负面', desc: '噪音类事件 Lv +1。', noiseLv: 1 },
  partner_trip:{ id: 'partner_trip',name: '伴侣出差',   emoji: '✈️', type: '负面', desc: '当夜「伴侣顶班」不可用。', noPartner: true, coupleOnly: true },
  kids_sleep:  { id: 'kids_sleep',  name: '孩子早睡日', emoji: '🌙', type: '正面', desc: '成员初始情绪 +10；当夜事件总数 −1 张。', eMod: 10, fewerEarly: true },
  moon:        { id: 'moon',        name: '月圆夜',     emoji: '🌕', type: '高风险', desc: '当夜所有和谐度变化 ×1.2（正向与负向都放大）。', moon: true },
  community:   { id: 'community',   name: '社区互助日', emoji: '🏘️', type: '正面', desc: '单身专属：1 次免费关闭 Lv≤3 的事件（无符合条件则 +20 min 睡眠）。', singleOnly: true }
};

/* 道具（Demo 体验加速价） */
const ITEMS = [
  { id: 'nightlight', name: '小夜灯',       emoji: '🌙', price: 60,  desc: '起夜相关事件 Lv −1。' },
  { id: 'earplug',    name: '耳塞',         emoji: '🎧', price: 70,  desc: '噪音类事件 Lv −1。' },
  { id: 'book',       name: '辅导书',       emoji: '📘', price: 90,  desc: '学习类事件的动作睡眠 −15 min（最低 5）。' },
  { id: 'pillow',     name: '助眠枕',       emoji: '🛏️', price: 100, desc: '睡眠上限 +60 min。' },
  { id: 'aircleaner', name: '空气净化器',   emoji: '💨', price: 200, desc: '健康类事件 Lv −1。' },
  { id: 'dishwasher', name: '洗碗机',       emoji: '🧼', price: 350, desc: '家务 / 脏乱类事件的处置动作睡眠 −50%。' }
];

/* 家装改造（一次购买永久生效） */
const RENOS = [
  { id: 'curtain', name: '主卧 · 遮光窗帘', emoji: '🪟', price: 150, desc: '睡眠上限 +20 min。' },
  { id: 'storage', name: '客厅 · 收纳墙',   emoji: '🗄️', price: 200, desc: '家务类动作睡眠额外 −20%。' },
  { id: 'sealwin', name: '阳台 · 封窗',     emoji: '🪟', price: 220, desc: '噪音类事件 Lv −1。' },
  { id: 'wifi',    name: '全屋网络升级',    emoji: '📶', price: 200, desc: 'WiFi 断网类事件 Lv −1。' }
];

/* 大件（Demo 体验加速价） */
const BIGS = [
  { id: 'twoRoom', name: '换两居', emoji: '🏠', price: 2500, desc: '5→6 格：解锁第 6 个房间；预算 160→180、收益 ×1.10、携带槽 2→3；之后事件复杂度继续上升。' },
  { id: 'twoRoomBig', name: '两居 · 大', emoji: '🏡', price: 3200, desc: '6→7 格：解锁书房（学习 / 情绪事件 Lv −1）；预算 200、收益 ×1.15；事件额外多 1 步。' },
  { id: 'threeRoom', name: '三居室', emoji: '🏘️', price: 4200, desc: '7→8 格：解锁客房（每夜预算 +10）；预算 220、收益 ×1.20、携带槽 4；事件最多 4 步。' }
];

/* 睡眠评分系数阈值配表（夜末剩余睡眠 S 分钟）：S ≥ 300 → ×1.00；240 ≤ S < 300 → ×0.85；S < 240 → ×0.70 */
const SLEEP_COEF_CONFIG = { full: 300, mid: 240, fullMul: 1.00, midMul: 0.85, lowMul: 0.70 };

/* 评分 / 收益常量 */
const GRADE_TABLE = {
  S: { min: 90, pay: 600, label: '幸福的一天' },
  A: { min: 80, pay: 450, label: '稳定过关' },
  B: { min: 65, pay: 320, label: '勉强及格' },
  C: { min: 50, pay: 180, label: '失控边缘' },
  D: { min: 0,  pay: 80,  label: '鸡飞狗跳' }
};
const DIARY = {
  S: ['全家安睡的一夜。孩子没闹，狗没叫，连水管都很争气。', '你把每一分钟都花在了刀刃上——今晚，这个家被你稳稳接住。'],
  A: ['有点累，但家还在。明天，继续。', '兵荒马乱被你按住了，夜里只剩冰箱的嗡嗡声。'],
  B: ['兵荒马乱的一夜。你保住了最要紧的那几件事。', '有些事没来得及做，但灯还亮着，人也都在。'],
  C: ['客厅的灯还亮着。你坐在沙发上，听见冰箱嗡嗡响。', '今晚有点失控，但天总会亮的。'],
  D: ['家里乱成了一锅粥，但天还是亮了。', '这一夜几乎没顾上什么，明天争取把场面找回来。']
};

/* ================= 音乐切换规则配表（数组顺序 + priority 从小到大，先命中先生效） ================= */
const MUSIC_RULES = [
  { id: 'M09', priority: 0,  screen: 'hospital',    label: '住院结算',       track: 'hot',     cond: 'always',        condDesc: 'screen = hospital（血压 ≥150 爆炸住院重开）',                     desc: '血压爆炸 → 住院半个月 / 游戏结束画面，播高压诡异曲余音' },
  { id: 'M01', priority: 1,  screen: 'settle',      label: '天亮结算',       track: 'morning', cond: 'always',        condDesc: 'screen = settle',                                                desc: '天亮了结算画面固定播「天亮小曲」' },
  { id: 'M02', priority: 1,  screen: 'shop',        label: '商店',           track: 'morning', cond: 'always',        condDesc: 'screen = shop',                                                  desc: '商店固定播「天亮小曲」' },
  { id: 'M03', priority: 2,  screen: 'title/setup', label: '标题 / 开局',    track: 'night',   cond: 'always',        condDesc: 'screen = title 或 setup',                                       desc: '标题与开局向导播「夜班小曲」' },
  { id: 'M04', priority: 10, screen: 'night',       label: '夜班 · 离谱事件在场', track: 'hot', cond: 'active_wild', condDesc: '存在 status=active 且 def.wild=true 的离谱事件',              desc: '扎啤核心体验：离谱事件来袭 → 高压诡异曲；处理完/关闭后按后续规则回落（前 3 夜必触发）' },
  { id: 'M05', priority: 20, screen: 'night',       label: '夜班 · 血压三档', track: 'hot',    cond: 'bp_danger',     condDesc: '家长血压 B ≥ 130（三档 130–150，濒临爆炸）',                      desc: '血压进入三档危险区 → 高压诡异曲；到 150 直接爆炸住院重开' },
  { id: 'M06', priority: 30, screen: 'night',       label: '夜班 · 家庭难度脸', track: 'hot',  cond: 'family_insane', condDesc: 'overallFaceStage(H) ≥ 4（H ≤ −30，难度脸 INSANE / DEMON）',    desc: '家庭难度脸变凶 → 高压诡异曲' },
  { id: 'M07', priority: 40, screen: 'night',       label: '夜班 · 成员暴走', track: 'hot',    cond: 'member_demon',  condDesc: '任一成员 memberFaceStage(E) = 4（E < 10，难度脸 DEMON）',      desc: '有人情绪彻底暴走 → 高压诡异曲' },
  { id: 'M08', priority: 99, screen: 'night',       label: '夜班 · 默认',    track: 'night',   cond: 'night_default', condDesc: '以上均未命中',                                                  desc: '平时夜班播「夜班小曲」（简单、轻声、不抢戏）' }
];

/* 离谱事件曲线配表：前 3 夜必出；之后每夜也保底 1 件，Lv 随夜次爬升 */
const WILD_CONFIG = {
  tutorialLv: 6,                                   // 第 1 夜教学压轴离谱事件 Lv
  lvBands: [[2, 5], [3, 6], [4, 6], [5, 6], [6, 7], [8, 7], [999, 8]], // [夜次上限, 离谱事件 Lv]
  guaranteedPerNight: 1,                           // 每夜保底离谱事件数（非教学夜）
  slotRatio: 0.55                                  // 插入位置：约在夜程 55% 处（中后段压轴）
};

/* ================= 血压配表（唯一重开红线） =================
   正常 80–120；每夜起始 90（+词缀/疲劳修正）；
   一档 90–110 / 二档 110–130 / 三档 130–150 / ≥150 血压爆炸 → 住院半个月 → 结束游戏，必须重开。
   显示进度条按 0–150 刻度绘制（填满 = 150 爆炸）。 */
const BP_CONFIG = {
  min: 80,            // 正常下限（也是游戏内下限，降压最低到 80）
  start: 90,          // 每夜起始血压
  normalMin: 80,
  normalMax: 120,     // 正常范围 80–120
  max: 150,           // 爆炸阈值：≥150 立即住院结束游戏
  startCap: 145,      // 开局修正确保不会一开局就爆炸
  barMax: 150,        // 进度条刻度 0–150
  tiers: [
    { idx: 1, key: 't1', name: '一档', range: '90–110', min: 0,   max: 110, color: '#34e08a', label: '正常', desc: '正常范围（80–120），稳住就行' },
    { idx: 2, key: 't2', name: '二档', range: '110–130', min: 110, max: 130, color: '#ffd43b', label: '偏高', desc: '偏高警戒：血压分开始下降' },
    { idx: 3, key: 't3', name: '三档', range: '130–150', min: 130, max: 150, color: '#ff5566', label: '危险', desc: '三档危险：配乐切高压诡异曲，逼近 150 爆炸红线' },
    { idx: 4, key: 't4', name: '爆炸', range: '≥150',    min: 150, max: 9999, color: '#ff2d55', label: '住院重开', desc: '血压爆炸 → 住院半个月 → 结束游戏，清空进度从头再来' }
  ]
};
