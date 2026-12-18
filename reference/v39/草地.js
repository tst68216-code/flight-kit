// 物理地面由 z=96 延伸至 z=-52。屏幕同一行在平地上深度相同，用反投影得到色带。
function landSlices(){
 if(landSlices.list)return landSlices.list;
 const list=[groundPlane];
 for(let i=1;i<=6;i++){
    const prev=list[i-1],tile=littleCanvas(groundPlane.width,Math.round(groundPlane.height/2**i));
    const brush=tile.getContext('2d');
    brush.imageSmoothingQuality='high';brush.drawImage(prev,0,0,tile.width,tile.height);
    list.push(tile)
 }
 landSlices.list=list;
 return list
}
function meadowBase(cam){
 const a=cam.height*FOCAL,h=cam.vanish,plane=cam.z;
 const y0=Math.max(0,Math.floor(h+a/(96+plane)));
 if(y0>=1080)return;
 const slices=landSlices();
 c.save();
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='low';
 for(let y=y0;y<1080;y++){
    const q=y+.5-h,z=a/q-plane;
    if(z>96||z<-52)continue;
    const scale=q/cam.height,sourceW=12*1920/scale;
    const srcX=1728-sourceW*.5,mid=12*(96-z),b=Math.max(.15,12*a/(q*q-.25));
    const pick=Math.min(slices.length-1,Math.max(0,Math.round(Math.log2(b)+.49)));
    const part=slices[pick],sh=part.height/1776;
    c.globalAlpha=1-ease(68,96,z);
    c.drawImage(part,srcX,(mid-b*.5)*sh,sourceW,b*sh,0,y,1920,1);
 }
 c.restore()
}
function meadow(cam){
 meadowBase(cam);
 const [x,y,s]=screenPoint(cam,0,0,77);
 if(y-5.75*s<1080){
    c.save();c.imageSmoothingQuality='low';
    c.drawImage(grassFar,x-126*s,y-5.75*s,252*s,13*s);
    c.restore();
    bushes(cam);herbs(cam);fineGrass(cam)
 }
}


