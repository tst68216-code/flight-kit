// 反喷转为下托。以各个火段从手心离开的时间，找回它出发时的方向和手掌位置。
// 手掌为原点，横分量向各自身体外侧为正，竖分量向下为正，长度单位是此刻的头半径。
const JET_FLOW={age:.732, memory:.881, carry:.426, volume:.073, curl:.098};
function nozzleTilt(f,k,t=pulseAge(f,k)){
 // 角度按各自的时间求好再过渡，避免直接追赶原时间导致下托段突然转向。
 const angle=poseAt(palmTrack,t)[6],trail=crossfade(f,299,303,308,319);
 const rest=poseAt(palmTrack,f-295-handDelay(k,f))[6];
 const follow=ease(pulseAt(302.5),328,f);
 const down=lerp(supportAt(f,k).values[6],rest,ease(310,328,f));
 return lerp(lerp(angle,rest,follow),down,ease(303,311,f))+(k===1?.084:-.041)*trail+.039*(k===1?1:-1)*crossfade(f,315,321,323,328)
}
function streamFlight(body,f,k,width,len,angle){
 const tone=crossfade(f,302,307,322,329);
 const hand=k+1,sign=k?1:-1;
 const [ox,oy]=body.bones[hand].slice(-2),r=body.head[2],ca=Math.cos(angle),sa=Math.sin(angle);
 const steps=[];
 // 每帧只取六帧历史，不从上次播放的状态递推。
 for(let j=0;j<=6;j++){
    const n=Math.max(302,f-j),pose=j&&n<f?breakBody(n,rigCam(n)):body;
    const [x,y]=pose.bones[hand].slice(-2);
    const tilt=nozzleTilt(n,k);
    steps.push([tilt-angle,sign*(x-ox)/r,(y-oy)/r,pose.head[2]/r-1])
 }
 const wind=fieldWind(f,k?.4:-.6,0);
 function advect(q,v){
    const l=v*len;
    if(l<=.23||tone<=0)return [q,v];
    const age=Math.max(0,Math.min(5.99,(l-.23)*JET_FLOW.age));
    const j=age|0,ratio=age-j;
    const energy=tone*ease(.23,1.899,l);
    const prior=i=>lerp(steps[j][i],steps[j+1][i],ratio);
    const turn=prior(0)*JET_FLOW.memory*energy;
    const co=Math.cos(turn),si=Math.sin(turn);
    // 水平速度有一部分保留在喷流里，远段只接收腕部位移的一部分。
    const travel=JET_FLOW.carry*energy;
    const a=prior(1)*travel,b=prior(2)*travel;
    const away=a*ca-b*sa,down=a*sa+b*ca;
    const edge=energy*ease(1.46,5.39,l);
    // 气流弯折时外侧稀、内侧厚。松开的飞沫保留各自离手时的方向。
    const volume=1+JET_FLOW.volume*energy*Math.min(1,Math.abs(turn)*4.36);
    const draft=JET_FLOW.curl*edge*(.53*wind+Math.sin(.311*f+2.4*k-1.052*l));
    const shortening=1+travel*.463*prior(3);
    const u=q*width*volume;
    return [(co*u+si*l*shortening+away+draft)/width,
            (co*l*shortening-si*u+down+.22*Math.abs(draft))/len]
 }
 return advect
}
function turningFlame(body,pic,f,k,width,len,angle){
 if(f<=302||f>=329)return pic;
 const [ox,oy]=pic.bones[k+1].slice(-2),r=pic.head[2],sign=k?1:-1;
 const advect=streamFlight(body,f,k,width,len,angle);
 function bend(points){
    if((points[0]<pic.head[0]?0:1)!==k)return points;
    const path=[];
    for(let n=0;n<points.length;n+=2){
       const x=points[n],y=points[n+1];
       const [q,v]=advect(sign*(x-ox)/r,(y-oy)/r);
       path.push(ox+sign*q*r,oy+v*r)
    }
    return path
 }
 return {...pic,outer:pic.outer.map(bend),haze:pic.haze.map(bend),core:pic.core.map(bend)}
}
