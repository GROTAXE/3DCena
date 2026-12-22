import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../src/domain/cost.ts'
import { makeReport, reportName } from '../src/reports/report.ts'

test('report keeps user text, price precision, numeric cells and effective power', () => {
  const job = {
    ...initial, project:'=Образец & печать', printer:'My printer', automatic:true, powerProfile:'FDM (0.6 mm)' as const,
    watts:222, electricity:0.3875, hours:2, tax:20, taxed:false,
  }
  const {rows} = makeReport(job,'EUR','en',key=>key)
  assert.equal(rows[0].raw,job.project)
  assert.equal(rows.find(r=>r.label==='autoWatts (W)')?.raw,150)
  assert.equal(rows.find(r=>r.label==='electricity (EUR/kWh)')?.raw,0.3875)
  assert.ok(!rows.some(r=>r.key==='taxPercent'||r.key==='tax'))
  assert.equal(rows.at(-1)?.raw,0.12)
  assert.match(rows.at(-1)!.text,/EUR\s0\.12/)
})

test('zero estimate can be exported in yen without fractional amounts', () => {
  const {rows} = makeReport(initial,'JPY','en',key=>key)
  assert.ok(rows.every(r=>r.text !== ''))
  assert.match(rows.at(-1)!.text,/^JPY\s0$/)
})

test('file names preserve Unicode, replace path separators and handle blank names', () => {
  assert.equal(reportName('Корпус / A','xlsx'),'3DCena - Корпус - A.xlsx')
  assert.equal(reportName('  ','pdf'),'3DCena.pdf')
})

test('entered dates are normalized and every line belongs to one report section', () => {
  const report = makeReport({...initial,project:'M3',date:'2026-12-21',note:'test',brand:'PLA',material:'custom'},'EUR','en',key=>key)
  assert.deepEqual(report.rows.slice(0,3).map(row=>row.text), ['M3','21.12.2026','test'])
  assert.deepEqual(report.sections.flatMap(section=>section.rows),report.rows)
  assert.equal(report.sections.length,4)
  assert.equal(report.sections.at(-1)?.rows.at(-1)?.final,true)
  assert.throws(()=>makeReport({...initial,date:'31.02.2026'},'EUR','en',key=>key),RangeError)
})

test('only active pricing mode appears in the report and raw weight remains numeric',()=>{
  const grams=26.498971560415587
  const report=makeReport({...initial,grams,price:20,waste:10,useMargin:true,margin:20,markup:5},'EUR','en',key=>key)
  const pricing=report.sections.at(-1)!.rows
  assert.deepEqual(pricing.map(row=>row.key),['margin','before','final'])
  assert.equal(pricing[0].raw,20)
  const weight=report.rows.find(row=>row.key==='grams')!
  assert.equal(weight.raw,grams)
  assert.equal(weight.text,'26.498972')
})

test('all 64 switch combinations agree across pricing, copied text and document sections',()=>{
  const flags=['workEnabled','hourlyEnabled','wearEnabled','packagingEnabled','pricingEnabled','taxed'] as const
  for(let mask=0;mask<64;mask++) {
    const job={...initial,grams:1000,price:20,work:30,hourly:12,wear:2,packaging:3,markup:25,tax:20}
    flags.forEach((name,index)=>job[name]=!!(mask & (1<<index)))
    const report=makeReport(job,'EUR','en',key=>key)
    const keys=report.rows.map(r=>r.key)
    const labor=job.workEnabled && job.hourlyEnabled
    const total=20+(labor?6:0)+(job.wearEnabled?2:0)+(job.packagingEnabled?3:0)
    const before=job.pricingEnabled?total*1.25:total
    for(const [key,on] of Object.entries({
      work:job.workEnabled,hourly:job.hourlyEnabled,labor,wear:job.wearEnabled,packaging:job.packagingEnabled,
      markup:job.pricingEnabled,margin:false,taxPercent:job.taxed,tax:job.taxed,before:job.taxed||job.pricingEnabled,
    })) assert.equal(keys.includes(key),on,key+' mask '+mask)
    assert.equal(report.rows.find(r=>r.key==='total')?.raw,total)
    assert.equal(report.rows.at(-1)?.raw,Math.round(before*(job.taxed?120:100))/100)
    assert.deepEqual(report.sections.flatMap(section=>section.rows),report.rows)
  }
  const disabled={...initial,price:80,grams:1000,useMargin:true,margin:20,pricingEnabled:false}
  const report=makeReport(disabled,'EUR','en',key=>key)
  assert.equal(report.rows.at(-1)?.raw,80)
  assert.ok(!report.rows.some(r=>r.key==='margin'))
})