// 草丛和花只使用世界位置。风从左后吹来，根部不跟着梢端移动。
function seedPatches(){
 if(seedPatches.all)return seedPatches.all;
 const rng=noiseSource(420676),list=[];
 const reduced=littleCanvas(288,148),rc=reduced.getContext('2d',{willReadFrequently:true});
 rc.imageSmoothingQuality='high';rc.drawImage(groundPlane,0,0,288,148);
 const terrain=rc.getImageData(0,0,288,148).data;
 const rand=(x,y)=>lerp(x,y,rng());
 function put(x,z,height,kind,alpha=.7,spread=1){
    const tile=Math.floor(rng()*8),w=height*rand(1.16,2.44)*spread;
    const val=terrain[4*(Math.floor(96-z)*288+Math.floor(x+144))+1];
    if(kind<4){
        const center=val<110?3:val<131?2:val<158?1:0;
        kind=Math.max(0,Math.min(3,Math.round(lerp(kind,center,.55))));
        alpha*=.79-.19*ease(9,55,z);
    }else alpha*=.93;
    list.push({x,z,h:height,w,tile,kind,alpha,mirror:rng()<.51?1:-1,p:rng()*TAU,sway:rand(.02,.13),tip:rand(-.22,.25)})
 }
 function island(x,z,w,l,count,height,kind,flowers=.0){
    for(let i=0;i<count;i++){
       const theta=rng()*TAU,t=rng()**.72,s=x+Math.cos(theta)*w*t,d=z+Math.sin(theta)*l*t;
       const flower=rng()<flowers;
       put(s,d,height*rand(.48,1.27)*(1-.34*t),flower?4:(rng()<.78?kind:Math.min(3,kind+1)),rand(.54,.95),flower?.94:1)
    }
 }
 // 中景分组。保留队友周围较大的纯色块。
 for(let i=0;i<340;i++){
    const z=rand(-1,71),x=rand(-.83,.83)*(53+z),near=ease(11,-4,z);
    const size=rand(.56,2.28)*(1-.50*near);
    if(Math.abs(x)<22&&z<11)continue;
    island(x,z,rand(1.3,5),rand(.77,2.12),4,size,rng()<.54?1:rng()<.62?2:0,.042)
 }
 for(let side of [-1,1])for(let i=0;i<44;i++){
    const z=rand(-28,8),x=side*rand(18,35);
    island(x,z,rand(.84,4.4),rand(.46,1.8),5,rand(.48,1.24),rng()<.45?0:1,rng()<.27?.24:.015)
 }
 for(let a of [[-23.2,-12,3.8,1.1,12,1.12,0,.26],[19.6,-11,2.94,2.34,17,1.04,2,.15],[12.8,4.31,1.81,1.63,9,.83,2,.27],[-35.64,11,6.1,1.7,18,1.16,0,.24],[29.23,1.6,3.9,1.3,11,.97,1,.24]])island(...a);
 // 清场内以低矮的反光笔触为主，近处草叶稍长。越靠脚下，疏密变化越明显。
 for(let i=0;i<657;i++){
    const z=rand(-44,9),x=rand(-1,1)*Math.min(23,.88*(53+z));
    const distance=Math.abs(x-.75-2.26*Math.sin((z+39)*.083));
    if(distance<5&&rng()<.71)continue;
    const shade=(z<-32&&Math.abs(x)>(x<0?4:7))||(z>-12&&Math.abs(x)<11);
    const base=shade?(z<-39?3:2):rng()<.64?0:1;
    const v=rand(.137,.48)*(distance<8?.63:1);
    put(x,z,v,base,rand(.27,.72),rand(.86,1.37))
 }
 for(let a of [
   [-14.5,-18,1.97,1,9,.71,1,.12],[13.35,-17.95,2.2,.74,12,.67,1,.06],
   [-12.85,-23.91,1.17,1.12,14,.59,1,.19],[10.4,-25.64,1.8,1.4,10,.69,0,.19],
   [-9.2,-28.65,2.15,1.4,18,.74,1,.14],[9.6,-30.4,1.31,1.48,13,.92,1,.24],
   [-10.69,-33.51,1.6,1.3,9,.89,2,.19],[8.63,-36.81,.93,1.4,7,.68,1,.09],
   [-9.83,-37.47,1.92,1.49,12,.91,3,.17],[11,-39.7,1.31,1.71,10,.76,3,.18],
   [-8.73,-42.1,1.25,1.95,12,.75,3,.13],[8.98,-42.32,1.21,.97,12,.65,3,.08]
 ])island(...a);
 seedPatches.all=list.sort((a,b)=>b.z-a.z);return seedPatches.all
}
function bushes(cam){
 const f=cam.f,src=grassAtlas;
 c.save();c.imageSmoothingQuality='low';
 for(let p of seedPatches()){
    const d=cam.z+p.z;
    if(d<2.48)break;
    const s=FOCAL/d,x=960+s*p.x,y=cam.vanish+s*cam.height,w=p.w*s,h=p.h*s;
    if(y-h*.89>1080||x+w*.69<0||x-w*.69>1920)continue;
    const current=fieldWind(f,p.x,p.z);
    const bend=p.tip+p.sway*(Math.sin(f*.108-p.x*.52+p.z*.087)+.42*Math.sin(f*.276+p.p)+2.13*current);
    c.setTransform(p.mirror,0,-bend,1,x,y);c.globalAlpha=p.alpha*(.9+.1*ease(7,29,h));
    c.drawImage(src,p.tile*192,p.kind*128,192,128,-w*.5,-.79*h,w,h)
 }
 c.restore()
}



