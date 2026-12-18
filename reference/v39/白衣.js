// 中央白衣。时间 t=0 在旧片 F26918 附近。以白色面部半径为局部单位。
// t 头部向下 肘x y 前臂尖x y 锥臂粗细
const gatherPose=[
 [-2,0,.46,2.02,.949,3.166,.042],
 [-1,0,.45,1.99,.938,3.148,.042],
 [0,-.016,.49,1.965,.927,2.939,.052],
 [1,-.008,.50,1.975,.922,2.915,.054],
 [2,.034,.512,1.711,.886,2.348,.062],
 [3,.047,.537,1.716,.893,2.324,.063],
 [4,.107,.873,1.754,.914,1.766,.144],
 [5,.121,.89,1.729,.919,1.749,.136],
 [6,.173,1.049,1.416,.797,1.047,.098],
 [7,.154,1.056,1.413,.803,1.041,.092],
 [8,.126,1.075,1.34,.79,.89,.082],
 [9,.124,1.075,1.335,.79,.885,.079],
 [11,.107,1.076,1.298,.79,.842,.079],
 [18,.093,1.081,1.277,.79,.824,.082],
 [26,.089,1.089,1.282,.793,.832,.079],
 [33,.087,1.082,1.276,.782,.822,.074],
 [35,.088,1.069,1.282,.775,.819,.081],
 [36,.076,1.088,1.312,.85,.925,.095],
 [37,.051,1.092,1.331,.922,1.056,.103],
 [38,.015,1.12,1.405,1.153,1.201,.107],
 [39,-.011,1.127,1.427,1.215,1.219,.099],
 [41,.026,1.12,1.391,1.112,1.139,.098],
 [44,.061,1.12,1.406,1.024,1.116,.084],
 [55,.065,1.121,1.403,1.029,1.115,.081]
];
const gatherBall=[
 // t 半横轴 半纵轴 球心在白色面心下方的距离
 [34,0,0,.937],[35,.069,.070,.928],[36,.241,.781,.928],[37,.517,1.368,.931],
 [38,.856,1.056,.981],[39,1.050,.689,1.005],[40,.864,.888,.997],
 [41,.808,.975,.985],[42,.854,.918,.988],[44,.870,.877,.987],
 [48,.872,.874,1.002],[68,.872,.874,1.178]
];
// 第 14 集 F26918 起，沿距发束转折点 0.35、0.78、1.12、1.48 个面部半径取截面。
// 靠近根部的截面先转，尖端随后甩过。光球伸缩时有一次明显的反向摆动。
const hairWave=[
 [-30,48,54,54,54],[-20,63,59,56,55],[-12,58,57,55,58],[-6,42,51,55,56],
 [-2,24,43.4,49.4,51.2],[0,19,36.6,42.4,46.8],[4,12,26.8,33,37.2],[6,22,29,33.2,36.5],
 [8,35,41.7,41,41.8],[12,67,64.3,60.4,57.9],[14.5,76,73.3,67.6,66.1],
 [16,75,73.1,69.1,67.9],[20,55,60.9,62,65.1],[24,34,50.1,54.7,58],[27,30,44.5,49.4,52.2],
 [30,38,48,50,52],[32,50,54,54,54.8],[36,72,68.4,64.4,63.6],[38,75,72,68.5,67.4],
 [40,69,68.4,66.7,67.9],[42,44,55.8,58.8,62.9],[44,28,39.6,48.2,56.6],
 [46,12,23,33.1,44.4],[48,5,15.8,19.9,30.1],[50,3,12.3,14.4,22.9],[52,7,13.5,14.3,20.3],
 [54,14,19,20,23],[56,27,31.6,31,28.9],[58,50,47.7,43.7,40.9],[60,72,65.1,56.8,53.1],
 [62,80,77.3,68.7,63.7],[64,82,81.2,74.8,71.4],[66,80,80.5,75.1,73.9],[68,76,75.8,73.5,73.6],
 [73,42,55,61,65],[79,22,32,40,48],[82,23,30,35,41],[86,43,41,40,42],
 [91,62,61,57,54],[96,54,59,61,61],[102,32,43,50,55],[109,44,48,48,50],[115,50,55,56,56],[125,39,47,52,55]
];
function ribbonTip(t){
 // 从第 577 帧起接续风摆。沿用四个截面，从束口到发梢约滞后 5 帧。
 // 先顺着上一段向下的弧线，再让风速和摆幅分别起伏，停镜后也用动画帧计时。
 const u=t-112,h=poseAt(hairWave,t);
 if(u>0){
   const phi=x=>.278*x+.24*Math.sin(.105*x-.8)-.23;
   const gust=x=>.92+.18*Math.sin(.118*x+.69)-.065*Math.sin(.25*x-.05);
   const wind=(x,a,b)=>a+b*gust(x)*Math.sin(phi(x))+.99*Math.sin(.484*x+1.7);
   const q=u+3.1*(1-ease(0,22,u));
   const flow=[wind(q+1.9,45,17.3),wind(q+.31,49.5,13),wind(q-.95,51,10.8),wind(q-2.25,52.2,10.35)];
   const w=ease5(0,6.9,u);
   for(let i=0;i<4;i++)h[i]=lerp(h[i],flow[i],w);
 }
 const [aa,bb,dd,ee]=h;
 const left=Math.max(.04,Math.min(1,(ee-13)/63)),end=1.79+.062*left;
 const stop=ee+Math.max(-6,Math.min(14,(ee-dd)*.78+5.4*(1-left)));
 // 用四个截面共同定一根三次曲线，避免在每个采样点留下折角。
 const polar=(r,angle)=>[r*Math.cos(rad(angle)),r*Math.sin(rad(angle))];
 const tip=polar(end,stop);
 const p=[],q=[],N=33;
 let aa0=0,ab=0,bb0=0,a1=0,a2=0,b1=0,b2=0;
 for(let [r,theta] of [[.35,aa],[.78,bb],[1.12,dd],[1.48,ee]]){
   const v=r/end,w=1-v,U=3*w*w*v,V=3*w*v*v,R=v**3;
   const pos=polar(r,theta),x=pos[0]-R*tip[0],y=pos[1]-R*tip[1];
   aa0+=U*U;ab+=U*V;bb0+=V*V;
   a1+=x*U;a2+=y*U;b1+=x*V;b2+=y*V;
 }
 const det=aa0*bb0-ab*ab;
 const A=[(a1*bb0-b1*ab)/det,(a2*bb0-b2*ab)/det];
 const B=[(b1*aa0-a1*ab)/det,(b2*aa0-a2*ab)/det];
 for(let i=0;i<=N;i++){
   const u=i/N,l=1-u;
   const shape=(a,b,d)=>l*3*u*(a*l+b*u)+d*u**3;
   const tangent=(a,b,d)=>a*l*l+2*l*u*(b-a)+u*u*(d-b);
   const x=1.275+shape(A[0],B[0],tip[0]),y=1.37+shape(A[1],B[1],tip[1]);
   const tx=tangent(A[0],B[0],tip[0]),ty=tangent(A[1],B[1],tip[1]);
   const width=.248*Math.sin(Math.PI*u)**1.07+.067*l+.014*Math.sin(Math.PI*u*2.05);
   const d=width/(Math.hypot(tx,ty)||1);
   p.push([x+ty*d,y-tx*d]);q.push([x-ty*d,y+tx*d]);
 }
 return p.concat(q.reverse());
}
function tuftOfHair(t,f){
 const u=(f-ASSEMBLE)*.8;
 const locks=ribbonTip(u);
 const h=new Path2D();
 h.moveTo(-.896,1.014);
 h.bezierCurveTo(-1.776,.293,-1.207,-1.514,-.044,-1.509);
 h.bezierCurveTo(.756,-1.546,1.279,-.821,1.308,.015);
 h.bezierCurveTo(1.342,.642,1.293,1.154,1.341,1.39);
 h.quadraticCurveTo(1.342,1.452,1.132,1.445);
 h.bezierCurveTo(.734,1.409,-.471,1.683,-.896,1.014);h.closePath();
 h.moveTo(1.191,1.284);
 for(let v of locks)h.lineTo(...v);
 h.closePath();
 return h
}
function robePath(x,y,b,l){
 const h=new Path2D();
 h.moveTo(-.141,.876);
 h.bezierCurveTo(-.53,1.813,-.805,3.627,-1.057+x,y-.053+b);
 h.bezierCurveTo(-.941+x,y+.129+b,-.145+x,y+.231,.549+x,y+.076);
 h.quadraticCurveTo(.901+x,y+.02,1.087+x,y-.119-b);
 h.bezierCurveTo(.758+x,3.802,.416,1.831,.134,.874);
 h.closePath();
 return h
}
function gownArm(s,t,ex,ey,wx,wy,narrow){
 // 顺着衣侧抬臂，掌尖在最后一拍沿视线缩进肘后。腕尖再次出现时，方向已反转。
 const a=new Path2D();
 if(t<4){
    const rotate=ease(1,2,t),fold=ease(3,4,t);
    const sx=lerp(.125,.117,rotate),sy=.952;
    const spread=.096+.024*rotate-.009*fold;
    const dx=wx-sx,dy=wy-sy,sz=Math.hypot(dx,dy);
    const ux=dy/sz,uy=-dx/sz;
    const d=lerp(.018,.092,fold);
    const r0=.09*fold;
    const tipx=wx-r0*dx/sz,tipy=wy-r0*dy/sz;
    const curve=(p,q,h)=>[s*(p+ux*h),q+uy*h];
    const left=curve(sx,sy,d),right=curve(sx,sy,-d);
    const joint=curve(ex,ey,spread),back=curve(ex,ey,-spread);
    const cap=curve(tipx,tipy,r0),edge=curve(tipx,tipy,-r0);
    a.moveTo(...left);
    a.quadraticCurveTo(...curve(lerp(sx,ex,.47)+.005,lerp(sy,ey,.47),.095+.024*rotate),...joint);
    a.quadraticCurveTo(...curve(lerp(ex,tipx,.49),lerp(ey,tipy,.49),.065+.025*rotate+.014*fold),...cap);
    a.quadraticCurveTo(s*(tipx+1.72*r0*dx/sz),tipy+1.72*r0*dy/sz,...edge);
    a.quadraticCurveTo(...curve(lerp(ex,tipx,.49),lerp(ey,tipy,.49),-.062-.039*rotate),...back);
    a.quadraticCurveTo(...curve(lerp(sx,ex,.49),lerp(sy,ey,.49),-.076-.023*rotate),...right);
    a.closePath();return {p:a,x:s*ex,y:ey,r:0}
 }
 const thick=.109+.008*ease(5,6,t)+.006*ease(9,15,t)-.007*ease(36,39,t);
 const xx=s*ex,yy=ey,hx=.099*s,hy=.95-.026*crossfade(t,4.1,5,6,7)+.025*ease(8,14,t);
 const dx=xx-hx,dy=ey-hy,dist=Math.hypot(dx,dy);
 const nx=dy/dist*thick,ny=-dx/dist*thick;
 a.moveTo(hx+nx,hy+ny);
 a.quadraticCurveTo((hx+xx)*.50+nx,(hy+yy)*.50+ny,xx+nx,yy+ny);
 const u=Math.atan2(ny,nx);
 a.arc(xx,yy,thick,u,u+Math.PI);
 a.quadraticCurveTo((hx+xx)*.50-nx,(hy+yy)*.50-ny,hx-nx,hy-ny);
 a.closePath();
 if(t>5){
    // 先露出弯曲的肘，手尖再从上臂后侧出现，尖端略向肩内弯。
    const m=thick*(1.016+.034*ease(8,13,t))*ease(5,5.47,t);
    const theta=Math.atan2(wy-yy,s*wx-xx);
    const ax=Math.sin(theta)*m,ay=-Math.cos(theta)*m;
    const turn=s*(.044-.061*ease(36,39,t)+.046*ease(39,45,t));
    a.moveTo(xx+ax,yy+ay);
    a.quadraticCurveTo((xx+wx*s)*.5+ax*.77+turn,(yy+wy)*.5+ay*.77-.029,s*wx,wy);
    a.quadraticCurveTo((xx+wx*s)*.5-ax*.74+turn,(yy+wy)*.5-ay*.74-.018,xx-ax,yy-ay);
    a.closePath()
 }
 return {p:a,x:xx,y:ey,r:thick}
}
// 第 14 集 F26924–26963。面部半径归一化的亮点中心及长轴。
// 沿衣侧、袖侧、发侧的走向各自插值。通过白色区域的部分只保留光，暗面才显示紫晕。
const gownGlints=[
 [[6,-.97,2.85,.048],[8,-.85,2.27,.163],[10,-.73,1.6,.087],[12,-.61,.88,.065]],
 [[7,-.31,3.16,.066],[8,-.25,2.53,.108],[9,-.21,1.83,.084],[10,-.16,1.15,.077]],
 [[7,.38,2.54,.095],[8,.43,1.71,.136],[9,.49,.93,.118]],
 [[10,-.20,2.49,.201],[11,-.13,1.69,.118],[12,-.06,.87,.072],[15,.08,-1.21,.133],[16,.116,-1.9,.061]],
 [[10,1.19,3.03,.058],[11,1.30,2.43,.14],[12,1.35,1.83,.171],[13,1.38,1.25,.084],[15,1.35,.17,.139],[17,1.24,-.82,.081],[18,1.18,-1.28,.093],[19,1.09,-1.72,.06]],
 [[14,.71,2.87,.066],[16,.74,2.14,.132],[17,.77,1.78,.131],[19,.80,1.036,.078]],
 [[16,-.74,-.22,.093],[19,-.91,-1.08,.143],[20,-.94,-1.34,.154],[21,-.94,-1.61,.109]],
 [[19,.36,2.7,.135],[20,.41,2.29,.173],[21,.44,1.88,.132],[22,.46,1.47,.074],[24,.51,.65,.101]],
 [[20,.02,2.38,.159],[21,.11,1.51,.154],[24,.26,-.76,.112],[25,.34,-1.7,.13]],
 [[23,.31,2.42,.156],[24,.33,1.53,.163],[25,.38,.66,.085]],
 [[23,-1.13,2.71,.064],[25,-1.24,1.92,.114],[27,-1.35,1.13,.119],[28,-1.4,.75,.091],[30,-1.45,0,.16],[32,-1.43,-.71,.086],[35,-1.29,-1.67,.079]],
 [[24,.82,-.45,.093],[27,.76,-1.36,.067],[28,.73,-1.62,.072]],
 [[27,.21,1.98,.112],[28,.15,1.31,.159],[30,-.01,-.08,.073],[33,-.1,-1.58,.119]],
 [[27,-.97,2.46,.099],[28,-.99,1.89,.162],[30,-.97,.77,.137],[33,-.9,-.86,.075],[34,-.86,-1.22,.125],[35,-.83,-1.65,.069]],
 [[27,1.41,2.56,.14],[28,1.46,2.12,.086],[29,1.49,1.67,.127],[30,1.49,1.25,.111],[32,1.41,.46,.074],[35,1.22,-.64,.11],[36,1.13,-.92,.131],[38,1.07,-1.53,.163]],
 [[27,-.65,2.68,.105],[28,-.73,2.44,.141],[29,-.8,2.20,.109],[30,-.86,1.96,.087],[31,-.88,1.71,.138],[32,-.88,1.46,.074],[35,-.86,.66,.094]],
 [[27,-.26,2.77,.137],[28,-.23,2.3,.101],[30,-.24,1.35,.124],[34,-.29,-.43,.126],[37,-.31,-1.23,.09],[38,-.33,-1.49,.137]],
 [[28,-.44,2.73,.158],[29,-.40,2.25,.11],[30,-.35,1.78,.152],[31,-.32,1.30,.121],[35,-.28,-.58,.086],[37,-.54,-1.47,.113]],
 [[28,-.73,2.82,.081],[29,-.76,2.57,.12],[30,-.76,2.31,.109],[31,-.74,2.05,.067],[33,-.65,1.52,.104],[35,-.54,1,.082]],
 [[29,.30,2.33,.107],[30,.37,1.48,.142],[33,.46,-.79,.086],[34,.49,-1.54,.146]],
 [[36,-.34,2.36,.131],[37,-.31,1.55,.135],[38,-.23,.84,.095],[41,-.25,-1.47,.063]],
 [[38,-.06,1.34,.076],[41,-.42,-.02,.099],[44,-.7,-1.26,.084],[45,-.73,-1.43,.08]],
 [[40,-.19,.92,.095],[43,-.37,-.3,.075],[45,-.74,-1.22,.094]]
];
function lightOnGown(t){
 if(t<5||t>47||inSunPass)return;
 c.save();c.globalCompositeOperation='screen';
 for(const path of gownGlints){
    const a=path[0][0],b=path.at(-1)[0];
    if(t<a-1||t>b+1.03)continue;
    const [x,y,h]=poseAt(path,t);
    const dy=t<a?(t-a)*(path[1][2]-path[0][2])/(path[1][0]-a):
        t>b?(t-b)*(path.at(-1)[2]-path.at(-2)[2])/(b-path.at(-2)[0]):0;
    const k=crossfade(t,a-1,a,b,b+1.03);
    const r=h*(.385+.135*ease(1.5,2.6,y));
    const turn=Math.atan2(poseAt(path,t+.3)[0]-poseAt(path,t-.3)[0],Math.max(.23,poseAt(path,t-.3)[1]-poseAt(path,t+.3)[1]))*.49;
    c.save();c.translate(x,y+dy);c.rotate(turn);
    c.globalAlpha=.83*k;
    spotLight(0,0,h*2.03,h*2.46,'147,75,255',.82,.34);
    spotLight(0,0,r*2.67,h*1.61,'211,169,255',.86,.39);
    c.globalAlpha=k;
    ellipseDot(0,0,r,h,'#fffdff');c.restore()
 }
 c.restore()
}
function crescentSparks(t,seed,col,scale=1,life=21,count=18,start=.3,width=1,data=null,id=null){
 if(inSunPass)return;
 if(data&&id)return wristSparks(t,seed,data,id);
 if(t<0||t>life+14)return;
 const rnd=noiseSource(seed);
 c.save();
 for(let j=0;j<count;j++){
    const s=j%2?1:-1,age=t-rnd()*life;
    const x0=width*(.68+.67*rnd()),h=start+randRise(rnd),v=.153+rnd()*.3;
    const l=rnd()*.098+.039,phase=rnd()*TAU;
    const remain=7.3+rnd()*6.58;
    if(age<0||age>=remain)continue;
    const x=s*(x0+.201*Math.sin(age*.429+phase)),y=h-age*v;
    const light=Math.pow(Math.sin(Math.PI*age/remain),.67);
    c.save();c.translate(x,y);c.rotate(.31*Math.sin(phase+age*.24));
    c.globalAlpha=light;
    spotLight(0,0,l*3.35,l*5.18,col,.96);
    ellipseDot(0,0,l*.429*scale,l*(.66+age*.108)*scale,'#fffff8');
    c.restore()
 }
 c.restore();
 function randRise(r){return r()*1.758}
}

