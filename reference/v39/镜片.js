// 左眼透片。支架到镜面依次给出向外、向前、上下两沿，单位为前景角色的头圈半径。
// 坐标固定在头上，转到背面以后环框挡住大部分镜面。
const SHIELD_LOCAL=[
 [1.413,.236,.069,.154],
 [1.397,.459,.058,.162],
 [1.356,.641,.033,.164],
 [1.345,.697,.027,.356],
 [1.297,.880,.016,.382],
 [1.209,1.053,.005,.391],
 [.969,1.279,-.014,.388],
 [.649,1.435,-.023,.378],
 [.333,1.508,-.025,.367],
 [.116,1.524,-.026,.364]
];
function shieldVertex(col,yaw,range,fall){
 const [u,z,t,b]=col,co=Math.cos(yaw),sn=Math.sin(yaw);
 const d=z*co-u*sn;
 const x=u*co+z*sn,scale=range/(range+d);
 return {x:x*scale,y:(t+fall*d)*scale,b:(b+fall*d)*scale,z:d}
}
const SHIELD_EDGE=(()=>{
 const stations=[[1.092,.205,.09,.159],...SHIELD_LOCAL];
 const out=[];
 for(let j=0;j<stations.length-1;j++){
    const a=stations[Math.max(0,j-1)],b=stations[j],d=stations[j+1],e=stations[Math.min(stations.length-1,j+2)];
    const tan=(p,q)=>p*q<=0?0:2*p*q/(p+q);
    for(let i=0;i<22;i++){
      const t=i/22,h=1-t;
      out.push(b.map((n,k)=>{
         const v=d[k]-n,u=j===0?v:tan(n-a[k],v),r=(j===stations.length-2?v:tan(v,e[k]-d[k]));
         return n*h*h*(1+2*t)+d[k]*t*t*(3-2*t)+h*t*(h*u-t*r)
      }))
    }
 }
 return out.concat([stations.at(-1)])
})();
function visorPins(g,a,cam){
 const range=Math.hypot(a.depth,a.x,g.y+cam.height);
 const yaw=a.yaw;
 const fall=(cam.vanish-a.sy-g.y*a.s)*.175/FOCAL;
 const raw=SHIELD_LOCAL.map(p=>shieldVertex(p,yaw,range,fall));
 // 支架从眼侧穿入环框，背身时仍留有自己的宽度。
 const seen=SHIELD_EDGE.map(v=>shieldVertex(v,yaw,range,fall));
 let largest=0;
 for(let m=1;m<seen.length;m++)if(seen[m].x>seen[largest].x)largest=m;
 // 镜片转成侧刃时，镜腿遮住薄片。如果两条边投影的间距小于光边，按可见宽度收口。
 const support=raw[2],distance=seen[largest].x-support.x;
 const visible=ease(.002,.142,distance);
 function limit(p,i){
   if(visible>=1||i<66)return p;
   return {...p,y:lerp(support.y,p.y,visible),b:lerp(support.b,p.b,visible)}
 }
 const span=seen.slice(0,largest).map(limit).filter((p,i)=>i%3===0);
 const edge=limit(seen[largest],largest);
 span.push(edge);
 return {raw,path:span,show:edge.x-g.outside,yaw,edge,range,fall}
}
function paintVisor(g,a){
 if(!g.lens||!g.lit.glass)return;
 c.save();c.globalAlpha*=g.lit.glass;
 paintGlass(g,a);c.restore()
}
function paintGlass(g,a){
 const {path,raw,edge,range,fall,yaw}=g.lens,ring=g.ring;
 if(!path.length)return;
 const first=path[0],last=edge;
 const crest=path.map(p=>[p.x,p.y]),base=path.map(p=>[p.x,p.b]);
 const round=crest.concat([...base].reverse());
 c.save();c.translate(ring.x,ring.y);
 // 背身时遮掉内段。侧脸时靠近观察者的那条镜腿画在环前。
 const turn=ease(rad(12),rad(43),yaw);
 const border=ring.outside-1.122*turn;
 const screen=new Path2D();screen.rect(-2,-2,4.6,4);screen.moveTo(border,0);
 screen.arc(0,0,border,0,TAU);c.clip(screen,'evenodd');
 const glass=asPath(round);
 const grad=paletteGrad(0,last.y,0,Math.max(.119,last.b),[
       [0,'rgba(0,52,85,.94)'],[.071,'rgba(0,113,165,.78)'],
       [.37,'rgba(1,119,177,.75)'],[.70,'rgba(0,93,152,.61)'],
       [1,'rgba(0,58,96,.49)']]);
 c.fillStyle=grad;c.fill(glass);
 c.save();c.clip(glass);
 const mid=raw[3],y=(mid.y+mid.b)*.5;
 glow(mid.x,y,.447,.368,[0,183,255],.34+.21*turn);
 // 蓝天和云缘落在镜面上，随角度掠过。反光完全裁在透片内。
 const incidence=ease(rad(37),rad(80),yaw);
 if(incidence>0){
    const x0=lerp(raw[2].x,edge.x,incidence*1.18-.048);
    const wipe=paletteGrad(x0-.168,y-.041,x0+.149,y+.038,[
       [0,'rgba(205,248,255,0)'],[.42,'rgba(176,241,255,.075)'],
       [.51,'rgba(199,245,255,.19)'],[.87,'rgba(177,233,253,.046)'],[1,'rgba(161,224,250,0)']]);
    c.save();c.globalAlpha=incidence*turn;c.fillStyle=wipe;c.fill(glass);
    lineInk(base,.014,'rgba(0,68,110,.74)','butt','round');
    c.restore()
 }
 const glint=ease(rad(46),rad(81),yaw);
 if(glint>0){
    // 镜片细纹和镜片共用投影。夹角小到不再可辨时从折边后方消失。
    const proj=(u,v)=>{
       const vert=shieldVertex([1.294-.603*u,.878+.797*u,.177+v,.177+v],yaw,range,fall);
       return [vert.x,vert.y]
    };
    c.save();c.globalAlpha=glint;
    for(const size of [.084,.038]){
       const form=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([x,y])=>proj(x*size,y*size));
       lineInk(form,.0077,'#60deff','butt','miter')
    }
    for(const s of [-1,1]){
       lineInk([proj(s*.052,0),proj(s*.123,0)],.008,'#4adaff','butt');
       lineInk([proj(0,s*.052),proj(0,s*.123)],.008,'#4adaff','butt')
    }
    circleDot(...proj(0,0),.011,'#b5f7ff');
    c.restore()
 }
 c.restore();
 const kink=[last.x,lerp(last.y,last.b,.43)];
 c.shadowColor='rgba(0,177,255,.76)';c.shadowBlur=a.s*.076;
 lineInk([...crest,kink],.047,'#0477ae','butt','round');
 lineInk([...crest,kink],.029,'#19d7ff','butt','round');
 lineInk(crest,.009,'#a5f6ff','butt');
 c.restore()
}