// 最近几簇的每一片长叶在三个空间点上弯曲。根点锁在地面，杆身先动，梢端晚半拍。
function wildGroups(){
 if(wildGroups.groups)return wildGroups.groups;
 const r=noiseSource(802432);
 const dark=['#274c30','#355831','#2f612b','#426d31','#548332','#72983a','#aeb444'];
 const light=['#476b31','#5e812e','#728a2c','#79962b','#8cae37','#acbf48','#c3d55f'];
 const groups=[];
 function fan(x,z,size,n,lightness,reach=1){
    const leaves=[];
    for(let j=0;j<n;j++){
       const t=r()*2-1,h=size*(.23+.88*r())*(1-.37*Math.abs(t));
       const length=(r()-.32+t*.65)*.93*h*reach;
       const lift=.21+r()*.46;
       const front=r()-.49;
       const k=Math.floor(1+r()*3.73);
       const col=lightness?light:dark;
       leaves.push({x:x+t*.68*size,z:z+front*.74*size,d:front,h,len:length,w:h*(.057+.084*r()),tilt:(r()-.41)*.83,
           bend:lift,depth:(r()-.45)*.54,phase:r()*TAU,base:col[k-1],tip:col[k+1],gleam:col[k+2],gloss:r()>.52})
    }
    leaves.sort((a,b)=>b.z-a.z);
    groups.push({x,z,size,leaves});
 }
 for(let a of [
   [-14.05,-22.7,.63,17,true,1.2],[13.56,-24.5,.42,19,true],
   [-10.25,-27.84,.72,19,false],[10.45,-27.84,.81,21,true],
   [-9.20,-29.64,.48,16,true],[8.96,-31.12,.93,17,true],
   [-8.53,-34.22,.94,22,false],[11.15,-34.1,.71,12,true],
   [9.88,-37.14,.88,20,false],[9.36,-38.22,.79,18,false],
   [-10.26,-39,.97,21,false],[-9.78,-40.32,.86,19,false],
   [9.29,-41.54,.92,19,false],[-8.02,-42.58,.79,23,false],
   [-7.29,-43.82,1.12,21,false],[-7.61,-44.54,1.61,23,false],
   [7.66,-43.04,.84,19,false],[7.79,-43.77,1.76,21,false],[7.53,-44.97,1.18,13,false]
 ])fan(...a);
 wildGroups.groups=groups;
 return groups
}
function herbs(cam){
 c.save();
 for(let g of wildGroups()){
    if(cam.z+g.z<3)continue;
    const [mx,my,s]=screenPoint(cam,g.x,0,g.z);
    const a=g.size*s;
    if(my-2*a>1080||mx+2*a<0||mx-2*a>1920)continue;
    spotLight(mx-a*.10,my,a*1.57,a*.21,'27,62,31',.37);
    c.save();
    c.globalAlpha=lerp(.75,.97,ease(29,119,a));
    for(let p of g.leaves){
        const theta=cam.f*.094-p.x*.741+.38*p.z;
        const breeze=fieldWind(cam.f,p.x,p.z);
        const drift=(Math.sin(theta)*.097+.049*Math.sin(cam.f*.163+p.phase)+breeze*.233)*p.h;
        const sx=p.x,sy=p.z;
        function at(b,y,z,w=0){
           const [x0,y0,sw]=screenPoint(cam,sx+b,p.h*y,sy+p.h*z);
           return [x0+w*sw*p.w,y0]
        }
        const tuck=p.h*p.tilt*.12;
        const q0=at(0,-.036,0,-.48),q1=at(tuck+drift*.078,.42,p.depth*.25,-.54);
        const q2=at(p.len*p.bend+tuck+drift*.31,.86-.025*breeze,p.depth*.71,-.78);
        const q3=at(p.len+drift,.79+.27*(1-Math.min(1,Math.abs(p.len/p.h)))-.058*breeze,p.depth);
        const q4=at(p.len*(p.bend+.10)+tuck+drift*.36,.844-.025*breeze,p.depth*.73,.58);
        const q5=at(tuck+drift*.11,.38,p.depth*.29,.74),q6=at(0,-.036,0,.49);
        const wash=paletteGrad(...q0,...q3,[[0,p.base],[.97,p.tip]]);
        c.fillStyle=wash;
        c.beginPath();c.moveTo(...q0);c.bezierCurveTo(...q1,...q2,...q3);c.bezierCurveTo(...q4,...q5,...q6);
        c.closePath();c.fill();
        if(p.gloss&&a>22){
            c.save();c.globalAlpha*=.28*ease(22,56,a);
            c.fillStyle=p.gleam;c.beginPath();
            c.moveTo(...q3);c.bezierCurveTo(...q4,...q5,...q6);
            c.bezierCurveTo(...average(q5,q1),...tween(q4,q2,.29),...q3);
            c.fill();c.restore()
        }
     }
     c.restore()
 }
 c.restore()
}



// 白衣发梢在 F441、F471、F500 附近横摆。风沿坡地从画左后方向右前方移动。
function fieldWind(f,x,z){
 const t=f-1.114*x+.518*z;
 const hill=(c,w)=>{
    const d=(t-c)/w;
    if(Math.abs(d)>=1)return 0;
    const a=1-d*d;return a*a*a
 };
 return .43*hill(441,15)-.172*hill(455,12)+.26*hill(471,19)-.173*hill(484,15)
       +hill(499,18)-.309*hill(515,17)+.328*hill(539,23)+.474*hill(570,18)
}



