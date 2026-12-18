// 可独立运行，不需要安装依赖。
import assert from 'node:assert/strict'
import { rotate2, lerpArc, ease5, hinge2, doubleCurve, twoBones,
         toStage, screenPoint, pulseAt, pulseFrame, lineup } from './geometry.mjs'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, String(a)+' != '+b)
near(rotate2([1,0],Math.PI/2)[1],1)
assert.deepEqual(lerpArc([0,0],[2,0],0.5,2), [1,2])
near(ease5(1,11,6),.5)
const arm=hinge2([0,1],[0.7,1.9],[1.8,1.3])
assert.equal(arm.length,14)
const bone=toStage([500,300,50],[arm]).bones[0]
assert.deepEqual(bone.slice(6,8),[535,395])
assert.deepEqual(bone.slice(-2),[590,365])
assert.deepEqual(doubleCurve([0,0,1,1,2,1,3,0]).slice(6,8),[1.5,.75])
assert.deepEqual(doubleCurve(arm),arm)
assert.throws(()=>twoBones([0,0],[0,0],1,1),RangeError)
const bend=twoBones([0,0],[2,0],Math.SQRT2,Math.SQRT2)
near(bend[0],1)
near(bend[1],1)
assert.deepEqual(screenPoint({z:10,height:0,vanish:540},0,0,0),[960,540,110])
near(pulseFrame(308),305)
near(pulseAt(pulseFrame(319)),319)
const pack=lineup(120,100)
assert.equal(pack.length,9)
assert.equal(pack.filter(c=>c.start!=null).length,8)
assert.equal(pack.find(c=>c.id==='W').start,100)
assert.equal(pack.find(c=>c.id==='D').pose,null)
assert.equal(pack.find(c=>c.id==='P').start,142)
for(let t=0;t<300;t++){
  assert.ok(lineup(t,10).every(row=>row.pose===null||Number.isFinite(row.pose)))
}
console.log('几何、制动时间、空间投影和九人时序通过')
