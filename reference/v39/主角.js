// 黑空头，从俯冲末点到伸腿制动。所有点以头心为原点，单位是此帧头圈半径。
// 一套角色坐标用于笔画、发射口和测量。两个三阶曲线在肘或膝相接。
function doubleCurve(b){
 if(b.length===14)return b.slice();
 const a=b.slice(0,2),d=b.slice(2,4),e=b.slice(4,6),z=b.slice(6,8);
 const l=average(a,d),m=average(d,e),r=average(e,z);
 const j=average(l,m),k=average(m,r);
 return [...a,...l,...j,...average(j,k),...k,...r,...z]
}
function hinge2(a,j,b,h=.21,arc=0){
 const l=length2(a,j),r=length2(j,b),u=((j[0]-a[0])/(l||1)+(b[0]-j[0])/(r||1))*.5,
 v=((j[1]-a[1])/(l||1)+(b[1]-j[1])/(r||1))*.5;
 const bend=1.22*h/(Math.hypot(u,v)||1);
 const p=lerpArc(a,j,.35,arc*.8),q=lerpArc(j,b,.68,-arc*.45);
 return [...a,...p,j[0]-u*bend*l,j[1]-v*bend*l,...j,j[0]+u*bend*r,j[1]+v*bend*r,...q,...b]
}
function localBones(p){return p.bones.map((b,j)=>doubleCurve(relative(p,j)))}
const lastDive=localBones(olderPose(243)),stillLocal=localBones(descent[0]);
const copyLimbs=(a,b,h)=>a.map((s,j)=>tween(s,b[j],h));
function toStage(head,bones,ring=[]){
 const [x,y,r]=head;
 return {head,bones:bones.map(b=>b.map((v,k)=>(k%2?y:x)+r*v)),ring}
}
// 第九版保留的小幅斜身逐渐回正。脚的展开比手晚两拍。
// 近飞样例 F11、F20、F38 用作标尺。手的高低差由肩部带出。
const recovering=[
 // F   左腕          右腕        左脚          右脚        头后倾斜
 [243,-1.636,-.418,1.342,-.212,-1.192,.500,.002,1.209,-.33],
 [247,-1.674,-.516,1.454,-.241,-1.176,.575,.025,1.201,-.323],
 [251,-1.708,-.811,1.698,-.552,-1.106,.682,.151,1.191,-.259],
 [254,-1.729,-.939,1.877,-1.027,-1.028,.788,.339,1.211,-.205],
 [257,-1.779,-1.156,1.945,-1.474,-1.001,.949,.587,1.218,-.131],
 [261,-1.887,-1.548,1.957,-1.726,-1.014,1.241,.968,1.275,.019],
 [264,-1.894,-1.634,1.921,-1.599,-1.051,1.429,1.074,1.364,.068],
 [267,-1.816,-1.593,1.876,-1.536,-1.041,1.492,1.055,1.398,.082],
 [271,-1.754,-1.741,1.896,-1.457,-1.049,1.467,1.012,1.379,.052],
 [274,-1.784,-1.767,1.889,-1.482,-1.085,1.420,.931,1.352,-.003],
 [278,-1.881,-1.704,1.841,-1.591,-1.071,1.405,.978,1.330,-.023],
 [280,-1.891,-1.664,1.816,-1.659,-1.037,1.392,1.021,1.312,-.018],
 [282,-1.820,-1.674,1.848,-1.705,-.939,1.309,.961,1.304,-.026],
 [283,-1.829,-1.622,1.919,-1.705,-.894,1.304,.918,1.346,-.035],
 [284,-1.912,-1.344,2.016,-1.608,-.823,1.347,.941,1.411,-.061]
];
// 在各自的投影射线上量弧高。避免把背在身后的脚也画成与前臂同大的直杆。
function nearLimb(tip,sign,isArm,f){
 const d=Math.hypot(...tip),ax=tip[0]/d,ay=tip[1]/d;
 const point=(u,h)=>[u*ax-h*ay,u*ay+h*ax];
 const base=isArm?.88:.875;
 const arc=crossfade(f,253,267,273,284);
 const lift=sign<0?crossfade(f,264,272,276,281):crossfade(f,258,261,264,270);
 let a,b,q;
 if(isArm){
   a=sign*(.134+.065*lift-.045*arc);
   b=sign<0? .002 :-.094-.053*arc;
   q=sign<0?.091+.102*arc:-.165-.068*arc;
   a+=.064*(1-ease(249,263,f));
   q+=.046*lift;
 }else{
   a=-sign*(.21+.012*arc);
   b=-sign*(.162+.051*lift);
   q=-sign*(.054+.029*lift);
 }
 return doubleCurve([...point(base,a),...point(lerp(base,d,.35),b),...point(lerp(base,d,.73),q),...tip])
}
function flyingIn(f){
 const [u,v,w,z,fx,fy,gx,gy,lean]=poseAt(recovering,f);
 const bones=[doubleCurve([0,.45,0,.58,lean,.78,lean,.92])];
 bones.push(nearLimb([u,v],-1,true,f),nearLimb([w,z],1,true,f),
            nearLimb([fx,fy],-1,false,f),nearLimb([gx,gy],1,false,f));
 return copyLimbs(lastDive,bones,ease(243,249,f))
}
// 第 243 至 285 帧是原第 243 至 264 帧的两倍时长。连弯肘的控制点也在两帧间重新求值。
function enterTime(f){return 243+(f-243)*.5}
const flightEnd=flyingIn(264);

