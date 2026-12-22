import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { check,limits,type Source } from './limits.ts'

export function loadStl(buffer:ArrayBuffer):Source {
  const view=new DataView(buffer)
  const count=buffer.byteLength>=84 ? view.getUint32(80,true) : 0
  const base={unit:'mm',assumed:true,warnings:[]} as const
  if (84+50*count===buffer.byteLength) {
    check(count>0,'empty')
    check(count<=limits.triangles,'complex')
    const geometry=new STLLoader().parse(buffer)
    const vertices=geometry.getAttribute('position').array
    geometry.dispose()
    return {...base,objects:1,meshes:[{vertices}],warnings:geometry.hasAttribute('color')?['appearance']:[]}
  }
  // Strict text grammar prevents the permissive binary fallback from allocating
  // a buffer based on arbitrary bytes 80–83, and rejects incomplete facets.
  const text=new TextDecoder('utf-8',{fatal:true}).decode(buffer)
  check(!text.includes('\0'))
  // Names can include reserved words, so consume each solid header/footer as a line.
  const tokens=text.matchAll(/^[ \t]*((?:end)?solid)\b[^\r\n]*|\S+/gim)
  function next(){
    const match=tokens.next().value
    return (match?.[1]??match?.[0])?.toLowerCase()
  }
  function vector(out?:number[]) {
    for(let i=0;i<3;i++) {
      const token=next()
      check(token && token.length<=80 && /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/.test(token) && Number.isFinite(+token))
      out?.push(+token)
    }
  }
  const meshes:Source['meshes']=[]
  let token=next(), triangles=0
  while(token) {
    check(token==='solid')
    check(meshes.length<limits.meshes,'complex')
    const vertices:number[]=[]
    token=next()
    while(token==='facet') {
      check(++triangles<=limits.triangles,'complex')
      check(next()==='normal')
      vector()
      check(next()==='outer' && next()==='loop')
      for(let i=0;i<3;i++) {check(next()==='vertex');vector(vertices)}
      check(next()==='endloop' && next()==='endfacet')
      token=next()
    }
    check(token==='endsolid' && vertices.length>0)
    meshes.push({vertices})
    token=next()
  }
  check(meshes.length,'empty')
  return {...base,objects:meshes.length,meshes,warnings:[]}
}
