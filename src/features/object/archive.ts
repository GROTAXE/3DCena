import { Inflate } from 'fflate'
import { check, limits } from './limits.ts'

const decoder=new TextDecoder('utf-8',{fatal:true})
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for (let k=0;k<8;k++) i=(i>>>1)^((i&1)?0xedb88320:0)
  return i
})

// Preflight the central directory, then stream only the requested parts.
// Never allocate from an unchecked ZIP header or inflate all entries at once.
export function archive(buffer:ArrayBuffer) {
  const view=new DataView(buffer)
  const data=new Uint8Array(buffer)
  const u16=(at:number)=>view.getUint16(at,true)
  const u32=(at:number)=>view.getUint32(at,true)
  let end=data.length-22
  while(end>=Math.max(0,data.length-65557) && u32(end)!==0x06054b50) end--
  check(end>=0 && u32(end)===0x06054b50 && end+22+u16(end+20)===data.length)
  const count=u16(end+10)
  check(u32(end+4)===0 && count===u16(end+8) && count>0)
  check(count<=limits.entries,'archiveLimit')
  const start=u32(end+16)
  check(start+u32(end+12)===end)
  const entries=new Map<string,()=>Uint8Array>()
  let pos=start, total=0
  for(let i=0;i<count;i++) {
    check(pos+46<=end && u32(pos)===0x02014b50)
    const flags=u16(pos+8), method=u16(pos+10), expected=u32(pos+16)
    const compressed=u32(pos+20), size=u32(pos+24), len=u16(pos+28), local=u32(pos+42)
    check(!(flags&1) && (method===0 || method===8),'archiveFormat')
    total+=size
    check(total<=limits.expanded,'archiveLimit')
    const name=decoder.decode(data.subarray(pos+46,pos+46+len)).replace(/^\//,'').toLowerCase()
    check(name && !entries.has(name) && !name.split('/').includes('..'))
    check(local+30<=start && u32(local)===0x04034b50 && u16(local+8)===method)
    const offset=local+30+u16(local+26)+u16(local+28)
    check(offset+compressed<=start)
    entries.set(name,()=>{
      const bytes=data.subarray(offset,offset+compressed)
      const out=new Uint8Array(size)
      let used=0,crc=-1
      function append(chunk:Uint8Array) {
        check(used+chunk.length<=size,'archiveLimit')
        out.set(chunk,used)
        used+=chunk.length
        for(const byte of chunk) crc=crcTable[(crc^byte)&255]^(crc>>>8)
      }
      if(method===0) append(bytes)
      else {
        const stream=new Inflate(append)
        for(let n=0;n<bytes.length;n+=4096) stream.push(bytes.subarray(n,n+4096),n+4096>=bytes.length)
      }
      check(used===size && ((crc^-1)>>>0)===expected)
      return out
    })
    pos+=46+len+u16(pos+30)+u16(pos+32)
  }
  check(pos===end)
  return entries
}
