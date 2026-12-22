import {test} from 'node:test'
import assert from 'node:assert/strict'
import {zipSync,strToU8} from 'fflate'
import {analyze} from '../src/features/object/geometry.ts'
import {limits,validateFile,type Source} from '../src/features/object/limits.ts'
import {load} from '../src/features/object/load.ts'

const vertices=[0,0,0, 10,0,0, 0,10,0, 0,0,10]
const indices=[0,2,1, 0,1,3, 0,3,2, 1,2,3]
const mesh={vertices,indices}
const source:Source={meshes:[mesh],objects:1,unit:'mm',assumed:true,warnings:[]}
const soup=indices.flatMap(i=>vertices.slice(3*i,3*i+3))
const data=(s:string)=>new TextEncoder().encode(s).buffer
const ascii='solid tetra\n'+Array.from({length:4},(_,i)=>
  'facet normal 0 0 0\nouter loop\n'+[0,1,2].map(j=>'vertex '+soup.slice(9*i+3*j,9*i+3*j+3).join(' ')).join('\n')+'\nendloop\nendfacet\n').join('')+'endsolid tetra'
const xmlMesh='<mesh><vertices>'+Array.from({length:4},(_,i)=>'<vertex x="'+vertices[3*i]+'" y="'+vertices[3*i+1]+'" z="'+vertices[3*i+2]+'"/>').join('')+
  '</vertices><triangles>'+Array.from({length:4},(_,i)=>'<triangle v1="'+indices[3*i]+'" v2="'+indices[3*i+1]+'" v3="'+indices[3*i+2]+'"/>').join('')+'</triangles></mesh>'
function pkg(unit='',build='<item objectid="1"/>',extra='') {
  return new Uint8Array(zipSync({
    '_rels/.rels':strToU8('<Relationships><Relationship Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"/></Relationships>'),
    '3D/3dmodel.model':strToU8('<model '+unit+'><resources><object id="1">'+xmlMesh+'</object>'+extra+'</resources><build>'+build+'</build></model>'),
  })).buffer
}
test('ASCII and binary STL, indexed and non-indexed tetrahedra',()=>{
  const binary=new ArrayBuffer(84+50*4)
  const view=new DataView(binary)
  view.setUint32(80,4,true)
  soup.forEach((v,i)=>view.setFloat32(96+Math.floor(i/9)*50+i%9*4,v,true))
  for(const input of [source,load('a.STL',binary).source,load('b.stl',data(ascii)).source]){
    const {analysis:a}=analyze(input)
    assert.equal(a.boxVolume,1)
    assert.equal(a.triangles,4)
    assert.ok(Math.abs(a.meshVolume!-1/6)<1e-9)
  }
})
test('3MF units, component translation, mirrored scale and independent build instances',()=>{
  const {source:s}=load('a.3mf',pkg('unit="centimeter"',
    '<item objectid="1"/><item objectid="2" transform="-2 0 0 0 1 0 0 0 1 60 0 0"/>',
    '<object id="2"><components><component objectid="1" transform="1 0 0 0 1 0 0 0 1 5 0 0"/></components></object>'))
  const a=analyze(s).analysis
  assert.deepEqual([a.objects,a.meshes,a.width,a.height,a.depth],[2,2,500,100,100])
  assert.equal(a.meshVolume,500)
  assert.ok(a.warnings.includes('disconnected'))
  const standard=load('default.3mf',pkg()).source
  assert.equal(standard.assumed,true)
  assert.equal(analyze(standard).analysis.width,10)
})
test('open, degenerate, inconsistently wound, non-manifold and overlapping shells have no solid estimate',()=>{
  for(const [name,faces] of Object.entries({
    openMesh:indices.slice(3),degenerate:[...indices,0,0,1],
    winding:[0,1,2,...indices.slice(3)], nonManifold:[...indices,0,2,1],
  })){
    const a=analyze({...source,meshes:[{vertices,indices:faces}]}).analysis
    assert.equal(a.meshVolume,null)
    assert.ok(a.warnings.includes(name))
  }
  const a=analyze({...source,meshes:[mesh,mesh]}).analysis
  assert.equal(a.meshVolume,null)
  assert.ok(a.warnings.includes('overlap'))
})
test('empty, malformed, cyclic, unsupported and excessive input fails safely',()=>{
  assert.throws(()=>validateFile('a.stl',limits.file+1),/fileLimit/)
  assert.throws(()=>load('x.obj',data(ascii)),/unsupported/)
  assert.throws(()=>load('x.stl',new ArrayBuffer(0)),/empty/)
  assert.throws(()=>load('x.stl',data(ascii.replace('endfacet',''))))
  assert.throws(()=>load('x.3mf',data(ascii)))
  assert.throws(()=>load('x.3mf',pkg('unit="yard"')))
  assert.throws(()=>load('x.3mf',pkg('','<item objectid="2"/>','<object id="2"><components><component objectid="2"/></components></object>')))
  assert.throws(()=>analyze({...source,meshes:[{vertices:[NaN,...soup.slice(1)]}]}),/coordinates/)
  const invalid=pkg()
  const header=new DataView(invalid)
  const central=header.getUint32(invalid.byteLength-6,true)
  header.setUint32(central+24,limits.expanded+1,true)
  assert.throws(()=>load('x.3mf',invalid),/archiveLimit/)
})

