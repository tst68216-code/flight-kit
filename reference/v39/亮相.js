// 两个动作均以原片的实拍时间为准。30 帧时间线上第 578 帧开始，第 591 帧刀形收定。
const CUT_ON=578,CUT_END=591,VISOR_ON=615,BLUE_LOCK=634;
const episodeStep=24000/1001/30;
function cutTime(f){return (f-CUT_ON)*episodeStep}
// 第十二集 F16376–16410。时间来自 PTS，第二列为沿头圈外法线积分的青光，第三列为镜片闪现。
const lightData=[
 [0,0,0],[1.26,.062,0],[2.49,.064,0],[3.75,.066,0],[5.01,.073,0],[6.27,.089,0],
 [7.50,.095,0],[8.76,.078,0],[10.02,.088,0],[11.25,.12,0],[12.51,.139,0],
 [13.77,.134,0],[15,.161,0],[16.26,.173,0],[17.52,.141,0],[18.78,.167,0],
 [20.01,.235,0],[21.27,.247,0],[22.53,.271,0],[23.76,.261,.5],[25.02,.303,1],
 [26.28,.319,.5],[27.54,.371,0],[28.77,.982,.5],[30.03,1.362,1],[31.29,1.554,0],
 [32.52,1.597,1],[33.78,1.395,.7],[35.04,1.245,.3],[36.30,1.093,.7],[37.53,.87,1],
 [38.79,.888,.7],[40.05,.933,.3],[41.28,.954,.7],[42.54,1,1]
];
function wakeLight(f){
 if(f<=CUT_END)return {power:0,glass:0,flash:0,yaw:0};
 const t=f-CUT_END,power=poseAt(lightData,t)[0];
 // 镜片有两张完全熄灭的原画。沿时间取最近的一张，避免用透明度渐变填平闪断。
 let k=0;while(k<lightData.length-1&&2*t>=lightData[k][0]+lightData[k+1][0])k++;
 const glass=f<VISOR_ON?0:lightData[k][2];
 const yaw=poseAt([[0,0],[9,3.8],[19,18.4],[25,31.3],[29,34.4],[33,29.1],[41,12.4],[47,5.1],[56,5.8]],t)[0];
 return {power,glass,flash:Math.max(0,(power-1)/.597),yaw}
}
function lightEdge(g,a){
 const {power,flash}=g.lit;
 if(power<=0)return;
 const size=a.s;
 c.save();
 c.globalAlpha=Math.min(1,power);
 ghostContour(g,size,.045+flash*.24,'rgba(4,171,240,.41)',.273+.161*flash,'rgba(0,182,255,.96)');
 ghostContour(g,size,.016+.022*Math.min(power,1)+.167*flash,'rgba(14,194,255,.98)',.112+.028*flash,'rgba(3,193,255,.93)');
 c.restore()
}
// 头、肩、腰三个重心的预备和回稳，不改两个足底的场地坐标。
function windup(a,f,s){
 if(a.id==='red'&&f>=CUT_ON){
   const [hx,hy,sx,sy,waist,roll]=poseAt([
    [577,0,0,0,0,0,0],[578,.049,.021,.054,.058,.008,-.058],
    [580,.089,.061,.13,.134,.047,-.128],[582,.092,.065,.144,.12,.052,-.113],
    [583,.082,.057,.112,.1,.044,-.098],[584,-.018,.006,-.041,.037,.014,.027],
    [585,-.118,-.046,-.159,-.014,-.019,.125],[586,-.234,-.073,-.268,-.082,-.067,.208],
    [587,-.276,-.081,-.314,-.078,-.103,.19],[589,-.224,-.088,-.246,-.108,-.118,.149],
    [591,-.201,-.072,-.207,-.093,-.108,.124],[595,-.19,-.059,-.182,-.081,-.094,.10],
    [602,-.201,-.065,-.197,-.092,-.104,.13],[621,-.207,-.076,-.207,-.102,-.108,.119],
    [636,-.191,-.051,-.19,-.075,-.101,.123],[648,-.20,-.058,-.20,-.08,-.106,.127]
   ],f);
   s.x+=hx;s.y+=hy;s.nx+=sx;s.ny+=sy;s.hx+=waist;s.hy+=sy*.49;s.tilt+=roll;
   s.knee+=waist*.33;
 }else if(a.id==='grey'&&f>CUT_END){
   const [x,y,slope,k]=poseAt([[591,0,0,0,0],[602,.039,-.027,.02,.031],[611,.099,-.098,.069,.072],
    [617,.114,-.101,.085,.078],[620,.083,-.032,.058,.054],[624,.036,.077,.021,.014],
    [629,.022,.101,-.011,.003],[636,.027,.062,-.006,.009],[648,.032,.041,0,.011]],f);
   s.x+=x+.084*crossfade(f,600,615,621,632);s.y+=y;s.nx+=x*.78;s.ny+=y*.86;s.tilt+=slope;s.hx+=k*.44;s.hy+=y*.24
 }
 return s
}
// 参照第十三集 F16032–42，分开记录两段在三维空间中的朝向。收手时腕在胸前，转为背面后由躯干遮住。
const crossArm=[
 [577,-.717,1.191,-.312,-.240,1.492,-.146],
 [578,-.812,1.128,.306,-.058,1.149,.984],
 [579,-.836,1.068,.455,.865,.186,1.239],
 [580,-.923,.934,.536,1.31,-.514,.53],
 [581,-.952,.88,.518,1.36,-.549,.418],
 [583,-.978,.86,.502,1.36,-.59,.409],
 [584,-1.205,.606,.456,.646,-.252,1.345],
 [585,-1.292,.559,.223,-.167,-.046,1.508],
 [586,-1.375,.293,.241,-1.069,.339,1.019],
 [587,-1.278,.303,.57,-1.293,.528,.597],
 [588,-1.238,.389,.59,-1.24,.686,.564],
 [589,-1.203,.504,.57,-1.211,.797,.446],
 [591,-1.161,.557,.619,-1.186,.842,.434],
 [594,-1.127,.62,.62,-1.154,.886,.44],
 [599,-1.156,.582,.617,-1.185,.84,.439],
 [612,-1.15,.565,.636,-1.178,.856,.432],
 [627,-1.128,.611,.628,-1.153,.874,.452],
 [641,-1.158,.57,.619,-1.18,.841,.449],
 [648,-1.154,.581,.618,-1.178,.854,.444]
];
const counterArm=[
 [577,.85,1.11,.27,-.541,.043,1.418],[580,.752,1.134,.429,-.404,.591,1.338],
 [583,.68,1.16,.456,-.304,.962,1.13],[586,.71,1.173,.39,-.181,1.189,.931],
 [589,.847,1.132,.176,-.088,1.331,.722],[594,.789,1.156,.287,-.122,1.276,.808],
 [604,.812,1.15,.254,-.126,1.291,.793],[623,.819,1.14,.255,-.097,1.296,.781],
 [645,.803,1.17,.246,-.116,1.285,.799]
];
// 把收定后的重心传向肘、腕和刀面。单独从 F648 接曲线，保留原先各帧的切线。
const holdLeft=[
 crossArm.at(-1),
 [654,-1.149,.591,.617,-1.175,.865,.441],
 [659,-1.145,.598,.621,-1.169,.876,.44],
 [664,-1.146,.596,.626,-1.165,.882,.444],
 [670,-1.152,.577,.63,-1.174,.869,.441]
];
function liveArm(id,f,k,source){
 if(id==='red'&&!k&&f>CAMERA_LOCK)return poseAt(holdLeft,f);
 if(id==='red'&&f>=CUT_ON)return poseAt(k?counterArm:crossArm,f);
 if(id!=='grey'||f<=585)return source;
 const d=source.map(v=>v/1e5),u=ease(585,599,f);
 const bow=crossfade(f,592,614,618,632),spread=crossfade(f,614,624,625,641),side=k?1:-1;
 d[0]+=side*(.006*u+.036*spread-.019*bow);
 d[2]+=bow*.065-spread*.038;
 d[3]+=side*(.042*bow+.034*spread+.012*u);
 d[5]+=.052*bow-.071*spread+.009*u;
 return d
}


