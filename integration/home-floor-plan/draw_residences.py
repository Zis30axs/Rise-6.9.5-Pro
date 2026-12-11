"""Render new sheets using the original plans' geometry, palette and furniture vocabulary."""
import xml.etree.ElementTree as ET
from copy import deepcopy

NS = 'http://www.w3.org/2000/svg'
ET.register_namespace('', NS)
def node(parent, tag, **attrs):
    return ET.SubElement(parent,'{%s}%s'%(NS,tag), {k.replace('_','-'):str(v) for k,v in attrs.items()})
def title(parent, text, x,y, size=11, **kwargs):
    el=node(parent,'text',x=x,y=y,text_anchor='middle',dominant_baseline='central',font_size=size,
            fill='#41483d',paint_order='stroke',stroke='#eeeade',stroke_width=2.5,**kwargs)
    el.text=text
    return el

PALETTE={'wood':'#e8dfcf','wet':'#dce4df','kitchen':'#e1dfd0','entry':'#ddd9cb','hall':'#eae5d8','deck':'#dedccd','stair':'#dcd9ce','void':'#eeece3'}
def furniture_parts(root,templates):
    symbols={}
    for p in templates:
        for f in p['floors']:
            svg=ET.parse(root/'plans'/f"{p['id']}-{f['id']}.svg").getroot()
            groups=[n for n in svg[-2] if n.tag.endswith('}g') and n.get('transform','').startswith('translate(')]
            for item in f['furniture']:
                # The source drawings sometimes sort rugs before other pieces. Match the actual origin.
                prefix=f"translate({item['x']} {item['y']})"
                match=next((s for s in groups if s.get('transform','').startswith(prefix)),None)
                if match is not None and item.get('rotate',0)==0 and item['kind'] not in symbols:
                    symbols[item['kind']]=(item['w'],item['h'],list(match))
    return symbols

def icon(layer, symbols, key, x, y, w, h):
    if key not in symbols: return
    iw,ih,parts=symbols[key]
    scale=min(w/iw,h/ih)
    g=node(layer,'g',transform=f'translate({x:g} {y:g}) scale({scale:.3f})')
    g.extend(deepcopy(parts))

def illustrated(plan, floor, symbols):
    w,h=plan['extent']
    svg=ET.Element('{%s}svg'%NS,{'viewBox':f'-15 -14 {w+30} {h+48}','font-family':'Noto Sans CJK SC, PingFang SC, sans-serif','aria-label':plan['name']+' '+floor['id']})
    node(svg,'title').text=plan['name']+' · '+floor['id']
    node(svg,'rect',x=-15,y=-14,width=w+30,height=h+48,fill='#f2efe6')
    for r in floor['rooms']:
        x,y,rw,rh=r['rect']; key=r['id']; finish=r['finish']; name=r['name']
        g=node(svg,'g',data_room=key,aria_label=name)
        node(g,'rect',x=x,y=y,width=rw,height=rh,fill=PALETTE[finish],stroke='#504f43',stroke_width=2)
        if finish=='void':
            for dx in range(6,int(rw)-12,12): node(g,'path',d=f'M{x+dx} {y+rh-3}l10 -10',stroke='#d0cbbd',stroke_width=.6)
        if finish=='stair':
            for dy in range(8,int(rh)-6,8): node(g,'path',d=f'M{x+3} {y+dy}h{rw-6}',stroke='#a29c89',stroke_width=.7)
        if rh<50 or finish=='void': continue
        kind={'wood':'sofa','wet':'basin','deck':'outsideTea','entry':'slipper','kitchen':'kitchen','hall':'shelf'}.get(finish)
        if key.startswith('bed') or key in ('loft','guest'):kind='bed'
        if key=='wc':kind='toilet'
        if key=='bath':kind='tub'
        if key in ('office','library','salon'):kind='desk'
        if key=='dine':kind='dining'
        if plan['id'] in ('dorm-room','clinic-room') and key=='living':kind='bed'
        icon(g,symbols,kind,x+6,y+5,rw*.40,rh*.39)
        if name=='立希的卧室': icon(g,symbols,'gameDesk',x+rw*.56,y+5,rw*.38,rh*.37)
        if name=='钢琴会客厅': icon(g,symbols,'keys',x+rw*.57,y+5,rw*.35,rh*.35)
        if key=='living' and plan['id']=='residential-uika':icon(g,symbols,'acoustic',x+rw*.72,y+3,rw*.2,rh*.40)
        if r['detail'].startswith('广树和桔平'):icon(g,symbols,'bed',x+rw*.66,y+5,rw*.30,rh*.39)
        if y==0 and finish not in ('stair','void'):
            start=x+rw*.32
            node(g,'path',d=f'M{start:.1f} 0h{rw*.36:.1f}',stroke='#fafaf4',stroke_width=3)
            node(g,'path',d=f'M{start:.1f} 0h{rw*.36:.1f}',stroke='#849996',stroke_width=.8)
    for d in floor['doors']:
        a,y,length=d['start'],d['fixed'],d['width']; dy=-length if d['side']==1 else length
        if d['b']=='street':dy=-length
        node(svg,'path',d=f'M{a} {y}h{length}',stroke='#e8e2d5',stroke_width=3.1)
        node(svg,'path',d=f'M{a} {y}v{dy} Q{a+length} {y+dy} {a+length} {y}',fill='none',stroke='#939485',stroke_width=.8)
    for r in floor['rooms']:
        x,y,rw,rh=r['rect']; lx,ly=r['label']
        title(svg,r['name'],lx,ly+(3 if rh>=50 else 0),min(11.5,(rw-5)/max(len(r['name']),1)),font_weight='600')
        detail=r['detail']
        if detail and rh>=50: title(svg,detail,lx,ly+18,min(8.2,(rw-8)/len(detail)),font_weight='400')
    return svg

