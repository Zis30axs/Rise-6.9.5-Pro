"""从设计原稿生成游戏使用的轻量索引及美术对照表。"""
from pathlib import Path
import csv
import json

ROOT = Path(__file__).resolve().parent
plans = json.loads((ROOT / 'plans/templates.json').read_text(encoding='utf-8'))
shared = {'wc': 'wc', 'wash': 'wash', 'store': 'storage', 'linen': 'storage'}
shared_names = {'卫生间': 'wc', '浴室': 'bath', '洗面浴室': 'wash-bath', '洗面间': 'wash', '洗面室': 'wash'}
notes = {
    ('wakaba', 'studio'): '地下排练空间，留出乐手站位，门通隔音前室。',
    ('wakaba', 'equipment'): '独立器材间，与排练室相通。',
    ('wakaba', 'soundlock'): '隔音前室，两侧分别通向楼梯和练习室。',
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
for p in plans:
    address = p.get('locationId', '')
    plan = dict(id=p['id'], name=p['name'], address=address, extent=p['extent'], floors=[], stairs=p['stairs'])
    for f in p['floors']:
        floor = dict(id=f['id'], title=f['title'], rooms=[], doors=[[d['a'], d['b']] for d in f['doors']])
        for r in f['rooms']:
            key = r['id']
            world = ''
            if address:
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
            floor['rooms'].append(dict(key=key, name=r['name'], id=world, rect=r['rect'],
                private=r['private'], owner=r.get('ownerPersonId', ''), art=art, finish=r['finish']))
            rows.append([p['name'], p['id'], address, f['id'], r['name'], key, world, kind,
                         f'{art}-day.webp' if art else '', notes.get((p['id'], key), '')])
        plan['floors'].append(floor)
    index.append(plan)
(ROOT/'catalog.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
with (ROOT/'backgrounds.csv').open('w', encoding='utf-8-sig', newline='') as out:
    writer = csv.writer(out, lineterminator='\n')
    writer.writerow(columns)
    writer.writerows(rows)
