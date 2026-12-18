"""动作参考查找器。只读本地索引。只用 Python 3 标准库。"""
import argparse
import bisect
import csv
import json
import math
from pathlib import Path

DATA = Path(__file__).resolve().parent / 'data'
EPISODES = {
    9: 'BV1dh4y1n7Sh', 10: 'BV14e411X7HM', 11: 'BV1XBBEYVEWx',
    12: 'BV1hrpEz2EZJ', 13: 'BV1CfVV67EqU', 14: 'BV1Z24J6dEBk'
}


def source_link(ep, seconds):
    """返回原发布页，只生成地址，不访问网络。"""
    bvid = EPISODES[int(ep)]
    start = max(0, math.floor(float(seconds)) - 1)
    return f'https://www.bilibili.com/video/{bvid}/?t={start}'


CLIPS = json.loads((DATA / 'catalog.json').read_text(encoding='utf-8'))
CARDS = json.loads((DATA / 'cards.json').read_text(encoding='utf-8'))
BY_ID = {r['id']: r for r in CLIPS + CARDS}
FIGHT = {'拳', '打斗', '格挡', '近战', '连招', '踢腿', '对打', '出拳', '挥刀'}
EMPTY = '没有匹配项。试试分词，例如「正面 加速」。'
WARNING = '没有系统的双人打斗标注。仅能参考奔跑急停 C09-RN、跳落 C13-JP 和站稳 C13-ST，接触与受力要另找依据。'


def clock(sec):
    ms = round(sec * 1000)
    return f'{ms//60000:02}:{ms//1000%60:02}.{ms%1000:03}'


def words(text):
    return text.lower().replace('天选', '黑空头').replace('正面加速', '正面 加速').split()


def search(text='', ep=None, cards=True):
    """多个词同时匹配。主体别名仅用于检索，原始标注不改写。"""
    terms = words(text)
    rows = CARDS if cards else CLIPS
    scored = []
    for row in rows:
        if ep and row['ep'] != int(ep):
            continue
        if any(t not in row['angle'] for t in terms if t in ('正面','侧面','背面','仰视','俯视','斜侧')):
            continue
        title = (row['id'] + ' ' + row['title']).lower()
        field = ' '.join(str(row.get(k, '')) for k in
                         ('category', 'subject', 'actor', 'tags', 'angle', 'fire', 'scale',
                          'camera', 'scene', 'related', 'asset')).lower()
        field += ' ' + ' '.join(row.get('cards', [])).lower()
        detail = ' '.join(str(row.get(k, '')) for k in ('observed', 'transfer', 'usage')).lower()
        if all(w in (title+' '+field+' '+detail) for w in terms):
            score = sum(4 if w in title else 2 if w in field else 1 for w in terms)
            scored.append((-score, row['id'], row))
    return [t[-1] for t in sorted(scored)]


def summary(r):
    return f"{r['id']}   {clock(r['start'])}   {r['title']}"


def describe(r):
    lines = [r['title'], f"{r['id']}   第 {r['ep']} 集   {clock(r['start'])} – {clock(r['stop'])}",
             f"源片 F{r['first']}–{r['last']}   {r['angle']}"]
    if 'poses' not in r:
        lines += [f"{r['actor']} · {r['scale']} · 重点 F{r['focus']}", r['tags'],
                  '参考  '+r['usage'], '遮挡  '+r['occlusion'], '特效  '+r['fire'],
                  '镜头  '+r['camera'], '场景  '+r['scene'], '核对  '+r['review']+' · '+r['confidence'],
                  '精标卡  '+('  '.join(r['cards']) or '无，仅为候选')]
    else:
        lines += [r['subject']+' · '+r['category'], '关联片段  '+r['asset']+' · 可信度 '+r['confidence'],
                  r['side_rule'], '', '节拍（源帧，结尾含在内）']
        for b in r['beats']:
            span = str(b['first']) + (f"–{b['last']}" if b['first'] != b['last'] else '')
            lines.append(f"F{span}  {b['kind']}   {b['note']}")
        for key, label in [('start_motion','起姿'),('observed','观察'),('inferred','推测'),
                           ('timing','时序'),('effects','特效'),('camera','镜头'),
                           ('transfer','可借鉴'),('limitation','局限')]:
            lines.extend(['', label+'   '+r[key]])
        lines += ['', '有标注的帧  '+' · '.join(str(p['frame']) for p in r['poses'])]
    lines += ['', '原作者视频  '+source_link(r['ep'],r['start'])]
    return '\n'.join(lines)


