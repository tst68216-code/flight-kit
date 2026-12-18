// 从正中的人开始，每个人内部仍依照原来的预动、出手、回稳次序。
// 角色局部坐标的 (0,0) 是站位在地上的投影。常规实心头半径约为 1。
// 原片每秒 24 张，这里每秒 30 帧。手的极点落在整帧上，中间一小段保留双格停顿。
// 各人单独给时。背景、发光粒子与摄影机仍用画面的连续时间。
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
function teamField(f,cam){
 if(f<=REST)return;
 const group=allCrew(cam).sort((a,b)=>b.z-a.z);
 for(const a of group){
    if(a.sy-(a.top+3.94)*a.s>=1080||a.sx+4*a.s<0||a.sx-4*a.s>1920)continue;
    a.f=f;a.t=crewTime(a);a.clock=Math.max(-2,a.age*.8);
    c.save();c.translate(a.sx,a.sy);c.scale(a.s,a.s);
    drawPlayer(a);
    c.restore()
 }
}
function drawPlayer(a){
 switch(a.id){
   case 'W':return centrePlayer(a);
   case 'D':return stillPlayer(a);
   case 'T':return tallPlayer(a);
   case 'B':case 'O':case 'R':case 'Y':case 'G':return colourPlayer(a);
   case 'P':return pixelPlayer(a);
 }
}
function contactShadow(feet,s,side=-.36,weight=1,level=1){
 if(inSunPass||!settings.sky)return;
 // 大的斜向半影、胯下的接触暗部和足端最深的两点。
 const min=Math.min(...feet.map(a=>a[0])),max=Math.max(...feet.map(a=>a[0]));
 const mid=.5*(min+max),extent=.5*(max-min);
 c.save();
 if(fieldSettings.tint){
   c.save();c.translate(mid-.43*s,-.047);c.transform(1,side*.14,0,1,0,0);
   spotLight(-.43*s,0,extent+2.22*s,.597*s,'34,62,32',.231*weight,.48);
   spotLight(-.23*s,.047,extent+1.51*s,.361*s,'34,55,31',.229*weight,.5);c.restore();
 }
 spotLight(mid,0,extent+1.06*s,.273*s,'31,54,32',.39*weight,.44);
 for(const [x,y] of feet){
    spotLight(x,y,.784*s,.219*s,'30,46,30',.64*weight*level,.35);
    spotLight(x,y,.42*s,.113*s,'24,40,23',.72*weight*level,.4);
 }
 c.restore()
}
function stillPlayer(a){
 // 只有这一位全程保持平肩、直臂和并列腿。描边以一个整体的外轮廓为准。
 contactShadow([[-.514,0],[.514,0]],1.18,-.34);
 const suit='#444446',edge='#e8e2db';
 function figure(col,extra){
    for(let s of [-1,1]){
        lineInk([[s*.519,-4.941],[s*.519,-.458]],.907+extra,col);
        c.fillStyle=col;c.beginPath();
        c.moveTo(0,-7.335-extra*.46);
        c.lineTo(.914*s,-7.335-extra*.46);
        c.bezierCurveTo(1.348*s,-7.336-extra*.46,1.716*s,-7.152-extra*.23,1.716*s,-6.683);
        c.lineTo(1.324*s,-6.263);
        c.lineTo((1+extra*.52)*s,-6.318);
        c.lineTo((1+extra*.52)*s,-3.726);
        c.quadraticCurveTo(.936*s,-3.4-extra*.12,.456*s,-3.331);
        c.lineTo(0,-3.33);c.closePath();c.fill();
        curveInk([s*1.185,-6.91],[s*1.523,-6.85],[s*1.483,-6.645],[s*1.484,-6.189],.747+extra,col);
        lineInk([[s*1.484,-6.24],[s*1.484,-3.561]],.742+extra,col)
    }
    circleDot(0,-8.282,.87+extra*.5,col)
 }
 figure(edge,.137);figure(suit,0);
}
