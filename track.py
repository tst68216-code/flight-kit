"""只读二维轨迹 CSV。列 f,x,y,r 为显示帧、参考点像素、同口径尺度。不会做动画或给自然度评分。"""
import argparse,sys,math,csv,statistics
from pathlib import Path
DATA = Path(__file__).resolve().parent / "data"
def csvread(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))
def num(s):
    if s is None or str(s).strip() in ('','—','NA','null'):return None
    n=float(s)
    if not math.isfinite(n):raise ValueError('数值必须有限')
    return n
def disp(x):
    return '—' if x is None else f'{x:.4f}'
def pair(r,p):return [num(r.get(k)) for k in p]
def delta(p,q):return None if None in p or None in q else math.hypot(p[0]-q[0],p[1]-q[1])
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('表',help='分版 或自己的 CSV 路径')
    ap.add_argument('代号',help='source 列的值。单片缺 source 列时填 -')
    ap.add_argument('起',type=int);ap.add_argument('止',type=int)
    ap.add_argument('--焦距',type=float,help='仅固定焦距、尺度可比较时使用，如 1100')
    ap.add_argument('--频率',type=float,help='无 time 秒列时的恒定帧率，缺省以帧为单位')
    ap.add_argument('--参考',default='x,y,r',help='跟踪点的两列与尺度列')
    ap.add_argument('--局部',help='同一帧一对屏幕像素列，转到跟踪点局部空间')
    ap.add_argument('--触点',help='实际触点 X,Y 和随时间投影的期望 X,Y，共 4 列，单位 px')
    ap.add_argument('--只看峰值',action='store_true')
    z=ap.parse_args()
    p=DATA/'分版轨迹.csv' if z.表=='分版' else Path(z.表)
    if p.suffix.lower()!='.csv' or not p.is_file():raise ValueError('输入应为已有 CSV 文件')
    if z.起<1 or z.止<=z.起:raise ValueError('至少两个相邻帧，首帧 ≥ 1')
    if any(x is not None and (not math.isfinite(x) or x<=0) for x in [z.焦距,z.频率]):raise ValueError('焦距与帧率须为正数')
    rows=csvread(p)
    if not rows:raise ValueError('空表')
    ref=z.参考.split(',');loc=z.局部.split(',') if z.局部 else []
    sub=z.触点.split(',') if z.触点 else []
    if len(ref)!=3 or len(loc) not in (0,2) or len(sub) not in (0,4):raise ValueError('参数用英文逗号分隔')
    for k in ['f']+ref+loc+sub:
        if k not in rows[0]:raise ValueError('缺列 '+k)
    if 'source' not in rows[0] and z.代号!='-':raise ValueError('单片缺 source 列时填 -')
    time='time' in rows[0]
    if time and z.频率:raise ValueError('已有 time 秒列，无需另给频率')
    rows=[r for r in rows if r.get('source','-')==z.代号 and z.起<=int(r['f'])<=z.止]
    if len(rows)!=z.止-z.起+1 or any(int(r['f'])!=z.起+i for i,r in enumerate(rows)):
        raise ValueError('应为同一镜头连续递增、无重复的显示帧，不能直接跨缺失段或剪辑点求差。')
    per='秒' if time or z.频率 else '帧'
    print('参考 '+z.参考+'  速度按每'+per+'。差分值记在区间结束帧。— 是没有读数。')
    heads=['F','步长px','平面速','速率差']
    if z.焦距:heads+=['进深接近速']
    if loc:heads+=['u','v','局部步长R']
    if sub:heads+=['触点误差px','误差R']
    if not z.只看峰值:print('\t'.join(heads))
    got=[];prev=None
    for row in rows:
        f=int(row['f']);x,y,r=pair(row,ref)
        t=num(row.get('time')) if time else (f-1)/(z.频率 or 1)
        if t is None or (prev and prev[0]>=t):raise ValueError('时间必须完整且严格递增')
        if r is not None and r<=0:raise ValueError('尺度应大于 0 或留空')
        if (x is None or y is None) and r is not None:print('提示　F'+str(f)+' 缺少参考点，平移差分留空')
        dist=v=dd=approach=m=None;uv=[None,None]
        if loc:
            a,b=pair(row,loc)
            if None not in (x,y,r,a,b):uv=[(a-x)/r,(b-y)/r]
        if prev:
            tp,xp,yp,rp,vp,up=prev
            dt=t-tp;dist=delta((x,y),(xp,yp))
            if dist is not None:
                v=dist/dt;dd=v-vp if vp is not None else None
            if z.焦距 and r and rp:approach=z.焦距*(1/rp-1/r)/dt
            m=delta(uv,up)
        res=[dist,v,dd]
        if z.焦距:res.append(approach)
        if loc:res.extend([*uv,m])
        if sub:
            cols=pair(row,sub);e=delta(cols[:2],cols[2:])
            res.extend([e,e/r if r and e is not None else None])
        if not z.只看峰值:print(str(f)+'\t'+'\t'.join(map(disp,res)))
        got.append((f,res));prev=(t,x,y,r,v,uv)
    for i,key in enumerate(heads[1:]):
        pairs=[(q[i],n) for n,q in got if q[i] is not None]
        if not pairs:print(key,'无有效读数');continue
        lo=min(pairs,key=lambda a:a[0]);hi=max(pairs,key=lambda a:a[0])
        print(f"{key}  最小 {disp(lo[0])} F{lo[1]}  最大 {disp(hi[0])} F{hi[1]}  中位 {disp(statistics.median(p[0] for p in pairs))}  有效 {len(pairs)}/{len(got)}")
    print('速率差是相邻标量速率之差，不含转向。速度含镜头贡献。请带邻帧核查极值、缺测和遮挡。')
if __name__=='__main__':
    try:main()
    except (ValueError,KeyError,TypeError,OSError) as e:sys.exit('无法量测。'+str(e))