// 预备时肩根先绕头圈，腰髋跟进。屈膝后的反推让身体仍有前冲余量。
// 肩中心 x y，髋 x y，躯干弓度，肩宽，肩的左右高差。
const pitchToBrake=[
 [284,-.048,.18,-.106,.754,.038,.42,-.122],
 [286,-.132,.42,-.270,1.168,.096,.39,-.145],
 [289,-.215,.831,-.386,1.936,.196,.20,-.162],
 [292,-.118,.960,-.245,2.132,.197,.124,-.091],
 [294,-.055,.974,-.140,2.001,.154,.117,.017],
 [295,-.040,.978,-.099,1.979,.131,.125,.045],
 [296, .001,.982,-.012,2.313,.035,.143,.077],
 [298,.081,.992,.274,2.865,-.125,.136,.081],
 [301,.121,.989,.414,3.029,-.180,.11,.048],
 [305,.087,.994,.301,3.113,-.128,.084,.024],
 [311,.006,.997,-.038,3.174,-.041,.087,-.035],
 [317,-.016,.991,-.101,3.124,.032,.067,-.036],
 [323,.058,1.012,.074,3.117,.013,.089,-.008],
 [330,.066,1.024,.066,3.131,0,.095,0]
];
// 左肘腕、右肘腕、折角的舒展度。腕端在投影上向内缩时，双掌实际迎向观众。
const brakeArms=[
 [284,-1.205,-.994,-1.924,-1.416, 1.305,-1.069,2.082,-1.591,.31],
 [286,-1.405,-.437,-2.338,-.926, 1.251,-.732,2.252,-1.403,.24],
 [288,-1.644,.041,-2.720,-.147, 1.096,-.291,2.033,-1.047,.225],
 [290,-1.757,.717,-2.937,.383, 1.185,.531,2.252,-.553,.161],
 [292,-1.600,1.363,-2.539,.650, 1.369,1.098,2.439,.056,.101],
 [293,-1.487,1.526,-2.080,.756, 1.359,1.404,2.172,.361,.080],
 [294,-1.386,1.621,-1.738,.959, 1.426,1.485,1.914,.744,.060],
 [295,-1.359,1.663,-1.550,1.157, 1.389,1.526,1.716,.986,.061],
 [296,-1.183,1.565,-1.727,1.741, 1.174,1.643,1.633,1.572,.107],
 [297,-.918,1.519,-1.848,1.938, .968,1.486,1.839,1.774,.216],
 [299,-.957,1.599,-1.956,2.026, 1.096,1.499,2.145,1.954,.292],
 [302,-1.019,1.643,-2.156,2.049, 1.278,1.561,2.390,2.028,.302],
 [306,-1.172,1.592,-2.308,2.210, 1.334,1.617,2.426,2.316,.302],
 [310,-1.120,1.693,-2.131,2.482, 1.083,1.746,2.096,2.594,.309],
 [314,-.909,1.927,-1.559,2.965, .767,2.013,1.518,3.121,.314],
 [318,-.568,2.088,-.945,3.312, .479,2.099,.901,3.347,.311],
 [322,-.392,2.168,-.654,3.434, .435,2.108,.764,3.396,.308],
 [326,-.451,2.123,-.786,3.362, .566,2.117,.946,3.339,.31],
 [330,-.467,2.154,-.803,3.329, .603,2.036,.961,3.329,.31]
];
// 近飞时腿在头后。一个膝盖先探出，另一只脚在制动后多甩出一拍再回收。
const brakeLegs=[
 [284,-.689,1.082,-.864,1.395, .524,1.108,.937,1.485,.234],
 [286,-1.028,1.292,-.913,1.816, .715,1.351,1.063,1.792,.162],
 [288,-1.221,1.691,-.851,2.414, .979,1.491,1.178,2.248,.105],
 [290,-1.599,2.373,-1.054,3.274, 1.018,1.867,1.078,2.676,.058],
 [292,-1.704,2.541,-.905,3.584, 1.251,2.017,.968,3.091,.046],
 [294,-1.481,2.438,-.522,3.471, 1.116,2.193,.921,3.323,.042],
 [295,-1.429,2.412,-.478,3.412, 1.160,2.201,.971,3.255,.040],
 [296,-1.302,2.798,-.368,3.708, 1.266,2.576,1.243,3.469,.051],
 [297,-1.188,3.413,-.388,4.501, 1.411,2.964,1.449,3.997,.066],
 [299,-.898,4.257,-.763,5.934, 1.343,3.851,1.630,5.171,.146],
 [302,-.526,4.707,-1.285,6.358, 1.171,4.543,1.667,6.228,.227],
 [305,-.523,4.813,-1.409,6.531, 1.061,4.895,1.700,6.535,.284],
 [309,-.749,4.935,-1.341,6.752, .751,4.891,1.319,6.664,.326],
 [313,-.782,4.960,-.939,6.871, .518,4.873,.799,6.753,.314],
 [317,-.540,4.922,-.479,6.872, .268,4.896,.505,6.762,.290],
 [322,-.248,4.938,-.282,6.924, .287,4.842,.457,6.748,.300],
 [326,-.160,4.912,-.329,6.918, .371,4.886,.515,6.740,.320],
 [330,-.224,4.942,-.395,6.896, .426,4.886,.553,6.725,.320]
];


