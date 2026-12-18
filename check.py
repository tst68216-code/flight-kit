"""从打包内容自身复核数据与工具。运行 python -B check.py。"""
import csv
from collections import Counter
from importlib.util import find_spec
from pathlib import Path
import tempfile
import unittest
import flame
import motion as m


def records(name):
    with (m.DATA / (name+'.csv')).open(encoding='utf-8-sig',newline='') as f:
        return list(csv.DictReader(f))


class TestKit(unittest.TestCase):
    def test_sets(self):
        self.assertEqual(len(m.CLIPS),270)
        self.assertEqual(len(m.CARDS),40)
        self.assertEqual(len(m.BY_ID),310)
        self.assertEqual(len({c['asset'] for c in m.CARDS}),28)
        self.assertEqual(sum(len(c['beats']) for c in m.CARDS),220)
        self.assertEqual([sum(s['ep']==i for s in m.CLIPS) for i in range(9,15)],[70,41,39,33,42,45])
        self.assertEqual(len(records('分版轨迹')),6464)
        self.assertEqual(len(records('镜头读数')),1707)
        self.assertEqual(sum(len(records('读数/'+t.stem)) for t in (m.DATA/'读数').glob('*.csv')),479)
        for a in m.CLIPS+m.CARDS:
            self.assertIn(a['id'],m.describe(a))
            self.assertLess(a['start'],a['stop'])
        for a in m.CARDS:
            self.assertIn(a['id'],m.BY_ID[a['asset']]['cards'])
            expected=list(range(a['first'],a['last']+1))
            covered=[i for b in a['beats'] for i in range(b['first'],b['last']+1)]
            self.assertEqual(expected,covered)
            frames=[p['frame'] for p in a['poses']]
            self.assertEqual(frames,sorted(set(frames)))
            self.assertTrue(set(frames).issubset(expected))
            converted=list(m.timing(a))
            self.assertEqual([r[3] for r in converted if not r[5]],expected)

    def test_joints(self):
        poses=[(c['ep'],p) for c in m.CARDS for p in c['poses']]
        self.assertEqual(len(poses),295)
        self.assertEqual(len(set((ep,p['frame']) for ep,p in poses)),245)
        self.assertEqual(sum(p['r'] is not None for _,p in poses),261)
        self.assertEqual(sum(len(p['marks']) for _,p in poses),376)
        self.assertEqual(len(records('关节点')),3540)
        counts=Counter(j['kind'] for _,p in poses for j in p['joints'])
        self.assertEqual(counts,{'未知':1356,'可见':1329,'局部':435,'轮廓':327,'推测':93})
        for _,p in poses:
            for _,x,y,kind in m.reposition(p,0,0,1):
                self.assertNotIn(kind,['推测','未知'])
        p=next(k for k in m.BY_ID['C09-AC']['poses'] if k['frame']==1253)
        result=list(m.reposition(p,500,300,50))
        self.assertEqual(len(result),10)
        self.assertAlmostEqual(next(row[1] for row in result if row[0]=='左臂腕'),424.41,places=2)
        with self.assertRaises(ValueError):list(m.reposition(p,0,0,0))

    def test_history(self):
        rows=records('飞行逐帧表')
        self.assertEqual(len(rows),510)
        self.assertEqual(len({(r['episode'],r['ep_frame']) for r in rows}),306)
        seq=[r for r in rows if r['source']=='acc']
        self.assertEqual([int(r['ep_frame']) for r in seq[62:66]],[1251,1251,1252,1253])
        self.assertEqual([r['core_px'] for r in seq[64:66]],['14866','27450'])
        self.assertEqual(len([r for r in rows if r['LH_status']]),193)

    def test_queries(self):
        self.assertEqual([r['id'] for r in m.search('正面 加速')],['C09-AC'])
        self.assertEqual(m.search('打斗'),[])
        self.assertEqual(m.search('格挡',cards=False),[])
        self.assertEqual(len(m.search('',14)),16)
        self.assertEqual(len(m.search('',9,False)),70)

    def test_reference_links(self):
        self.assertEqual(set(m.EPISODES),set(range(9,15)))
        self.assertEqual(len(set(m.EPISODES.values())),6)
        self.assertTrue(m.source_link(9,0).endswith('?t=0'))
        self.assertTrue(m.source_link(9,51.968).endswith('?t=50'))
        for name,rows in [('片段目录',m.CLIPS), ('动作卡',m.CARDS)]:
            text=(m.DATA.parent/'docs'/(name+'.md')).read_text(encoding='utf-8')
            table=[l for l in text.splitlines() if l.startswith(('|B','|[C'))]
            self.assertEqual(len(table),len(rows))
            for r,line in zip(rows,table):
                self.assertIn(r['id'],line)
                self.assertIn(m.source_link(r['ep'],r['start']),line)
        for row in records('逐帧对应'):
            url=m.source_link(row['episode'][1:],row['pts_s'])
            self.assertIn(m.EPISODES[int(row['episode'][1:])],url)

    def test_palette(self):
        self.assertEqual(flame.parse('105，41，255'),(105,41,255))
        self.assertEqual(flame.colors('#6929ff')[1],((126,69,234),1.))
        self.assertEqual(flame.colors()[4][0],(255,255,245))
        self.assertEqual(len(flame.WHEEL),120)
        for fps in (24,30,60):
            self.assertEqual(flame.colors(rainbow=True,fps=fps),
                             flame.colors(frame=fps*4+1,rainbow=True,fps=fps))
        with self.assertRaises(ValueError):flame.parse('255,400,0')
        with self.assertRaises(ValueError):flame.colors(frame=0)

    def test_save(self):
        with tempfile.TemporaryDirectory() as work:
            path=Path(work)/'测试.csv'
            m.save_timing(m.BY_ID['C09-AC'],path)
            before=path.read_bytes()
            with self.assertRaises(FileExistsError):flame.table(path,'6929ff',1,False,30,10)
            self.assertEqual(path.read_bytes(),before)
            table=Path(work)/'palette.csv'
            flame.table(table,'6929ff',1,True,30,120)
            with table.open(encoding='utf-8-sig') as f:
                self.assertEqual([r['base'].lower() for r in csv.DictReader(f)],list(flame.WHEEL))

    @unittest.skipUnless(find_spec('PIL'),'没有安装可选的 Pillow')
    def test_layer(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as work:
            src=Path(work)/'src'
            dst=Path(work)/'new'
            src.mkdir()
            raw=Image.new('RGBA',(3,1))
            raw.putdata([(5,10,98,0),(33,88,43,117),(99,137,8,255)])
            for f in ('F10.png','F2.png'):raw.save(src/f)
            self.assertEqual(flame.convert(src,dst,'6929ff',1,True,30,'base'),2)
            for n,f in enumerate(('F2.png','F10.png')):
                with Image.open(dst/f) as image:
                    self.assertEqual(image.getchannel('A').tobytes(),raw.getchannel('A').tobytes())
                    self.assertEqual(image.getpixel((1,0))[:3],flame.parse(flame.WHEEL[n]))
            with self.assertRaises(FileExistsError):
                flame.convert(src/'F2.png',src/'F2.png','6929ff',1,False,30,'haze')


if __name__=='__main__':
    unittest.main(verbosity=2)
