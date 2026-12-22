import type { Unit } from '../../domain/object.ts'

export const limits = {
  file:24*1024*1024, expanded:64*1024*1024, entries:512,
  meshes:256, triangles:300_000, vertices:900_000, nodes:10_000,
  depth:48, timeout:45_000,
}

export type MeshSource = {
  vertices:ArrayLike<number>; indices?:ArrayLike<number>
  // Column-major 4x4 transformation into the build coordinate system.
  matrix?:readonly number[]
}
export type Source = {
  meshes:MeshSource[]; objects:number; warnings:string[]
  unit:Unit; assumed:boolean
}

export function check(condition:unknown, code='malformed'): asserts condition {
  if (!condition) throw new Error(code)
}

export function validateFile(name:string,size:number): "stl"|"3mf" {
  check(size>0,'empty')
  check(size<=limits.file,'fileLimit')
  const format=name.split('.').pop()?.toLowerCase()
  check(format==='stl'||format==='3mf','unsupported')
  return format
}
