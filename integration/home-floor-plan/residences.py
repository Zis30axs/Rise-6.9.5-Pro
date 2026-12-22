"""Each address keeps its original action room ID. Furniture details also appear in the room description."""
from copy import deepcopy

# Address, display name, drawing, room names, observed furnishings, private occupants.
HOMES = [
    ('residential-tomori', '高松家', 'house',
     {'bed2':'灯的卧室','bed1':'父母卧室','study':'书房'}, {'bed2':'收藏罐、花封面笔记本','entry':'鞋柜上的石头盘'}, {'bed2':'bang-tomori'}),
    ('residential-taki', '椎名家', 'shiina',
     {'bed1':'立希的卧室','bed2':'真希的卧室','bed3':'父母卧室'}, {'bed1':'电脑与编曲桌','living':'靠窗的练习鼓垫'}, {'bed1':'bang-taki','bed2':'shiina-maki'}),
    ('residential-rana', '要家', 'house',
     {'bed2':'乐奈的卧室','tatami':'和室','study':'琴谱间'}, {'engawa':'木缘侧与琴袋','bed2':'吉他和琴盒'}, {'bed2':'bang-rana'}),
    ('residential-uika', '初华的公寓', 'loft',
     {'living':'起居室','loft':'睡眠阁楼'}, {'living':'窗边的木吉他和谱架','loft':'寝具与床头灯'}, {'loft':'bang-uika'}),
    ('residential-umiri', '海铃的公寓', 'studio',
     {'main':'起居兼卧室'}, {'main':'贝斯架、备用弦与导线','entry':'琴包通道'}, {}),
    ('residential-nyamu', '若麦的公寓', 'family',
     {'bed1':'若麦的卧室','bed2':'化妆拍摄间'}, {'bed2':'化妆镜、折叠补光灯','living':'收起脚架后的餐桌'}, {'bed1':'bang-nyamu'}),
    ('residential-marina', '麻里奈的公寓', 'studio',
     {'main':'起居兼卧室'}, {'kit':'瓷杯架','main':'靠墙的笔记本小桌'}, {}),
    ('toyokawa-house', '丰川家宅邸', 'estate',
     {'living':'钢琴会客厅','bed1':'祥子的卧室','guest':'客房','salon':'小会客室','library':'藏书室'},
     {'living':'钢琴与会客座椅','bed1':'书桌和谱架'}, {'bed1':'protagonist-sakiko'}),
    ('kiyoaki-house', '清告家', 'family',
     {'bed1':'清告的卧室','bed2':'祥子留宿的小房间'}, {'living':'靠墙的小沙发','bed2':'单人床与阅读灯'}, {'bed1':'toyokawa-kiyoaki','bed2':'protagonist-sakiko'}),
    ('mizuho-apartment', '瑞穗的公寓', 'family',
     {'bed1':'瑞穗的卧室','bed2':'书房'}, {'living':'白瓷茶具与窗下矮柜'}, {'bed1':'toyokawa-mizuho'}),
    ('toyokawa-executive-tower', '丰川集团总裁楼 · 顶层', 'executive',
     {'living':'会客区','office':'董事长办公室','bed1':'定治的起居套间','entry':'电梯前厅'},
     {'office':'办公桌与木格屏风','living':'面向落地窗的座椅'}, {'bed1':'toyokawa-sadaharu','office':'toyokawa-sadaharu'}),
    ('emma-yuki-home', '艾玛与月代雪的家', 'family',
     {'bed1':'艾玛的卧室','bed2':'月代雪的卧室','living':'客餐厅','kit':'开放式料理台'},
     {'living':'沙发旁的阅读角','kit':'面向客餐厅的操作台'}, {'bed1':'majo-emma','bed2':'majo-yuki'}),
    ('nanoka-honoka-home', '黑部姐妹的家', 'family',
     {'bed1':'穗奈香的卧室','bed2':'奈叶香的卧室'}, {'living':'姐妹共用的书架'}, {'bed1':'majo-honoka','bed2':'majo-nanoka'}),
    ('koko-old-house', '泽渡家老宅', 'house',
     {'bed1':'主卧','bed2':'可可的卧室','study':'直播间'}, {'study':'直播设备与背景布','living':'旧茶几'}, {'bed2':'majo-koko'}),
    ('nikaido-house', '二阶堂家', 'house',
     {'living':'榻榻米会客室','tatami':'练习和室','bed2':'希罗的卧室'}, {'tatami':'练习用的空地与刀架','engawa':'面向内庭的木缘侧'}, {'bed2':'majo-hiro'}),
    ('anan-noa-milia-home', '安安、诺亚与米莉亚的住处', 'three',
     {'bed1':'安安的卧室','bed2':'诺亚的卧室','bed3':'米莉亚的卧室'}, {'living':'共用画具和画纸'}, {'bed1':'majo-anan','bed2':'majo-noa','bed3':'majo-milia'}),
    ('majo-highrise-home', '雪莉与汉娜的住处', 'family',
     {'bed1':'雪莉的卧室','bed2':'汉娜的卧室'}, {'living':'远眺池袋的落地窗'}, {'bed1':'majo-sherry','bed2':'majo-hanna'}),
    ('majo-studio', '单身公寓', 'studio', {'main':'起居兼卧室'}, {'main':'单人床与小桌'}, {}),
    ('ouzuka-residence', '王冢家宅邸', 'estate',
     {'living':'西式会客室','salon':'礼服陈列室','bed1':'真唯的卧室','bed2':'露涅的卧室','guest':'客房','library':'管家起居室'},
     {'salon':'高定礼服与穿衣镜','guest':'供来访住客下榻','garden':'玫瑰庭院'}, {'bed1':'watanare-mai','bed2':'watanare-rene','library':'watanare-hitoe','guest':'watanare-lucie'}),
    ('sena-family-home', '濑名家住宅', 'three',
     {'bed1':'紫阳花的卧室','bed2':'兄弟的卧室','bed3':'父母卧室'}, {'bed2':'广树和桔平的两张床','living':'掌机和绘本','kit':'备餐操作台'}, {'bed1':'watanare-ajisai'}),
    ('koto-apartment', '琴家公寓', 'family',
     {'bed1':'纱月的卧室','bed2':'母亲的卧室'}, {'bed1':'满墙的文学文库本','living':'窗边阅读灯和书架'}, {'bed1':'watanare-satsuki','bed2':'watanare-koto-mother'}),
    ('koyanagi-home', '小柳家住宅', 'family',
     {'bed1':'香穗的卧室','bed2':'衣装工作间','living':'休息区'}, {'bed2':'缝纫台、假发架和补光灯'}, {'bed1':'watanare-kaho'}),
    ('onigawara-laundry-home', '鬼瓦洗衣店住宅', 'shop',
     {'living':'二楼起居室','bed1':'星来的卧室','entry':'店后楼梯口'}, {'entry':'通向洗衣店后场','living':'方格桌布与饭桌'}, {'bed1':'watanare-seira'}),
    ('terazawa-flat', '照泽家公寓', 'studio', {'main':'起居兼卧室'}, {'main':'软木板与窗下书桌'}, {}),
    ('hirosaki-staff-flat', '广崎教员公寓', 'studio', {'main':'起居兼卧室'}, {'main':'备课书架与小餐桌'}, {}),
    ('takada-residence', '高田家宅邸', 'duplex', {'bed1':'主卧','bed2':'卑弥呼的卧室'}, {'living':'扶手椅和深色沙发'}, {'bed2':'watanare-himiko'}),
    ('haga-residence', '羽贺家住宅', 'family', {'bed2':'铃兰的卧室'}, {'living':'飘窗坐垫与花瓶'}, {'bed2':'watanare-suzuran'}),
    ('kamezaki-residence', '龟崎家公寓', 'family', {'bed1':'千鹤的卧室','bed2':'书房'}, {'living':'街景窗'}, {'bed1':'watanare-chizuru'}),
    ('nemoto-residence', '根本家公寓', 'family', {'bed2':'美纪的卧室'}, {'living':'帽子与围巾的衣饰架'}, {'bed2':'watanare-miki'}),
    ('residential-leia', '莲见家', 'house', {'bed2':'莲见的卧室'}, {'engawa':'檐下藤椅','deck':'石灯与小院'}, {'bed2':'majo-leia'}),
    ('residential-margo', '玛格的住处', 'studio', {'main':'起居兼卧室'}, {'kit':'旧细口壶与围裙','main':'窗旁的一人餐桌'}, {}),
    ('residential-arisa', '紫藤家', 'family', {'bed2':'亚里沙的卧室'}, {'entry':'换鞋凳和运动鞋','living':'临河的窗'}, {'bed2':'majo-arisa'}),
    ('residential-meruru', '梅露露的住处', 'studio', {'main':'起居兼卧室'}, {'main':'插着干花的小圆桌'}, {}),
    ('clinic-room', '风堇的住处', 'backroom', {'entry':'门诊侧廊','living':'后间起居室'}, {'living':'后窗茶席、床铺与盆栽'}, {}),
    ('dorm-room', '学生宿舍', 'dorm', {'living':'寝室','entry':'宿舍门厅'}, {'living':'床铺、书桌和衣柜'}, {}),
    ('residential-mashiro', '仓田家', 'house',
     {'bed1':'父母卧室','bed2':'真白的卧室','study':'书房'}, {'living':'窗台上的小玩偶','bed2':'作词本和铅笔'}, {'bed2':'bang-mashiro'}),
    ('residential-aya', '丸山彩的公寓', 'loft',
     {'living':'起居室','loft':'睡眠阁楼'}, {'living':'穿衣镜与补光灯','loft':'粉色抱枕'}, {'loft':'bang-aya'}),
    ('residential-himari', '上原家', 'house',
     {'bed1':'父母卧室','bed2':'绯玛丽的卧室','study':'书房'}, {'living':'限定点心盒与贝斯包','bed2':'合照和随身试音器'}, {'bed2':'bang-himari'}),
    ('residential-nanami', '广町家画室住宅', 'family',
     {'bed1':'父母卧室','bed2':'七深的卧室','living':'客餐厅与画室'}, {'living':'画架、雕塑工作台与赠品玻璃架','bed2':'贝斯和编曲用的小键盘'}, {'bed2':'bang-nanami'}),
    ('residential-yukina', '凑家', 'house',
     {'bed1':'父母卧室','bed2':'友希那的卧室','study':'书房'}, {'living':'唱片架与陶瓷猫','bed2':'谱架和练声笔记'}, {'bed2':'bang-yukina'}),
]

