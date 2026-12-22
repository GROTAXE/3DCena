import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculate,initial, exportRows } from '../src/domain/cost.ts'
import { createHistoryStore } from '../src/lib/history.ts'
import { createStorage } from '../src/lib/storage.ts'

function memory() {
  const values = new Map<string,string>()
  return createStorage(()=>({
    removeItem:(key:string)=>values.delete(key),
    getItem:(key:string)=>values.get(key) ?? null,
    setItem:(key:string,value:string)=>values.set(key,value),
  } as unknown as Storage))
}

const job = {...initial, project:'Test print', material:'custom',customMaterial:'Nylon CF',
  price:110,grams:200,printer:'Bambu Lab X1 Carbon',hours:3,watts:135,electricity:1}

test('every export saves an independent snapshot with the selected currency and format',()=>{
  const storage = memory()
  const history = createHistoryStore(storage)
  const draft = {...job}
  history.add(draft,'PLN','docx')
  draft.project = 'Edited'
  history.add(draft,'EUR','xlsx')
  history.add(draft,'USD','pdf')
  const entries = createHistoryStore(storage).read()
  assert.deepEqual(entries.map(row=>row.format),['pdf','xlsx','docx'])
  assert.deepEqual(entries[2].job,job)
  assert.equal(entries[2].currency,'PLN')
  assert.equal(calculate(entries[2].job,entries[2].currency).final,22.41)
  assert.equal(history.remove(entries[1].savedAt)?.length,2)
  assert.deepEqual(history.read().map(row=>row.format),['pdf','docx'])
})

test('custom material and printer names are exported verbatim with manual watts',()=>{
  const rows = exportRows(job,'PLN')
  assert.equal(rows.find(row=>row.label==='material')?.value,'Nylon CF')
  assert.equal(rows.find(row=>row.label==='printer')?.value,job.printer)
  assert.equal(rows.find(row=>row.label==='watts')?.value,135)
  assert.equal(exportRows({...job,material:'ABS'},'PLN').find(row=>row.label==='material')?.value,'ABS')
})

test('blocked storage and malformed records do not prevent using valid calculations',()=>{
  const blocked = createHistoryStore(createStorage(()=>{throw Error('disabled')}))
  assert.equal(blocked.add(job,'USD','pdf'),null)
  assert.deepEqual(blocked.read(),[])
  const storage = memory()
  const entry = {job,currency:'EUR',format:'pdf',savedAt:1}
  storage.write('history-v1',[null,entry,{...entry,currency:'BAD'},{...entry,job:{...job,grams:-3}}])
  assert.deepEqual(createHistoryStore(storage).read(),[entry])
})

test('older calculations keep markup and new margin selections survive history',()=>{
  const storage=memory()
  const {margin,useMargin,...legacy}={...job,markup:15}
  storage.write('history-v1',[{job:legacy,currency:'EUR',format:'pdf',savedAt:1}])
  const history=createHistoryStore(storage)
  assert.deepEqual(history.read()[0].job,{...legacy,margin:0,useMargin:false})
  history.add({...job,useMargin:true,margin:20},'EUR','docx')
  assert.equal(history.read()[0].job.useMargin,true)
  assert.equal(history.read()[0].job.margin,20)
})

test('legacy printer names remain intact and model selections survive exports and history',()=>{
  const storage=memory()
  const {printerModel,...legacy}=job
  storage.write('history-v1',[{job:legacy,currency:'EUR',format:'pdf',savedAt:1}])
  const history=createHistoryStore(storage)
  assert.deepEqual(history.read()[0].job,job)
  for(const [printer,model] of [['Bambu Lab','X1 Carbon'],['My workshop','Prototype 2']]){
    const next={...job,brand:'Prusament',printer,printerModel:model}
    history.add(next,'EUR','xlsx')
    const saved=history.read()[0].job
    assert.deepEqual(saved,next)
    const rows=exportRows(saved,'EUR')
    assert.equal(rows.find(row=>row.label==='printer')?.value,printer+' '+model)
    assert.equal(rows.find(row=>row.label==='brand')?.value,'Prusament')
    assert.deepEqual(calculate(saved,'EUR'),calculate(job,'EUR'))
  }
})

test('history migrates legacy business costs and restores disabled values without charging them',()=>{
  const storage=memory()
  const {workEnabled,hourlyEnabled,wearEnabled,packagingEnabled,pricingEnabled,...legacy}={
    ...job,work:60,hourly:10,wear:2,packaging:1,markup:25,
  }
  storage.write('history-v1',[{job:legacy,currency:'EUR',format:'pdf',savedAt:1}])
  const history=createHistoryStore(storage)
  const previous=history.read()[0].job
  assert.equal(calculate(previous,'EUR').final,44.26)
  const modified={...previous,hourlyEnabled:false,wearEnabled:false,pricingEnabled:false}
  history.add(modified,'EUR','docx')
  const restored=history.read()[0].job
  assert.deepEqual(restored,modified)
  assert.equal(calculate(restored,'EUR').final,23.41)
})

test('clearing history only removes saved calculations and handles blocked storage',()=>{
  const storage=memory()
  storage.write('language','uk')
  const history=createHistoryStore(storage)
  history.add(job,'USD','pdf')
  history.add(job,'EUR','xlsx')
  assert.equal(history.clear(),true)
  assert.deepEqual(createHistoryStore(storage).read(),[])
  assert.equal(storage.read('language',(value):value is string=>typeof value==='string','en'),'uk')
  assert.equal(createHistoryStore(createStorage(()=>{throw Error('blocked')})).clear(),false)
})
