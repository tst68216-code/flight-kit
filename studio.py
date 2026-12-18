"""桌面查阅工具。运行 python studio.py；只用本地数据，不会修改索引。"""
import tkinter as tk
from tkinter import ttk, colorchooser, filedialog, messagebox
import csv
import motion
import flame

INK='#182739'
BLUE='#185b92'
MUTED='#516986'
BG='#f3f6fa'
PAPER='#ffffff'
FONT='Microsoft YaHei UI'
QUALITY={'可见':'#05765a','局部':'#317ec3','轮廓':'#845bb6','推测':'#b36913'}
OPTIONS=['精标动作','候选片段']


def label(parent,text,size=10,color=INK,bold=False,**kw):
    return tk.Label(parent,text=text,fg=color,bg=parent.cget('background'),
                    font=(FONT,size,'bold' if bold else 'normal'),anchor='w',**kw)


def row(parent,bg=BG,fill='x',**kw):
    item=tk.Frame(parent,bg=bg)
    item.pack(fill=fill,**kw)
    return item


def button(parent,text,command,**kw):
    item=ttk.Button(parent,text=text,command=command)
    item.pack(side='left',padx=(0,6),**kw)
    return item


def copy_link(widget,ep,seconds):
    link=motion.source_link(ep,seconds)
    try:
        widget.clipboard_clear()
        widget.clipboard_append(link)
    except tk.TclError:
        messagebox.showinfo('原作者视频',link)
        return
    messagebox.showinfo('已复制原片链接','粘贴到浏览器即可播放。若未自动定位，请跳到 '+motion.clock(float(seconds))+'。')


def draw_pose(canvas,pose,show_inferred=False):
    canvas.delete('all')
    w=max(230,canvas.winfo_width())
    h=max(156,canvas.winfo_height())
    marks=pose['marks']
    pts=[j for j in pose['joints']+marks if j['x'] is not None and j['y'] is not None
         and j['kind']!='未知' and (show_inferred or j['kind']!='推测')]
    r=pose['r']
    head=r and pose['hx'] is not None and pose['hy'] is not None
    xy=[(p['x'],p['y']) for p in pts]
    if head:
        xy.extend([(pose['hx']-r,pose['hy']-r),(pose['hx']+r,pose['hy']+r)])
    if not xy:
        canvas.create_text(w/2,h/2,text='此帧没有可绘出的测点',fill=MUTED)
        return
    xx,yy=zip(*xy)
    midx,midy=(max(xx)+min(xx))/2,(max(yy)+min(yy))/2
    scale=min((w-70)/max(1,max(xx)-min(xx)),(h-38)/max(1,max(yy)-min(yy)))
    def loc(x,y):return (w/2+scale*(x-midx),h/2+scale*(y-midy))
    if head:
        x,y=loc(pose['hx'],pose['hy'])
        rr=scale*r
        canvas.create_oval(x-rr,y-rr,x+rr,y+rr,outline='#526a84',width=2,dash=(4,2))
    pos={(p['member'],p['name']):p for p in pts if 'member' in p}
    for side in ['左','右']:
        for limb,chain in [('臂','肩肘腕'),('腿','髋膝踝')]:
            for a,b in zip(chain,chain[1:]):
                j,k=pos.get((side+limb,a)),pos.get((side+limb,b))
                if j and k:
                    canvas.create_line(*loc(j['x'],j['y']),*loc(k['x'],k['y']),
                                       fill='#8ca0b6',width=3,dash=(3,3) if '推测' in (j['kind'],k['kind']) else ())
    for p in pts:
        x,y=loc(p['x'],p['y'])
        col=QUALITY.get(p['kind'],MUTED) if 'member' in p else '#b34554'
        canvas.create_oval(x-3,y-3,x+3,y+3,fill=col,outline='white')
        if p['name'] in ('踝','腕') and 'member' in p:
            canvas.create_text(x+(-7 if x<w/2 else 7),y,text=p['member'][0]+p['name'],
                               anchor='e' if x<w/2 else 'w',fill=col,font=(FONT,9))


