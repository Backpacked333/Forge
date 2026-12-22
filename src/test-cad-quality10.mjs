import * as T from 'three'
import assert from 'node:assert/strict'
import {createInspection} from './inspection6.js'
import {planChecks,evaluateChecks,inspectionEvidence,inspectionFrame} from './checks7.js'

let samples=0
for(const method of ['laser','cnc','polymer','metal']){
  const model={dims:[150,100,50],evidence:{features:method==='laser'?[]:[{
    kind:'bore',diameter:20,points:[[.3,.3,0]],axis:'+Z',count:1
  }]}}
  const plan=planChecks(model,method),good=evaluateChecks(plan),bad=evaluateChecks(plan,true)
  const size=[1.8,.6,1.2],scene=new T.Scene()
  const asset=createInspection(scene,{model,geometry:new T.BoxGeometry(...size),material:new T.MeshBasicMaterial(),size})
  const plate=scene.getObjectByName('Reference scale'),markers=scene.getObjectByName('Measured span')
  for(const kind of ['normal','defect','drift']){
    const e=inspectionEvidence(good,bad,kind)
    for(let i=0;i<=1000;i++){
      const p=i/1000,f=inspectionFrame(e,p)
      asset.update(p,p*26,true,f)
      assert.ok(asset.tip.y>size[1]+(f.reference?.1:0))
      assert.equal(plate.children[0].visible,f.card>0)
      assert.equal(f.approved,kind==='normal'?p>=.8:kind==='drift'&&p>=.88)
      if(f.reference&&f.card===1){
        assert.ok(Math.abs(plate.position.z)<1e-6)
        assert.equal(markers.children[0].scale.x,1)
      }
      if(f.gotRepeat){
        assert.equal(f.log.verification.pass,true)
        assert.equal(f.log.reference.pass,kind==='defect')
        assert.equal(f.held,kind==='defect')
        assert.equal(f.log.repeat,f.result.check.readings[0].value)
        assert.ok(Math.abs(markers.children[0].scale.x-f.log.repeat*1.8/150)<1e-8)
      }
      samples++
    }
    if(kind!=='normal'){
      const fail=inspectionFrame({...e,after:{...e.after,pass:false}},1)
      assert.ok(!fail.approved&&fail.held&&!fail.gotRepeat)
      assert.equal(inspectionFrame(e,.1).log.verification,null)
    }
  }
  asset.dispose()
}
console.log('CAD quality validated across '+samples+' poses, four routes and three scenarios.')


// Exercise the upload and release locks through the controller with no browser.
import {readFileSync} from 'node:fs'
import {consoleUI} from './part-console.js'
const elements=new Map()
function el(id){
  if(!elements.has(id)) elements.set(id,{hidden:true,style:{},querySelector:el})
  return elements.get(id)
}
globalThis.document={getElementById:el}
globalThis.window={addEventListener(){}}
const nop=()=>{}
const ui=consoleUI({reset:nop,fade:nop,chime:nop})
const stl=readFileSync(new URL('./assets/examples/LP-240.stl',import.meta.url))
const state=ui.enter(new File([stl],'custom.stl'))
for(let i=0;i<300&&!state.job;i++)await new Promise(resolve=>setTimeout(resolve,10))
assert.ok(state.job&&!state.job.hold,el('pxHint').textContent||state.job?.hold)
const click=px=>el('px').onclick({target:{closest:()=>({dataset:{px}})}})
click('step.9')
click('trial.defect')
ui.tick(30)
assert.ok(state.qc.held&&!state.playing)
ui.key('ArrowRight')
click('step.10')
el('pxRange').value=10000
el('pxRange').oninput()
assert.equal(state.step,9)
assert.ok(state.qc.held)
click('step.2')
click('step.10')
assert.equal(state.step,9)
ui.tick(30)
assert.ok(state.qc.held)
click('trial.drift')
ui.tick(16)
click('step.10')
assert.equal(state.step,9)
ui.tick(11)
assert.equal(state.step,10)
assert.ok(state.qc.approved&&state.qc.log.recalibrated)
click('step.9')
click('trial.normal')
ui.tick(10)
assert.equal(state.step,10)
assert.equal(state.qc.log.reference,null)
console.log('Local STL upload, normal flow, exception recovery and release controls passed.')

