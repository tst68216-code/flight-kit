// 参照阳台源镜头的画面左右。肩、髋与膝先落，手有独立弧线和结束拍。
// 头心横移/下移，髋横移/下移，膝盖相对腿中线的向外弯量，肩根横移。
const colourMarks={
 O:{height:7.372,width:.487,feet:[-.931,.902],shoulder:1.311,
   angle:-.03,
   body:[
     [-1,.01,0,0,0,.139,.121,0],
     [0,.022,-.02,.012,0,.135,.124,0],
     [1,-.039,-.139,.021,-.034,.110,.147,.01],
     [2.65,-.162,-.302,-.037,-.08,.095,.165,.075],
     [4,-.222,-.259,-.076,-.062,.103,.183,.098],
     [6,-.249,.135,-.168,.186,.291,.382,.159],
     [9.1,-.145,.244,-.097,.206,.289,.319,.124],
     [13,-.153,.178,-.086,.17,.268,.307,.102],
     [24,-.141,.183,-.098,.173,.261,.314,.114]
   ],
   hands:[
    // 肘、腕的屏幕分量。笔杆可见后，腕端改用笔杆自己的位置。
    [-1,-.676,2.20,-1.044,3.181,.762,2.136,1.087,3.21,.34],
    [0,-.609,1.914,-.702,2.525,.868,1.97,.464,2.628,.19],
    [1,-.866,1.902,-.917,2.242,.76,1.952,-.339,2.168,.126],
    [2,-.97,1.839,-1.112,1.768,.526,1.751,-.565,1.956,.159],
    [3.2,-1.109,1.556,-1.128,1.442,.384,1.786,-.817,1.719,.18],
    [4,-1.081,1.57,-1.121,1.555,.392,1.797,-.843,1.736,.16],
    [6,-.877,2.208,-1.207,1.917,.283,2.049,-.815,2.199,.14],
    [9,-.828,2.249,-1.227,2.021,.076,2.121,-.821,2.41,.14],
    [12,-.852,2.196,-1.209,1.999,.015,2.029,-.846,2.364,.16]
   ],
   pencil:[
    // 以白色笔尖为轴心。合手，提到头圈下部，再斜压回胸前。
    [-.65,-.324,2.733,.034,.0],
    [0,-.572,2.391,.034,.135],
    [1,-.561,1.765,-.044,.596],
    [2,-.667,.714,.151,.936],
    [3,-.753,.451,.223,1],
    [4,-.807,.437,.19,1],
    [5,-1.091,.718,.024,1],
    [6,-1.393,1.192,-.354,1],
    [7.4,-1.536,1.387,-.496,1],
    [10,-1.408,1.063,-.392,1],
    [13,-1.421,1.063,-.377,1],
    [16,-1.412,1.082,-.383,1]
   ]},
 B:{height:7.927,width:.464,feet:[-.932,.915],shoulder:.901,angle:.046,
    fx:[7.06,8.34,18.73,21.28,[54,210,251],'203,248,255'],
    body:[
     [-1,-.027,0,0,0,.099,.135,.015],
     [0,-.036,-.037,.003,-.024,.104,.12,.022],
     [2,-.105,-.107,.028,-.072,.082,.058,.061],
     [4.8,-.011,-.257,-.027,-.14,.021,.019,-.019],
     [6.4,.071,-.055,-.042,-.026,.061,.103,-.061],
     [9,.240,.772,-.131,.64,.641,.777,-.141],
     [10.5,.174,.722,-.126,.622,.61,.747,-.121],
     [14,.058,.457,-.080,.422,.361,.524,-.105],
     [18,.088,.499,-.054,.444,.353,.522,-.092],
     [24,.095,.490,-.059,.434,.371,.536,-.089]
    ],
    hands:[
     [-1,-.612,2.212,-.962,3.55,.622,2.223,1.014,3.547,.329],
     [0,-.775,1.819,-1,2.77,.72,2.03,1.106,3.306,.297],
     [1,-1.048,1.887,-1.125,2.484,.997,2.091,1.305,2.653,.221],
     [2,-1.202,1.943,-.965,1.731,1.21,2.023,1.168,1.561,.146],
     [3,-1.327,1.458,-.898,.456,1.318,1.062,1.235,-.155,.091],
     [5,-1.238,1.017,-.901,-.158,1.154,.71,1.222,-.872,.096],
     [6,-1.271,1.195,-.956,.031,1.21,.868,1.243,-.652,.107],
     [7,-1.328,1.475,-.904,.282,1.308,1.244,1.218,-.346,.11],
     [9,-.962,2.063,-1.048,1.253,.813,2.158,.89,.689,.143],
     [11,-.799,2.239,-1.024,1.408,.918,2.24,1.066,.862,.152],
     [14,-.732,2.098,-.91,1.181,.978,2.001,1.154,.63,.149],
     [18,-.766,2.165,-.971,1.382,.965,2.126,1.121,.826,.123],
     [23,-.716,2.122,-.892,1.342,.932,2.097,1.102,.782,.123]
    ]}
};


