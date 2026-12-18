// 飞近借用第十版的实际喷焰函数，和俯冲段共用原来的19张循环。
function backfire(f,cam,p){
 if(!settings.fire||f>=296)return;
 c.save();
 const [cx,cy,r,ry]=p.head,cut=new Path2D();
 cut.rect(-240,-300,2400,1680);cut.ellipse(cx,cy,r*.98,ry*.98,0,0,TAU);c.clip(cut,'evenodd');
 if(f<=285)farmFire(p,f-3);
 else{
    const src=distant[71+((f-3+10-240+18)%19)];
    for(const k of [0,1]){
        const sign=k===0?-1:1,t=ease(289.6+k*.33,295.6+k*.33,f);
        const [x,y]=p.bones[k+1].slice(-2),[a,b]=src.bones[k+1].slice(-2);
        const z=r/src.head[2];
        c.save();
        c.translate(x,y);c.rotate(-sign*(.16+.33*ease(285+k,293+k,f)));
        c.scale(z*(1-.67*t),z*(1-.60*t));c.translate(-a,-b);
        flameLayer(src,1-.085*t,k);c.restore()
    }
 }
 c.restore();
}
function rimColor(fire,t,a=1){return blend(fire,[255,239,107],t,a)}
function placeJet(p,f,k,width,len,angle){
 if(!settings.fire||width<.02||len<.015)return;
 const pic=descent[hoverFrame(f,k)],z=p.head[2]/pic.head[2];
 const [a,b]=pic.bones[k+1].slice(-2),[x,y]=p.bones[k+1].slice(-2);
 c.save();
 c.translate(x,y);c.rotate((k===1?-1:1)*angle);
 c.scale(z*width,z*len);c.translate(-a,-b);
 const stream=turningFlame(p,pic,f,k,width,len,angle);
 flameLayer(stream,1,k);c.restore()
}
function shellPoly(a,soft,col){
 c.fillStyle=col;c.fill(polygon([a],soft))
}
function sparkPetal(x,y,a,len,w,spin,tip,fill){
 if(w<.008||len<.017)return;
 const co=Math.cos(a),si=Math.sin(a);
 const points=[[-.54,.02],[-.42,.49],[-.11,.58],[.07,.29],[tip,.1+spin],[.13,-.34+spin*.11],[.09,-.54],[-.23,-.47]];
 let arr=[];
 for(let [u,v] of points){
    let xx=u*len,yy=w*(v+u*u*spin);
    arr.push(x+xx*co-yy*si,y+xx*si+yy*co)
 }
 shellPoly(arr,w*.13,fill)
}

// 掌心的白光先随手臂迎上来，金焰向前下方推开时，中心保留连续喷流。
// 列为点火后时间、白芯半径、外移、下移、唇口、喷流宽和长、离开铅直方向的角度。
const palmTrack=[
 [-1, .00,.00,.00,.00, .00,.00,.45],
 [ 0, .45,.08,.22,.12, .28,.08,.42],
 [ 1, .75,.26,.53,.53, .53,.28,.42],
 [ 2, .89,.38,.77,.79, .78,.49,.43],
 [ 3, .95,.432,.92,.87, .87,.65,.44],
 [ 4, .94,.48,1.03,1.02,.96,.80,.46],
 [ 5, .90,.497,1.07,1.19,1.04,.93,.48],
 [ 6, .74,.42,.921,1.15,1.10,1.02,.51],
 [ 7, .57,.27,.65,1.01,1.10,1.065,.541],
 [ 8, .43,.19,.409,.77,1.09,1.077,.569],
 [ 9, .28,.13,.268,.49,1.085,1.045,.583],
 [10, .07,.09,.152,.17,1.055,1.017,.588],
 [11, .00,.07,.112,.00,1.018,.974,.585],
 [14, .00,.00,.00,.00,.96,.933,.531],
 [18, .00,.00,.00,.00,.97,1.02,.354],
 [23, .00,.00,.00,.00,1.04,1.07,.072],
 [27, .00,.00,.00,.00,1.05,1.02,-.057],
 [30, .00,.00,.00,.00,1.02,.99,-.019],
 [35, .00,.00,.00,.00,1.00,1.00,0]
];
function handDelay(k,f){return k*.91*(1-ease(310,323,f))}
// 第 295 帧同时锁定姿势与点火。仅在反冲特效内换算时间，保留手掌的真实运动。
const PULSE_DURATION=1.3;
function pulseFrame(f){return 295+(f-295)/PULSE_DURATION}
function pulseAt(s){return 295+(s-295)*PULSE_DURATION}
function pulseAge(f,k){
 const s=pulseFrame(f);
 return s-295-handDelay(k,s)
}
function pulseSize(s){return poseAt(pushAndBrake,s)[2]}
// 收臂时托举的喷流沿用第二十三版的节拍。反冲散开后，收拢的方向仍和手腕同步。
function supportAt(f,k){
 const s=295+(f-295)*.5,age=s-295-handDelay(k,s);
 return {s,age,values:poseAt(palmTrack,age)}
}
function facefire(f,cam,p){
 if(!settings.fire||f<295)return;
 const fire=components(settings.flame),s=pulseFrame(f),r=pulseSize(s);
 const hands=[0,1].map(k=>{
   const t=pulseAge(f,k),sign=k===1?1:-1;
   const [core,u,v,w,jw,jl]=poseAt(palmTrack,t);
   const [,,,,rw,rl]=poseAt(palmTrack,f-295-handDelay(k,f));
   const scale=r/p.head[2],follow=ease(pulseAt(301),323,f);
   const hold=supportAt(f,k),oldScale=pulseSize(hold.s)/p.head[2],trust=ease(307,323,f);
   const join=ease(303,311,f);
   const live=(v,j,base)=>lerp(lerp(v*scale,base,follow),lerp(hold.values[j]*oldScale,base,trust),join);
   const [x,y]=p.bones[k+1].slice(-2),a=nozzleTilt(f,k,t);
   return {f,k,t,sign,x,y,r,core,u:u*(k?1.13:.99),v,w,jw:live(jw,4,rw),jl:live(jl,5,rl),a}
 });
 for(const h of hands){
   placeJet(p,f,h.k,h.jw,h.jl,h.a);
   if(h.t<-.5||h.t>=10.6)continue;
   c.save();c.translate(h.x,h.y);c.scale(h.sign*r,r);
   if(h.w>.025)burnMouth(h,fire);
   c.restore()
 }
 // 镜头一侧的外壳在脱离掌心后独立前进。先画远侧的反喷，再点白芯。
 for(const h of hands)if(h.t>=-.4&&h.t<17)fireCrest(h,fire);
 for(const h of hands){
   if(h.t<-.54||h.t>=10.6||h.core<.02)continue;
   c.save();c.translate(h.x,h.y);c.scale(h.sign*r,r);
   c.globalAlpha*=1-ease(7.0,10.48,h.t);
   const cel=Math.max(0,Math.min(9,Math.round(h.t)));
   // 大块飞离掌心的几帧，白芯内收至前段同等曝光的宽度。
   const bloom=1-.0124*crossfade(s,298,300,300,302);
   palmCore(295+cel,h.k,fire,h.core*bloom,h.u,h.v);
   c.restore()
 }
}
