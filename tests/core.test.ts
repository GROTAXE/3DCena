import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculate, exportRows, initial, currencies } from '../src/domain/cost.ts'
import { filament } from '../src/domain/filament.ts'
import { createStorage } from '../src/lib/storage.ts'

const sample = {
  ...initial, project:'Gear housing v2', material:'PLA', price:18, grams:120, waste:10,
  printer:'My printer', automatic:true, powerProfile:'FDM (0.4 mm)' as const, hours:2, minutes:40, electricity:0.3,
  work:10, hourly:25, wear:0.2, packaging:0.3, markup:30, taxed:true, tax:20,
}

test('a fresh estimate has no example data or charged items', () => {
  for (const value of Object.values(initial)) {
    if (typeof value === 'number') assert.equal(value,0)
    if (typeof value === 'string') assert.equal(value,'')
  }
  assert.equal(calculate(initial,'EUR').final,0)
  assert.equal(calculate({...initial,hours:1,electricity:1},'EUR').total,0)
})

test('line items add up to the sample quote with markup then tax', () => {
  const quote = calculate(sample, 'EUR')
  assert.deepEqual(quote.items.map(i => i.value), [2.38, 0.1, 4.17, 0.2, 0.3])
  assert.deepEqual([quote.total, quote.before, quote.tax, quote.final], [7.15, 9.3, 1.86, 11.16])
  assert.equal(exportRows(sample, 'EUR').at(-1)?.value, quote.final)
})

test('manual power, tax disabled, no markup', () => {
  const quote = calculate({...sample, automatic:false, watts:500, taxed:false, markup:0}, 'USD')
  assert.equal(quote.items[1].value, 0.4)
  assert.equal(quote.tax, 0)
  assert.equal(quote.final, quote.total)
})

test('unit selection does not convert values, yen uses whole amounts', () => {
  for (const currency of Object.keys(currencies) as Array<keyof typeof currencies>) {
    assert.equal(calculate(sample,currency).final,currency === 'JPY' ? 10 : 11.16)
  }
  assert.equal(calculate({...sample, packaging:1.005},'GBP').items.at(-1)?.value,1.01)
})

test('weight by length and by occupied box volume agree', () => {
  const specs = {density:1.24,diameter:1.75}
  const box = filament({...specs,mode:'size',width:100,depth:60,height:40,fill:25})
  assert.equal(box.grams,74.4)
  const spool = filament({...specs,mode:'length',length:box.meters})
  assert.ok(Math.abs(spool.grams-box.grams)<1e-8)
  assert.ok(Math.abs(filament({...specs,mode:'length',length:1}).grams-2.9825)<0.001)
})

test('rejects invalid numbers and out-of-range fill', () => {
  for (const grams of [-1, Infinity, NaN, Number.MAX_VALUE]) {
    assert.throws(() => calculate({...sample,grams}, 'PLN'), RangeError)
  }
  assert.throws(() => filament({mode:'length', length:20,diameter:0,density:1.24}), RangeError)
  assert.throws(() => filament({mode:'size',width:1,depth:1,height:1,fill:101,diameter:1,density:1}),RangeError)
})

test('storage handles blocked access, corrupt JSON and wrong types', () => {
  const isString = (v:unknown): v is string => typeof v === 'string'
  const blocked = createStorage(() => { throw Error('blocked') })
  assert.equal(blocked.read('key',isString,'fallback'),'fallback')
  assert.equal(blocked.write('key',1),false)
  assert.equal(blocked.remove('key'),false)
  const map = new Map<string,string>()
  const storage = createStorage(() => ({
    getItem: (key:string) => map.get(key) ?? null,
    setItem: (key:string,value:string) => map.set(key,value),
    removeItem: (key:string) => map.delete(key),
  } as unknown as Storage))
  map.set('3dcena:key','{bad')
  assert.equal(storage.read('key',isString,'fallback'),'fallback')
  storage.write('key',22)
  assert.equal(storage.read('key',isString,'fallback'),'fallback')
  storage.write('key','ok')
  assert.equal(storage.read('key',isString,'fallback'),'ok')
  assert.equal(storage.remove('key'),true)
  assert.equal(map.size,0)
})

test('margin is a fraction of the selling price, not of cost',()=>{
  const job = {...initial,wear:80,markup:20,margin:20,taxed:true,tax:20}
  assert.equal(calculate(job,'EUR').before,96)
  assert.equal(calculate({...job,useMargin:true},'EUR').final,120)
  assert.throws(()=>calculate({...job,useMargin:true,margin:100},'USD'))
})