function chainStrokes(list,w,col){
 c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';
 c.beginPath();
 for(const b of list){
    c.moveTo(b[0],b[1]);
    for(let j=2;j+5<b.length;j+=6)c.bezierCurveTo(...b.slice(j,j+6))
 }
 c.stroke()
}
function pigmentHead(g,extra,col){
 const [x,y]=g.head;
 if(g.pencil)inkRing(x,y,1.292,g.w+extra,col);
 else circleDot(x,y,1+extra*.5,col)
}
function pencilLayer(g,a,t){
 const [x,y,angle,scale]=g.pencil;
 if(scale<=.01)return;
 const flare=crossfade(t,-.59,.23,1.38,3.35);
 const endOn=1-ease(.075,1.963,t);
 const width=.243+.024*endOn;
 // 合手时看见笔尖近似圆的正面。抬过头环下缘后才看到完整的笔身。
 const tip=.428*scale,band=1.393*scale,last=1.778*scale;
 const grey='#8e8d90',white='#fffcf5';
 c.save();c.translate(x,y);c.rotate(angle);
 c.fillStyle=grey;c.beginPath();c.moveTo(-width,tip-.041);
 c.lineTo(-width,last-.051);
 c.bezierCurveTo(-width,last+.082,-.148,last+.069,0,last+.069);
 c.bezierCurveTo(.158,last+.068,width,last+.08,width,last-.054);c.lineTo(width,tip-.04);
 c.closePath();c.fill();
 const top=tip-.017;
 if(t<6){
    c.save();c.globalAlpha=1-ease(4.92,6,t);
    softLine([[-width,band-.037],[.007,band+.078],[width,band-.039]],.103,white,'butt');
    c.restore()
 }
 // 灰芯被白色削面包住，轴线靠近相机时白面和灰芯都变成椭圆。
 c.beginPath();c.moveTo(-width,top);
 c.bezierCurveTo(-width,top+.09+endOn*.113,width,top+.095+endOn*.123,width,top);
 c.bezierCurveTo(width*.91,top*.71-endOn*.21,.137,-.04-endOn*.177,0,-.003-endOn*.184);
 c.bezierCurveTo(-.122,-.032-endOn*.175,-width*.91,top*.693-endOn*.207,-width,top);
 c.closePath();c.fillStyle=white;c.fill();
 const lead='#575359';
 const h=.148*scale+.036;
 c.beginPath();
 c.moveTo(-.102,h-.111*endOn);c.quadraticCurveTo(-.018,-.164*endOn-.175,.102,h-.111*endOn);
 c.quadraticCurveTo(.003,h+.067*endOn+.036,-.102,h-.111*endOn);
 c.fillStyle=lead;c.fill();
 if(flare>0&&!inSunPass){
   c.save();c.globalCompositeOperation='screen';
   glow(0,0,.438,.492,[255,245,188],.35*flare);
   // 两帧短促的高光紧贴削面，笔芯仍留深色。
   glow(-.164,.088,.252,.235,[255,246,213],.68*flare);
   c.restore()
 }
 c.restore()
}
function regularPose(a){
 const data=colourMarks[a.id],t=a.t,w=data.width;
 const [dx,drop,hx,lower,l,r,shoulder]=poseAt(data.body,t);
 const [lx,ly,xl,yl,rx,ry,xr,yr,bend]=poseAt(data.hands,t);
 const held=ease(19,35,t),breathe=Math.sin(a.f*.081+a.beat*1.2)*held*.018;
 const head=[dx+breathe*.36,-data.height+drop+breathe];
 const [cx,cy]=head,neck=[cx+shoulder,cy+data.shoulder];
 const hip=[hx,-4.052+lower+breathe*.23];
 const legs=[],arms=[],feet=[];
 const pencil=data.pencil?poseAt(data.pencil,t):null;
 if(pencil){pencil[0]+=cx;pencil[1]+=cy}
 for(let s of [-1,1]){
    const foot=[data.feet[s===1?1:0],-w*.482],curv=s<0?l:r;
    const knee=shifted(tween(hip,foot,.487),s*curv,-curv*.154);
    feet.push([foot[0],0]);
    legs.push(hinge2(hip,knee,foot,lerp(.34,.113,ease(.116,.86,curv)),.021*s));
    const root=shifted(neck,s*.017,0);
    const elbow=s<0?[cx+lx,cy+ly]:[cx+rx,cy+ry];
    let wrist=s<0?[cx+xl,cy+yl]:[cx+xr,cy+yr];
    if(pencil){
        const [x,y,ang,scale]=pencil;
        const drop=ease(4.81,6.39,t),reach=ease(7.49,11,t);
        const contact=rotate2([s<0?-.179:.119+.048*drop-.21*reach,(s<0?.906:1.193+.186*drop+.025*reach)*scale],ang);
        wrist=tween(wrist,shifted(contact,x,y),s<0?ease(-.15,1.81,t):ease(.133,1.87,t));
    }
    arms.push(hinge2(root,elbow,wrist,bend,s*.024));
 }
 const backTuck=hip[0]-neck[0];
 const bow=data.angle+backTuck*.058;
 const torso=[...neck,...lerpArc(neck,hip,.33,bow),...lerpArc(neck,hip,.762,bow*.47),...hip];
 const tracks=[...legs,torso,...arms];
 return {w,head,neck,hip,feet,legs,arms,pencil,tracks,body:[...legs,torso],data}
}
// 按阳台各人的发光相位分开给横截面。外层回应散光，内层沿着同一条轮廓。
// 黄的边缘较宽，绿在下压时才亮，蓝维持薄光，红抬手过头后才出现橘红外晕。
const auraProfiles={
 Y:[.281,.598,.112,.201,.254,.93,.122,.054,1.52],
 G:[.166,.563,.037,.052,.337,.62,.164,.039,1.56],
 R:[.216,.412,.109,.146,.224,.943,.145,.038,2.076],
 B:[.164,.239,.081,.123,.133,.73,.149,.052,1.08]
};
function teamAura(g,a,lit){
 const [k,blur,white,band,radius,power,core,thin,gamma]=auraProfiles[a.id];
 const fx=g.data.fx,col=fx[4],shine=[255,249,236];
 const size=.573+.427*lit;
 const strength=lit**gamma;
 c.save();
 // 外沿朝向观众的一面略亮。释放时先收窄，光点仍继续上升。
 const layer=(width,halo,color,alpha)=>{
    const extra=width*size;
    c.shadowColor=blend(col,shine,white*.21,alpha>.7?.99:.86);
    c.shadowBlur=halo*a.s;
    const pigment=blend(col,shine,color,alpha*strength);
    chainStrokes(g.tracks,g.w+extra,pigment);
    pigmentHead(g,extra,pigment)
 };
 if(a.id!=='B'){
    const mist=a.id==='R'?.165:a.id==='Y'?.232:.282;
    layer(k+.048,blur*.96,0,mist)
 }
 layer(k,blur,0,power*(a.id==='B'?.76:.821));
 layer(band,radius,white,power*(a.id==='G'?.635:.85));
 layer(thin,core,white*1.97,power*(a.id==='G'?.344:.59));
 c.restore()
}
function colourPlayer(a){
 const g=regularPose(a),fx=g.data.fx,t=a.t,w=g.w,lit=fx&&!inSunPass?crossfade(t,...fx.slice(0,4)):0;
 const ink=components(a.col);
 contactShadow(g.feet,1+(a.id==='O'?.04:0));
 const width=Math.max(.016,(a.id==='G'?1.24:.815)/a.s);
 const pad=a.id==='G'?'rgba(37,81,16,.829)':blend(ink,[68,48,35],.43,.39);
 chainStrokes(g.tracks,w+width*2,pad);pigmentHead(g,width*2,pad);
 if(lit>.002)teamAura(g,a,lit);
 const col=lit>.01?blend(ink,fx[4],lit*(a.id==='G'?.032:.094)):a.col;
 chainStrokes([...g.body,g.arms[0]],w,col);
 pigmentHead(g,0,col);
 if(g.pencil)pencilLayer(g,a,t);
 chainStrokes([g.arms[1]],w,col);
 if(fx){
    crescentSparks(a.clock??t,3249+a.beat*101,fx[5],1,21,0,0,0,g.data,a.id)
 }
}



