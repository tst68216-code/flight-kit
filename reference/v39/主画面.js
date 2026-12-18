// 外部脚本可以用 paint(F-1) 任意寻帧，同一帧多次绘制不改变动作。
function paint(index){
 const f=Math.floor(index)+1;
 if(f<165)return originalPaint(index);
 const cam=rigCam(f);
 c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.clearRect(0,0,1920,1080);
 c.save();
 if(settings.sky){scenic(cam);if(f>REST&&fieldSettings.tint)daylight(cam)}
 heroDrawing(f,cam);
 if(fieldSettings.team)teamField(f,cam);
 if(fieldSettings.duo)frontActors(f,cam);
 if(settings.sky&&f>REST)fineGrass(cam,true);
 if(settings.sky){c.save();c.globalAlpha=1;c.scale(1.5,1.5);c.translate(0,-40);stamp();c.restore()}
 c.restore()
}
function flightInspect(f){
 if(f<156)return {};
 const cam=f>=165?rigCam(f):null;
 return {pose:f<=243?olderPose(f):primary(f,cam),camera:cam,crew:cam&&f>REST?allCrew(cam):[],foreground:cam&&f>REST?twoFront(cam):[]}
}
function paintProbe(f,pass){
 const cam=f>=165?rigCam(f):null;
 if(f<=243){
   const a=olderPose(f),t=sourceTime(f);
   if(pass==='ink'){inkHero(a,f<193?1:1-ease(231,280,t),0);return}
   if(f<193){flameLayer(a,.81);return}
   const paintInk=inkHero;
   try{inkHero=()=>{};plunge(t)}finally{inkHero=paintInk}
 }else heroDrawing(f,cam,pass)
}
