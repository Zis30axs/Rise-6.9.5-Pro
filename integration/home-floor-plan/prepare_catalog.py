"""从设计原稿生成游戏使用的轻量索引及美术对照表。"""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import csv
import json
from residences import residences
from draw_residences import write_drawings

ROOT = Path(__file__).resolve().parent
plans = json.loads((ROOT / 'plans/templates.json').read_text(encoding='utf-8'))
book = json.loads((ROOT.parents[1] / 'src/worldbook/home-rooms.json').read_text(encoding='utf-8'))
descriptions = {}
for entry in book['entries']:
    room_id = entry['extensions']['homeRoomId']
    heading, _, prose = entry['content'].partition('\n')
    if room_id in descriptions or heading != entry['name'] + '：' or not prose.strip():
        raise ValueError(f'房间条目格式或 ID 有误：{room_id}')
    descriptions[room_id] = prose.strip()
shared = {'wc': 'wc', 'wash': 'wash', 'store': 'storage', 'linen': 'storage'}
shared_names = {'卫生间': 'wc', '浴室': 'bath', '洗面浴室': 'wash-bath', '洗面间': 'wash', '洗面室': 'wash'}
notes = {
    ('wakaba', 'studio'): '地下排练空间，留出乐手站位，门通隔音前室。',
    ('wakaba', 'karaoke'): '独立隔音房，长沙发正对歌词屏，矮桌上有点歌机和麦克风充电座。',
    ('wakaba', 'equipment'): '独立器材间，与排练室相通。',
    ('wakaba', 'soundlock'): '楼梯下的隔音前室，分门进入练习室和卡拉 OK 房。',
    ('wakaba', 'bal'): '朝南的阳台，木栏杆、花箱、竹架上的黄瓜藤。',
    ('wakaba', 'living'): '从起居室看向南边的推拉窗，窗外能见到阳台花架。',
    ('chihaya', 'entry'): '全身镜能照见客厅一角，镜旁放吉他包。',
    ('chihaya', 'anon'): '二楼独立卧室，参考平面图安排床、书桌和吉他。',
    ('nagasaki', 'living'): '转角沙发、茶桌、贝斯；大幅落地玻璃通往露台。',
    ('nagasaki', 'terrace'): '高层宽露台，有躺椅与茶桌。从栏杆外能看见城市天际线。',
    ('nagasaki', 'soyo'): '上层独立卧室，参考平面图安排床、镜子和书桌。',
    ('amaori', 'living'): '一家人共用的电视、主机与沙发，餐厨在旁。',
    ('amaori', 'renako'): '姐姐的独立房间：床、游戏桌和衣柜。',
    ('amaori', 'haruna'): '妹妹的独立房间：床、书桌和靠墙的球拍，与姐姐房门分别开向二楼走廊。',
    ('duplex', 'void'): '在二楼回廊能俯看一楼客厅，挑空只在其他背景中表现。',
    ('house', 'engawa'): '和室外的缘侧，沿廊望见庭院。',
}
columns = ['户型', '户型键', '住宅地点ID', '楼层', '空间', '房间键', '游戏房间ID', '制作类别', '日景文件', '画面要点']
index = []
rows = []
extra = list(residences(plans))
write_drawings(ROOT, extra, plans)
for p in [*plans, *extra]:
    address = p.get('locationId', '')
    plan = dict(id=p['id'], name=p['name'], address=address, extent=p['extent'], floors=[], stairs=p['stairs'])
    for f in p['floors']:
        floor = dict(id=f['id'], title=f['title'], rooms=[], doors=[[d['a'], d['b']] for d in f['doors']])
        for r in f['rooms']:
            key = r['id']
            world = ''
            if address and r['finish'] != 'void':
                world = r.get('worldRoomId') or (address if key == 'living' else f'{address}-{key}')
            art = f"{p['id']}/{key}"
            reuse = shared_names.get(r['name']) or shared.get(key)
            if r['finish'] == 'stair':
                reuse = 'stairs-basement' if key == 'stB' else 'stairs'
            if key in ('hall', 'hall2', 'landing') and r['finish'] == 'hall':
                reuse = 'landing' if '梯' in r['name'] else 'hall'
            if reuse:
                art = f'shared/{reuse}'
            kind = '可共用' if reuse else ('住宅专用' if address else '通用模板')
            if r['finish'] == 'void':
                art, kind = '', '挑空留白'
            fallback = ''
            if p.get('shape') and address != world and not reuse:
                base = p['shape']
                if r['private'] and ('卧室' in r['name'] or key in ('guest','loft')):
                    fallback = 'family/bed2'
                elif base in ('studio','family','house','duplex') and r['name'] not in ('化妆拍摄间','衣装工作间','书房'):
                    fallback = f'{base}/{key}'
                elif key == 'kit':
                    fallback = 'family/kit'
                elif key == 'entry':
                    fallback = 'family/entry'
                elif key == 'study' or r['name'] == '书房':
                    fallback = 'house/study'
            detail = descriptions.pop(world) if world else r.get('detail', '')
            floor['rooms'].append(dict(key=key, name=r['name'], id=world, rect=r['rect'],
                private=r['private'], owner=r.get('ownerPersonId', ''), detail=detail, art=art, fallbackArt=fallback, finish=r['finish']))
            rows.append([p['name'], p['id'], address, f['id'], r['name'], key, world, kind,
                         f'{art}-day.webp' if art else '', r.get('detail') or notes.get((p['id'], key)) or detail])
        plan['floors'].append(floor)
    index.append(plan)