// 取样线稿仍在腕部坐标内。向镜头纵深倾斜后，每一个点既参与透视，也参与地面投影。
function redInk(p,project){
 const f=p.f;
 if(p.grey||f<586)return null;
 let cell=38;
 if(f>=587&&f<=591)cell=Math.min(42,32+Math.floor(cutTime(f)+.28));
 if(f>591){
   const cycle=[42,43,44,45,46,47,48,45,43,47,46,44,48,43,45,47,44,46,43];
   cell=cycle[Math.round((f-591)*episodeStep)%cycle.length]
 }
 const [deg,span,reach]=f>CAMERA_LOCK?poseAt([
   [648,45.84,4,.29],[653,46.11,4,.304],[660,46.69,4,.316],[666,46.78,4,.312]
 ],f):poseAt([
   [586,25.3,3.61,-.066],[587,38.5,3.35,.22],[588,44.2,3.99,.24],
   [589,47.6,4.01,.27],[591,45.9,4,.29],[594,47.3,4,.285],
   [599,46.0,4,.29],[611,45.84,4,.315],[627,46.75,4,.308],
   [642,45.57,4,.27],[648,45.84,4,.29]
 ],f);
 const art=EDGE_ART[cell],a=rad(deg),co=Math.cos(a),si=Math.sin(a);
 // 宽度沿刀面的短轴量。局部横向、纵深两个单位向量都垂直于腕到尖端的轴。
 const s=span/art.span,k=reach/span,h=Math.hypot(1,k);
 const roll=rad(poseAt([[586,7],[587,17],[588,23],[589,27],[591,26.3],[594,25.8],[599,26]],f)[0]);
 // 摄影机偏在右侧。按原画各自的侧倾和透视缩短量标定一次，每张只用一个系数，
 // 黑色轮廓、内孔、红边、接腕的丝线与投影共用一张平面，尖端不单独限位。
 const foreshortening=[1.3267,1.3103,1.2930,1.3075,1.3076,1.3068,1.2978,1.3062,1.3047,1.2956];
 const stock=cell===38?.0139*1.32:.0127*foreshortening[cell-39];
 const along=stock*Math.cos(roll),deep=stock*Math.sin(roll)/h;
 const vx=si*along+co*k*deep,vy=co*along-si*k*deep;
 const [x,y,z]=cell===38?[-.737,-5.767,.856]:p.grip;
 function path(seg){
    const out=[];
    for(let n=0;n<seg.length;n+=2){
       const u=seg[n]*s,v=seg[n+1];
       out.push(project(x-u*co+v*vx,y+u*si+v*vy,z+u*k+deep*v))
    }
    return out
 }
 // 以两侧最近的笔画为端点，把原片中不足几像素的红丝重新接回掌缘。
 const strands=[];
 if(cell!==38){
   for(const sign of [-1,1]){
     const line=art.core[0];let x0,y0,r=Infinity;
     for(let i=0;i<line.length;i+=2){
       const d=Math.hypot(line[i],line[i+1]);
       if(line[i+1]*sign>3&&d<r){x0=line[i];y0=line[i+1];r=d}
     }
     const px=x0/r,py=y0/r,points=[],start=Math.min(7.8,r*.64);
     for(let j=0;j<=5;j++){
       const d=lerp(start,r+2,j*.2),w=j>0&&j<5?3.05*Math.sin(cell*9.84+j*3.03+sign*.72):0;
       points.push(d*px-w*py,d*py+w*px)
     }
     strands.push(path(points))
   }
 }
 return {core:art.core.map(path),rim:art.rim.map(path),strands,cell}
}
function edgeLayer(a,g,cam){
 const marks=redInk(g,(x,y,z)=>localNear(a,cam,x,-y,z));
 if(!marks)return;
 function combined(lines){
   const path=new Path2D();
   for(const line of lines){
      path.moveTo(...line[0]);for(let i=1;i<line.length;i++)path.lineTo(...line[i]);
      path.closePath()
   }
   return path
 }
 const body=combined(marks.core),rim=combined(marks.rim);
 c.save();c.lineJoin='round';c.lineCap='round';
 c.shadowColor='rgba(245,0,13,.84)';c.shadowBlur=a.s*.082;
 for(const strand of marks.strands)lineInk(strand,.043,'#ff1219','round','miter');
 c.strokeStyle='rgba(173,0,15,.66)';c.lineWidth=.048;c.stroke(body);
 c.shadowBlur=0;c.fillStyle='#fa0a15';c.fill(rim,'evenodd');
 c.strokeStyle='#fd1420';c.lineWidth=.027;c.stroke(body);
 c.fillStyle='#070003';c.fill(body,'evenodd');
 c.restore()
}
