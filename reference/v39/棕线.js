// 阳台后排的棕色高个。F20830 参照四肢比例，F26886–26908 参照绕臂与下压。
// 位置为头心、髋的起伏与侧移。
const highChest=[
 [-2,.042,.0,.107,.0,.017,.0],
 [0,.059,-.048,.119,-.008,.038,0],
 [2,.029,-.181,.183,-.081,.089,.03],
 [4,-.037,-.247,.25,-.115,.184,.082],
 [6,-.203,-.33,.235,-.167,.142,.104],
 [8,-.389,-.401,.118,-.133,.058,.0],
 [10,-.531,-.075,.075,.121,-.152,.67],
 [12,-.486,.708,-.009,.33,-.175,.201],
 [14,-.387,.859,-.031,.467,-.142,.073],
 [18,-.162,.306,.013,.173,.024,.114],
 [22,-.09,.227,.035,.122,.082,.067],
 [26,-.139,.283,.018,.167,.073,.085]
];
// 两肘、两腕分开定点。头只跟随肩带俯仰。
const highReach=[
 [-2,-.92,2.614,-1.387,4.413,1.114,2.453,1.523,4.224,.277],
 [0,-1.601,1.761,-2.268,3.351,1.168,2.045,2.105,3.657,.191],
 [1,-2.467,1.529,-2.897,1.044,1.277,2.149,2.389,3.816,.181],
 [2,-2.839,.645,-2.223,-1.214,1.385,2.316,2.411,3.844,.253],
 [4,-2.075,-.14,-.468,-.417,1.37,2.362,2.459,3.933,.225],
 [6,-2.481,.304,-1.102,-1.016,1.573,2.311,2.597,3.913,.237],
 [8,-2.212,.513,-1.609,-1.478,1.733,2.081,2.729,3.719,.202],
 [9,-2.164,.998,-2.54,-.631,1.778,1.924,2.794,3.534,.229],
 [10,-1.594,1.608,-3.119,.778,1.611,1.867,2.905,3.397,.245],
 [10.47,-1.419,1.806,-2.796,1.323,1.635,1.824,2.841,3.219,.254],
 [11,-1.299,1.932,-2.393,2.113,1.621,1.794,2.701,3.048,.258],
 [12,-1.181,1.99,-1.894,3.215,1.549,1.704,2.368,2.914,.294],
 [14,-1.113,1.827,-1.503,3.131,1.432,1.531,2.218,2.327,.29],
 [18,-1.116,2.234,-1.679,3.652,1.266,1.897,1.963,3.43,.305],
 [22,-1.164,2.21,-1.725,3.815,1.224,1.904,1.939,3.501,.273],
 [26,-1.198,2.293,-1.712,3.856,1.31,2.114,1.817,3.786,.285]
];
// 动作来自第14集 F26912–26929，末端轮廓来自第9、12集。上举时缩短，展开后与手腕一起绕下。
// t、轴线角度、手腕到上端距离、手腕到下方尖角的距离。定势段保持总长。
const highAccent=[[-1,0,0,0],[5,-.74,0,0],[6,-.67,.52,.3],[8,-.47,2.722,1.52],
 [9,.02,4.015,1.86],[10,.592,5.382,1.69],[11,.826,5.74,1.82],
 [12,.746,6.005,2.28],[14,.51,5.746,3.35],[17,.39,5.881,4.174],[21,.42,6.12,3.935],[26,.409,6.173,3.882]];