def write_drawings(root, plans, templates):
    by_id={p['id']:p for p in templates}
    symbols=furniture_parts(root,templates)
    output=root/'plans'/'homes'
    output.mkdir(exist_ok=True)
    expected = {f"{p['id']}-{f['id']}.svg" for p in plans for f in p['floors']}
    for sheet in output.glob('*.svg'):
        if sheet.name not in expected:
            sheet.unlink()
    for p in plans:
        for i,f in enumerate(p['floors']):
            if p['shape'] in by_id:
                svg=ET.parse(root/'plans'/f"{p['shape']}-{f['id']}.svg").getroot()
                svg.set('aria-label',p['name']+' '+f['id'])
                svg.find('{%s}title'%NS).text=p['name']+' · '+f['id']
                overlay=svg[-2]
                texts=list(svg.iter('{%s}text'%NS))
                groups={g.get('data-room'):g for g in svg if g.get('data-room')}
                for r in f['rooms']:
                    old=next(item for item in by_id[p['shape']]['floors'][i]['rooms'] if item['id']==r['id'])
                    if r['finish']=='stair': continue
                    label=next(t for t in texts if t.text==old['name'] and abs(float(t.get('x'))-r['label'][0])<3)
                    label.text=r['name']
                    x,y,w,h=r['rect']
                    label.set('font-size',str(round(min(float(label.get('font-size')),(w-6)/len(r['name'])),1)))
                    groups[r['id']].set('aria-label',r['name'])
                    if old['private'] and not r['private'] and r['id']!='main':
                        for item in list(overlay):
                            pos=item.get('transform','')
                            if pos.startswith('translate('):
                                ix,iy=map(float,pos.split(')',1)[0][10:].split())
                                if x<=ix<x+w and y<=iy<y+h:overlay.remove(item)
                        icon(groups[r['id']],symbols,'vanity' if '拍摄' in r['name'] else 'desk',x+6,y+6,w*.48,h*.35)
                    if r['detail'] and h>=40:
                        size=min(8.2,(w-8)/len(r['detail']))
                        title(svg,r['detail'],float(label.get('x')),min(y+h-6,float(label.get('y'))+13),round(size,1))
            else: svg=illustrated(p,f,symbols)
            ET.ElementTree(svg).write(output/f"{p['id']}-{f['id']}.svg",encoding='utf-8')