// 黄色留在腰侧的一只手明显比另一只低，绿色顺着身侧打开。
// 红的提腕是一拍，膝盖接住肩胸下降是下一拍。
colourMarks.Y={
 height:7.872,width:.451,feet:[-.892,.875],shoulder:.92,angle:.032,
 fx:[1.12,3.12,8.82,16.47,[255,228,158],'255,230,151'],
 body:[
  [-1,0,0,0,.004,.116,.127,0],
  [.35,.019,-.158,.046,-.071,.066,.081,.02],
  [1.27,.057,-.045,.079,-.01,.064,.092,.027],
  [2.81,.105,.482,.198,.304,.397,.288,.063],
  [4.53,.112,.677,.166,.54,.533,.383,.041],
  [7,.037,.526,.097,.43,.448,.412,.063],
  [13,.058,.413,.104,.379,.423,.347,.046],
  [18,.037,.457,.087,.414,.449,.352,.066]
 ],
 hands:[
  [-1,-.57,2.268,-.90,3.495,.62,2.286,.97,3.463,.343],
  [0,-.611,2.14,-1.088,3.006,.621,2.208,.941,2.481,.272],
  [.92,-.574,2.302,-1.286,2.631,.926,2.295,1.237,1.774,.183],
  [2,-.446,2.377,-1.053,2.344,.832,2.167,.981,1.34,.147],
  [3.7,-.543,2.379,-1.129,2.033,.788,2.189,.824,1.252,.136],
  [6,-.541,2.351,-1.146,2.062,.846,2.292,.911,1.384,.162],
  [10,-.512,2.308,-1.033,2.154,.806,2.261,.899,1.315,.158],
  [16,-.552,2.303,-.988,2.133,.808,2.146,.86,1.344,.141]
 ]
};
colourMarks.G={
 height:7.92,width:.452,feet:[-1.011,.871],shoulder:.919,angle:-.034,
 fx:[4.83,6.81,9.93,20.75,[251,194,82],'240,254,223'],
 body:[
  [-1,.01,0,0,0,.126,.152,-.024],
  [1,.1,-.094,.015,-.042,.078,.143,-.056],
  [3.54,.142,-.01,-.062,.02,.158,.171,-.102],
  [6.64,.221,.739,-.19,.536,.547,.631,-.162],
  [8,.276,.65,-.157,.484,.518,.623,-.172],
  [11.63,.157,.215,-.093,.18,.247,.294,-.135],
  [15,.178,.296,-.118,.215,.228,.365,-.126],
  [21,.169,.263,-.099,.201,.262,.328,-.15]
 ],
 hands:[
  [-1,-.545,2.216,-.951,3.46,.629,2.118,1.022,3.469,.33],
  [1,-.747,2.04,-.843,3.236,.732,2.152,1.276,3.218,.259],
  [3.9,-.69,2.099,-.875,3.317,.742,2.123,1.376,3.32,.298],
  [6.9,-.551,1.969,-.628,2.973,.638,1.928,1.366,2.949,.264],
  [9.1,-.644,2.014,-.799,3.016,.642,1.992,1.527,3.089,.285],
  [12,-.593,2.033,-.896,2.883,.756,1.977,1.492,2.997,.262],
  [16,-.566,2.046,-.848,2.882,.752,2.042,1.438,2.965,.297],
  [20,-.531,2.018,-.817,2.851,.724,1.959,1.382,2.923,.286]
 ]
};
colourMarks.R={
 height:7.903,width:.472,feet:[-1.168,1.036],shoulder:.922,angle:-.064,
 fx:[4.91,6.91,9.34,19.62,[255,78,36],'255,213,195'],
 body:[
  [-1,.018,0,.012,0,.129,.113,-.019],
  [0,.003,-.048,.027,-.031,.092,.102,.061],
  [1,-.047,-.129,.136,-.067,.058,.126,.075],
  [2,-.195,-.211,.185,-.102,.047,.094,.115],
  [3.8,-.361,-.037,.127,.049,.154,.181,.139],
  [5,-.584,.365,-.024,.298,.392,.416,.179],
  [7,-.769,.963,-.241,.787,.713,.545,.213],
  [8,-.754,.922,-.246,.754,.697,.51,.188],
  [11,-.604,.76,-.169,.584,.596,.425,.129],
  [16,-.595,.717,-.151,.493,.541,.406,.112],
  [22,-.581,.732,-.159,.515,.551,.426,.103]
 ],
 hands:[
  [-1,-.62,2.215,-1.039,3.542,.585,2.213,.976,3.467,.333],
  [0,-.619,2.191,-1.347,3.073,.752,2.134,1.073,3.444,.284],
  [.6,-.833,1.86,-1.442,2.139,.858,2.051,1.286,3.189,.169],
  [1,-.859,1.755,-1.331,1.256,.978,1.985,1.414,3.021,.13],
  [2,-1.472,.729,-1.281,-.496,.936,1.51,1.6,2.463,.134],
  [3.46,-1.351,.213,-1.317,-1.317,1.016,1.553,1.699,2.224,.176],
  [4.34,-1.323,.186,-1.283,-1.241,1.02,1.572,1.685,2.212,.155],
  [5.38,-1.298,.941,-1.309,-.204,.992,1.459,1.728,2.231,.123],
  [7,-1.087,1.591,-1.243,.805,.955,1.486,1.61,2.316,.146],
  [10,-1.072,1.479,-1.206,.671,1.05,1.469,1.724,2.427,.154],
  [15,-.962,1.481,-1.208,.743,1.003,1.482,1.644,2.392,.141],
  [21,-.977,1.503,-1.186,.76,1.049,1.5,1.669,2.423,.155]
 ]
};



