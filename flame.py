"""火焰调色室 · 离线图层工具。只读原始图层；输出新文件。"""
import argparse
import csv
import math
import re
from pathlib import Path

DATA = Path(__file__).resolve().parent / 'data'
with (DATA/'彩虹色表.csv').open(encoding='utf-8-sig',newline='') as file:
    WHEEL = tuple(row['hex'] for row in csv.DictReader(file))
DEFAULT = '#ffc52a'
LAYERS = ('主色','外焰','焰丝','薄雾','白芯')
KEYS = ('base','shell','streak','haze','core')


def parse(value):
    value = value.strip().replace('，',',')
    if re.fullmatch(r'#?[\da-fA-F]{6}',value,re.ASCII):
        return tuple(bytes.fromhex(value.lstrip('#')))
    fields = value.split(',')
    if len(fields) == 3 and all(re.fullmatch('[0-9]{1,3}',x.strip()) and int(x)<=255 for x in fields):
        return tuple(map(int,fields))
    raise ValueError('颜色请填 #6929ff 或 105,41,255')


def hexcolor(rgb):
    return '#'+bytes(rgb).hex().upper()


def blend(a,b,t):
    return tuple(math.floor(x*(1-t)+y*t+.5) for x,y in zip(a,b))


def colors(value=DEFAULT, frame=1, rainbow=False, fps=30):
    """一帧的五层颜色。沿用远飞段的颜色系数。返回 (RGB, 不透明度)。"""
    if frame < 1 or not isinstance(frame,int) or not isinstance(fps,int) or fps<1:
        raise ValueError('帧号和帧率必须是正整数')
    base = parse(WHEEL[((frame-1)*30//fps)%len(WHEEL)] if rainbow else value)
    return ((base,1.),(blend(base,(255,239,107),.14),1.),
            (blend(base,(255,225,80),.34),.73),(blend(base,(255,255,250),.13),.24),
            ((255,255,245),1.))


def table(path,value,frame,rainbow,fps,count):
    if count < 1 or count>100000:
        raise ValueError('请导出 1–100000 帧')
    colors(value,frame,rainbow,fps)
    with Path(path).open('x',encoding='utf-8-sig',newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['frame','seconds',*KEYS])
        for i in range(frame,frame+count):
            writer.writerow([i,round((i-1)/fps,7),*(hexcolor(c) for c,_ in colors(value,i,rainbow,fps))])


def read_pixels(src):
    try:
        from PIL import Image
    except ImportError:
        raise ValueError('处理 PNG 需要 Pillow，可运行 python -m pip install Pillow') from None
    with Image.open(src) as image:
        if image.format!='PNG' or getattr(image,'is_animated',False):
            raise ValueError('请选一张静态透明 PNG 图层')
        if 'A' not in image.getbands() and 'transparency' not in image.info:
            raise ValueError('需要透明图层，整张合成图无法分离火焰')
        result=image.convert('RGBA')
    if result.getchannel('A').getextrema()==(255,255):
        raise ValueError('图层完全不透明，请先分离火焰')
    result.info.clear()
    return result


def tinted(src,palette,layer='base'):
    """将一张图层按遮罩染色。原有 alpha 已包含强弱，不二次乘层透明度。"""
    image=read_pixels(src)
    color=palette[KEYS.index(layer)][0]
    from PIL import Image
    out=Image.new('RGBA',image.size,(*color,255))
    out.putalpha(image.getchannel('A'))
    return out


def convert(source,target,value,frame,rainbow,fps,layer):
    src,dst=Path(source),Path(target)
    if src.is_file():
        if dst.suffix.lower()!='.png':
            raise ValueError('单帧输出请选择 .png')
        image=tinted(src,colors(value,frame,rainbow,fps),layer)
        with dst.open('xb') as f:
            image.save(f,format='PNG')
        return 1
    if not src.is_dir():
        raise ValueError('找不到输入路径')
    def sortkey(f):
        return [int(x) if x.isdigit() else x.lower() for x in re.split(r'([0-9]+)',f.name)]
    names=sorted([f for f in src.iterdir() if f.is_file() and f.suffix.lower()=='.png'],key=sortkey)
    if not names:
        raise ValueError('输入文件夹里没有 PNG')
    if dst.exists():
        raise FileExistsError('请指定一个尚不存在的输出目录')
    colors(value,frame,rainbow,fps)
    dst.mkdir()
    for offset,f in enumerate(names):
        convert(f,dst/f.name,value,frame+offset,rainbow,fps,layer)
    return len(names)


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--color',default=DEFAULT,help='主色，例如 105,41,255')
    p.add_argument('--rainbow',action='store_true',help='使用四秒色环，忽略单色')
    p.add_argument('--frame',type=int,default=1,help='从第几帧开始，首帧为 1')
    p.add_argument('--fps',type=int,default=30)
    p.add_argument('--count',type=int,default=120,help='只影响 CSV 行数')
    p.add_argument('--layer',choices=KEYS,default='base')
    opt=p.add_mutually_exclusive_group()
    opt.add_argument('--csv',help='导出新的 CSV 色表')
    opt.add_argument('--png',nargs=2,metavar=('INPUT','OUTPUT'),help='一张透明 PNG 或一组同层序列')
    a=p.parse_args()
    try:
        if a.csv:
            table(a.csv,a.color,a.frame,a.rainbow,a.fps,a.count)
            print('已写入',a.count,'帧色表')
        elif a.png:
            print('已处理',convert(*a.png,a.color,a.frame,a.rainbow,a.fps,a.layer),'张')
        else:
            for title,key,(rgb,opacity) in zip(LAYERS,KEYS,colors(a.color,a.frame,a.rainbow,a.fps)):
                print(title,key,hexcolor(rgb),rgb,'建议不透明度',opacity)
    except FileExistsError:
        p.error('已有同名文件或目录，请使用新名称')
    except (ValueError,OSError) as e:
        p.error(str(e))


if __name__=='__main__':
    main()
