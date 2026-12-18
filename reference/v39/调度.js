// 三层距离都相对黑空头所在的纵深平面。编号沿用动作卡。
const CREW=[
 {id:'R',x:-18.3,z:-4.1,scale:.96,col:'#db1401',top:9.22,label:'红',beat:39},
 {id:'D',x:-14.1,z:-2.0,scale:.99,col:'#444446',top:9.05,label:'宽肩',beat:9999},
 {id:'Y',x:-9.67,z:-4.0,scale:.94,col:'#fec200',top:9.1,label:'黄',beat:19},
 {id:'O',x:-5.32,z:-5.1,scale:1.02,col:'#ff6e02',top:8.66,label:'橙',beat:9},
 {id:'W',x:0,z:-5.85,scale:1.03,col:'#ffffff',top:10.05,label:'白衣',beat:0},
 {id:'B',x:5.34,z:-5.2,scale:.98,col:'#24bfff',top:9.16,label:'蓝',beat:11},
 {id:'G',x:9.7,z:-4.3,scale:.98,col:'#5fb400',top:9.01,label:'绿',beat:22},
 {id:'T',x:15.18,z:-1.32,scale:.99,col:'#50352c',top:10.64,label:'高个',beat:29},
 {id:'P',x:18.59,z:-4.36,scale:.99,col:'#110c12',top:8.02,label:'像素',beat:42}
];
const PAIR=[
 {id:'red',x:-7.77,z:-38.767,name:'红空头',tint:'#f51711'},
 {id:'grey',x:7.16,z:-40.88,name:'灰空头',tint:'#4b4e52'}
];
function allCrew(cam){
 return CREW.map(t=>{
   const [x,y,s]=screenPoint(cam,t.x,0,t.z);
   return {...t,s:s*t.scale,sx:x,sy:y,age:cam.f-ASSEMBLE-t.beat}
 });
}
function whenVisible(){
 for(let f=REST+1;f<500;f++){
    const cam=rigCam(f);
    if(CREW.every(t=>{
       const [x,y,s]=screenPoint(cam,t.x,0,t.z);
       return y<=1079&&x-2*s>=0&&x+2*s<=1920&&y-t.top*s>0
    }))return f;
 }
 return PANEND;
}
const ASSEMBLE=whenVisible();
const hoverLine=[
 [243,707.66908857,566.31212485,22.9534123],[245,708.56,565.82,23.112],
 [252,721.2,559,24.18],[263,755.2,535.5,27.76],
 [275,815.1,485.4,34.92],[282,862.3,434.2,41.85],[289,903.9,383.6,51.91],
 [293,925.6,352.8,59.41],[295,935.2,332.1,63.95],[297,944.3,307.2,68.46],
 [300,956.3,257.4,74.05],[304,964.3,192.3,78.24],[309,967.5,126.7,80.65],
 [315,964.8,81.4,81.53],[321,960.8,60.2,81.26],[327,959.4,50.8,80.72],
 [330,959.15,49.6,80.2]
];
// 平面位移和沿镜头方向的进深分开积分。第 295 帧首喷，第 299 帧仍在加速。
// 先把喷焰的方向画清楚，再把进深速度降下去。所有后退参数仍按场景时间取值。
const pushAndBrake=(()=>{
 const start=poseAt(hoverLine,263),prev=poseAt(hoverLine,262);
 const coast=[.626,.503,.375,.267,.169,.109,.075,.049,.032,.021,.014,.009,.005,.003,.002,.001];
 const side=[5.87,4.47,3.09,2.03,1.21,.77,.44,.245,.106,.046];
 const add=a=>a.reduce((x,y)=>x+y,0);
 const [x,y,rad]=start,d=FOCAL/rad;
 const v0=d-FOCAL/prev[2],w0=x-prev[0],h0=prev[1]-y;
 const dest=FOCAL/81.7124+add(coast);
 const p=967.5-add(side);
 const track=[];
 const accelerate=(u,n,v,dist)=>u*v+(dist-n*v)*u*u/(n*n);
 const lift=[[295,350.88],[296,341.32],[297,330.97],[298,318.52],[299,303.7],[301,267.8],
      [303,227.15],[306,170.72],[309,127.23],[313,89.26],[317,68.44],
      [321,57.17],[326,50.83],[329,49.71],[330,49.60],[331,49.71]];
 const settle=[[309,967.5],[315,964.8],[321,960.8],[327,959.4],[330,959.15]];
 const ref=FOCAL/81.7124,h=FOCAL/80.2;
 const tail=[[315,ref],[318,ref+.016],[322,ref+.079],[326,h-.090],[329,h-.018],[330,h],[331,h+.017]];
 for(let i=263;i<=330;i++){
    const u=i-263;
    const xx=i<=299?x+accelerate(u,36,w0,p-x):i<=309?p+add(side.slice(0,i-299)):poseAt(settle,i)[0];
    const yy=i<=295?y-accelerate(u,32,h0,y-350.88):poseAt(lift,i)[0];
    const dd=i<=299?d-accelerate(u,36,-v0,d-dest):i<=315?dest-add(coast.slice(0,i-299)):poseAt(tail,i)[0];
    track.push([i,xx,yy,FOCAL/dd])
 }
 return track
})();
function heroPin(f,cam){
 if(f<=263)return poseAt(hoverLine,f);
 if(f<=BRAKED)return poseAt(pushAndBrake,f);
 if(f<=REST){
    const t=unit(BRAKED,REST,f),h=t*t*(3-2*t),m=descent[Math.min(59,Math.max(0,f-BRAKED-1))];
    const x=lerp(959.15,960,h)+Math.sin(t*TAU)*2.4+Math.sin(t*Math.PI)*(m.head[0]-960)*.55;
    const y0=V_REST-(HEIGHT_BLACK-H_REST)*REST_R;
    const y=lerp(49.6,y0,h)+Math.sin(t*Math.PI)**2*(m.head[1]-lerp(49.53,211,t))*.27;
    const r=lerp(80.2,REST_R,t*.59+h*.41);
    return [x,y,r];
 }
 const t=f-REST;
 const [x,y,r]=screenPoint(cam,0,HEIGHT_BLACK,0);
 const shift=airBalance(f);
 return [x+r*(Math.sin(t*.081)*.029+shift.x),y+r*(.05*Math.sin(t*.106)*ease(0,20,t)-shift.up*.66),r]
}
function splitPose(f,s,x,y){
 const [cx,cy,r,b,angle,w]=f.head;
 const translate=q=>q.map((u,k)=>(k%2?y:x)+(u-(k%2?cy:cx))*s);
 return {head:[x,y,r*s,b*s,angle,w*s],bones:f.bones.map(translate),ring:f.ring?.map(q=>q.map(translate))||[]};
}
function hoverFrame(f,k=1){
 if(f<=BRAKED)return (f-BRAKED+116)%60;
 if(f<=REST)return f-BRAKED-1;
 // 循环接点逐手比较尾焰掩膜。末张接右焰第 3 张，左焰后续以 43 张为一轮。
 const u=f-REST;
 if(k===0)return u<=50?u-1:7+((u-51)%43);
 return 2+((u-1)%58);
}
function driftJoint(f,k){
 const t=f-BRAKED,s=k%2?-1:1,free=ease(0,14,t);
 const hang=crossfade(f,331,350,360,378),lift=crossfade(f,366,382,388,404),late=ease(REST,415,f);
 const u=t-s*2.6;
 if(k<3){
    const x=s*(.038*hang+.085*lift+free*.032*Math.sin(u*.105))+.025*late*Math.sin(u*.118+s*2.3);
    const y=-.027*hang-.035*lift+free*.019*Math.sin(u*.143+s*1.93);
    return [x,y]
 }
 return [s*(.042*hang-.032*lift+free*.029*Math.sin(.097*u-.54))+
         free*.051*Math.sin(u*.084-.78),free*.023*Math.sin(.080*u+1.96*s)-lift*.014]
}
function steadyBody(f,cam){
 const [x,y,r]=heroPin(f,cam),j=hoverFrame(f),a=descent[j];
 const p=splitPose(a,r/a.head[2],x,y);
 // 从肘到腕、从膝到足尖逐步放松。肩胯铰点不移动，制动的余势传到末端。
 for(const k of [1,2,3,4]){
    const [dx,dy]=driftJoint(f,k),b=p.bones[k];
    for(let n=1;n<=3;n++){
        const h=[0,.156,.691,1][n];
        b[n*2]+=r*h*dx;b[n*2+1]+=r*h*dy
    }
 }
 return f>REST?readyInAir(f,p):p
}
function olderPose(f){
 const t=sourceTime(f),i=t-1;
 const j=Number.isInteger(i)?Math.max(10,Math.min(89,Math.round(10+79*(i-155)/84))):48+(i-195);
 return i<192?distant[j]:divePose(t)
}
function holdJets(f,cam,g){
 if(!settings.fire)return;
 for(let k=0;k<2;k++){
    const pic=descent[hoverFrame(f,k)],s=g.head[2]/pic.head[2];
    const [x,y]=g.bones[k+1].slice(-2),[u,v]=pic.bones[k+1].slice(-2);
    const t=f-BRAKED,wind=ease(2,21,t),hover=ease(382,407,f);
    const balance=crossfade(f,367,383,386,398);
    const width=1-.014*wind*Math.sin(t*.151+k*1.7)+balance*.035;
    const height=1+.046*balance+.029*wind*Math.sin(t*.113+k*2.1)-.058*hover;
    const tilt=wind*.009*Math.sin(t*.137+k)+hover*.014*Math.sin(.179*t+k*1.67);
    c.save();c.translate(x,y);c.rotate(tilt);
    c.scale(s*width,s*height);c.translate(-u,-v);
    const layer=f<=REST?pic:supportStream(f,k,pic,g);
    flameLayer(layer,1,k);c.restore()
 }
}
function pairCam(t,cam){
 const [sx,sy,s]=screenPoint(cam,t.x,0,t.z);
 const depth=cam.z+t.z,ratio=depth/(DOLLY.at(-1)[1]+t.z);
 if(depth<.001)return null;
 const u=ease(.55,.95,ratio),left=t.x<0;
 // 近处环向前平移时，照片边缘只能先看到朝向中央的一侧。关节在各自深度投影。
 const yaw=lerp(rad(80),rad(left?8:6),u);
 return {...t,sx,sy,s,depth,ratio,yaw,left,look:left?1:-1};
}
function twoFront(cam){
 return PAIR.map(t=>pairCam(t,cam)).filter(t=>t&&t.sx+t.s*3>0&&t.sx-t.s*3<1920)
}