# A gallery connects the two banks of rooms. Widths are architectural drawing units.
# Adjacent levels put the stair in the same bay. Door positions are shared by SVG and routing.
def gallery(level, title, width, top, bottom, corridor='走廊', hall='hall', heights=(106, 35, 89)):
    a, b, c = heights
    rooms = []
    doors = []
    def room(key, name, rect, finish):
        rooms.append(dict(id=key, name=name, rect=rect, finish=finish, private=key.startswith('bed'),
                          label=[rect[0]+rect[2]/2, rect[1]+rect[3]/2]))
    room(hall, corridor, [0,a,width,b], 'hall')
    for bank, y, depth, edge in [(top,0,a,a),(bottom,a+b,c,a+b)]:
        x = 0
        assert sum(t[2] for t in bank) == width
        for key, name, w, finish in bank:
            room(key, name, [x,y,w,depth], finish)
            if finish != 'void':
                doors.append(dict(a=hall,b=key,axis='h',fixed=edge,start=x+(w-22)/2,width=22,side=-1 if y else 1))
            if key == 'entry':
                doors.append(dict(a=key,b='street',axis='h',fixed=y+depth,start=x+(w-22)/2,width=22,side=-1))
            x += w
    return dict(id=level,title=title,rooms=rooms,doors=doors)