def reposition(pose, x, y, radius, allow_estimate=False):
    """只变换有归一化依据的关节。绝不填补遮挡。"""
    if not all(math.isfinite(z) for z in (x,y,radius)) or radius <= 0:
        raise ValueError('头心和半径必须有限，半径须大于 0')
    for j in pose['joints']:
        if j['u'] is None or j['v'] is None or j['kind'] == '未知':
            continue
        if j['kind'] == '推测' and not allow_estimate:
            continue
        yield j['member']+j['name'], x+j['u']*radius, y+j['v']*radius, j['kind']


def timing(card, fps=30):
    """以每个输出帧的起点，在原片时间戳上向前找最后一个已呈现的源帧。"""
    if 'poses' not in card or not 1 <= fps <= 240:
        raise ValueError('仅适用于精标卡，帧率范围为 1 到 240')
    src='e'+str(card['ep'])
    with (DATA/'镜头读数.csv').open(encoding='utf-8-sig',newline='') as f:
        times={int(t['frame']):round(float(t['pts'])*10000000) for t in csv.DictReader(f)
               if t['source']==src}
    lo,hi=card['first'],card['last']
    series=[times[k] for k in range(lo,hi+1)]
    stops=round(card['stop']*10000000)
    marks={p['frame'] for p in card['poses']}
    last=None
    n=0
    while True:
        t=series[0]+n*10000000//fps
        if t>=stops:break
        frame=lo+bisect.bisect_right(series,t)-1
        beat=next(q for q in card['beats'] if q['first']<=frame<=q['last'])
        yield (n+1,round(n/fps,7),card['ep'],frame,times[frame]/10000000,
               int(last==frame),int(frame in marks),beat['kind'],beat['note'])
        n+=1
        last=frame


def save_timing(card,filename,fps=30):
    rows=list(timing(card,fps))
    with Path(filename).open('x',encoding='utf-8-sig',newline='') as f:
        out=csv.writer(f)
        out.writerow('输出帧 相对秒 集 源帧 源帧PTS秒 重复 有标注 阶段 观察'.split())
        out.writerows(rows)
    return len(rows)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('query',nargs='*',help='动作词或一个编号')
    p.add_argument('--ep',type=int,choices=range(9,15),help='限定集数')
    p.add_argument('--clips',action='store_true',help='查全部候选，默认查精标卡')
    p.add_argument('--frame',type=int,help='精标卡的原集帧号，不能用成片帧号')
    p.add_argument('--head',type=float,nargs=3,metavar=('X','Y','R'),help='换头心和半径，默认用原标注')
    p.add_argument('--estimates',action='store_true',help='另列推测值，默认跳过')
    p.add_argument('--timeline',help='另存精标卡的逐帧节拍 CSV，路径不能已存在')
    p.add_argument('--fps',type=int,default=30,help='时间表的输出帧率，默认 30')
    args=p.parse_args()
    keyword=' '.join(args.query).strip()
    row=BY_ID.get(keyword.upper())
    if args.timeline:
        if not row or 'poses' not in row or args.frame is not None or args.head or args.estimates:
            p.error('请用精标卡编号导出整条时间表，不能同时换算单帧')
        if args.ep and row['ep']!=args.ep:
            p.error('集数与编号不一致')
        try:
            print('已写入',save_timing(row,args.timeline,args.fps),'帧')
        except FileExistsError:
            p.error('已有同名文件，请换个名字')
        except (OSError,ValueError) as e:
            p.error(str(e))
        return
    if row:
        if args.ep and row['ep'] != args.ep:
            p.error('集数与编号不一致')
        if args.frame is None:
            if args.head or args.estimates:
                p.error('请给出 --frame')
            print(describe(row))
            return
        pose=next((k for k in row.get('poses',[]) if k['frame']==args.frame),None)
        if not pose:
            p.error('请给出精标卡编号和已标帧。可用帧号 '+str([q['frame'] for q in row.get('poses',[])]))
        print(row['id'],clock(pose['pts']),pose['note'])
        if pose['r'] is None:
            print('这帧缺头部尺度，无法可靠换算。原像素见关节点.csv。')
            return
        try:
            loc=args.head or (pose['hx'],pose['hy'],pose['r'])
            print('头心与半径',*loc)
            result=list(reposition(pose,*loc,args.estimates))
            for key,x,y,quality in result:
                print(f'{key}  {x:8.2f}  {y:8.2f}  {quality}')
            print(f'列出 {len(result)}/12 个点。缺失值未补。')
        except ValueError as e:
            p.error(str(e))
        return
    if args.frame is not None or args.head or args.estimates:
        p.error('请给出精标卡编号，例如 C09-AC')
    result=search(keyword,args.ep,not args.clips)
    print('候选' if args.clips else '精标',len(result))
    if not result:
        print(WARNING if any(w in keyword for w in FIGHT) else EMPTY)
    for r in result:
        print(summary(r))


if __name__=='__main__':
    main()
