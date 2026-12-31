/* 扎啤家庭 · 正式版扩展内容库（纯数据）
   70 款扩展事件（总池 100：常规 88 + 离谱 12）、20 件扩展家具（总家具 44）、
   6 功能道具 + 4 家装 + 4 大件 = 58 件商店道具、20 项成就、设置默认值。 */

const ev = (id, title, icon, use, baseLv, member, actor, anchor, tags, plan, short, extra = {}) => ({
  id, title, icon, use, baseLv, wild: false, member, actor, anchor, anchorAlt: extra.anchorAlt || null,
  tags, plan, short, wildText: null, prop: extra.prop || (use === 'kitchen' ? 'cold' : use === 'master' ? 'dim' : null),
  ...extra,
});

/* ---------------- 64 款常规事件 ---------------- */
const NORMAL_LIST = [
  // ===== 成员事件 40 =====
  ev('ex_parent_meeting', '明早八点的会还没准备', '💼', 'master', 4, 'parent', null, 'bedDouble', ['night', 'emotion', 'work'], ['listen', 'prep'], '你盯着天花板，脑子里把明早的汇报过了一遍又一遍，越躺越清醒。'),
  ev('ex_parent_phone', '家长群凌晨还在响', '📱', 'living', 3, 'parent', null, 'sofa', ['living', 'noise', 'emotion'], ['listen', 'chores'], '家长群一条接一条跳出「收到请回复」，每一条都像在点名你。'),
  ev('ex_parent_laundry', '阳台的衣服还没收', '🧺', 'balcony', 3, 'parent', null, 'washer', ['chores', 'dirt'], ['chores', 'solve'], '天气预报说三点有雨，阳台上还挂着一家人的衣服，在夜风里整整齐齐地晃。', { anchorAlt: 'heater' }),
  ev('ex_partner_cook', '伴侣半夜在厨房切菜', '🔪', 'kitchen', 4, 'partner', 'partner', 'dining', ['kitchen', 'food', 'emotion'], ['listen', 'chores'], '厨房传来规律的切菜声，伴侣背对着你，菜板上堆着一座切得一模一样大小的土豆山。'),
  ev('ex_partner_mail', '伴侣在等一封不会来的邮件', '📮', 'living', 4, 'partner', 'partner', 'sofa', ['living', 'emotion', 'night'], ['listen', 'prep'], '伴侣把手机屏幕朝下扣在膝盖上，每隔十秒翻过来看一眼，再扣回去。'),
  ev('ex_partner_snore', '伴侣的呼噜像在数拍子', '😴', 'master', 3, 'partner', 'partner', 'bedDouble', ['night', 'noise'], ['listen', 'solve'], '呼噜声每四拍停一下，停的那一拍长得像是有人在等下一句。'),
  ev('ex_elder_tea', '奶奶半夜烧水泡茶', '🍵', 'kitchen', 3, 'elder', 'elder', 'stove', ['kitchen', 'health', 'night'], ['listen', 'prep'], '灶上的水壶咕嘟作响，奶奶坐在餐桌边摆了两只茶杯，另一只正对着空椅子。'),
  ev('ex_elder_photo', '奶奶对着旧相册说话', '📷', 'living', 4, 'elder', 'elder', 'sofa', ['living', 'emotion'], ['listen', 'chores'], '奶奶翻着旧相册，指着一张黑白照片小声念叨：「你今晚也回来了啊。」'),
  ev('ex_elder_window', '奶奶说窗外有人招手', '🪟', 'master', 5, 'elder', 'elder', 'nightstand', ['night', 'emotion', 'health'], ['listen', 'solve'], '奶奶站在窗边朝外挥手，可窗外只有黑漆漆的夜和玻璃上你们家的倒影。'),
  ev('ex_elderY_radio', '爷爷的收音机自己换台', '📻', 'living', 4, 'elderY', 'elderY', 'tv', ['living', 'noise'], ['listen', 'prep'], '收音机在戏曲和杂音之间来回跳，爷爷跟着哼，调子却始终不在一个频道上。'),
  ev('ex_elderY_milk', '爷爷热了三遍牛奶', '🥛', 'kitchen', 3, 'elderY', 'elderY', 'dining', ['kitchen', 'food', 'health'], ['listen', 'chores'], '爷爷把同一杯牛奶放进微波炉又拿出来，坚持说「还没热透」。'),
  ev('ex_elderY_badge', '爷爷别上了旧徽章', '🎖️', 'living', 4, 'elderY', 'elderY', 'sofa', ['living', 'emotion'], ['listen', 'prep'], '爷爷在睡衣上别了一枚旧徽章，站得笔直，像在等一个迟到很久的集合号。'),
  ev('ex_baby_monitor', '婴儿监视器里多了一阵呼吸', '🍼', 'master', 5, 'baby', null, 'bedDouble', ['night', 'health', 'emotion'], ['listen', 'prep'], '监视器里传来第三个孩子的呼吸声，均匀、稳定，比床上那两个都慢半拍。'),
  ev('ex_baby_bottle', '奶瓶自己滚到了门口', '🥛', 'kitchen', 3, 'baby', null, 'dining', ['kitchen', 'food', 'chores'], ['chores', 'solve'], '空奶瓶从餐桌滚到厨房门口，停了一下，又往前滚了半圈。'),
  ev('ex_baby_smile', '婴儿在黑暗里冲你笑', '👶', 'master', 4, 'baby', 'baby', 'bedDouble', ['night', 'emotion'], ['listen', 'prep'], '婴儿睁着眼，不哭也不闹，嘴角一点点咧到耳根，直直看着你。'),
  ev('ex_baby_toy', '婴儿盯着天花板笑', '🎠', 'master', 3, 'baby', 'baby', 'bedDouble', ['night', 'emotion'], ['listen', 'prep'], '天花板上什么也没有，婴儿却笑出了声，还伸出小手要抱。'),
  ev('ex_child_ink', '孩子的校服沾了墨水', '🖋️', 'second', 3, 'child', 'child', 'childDesk', ['study', 'chores', 'emotion'], ['chores', 'prep'], '校服袖口一片墨迹，形状像一只摊开的手掌。'),
  ev('ex_child_diary', '孩子的日记本自己翻页', '📔', 'second', 4, 'child', 'child', 'childDesk', ['study', 'emotion'], ['listen', 'prep'], '日记本摊在书桌上，纸页被不存在的风吹得一页页翻过，最后停在一张全家福上。'),
  ev('ex_child_cough', '孩子咳了三声就不动了', '🤧', 'second', 4, 'child', 'child', 'childBed', ['health', 'night'], ['listen', 'solve'], '孩子咳了三声，第三声拖得很长，之后安静得连被子都没再动一下。'),
  ev('ex_child_draw', '孩子画了一张没有脸的爸爸', '🎨', 'living', 3, 'child', 'child', 'sofa', ['living', 'emotion', 'study'], ['listen', 'prep'], '画上全家人都笑着，只有站在最后的大人脸上，空白得干干净净。'),
  ev('ex_child_alarm', '孩子的闹钟定在 02:00', '⏰', 'second', 3, 'child', 'child', 'childBed', ['night', 'noise', 'emotion'], ['listen', 'prep'], '闹钟明明设的是六点半，屏幕却亮着 02:00，秒针一动不动。'),
  ev('ex_child_bedfoot', '孩子说床底下有人', '🛏️', 'second', 4, 'child', 'child', 'childBed', ['night', 'emotion'], ['listen', 'solve'], '孩子缩在床头，手指死死指着床底：「他刚才还在学你呼吸。」'),
  ev('ex_teen_music', '大宝耳机里漏出的怪声', '🎧', 'second', 4, 'teen', 'teen', 'childBed', ['night', 'noise', 'emotion'], ['listen', 'prep'], '耳机里漏出的不是歌，是一段反复念名字的录音，念到「爸爸」时停了一下。'),
  ev('ex_teen_cold', '大宝把房门反锁了', '🚪', 'second', 4, 'teen', 'teen', 'childDesk', ['emotion', 'night'], ['listen', 'chores'], '门从里面反锁，门缝底下塞着一张纸条：「今晚别叫我。」'),
  ev('ex_teen_mirror', '大宝对着黑屏照镜子', '🪞', 'second', 3, 'teen', 'teen', 'childDesk', ['night', 'emotion'], ['listen', 'prep'], '大宝对着熄屏的手机整理头发，屏幕里映出的那张脸，比他慢了半秒才歪头。'),
  ev('ex_teen_hungry', '大宝在厨房煮泡面', '🍜', 'kitchen', 4, 'teen', 'teen', 'stove', ['kitchen', 'food', 'noise'], ['chores', 'listen'], '锅里的泡面已经坨成一团，大宝还举着筷子，目不转睛盯着翻滚的气泡。'),
  ev('ex_teen_homework', '大宝的作业本一片空白', '📓', 'second', 3, 'teen', 'teen', 'childDesk', ['study', 'emotion'], ['listen', 'prep'], '练习册摊开着，明明写满过，此刻却只剩纸面上浅浅的压痕。'),
  ev('ex_dog_bark', '柴犬对着空玄关低吼', '🐕', 'living', 3, 'dog', 'dog', 'sofa', ['living', 'pet', 'noise'], ['solve', 'listen'], '柴犬尾巴夹紧，冲着一无所有的门口低吼，喉咙里的声音像在模仿谁说话。'),
  ev('ex_dog_stare', '柴犬叼着你的拖鞋', '🩴', 'living', 3, 'dog', 'dog', 'sofa', ['living', 'pet', 'chores'], ['chores', 'solve'], '柴犬叼着你的拖鞋坐在走廊中间，一动不动地看你，嘴角像在往上提。'),
  ev('ex_dog_garden', '柴犬疯狂挠阳台门', '🚪', 'living', 4, 'dog', 'dog', 'sofa', ['living', 'pet', 'noise'], ['solve', 'chores'], '柴犬用爪子一遍遍刮着阳台门，节奏均匀得像有人在给它打拍子。'),
  ev('ex_dog_howl', '柴犬跟着远处的狗一起嚎', '🌙', 'living', 3, 'dog', 'dog', 'sofa', ['living', 'pet', 'noise'], ['listen', 'solve'], '远处的狗叫一声，柴犬就跟着嚎一声，时间卡得刚刚好。'),
  ev('ex_cat_glass', '黑猫盯着鱼缸一动不动', '🐈‍⬛', 'living', 3, 'cat', 'cat', 'sofa', ['living', 'pet'], ['solve', 'listen'], '黑猫端坐在鱼缸前，眼睛一眨不眨，缸里的金鱼也停着，像两块互相凝视的玻璃。'),
  ev('ex_cat_door', '黑猫挠门要进主卧', '🐾', 'master', 3, 'cat', 'cat', 'bedDouble', ['night', 'pet', 'noise'], ['solve', 'chores'], '门外的挠门声停了三秒，又换成三下很轻的敲门声。'),
  ev('ex_cat_dark', '黑猫坐在冰箱顶上', '🐈‍⬛', 'kitchen', 3, 'cat', 'cat', 'fridge', ['kitchen', 'pet'], ['solve', 'listen'], '黑猫蹲在冰箱顶一动不动，只有两只眼睛反射着厨房的冷光。'),
  ev('ex_gpig_water', '三只荷兰猪排成一排看你', '🐹', 'second', 3, 'gpig', 'gpig', 'childBed', ['pet', 'emotion'], ['chores', 'listen'], '三只荷兰猪肩并肩站在笼口，连转头的角度都一模一样，齐刷刷望着你。'),
  ev('ex_gpig_night', '荷兰猪整齐地磨牙', '🐹', 'second', 3, 'gpig', 'gpig', 'childDesk', ['pet', 'noise'], ['solve', 'chores'], '三只荷兰猪同时磨牙，声音叠成一条细线，像有人在墙里梳头。'),
  ev('ex_parrot_name', '鹦鹉叫出了奶奶的小名', '🦜', 'living', 4, 'parrot', 'parrot', 'tv', ['living', 'pet', 'noise', 'emotion'], ['listen', 'prep'], '鹦鹉歪着头，清清楚楚叫出一个已经很多年没人提过的小名。'),
  ev('ex_parrot_flap', '鹦鹉在客厅低空盘旋', '🦜', 'living', 3, 'parrot', 'parrot', 'sofa', ['living', 'pet', 'noise'], ['solve', 'listen'], '鹦鹉贴着天花板一圈圈盘旋，翅膀扇动的声音却慢得像有人在叹气。'),
  ev('ex_parrot_phone', '鹦鹉模仿电话铃声', '📞', 'living', 4, 'parrot', 'parrot', 'tv', ['living', 'noise', 'pet'], ['listen', 'solve'], '鹦鹉嘴里响起了你家的座机铃声，可座机早就停机了。'),
  ev('ex_parrot_teach', '鹦鹉学会了你没说过的话', '🦜', 'living', 4, 'parrot', 'parrot', 'sofa', ['living', 'noise', 'emotion'], ['listen', 'prep'], '鹦鹉忽然用很低的声音说：「别回头。」那声音和你一模一样。'),
  // ===== 房屋事件 14 =====
  ev('ex_house_pipe', '厨房水管开始渗水', '💧', 'kitchen', 4, null, null, 'stove', ['kitchen', 'house', 'chores', 'health'], ['solve', 'chores'], '水槽下方一滴一滴往外渗水，水洼里映出的天花板比实际低很多。', { house: true }),
  ev('ex_house_tap', '水龙头自己淌水', '🚰', 'kitchen', 3, null, null, 'stove', ['kitchen', 'house', 'chores'], ['chores', 'solve'], '水龙头拧得死死的，出水口却一滴一滴往下滴水，节奏像秒针。', { house: true }),
  ev('ex_house_fuse', '客厅灯自己忽明忽暗', '💡', 'living', 4, null, null, 'tv', ['living', 'house', 'noise'], ['solve', 'chores'], '客厅的灯忽明忽暗，亮的那一下能看见墙上多出一道影子。', { house: true }),
  ev('ex_house_wifi', '家里 WiFi 半夜断了', '📶', 'living', 3, null, null, 'tv', ['living', 'house', 'wifi', 'noise'], ['solve', 'prep'], '全屋 WiFi 一起断线，路由器指示灯却还在一闪一闪。', { house: true }),
  ev('ex_house_socket', '插座里传出细微嗡嗡声', '🔌', 'living', 4, null, null, 'tv', ['living', 'house', 'wifi', 'noise'], ['solve', 'chores'], '墙角的插座发出细细的嗡鸣，凑近听，像有人在里面背电话号码。', { house: true }),
  ev('ex_house_floor', '客厅地板响了一声', '🪵', 'living', 3, null, null, 'sofa', ['living', 'house', 'noise'], ['listen', 'solve'], '没人走动，地板却从客厅中央往门口的方向「咔」了一声。', { house: true }),
  ev('ex_house_drain', '阳台地漏返上冷水', '🌊', 'balcony', 4, null, null, 'heater', ['house', 'health', 'chores'], ['solve', 'chores'], '阳台地漏咕嘟咕嘟冒水，一滩带着腥味的冷水正慢慢流向客厅。', { house: true, anchorAlt: 'washer' }),
  ev('ex_house_mold', '次卧墙角长出黑斑', '🕯️', 'second', 3, null, null, 'childDesk', ['house', 'health', 'emotion'], ['chores', 'solve'], '墙角的水渍一夜之间变成一块人形黑斑，边缘还在往外扩。', { house: true }),
  ev('ex_house_ceiling', '天花板传来弹珠声', '🔮', 'master', 4, null, null, 'bedDouble', ['night', 'house', 'noise'], ['listen', 'solve'], '楼上传来弹珠落地的声音，可你们家已经住顶楼很多年了。', { house: true }),
  ev('ex_house_window', '窗玻璃上出现手印', '🖐️', 'master', 4, null, null, 'bedDouble', ['night', 'house', 'emotion'], ['chores', 'solve'], '主卧窗户内侧多了几个手印，掌心朝外，像有人从屋里想推开窗。', { house: true }),
  ev('ex_house_balcony', '阳台晾衣架自己转', '🧺', 'balcony', 3, null, null, 'washer', ['house', 'chores', 'noise'], ['solve', 'chores'], '没人碰它，晾衣架却缓缓转了一圈，挂着的衣服齐齐转向你。', { house: true, anchorAlt: 'heater' }),
  ev('ex_house_door', '大门锁孔自己转动', '🔐', 'living', 4, null, null, 'photo', ['living', 'house', 'noise'], ['solve', 'listen'], '门锁里传来钥匙转动的金属声，可钥匙一直挂在你身上。', { house: true }),
  ev('ex_house_mirror', '卫生间镜子起了雾', '🌫️', 'balcony', 4, null, null, 'heater', ['house', 'emotion'], ['solve', 'chores'], '没开热水，镜子却起了一层雾，雾上被人画了个歪歪扭扭的笑脸。', { house: true, anchorAlt: 'washer' }),
  ev('ex_house_clock', '挂钟在凌晨停了', '🕰️', 'living', 3, null, null, 'tv', ['living', 'house', 'noise'], ['listen', 'solve'], '挂钟停在了 03:33，秒针还在原地一下一下地抖。', { house: true }),
  // ===== 连锁事件 6 =====
  ev('ex_chain_sick_spread', '孩子发烧后婴儿也跟着热了', '🤒', 'second', 5, 'baby', null, 'childBed', ['chain', 'health', 'night', 'emotion'], ['prepare', 'listen'].map(r => r === 'prepare' ? 'prep' : r), '孩子刚退烧，婴儿的额头也跟着烫了起来，两个体温计同时「滴」了一声。', { house: true, anchorAlt: 'bedDouble' }),
  ev('ex_chain_dog_lamp', '狗撞倒了落地灯', '💥', 'living', 4, 'dog', 'dog', 'sofa', ['chain', 'pet', 'chores', 'noise'], ['solve', 'chores'], '柴犬追着什么撞倒了落地灯，灯罩滚到沙发底下，里面压着一张写满字的纸。', { house: true }),
  ev('ex_chain_water_floor', '水管水漫到了客厅', '🌊', 'living', 5, null, null, 'sofa', ['chain', 'house', 'chores', 'health'], ['chores', 'solve'], '厨房的水一路漫过门槛，客厅地毯吸饱了水，踩上去发出含混的「咕叽」声。', { house: true }),
  ev('ex_chain_cat_parrot', '黑猫放出了鹦鹉', '🐈‍⬛', 'living', 4, 'cat', 'cat', 'catTree', ['chain', 'pet', 'noise'], ['solve', 'listen'], '猫爬上猫爬架顶拱开了鸟笼，鹦鹉落在电视柜上，学着你平时的语气安慰它。', { house: true }),
  ev('ex_chain_teen_baby', '大宝的手机吵醒了二宝', '📱', 'master', 4, 'teen', 'teen', 'bedDouble', ['chain', 'night', 'emotion', 'noise'], ['listen', 'prep'], '大宝的手机在床头震个不停，婴儿睁眼干哭，大宝也一脸烦躁地坐了起来。', { house: true }),
  ev('ex_chain_photo_dog', '柴犬冲着全家福狂叫', '🖼️', 'living', 5, 'dog', 'dog', 'photo', ['chain', 'living', 'pet'], ['listen', 'solve'], '柴犬对着墙上的全家福叫个不停，相框里多出来的那个人，好像动了一下。', { prop: 'photo', wild: false, house: true }),
  // ===== 主线事件 4 =====
  ev('ex_main_lesson', '孩子问你「伪人是什么」', '📚', 'living', 4, 'child', 'child', 'sofa', ['mainline', 'living', 'emotion', 'study'], ['listen', 'prep'], '孩子合上绘本，认真地问：「老师说伪人就是假装成家人的人，那我们家谁是呀？」'),
  ev('ex_main_letter', '信箱里有一封寄给十年后你的信', '✉️', 'living', 4, null, null, 'photo', ['mainline', 'living', 'emotion'], ['listen', 'chores'], '信封上写着「十年后的你收」，邮戳却是今天凌晨。', { house: true, prop: 'dim' }),
  ev('ex_main_bill', '这个月的账单多了一行', '🧾', 'kitchen', 4, null, null, 'dining', ['mainline', 'kitchen', 'emotion'], ['chores', 'solve'], '账单末尾多出一行：「家庭成员：5 人」。你们家户口本上明明只有四口。', { house: true }),
  ev('ex_main_shift', '公司通知明早不用去上班', '📠', 'living', 4, 'parent', null, 'sofa', ['mainline', 'living', 'emotion'], ['listen', 'prep'], '手机弹出公司的停工通知，发件人是「值班室」，落款时间却写着你今晚到家的时刻。'),
  // ===== 更多成员/房屋补充 14 =====
  ev('ex_parent_escape', '你发现自己站在门口穿鞋', '👞', 'living', 5, 'parent', null, 'photo', ['living', 'emotion', 'night'], ['listen', 'solve'], '等你回过神，已经站在入户门口，一只鞋穿好了——你完全不记得自己下过床。'),
  ev('ex_partner_photo', '伴侣擦着那张全家福', '🖼️', 'living', 3, 'partner', 'partner', 'photo', ['living', 'emotion'], ['listen', 'chores'], '伴侣拿着布一遍遍擦相框，玻璃越擦越亮，照片里的人却越来越模糊。'),
  ev('ex_elder_feet', '奶奶半夜在数全家人的鞋', '🥿', 'living', 4, 'elder', 'elder', 'photo', ['living', 'emotion', 'night'], ['listen', 'prep'], '奶奶把玄关的鞋一双双摆齐，嘴里念叨：「一双、两双……怎么多了一双？」'),
  ev('ex_elderY_calendar', '爷爷把日历翻回了上个月', '📅', 'living', 3, 'elderY', 'elderY', 'tv', ['living', 'emotion'], ['listen', 'prep'], '爷爷把挂历翻回上个月，指着其中一个日期说：「今天还没过完呢。」'),
  ev('ex_baby_mirror', '婴儿冲着衣柜笑了', '🪞', 'master', 4, 'baby', 'baby', 'bedDouble', ['night', 'emotion'], ['listen', 'solve'], '婴儿对着衣柜缝笑出了声，衣柜门缝里，好像也有一双眼睛弯了起来。'),
  ev('ex_child_shoes', '孩子的两只鞋都变成左脚', '👟', 'second', 3, 'child', 'child', 'childBed', ['study', 'chores'], ['chores', 'prep'], '孩子站在门口拎着两只鞋：「爸爸，它们怎么都是左脚的？」'),
  ev('ex_teen_nightcall', '大宝接到一通没来电显示的电话', '☎️', 'living', 4, 'teen', 'teen', 'sofa', ['living', 'noise', 'emotion'], ['listen', 'prep'], '大宝把手机递给你：「找你的，他说他就在客厅。」'),
  ev('ex_dog_tail', '柴犬对着墙壁摇尾巴', '🐕', 'living', 3, 'dog', 'dog', 'photo', ['living', 'pet', 'emotion'], ['solve', 'listen'], '柴犬冲着空白的墙面摇尾巴，墙里传来很轻的回应，像有人隔着墙摸它。'),
  ev('ex_cat_sofa', '黑猫在沙发背上踩奶', '🐾', 'living', 3, 'cat', 'cat', 'sofa', ['living', 'pet', 'emotion'], ['listen', 'solve'], '黑猫在沙发背上反复踩踏，动作很轻，像在安抚一个看不见的东西。'),
  ev('ex_gpig_corner', '荷兰猪笼角落多了一堆碎纸', '🐹', 'second', 3, 'gpig', 'gpig', 'childDesk', ['pet', 'chores', 'dirt'], ['chores', 'solve'], '笼角堆着被啃碎的纸，拼起来像半张全家福。', { prop: 'papers' }),
  ev('ex_parrot_dark', '鹦鹉在黑暗里重复「晚安」', '🦜', 'living', 4, 'parrot', 'parrot', 'tv', ['night', 'pet', 'noise', 'emotion'], ['listen', 'solve'], '灯关着，鸟笼里传来一句句「晚安」，最后一句变成了你的声音。'),
  ev('ex_house_kitchen_knife', '厨房菜刀自己落在了案板上', '🔪', 'kitchen', 4, null, null, 'stove', ['kitchen', 'house', 'noise', 'health'], ['solve', 'listen'], '案板上传来「笃」一声，菜刀直直立着，刀背上还有没干的水珠。', { house: true }),
  ev('ex_house_bedrock', '床底下传来轻轻敲击', '🛏️', 'master', 4, null, null, 'bedDouble', ['night', 'house', 'noise'], ['listen', 'solve'], '床板下方传来三下敲击，停顿，再三下，正好和你心跳的节奏错开半拍。', { house: true }),
  ev('ex_house_porch', '门缝下塞进来一张纸条', '📄', 'living', 3, null, null, 'photo', ['living', 'house', 'emotion'], ['listen', 'chores'], '门缝底下滑进一张纸条：「别给陌生人开门。」字迹和你一模一样。', { house: true, prop: 'dim' }),
];