def custom_layouts():
    wood, wet, kit, foyer, step = 'wood','wet','kitchen','entry','stair'
    def unit(name, width, floors, stairs=()):
        return dict(id=name,extent=[width,230],floors=floors,stairs=list(stairs))
    three = gallery('1F','起居层',390,
        [('bed1','卧室',116,wood),('bed2','卧室',148,wood),('bed3','卧室',126,wood)],
        [('living','客餐厅',130,wood),('kit','厨房',76,kit),('entry','玄关',60,foyer),('bath','洗面浴室',76,wet),('wc','卫生间',48,wet)])
    def stairs(key): return (key,'楼梯',48,step)
    shiina1 = gallery('1F','起居层',338,[('living','客厅',168,wood),('kit','餐厨',122,kit),stairs('st1')],
        [('wash','洗面间',76,wet),('bath','浴室',84,wet),('entry','玄关',103,foyer),('wc','卫生间',75,wet)], '过厅')
    shiina2 = gallery('2F','卧室层',338,[('bed1','卧室',148,wood),('bed2','卧室',142,wood),stairs('st2')],
        [('bed3','父母卧室',144,wood),('store','储物间',78,'hall'),('bal','阳台',116,'deck')], '楼梯厅','hall2')
    loft1 = gallery('1F','起居层',282,[('living','起居室',162,wood),('kit','厨房',72,kit),stairs('st1')],
        [('bath','洗面浴室',84,wet),('wc','卫生间',54,wet),('entry','玄关',74,foyer),('store','储物间',70,'hall')], '内廊')
    loft2 = gallery('L','阁楼',282,[('loft','阁楼',234,wood),stairs('st2')],
        [('void','起居室上空',282,'void')], '阁楼平台','landing')
    estate1 = gallery('1F','会客层',480,[('garden','内庭',150,'deck'),('living','会客厅',180,wood),('salon','小会客室',102,wood),stairs('st1')],
        [('kit','厨房',90,kit),('dine','餐厅',116,wood),('entry','门厅',112,foyer),('wash','洗面间',90,wet),('wc','卫生间',72,wet)],'庭院回廊')
    estate2 = gallery('2F','居住层',480,[('bed1','卧室',158,wood),('bed2','主卧',154,wood),('guest','客房',120,wood),stairs('st2')],
        [('library','书房',176,wood),('linen','布草间',92,'hall'),('bath','浴室',102,wet),('bal','阳台',110,'deck')], '楼上走廊','hall2')
    shop1 = gallery('1F','洗衣店后场',300,[('linen','收衣间',146,'hall'),('store','周转间',106,'hall'),stairs('st1')],
        [('entry','店后入口',126,foyer),('wash','盥洗间',94,wet),('wc','卫生间',80,wet)],'后场通道')
    shop2 = gallery('2F','住宅层',300,[('living','起居室',144,wood),('kit','厨房',108,kit),stairs('st2')],
        [('bed1','卧室',110,wood),('bed2','家人卧室',102,wood),('bath','浴室',88,wet)],'楼上走廊','hall2')
    executive = gallery('顶层','办公与起居',430,[('office','办公室',140,wood),('living','会客区',142,wood),('bed1','起居套间',148,wood)],
        [('entry','电梯前厅',116,foyer),('kit','茶水厨房',100,kit),('bath','浴室',88,wet),('wc','卫生间',56,wet),('store','储物间',70,'hall')])
    def small(name, title):
        return unit(name,248,[gallery('1F',title,248,[('living','起居室',248,wood)],
            [('entry','入口',96,foyer),('wash','洗面间',82,wet),('wc','卫生间',70,wet)],'短廊')])
    return {p['id']:p for p in [unit('three',390,[three]),unit('shiina',338,[shiina1,shiina2],[['st1','st2']]),unit('loft',282,[loft1,loft2],[['st1','st2']]),
        unit('estate',480,[estate1,estate2],[['st1','st2']]),unit('shop',300,[shop1,shop2],[['st1','st2']]),
        unit('executive',430,[executive]),small('dorm','宿舍层'),small('backroom','诊所后间')]}

def residences(templates):
    shapes = {p['id']:p for p in templates}
    shapes.update(custom_layouts())
    for address, name, shape, names, details, owners in HOMES:
        p = deepcopy(shapes[shape])
        p.update(id=address,locationId=address,name=name,shape=shape)
        rooms = {r['id']:r for f in p['floors'] for r in f['rooms']}
        assert set(names) | set(details) | set(owners) <= rooms.keys(), address
        for key,r in rooms.items():
            r.pop('worldRoomId',None)
            r.pop('ownerPersonId',None)
            r['name'] = names.get(key,r['name'])
            r['detail'] = details.get(key,'')
            if key == 'main':
                r.update(worldRoomId=address,private=False)
            if key in owners:
                r.update(ownerPersonId=owners[key],private=True)
            if key in names and ('工作间' in r['name'] or '拍摄间' in r['name'] or r['name']=='书房'):
                r['private'] = False
        yield p
