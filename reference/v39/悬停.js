// F390 到中心。向下托变成略微向外托，左掌先领着展开，右掌等腰髋回正再跟上。
// 参照 C11-DN 的上身长度与 C14-HO 的受力方向，两个参考的头圈尺度分开量。
const setInAir=[
 //  F    掌左  掌右   腿左   腿右    侧移     抬肩   转胸   髋位
 [390,    0,    0,     0,      0,     0,       0,     0,      0],
 [395, -.034,-.026, -.014,  -.013, -.004,   -.004, -.011,   .009],
 [399,  .087, .014, -.033,  -.015, -.020,    .014, -.045,   .026],
 [403,  .374, .197,  .022,   .009, -.041,    .046, -.073,   .045],
 [409,  .943, .703,  .343,   .147, -.084,    .087, -.096,   .053],
 [412, 1.12,  .946,  .668,   .362, -.093,    .093, -.072,   .041],
 [415, 1.186,1.078,  .968,   .629, -.078,    .088, -.025,   .011],
 [419, 1.109,1.146, 1.166,   .993, -.044,    .066,  .029,  -.047],
 [422, 1.068,1.101, 1.203,  1.133, -.014,    .058,  .052,  -.082],
 [427, 1.019,1.044, 1.115,  1.084,  .021,    .046,  .048,  -.112],
 [434,  .99,  .981,  .989,   .965,  .019,    .037,  .004,  -.071],
 [446, 1.044,1.021,  .972,   .929, -.026,    .057, -.043,  -.013],
 [460, 1.016,1.053, 1.024,  1.011, -.034,    .052, -.013,  -.036],
 [479,  .958, .99,  1.127,  1.091,  .022,    .038,  .047,  -.114],
 [492, 1.032, .967, 1.062,   .989,  .019,    .048,  .009,  -.109],
 [500, 1.066, .989,  .972,   .876,  .052,    .071,  .035,  -.034],
 [511,  .976,1.024, .934,    .917,  .041,    .056,  .013,   .012],
 [530,  .958,1.075, 1.036,  1.065, -.059,    .039, -.074,  -.021],
 [548, 1.039,1.003, 1.134,  1.094, -.044,    .054, -.027,  -.121],
 [564, 1.027, .963, 1.092,   .978,  .005,    .058,  .029,  -.133],
 [578,  .992, .986, 1.043,   .913,  .013,    .053,  .022,  -.091],
 [585,  .99, 1.021, 1.034,   .942,  .011,    .049,  .011,  -.076]
];
// F396 双掌收得最近，F416 腕间距最大，F422 足尖间距最大。
// 将这 26 个动作间隔延展到 104 个间隔。相机、风场和每颗火点一直使用影片时间。
function spreadPhase(f){
 if(f<=396)return f;
 if(f<=500)return 396+(f-396)*.25;
 // 展开后以连续的速度回到自由悬停。
 const q=f-500,u=q/24;
 return q>=24?422+q-9:422+q*(.25+.75*u*u*(1-.5*u))
}
function spreadBlend(f){return ease5(515,548,f)}
function airBalance(f,raw=false){
 const t=raw||f>=548?f:spreadPhase(f);
 let pose=poseAt(setInAir,t);
 if(t!==f&&f>515)pose=tween(pose,poseAt(setInAir,f),spreadBlend(f));
 const [a,b,d,e,x,up,sway,hip]=pose;
 return {palms:[a,b],feet:[d,e],x,up,sway,hip}
}
// 将原动作拆为与头部等比例的肩、肘、腕、髋、膝和脚尖控制点。
// 补帧在局部空间内完成，保持腕、足先后到位。仅缓存姿势，不复制画面。
let spreadKeys=null;
function spreadSamples(){
 if(spreadKeys)return spreadKeys;
 const rows=[];
 for(let n=395;n<=462;n++){
    const src=descent[hoverFrame(n)];
    const p=splitPose(src,1/src.head[2],0,0);
    for(let i=1;i<=4;i++){
       const [dx,dy]=driftJoint(n,i),b=p.bones[i];
       for(let j=1;j<=3;j++){
          const w=[0,.156,.691,1][j];
          b[2*j]+=w*dx;b[2*j+1]+=w*dy
       }
    }
    spreadShape(n,p);
    rows.push([n,...p.bones.flat(),...p.widths])
 }
 spreadKeys=rows;
 return rows
}
function readyInAir(f,p){
 if(f<=396||f>=548)return spreadShape(f,p);
 const [x,y,r]=p.head;
 const sample=poseAt(spreadSamples(),spreadPhase(f)),restore=spreadBlend(f);
 if(restore>0)spreadShape(f,p);
 p.bones=p.bones.map((b,i)=>b.map((v,j)=>{
    const point=(j%2?y:x)+sample[i*8+j]*r;
    return lerp(point,v,restore)
 }));
 p.widths=sample.slice(40).map((v,i)=>lerp(v*r,p.widths?.[i]??v*r,restore));
 return p
}
// 绕肩和髋转动，不直接把晃动加到脚尖。控制点稍早转向，末端迟两帧。
// 侧向展开时按纵深缩短另一条腿。画面左膝、脚尖的高差保留。
function spreadShape(f,p){
 const [x,y,r]=p.head,live=airBalance(f,true),s=live.sway;
 const tilt=live.hip,rise=live.up,wind=fieldWind(f,0,0);
 const dxN=.34*tilt+.31*s+.029*live.palms[1];
 const dxH=tilt+.036*live.feet[0],dyH=-rise*.91+.009*live.feet[0];
 const torso=p.bones[0];
 for(let i=0;i<4;i++){
    const n=[0,.34,.74,1][i];
    torso[2*i]+=r*(lerp(dxN,dxH,n)+Math.sin(n*Math.PI)*s*.74);
    torso[2*i+1]+=r*lerp(-rise*.1,dyH,n)
 }
 const lead=airBalance(Math.min(FRAMES,f+2.08),true);
 const light=ease(392,412,f);
 for(let m of [1,2,3,4]){
    const arm=m<3,k=1-m%2,sign=2*k-1,b=p.bones[m];
    const scale=arm?live.palms[k]:live.feet[k],ahead=arm?lead.palms[k]:lead.feet[k];
    const theta=arm?(k?.243:.311):(k?.069:.214);
    const ux=b[0],uy=b[1],right=k===1;
    const pivotX=arm?dxN+sign*scale*.036:dxH;
    const pivotY=arm?-rise*1.1+sign*s*.39:dyH;
    for(let j=0;j<4;j++){
       const weight=[0,.71,.76,0][j];
       const phase=lerp(scale,ahead,weight*light);
       const angle=-sign*theta*phase;
       let [dx,dy]=rotate2([(b[2*j]-ux)/r,(b[2*j+1]-uy)/r],angle);
       if(arm){
          dx+=sign*weight*(.044*phase+.026*wind)+.043*s*j;
          dy-=weight*(.065*phase-.027*wind);
          dy+=sign*s*.21*j
       }else{
          dx+=sign*weight*(right?.104:.18)*phase+light*wind*.021*j;
          const short=right?.084:.003;
          dy*=(1-short*phase);
          dy-=weight*(right?.056:.097)*phase
       }
       b[2*j]=ux+r*(dx+pivotX);
       b[2*j+1]=uy+r*(dy+pivotY)
    }
 }
 const w=p.head[5];
 p.widths=[w*1.04,w*(1+.013*light),w*(1-.018*light),w*(1.11+.047*light),w*(1.11-.039*light)];
 return p
}

