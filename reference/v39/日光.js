// 场地的入射方向。高度每增加 1 个单位，地上的投影向 (dx,dz) 推移。
// 只在画地面的时候绘制。留出画幅外的半影，以免边缘截断。
const sun={x:-.052,z:.382,core:.461,penumbra:.195,nearOpacity:.426,soft:.184,mode:'multiply'};
let inSunPass=false;
const castTiles=new Map();
function shadowCanvas(id,w,h){
 let tile=castTiles.get(id);
 if(!tile||tile.width!==w||tile.height!==h){
    tile=littleCanvas(w,h);castTiles.set(id,tile)
 }
 const g=tile.getContext('2d');
 g.resetTransform();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.filter='none';
 g.clearRect(0,0,w,h);
 return g;
}
function castAt(cam,x,z,h){
 return screenPoint(cam,x+sun.x*h,0,z+sun.z*h)
}
function diffuseBand(id,bounds,make,fall,opacity,outer,levels=null){
 const native=c,pad=64;
 const [x0,y0,x1,y1]=bounds;
 const xx=Math.floor(x0)-pad,yy=Math.floor(y0)-pad;
 if(y0>1080+pad||x0>1920+pad||x1<-pad||y1<-pad)return;
 const w=x1-x0+2*pad,h=y1-y0+2*pad;
 let tile=shadowCanvas(id,Math.ceil(w),Math.ceil(h));
 try{
   c=tile;c.save();c.translate(-xx,-yy);inSunPass=true;
   make();
   c.restore();c.globalCompositeOperation='source-in';
   if(levels){
      const g=c.createLinearGradient(0,levels[0]-yy,0,levels[1]-yy);
      g.addColorStop(0,'#293e4d');g.addColorStop(.56,'rgba(46,65,84,.86)');g.addColorStop(1,'rgba(57,72,94,.61)');
      c.fillStyle=g;
   }else c.fillStyle='rgb(45,61,71)';
   c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
 }finally{c=native;inSunPass=false}
 c.save();c.globalCompositeOperation=sun.mode;
 c.globalAlpha=outer;
 c.filter='blur('+(fall*2.36).toFixed(2)+'px)';
 c.drawImage(tile.canvas,xx,yy);
 c.globalAlpha=opacity;
 c.filter='blur('+fall.toFixed(2)+'px)';
 c.drawImage(tile.canvas,xx,yy);
 c.restore()
}
// 远处九人离摄影机较远，相同角色的头、脚共用底片。把身体的竖轴变成地面的光线投影方向。
function castNine(cam){
 if(!fieldSettings.team)return;
 const crew=allCrew(cam),f=cam.f;
 const yMin=Math.min(...crew.map(p=>castAt(cam,p.x,p.z,(p.top+4.5)*p.scale)[1]));
 if(yMin>1116)return;
 const s0=crew[4].s;
 diffuseBand('nine',[0,yMin-25,1920,yMin+249],()=>{
    for(const a of crew){
       a.f=f;a.t=crewTime(a);a.clock=Math.max(-2,a.age*.8);
       const L=a.top,top=castAt(cam,a.x,a.z,L*a.scale);
       c.save();
       c.transform(a.s,0,(a.sx-top[0])/L,(a.sy-top[1])/L,a.sx,a.sy);
       drawPlayer(a);c.restore()
    }
 },Math.max(.79,s0*.056),sun.core,sun.penumbra)
}
function cubicPiece(b,u,ok=0){
 const v=1-u,q=j=>b[ok+j]*v*v*v+3*u*b[ok+2+j]*v*v+3*v*b[ok+4+j]*u*u+b[ok+6+j]*u*u*u;
 return [q(0),q(1)]
}
function makeGroundMask(cam,a){
 const p=nearPose(a,cam,true);
 const at=(x,y,z=0)=>castAt(cam,a.x+x*a.look,a.z+z,Math.max(0,-y)).slice(0,2);
 const part=(b,w,depth)=>{
    const count=(b.length-2)/6,xy=[],zz=[];
    for(let m=0;m<count;m++){
       for(let j=m===0?0:1;j<=12;j++){
          const t=j/12;
          xy.push(cubicPiece(b,t,m*6));
          zz.push(lerp(depth[m],depth[m+1],t))
       }
    }
    // 先在三维点列的两侧还原笔画宽度，再按太阳方向投到同一个平面。
    const f=[],g=[],r=w*.5;
    function cap(v,d,dir){
       for(let k=0;k<14;k++){
          const angle=TAU*k/14;
          dir.push(at(v[0]+r*Math.cos(angle),v[1]+r*Math.sin(angle),d))
       }
    }
    for(let k=0;k<xy.length;k++){
       const left=xy[Math.max(k-1,0)],right=xy[Math.min(k+1,xy.length-1)];
       const [x,y]=xy[k],den=Math.max(length2(left,right),.001);
       const dx=(left[1]-right[1])*r/den,dy=(right[0]-left[0])*r/den;
       f.push(at(x+dx,y+dy,zz[k]));g.push(at(x-dx,y-dy,zz[k]));
    }
    cutForm(f.concat(g.reverse()),'#1f201c');
    for(let q of [0,xy.length-1]){
       const round=[];
       cap(xy[q],zz[q],round);cutForm(round,'#1f201c')
    }
 };
 for(let k=0;k<=1;k++){
    part(p.legs[k],p.w*1.026,p.legZ[k]);
    part(p.arms[k],p.w,p.armZ[k]);
 }
 const shape=redInk(p,at);
 if(shape)for(const poly of shape.core)cutForm(poly,'#1f201c');
 part(p.torso,p.w*1.026,[p.neck.depth,p.hip.depth]);
 const ring=p.ring,head=new Path2D();
 for(let side of [1,-1]){
    const rx=ring.rx+.5*side*ring.w,ry=ring.ry+.5*side*ring.w;
    for(let j=0;j<=60;j++){
       const t=side*TAU*j/60;
       const x=ring.x+rx*Math.cos(t),y=ring.y+ry*Math.sin(t);
       const q=at(x,y,p.head.depth);
       if(j===0)head.moveTo(...q);else head.lineTo(...q)
    }
    head.closePath()
 }
 c.fillStyle='#1f201c';c.fill(head,'evenodd')
}
function castTwo(cam){
 if(!fieldSettings.duo)return;
 const near=PAIR.map(t=>pairCam(t,cam)).filter(a=>a&&a.depth>1.9);
 if(!near.length)return;
 for(let a of near){
    const feet=a.sy;
    const end=castAt(cam,a.x,a.z,9.6)[1];
    const lo=Math.floor(Math.min(feet,end)-43),hi=lo+366;
    const bounds=a.left?[-32,lo,886,hi]:[940,lo,1940,hi];
    diffuseBand(a.id,bounds,()=>makeGroundMask(cam,a),Math.min(6.9,Math.max(2.14,a.s*.034)),sun.nearOpacity,sun.soft,[feet,end])
 }
}
function daylight(cam){
 if(inSunPass)return;
 shadeAir(cam);castNine(cam);castTwo(cam);spillOnGrass(cam)
}

