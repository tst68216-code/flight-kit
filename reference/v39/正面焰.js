// 白芯与发射点保持相连。脱开的金焰则继续向镜头接近。
const hotCels=[
 [[5,.08],[4,.11],[0,-.32],[0,-.25],[1,.37],[3,.63],[2,.31],[2,.18],[4,.14],[4,.27]],
 [[4,.48],[0,-.26],[5,-.04],[0,.31],[2,-.26],[1,-.47],[1,-.53],[3,-.53],[5,.74],[4,.59]]
];
const hotPaths=PALM_LIGHT.map(p=>polygon([p],2.2));
function palmCore(f,k,color,r,u,v){
 const [idx,tilt]=hotCels[k][f-295];
 const x=.79*u,y=.73*v;
 glow(0,0,r*1.53,r*1.41,[255,226,127],.76);
 const len=Math.max(.04,Math.hypot(x,y));
 const link=.09+r*.214,tilt1=Math.atan2(y,x);
 c.save();c.rotate(tilt1);
 glow(.48*len,0,len*.88+r*.9,link*3.7,[255,214,58],.79);
 c.save();
 c.globalCompositeOperation='screen';
 glow(0,0,1.01*r+.265,r*.99+.19,[255,243,196],.82);
 glow(.42*len,0,len*.88+r*.89,link*2.32,[255,238,159],.67);
 c.restore();
 c.scale(len,link);
 c.beginPath();c.moveTo(-.08,-.2);
 c.bezierCurveTo(.07,-.36,.19,-.53,.24,-.82);
 c.lineTo(.3,-.65);c.lineTo(.412,-1.077);
 c.bezierCurveTo(.419,-.664,.58,-.923,.67,-1.39);
 c.quadraticCurveTo(.83,-.96,1,-1.02);c.lineTo(.99,1.2);
 c.quadraticCurveTo(.77,.97,.68,1.42);
 c.bezierCurveTo(.675,.97,.49,.801,.41,1.13);
 c.lineTo(.27,.638);c.lineTo(.22,.91);
 c.quadraticCurveTo(.17,.292,-.085,.079);c.closePath();
 c.fillStyle='#fffef2';c.fill();
 c.restore();
 c.save();c.translate(x,y);
 c.globalCompositeOperation='screen';
 glow(0,0,r*3.27,r*3.15,[255,205,59],.67);
 glow(0,0,r*2.35,r*2.21,[255,243,104],.85);
 glow(.03,.06,r*1.63,r*1.5,[255,255,235],.78);
 c.rotate(tilt);c.scale(r/112,r/112);
 c.fillStyle='#fffffb';c.fill(hotPaths[idx]);c.restore()
}