function tallPose(t){
 const [x,y,h,k,b,sq]=poseAt(highChest,t);
 const [lx,ly,lu,lv,rx,ry,ru,rv,bend]=poseAt(highReach,t);
 const [angle,head,tail]=poseAt(highAccent,t);
 const H=[x,y-9.961],p=[h,k-5.1],n=shifted(H,.118,.783);
 const torso=[...n,...lerpArc(n,p,.368,b),...lerpArc(n,p,.703,b*.81),...p];
 const left=shifted(H,lu,lv),right=shifted(H,ru,rv);
 const arms=[hinge2(n,shifted(H,lx,ly),left,bend,.056),
             hinge2(n,shifted(H,rx,ry),right,.287,-.077)];
 const legs=[-1,1].map(s=>hinge2(p,[s*(1.011+k*.63)+h*.47,-2.82+k*.29],[s*1.30,-.065],.283,-.055*s));
 const stripe=[shifted(left,-Math.sin(angle)*tail,Math.cos(angle)*tail),shifted(left,Math.sin(angle)*head,-Math.cos(angle)*head)];
 return {torso,arms,legs,head:H,accent:stripe,sq}
}
function dryStroke(curve,w0,w1,j,ink,ridges=.048){
 const rand=noiseSource(j),n=(curve.length-2)/6,a=[],b=[],thread=[];
 for(let i=0;i<n;i++){
    const s=i*6;
    const [ax,ay,bx,by,cx,cy,dx,dy]=curve.slice(s,s+8);
    for(let p=i?1:0;p<=25;p++){
       const t=p/25,u=1-t,v=(i+t)/n;
       const x=ax*u**3+3*bx*t*u*u+3*cx*t*t*u+dx*t**3,y=ay*u**3+3*by*t*u*u+3*cy*t*t*u+dy*t**3;
       const vx=u*u*(bx-ax)+2*u*t*(cx-bx)+t*t*(dx-cx),vy=u*u*(by-ay)+2*u*t*(cy-by)+t*t*(dy-cy);
       const scale=1/(Math.hypot(vx,vy)||1),tx=-vy*scale,ty=vx*scale;
       const w=.5*lerp(w0,w1,v)+.029*Math.sin(v*Math.PI);
       const coord=m=>[x+tx*m,y+ty*m];
       const plus=w+(rand()-.46)*ridges*1.55,minus=w+(rand()-.47)*ridges*1.62;
       a.push(coord(plus));b.push(coord(-minus));
       thread.push(coord(w+.042+rand()*.063));
    }
 }
 cutForm(a.concat(b.reverse()),ink);
 c.save();c.globalAlpha=.67;
 lineInk(thread,.019,ink);
 for(let k=1;k<thread.length-3;k+=3){
    const p=k%2?thread[k]:a[k];
    lineInk([p,shifted(p,rand()*.14-.06,rand()*.11-.093),thread[k+1]],.017,ink);
 }
 c.restore()
}
function tallPlayer(a){
 const p=tallPose(a.t),col=a.col;
 contactShadow([[-1.30,0],[1.3,0]],.92,-.36,.77);
 const j=1919+Math.trunc(Math.max(0,Math.min(26,a.t))*.55);
 if(a.t>5.14){
    const [u,v]=p.accent;
    const k=ease(5.63,9.18,a.t),s=tween(u,v,.53*k/(length2(u,v)||1));
    const seg=[...s,...lerpArc(s,v,.3,.017),...lerpArc(s,v,.68,-.015),...v];
    const stem='#58382c';
    dryStroke(seg,.182,.078,j+81,stem,.03);
    // 以 E09 11:04.038 露出的完整轮廓为准，参照 11:04.539 近景的笔触、
    // E12 06:29.347 两侧分开的留白。归正原画坐标，直接跟随现有手腕的透视缩短。
    if(k>0){
       const scale=.01328*k;
       c.save();c.translate(...u);c.rotate(Math.atan2(v[0]-u[0],u[1]-v[1]));c.scale(scale,scale);
       cutForm([[0,4],[5,1],[9,-9],[12,-22],[12,-32],[18,-65],[16,-72],[20,-81],
         [22,-91],[24,-103],[27,-112],[27,-122],[28,-125],[27,-135],[25,-134],
         [24,-139],[21,-138],[19,-141],[17,-138],[14,-127],[11,-116],[8,-107],
         [3,-99],[1,-94],[-6,-91],[-10,-99],[-13,-111],[-16,-119],[-19,-130],
         [-23,-139],[-26,-144],[-29,-141],[-31,-135],[-28,-122],[-28,-109],
         [-24,-100],[-25,-93],[-22,-81],[-23,-76],[-19,-68],[-21,-62],[-17,-57],
         [-16,-46],[-11,-28],[-12,-24],[-10,-17],[-7,-15],[-6,-8]],col);
       lineInk([[-29,-137],[-30,-124],[-29,-116],[-29,-100],[-25,-95],[-25,-82]],1.6,stem);
       lineInk([[-27,-113],[-26,-99],[-29,-101],[-23,-80],[-24,-74],[-19,-59],[-17,-54]],1.45,col);
       lineInk([[26,-134],[28,-121],[26,-114],[24,-97],[19,-78]],1.5,col);
       lineInk([[-16,-51],[-18,-44],[-13,-39],[-11,-26]],1.75,stem);
       c.restore()
    }
 }
 dryStroke(p.arms[1],.334,.123,j+224,col);
 for(let i=0;i<2;i++){
    dryStroke(p.legs[i],.475,.123,j+i*1029,col,.063);
    const sign=i?1:-1;
    cutForm([[sign*1.369,-.221],[sign*1.47,-.006],[sign*1.24,-.025],[sign*1.234,-.124]],col);
 }
 dryStroke(p.torso,.443,.57,j+1,col,.084);
 dryStroke(p.arms[0],.297,.149,j+777,col,.074);
 // 粗糙的排线轮廓和少量逸出的细笔头。
 c.save();c.translate(...p.head);c.rotate(-.053+p.sq*.21);
 const rim=[],rng=noiseSource(j*17),v=.71;
 for(let i=0;i<95;i++){
    const a=i/95*TAU,c0=Math.cos(a),s0=Math.sin(a);
    const z=1+(rng()-.46)*.077+.025*Math.sin(6*a+1.62);
    const soft=.92-p.sq*.49;
    rim.push([Math.sign(c0)*Math.abs(c0)**soft*v*z,Math.sign(s0)*Math.abs(s0)**soft*v*z*1.1]);
 }
 cutForm(rim,col);
 c.save();
 for(let i=0;i<10;i++){
    c.beginPath();c.arc(.143*rng()-.08,.129*rng()-.07,v*(.963+rng()*.106),i*2,i*2+1.89);
    c.strokeStyle=col;c.lineWidth=.011+rng()*.038;c.globalAlpha=.5+rng()*.43;c.stroke()
 }
 c.restore();c.restore()
}