// 清场贴地的小片干刷和脚边短草。根部由稳定的世界坐标定位，近处草叶能抵住脚尖。
function pastureTufts(){
 if(pastureTufts.buf)return pastureTufts.buf;
 const rnd=noiseSource(148631),batches=[],tops=[];
 function tuft(x,z,width,height,mode,count,near=false){
   const palette=[
      ['#526f38','#729338','#9cb440','#d2ce56'],
      ['#afb442','#c2c14d','#d3cf6a','#ebe179'],
      ['#314824','#416326','#587837','#8fa13a']
   ][mode];
   const pins=[];
   for(let j=0;j<count;j++){
      const u=rnd()*2-1,dx=u*width,dz=(rnd()-.5)*width*.81;
      const h=height*(.256+.90*rnd())*(1-.225*Math.abs(u));
      const x0=x+dx,z0=z+dz;
      const col=palette[Math.floor(3.99*rnd())],b=height*(rnd()-.36+u*.376);
      pins.push({x:x0,z:z0,h,lean:b,w:(.091+rnd()*.225)*h,col,ph:rnd()*5.21,alpha:rnd()*.445+.41});
   }
   (near?tops:batches).push({x,z,width,height,mode,pins})
 }
 for(let j=0;j<79;j++){
    const z=-9-32.88*rnd(),side=j%2?1:-1;
    const w=.16+.78*rnd(),v=.051+.154*rnd(),x=(.884+Math.sin((z+40)*.13))+
        side*(3.09+Math.pow(rnd(),.74)*(z< -31?3.84:10.68));
    if(Math.abs(x)>5.23&&z<-39.71)continue;
    tuft(x,z,w,v,Math.abs(x)>7.39?0:1,4+(rnd()*9|0))
 }
 for(let a of [
   [-5.27,-39.42,.263,.231,0,9],[-4.68,-39.04,.342,.126,0,9],[-4.904,-40.61,.22,.109,0,7],
   [4.54,-38.28,.287,.105,0,11],[5.45,-40.26,.45,.121,2,9],
   [-6.17,-40.88,.314,.064,2,8,true],[-7.98,-40.99,.369,.087,2,11,true],[-8.388,-40.94,.358,.131,2,11,true],
   [6.15,-41.077,.324,.068,2,10,true],[6.43,-41.18,.362,.094,2,8,true],[8.13,-40.947,.351,.087,2,8,true],
   [8.41,-41.055,.502,.118,2,11,true],
   [-6.42,-42.06,.515,.13,2,11,true],[-6.16,-42.12,.123,.123,2,4,true],
   [5.621,-42.86,.779,.199,2,13,true],[5.111,-42.86,.309,.111,2,7,true],
   [4.114,-43.106,.485,.082,0,9,true],[-4.506,-42.913,.366,.126,0,9,true]
 ])tuft(...a);
 batches.sort((a,b)=>b.z-a.z);tops.sort((a,b)=>b.z-a.z);
 return pastureTufts.buf={batches,tops};
}
function fineGrass(cam,front=false){
 if(cam.f<427)return;
 const source=pastureTufts(),sets=front?source.tops:source.batches;
 c.save();
 for(const g of sets){
    if(cam.z+g.z<4.18)continue;
    const [x0,y0,m]=screenPoint(cam,g.x,0,g.z);
    const reach=(g.height*1.6+g.width)*m;
    if(y0-reach>1081||x0+reach<0||x0-reach>1920)continue;
    const wind=fieldWind(cam.f,g.x,g.z);
    const intensity=(front?.89:(g.mode===1?.44:.55))*ease(.9,6,g.height*m);
    if(intensity<.01)continue;
    for(const b of g.pins){
       const [x,y,s]=screenPoint(cam,b.x,0,b.z),h=b.h*s,w=Math.max(.37,b.w*s);
       const drift=.216*wind+.051*Math.sin(cam.f*.131+b.ph);
       const lean=(b.lean+b.h*drift)*s;
       c.globalAlpha=b.alpha*intensity;
       c.fillStyle=b.col;c.beginPath();
       c.moveTo(x-.63*w,y);
       c.quadraticCurveTo(x+lean*.18-w*.351,y-.654*h,x+lean,y-h);
       c.quadraticCurveTo(x+lean*.194+w*.514,y-.599*h,x+w*.524,y);
       c.quadraticCurveTo(x+.111*w,y+.07*h,x-.63*w,y);
       c.fill()
    }
 }
 c.restore()
}