class Browser:
    def __init__(self,parent):
        self.frame=None
        toolbar=row(parent,pady=(10,6))
        self.query=tk.StringVar()
        self.ep=tk.StringVar(value='全部集数')
        self.mode=tk.StringVar(value=OPTIONS[0])
        self.est=tk.BooleanVar()
        ttk.Entry(toolbar,textvariable=self.query,width=23).pack(side='left',padx=(0,8))
        for var,values in [(self.mode,OPTIONS),(self.ep,['全部集数']+list(range(9,15)))]:
            ttk.Combobox(toolbar,textvariable=var,values=values,width=9,state='readonly').pack(side='left',padx=(0,8))
        for q in ['正面 加速','反冲','起势','转身','镜头']:
            button(toolbar,q,lambda x=q:self.go(x))
        button(toolbar,'重置',lambda:self.go(''))
        actions=row(parent,pady=(0,6))
        self.source_button=button(actions,'复制原片链接',self.copy_source)
        self.total=label(actions,'',9,MUTED)
        self.total.pack(side='left',fill='x')
        body=row(parent,fill='both',expand=True)
        left=tk.Frame(body,bg=PAPER,width=284)
        left.pack(side='left',fill='y')
        left.pack_propagate(False)
        self.box=tk.Listbox(left,font=(FONT,10),bg=PAPER,fg=INK,bd=0,highlightthickness=0,
            activestyle='none',selectbackground='#dbeafb',selectforeground=INK,exportselection=False)
        sb=ttk.Scrollbar(left,command=self.box.yview)
        sb.pack(side='right',fill='y')
        self.box.configure(yscrollcommand=sb.set)
        self.box.pack(fill='both',expand=True,pady=6,padx=4)
        self.box.bind('<<ListboxSelect>>',self.selected)
        right=tk.Frame(body,bg=BG)
        right.pack(side='right',fill='both',expand=True,padx=(10,0))
        self.plot=row(right,bg=PAPER)
        opts=row(self.plot,bg=PAPER,padx=8,pady=4)
        self.info=label(opts,'',10,BLUE,True)
        self.info.pack(side='left')
        ttk.Checkbutton(opts,text='显示推测点',variable=self.est,command=self.redraw).pack(side='right')
        self.graph=tk.Canvas(self.plot,bg='#f6f9fd',height=192,highlightthickness=0)
        self.graph.pack(fill='x',padx=8)
        self.graph.bind('<Configure>',self.redraw)
        tools=row(self.plot,bg=PAPER,pady=4,padx=8)
        button(tools,'上一张',lambda:self.step(-1))
        button(tools,'下一张',lambda:self.step(1))
        button(tools,'导出节拍表 · 30 fps',self.export)
        self.scrub=ttk.Scale(tools,from_=0,to=1,command=self.seek)
        self.scrub.pack(fill='x',expand=True,padx=6,pady=4)
        notes=row(self.plot,bg=PAPER,padx=6)
        for k,col in list(QUALITY.items())+[('参考点','#b34554')]:
            label(notes,'● '+k,9,col).pack(side='left',padx=5)
        label(notes,'每张独立缩放，空缺不补点',9,MUTED).pack(side='right')
        self.note=label(self.plot,'',9,INK,justify='left',wraplength=590)
        self.note.pack(fill='x',padx=10,pady=4)
        self.content=row(right,bg=PAPER,fill='both',expand=True,pady=(8,0))
        self.detail=tk.Text(self.content,width=20,height=6,padx=13,pady=10,wrap='char',font=(FONT,10),
                            bg=PAPER,fg=INK,spacing3=5,relief='flat',highlightthickness=0)
        bar=ttk.Scrollbar(self.content,command=self.detail.yview)
        bar.pack(side='right',fill='y')
        self.detail.config(yscrollcommand=bar.set)
        self.detail.pack(fill='both',expand=True)
        self.detail.tag_configure('title',foreground=BLUE,font=(FONT,12,'bold'))
        for v in (self.ep,self.mode,self.query):
            v.trace_add('write',self.reload)
        self.reload()

    def go(self,text):
        self.ep.set('全部集数')
        self.mode.set(OPTIONS[0])
        self.query.set(text)

    def show(self,text):
        self.detail.config(state='normal')
        self.detail.delete('1.0','end')
        self.detail.insert('1.0',text)
        self.detail.tag_add('title','1.0','1.end')
        self.detail.config(state='disabled')
        self.detail.yview_moveto(0)

    def reload(self,*_):
        query=self.query.get().strip()
        ep=self.ep.get()
        card=self.mode.get()==OPTIONS[0]
        self.results=motion.search(query,int(ep) if ep.isdigit() else None,card)
        self.box.delete(0,'end')
        for r in self.results:
            self.box.insert('end',f" {r['id']}   {r['title']}")
        self.total.config(text=f"  {len(self.results)} 条匹配    ·    多个词用空格隔开    ·    精标 40 条来自 28 个候选片段    ·    库中没有成套格斗编排")
        if not self.results:
            self.frame=None
            self.plot.pack_forget()
            self.show('没有匹配项\n'+motion.EMPTY+'\n\n'+motion.WARNING)
            return
        self.box.selection_set(0)
        self.box.yview_moveto(0)
        self.selected()

    def selected(self,*_):
        sel=self.box.curselection()
        if not sel or not self.results:return
        r=self.results[sel[0]]
        self.show(motion.describe(r))
        self.poses=r.get('poses',[])
        self.frame=None
        if not self.poses:
            self.plot.pack_forget()
            return
        self.plot.pack(before=self.content,fill='x')
        self.scrub.configure(to=max(1,len(self.poses)-1))
        self.scrub.set(0)
        self.seek(0)

    def copy_source(self):
        sel=self.box.curselection()
        if sel and self.results:
            r=self.results[sel[0]]
            copy_link(self.box,r['ep'],r['start'])

    def seek(self,value):
        if not self.poses:return
        i=min(len(self.poses)-1,max(0,round(float(value))))
        self.frame=self.poses[i]
        self.info.config(text=f"源片 F{self.frame['frame']}   {motion.clock(self.frame['pts'])}    ·    标注 {i+1} / {len(self.poses)}")
        self.note.config(text=self.frame['note'] or '未附帧备注')
        self.redraw()

    def export(self):
        if not self.box.curselection():return
        card=self.results[self.box.curselection()[0]]
        path=filedialog.asksaveasfilename(title='保存节拍表',defaultextension='.csv',
                                          initialfile=card['id']+'-30fps.csv',filetypes=[('节拍表','*.csv')])
        if path:
            try:n=motion.save_timing(card,path)
            except FileExistsError:messagebox.showinfo('文件已存在','不会覆盖已有文件，请使用新文件名。')
            except (OSError,ValueError) as e:messagebox.showerror('未完成',str(e))
            else:messagebox.showinfo('完成',f'已保存 {n} 帧的时间表。重复帧按源片时间戳保留。')

    def step(self,amount):
        self.scrub.set(min(len(self.poses)-1,max(0,round(self.scrub.get())+amount)))

    def redraw(self,*_):
        if self.frame:draw_pose(self.graph,self.frame,self.est.get())


