// 帧号从 1 开始。内部舞台 1920 × 1080。动画按帧计算，逐帧跳转不依赖前一帧。
const CAMERA_LOCK=648;
const FRAMES=660, BRAKED=330, REST=390, PANEND=466, FOCAL=1100;
const TAU=Math.PI*2;
const fieldSettings={team:true,duo:true,tint:true};
const unit=(a,b,t)=>sat((t-a)/(b-a));
const ease5=(a,b,t)=>{const u=unit(a,b,t);return u*u*u*(10+u*(6*u-15))};
const crossfade=(n,a,b,c0,d)=>ease(a,b,n)*(1-ease(c0,d,n));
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
function ellipseDot(x,y,rx,ry,fill){
 if(rx<=.0001||ry<=.0001)return;
 c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
}
function circleDot(x,y,r,fill){ellipseDot(x,y,r,r,fill)}
function lineInk(points,w,col,cap='round',join='round'){
 c.lineWidth=w;c.strokeStyle=col;c.lineCap=cap;c.lineJoin=join;
 c.beginPath();c.moveTo(...points[0]);
 for(let j=1;j<points.length;j++)c.lineTo(...points[j]);c.stroke();
}
function softLine(points,w,col,cap='round'){
 if(points.length<2)return;
 c.lineWidth=w;c.strokeStyle=col;c.lineCap=cap;c.lineJoin='round';
 c.beginPath();c.moveTo(...points[0]);
 for(let n=1;n<points.length-1;n++){
    const p=points[n];c.quadraticCurveTo(...p,...average(p,points[n+1]))
 }
 c.lineTo(...points.at(-1));c.stroke();
}
function curveInk(a,b,d,h,w,col,cap='round'){
 c.lineWidth=w;c.strokeStyle=col;c.lineCap=cap;c.lineJoin='round';
 c.beginPath();c.moveTo(...a);c.bezierCurveTo(...b,...d,...h);c.stroke()
}
function inkRing(x,y,r,w,col){
 c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.arc(x,y,Math.abs(r),0,TAU);c.stroke()
}
function cutForm(p,fill){
 c.beginPath();c.moveTo(...p[0]);for(let k=1;k<p.length;k++)c.lineTo(...p[k]);c.closePath();
 c.fillStyle=fill;c.fill()
}
function littleCanvas(w,h){
 return createDrawingSurface(w,h); // 由画布宿主实现
}
function paletteGrad(x,y,u,v,stops){
 const g=c.createLinearGradient(x,y,u,v);
 for(let [t,col] of stops)g.addColorStop(t,col);
 return g;
}
function spotLight(x,y,rw,rh,rgb,alpha=.5,fall=.42){
 if(rw<=0||rh<=0||alpha<=0)return;
 const base='rgba('+rgb+',';
 c.save();c.translate(x,y);c.scale(rw,rh);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,base+alpha+')');g.addColorStop(fall,base+alpha*.48+')');g.addColorStop(1,base+'0)');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
// Smooth cubic path passing through the selected joints. A sharp change of direction
// needs a short join at the extremum instead of a rounded midpoint that cuts the corner.
function limbLine(a,j,b,w,col,bend=.26,cap='round'){
 const u=tween(a,j,1-bend),v=tween(j,b,bend);
 c.lineWidth=w;c.strokeStyle=col;c.lineCap=cap;c.lineJoin='round';
 c.beginPath();c.moveTo(...a);
 c.lineTo(...u);c.quadraticCurveTo(...j,...v);c.lineTo(...b);c.stroke()
}
function circlePath(path,x,y,r){path.moveTo(x+r,y);path.arc(x,y,r,0,TAU)}
function asPath(points){const p=new Path2D();p.moveTo(...points[0]);for(let j=1;j<points.length;j++)p.lineTo(...points[j]);p.closePath();return p}
function screenPoint(cam,x,y,z){
 const distance=cam.z+z, s=FOCAL/distance;
 return [960+x*s,cam.vanish+(cam.height-y)*s,s]
}
function mul3(d,e,t){return d.map((p,i)=>p+(e[i]-p)*t)}
function twoBones(a,b,lengthA,lengthB,bias=1,depth=0){
 const x=b[0]-a[0],y=b[1]-a[1],d=Math.sqrt(x*x+y*y+depth*depth);
 const t=(lengthA**2-lengthB**2+d*d)/(2*Math.max(.0001,d));
 const q=Math.sqrt(Math.max(0,lengthA**2-t*t))*bias/(Math.hypot(x,y)||1);
 return [a[0]+x*t/d-y*q,a[1]+y*t/d+x*q];
}