import {dimensions,estimate,startSession,editSize,calculationPatch,overwrites} from '../src/domain/objectEstimation.ts'
import {calculate,initial} from '../src/domain/cost.ts'
import {filament} from '../src/domain/filament.ts'
const model={name:'Bracket.stl',format:'stl' as const,size:123,unit:'mm' as const,assumed:true,...analyze(source)}
const input=startSession(model,initial).input
test('source units scale dimensions once and volume cubically',()=>{
  for(const [unit,ratio] of Object.entries({mm:1,cm:10,m:1000,inch:25.4})){
    const d=dimensions(model,unit as 'mm'|'cm'|'m'|'inch')
    assert.equal(d.width,ratio*10)
    assert.ok(Math.abs(d.meshVolume!-ratio**3/6)<1e-6)
  }
  assert.equal(model.analysis.width,10)
})
test('box and mesh, density, fill, reserve, price, zero and invalid inputs',()=>{
  assert.equal(input.method,'mesh')
  assert.equal(input.project,'Bracket')
  assert.equal(estimate(input).source,1/6)
  const size={...input,method:'box' as const,fill:50,density:2,waste:20,price:25}
  const a=estimate(size)
  assert.equal(a.base,filament({...size,mode:'size',diameter:1.75}).grams)
  assert.deepEqual(a,{source:1,effective:.5,base:1,reserve:.2,grams:1.2,kg:.0012,cost:.03})
  assert.equal(estimate({...size,fill:0}).grams,0)
  assert.equal(estimate({...size,price:0}).cost,0)
  for(const patch of [{fill:101},{density:NaN},{meshVolume:null},{price:-1},{waste:-1}])
    assert.throws(()=>estimate({...input,...patch}),RangeError)
})
test('editing dimensions invalidates the mesh link, material changes retain it',()=>{
  assert.equal(editSize(input,{price:33}).meshVolume,input.meshVolume)
  for(const key of ['width','height','depth']){
    const next=editSize(input,{[key]:20})
    assert.equal(next.meshVolume,null)
    assert.equal(next.method,'box')
    assert.equal(estimate(next).source,2)
  }
})
test('Object via Filament or directly preserves unrelated fields and applies waste once',()=>{
  const edited=editSize(input,{waste:10,density:1.2,meshVolume:100,price:20,brand:'Acme'})
  const patch=calculationPatch(edited)
  const job={...initial,hours:3,watts:110,note:'keep',project:'existing'}
  assert.equal(overwrites(job,patch),true)
  assert.equal(overwrites(initial,patch),false)
  const next={...job,...patch}
  assert.deepEqual([next.hours,next.watts,next.note,next.brand,next.grams,next.waste],[3,110,'keep','Acme',120,10])
  assert.equal(calculate(next,'EUR').items[0].value,2.64)
  assert.equal(estimate(edited).cost,2.64)
})

test('multi-solid ASCII names, 3MF units, rotation and non-uniform scale',()=>{
  const a=load('x.stl',data(ascii.replaceAll('tetra','Solid 1')+'\n'+ascii))
  assert.equal(a.source.meshes.length,2)
  assert.throws(()=>load('x.stl',data(ascii+'\ninvalid')))
  for(const [unit,scale] of Object.entries({micron:.001,millimeter:1,centimeter:10,inch:25.4,foot:304.8,meter:1000})){
    const {source}=load('x.3mf',pkg('unit="'+unit+'"','<item objectid="1" transform="0 2 0 -3 0 0 0 0 4 5 0 2"/>'))
    const {analysis}=analyze(source)
    const result=dimensions({...model,unit:source.unit,analysis,format:'3mf'},source.unit)
    assert.ok(Math.abs(result.width-30*scale)<1e-8)
    assert.equal(result.depth,20*scale)
    assert.equal(result.height,40*scale)
    assert.ok(Math.abs(result.meshVolume!-4*scale**3)<1e-5)
  }
})

test('unsupported references, archive corruption and over-budget geometry are rejected',()=>{
  assert.throws(()=>load('x.3mf',pkg('requiredextensions="p"')),/features/)
  assert.throws(()=>load('x.3mf',pkg('','<item objectid="1" path="other.model"/>')),/features/)
  assert.throws(()=>load('x.3mf',pkg('','<item objectid="1"/>'.repeat(limits.meshes+1))),/complex/)
  const invalid=pkg()
  const header=new DataView(invalid)
  const central=header.getUint32(invalid.byteLength-6,true)
  header.setUint32(central+24,1,true)
  assert.throws(()=>load('x.3mf',invalid),/archiveLimit/)
  assert.throws(()=>analyze({...source,meshes:[{vertices:{length:9*(limits.triangles+1)}}]}),/complex/)
})