/* ---------------- 6 款离谱事件（与既有 6 款凑满 12 张） ---------------- */
const WILD_LIST = [
  {
    id: 'ex_wild_family', use: 'living', title: '离谱：全家人都长着同一张脸', icon: '🎭', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'photo', anchorAlt: 'sofa', tags: ['living', 'emotion', 'wild'],
    plan: ['listen', 'solve'], short: '客厅灯光一闪，全家人的脸都变成了同一张——正对着你慢慢练习微笑。',
    wildText: '他们笑起来的弧度，和你一模一样……', prop: 'photo',
  },
  {
    id: 'ex_wild_robotvac', use: 'living', title: '离谱：扫地机器人开始画人脸', icon: '🤖', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'sofa', anchorAlt: 'tv', tags: ['living', 'dirt', 'wild', 'noise'],
    plan: ['solve', 'chores'], short: '扫地机器人在客厅地板上一圈圈画出一张巨大的笑脸，最后停在你脚边抬头看你。',
    wildText: '机器人的蓝眼睛灯闪了两下，地板上又多了一道嘴角。', prop: 'fluff',
  },
  {
    id: 'ex_wild_kitchen', use: 'kitchen', title: '离谱：冰箱里的食材摆成了全家福', icon: '🥬', wild: true, baseLv: 6,
    member: null, actor: null, anchor: 'fridge', anchorAlt: 'dining', tags: ['kitchen', 'food', 'dirt', 'wild'],
    plan: ['chores', 'solve'], short: '打开冰箱，鸡蛋、青菜和冻肉被摆成了整整齐齐一家人的合影，最中间那个空位正对着你。',
    wildText: '冰箱冷气里，有人轻声说「把门关上，光会进来」。', prop: 'cold',
  },
  {
    id: 'ex_wild_mirror', use: 'master', title: '离谱：衣柜镜子里多了一个你', icon: '🪞', wild: true, baseLv: 6,
    member: 'parent', actor: null, anchor: 'bedDouble', tags: ['night', 'emotion', 'wild'],
    plan: ['listen', 'solve'], short: '主卧镜子里的人比你慢了半秒抬手，然后停下，冲你歪了歪头。',
    wildText: '镜子里的你，正在伸手摸另一侧的玻璃。', prop: 'dim',
  },
  {
    id: 'ex_wild_school', use: 'second', title: '离谱：墙上奖状全变成了「伪人家庭」', icon: '🏅', wild: true, baseLv: 6,
    member: 'child', actor: 'child', anchor: 'childDesk', anchorAlt: 'childBed', tags: ['study', 'emotion', 'wild'],
    plan: ['listen', 'prep'], short: '孩子墙上的三好学生奖状全部变成了「伪人家庭」四个字，孩子正一字一句念给你听。',
    wildText: '孩子念到最后，把「伪人」读成了你的名字。', prop: 'papers',
  },
  {
    id: 'ex_wild_guest', use: 'living', title: '离谱：门外站着一个更早到家的你', icon: '🚪', wild: true, baseLv: 6,
    member: 'parent', actor: null, anchor: 'photo', anchorAlt: 'sofa', tags: ['living', 'noise', 'emotion', 'wild'],
    plan: ['listen', 'solve'], short: '敲门声响起，猫眼里站着一个刚下班、还在喘气的你——可你明明已经坐在客厅里了。',
    wildText: '门外的「你」又敲了三下，声音和你的敲门习惯一模一样。', prop: 'dim',
  },
];
export const EXTRA_EVENTS = [...NORMAL_LIST.slice(0, 64), ...WILD_LIST];

