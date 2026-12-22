import { validateFile } from './limits.ts'
import { load3mf } from './threeMF.ts'
import { loadStl } from './stl.ts'

export function load(name:string,buffer:ArrayBuffer) {
  const format=validateFile(name,buffer.byteLength)
  return {format,source:format==='stl'?loadStl(buffer):load3mf(buffer)}
}