class Palette:
    def __init__(self,parent):
        self.color=tk.StringVar(value='#6929FF')
        self.frame=tk.StringVar(value='1')
        self.loop=tk.BooleanVar()
        self.layer=tk.StringVar(value=flame.LAYERS[0])
        self.count=tk.StringVar(value='120')
        label(parent,'火焰调色室   /   分层配色',16,INK,True).pack(anchor='w',pady=(20,6))
        label(parent,'输入十六进制颜色或 RGB。色环按 30 帧/秒取样，每 120 帧重复。',10,MUTED).pack(anchor='w')
        line=row(parent,pady=(14,10))
        ttk.Entry(line,textvariable=self.color,width=16).pack(side='left',padx=(0,8))
        button(line,'选色',self.pick)
        button(line,'金色',lambda:self.select(flame.DEFAULT))
        button(line,'紫色',lambda:self.select('#6929FF'))
        ttk.Checkbutton(line,variable=self.loop,text='彩虹').pack(side='left',padx=9)
        label(line,'起始帧').pack(side='left')
        ttk.Spinbox(line,from_=1,to=99999,textvariable=self.frame,width=8).pack(side='left',padx=5)
        self.swatches=tk.Canvas(parent,height=132,highlightthickness=0,bg=BG)
        self.swatches.pack(fill='x')
        self.swatches.bind('<Configure>',self.render)
        self.strip=tk.Canvas(parent,height=36,bg=BG,highlightthickness=0,cursor='hand2')
        self.strip.pack(fill='x',pady=(8,3))
        self.strip.bind('<Configure>',self.render)
        self.strip.bind('<Button-1>',self.sample)
        self.strip.bind('<B1-Motion>',self.sample)
        self.status=label(parent,'',10,BLUE)
        self.status.pack(fill='x',pady=(0,12))
        export=row(parent,bg=PAPER,pady=(2,10))
        grouping=row(export,bg=PAPER,padx=12,pady=10)
        label(grouping,'导出色表',11,INK,True).pack(side='left',padx=(0,15))
        ttk.Entry(grouping,textvariable=self.count,width=7).pack(side='left')
        label(grouping,'帧').pack(side='left',padx=8)
        button(grouping,'另存 CSV',self.export)
        label(export,'  CSV 包含帧号、时间和五层颜色，可直接复制到自己的工程。',10,MUTED).pack(anchor='w',padx=6,pady=(0,12))
        png=row(parent,bg=PAPER)
        grouping=row(png,bg=PAPER,padx=12,pady=10)
        label(grouping,'单层染色',11,INK,True).pack(side='left',padx=(0,15))
        ttk.Combobox(grouping,textvariable=self.layer,values=flame.LAYERS,width=9,state='readonly').pack(side='left',padx=(0,8))
        button(grouping,'选透明 PNG',self.convert)
        label(png,'仅用于已经分离的火焰图层。保留原透明度，整个图层使用一种颜色。需要安装 Pillow。',10,MUTED).pack(anchor='w',padx=12,pady=(0,12))
        label(parent,'批量处理序列可运行 flame.py。工具不会从合成视频中自动抠出火焰。',10,MUTED).pack(anchor='w',pady=10)
        for v in (self.color,self.frame,self.loop):v.trace_add('write',self.render)
        self.render()

    def sample(self,event):
        self.loop.set(True)
        self.frame.set(str(min(120,max(1,int(event.x*120/max(1,event.widget.winfo_width()))+1))))

    def select(self,value):
        self.loop.set(False)
        self.color.set(value)

    def pick(self):
        try:original=flame.hexcolor(flame.parse(self.color.get()))
        except ValueError:original=flame.DEFAULT
        shade=colorchooser.askcolor(color=original,title='选择主色')[1]
        if shade:self.select(shade)

    def args(self):
        return self.color.get(),int(self.frame.get()),self.loop.get(),30

    def render(self,*_):
        bar=self.strip
        w=max(120,bar.winfo_width())
        bar.delete('all')
        for i,h in enumerate(flame.WHEEL):
            bar.create_rectangle(i*w/120,0,(i+1)*w/120,30,width=0,fill=h)
        sw=self.swatches
        sw.delete('all')
        try:
            palette=flame.colors(*self.args())
        except ValueError:
            self.status.config(text='请输入有效颜色与正整数帧号。')
            return
        if self.loop.get():
            x=((int(self.frame.get())-1)%120+.5)*w/120
            bar.create_line(x,0,x,33,fill='black',width=4)
            bar.create_line(x,0,x,33,fill='white',width=2)
        width=sw.winfo_width()/5
        for i,(rgb,alpha) in enumerate(palette):
            x=i*width
            h=flame.hexcolor(rgb)
            sw.create_rectangle(x,0,x+width-5,130,width=0,fill=PAPER)
            sw.create_rectangle(x,0,x+width-5,75,width=0,fill=h)
            sw.create_text(x+12,92,text=flame.LAYERS[i]+'   '+str(round(alpha*100))+'%',fill=INK,font=(FONT,10,'bold'),anchor='w')
            sw.create_text(x+12,115,text=h,fill=MUTED,font=(FONT,10),anchor='w')
        self.status.config(text='点击色带可定位彩虹帧。   主色 RGB   '+', '.join(map(str,palette[0][0])))

    def export(self):
        path=filedialog.asksaveasfilename(title='选择新文件名',defaultextension='.csv',filetypes=[('色表','*.csv')])
        if path:self.run(lambda:flame.table(path,*self.args(),int(self.count.get())))

    def convert(self):
        path=filedialog.askopenfilename(title='选择已分离的图层',filetypes=[('透明图层','*.png')])
        if not path:return
        target=filedialog.asksaveasfilename(title='另存为新图层',defaultextension='.png',initialfile=Path(path).stem+'-tint.png',filetypes=[('透明图层','*.png')])
        if target:self.run(lambda:flame.convert(path,target,*self.args(),flame.KEYS[flame.LAYERS.index(self.layer.get())]))

    def run(self,action):
        try:action()
        except FileExistsError:messagebox.showinfo('文件已存在','不会覆盖已有文件，请使用新文件名。')
        except (OSError,ValueError) as e:messagebox.showerror('未完成',str(e))
        else:messagebox.showinfo('完成','已导出到所选位置。')


