import pdfMake from 'pdfmake/build/pdfmake'
import fonts from 'pdfmake/build/vfs_fonts'
import type { Content, TableCell } from 'pdfmake/interfaces'
import { colors, repositoryLabel, repositoryUrl, stamp, type Report } from './report'
import { reportLogo } from './logo'

// Only fetch the Japanese font for reports containing Japanese text, including
// free-form project names and notes in otherwise Latin or Cyrillic reports.
const japanese = /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\u3000-\u303f\uff01-\uffef]/u
async function japaneseFont() {
  const response = await fetch(new URL('fonts/NotoSansJP-Regular.ttf', document.baseURI))
  if (!response.ok) throw new Error('Japanese PDF font unavailable')
  const blob = await response.blob()
  return new Promise<string>((resolve,reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.readAsDataURL(blob)
  })
}

export async function render(report: Report) {
  const useJapanese = japanese.test(report.title) || report.rows.some(row => japanese.test(row.text))
  const jp = 'NotoSansJP-Regular.ttf'
  const fontMap = useJapanese ? {
    Roboto:{normal:'Roboto-Regular.ttf',bold:'Roboto-Medium.ttf',italics:'Roboto-Italic.ttf',bolditalics:'Roboto-MediumItalic.ttf'},
    Japanese:{normal:jp,bold:jp,italics:jp,bolditalics:jp},
  } : undefined
  const files = useJapanese ? {...fonts,[jp]:await japaneseFont()} : fonts
  const textStyle = (text:string) => japanese.test(text)
    ? {text,font:'Japanese',lineHeight:0.82}
    : {text}

  const ink = '#'+colors.ink
  const blue = '#'+colors.accent
  const muted = '#'+colors.muted
  const rule = '#'+colors.rule
  const content: Content[] = []
  for (const section of report.sections) {
    const body:TableCell[][] = section.rows.map((row,i)=>{
      const style = {
        bold:row.final || row.total,
        fontSize:row.final ? 14 : 10,
        fillColor:row.final ? ink : row.total ? '#'+colors.tint : i%2 ? '#'+colors.stripe : '#FFFFFF',
      }
      return [
        {...style,...textStyle(row.label),color:row.final ? '#FFFFFF' : row.total ? ink : muted},
        {...style,...textStyle(row.text),alignment:'right',color:row.final ? '#87E6FF' : ink},
      ]
    })
    content.push({
      unbreakable:true,
      stack:[
        {...textStyle(section.heading),fontSize:9,color:blue,bold:true,characterSpacing:.7,margin:[0,12,0,5]},
        {table:{widths:[195,'*'],body,dontBreakRows:true}, layout:{
          hLineWidth:i=>i===0 ? 1 : .4,
          hLineColor:i=>i===0 ? blue : rule,
          vLineWidth:()=>0,
          paddingLeft:()=>8,paddingRight:()=>8,
          paddingTop:i=>section.rows[i]?.final ? 9 : 3.2,
          paddingBottom:i=>section.rows[i]?.final ? 9 : 3.2,
        }},
      ],
    })
  }
  const pdf = pdfMake.createPdf({
    info:{title:report.title,author:stamp},
    pageSize:'A4',pageMargins:[44,76,44,58],defaultStyle:{color:ink},content,
    header:{
      margin:[44,33,44,0],
      stack:[
        {columns:[
          {...textStyle(report.title), fontSize:21, bold:true},
          {image:reportLogo(),width:88,margin:[0,1,0,0]},
        ]},
        {canvas:[
          {type:'line',x1:0,y1:12,x2:507,y2:12,lineWidth:1,lineColor:rule},
          {type:'line',x1:0,y1:12,x2:60,y2:12,lineWidth:2,lineColor:blue},
        ]},
      ],
    },
    footer:{
      margin:[44,10,44,0],
      stack:[
        {canvas:[{type:'line',x1:0,y1:0,x2:507,y2:0,lineWidth:.6,lineColor:rule}]},
        {columns:[
          {...textStyle(report.credit),color:muted},
          {text:repositoryLabel,alignment:'right',link:repositoryUrl,color:blue,decoration:'underline'},
        ],margin:[0,8,0,0],fontSize:8},
      ],
    },
  }, undefined, fontMap, files)
  return new Promise<Blob>(resolve => pdf.getBlob(resolve))
}
