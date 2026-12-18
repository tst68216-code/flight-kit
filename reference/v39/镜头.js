// 相机的坐标按本地世界中主角的头圈半径计算。焦距用像素。
// 两个端点从第九版直接求值。原片的叶片转动与机位保持两条独立的时间线。
const HEIGHT_BLACK=21.90, H_REST=12, V_REST=1035, H_FIELD=4.45, V_FIELD=568;
const REST_R=(V_REST-540)/(HEIGHT_BLACK-H_REST-2.947);
const FIELD_R=27.5;
const DOLLY=[
 [466,40],
 [478,40.91],
 [489,41.975],
 [499,43.12],
 [508,44.44],
 [516,45.96],
 [520,46.67],
 [526,47.459],
 [532,48.012],
 [543,48.84],
 [554,49.823],
 [562,50.744],
 [570,51.792],
 [577,52.502],
 [582,52.8],
 [585,52.88462]
];
const baseEnds=[liftState(18,0),liftState(89,0)];
function flatCam(f,time=f){
 const riseStart=baseEnds[0],riseEnd=baseEnds[1];
 const t=unit(165,BRAKED,f),iv=1-t;
 // 横向跟踪、拉远和山丘视差的速率不同，三者共用原来的终点。
 const u=.30*t+.70*t*t*(3-2*t);
 const d=1-(iv*.26+iv**3.67*.74);
 const e=1-(iv*.44+iv**1.95*.56);
 const j=18+71*t;
 const dx=lerp(riseStart.dx,riseEnd.dx,u);
 const mag=lerp(riseStart.mag,riseEnd.mag,d);
 const y=tween(riseStart.elevation,riseEnd.elevation,e);
 const hubs=riseStart.hubs.map((h,k)=>{
   const b=riseEnd.hubs[k],s=[.01677,.01735,.01598,.01641,.01630][k];
   return [lerp(h[0],b[0],u*.87+d*.13),lerp(h[1],b[1],e),lerp(h[2],b[2],d),h[3]-(time-165)*s];
 });
 return {j,mag,dx,y,hubs,u,d,e};
}
// 打开地面后景片各自退向同一幅外消失点，保留前后层之间的距离差。
const FIELD_PIVOT=1340;
function rigCam(time){
 // F648 起只固定摄影机和各层投影。风车、风场、人物和粒子继续读取影片时间。
 const f=Math.min(time,CAMERA_LOCK);
 const v=flatCam(f,time);
 const falling=unit(BRAKED,REST,f),drop=unit(REST,PANEND,f);
 const pan=drop*drop*(3-2*drop);
 const height=lerp(H_REST,H_FIELD,pan),vanish=lerp(V_REST,V_FIELD,pan);
 const y0=V_REST-(HEIGHT_BLACK-H_REST)*REST_R, y1=V_FIELD-(HEIGHT_BLACK-H_FIELD)*FIELD_R;
 const dt=Math.max(0,f-585);
 const zCam=f>=PANEND?poseAt(DOLLY,f)[0]+.154*(1-Math.exp(-dt/6.65))+.00053*dt:
          f<=REST?FOCAL/REST_R-.019*(REST-f):
          FOCAL*(HEIGHT_BLACK-height)/(vanish-(lerp(y0,y1,pan)+Math.sin(drop*TAU)*10.2));
 // 摄影机在 F330–390 后退，同时空中人下沉。F390 后固定人物世界高度，上下改变只来自相机。
 const after=Math.max(0,f-BRAKED);
 const base=1-.013*falling-.000021*Math.min(60,after);
 const pull=base/(1+.00445*(zCam-FOCAL/REST_R)*unit(BRAKED,REST,f));
 const back=f>BRAKED?Math.max(0,1-pull):0;
 const layerSpeed=[.47,.79,.93,1.12,1.32],layers=layerSpeed.map(v=>1-back*v);
 const track=f<=REST?0:FIELD_PIVOT*(back-.01426);
 const offset=layerSpeed.map(v=>track*v);
 const prev=v.mag;v.mag=prev*layers[0];
 const camY=vanish-V_REST, camZ=1-back;
 v.dx=960+(v.dx-960)*layers[0];
 v.y=v.y.map((a,i)=>a+camY);
 const lock=1-lerp(trackFor(18)[5],0,v.e)/142;
 // 接起来的近、中、远层在起始段各保留原来不同的纵横尺度。
 const horiz=layers.map(a=>prev*a);
 const vert=[1.19,1.45,1.8,1.81,1.79].map((a,i)=>lerp(a,prev,lock)*layers[i]);
 const hubs=v.hubs.map(([x,y,r,a],k)=>{
     const scale=1-back*[1.23,.93,.79,.84,1.08][k];
     // 最近的塔在前一层，过场时沿草坡先退到左画外。
     const slide=k===0?track*1.514:0;
     return [960+(x-960)*scale-track*[1.23,.93,.79,.84,1.08][k]-slide,vanish+(y-V_REST)*scale,r*scale,a]
 });
 const feet=(j)=>{
    const a=trackFor(j);
    return [1206-a[7],1013-a[8]+18*ease(10,25,j),848-a[9]+19*ease(10,25,j),884-a[10]+14*ease(10,25,j),1073-a[11]];
 };
 const fb=tween(feet(18),feet(89),v.e).map((y,k)=>{
    const scale=1-back*[1.23,.93,.79,.84,1.08][k];
    return vanish+(y-V_REST)*scale;
 });
 return {...v,offset,rawMag:prev,hubs,feet:fb,camZ,horiz,vert,layers,vanish,height,pan,z:zCam,f:time,back};
}
function extendedPasture(hill){
 if(extendedPasture.tile)return extendedPasture.tile;
 // 远退后会看见原底图中 x=119 的拼接边。由接缝内侧接出同色的斜坡，保留原底图。
 const plane=littleCanvas(hill.width,hill.height),g=plane.getContext('2d');
 const m=129;
 g.drawImage(hill,m,0,hill.width-m,hill.height, m,0,hill.width-m,hill.height);
 g.setTransform(-1,.070,0,1,m,0);
 g.drawImage(hill,m,0,m,hill.height,0,0,m,hill.height);
 extendedPasture.tile=plane;return plane
}
function scenic(cam){
 const {j,horiz,vert,dx,feet,hubs,vanish,layers,f}=cam;
 if(!skyward.maps)skyward.maps=liftedPlates();
 const {plate,towers,hill,start}=skyward.maps;
 c.save();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 // 透明的远层在画面边缘用同一幅景物延伸，近处叶片保持原来的旋转中心。
 function plane(image,offset,pivot,k){
   const mx=horiz[k],my=vert[k],scale=layers[k],x0=960+(dx-960)*scale/layers[0]-cam.offset[k];
   const yy=vanish+(pivot+cam.y[k]-(vanish-V_REST)-V_REST)*scale;
   c.save();
   c.translate(x0,yy);c.scale(mx,my);c.drawImage(image,-260,offset-pivot);
   if(x0-260*mx>.01){c.scale(-1,1);c.drawImage(image,260,offset-pivot)}
   c.restore()
 }
 // 极端镜头的底色填充只在画幅边缘可见。
 c.fillStyle='#739d72';c.fillRect(0,0,1920,1080);
 plane(air,-600,472,0);plane(valley,520,603,1);
 if(j<20){
   const track=trackFor(j),m=cam.rawMag/1.101,band=[0,276,687,822],diff=[0,18-track[3],84-track[4],142-track[5]];
   c.save();c.globalAlpha=1-ease(10,20,j);
   for(let k=0;k<3;k++){
     const top=band[k],h=band[k+1]-top;
     const a=Math.round(top+diff[k]),b=Math.round(top+h+diff[k+1]);
     c.drawImage(start,0,top,1920,h,dx-98*m,a,1920*m,b-a);
   }
   c.restore();
 }
 function tower(k){
   const [x,y,r]=hubs[k],z=r/[255,92,56,73,179][k],base=feet[k];
   const height=towers[k].height-32;
   const shift=[11.5,4.1,3.4,3.3,5.6][k]*z;
   c.save();
   // F165 在旧版锁定机位，沿用原先的坡向和阴影浓度。后退时阴影跟随塔脚。
   if(k===0&&base<1098){
      c.save();
      c.translate(x+shift+10,base+3);
      c.transform(z,.27*z,0,.22*z,0,0);
      const shade=c.createRadialGradient(0,0,0,0,0,36);
      shade.addColorStop(0,'rgba(42,65,11,.42)');
      shade.addColorStop(1,'rgba(42,65,11,0)');
      c.fillStyle=shade;c.fillRect(-36,-36,72,72);c.restore()
   }
   c.globalAlpha*=[.998,.64,.46,.4,.66][k];
   c.transform(z,0,shift/height,(base-y)/height,x,y);c.drawImage(towers[k],-32,-16);c.restore()
 }
 for(let k of [3,2,1,4])tower(k);
 plane(extendedPasture(hill),520,710,3);tower(0);
 drawRotors(c,hubs);
 c.restore();
 if(f>REST)meadow(cam);
}