class Takes:
    """查找七段曾经使用的真实重帧，和按新起点生成的节拍表分开显示。"""
    def __init__(self,parent):
        def rows(name):
            with (motion.DATA/(name+'.csv')).open(encoding='utf-8-sig',newline='') as f:
                return list(csv.DictReader(f))
        self.tracks=rows('飞行逐帧表')
        self.notes=rows('短段节拍')
        self.choices={a['tags']+'   /   '+a['source']:a['source'] for a in rows('飞行短段')}
        self.name=tk.StringVar(value=next(iter(self.choices)))
        line=row(parent,pady=(13,8))
        label(line,'短段',11,INK,True).pack(side='left',padx=5)
        ttk.Combobox(line,textvariable=self.name,values=list(self.choices),state='readonly',
                     width=31).pack(side='left',padx=8)
        button(line,'复制原片链接',self.copy_source)
        self.summary=label(line,'',10,BLUE)
        self.summary.pack(side='left')
        label(parent,'一行对应原短段的一张显示帧。重帧只指再次使用同一源帧。空白和横线表示没有可靠读数。',10,MUTED).pack(anchor='w')
        body=row(parent,fill='both',expand=True,pady=10)
        headers=('短段 F','正片 F','正片时间','重复','阶段','头半径 px','手距 R','白芯 px')
        self.grid=ttk.Treeview(body,columns=headers,show='headings',selectmode='browse',height=10)
        for head,w in zip(headers,[70,74,105,57,174,90,78,78]):
            self.grid.column(head,width=w,minwidth=45,anchor='center')
            self.grid.heading(head,text=head)
        self.grid.tag_configure('repeat',background='#e7f2fe')
        scrollbar=ttk.Scrollbar(body,command=self.grid.yview)
        scrollbar.pack(side='right',fill='y')
        self.grid.configure(yscrollcommand=scrollbar.set)
        self.grid.pack(fill='both',expand=True)
        self.details=label(parent,'',10,INK,justify='left',wraplength=824,height=5)
        self.details.pack(fill='x')
        self.grid.bind('<<TreeviewSelect>>',self.describe)
        self.name.trace_add('write',self.refresh)
        self.refresh()

    def copy_source(self):
        selection=self.grid.selection()
        if selection:
            r=self.current[int(selection[0])-1]
            copy_link(self.grid,r['episode'][1:],r['pts_s'])

    def refresh(self,*_):
        clip=self.choices[self.name.get()]
        self.current=[r for r in self.tracks if r['source']==clip]
        self.grid.delete(*self.grid.get_children())
        n=sum(r['repeat']=='1' for r in self.current)
        self.summary.config(text=f"第 {self.current[0]['episode'][1:]} 集     {len(self.current)} 张显示帧     其中 {n} 张重帧")
        for r in self.current:
            repeat=r['repeat']=='1'
            dist='—'
            if r['LH_u'] and r['RH_u']:
                dist=f"{abs(float(r['LH_u'])-float(r['RH_u'])):.2f}"
            radius=f"{float(r['r']):.2f}" if r['r'] else '—'
            self.grid.insert('','end',iid=r['f'],values=(r['f'],r['ep_frame'],
                motion.clock(float(r['pts_s'])),'是' if repeat else '',r['phase'] or '—',
                radius,dist,r['core_px'] or '—'),tags=('repeat',) if repeat else ())
        first='65' if clip=='acc' else '1'
        self.grid.selection_set(first)
        self.grid.see('70' if clip=='acc' else first)
        self.describe()

    def describe(self,*_):
        selected=self.grid.selection()
        if not selected:return
        k=int(selected[0])
        r=self.current[k-1]
        obs=next((b['observation'] for b in self.notes if b['source']==r['source']
                  and int(b['first'])<=k<=int(b['last'])),'这张只有部分读数或帧号对应。')
        points=[]
        for title,key in [('左手','LH'),('右手','RH'),('左脚','LF'),('右脚','RF')]:
            if r[key+'_u'] and r[key+'_v']:
                points.append(f"{title} ({float(r[key+'_u']):.2f}, {float(r[key+'_v']):.2f})")
        text='    '.join(points) if points else '没有可用的归一化手脚端点。'
        self.details.config(text=f"F{k}   {obs}\n{text}\n手距是水平间距。端点以画面左右区分，用头圈中线横半径作单位。")