// 按同一半径罩住白臂和深发时的像素读数，把染色与反光分开。
// 每一项依次是球内半径、白色底、深灰底。暗面仍可看清手臂轮廓。
const violetSections=[
 [0,255,255,255,83,81,90],
 [.16,255,253,255,90,82,106],
 [.35,253,247,255,112,87,148],
 [.45,248,238,255,118,92,153],
 [.55,242,229,255,127,93,172],
 [.65,235,216,255,140,98,192],
 [.75,227,200,255,157,104,216],
 [.85,218,178,255,174,110,237],
 [.95,206,148,255,179,113,247],
 [1,190,119,255,181,100,248]
].map(([u,...v])=>{
 const light=[],ink=[];
 for(let k=0;k<3;k++){
    const a=(v[k]-v[k+3])/175,b=v[k]-255*a;
    light.push(Math.max(0,Math.round(b)));
    ink.push(Math.round(Math.min(1,a*255/Math.max(1,255-b))*255));
 }
 return [u,'rgb('+ink.join(',')+')','rgb('+light.join(',')+')']
});
function curlsInGlass(t){
 if(t<36)return;
 const age=t-36;
 const loop=ease(36,44,t);
 // 先有短弧。回圆后白丝从一侧绕回，再带出末端的小漩涡。
 c.save();c.globalCompositeOperation='screen';
 const bend=(x,y,a,b,d,e,u,v,level,width)=>{
     c.globalAlpha=level;
     curveInk([x,y],[a,b],[d,e],[u,v],width,'#fff3fe')
 };
 const come=ease(36,40,t),entry=ease(38,53,t),spread=ease(43,67,t);
 const breath=.075*Math.sin(age*.17-.79),drift=.058*Math.sin(age*.077);
 bend(-1.01,.241+breath,-.818,.829+drift,.43,.303+breath,.899,-.493+drift,.76*entry,.026);
 bend(.151,.414+breath,.39,.588,.81,-.79+drift,1.03,-.159,.64*spread,.019);
 bend(-1.12,.162,-.88,-.53,-.03,.27+breath,.297,-.03+drift,.68*come*(1-spread),.023);
 // 圆弧沿球面逐步显形。同一根线收紧时起笔、卷心和末端一起运动。
 for(const [x0,y0,start,r,angle,speed,sense,width] of [
    [-.108,.246,36,.192,-.56,.139,1,.031],[-.773,.087,38,.147,2.03,-.079,-1,.021],
    [.335,.264,41,.175,1.16,.091,-1,.026],[.667,-.128,46,.189,.776,-.104,1,.023],
    [-.565,.293,49,.205,-1.112,.079,1,.024],[-.613,.558,58,.135,2.27,-.134,-1,.023],
    [.498,.401,55,.163,-.95,.12,1,.022],[.733,-.521,59,.126,-.11,.11,1,.023]
 ]){
    const show=ease(start,start+5,t);if(show<.001)continue;
    const dive=ease(45,63,t);
    const alpha=x0>-.145&&x0<0?lerp(.85,.14,dive):.82;
    const z=angle+speed*(t-start),cx=x0+.102*Math.sin(z*1.26)+.105*drift,cy=y0+.104*Math.cos(.83*z);
    const turn=lerp(.47,1.96,show)*TAU;
    c.save();c.globalAlpha=show*alpha*(.842+.155*Math.cos(z));
    c.translate(cx,cy);c.rotate(z*.67+angle);c.scale(.62+.265*Math.sin(.88*z+2.7)**2,1);
    const pp=[];
    for(let j=0;j<=32;j++){
       const u=j/32,ang=sense*(turn*u),len=r*(1.172-.979*u);
       pp.push([Math.cos(ang)*len,Math.sin(ang)*len]);
    }
    lineInk(pp,width,'#fff3ff');
    c.restore()
 }
 c.restore()
}
function purpleGather(t){
 if(inSunPass||t<=34)return;
 const [r,h,y0]=poseAt(gatherBall,t);
 const late=ease(55,75,t),y=y0+.028*late*Math.sin((t-68)*.115);
 const power=crossfade(t,34.28,36,39,43);
 if(r<.001)return;
 c.save();
 c.translate(0,y);c.scale(r,h);
 const sphere=new Path2D();sphere.arc(0,0,1,0,TAU);
 // 最亮的一瞬也只在外环泛光，防止中心遮成一片纯白。
 const outside=new Path2D();outside.rect(-1.82,-1.82,3.64,3.64);outside.addPath(sphere);
 c.save();c.clip(outside,'evenodd');
 glow(0,0,1.69,1.68,[173,84,253],.038+.29*power);c.restore();
 const filter=c.createRadialGradient(0,0,0,0,0,1);
 const light=c.createRadialGradient(0,0,0,0,0,1);
 for(let [r,col,glint] of violetSections){filter.addColorStop(r,col);light.addColorStop(r,glint)}
 c.save();
 c.globalCompositeOperation='multiply';c.fillStyle=filter;c.fill(sphere);
 c.globalCompositeOperation='screen';c.fillStyle=light;c.fill(sphere);c.restore();
 c.clip(sphere);
 if(power>.01)glow(-.011,-.048,.631,.61,[255,246,255],.47*power);
 curlsInGlass(t);
 c.restore()
}
function centrePlayer(a){
 const t=a.t,f=a.f;
 const [dip,ex,ey,wx,wy,narrow]=poseAt(gatherPose,t);
 const power=inSunPass?0:crossfade(t,7,33,35,42);
 const faceSize=1.166,headHeight=7.936-faceSize*dip;
 const offset=.023*Math.sin(.074*f)*ease(0,7,t);
 const hem=.027*Math.sin(f*.143)+.054*crossfade(t,4,7,8,14);
 const shape=tuftOfHair(t,f);
 const robe=robePath(-offset*1.1+.041*Math.sin(f*.097),headHeight/faceSize-1.846,hem);
 contactShadow([[-.674,0],[.709,0]],1.07,-.52,.77);
 c.save();c.translate(offset,-headHeight);c.scale(faceSize,faceSize);
 const floor=headHeight/faceSize;
 const arms=[-1,1].map(s=>gownArm(s,t,ex,ey,wx,wy,narrow));
 if(power>0){
    c.save();c.shadowBlur=Math.max(a.s*.31,4);c.shadowColor='rgba(156,61,255,'+power+')';
    c.fillStyle='rgba(204,141,255,'+power+')';c.strokeStyle='rgba(197,130,255,'+power*.86+')';
    c.lineWidth=.069;c.fill(shape);c.fill(robe);c.stroke(shape);c.stroke(robe);
    c.restore()
 }
 const hairTone=paletteGrad(-1,-1,1.8,2.178,[[0,'#4c464d'],[.52,'#514e50'],[.87,'#554f51'],[1,'#534f51']]);
 c.fillStyle=hairTone;c.fill(shape);
 const glint=.38+.29*Math.sin(f*.092);
 if(t<7){
    c.save();c.clip(shape);c.globalAlpha=glint*(1-ease(2,7,t));
    curveInk([-1.211,-.08],[-.995,-1.71],[.904,-1.874],[1.215,-.216],.035,'#674d7d');c.restore()
 }
 for(const s of [-1,1]){
    const toe=(s<0?-.674:.709)-offset;
    const leg=new Path2D();
    leg.moveTo(.257*s,4.31);leg.lineTo(.658*s,4.34);leg.lineTo(toe/faceSize,floor);
    leg.quadraticCurveTo(.424*s,5.72,.257*s,4.31);
    c.fillStyle='#fffefe';c.fill(leg);
 }
 c.fillStyle=paletteGrad(-.52,1.5,.58,4.617,[[0,'#dcd9df'],[.36,'#d7d4d7'],[.86,'#d2d1d2'],[1,'#d8d6d7']]);
 c.fill(robe);
 for(let arm of arms){
    c.save();c.fillStyle='#fffefd';c.strokeStyle='rgba(79,68,99,.37)';c.lineWidth=.033;
    if(power>.03){
       c.shadowColor='rgba(173,99,250,'+power+')';c.shadowBlur=Math.max(a.s*.16,3);
    }
    if(t<4)c.stroke(arm.p);c.fill(arm.p);c.restore()
 }
 circleDot(0,0,1,'#fffeff');
 lightOnGown(t);
 purpleGather(t);
 c.restore()
}
