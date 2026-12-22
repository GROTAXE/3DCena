export const millimeters = {micron:0.001, mm:1, cm:10, m:1000, inch:25.4, foot:304.8}
export type Unit = keyof typeof millimeters
export type Format = 'stl' | '3mf'
export type Method = 'box' | 'mesh'
export type Dimensions = {width:number; depth:number; height:number}
export type Analysis = Dimensions & {
  boxVolume:number; meshVolume:number|null
  reliability:'valid'|'unavailable'
  objects:number; meshes:number; triangles:number; vertices:number
  warnings:string[]
}
export type Model = {
  name:string; size:number; format:Format; unit:Unit; assumed:boolean
  analysis:Analysis
  // Centered rendering data, never included in a calculation or history record.
  positions:Float32Array
}
export type SizeInput = Dimensions & {
  project:string; material:string; customMaterial:string; brand:string
  price:number; density:number; fill:number; waste:number
  meshVolume:number|null; method:Method
}
export type ObjectSession = {model:Model; unit:Unit; input:SizeInput}
