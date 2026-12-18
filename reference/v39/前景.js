// 左红右灰。统一在各自朝向中央的局部坐标画，只有灰色使用左眼镜片。
// 横坐标向画心为正，纵坐标向下为正。对有纵深差的点分别做透视除法。
function localNear(actor,cam,u,height,z){
 const adj=actor.depth/(actor.depth+z);
 return [(u-Math.abs(actor.x))*adj+Math.abs(actor.x),(cam.height-height)*adj-cam.height]
}
function nearPose(a,cam,cast=false){
 const grey=a.id==='grey',f=cam.f,w=grey?.396:.405;
 const seen=ease(rad(7),rad(78),a.yaw),incline=ease(rad(10),rad(83),a.yaw);
 // 头圈先过画边。视角走到背面时肩线领先，肘、手晚几帧跟上。
 const reveal=ease(.50,.894,a.ratio);
 const turnIn=ease(.574,.947,a.ratio),soften=ease(.851,.997,a.ratio);
 const shift=turnIn-soften;
 const breathe=.031*Math.sin(f*.097+(grey?.61:2.19))*(1-.47*reveal);
 const side=grey?1:-1;
 const weight=windup(a,f,stanceAt(a,f));let grip;
 const to=(x,y,z=0)=>{
   const pt=cast?[x,-y]:localNear(a,cam,x,y,z);
   pt.depth=z;pt.xyz=[x,-y,z];
   return pt
 };
 const hip=to((grey?.034:-.074)-.056*incline+.033*shift*side+weight.hx,(grey?3.651:3.552)-.13*seen+weight.hy,.017);
 const nx=(grey?.079:.132)+.194*incline+.085*shift*side+weight.nx;
 const ny=(grey?6.53:6.40)+breathe-(grey?.32:.357)*seen+weight.ny;
 const neck=to(nx,ny,.074);
 const cx=(grey?.192:.194)+.483*incline+.097*shift*side+weight.x;
 const h=to(cx,(grey?7.526:7.352)+breathe-(grey?.588:.469)*seen+weight.y,.116+.075*incline);
 const rx=(grey?1.062:1.053)-(grey?.112:.144)*incline,ry=grey?1.064:1.065;
 const centre=tween(neck,hip,.47);
 const torso=[...neck,...shifted(centre,-.076-.213*seen,-.469),...shifted(centre,-.069-.136*seen,.611),...hip];
 const legs=[],arms=[],feet=[],legZ=[],armZ=[];
 for(let k of [-1,1]){
    const inner=k===1;
    const footX=grey?(inner?.949:-.877):(inner?.939:-.984);
    const footZ=plantDepth(grey,inner);
    const foot=to(footX,w*.526,footZ),ground=to(footX,0,footZ);
    const knee=grey?(inner?.671:-.583):(inner?.526:-.778);
    const kn=to(knee+.041*shift*side+weight.knee*(inner?1:-.23),1.96+(inner?.069:0)+weight.hy*.38,footZ*.49+(inner?.065:-.083));
    legs.push(hinge2(hip,kn,foot,.295,k*.052));
    legZ.push([hip.depth,kn.depth,foot.depth]);
    feet.push(ground);
    const R=turnIn,U=reveal,H=ease(.611,.965,a.ratio),sn=Math.sin(a.yaw);
    const anchor=[nx+k*(.023+.109*U),-ny+k*(.051-.026*U-weight.tilt),.063+k*.051*seen];
    const root=to(anchor[0],-anchor[1],anchor[2]);
    let elbow,wrist;
    const j=inner?1:0,ex=weight.elbow[j],wx=weight.hand[j];
    const toElbow=(x,y,z)=>to(x+ex[0],y+ex[1],z+weight.reach*(inner?.44:-.22));
    const toWrist=(x,y,z)=>to(x+wx[0],y+wx[1],z+weight.reach*(inner?1:-.36));
    if(grey){
       if(inner){
         elbow=toElbow(.118+.716*U,5.024+.206*U+breathe-.063*shift,.348-.169*U);
         wrist=toWrist(.216+.439*H,3.625+breathe*.44+.092*H+.17*shift,.509-.275*H);
       }else{
         elbow=toElbow(-.048-.742*U,4.966+.164*U+breathe,-.489+.383*U);
         wrist=toWrist(-.121-.837*R,3.523+.071*R+breathe*.58,-.647+.608*R);
       }
    }else if(inner){
       // 前臂的黑端绕过身侧，肘先让开腰，再向胸下回收一点。
       const set=ease(.707,.948,a.ratio),hold=crossfade(a.ratio,.70,.844,.889,.985);
       elbow=toElbow(.296+.778*U+.087*hold,5.017+.108*U+.122*hold+breathe,.247-.194*U);
       wrist=toWrist(.274+.54*H-.227*set,3.928+.188*H-.092*set+.139*hold+breathe*.69,.497-.286*H);
    }else{
       elbow=toElbow(-.184-.621*U,4.916+.22*U+breathe,-.531+.427*U);
       wrist=toWrist(-.176-.834*H,3.357+.049*H+breathe*.5,-.782+.663*H);
    }
    const rebuilt=mountedArm(a.id,f,inner?1:0,anchor,to);
    if(rebuilt)[elbow,wrist]=rebuilt;
    if(!inner)grip=wrist.xyz;
    const edge=grey?.289:inner?.262-weight.reach*.278:.298;
    arms.push(hinge2(root,elbow,wrist,edge,k*.061));
    armZ.push([root.depth,elbow.depth,wrist.depth]);
 }
 const ring={
    x:h[0],y:h[1],rx,ry,w,slant:(grey?.047:-.044)*seen,offset:(grey?.058:.088)*seen,
    outside:rx+.5*w,inside:rx-.5*w
 };
 const lit=wakeLight(f);
 const lens=grey&&!cast&&lit.glass?visorPins(ring,{...a,yaw:a.yaw+rad(lit.yaw)},cam):null;
 return {grey,w,f,grip,lit,hip,neck,legs,arms,feet,torso,head:h,ring,lens,seen,armZ,legZ}
}
function plantDepth(grey,inner){return grey?(inner?.067:-.178):(inner?-.094:.102)}
function nearRing(g,extra=0){
 const p=new Path2D(),m=.5*(g.w+extra);
 p.ellipse(g.x,g.y,g.rx+m,g.ry+m,0,0,TAU);
 p.moveTo(g.x+g.offset+g.rx-m,g.y);
 p.ellipse(g.x+g.offset,g.y,g.rx-m,g.ry-m,0,0,TAU,true);
 return p
}
function frontFeet(a,g,cam){
 if(!settings.sky)return;
 const [p,q]=g.feet;
 if(Math.min(p[1],q[1])*a.s+a.sy>1080+1.21*a.s)return;
 // 遮光落在角色的背光侧。近端镜片的冷色光在草尖有少量反射。
 c.save();
 c.transform(a.look,0,0,1,0,0);
 const x0=p[0]*a.look,x1=q[0]*a.look;
 const y=.5*(p[1]+q[1]);
 spotLight(-.22,y+.059,2.506,.615,'28,47,32',.335,.386);
 c.save();c.translate(.1,y);c.rotate(-.09);
 spotLight(-.452,.028,2.899,.611,'26,48,29',.267,.584);c.restore();
 if(g.grey&&g.lit.power>0)spotLight(-.15,y,2.23,.588,'25,186,248',.48*g.lit.power,.35);
 for(let [u,v] of [[x0,p[1]],[x1,q[1]]]){
    spotLight(u-.19,v+.021,1.113,.226,'24,42,27',.55);
    spotLight(u,v,.474,.108,'15,36,27',.86)
 }
 c.restore()
}
function ghostContour(g,size,extra,shade,bleed,bright){
 c.save();
 const ring=nearRing(g.ring,extra);
 if(bleed>0){c.shadowColor=bright;c.shadowBlur=bleed*size}
 c.fillStyle=shade;c.fill(ring,'evenodd');
 const h=g.ring,mask=new Path2D();mask.rect(-35,-42,70,80);
 mask.ellipse(h.x+h.offset,h.y,h.rx-.031,h.ry-.031,0,0,TAU);
 c.clip(mask,'evenodd');
 chainStrokes([...g.legs,g.torso,...g.arms],g.w+extra,shade);
 c.restore()
}
function rearHands(g,k,col){
 const b=g.arms[k];
 if(!g.grey&&k===0&&g.f>=CUT_ON){
    // 横收时手腕与肩的投影会重合，让前臂单独带着黑色渐变转动。
    const outer=b.slice(0,8),inner=b.slice(6);
    const open=ease(584,587,g.f);
    const join='rgb('+Math.round(202+53*open)+',0,0)';
    const first=paletteGrad(...outer.slice(0,2),...outer.slice(-2),[[0,col],[.62,col],[1,join]]);
    const second=paletteGrad(...inner.slice(0,2),...inner.slice(-2),[[0,join],[.23+.19*open,open>.6?'#f80000':'#750000'],[.57+.20*open,'#250000'],[.84,'#050101'],[1,'#010101']]);
    chainStrokes([inner],g.w,second);
    chainStrokes([outer],g.w,first);
    return
 }
 let pigment=col;
 if(!g.grey){
    pigment=paletteGrad(...b.slice(0,2),...b.slice(-2),[
       [0,col],[k?.379:.338,col],[k?.574:.544,'#a40000'],[k?.754:.748,'#240000'],[.874,'#050101'],[1,'#010101']]);
 }
 chainStrokes([b],g.w,pigment)
}
function drawFront(a,cam){
 const g=nearPose(a,cam),col=g.grey?'#505050':'#ff0000';
 c.save();c.translate(a.sx,a.sy);c.scale(a.s*a.look,a.s);
 frontFeet(a,g,cam);
 if(g.grey)lightEdge(g,a);
 c.save();
 const ring=g.ring;
 const limit=new Path2D();limit.rect(-40,-45,80,80);
 limit.ellipse(ring.x+ring.offset,ring.y,ring.rx-.042,ring.ry-.042,0,0,TAU);
 c.clip(limit,'evenodd');
 const outer=g.grey?'#4e4e4e':col;
 const folded=!g.grey&&g.f>=578&&g.f<=586;
 if(folded){rearHands(g,0,col);edgeLayer(a,g,cam)}
 rearHands(g,1,col);
 chainStrokes([g.legs[1]],g.w*1.026,outer);
 chainStrokes([g.legs[0],g.torso],g.w*1.026,col);
 if(!folded){rearHands(g,0,col);edgeLayer(a,g,cam)}
 c.restore();
 c.fillStyle=col;c.fill(nearRing(g.ring),'evenodd');
 if(g.grey)paintVisor(g,a);
 c.restore()
}
function frontActors(f,cam){
 if(f<=REST)return;
 for(let a of twoFront(cam))drawFront(a,cam)
}
