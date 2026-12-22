import { Matrix4 } from 'three'
import { SaxesParser } from 'saxes'
import type { Unit } from '../../domain/object.ts'
import { archive } from './archive.ts'
import { check, limits, type Source } from './limits.ts'

const units:Record<string,Unit>={micron:'micron',millimeter:'mm',centimeter:'cm',meter:'m',inch:'inch',foot:'foot'}
type Attributes=Record<string,string>
type Ref={id:number; transform:Matrix4}
type Resource={mesh?:{vertices:number[];indices:number[]}; children?:Ref[]; type:string}

function xml(bytes:Uint8Array,open:(name:string,attr:Attributes,parent:string)=>void) {
  const parser=new SaxesParser()
  const stack:string[]=[]
  parser.on('doctype',()=>{throw new Error('features')})
  parser.on('opentag',tag=>{
    check(stack.length<limits.depth,'complex')
    const name=tag.name.split(':').pop()!
    open(name,tag.attributes,stack.at(-1)??'')
    stack.push(name)
  })
  parser.on('closetag',()=>{stack.pop()})
  const decoder=new TextDecoder('utf-8',{fatal:true})
  for(let i=0;i<bytes.length;i+=65536) parser.write(decoder.decode(bytes.subarray(i,i+65536),{stream:true}))
  parser.write(decoder.decode()).close()
}

function number(value:string) {
  check(typeof value==='string' && value.length<=80 && /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(value.trim()) && Number.isFinite(+value))
  return +value
}
function integer(value:string,min=0) {
  const n=number(value)
  check(Number.isSafeInteger(n) && n>=min)
  return n
}
function reference(a:Attributes):Ref {
  check(!Object.keys(a).some(k=>k==='path'||k.endsWith(':path')),'features')
  const transform=new Matrix4()
  if(a.transform!==undefined) {
    check(a.transform.length<=1024)
    const v=a.transform.trim().split(/\s+/).map(number)
    check(v.length===12)
    transform.fromArray([v[0],v[1],v[2],0,v[3],v[4],v[5],0,v[6],v[7],v[8],0,v[9],v[10],v[11],1])
    check(Number.isFinite(transform.determinant()) && transform.determinant()!==0)
  }
  return {id:integer(a.objectid,1),transform}
}

// Geometry-only 3MF reader: ThreeMFLoader needs DOMParser, unpacks the
// complete archive and cannot run in a dedicated worker.
export function load3mf(buffer:ArrayBuffer):Source {
  const files=archive(buffer)
  const warnings=new Set<string>()
  const models=[...files.keys()].filter(name=>name.endsWith('.model'))
  check(models.length>0)
  check(models.length===1,'features')
  const relations=files.get('_rels/.rels')
  let target:string|undefined
  if(relations) xml(relations(),(name,a)=>{
    if(name==='Relationship' && a.Type?.endsWith('/3dmodel')){
      check(!target && a.TargetMode!=='External','features')
      target=decodeURIComponent(a.Target).replace(/^\//,'').toLowerCase()
    }
  })
  if(target) check(target===models[0])
  else warnings.add('package')
  const resources=new Map<number,Resource>()
  const build:Ref[]=[]
  let current:Resource|undefined, unit:Unit='mm', assumed=true
  let vertices=0, triangles=0, refs=0, model=false, hasBuild=false, hasResources=false
  xml(files.get(models[0])!(),(name,a,parent)=>{
    if(!parent) check(name==='model')
    switch(name){
      case 'model':
        check(!parent && !model)
        model=true
        check(!a.requiredextensions?.trim(),'features')
        if(a.unit!==undefined){
          check(Object.hasOwn(units,a.unit),'unitError')
          unit=units[a.unit]
          assumed=false
        }
        if(a.recommendedextensions) warnings.add('extensions')
        break
      case 'resources':check(parent==='model' && !hasResources);hasResources=true;break
      case 'build':check(parent==='model' && !hasBuild);hasBuild=true;break
      case 'object': {
        check(parent==='resources')
        const id=integer(a.id,1)
        check(!resources.has(id))
        check(resources.size<limits.nodes,'complex')
        current={type:a.type??'model'}
        resources.set(id,current)
        if(a.pid) warnings.add('appearance')
        break
      }
      case 'mesh':
      case 'components':
        check(parent==='object' && current && !current.mesh && !current.children)
        if(name==='mesh') current.mesh={vertices:[],indices:[]}
        else current.children=[]
        break
      case 'vertices':case 'triangles':check(parent==='mesh');break
      case 'vertex':
        check(parent==='vertices' && current?.mesh)
        check(++vertices<=limits.vertices,'complex')
        current.mesh.vertices.push(number(a.x),number(a.y),number(a.z))
        break
      case 'triangle':
        check(parent==='triangles' && current?.mesh)
        check(++triangles<=limits.triangles,'complex')
        if(a.pid || a.p1) warnings.add('appearance')
        for(const key of ['v1','v2','v3']){
          const i=integer(a[key])
          check(i<current.mesh.vertices.length/3)
          current.mesh.indices.push(i)
        }
        break
      case 'component':
        check(parent==='components' && current?.children)
        check(++refs<=limits.nodes,'complex')
        current.children.push(reference(a))
        break
      case 'item':
        check(parent==='build')
        check(++refs<=limits.nodes,'complex')
        if(a.printable==='0'||a.printable==='false') warnings.add('skipped')
        else {
          check(a.printable===undefined||a.printable==='1'||a.printable==='true')
          build.push(reference(a))
        }
        break
      case 'metadata':case 'metadatagroup':break
      case 'basematerials':case 'base':warnings.add('appearance');break
      default:
        check(!['mesh','object','components','vertices','triangles','build'].includes(parent),'features')
        warnings.add('extensions')
    }
  })
  check(model && hasBuild && hasResources && build.length,'empty')
  const meshes:Source['meshes']=[]
  let instances=0, totalTriangles=0, totalVertices=0
  const active=new Set<number>()
  function visit(ref:Ref,parent:Matrix4) {
    check(++instances<=limits.nodes && active.size<limits.depth,'complex')
    const resource=resources.get(ref.id)
    check(resource && !active.has(ref.id))
    check(resource.type==='model'||resource.type==='solidsupport','features')
    const world=parent.clone().multiply(ref.transform)
    if(resource.mesh) {
      const {vertices,indices}=resource.mesh
      check(indices.length>0,'empty')
      totalTriangles+=indices.length/3
      totalVertices+=vertices.length/3
      check(meshes.length<limits.meshes && totalTriangles<=limits.triangles && totalVertices<=limits.vertices,'complex')
      meshes.push({vertices,indices,matrix:world.elements})
    } else {
      check(resource.children?.length)
      active.add(ref.id)
      for(const child of resource.children) visit(child,world)
      active.delete(ref.id)
    }
  }
  for(const item of build) visit(item,new Matrix4())
  return {unit,assumed,objects:build.length,meshes,warnings:[...warnings]}
}