// 一颗火点从掌心到末端约四帧半。先前的掌口方向和后来的横风会同时影响尾焰。
// 喷出时每截火都在自己的方向前进，热区随腕、旧的火梢继续沿原方向散开。
function supportStream(f,k,pic,body){
 const hand=k+1,sign=k?1:-1,engage=ease(390,409,f);
 const [x0,y0]=pic.bones[hand].slice(-2),r=pic.head[2];
 const u=body.head[2],base=body.bones[hand];
 const bx=(base.at(-2)-body.head[0])/u,by=(base.at(-1)-body.head[1])/u;
 const states=[];
 for(let j=0;j<=6;j++){
   const n=Math.max(REST,f-j),p=j?steadyBody(n,rigCam(n)):body;
   const v=p.bones[hand],balance=airBalance(n),opening=balance.palms[k];
   const dx=(v.at(-2)-p.head[0])/p.head[2]-bx;
   const dy=(v.at(-1)-p.head[1])/p.head[2]-by;
   const extra=crossfade(spreadPhase(n),397,406,413,426);
   const push=opening*(k?.273:.225)+.052*extra;
   const length=1+.057*extra+.028*Math.sin(n*.119+2.91*k);
   const angle=push+sign*balance.sway*.34;
   states.push({dx,dy,co:Math.cos(angle),si:Math.sin(angle),d:opening,length,
      width:1+.107*opening+.051*extra,wind:fieldWind(n,k?1.6:-1.6,0)})
 }
 function field(x,y){
   const l=(y-y0)/r,q=sign*(x-x0)/r,age=Math.min(5.98,Math.max(0,l*.786));
   const j=age|0,t=age-j,a=states[j],b=states[j+1];
   const val=k=>lerp(a[k],b[k],t);
   const perp=q*val('width'),along=l*val('length'),co=val('co'),si=val('si');
   const cold=ease(.13,5.39,l);
   const pressure=val('wind')*.29+.049*Math.sin(f*.193-1.14*l+k*2.65);
   const drift=cold*(pressure+.063*Math.cos(.177*f-.65*l+4.67*k));
   const dx=val('dx')+sign*(perp*co+along*si-q)+drift;
   const dy=val('dy')+along*co-perp*si-l+.33*Math.abs(drift);
   return [x+dx*r*engage,y+dy*r*engage]
 }
 function transform(a){
    if((a[0]<pic.head[0]?0:1)!==k)return a;
    const path=[];
    for(let i=0;i<a.length;i+=2)path.push(...field(a[i],a[i+1]));
    return path
 }
 const emit=pic.emit.slice(),[x,y,w,h]=emit[k];
 emit[k]=[...field(x,y),w*lerp(1,states[0].width,engage),h*lerp(1,states[0].length,engage)];
 return {...pic,emit,haze:pic.haze.map(transform),outer:pic.outer.map(transform),core:pic.core.map(transform)}
}
