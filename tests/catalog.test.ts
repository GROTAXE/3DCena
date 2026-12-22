import {test} from 'node:test'
import assert from 'node:assert/strict'
import {filamentBrands,modelsFor,printerBrands} from '../src/domain/catalog.ts'

test('catalog entries are distinct and model options belong to the chosen brand',()=>{
  assert.equal(new Set(filamentBrands).size,filamentBrands.length)
  for(const brand of printerBrands){
    const choices=modelsFor(brand)
    assert.ok(choices.length>0)
    assert.equal(new Set(choices).size,choices.length)
    assert.ok(choices.every(model=>model.trim() && model!=='custom'))
  }
  assert.ok(modelsFor('Bambu Lab').includes('P1S'))
  assert.ok(!modelsFor('Prusa').includes('P1S'))
  assert.ok(modelsFor('Prusa').includes('MK4S'))
  assert.deepEqual(modelsFor(''),[])
  assert.deepEqual(modelsFor('constructor'),[])
})
