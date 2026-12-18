// 从第 39 版拆出的纯函数。坐标向右、向下为正。Node 可直接导入。
const sat = v => Math.min(1,Math.max(0,v));
const lerp = (x,y,t) => x + (y-x)*t;
const FOCAL = 1100;
const unit=(a,b,t)=>sat((t-a)/(b-a));
const ease5=(a,b,t)=>{const u=unit(a,b,t);return u*u*u*(10+u*(6*u-15))};
const tween=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const point=(x,y,dx,dy)=>[x+dx,y+dy];
const shifted=(q,x,y)=>[q[0]+x,q[1]+y];
const length2=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const average=(a,b)=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
const rad=ang=>ang*Math.PI/180;
function rotate2(p,t){
 const co=Math.cos(t),si=Math.sin(t);
 return [p[0]*co-p[1]*si,p[0]*si+p[1]*co]
}
function lerpArc(a,b,t,h=0){
 const q=tween(a,b,t),l=length2(a,b)||1,f=h*4*t*(1-t)/l;
 return [q[0]+(a[1]-b[1])*f,q[1]+(b[0]-a[0])*f]
}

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
function toStage(head,bones,ring=[]){
 const [x,y,r]=head;
 return {head,bones:bones.map(b=>b.map((v,k)=>(k%2?y:x)+r*v)),ring}
}
function screenPoint(cam,x,y,z){
 const distance=cam.z+z, s=FOCAL/distance;
 return [960+x*s,cam.vanish+(cam.height-y)*s,s]
}
function twoBones(a,b,lengthA,lengthB,bias=1,depth=0){
 const x=b[0]-a[0],y=b[1]-a[1],d=Math.sqrt(x*x+y*y+depth*depth);
 if(d<1e-9)throw new RangeError("无法从重合端点推断肘/膝朝向");
 const t=(lengthA**2-lengthB**2+d*d)/(2*Math.max(.0001,d));
 const q=Math.sqrt(Math.max(0,lengthA**2-t*t))*bias/(Math.hypot(x,y)||1);
 return [a[0]+x*t/d-y*q,a[1]+y*t/d+x*q];
}
const PULSE_DURATION=1.3;
function pulseFrame(f){return 295+(f-295)/PULSE_DURATION}
function pulseAt(s){return 295+(s-295)*PULSE_DURATION}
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
const crewBeats={
 W:[0,.885,1.475,2,3.43,4,5.048,5.552,6.04,7.445,8],
 O:[0,1,1.81,2.229,3,3.745,4.746,5.414,6.121,7.07,8.047,8.88,9.62,10.42,11.18,12],
 B:[0,.59,1.776,2.36,3,3.775,4.956,5.35,6.211,7,8.13,9,9.55,10.33,11.15,12],
 Y:[0,.887,1.68,2.04,3.261,4.05,4.747,5.6,6.41,7.21,8],
 G:[0,.939,1.635,2.287,3.136,4.0,4.842,5.72,6.567,7,7.844,8.779,9.612,10.39,11.21,12],
 T:[0,.752,1.597,2,3.102,4,4.758,5.61,6.042,7.05,8,8.849,9.911,10.738,11.39,12,12.824,13.71,14.27,15.169,16],
 R:[0,.977,1.763,2.14,3.194,4,4.391,5.602,6.533,7,7.788,8.668,9.575,10.38,11.19,12]
};
function crewTime(a){
 const k=a.age;
 if(k<0)return -2;
 const curve=crewBeats[a.id];
 if(curve&&k<curve.length)return curve[k];
 if(a.id==='W'&&k>=42&&k<55)return [33.6,34.04,35,36,37,37.71,38.29,39,40,41,41.763,42.41,43.15][k-42];
 return k*.8
}

// 保留同一个角色的局部节奏，只平移起始帧。D 只保持站姿。
function lineup(frame,first){
 if(!Number.isInteger(frame)||!Number.isInteger(first))throw new TypeError("请用整数帧");
 return CREW.map(({id,label,beat})=>({id,label,
   start:id==='D'?null:first+beat,
   pose:id==='D'?null:crewTime({id,age:frame-first-beat})}));
}
export {rotate2,lerpArc,ease5,hinge2,doubleCurve,twoBones,toStage,screenPoint,pulseFrame,pulseAt,lineup};