// 反喷前缘。由掌口朝前下方剖开，再逐笔画撕开的两侧。
// 沿喷流轴量外缘半径、内侧开口、毛边和轮廓起伏。
const swell=[
 [-1,.08,0,0,.9],[0,.67,0,.01,.78],[1,1.71,0,.019,1.02],
 [2,2.45,0,.014,1.01],[3,2.786,0,.015,1.07],[4,2.835,0,.019,1.12],
 [5,2.847,.109,.018,1.02],[6,3.287,.615,.016,1.02],[7,3.92,.787,.014,.88],
 [8,4.75,.875,.014,.84],[9,5.64,.93,.017,.78],
 [10,6.77,.967,.012,.76],[11,8.07,.994,.022,.72],[12,9.54,1,.012,.66]
];
// 各手所用的局部画。爆开的最初一拍较尖，鼓起后让位给大弧和卷边。
// 首张、第二张、第二张比重、相对偏转。第二手改变相位和局部弧长。
const fireSheet=[
 [[3,0,.22,.39],[0,3,.06,.09],[0,1,.06,.07],[0,1,.42,.04],[1,2,.10,-.08],
  [2,3,.30,-.05],[3,4,.58,.03],[4,3,.05,.06],[4,3,.06,.092]],
 [[2,0,.49,-.46],[0,3,.14,-.57],[0,1,.21,-.54],[0,1,.35,-.48],[2,1,.42,-.36],
  [3,1,.16,-.23],[3,4,.56,-.15],[4,1,.13,-.087],[4,1,.1,-.03]]
];
function radialSample(j,a){
 const idx=a*720/TAU;
 const n=Math.floor(idx),i=(n+1440)%720;
 const src=FIRE_RAYS[j];
 return (src[i]+(src[(i+1)%720]-src[i])*(idx-n))*.001
}
function edgeShape(k,t,a,e,weight){
 const off=.032*Math.sin(3*a+k*3.7+.43*t)+.014*Math.cos(7*a-1.23*t);
 const q=(k?1:-1)*(a+e[3]+off);
 const b=q-.169+.013*t;
 const r=lerp(radialSample(e[0],q),radialSample(e[1],b),e[2]);
 return 1+weight*(r-1)
}
function burnMouth(h,fire){
 const {k,t,w,u,v}=h;
 const edge=[],id=(Math.round(t)+k)%3+1;
 for(let i=0;i<312;i++){
    const a=i*TAU/312,q=a+(k?-.61:.57)-t*.084;
    const r=w*(.981+.76*(radialSample(id,q)-1)+.032*Math.sin(7*a+2.89*t));
    const n=Math.cos(a),m=Math.sin(a);
    edge.push(n*r,m*r+.095*n*r)
 }
 c.save();c.translate(.85*u,.86*v);
 c.globalAlpha*=1-ease(8.1,10.5,t);
 shellPoly(edge,.024,rimColor(fire,.112));c.restore()
}
// 按第九集水面制动的方向将掌前纵深投到下方。靠手的一端收窄，远端继续发散。
// 两手错开发力，向两侧各展开约 25 度。脱手后独立惯性运动。
function plumeAxis(t,k){
 return poseAt([[-1,.396],[1,.422],[4,.48],[6,.518],[9,.60],[16,.665]],t)[0]+(k?.097:.014)
}
function crestCenter(h){
 const {x,y,r,k,t,sign}=h;
 const aim=plumeAxis(t,k),rise=1-ease(4.2,5.37,t);
 const length=poseAt([[-1,0],[0,.351],[1,1.16],[2,1.786],[3,2.136],[4,2.433],[5,2.924],[6,3.57]],t)[0];
 const u=x+sign*r*(length*Math.sin(aim)+.285*crossfade(t,0,1.1,2.8,4.8)),v=y+r*length*Math.cos(aim);
 if(t<4.2)return [u,v,r];
 // 以当前倍率下外焰离手的时刻，求手腕的连续位置，不取整到某一张原画。
 const source=300+k,at=pulseAt(source),a=breakBody(at,rigCam(at)),z=pulseSize(source);
 const [bx,by]=a.bones[k+1].slice(-2);
 const n=t-5,beta=plumeAxis(5,k);
 const ox=bx+sign*(z*2.924*Math.sin(beta)+n*(37.22+2.03*n));
 const oy=by+z*2.924*Math.cos(beta)+n*(39.97+3.48*n);
 return [lerp(ox,u,rise),lerp(oy,v,rise),lerp(z,r,rise)]
}
function innerMask(dx,dy,k,t){
 const near=Math.max(0,-dx),inside=Math.max(0,dy);
 const carry=1-ease(6.5,10.8,t);
 return (1-.171*near**3)*(1-(.38+.16*near)*inside**2*carry)*(1+.091*Math.max(0,-dy)**2)
}
// 每一段壳各自收窄。不规则缺口从靠近躯干的一侧先打开。
function fireCrest(h,fire){
 const {k,t,sign}=h;
 const [cx,cy,z]=crestCenter(h),[radius,hole,ripple,weight]=poseAt(swell,t);
 const rad0=radius*lerp(1,BREAK_OFF.rim,crossfade(t,2.52,3.938,4.47,6.127));
 // 向外运动时的局部单位在手掌离开后固定。
 c.save();c.translate(cx,cy);c.scale(z*sign,z);
 const a0=plumeAxis(t,k),open=ease(.1,3.4,t),release=ease(5.2,9.2,t);
 c.rotate(.5*Math.PI-a0);
 c.scale(1.16+.195*open-.31*release,.871-.078*open+.031*release);
 if(t<=11.7){
    const cel=Math.min(8,Math.max(0,t)),i0=Math.floor(cel),i1=Math.min(8,i0+1);
    const e=fireSheet[k][i0],next=fireSheet[k][i1],mix=cel-i0;
    const wave=[],inner=[],breaks=[],open=ease(3,6,t);
    const fray=ease(5.2,8.53,t),drift=ease(6.1,11,t),phase=.3+2.7*k;
    const rand=noiseSource(59993+94*k+Math.round(t*2)*281);
    const N=720;let live,startsLive=false;
    for(let i=0;i<N;i++){
       const v=i*TAU/N,dx=Math.cos(v),dy=Math.sin(v);
       const neck=Math.max(0,-.94*dx-.35*dy);
       const back=Math.max(0,-dx);
       const chop=fray*(.43+.57*drift);
       const rough=ripple*((rand()-.5)*1.9+.42*Math.sin(38*v+phase-1.7*t));
       const move=drift*.112*Math.sin(4*v-1.3*phase+.14*t);
       const a=v+move;
       const prior=edgeShape(k,t,v,e,weight);
       const profile=mix===0?prior:lerp(prior,edgeShape(k,t,v,next,weight),mix);
       const deform=.022*Math.cos(4*v+t+phase)+.023*Math.sin(v*3+.6*t-k);
       const rscale=rad0*innerMask(dx,dy,k,t);
       const protect=(1-ease(3.1,5.2,t))*Math.max(0,-.77*dx+.638*dy)**3;
       const full=rscale*(profile+rough+deform-.8*protect*Math.max(0,profile-.911));
       const shape=.96+.044*Math.sin(6*v-.74*t)+.027*Math.sin(17*v+phase+.44*t)+rough*.76;
       const torn=Math.max(0,.12+.66*Math.sin(8*v+1.3*k+.09*t)+.47*Math.cos(15*v+.18*t-phase)+.19*Math.sin(26*v+4.91))**1.4;
       const split=chop*(.51*torn+.33*back+.04)+ease(5.2,7.3,t)*(.35*neck+.22*back);
       const distance=hole*rscale*shape;
       // 脱落时，先保留尖角连成的弧，再让缺口长大。切断的两端自然收尖。
       const rad1=lerp(distance,full*(hole-.064*Math.max(0,profile-1)),fray*.72);
       const rin=Math.min(full,rad1+rscale*split);
       const bow=.043*open*Math.sin(4*v-.13*t+phase)+.019*Math.sin(7*v+phase+1.32*t);
       const S=Math.sin(a),C=Math.cos(a);
       const flute=open*.162*(.81+.19*Math.sin(a*11+3.54*k+t*.466));
       const drag=Math.max(C,0)*flute*(.636*Math.sin(a*26+t+2.2*k)+.35*Math.sin(a*43+4.81*k+t*.92));
       const x=C*full-S*bow+full*drag,y=(S*full+C*bow)*(1+.17*C*open);
       const q=full-rin;
       if(q>.002||t<5.32){
          if(i===0)startsLive=true;
          wave.push(x,y);inner.push(C*rin-S*bow,S*rin+C*bow);
          if(!live){live=[[],[]];breaks.push(live)}
          live[0].push(x,y);live[1].push(C*rin-S*bow,S*rin+C*bow)
       }else live=null
    }
    if(t<6)glow(0,0,rad0*1.5,rad0*1.48,[255,216,74],.38*(1-ease(4.1,6,t)));
    const fillShell=(path,opacity)=>{
       c.save();c.scale(1.022,1.028);
       c.fillStyle=rimColor(fire,.298,.27*opacity);c.fill(path,'evenodd');c.restore();
       c.fillStyle=rimColor(fire,.091,opacity);c.fill(path,'evenodd')
    };
    if(wave.length===2*N){
        fillShell(polygon(hole>.032?[wave,inner]:[wave],.022),1)
    }else{
       if(live&&startsLive&&breaks.length>1){
         breaks[0]=live.map((seg,k)=>seg.concat(breaks[0][k]));breaks.pop()
       }
       for(const [outer,inside] of breaks){
          if(outer.length<=4)continue;
          const ring=outer.slice();
          for(let j=inside.length-2;j>=0;j-=2)ring.push(inside[j],inside[j+1]);
          fillShell(polygon([ring],.031),1-ease(9.2,11.63,t))
       }
    }
 }
 if(t>=2.4)earlyLobes(k,t,fire);
 if(t>=2.5)peelOff(k,t,rad0,fire);
 c.restore()
}
// 从正面掠出的细碎外焰。透视使大块越靠近镜头散得越快，向胸口的一边先熄灭。
function peelOff(k,t,rad0,fire){
 const rng=noiseSource(275149+k*103);
 const color=rimColor(fire,.104),size0=(k?1.107:1);
 for(let i=0;i<97;i++){
    const a=TAU*(i+rng()*.95)/97,side=Math.max(0,-Math.cos(a)),q=i%6;
    const born=(q<2?3.65:5.18)+rng()*3.91-(q===5?2.42:0);
    const age=t-born,life=(3.23+rng()*6.14)*(1-.83*side);
    const loft=1.01+(rng()-.35)*.26,drift=.029*(rng()-.5),spin=.103*(rng()-.43);
    const slip=rng()*.18+.106,vol=(q===0?.182:q===1?.107:.049)*(.6+rng()*.92);
    const length=vol*(1.31+3.68*rng()),tip=.46+rng()*.31,wrinkle=rng()-.42,twist=(rng()-.5)*1.53;
    if(age<0||age>life)continue;
    const y=age/life,ph=a+age*drift;
    const along=innerMask(Math.cos(a),Math.sin(a),k,t);
    const radius=loft*(rad0+age*slip)*along;
    const u=radius*Math.cos(ph),v=radius*Math.sin(ph);
    if(u<-2&&v<-.4)continue;
    const w=vol*(1-y*y)*Math.min(1,.37+age*.8)*size0;
    const scale=Math.min(1,.22+.78*age)*(1-y**1.66);
    sparkPetal(u,v,ph+twist+.6+spin*age,length*scale,w,wrinkle,tip,color)
 }
}
