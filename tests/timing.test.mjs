import test from 'node:test'
import assert from 'node:assert/strict'
import {left, midnight, sceneAt, landing, cleanName} from '../src/time.ts'

test('local countdown rolls over without displaying zero or negative time',()=>{
  const local=new Date(midnight)
  assert.deepEqual([local.getFullYear(),local.getMonth(),local.getDate(),local.getHours()],[2027,0,1,0])
  assert.deepEqual(left(midnight-90061000).parts,['01','01','01','01'])
  for (const [ms,count] of [[10001,11],[10000,10],[9999,10],[1,1],[0,0],[-1,0],[-86400000,0]])assert.equal(left(midnight-ms).total,count)
})
test('strings attach before lift and 7 settles at the landing cue',()=>{
  assert.equal(sceneAt(0).lift,0)
  assert.equal(sceneAt(1.35).attached,1)
  let old=0
  for(let t=0;t<7;t+=1/60){
    const state=sceneAt(t)
    assert.ok(state.lift>=old)
    if(state.lift>0)assert.equal(state.attached,1)
    if(t<landing)assert.equal(state.flash,0)
    old=state.lift
  }
  assert.equal(sceneAt(2.95).lift,1)
  assert.equal(sceneAt(landing).arrived,true)
  assert.equal(sceneAt(landing).flash,1)
  assert.ok(Math.abs(sceneAt(landing).drop)<1e-6)
  assert.ok(Math.abs(sceneAt(landing+1.5).drop)<.001)
})
test('personalization trims spacing and limits unicode names',()=>{
  assert.equal(cleanName('  Asha   Roy  '),'Asha Roy')
  assert.equal(cleanName('অভিজিৎ'),'অভিজিৎ')
  assert.equal(cleanName('😀'.repeat(34)),'😀'.repeat(32))
})
