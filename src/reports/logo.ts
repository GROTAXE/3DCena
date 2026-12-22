import { core, dee, letters, rim, three } from '../logoPaths'
import { colors } from './report'

// Use the same paths as the animated logo, in its print-friendly light palette.
// A high-resolution transparent PNG works in all three document formats.
export function reportLogo() {
  const canvas=document.createElement('canvas')
  canvas.width=544
  canvas.height=136
  const ctx=canvas.getContext('2d')!
  ctx.scale(2,2)
  function face(path:string, top:string, bottom:string) {
    const shape=new Path2D(path)
    const gradient=ctx.createLinearGradient(0,path===rim?0:20,30,path===rim?33:66)
    gradient.addColorStop(0,top)
    gradient.addColorStop(1,bottom)
    ctx.fillStyle=gradient
    ctx.fill(shape,'evenodd')
  }
  face(rim,'#26b9ee','#039de5')
  face(three,'#039de5','#0070d4')
  face(dee,'#0070d4','#253ab8')
  ctx.fillStyle='#039de5'
  ctx.fill(new Path2D(core))
  ctx.translate(74,15)
  ctx.transform(1,0,Math.tan(-5*Math.PI/180),1,0,0)
  ctx.fillStyle='#'+colors.ink
  ctx.fill(new Path2D(letters),'evenodd')
  return canvas.toDataURL('image/png')
}

export function logoBytes() {
  return Uint8Array.from(atob(reportLogo().split(',')[1]),char=>char.charCodeAt(0))
}