if descriptions:
    raise ValueError('世界书中找不到对应户型的房间：' + ', '.join(descriptions))
(ROOT/'catalog.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')

# Keep drawn thresholds, including two different doors between the same rooms.
# The compact companion index avoids shipping the furniture drafting source.
def write_door_centers(layouts):
    centers = {}
    for plan in layouts:
        if not plan.get('locationId'):
            continue
        pairs = centers[plan['id']] = {}
        for floor in plan['floors']:
            for door in floor['doors']:
                key = '/'.join(sorted([door['a'], door['b']]))
                xy = [door['start'] + door['width'] / 2, door['fixed']]
                pairs.setdefault(key, []).append(xy if door['axis'] == 'h' else xy[::-1])
    (ROOT/'door-centers.json').write_text(json.dumps(centers, separators=(',', ':')) + '\n', encoding='utf-8')

write_door_centers([*plans, *extra])
with (ROOT/'backgrounds.csv').open('w', encoding='utf-8-sig', newline='') as out:
    writer = csv.writer(out, lineterminator='\n')
    writer.writerow(columns)
    writer.writerows(rows)

# Self-contained, browsable reference. No server or network access is needed.
atlas = []
for plan in index:
    if not plan['address']:
        continue
    floors = []
    for floor in plan['floors']:
        file = f"{plan['id']}-{floor['id']}.svg"
        folder = ROOT/'plans' if (ROOT/'plans'/file).exists() else ROOT/'plans'/'homes'
        floors.append(dict(**floor, svg=(folder/file).read_text(encoding='utf-8')))
    atlas.append(dict(name=plan['name'], address=plan['address'], floors=floors))
template = (ROOT/'atlas_view.html').read_text(encoding='utf-8')
payload = json.dumps(atlas, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
(ROOT/'atlas'/'all-homes.html').write_text(template.replace('__DATA__', payload), encoding='utf-8')

with ZipFile(ROOT/'atlas'/'住宅户型矢量素材.zip','w') as archive:
    def add(name, content):
        info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        info.compress_type = ZIP_DEFLATED
        archive.writestr(info, content)
    for plan in index:
        for floor in plan['floors']:
            file = f"{plan['id']}-{floor['id']}.svg"
            path = ROOT/'plans'/file
            if not path.exists():
                path = ROOT/'plans'/'homes'/file
            add(plan['id']+'/'+file,path.read_bytes())
    for file in ('catalog.json','backgrounds.csv','sources.md'):
        add(file,(ROOT/file).read_bytes())
    add('templates.json',(ROOT/'plans'/'templates.json').read_bytes())
    add('使用说明.txt','每处住宅一个文件夹，同名楼层 SVG 可用浏览器或矢量编辑器打开。门牌和房间 ID 见 backgrounds.csv。studio、family、house、duplex 为通用设计底图。\n')
