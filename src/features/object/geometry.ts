import { millimeters, type Analysis } from '../../domain/object.ts'
import { check, limits, type MeshSource, type Source } from './limits.ts'

type Bounds = {lo:number[]; hi:number[]}
function bounds():Bounds {return {lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]}}
function include(box:Bounds,v:Float64Array,start:number) {
  for(let i=0;i<3;i++) {
    box.lo[i]=Math.min(box.lo[i],v[start+i])
    box.hi[i]=Math.max(box.hi[i],v[start+i])
  }
}

function triangleCount(mesh:MeshSource) {
  const count=(mesh.indices?.length??mesh.vertices.length/3)/3
  check(count>0 && Number.isInteger(count) && mesh.vertices.length%3===0)
  return count
}

// Resolve indexed and non-indexed triangles into build space. Apply scale once,
// including translations. A mirrored shell is accounted for when summing below.
function transform(source:Source, count:number, box:Bounds) {
  const scale=millimeters[source.unit]
  const points=new Float64Array(count*9)
  let cursor=0
  for(const {vertices,indices,matrix:m} of source.meshes) {
    const n=indices?.length??vertices.length/3
    for(let i=0;i<n;i++) {
      const offset=3*(indices?indices[i]:i)
      const x=vertices[offset],y=vertices[offset+1],z=vertices[offset+2]
      for(let j=0;j<3;j++){
        const value=(m?m[j]*x+m[j+4]*y+m[j+8]*z+m[j+12]:vertices[offset+j])*scale
        check(Number.isFinite(value) && Math.abs(value)<=1e12,'coordinates')
        points[cursor+j]=value
      }
      include(box,points,cursor)
      cursor+=3
    }
  }
  return points
}

// Match coincident vertices within each mesh, not across build items. Exact
// matching errs on the side of flagging cracks instead of welding them shut.
function topology(v:Float64Array,start:number,end:number,issues:Set<string>,shells:Bounds[]) {
  const ids=new Map<string,number>()
  const edges=new Map<number,number>()
  const parent=new Int32Array(end-start)
  const stride=3*(end-start)
  function vertex(j:number){
    const key=v[j]+','+v[j+1]+','+v[j+2]
    let id=ids.get(key)
    if(id===undefined) {id=ids.size;ids.set(key,id)}
    return id
  }
  function root(i:number) {
    while(parent[i]!==i) {
      parent[i]=parent[parent[i]]
      i=parent[i]
    }
    return i
  }
  function edge(a:number,b:number,face:number) {
    const key=Math.min(a,b)*stride+Math.max(a,b)
    const previous=edges.get(key)
    if(previous===undefined) edges.set(key,a<b?face+1:-face-1)
    else if(previous===0) issues.add('nonManifold')
    else {
      if((previous>0)===(a<b)) issues.add('winding')
      parent[root(face)]=root(Math.abs(previous)-1)
      edges.set(key,0)
    }
  }
  for(let i=0;i<parent.length;i++) {
    parent[i]=i
    const j=9*(start+i)
    const a=vertex(j),b=vertex(j+3),c=vertex(j+6)
    const u=v[j+3]-v[j],w=v[j+4]-v[j+1],x=v[j+5]-v[j+2]
    const y=v[j+6]-v[j],z=v[j+7]-v[j+1],h=v[j+8]-v[j+2]
    if(a===b||b===c||a===c||Math.hypot(w*h-x*z,x*y-u*h,u*z-w*y)===0) issues.add('degenerate')
    edge(a,b,i);edge(b,c,i);edge(c,a,i)
  }
  for(const face of edges.values()) if(face!==0) {issues.add('openMesh');break}
  if(issues.size) return 0
  const parts=new Map<number,{box:Bounds;sum:number; origin:number}>()
  for(let i=0;i<parent.length;i++) {
    const id=root(i), j=9*(start+i)
    let part=parts.get(id)
    if(!part) {
      if(shells.length>=limits.meshes) {issues.add('manyShells');return 0}
      part={box:bounds(),sum:0,origin:j}
      parts.set(id,part)
      shells.push(part.box)
    }
    for(let n=0;n<9;n+=3) include(part.box,v,j+n)
    // Translate to a local origin to minimize cancellation far from (0,0,0).
    const p=part.origin
    const ax=v[j]-v[p],ay=v[j+1]-v[p+1],az=v[j+2]-v[p+2]
    const bx=v[j+3]-v[p],by=v[j+4]-v[p+1],bz=v[j+5]-v[p+2]
    const cx=v[j+6]-v[p],cy=v[j+7]-v[p+1],cz=v[j+8]-v[p+2]
    part.sum+=ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx)
  }
  let volume=0
  for(const {sum,box} of parts.values()) {
    // Absolute value only after summing all signed tetrahedra in a closed shell.
    const solid=Math.abs(sum)/6
    const envelope=box.hi.reduce((n,high,i)=>n*(high-box.lo[i]),1)
    if(!Number.isFinite(solid)||solid<=envelope*1e-12||solid>envelope*(1+1e-9)) issues.add('ambiguous')
    volume+=solid
  }
  return volume
}

export function analyze(source:Source) {
  const {meshes,objects}=source
  check(meshes.length>0,'empty')
  const triangles=meshes.reduce((n,m)=>n+triangleCount(m),0)
  const vertices=meshes.reduce((n,m)=>n+m.vertices.length/3,0)
  check(meshes.length<=limits.meshes && triangles<=limits.triangles && vertices<=limits.vertices,'complex')
  const box=bounds()
  const points=transform(source,triangles,box)
  const [width,depth,height]=box.hi.map((n,i)=>n-box.lo[i])
  const issues=new Set<string>()
  const shells:Bounds[]=[]
  let start=0,volume=0
  for(const mesh of meshes){
    const end=start+triangleCount(mesh)
    volume+=topology(points,start,end,issues,shells)
    start=end
  }
  // Disjoint boxes guarantee disjoint solids. Intersecting boxes may represent
  // nesting, contact or overlap. Decline to infer a Boolean union.
  for(let i=0;i<shells.length;i++) for(let j=0;j<i;j++){
    const a=shells[i],b=shells[j]
    if(a.lo.every((x,k)=>x<b.hi[k] && b.lo[k]<a.hi[k])) issues.add('overlap')
  }
  const analysis:Analysis={
    width,depth,height,boxVolume:width*depth*height/1000,
    meshVolume:issues.size?null:volume/1000,
    reliability:issues.size?'unavailable':'valid',
    objects,meshes:meshes.length,triangles,vertices,
    warnings:[...source.warnings,...issues,...(shells.length>1?['disconnected']:[])],
  }
  const center=box.hi.map((n,i)=>(n+box.lo[i])/2)
  const span=Math.max(width,depth,height)||1
  const positions=new Float32Array(points.length)
  for(let i=0;i<points.length;i++) positions[i]=(points[i]-center[i%3])/span
  return {analysis,positions}
}