// 沿用第十版的肘、腕、膝和脚。以头心为中轴，把腰线的横向弯曲和肩部扭转减半。
// 先构造旧版的整条脊线，再收拢它的全部控制点，避免只收腰根而让脊柱另起一弯。
function brakingShape(f){
 const [x,y,u,v,arch,width,tilt]=poseAt(pitchToBrake,f);
 const hand=poseAt(brakeArms,f),boot=poseAt(brakeLegs,f);
 const hip=[u,v],neck=[x,y];
 const p=lerpArc(neck,hip,.37,arch*.84),q=lerpArc(neck,hip,.82,arch);
 const bones=[doubleCurve([...neck,...p,...q,...hip]).map((v,j)=>j%2?v:v*.5)];
 for(const s of [-1,1]){
    const k=s<0?0:4,dx=-x*.5,dy=-tilt*s*.5;
    const joint=shifted(hand.slice(k,k+2),dx*.74,dy*.65);
    const palm=shifted(hand.slice(k+2,k+4),dx*.31,dy*.25);
    bones.push(hinge2([x*.5+width*s,y+tilt*s*.5],joint,palm,hand.at(-1),s*.019))
 }
 for(const s of [-1,1]){
    const k=s<0?0:4;
    const knee=shifted(boot.slice(k,k+2),-u*.31,0),toe=shifted(boot.slice(k+2,k+4),-u*.102,0);
    bones.push(hinge2([u*.5,v],knee,toe,boot.at(-1),-s*.025))
 }
 return bones
}
const shoulderTurn=(()=>{
 const frame=q=>[q,...(q<=285?flyingIn(enterTime(q)):brakingShape(q)).flat()];
 return [284,285,288,289].map(frame)
})();
function openingPose(f){
 if(f<=285)return flyingIn(enterTime(f));
 if(f<288){
    const a=poseAt(shoulderTurn,f);
    return Array.from({length:5},(_,j)=>a.slice(14*j,14*j+14))
 }
 return copyLimbs(brakingShape(f),stillLocal,ease(321,330,f))
}
// 近飞参考内外两条线的低频形状。外缘排除了手脚挡住的方向。
// 只转动笔触偏差，整体大小和俯仰始终服从自己的运动轨迹。
const approachRing=[
  [.8271,-.0086,-.0053,-.0145,-.0002,.0244,.0079,.0056,-.004,-.0028,-.0041],
  [1.1943,.0069,.006,-.0059,.001,.016,.0051,-.0061,.0042,.0007,.0034]
];
function brushHead(f,p){
 const [x,y,r,b,t,w]=p.head;
 const rise=ease(245,262,f);
 const turn=-.24*(1-ease(247,263,f))+.057*crossfade(f,258,264,268,276)-
        .127*crossfade(f,280,289,294,298)+.147*crossfade(f,294,299,303,312);
 const weight=rise*(1-.25*ease(284,298,f))*(1-ease(303,312,f));
 return approachRing.map((coefs,k)=>{
   const a=k?.5:-.5,dirs=[];
   for(let i=0;i<88;i++){
      const ang=i*TAU/88,q=ang-turn;
      const cos=Math.cos(ang),sin=Math.sin(ang);
      let profile=coefs[0];
      for(let j=1;j<=5;j++)profile+=coefs[j*2-1]*Math.cos(q*j)+coefs[j*2]*Math.sin(q*j);
      profile-=(1+.022*Math.sin(q)**2+.364*a);
      const radius=1/Math.hypot(cos/r,sin/b)+w*a+r*profile*weight;
      dirs.push([x+radius*cos,y+radius*sin])
   }
   return dirs
 })
}
function breakBody(f,cam){
 const [x,y,r]=heroPin(f,cam),ef=Math.min(264,enterTime(f));
 const relax=ease(285,293,f);
 const height=1+.022*(1-ease(285,291,f))-.019*crossfade(f,291,294,295,297)+.009*crossfade(f,296,298,299,304);
 const w=lerp(.364,.364+.02742*ease(276,304,f),relax);
 const p=toStage([x,y,r,height*r,0,w*r],openingPose(f));
 const a=ease(245,263,ef)*(1-relax),b=ease(247,263,ef)*(1-relax);
 p.widths=[w*1.04,w+.105*a,w+.109*a,w*1.11-.091*b,w*1.11-.087*b].map(d=>d*r);
 if(ef>245&&f<293){
    const blend=ease(285,293,f);
    p.ring=brushHead(ef,p).map((q,i)=>q.map(([px,py])=>{
       const dx=px-x,dy=py-y;
       const s=lerp(1,(1+(i?.5:-.5)*w)/Math.hypot(dx/r,dy/(height*r)),blend);
       return [x+s*dx,y+s*dy]
    }))
 }
 if(f>312){
    // 原缓降头环有轻微非圆的手绘笔触。沿同一射线从飞行椭圆过渡到该形状。
    const pic=descent[56],k=ease(312,330,f);
    const ref=splitPose(pic,r/pic.head[2],x,y);
    p.ring=ref.ring.map((q,i)=>q.map(([px,py])=>{
        const dx=px-x,dy=py-y,h=Math.hypot(dx,dy)||r;
        const z=lerp(r*(1+(i?.5:-.5)*w)/h,1,k);
        return [x+z*dx,y+z*dy]
    }))
 }
 return p
}
function primary(f,cam){
 if(f<=243)return olderPose(f);
 if(f<BRAKED)return breakBody(f,cam);
 return steadyBody(f,cam)
}
function heroDrawing(f,cam,pass='both'){
 if(f<=243){
   if(pass==='both'){
     if(f<193){const a=olderPose(f);flameLayer(a,.81);inkHero(a,1,0)}else plunge(sourceTime(f));
   }
   return;
 }
 const p=primary(f,cam);
 const heat=ease(277,296,f)*(.067+.933*ease(293,299,f));
 if(pass!=='ink'&&f<BRAKED)backfire(f,cam,p);
 if(pass!=='plume')inkHero(p,1-ease(231,280,f-3),heat);
 if(pass!=='ink'){
    if(f>=BRAKED)holdJets(f,cam,p);
    else facefire(f,cam,p)
 }
}