def build(root):
    root.title('疾飞  /  动作参考与火焰配色')
    width=max(880,min(1110,root.winfo_screenwidth()-48))
    height=max(650,min(808,root.winfo_screenheight()-90))
    root.geometry(f'{width}x{height}')
    root.minsize(880,650)
    root.config(bg=BG)
    style=ttk.Style(root)
    style.theme_use('clam')
    style.configure('.',font=(FONT,10))
    style.configure('TButton',padding=(6,4),background=PAPER,foreground=INK)
    style.configure('TNotebook.Tab',padding=(16,6))
    style.map('TNotebook.Tab',background=[('selected',BLUE)],foreground=[('selected','white')])
    title=row(root,bg=INK)
    label(title,'疾飞     /     制作参考',14,'white',True).pack(side='left',padx=16,pady=9)
    label(title,'第 9–14 集     ·     时间码按本次素材版本记录     ·     不含原片',9,'#c5d9ee').pack(side='right',padx=14)
    pages=ttk.Notebook(root)
    pages.pack(fill='both',expand=True,padx=14,pady=10)
    sections=[]
    for name in ('动作检索','七段逐帧对照','火焰调色室'):
        panel=tk.Frame(pages,bg=BG,padx=10,pady=5)
        pages.add(panel,text=name)
        sections.append(panel)
    return Browser(sections[0]),Takes(sections[1]),Palette(sections[2])


def main():
    app=tk.Tk()
    ui=build(app)
    app.mainloop()


if __name__=='__main__':
    main()
