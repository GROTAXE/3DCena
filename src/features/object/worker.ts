import { load } from './load.ts'
import { analyze } from './geometry.ts'
import type { Model } from '../../domain/object.ts'

self.onmessage=({data}:{data:{name:string;buffer:ArrayBuffer}})=>{
  try {
    const {name,buffer}=data
    const {format,source}=load(name,buffer)
    postMessage({stage:'analyzing'})
    const model:Model={name,size:buffer.byteLength,unit:source.unit,assumed:source.assumed,format,...analyze(source)}
    postMessage({model},{transfer:[model.positions.buffer]})
  } catch(error) {
    postMessage({error:error instanceof Error?error.message:'malformed'})
  }
}
