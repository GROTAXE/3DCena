import { boxVolume, filledVolume } from './filament.ts'
import { millimeters, type Model, type ObjectSession, type SizeInput, type Unit, type Dimensions } from './object.ts'
import { materials } from './materials.ts'
import type { Estimate } from './cost.ts'

export function estimate(input:SizeInput) {
  const {price,density,fill,waste,width,depth,height,method}=input
  const source=method==='mesh'?input.meshVolume:boxVolume(input)
  if(source===null || fill>100 || ![price,density,fill,waste,width,depth,height,source].every(n=>Number.isFinite(n)&&n>=0))
    throw new RangeError('Invalid estimate')
  const effective=filledVolume(source,fill)
  const base=effective*density
  const reserve=base*waste/100
  const grams=base+reserve
  const kg=grams/1000
  if(!Number.isFinite(kg*price)) throw new RangeError('Invalid cost')
  return {source,effective,base,reserve,grams,kg,cost:kg*price}
}

export function dimensions(model:Model,unit:Unit) {
  // 3MF is normalized by the worker. STL analysis is stored at its assumed
  // scale; changing the unit rescales lengths linearly and volumes cubically.
  const scale=millimeters[unit]/millimeters[model.unit]
  const {width,depth,height,meshVolume}=model.analysis
  return {width:width*scale,depth:depth*scale,height:height*scale,
    meshVolume:meshVolume===null?null:meshVolume*scale**3}
}

export function startSession(model:Model,job:Estimate):ObjectSession {
  const {unit}=model
  const material=job.material || 'PLA'
  const {brand,customMaterial,waste}=job
  return {model,unit,input:{
    ...dimensions(model,unit),project:model.name.replace(/\.[^.]+$/,'').slice(0,100),
    material,brand,customMaterial,waste,fill:100,
    price:job.material || job.price ? job.price : materials[material].price??0,
    density:materials[material]?.density??0,
    method:model.analysis.meshVolume===null?'box':'mesh',
  }}
}

export function editSize(input:SizeInput, patch:Partial<SizeInput>):SizeInput {
  const changed=(['width','depth','height'] as (keyof Dimensions)[])
    .some(key=>patch[key]!==undefined && patch[key]!==input[key])
  return changed ? {...input,...patch,meshVolume:null,method:'box'} : {...input,...patch}
}

export function calculationPatch(input:SizeInput):Partial<Estimate> {
  const {project,brand,material,customMaterial,price,waste}=input
  // Calculator applies reserve to the base weight. Never transfer gross grams.
  return {material,customMaterial,price,waste,grams:estimate(input).base,
    ...(project.trim()?{project}:{}),...(brand.trim()?{brand}:{})}
}

export function overwrites(job:Estimate, patch:Partial<Estimate>) {
  return (Object.keys(patch) as (keyof Estimate)[]).some(k=>!!job[k] && patch[k]!==job[k])
}