// 黑空头远高于地面，影子只在队列后侧留下一块边缘很软的暗面。取实际头、脚的世界高度。
function shadeAir(cam){
 const g=primary(cam.f,cam),r=g.head[2];
 const [x,y]=g.head,ankle=(g.bones[3].at(-1)+g.bones[4].at(-1))*.5;
 const center=cam.height-(.39*ankle+.61*y-cam.vanish)/r;
 const [u,v,s]=castAt(cam,(x-960)/r,0,center);
 if(v>1080+2.4*s)return;
 c.save();c.globalCompositeOperation='multiply';
 spotLight(u,v,2.86*s,s*.773,'65,84,89',.177,.52);c.restore()
}
// 腕边亮起、白衣收肘时，反光以脚下的实际落点为中心。
function spillOnGrass(cam){
 if(!fieldSettings.team)return;
 const f=cam.f;
 c.save();c.globalCompositeOperation='screen';
 for(let a of allCrew(cam)){
    if(a.age<0||a.sy-2*a.s>1080)continue;
    let level=0,col=null,t=crewTime(a);
    if(a.id==='W'){
       level=.028*crossfade(t,17,34,35,43)+.097*crossfade(t,34.21,36.9,39,52)+.043*ease(38,47,t);
       col='186,113,233';
    }else{
       const fx=colourMarks[a.id]?.fx;
       if(!fx)continue;
       col=fx[4].join(',');level=.105*crossfade(t,...fx.slice(0,4))
    }
    if(level<.002)continue;
    spotLight(a.sx,a.sy,a.s*2.738,a.s*.524,col,level,.49)
 }
 c.restore()
}
