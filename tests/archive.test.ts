import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { initial } from '../src/domain/cost.ts'
import { historyArchive } from '../src/reports/archive.ts'
import type { Entry } from '../src/lib/history.ts'

const entries:Entry[] = (['pdf','docx','xlsx','pdf'] as const).map((format,index)=>({
  job:{...initial,project:'../Корпус / ギア',grams:index,workEnabled:false,work:5},
  format,currency:index%2?'JPY':'PLN',savedAt:100-index,
}))

test('ZIP preserves snapshots, duplicate names, ordering, currencies and formats',async()=>{
  const progress:number[]=[]
  const zip=await historyArchive(entries,async entry=>new Blob([String(entry.savedAt)]),n=>progress.push(n))
  assert.equal(zip.type,'application/zip')
  const files=unzipSync(new Uint8Array(await zip.arrayBuffer()))
  assert.deepEqual(JSON.parse(strFromU8(files['history.json'])),entries)
  assert.equal(Object.keys(files).length,entries.length+1)
  entries.forEach(({format,savedAt},i)=>{
    const name=Object.keys(files).find(key=>key.startsWith('000'+(i+1)))!
    assert.ok(name.endsWith('.'+format))
    assert.ok(name.includes('ギア'))
    assert.doesNotMatch(name,/[\\/]/)
    assert.equal(strFromU8(files[name]),String(savedAt))
  })
  assert.deepEqual(progress,[1,2,3,4])
})

test('failed reports stop the download instead of producing an incomplete ZIP',async()=>{
  const progress:number[]=[]
  await assert.rejects(historyArchive(entries,async entry=>{
    if(entry.format==='docx') throw Error('export error')
    return new Blob(['ok'])
  },n=>progress.push(n)),/export error/)
  assert.deepEqual(progress,[1])
})