/* ---------------- 20 件扩展家具（总 44 件）；默认/推荐不占 H1 默认布局，购买后摆放 ---------------- */
const furn = (id, name, icon, price, fit, footprint, effectText, shortEffect, fx, visualTip) => ({
  id, pid: null, name, icon, fit, footprint, effectText, shortEffect, fx,
  default: { placed: false, x: -9, z: -9, rot: 0 },
  recommended: { placed: false, x: -9, z: -9, rot: 0 },
  visualTip, price, shopOnly: true,
});
export const EXTRA_FURNITURE = [
  furn('rug', '地毯', '🧶', 400, ['living'], [2.2, 1.5], '小确幸：家庭活动 H +1', '家庭活动 H +1', { type: 'hBonus', tags: ['family'], value: 1, sourceTag: '家庭活动' }, '图案是全家福剪影'),
  furn('robotVacuum', '扫地机器人', '🤖', 1500, ['living'], [0.45, 0.45], '脏乱类事件 Lv −1', '脏乱事件 Lv−1', { type: 'eventLv', tags: ['dirt'], value: -1, sourceTag: '脏乱事件' }, '圆盘上的蓝眼睛灯一直盯着前方'),
  furn('wallClock', '挂钟', '🕰️', 250, ['living', 'kitchen'], [0.5, 0.2], '装饰（秒针停在同一格）', '装饰', null, '秒针永远停在同一格，但整点会响'),
  furn('microwave', '微波炉', '🍲', 500, ['kitchen'], [0.8, 0.55], '健康类动作睡眠 −5 min', '健康动作 −5min', { type: 'actionSleepMin', tags: ['health'], value: -5, sourceTag: '微波炉' }, '门内转盘上放着没吃完的饭'),
  furn('coffeeMachine', '咖啡机', '☕', 1100, ['kitchen'], [0.5, 0.5], '家庭活动 H +1（与餐桌叠加）', '家庭活动 H +1', { type: 'hBonus', tags: ['family'], value: 1, sourceTag: '家庭活动' }, '咕噜声像在窃窃私语'),
  furn('waterPurifier', '净水器', '🚰', 700, ['kitchen'], [0.55, 0.45], '健康类事件 Lv −1', '健康事件 Lv−1', { type: 'eventLv', tags: ['health'], value: -1, sourceTag: '健康事件' }, '出水口流出的水有极淡的甜味'),
  furn('humidifier', '加湿器', '💨', 450, ['master', 'kids', 'babyRoom'], [0.4, 0.4], '健康类事件 Lv −1', '健康事件 Lv−1', { type: 'eventLv', tags: ['health'], value: -1, sourceTag: '健康事件' }, '白雾中透出一张模糊的笑脸'),
  furn('mirror', '全身镜', '🪞', 600, ['master'], [0.45, 0.15], '情绪类事件 H +1', '情绪事件 H +1', { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' }, '镜中人比你晚 0.3 秒眨眼'),
  furn('bookcase', '书柜', '📚', 1300, ['study', 'second', 'kids'], [1.0, 0.4], '学习类事件 Lv −1', '学习事件 Lv−1', { type: 'eventLv', tags: ['study'], value: -1, sourceTag: '学习事件' }, '每一格摆着相同的三本书'),
  furn('computerDesk', '电脑桌 + 电脑', '💻', 2000, ['study', 'second'], [1.1, 0.65], 'WiFi / 网络类事件 Lv −1', '网络事件 Lv−1', { type: 'eventLv', tags: ['wifi'], value: -1, sourceTag: '网络事件' }, '屏保是全家福，人物会缓慢转头'),
  furn('nursingBed', '护理床', '🛏️', 1800, ['master', 'elderRoom'], [1.4, 2.0], '起夜 / 健康动作睡眠 −10 min', '起夜动作 −10min', { type: 'actionSleepMin', tags: ['night'], value: -10, sourceTag: '护理床' }, '护栏抬起的幅度一模一样'),
  furn('grabBar', '扶手', '🛡️', 320, ['balcony', 'elderRoom'], [0.15, 0.7], '起夜类事件 Lv −1', '起夜事件 Lv−1', { type: 'eventLv', tags: ['night'], value: -1, sourceTag: '起夜事件' }, '不锈钢扶手擦得映出一只手'),
  furn('medicineBox', '家庭药箱', '🧰', 360, ['master', 'living', 'elderRoom'], [0.5, 0.35], '健康类动作睡眠 −5 min', '健康动作 −5min', { type: 'actionSleepMin', tags: ['health'], value: -5, sourceTag: '家庭药箱' }, '药盒说明书字迹模糊但剂量醒目'),
  furn('dogBed', '狗窝', '🐕', 450, ['living', 'petRoom'], [0.9, 0.7], '宠物类事件 Lv −1', '宠物事件 Lv−1', { type: 'eventLv', tags: ['pet'], value: -1, sourceTag: '宠物事件' }, '窝垫上印着一只闭眼的狗'),
  furn('gpigCage', '荷兰猪笼', '🐹', 350, ['petRoom', 'second', 'kids'], [0.9, 0.55], '宠物类事件 H +1', '宠物事件 H +1', { type: 'hBonus', tags: ['pet'], value: 1, sourceTag: '宠物事件' }, '笼里的三只荷兰猪同步转头'),
  furn('birdCage', '鸟笼', '🦜', 400, ['balcony', 'living', 'petRoom'], [0.5, 0.5], '噪音类事件 Lv −1', '噪音事件 Lv−1', { type: 'eventLv', tags: ['noise'], value: -1, sourceTag: '噪音事件' }, '笼里的鹦鹉重复同一句话「看镜头」'),
  furn('soundMat', '隔音地毯', '🎧', 900, ['living', 'petRoom'], [1.8, 1.3], '噪音类事件 Lv −1', '噪音事件 Lv−1', { type: 'eventLv', tags: ['noise'], value: -1, sourceTag: '噪音事件' }, '踩上去没有一点声音'),
  furn('photoFrame', '全家福相框', '🖼️', 220, ['living'], [0.6, 0.12], '每日首次结算 H +1', '首次结算 H +1', { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' }, '合影里全家假笑，中间的人永远看不清脸'),
  furn('diffuser', '样板间香薰', '🕯️', 260, ['living', 'master'], [0.25, 0.25], '情绪类事件 H +1', '情绪事件 H +1', { type: 'hBonus', tags: ['emotion'], value: 1, sourceTag: '情绪事件' }, '香味像新家具的味道'),
  furn('balloon', '气球', '🎈', 60, ['living', 'kids'], [0.5, 0.5], '家庭活动 H +1', '家庭活动 H +1', { type: 'hBonus', tags: ['family'], value: 1, sourceTag: '家庭活动' }, '气球上的笑脸和你家人一模一样'),
];

export const FURNITURE_PRICES = {
  sofa: 1200, tv: 1800, coffee: 600, floorLamp: 450, fridge: 2200, stove: 1600, dining: 900, dishwasher: 1750,
  bedDouble: 2600, nightstand: 350, nightLight: 300, sleepPillow: 500, childBed: 1200, childDesk: 700, deskLamp: 280,
  heater: 1200, airPurifier: 1000, washer: 1000, wardrobe: 1500, bookshelf: 900, toyBox: 500, catTree: 800,
  fishTank: 800, nonSlipMat: 180,
};
export const STARTER_OWNED = Object.keys(FURNITURE_PRICES);

/* ---------------- 6 功能道具（可携带） ---------------- */
export const FUNCTION_ITEMS = [
  { id: 'char_nightlight', pid: 'P001', name: '小夜灯', icon: '🍄', price: 300, fitText: '主卧 / 次卧 / 老人房', effectText: '起夜相关事件 Lv −1', desc: '奶黄色蘑菇灯罩，光晕边缘泛一点点绿。', fx: { type: 'eventLv', tags: ['night'], value: -1, sourceTag: '随身小夜灯' } },
  { id: 'char_earplugs', pid: 'P002', name: '耳塞', icon: '💗', price: 350, fitText: '随身（不入场景）', effectText: '噪音类事件 Lv −1', desc: '肉粉色海绵耳塞，耳道形状过于逼真。', fx: { type: 'eventLv', tags: ['noise'], value: -1, sourceTag: '随身耳塞' } },
  { id: 'char_workbook', pid: 'P003', name: '辅导书', icon: '📘', price: 450, fitText: '儿童房 / 书房', effectText: '学习类动作睡眠 −15 min（最低 5）', desc: '封面印着「满分父母」四个大字，封底全家福眼神直视。', fx: { type: 'actionSleepMin', tags: ['study'], value: -15, sourceTag: '随身辅导书' } },
  { id: 'char_pillow', pid: 'P004', name: '助眠枕', icon: '🛌', price: 500, fitText: '主卧', effectText: '睡眠上限 +60 min', desc: '枕面印着一张闭眼微笑的脸。', fx: { type: 'sleepMax', value: 60, sourceTag: '随身助眠枕' } },
  { id: 'char_airpurifier', pid: 'P005', name: '空气净化器', icon: '💨', price: 1000, fitText: '客厅 / 主卧 / 婴儿房', effectText: '健康类事件 Lv −1', desc: '白色圆柱，指示灯永远亮绿，风叶不转却在响。', fx: { type: 'eventLv', tags: ['health'], value: -1, sourceTag: '随身净化器' } },
  { id: 'char_dishwasher', pid: 'P006', name: '洗碗机', icon: '🧼', price: 1750, fitText: '厨房', effectText: '家务 / 脏乱类动作睡眠 −50%', desc: '玻璃门后碗碟自动摆动，像有人手在擦。', fx: { type: 'actionSleepPct', tags: ['chores'], value: -0.50, sourceTag: '随身洗碗机' } },
];

/* ---------------- 4 家装改造（永久生效） ---------------- */
export const HOME_UPGRADES = [
  { id: 'up_curtain', pid: 'P007', name: '主卧 · 遮光窗帘', icon: '🪟', price: 750, effectText: '睡眠上限 +20 min', desc: '厚重暗红丝绒，拉上后房间一丝光都没有。' },
  { id: 'up_storage', pid: 'P008', name: '客厅 · 收纳墙', icon: '📦', price: 1000, effectText: '家务类动作睡眠额外 −20%', desc: '整面墙的塑料收纳盒，标签字迹一字不差地重复。' },
  { id: 'up_window', pid: 'P009', name: '阳台 · 封窗', icon: '🪟', price: 1100, effectText: '噪音类事件 Lv −1', desc: '双层玻璃，倒影里的人比屋里多一个。' },
  { id: 'up_wifi', pid: 'P010', name: '全屋网络升级', icon: '📡', price: 1000, effectText: 'WiFi 断网类事件 Lv −1', desc: '泛蓝光的路由器，8 根天线像昆虫触角。' },
];

/* ---------------- 4 大件 ---------------- */
export const BIG_ITEMS = [
  { id: 'house_2', pid: 'P011', name: '换两居', icon: '🏡', price: 2400, desc: '5→6 格；第 6 格弹性房；家庭成员位 5→7（回家后可立刻为 2 位家人购置家当）；预算 180、收益 ×1.10、携带槽 3。' },
  { id: 'house_3', pid: 'P012', name: '两居·大', icon: '🏘️', price: 8000, desc: '6→7 格；新增书房；家庭成员位 7→8；预算 200、收益 ×1.15、携带槽 3。' },
  { id: 'house_4', pid: 'P013', name: '三居', icon: '🏚️', price: 40000, desc: '7→8 格；新增客房；家庭成员位 8→10；预算 220、收益 ×1.20、携带槽 4。' },
  { id: 'car', pid: 'P014', name: '代步车', icon: '🚗', price: 9000, desc: '家庭成员位 +1（可接爷爷 / 青少年）；学习类动作时间 ×0.7；结算收益 ×1.05；3D 车位可见。' },
];

/* ---------------- 20 项成就 ---------------- */
export const ACHIEVEMENTS = [
  { id: 'first_morning', name: '第一次天亮', icon: '🌅', desc: '完成第 1 个夜班（含教学夜）', points: 10 },
  { id: 'first_s', name: '幸福的一天', icon: '🏆', desc: '单夜评级获得 S', points: 30 },
  { id: 'no_timeout', name: '毫发无伤', icon: '🛡️', desc: '单夜 0 次超时并处理完全部事件', points: 20 },
  { id: 'wild_12', name: '离谱全收集', icon: '🎭', desc: '处置完全部 12 张离谱事件', points: 40 },
  { id: 'not_human', name: '我不是伪人', icon: '👁️', desc: '在伪人态下保持 10 秒不操作', points: 20 },
  { id: 'new_home', name: '新家', icon: '🏡', desc: '首次换到两居（H2）', points: 25 },
  { id: 'study_home', name: '书房亮灯', icon: '📚', desc: '升级到两居·大（H3）', points: 25 },
  { id: 'eight_rooms', name: '八格之家', icon: '🏚️', desc: '达成三居（H4，8 格）', points: 50 },
  { id: 'single_30', name: '单身硬扛', icon: '🧍', desc: '以单身家长完成第 30 夜', points: 40 },
  { id: 'twenty_nights', name: '老练值班人', icon: '🌙', desc: '累计完成 20 个夜班', points: 25 },
  { id: 'event_100', name: '家庭图鉴', icon: '📖', desc: '收集全部 100 张事件卡', points: 60 },
  { id: 'furniture_44', name: '样板间收集家', icon: '🪑', desc: '收集全部 44 件家具', points: 40 },
  { id: 'all_58', name: '全屋齐备', icon: '🛒', desc: '拥有全部 58 件道具 / 家具 / 大件', points: 60 },
  { id: 'bought_car', name: '有车一族', icon: '🚗', desc: '购买代步车', points: 30 },
  { id: 'char_13', name: '全家福', icon: '👪', desc: '在家庭模板中遇见全部 13 个角色/宠物', points: 20 },
  { id: 'daily_first', name: '今日份值班', icon: '📅', desc: '完成 1 次每日挑战', points: 15 },
  { id: 'endless_5', name: '五夜深潜', icon: '🕯️', desc: '无尽模式撑过 5 夜', points: 30 },
  { id: 'endless_10', name: '十夜未眠', icon: '🔥', desc: '无尽模式撑过 10 夜', points: 50 },
  { id: 'first_purchase', name: '第一笔添置', icon: '🧾', desc: '在商店完成首次购买', points: 10 },
  { id: 'all_home', name: '五星样板间', icon: '✨', desc: '购齐全部 4 项家装改造', points: 30 },
];

export const DEFAULT_SETTINGS = { volume: 70, quality: 'high', autoRotate: true, vibration: true, wasd: true, uncanny: 'standard' };
export const DAILY_TEMPLATES = ['three', 'default', 'oldyoung', 'petkid'];
export const ITEM_BY_ID = Object.fromEntries([...FUNCTION_ITEMS, ...HOME_UPGRADES, ...BIG_ITEMS].map((x) => [x.id, x]));