// 星点从当时的腕、肘附近浮起。出生后保持独立速度，不跟随后续手臂变形。
// 缓存只含固定采样值，不记录任何一帧的播放历史。
function makeSpecks(seed,data,id){
 const rand=noiseSource(seed),out=[];
 const [start,end,n]=({B:[5.7,18.2,29],R:[1.81,17,28],G:[.26,15.3,36],Y:[.38,14.6,31]})[id];
 for(let j=0;j<n;j++){
    const burst=j%5<2;
    const progress=(j+rand()*.91)/n;
    const birth=start+(end-start)*(burst?progress*.712:progress);
    const [x,y]=poseAt(data.body,birth);
    const hands=poseAt(data.hands,birth);
    const left=(id==='R'&&burst)||j%2===0;
    const k=left?0:4,side=left?-1:1;
    const r0=.679+.416*rand(),baseX=lerp(hands[k],hands[k+2],r0),
          baseY=lerp(hands[k+1],hands[k+3],r0);
    // 同侧的数粒略错开生出，尾部扫过刚才的腕位。
    const u=x+baseX+side*(rand()*.36-.034),v=y-data.height+baseY+.16*rand();
    const prev=poseAt(data.hands,birth-.68);
    const component=hands[k+2]-prev[k+2];
    const dx=component*.106+side*(rand()*.061-.016),dy=.204+.141*rand()+(id==='G'?.053:0);
    const life=(burst?10.46:12.44)+rand()*5.207;
    const size=(.046+.079*rand())*(burst?1.115:.93);
    out.push({birth,life,u,v,dx,dy,size,phase:rand()*TAU,hot:rand()>.26,side});
 }
 return out
}
function wristSparks(t,seed,data,id){
 if(t<0||t>36)return;
 if(!data.specks)data.specks=makeSpecks(seed,data,id);
 const color=data.fx[5];
 for(let m of data.specks){
    const age=t-m.birth;
    if(age<=0||age>=m.life)continue;
    const remain=age/m.life,h=(1-Math.exp(-age*.29))*3.42;
    const x=m.u+h*m.dx+.098*Math.sin(m.phase+.399*age)-.098*Math.sin(m.phase);
    const y=m.v-m.dy*age-.0056*age*age;
    const power=Math.min(1,age*.68)*(1-ease(.564,1,remain));
    const around=power*(m.hot?.98:.8),r=m.size*(1.006+.187*Math.sin(m.phase+age*.91));
    c.save();c.translate(x,y);c.rotate(.21*Math.sin(m.phase+.2*age)+.096*m.side);
    spotLight(0,0,r*2.637,r*3.48,color,.84*around,.34);
    spotLight(0,-.035,r*1.33,r*1.99,'255,255,251',.91*power);
    c.globalAlpha=power;
    ellipseDot(0,-.014,r*.621,r*(1.04+remain*.48),'#fffffd');
    c.restore()
 }
}
