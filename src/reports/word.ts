import { AlignmentType, BorderStyle, Document, ExternalHyperlink, Footer, Header, ImageRun,
  Packer, Paragraph, Tab, TabStopType, Table, TableCell, TableLayoutType, TableRow, TextRun,
  UnderlineType, WidthType, VerticalAlign } from 'docx'
import { colors, repositoryLabel, repositoryUrl, stamp, type Report } from './report'
import { logoBytes } from './logo'

const width = 10106
const none = {style:BorderStyle.NONE, size:0, color:'FFFFFF'}
const line = {style:BorderStyle.SINGLE, size:6, color:colors.accent}
const rule = {...line,size:2,color:colors.rule}
const dimensions = (size:number) => ({size,type:WidthType.DXA})
const base = {
  width:dimensions(width), layout:TableLayoutType.FIXED,
  borders:{top:none,left:none,right:none,bottom:none,insideHorizontal:none,insideVertical:none},
}

function letterhead(title:string) {
  const logoWidth = 1960
  return new Header({children:[new Table({
    ...base,columnWidths:[width-logoWidth,logoWidth],
    borders:{...base.borders,bottom:rule},
    margins:{bottom:165,left:0,right:0},
    rows:[new TableRow({children:[
      new TableCell({
        width:dimensions(width-logoWidth),verticalAlign:VerticalAlign.CENTER,
        children:[new Paragraph({children:[new TextRun({text:title,bold:true,size:42,color:colors.ink})]})],
      }),
      new TableCell({
        width:dimensions(logoWidth),verticalAlign:VerticalAlign.CENTER,
        children:[new Paragraph({
          alignment:AlignmentType.RIGHT,
          children:[new ImageRun({type:'png',data:logoBytes(),transformation:{width:116,height:29},
            altText:{name:stamp,title:stamp,description:stamp}})],
        })],
      }),
    ]})],
  })]})
}

function attribution(credit:string) {
  return new Footer({children:[new Paragraph({
    border:{top:{...rule,space:7}},
    tabStops:[{type:TabStopType.RIGHT,position:width}],
    children:[
      new TextRun({text:credit,size:17,color:colors.muted}),new TextRun({children:[new Tab()]}),
      new ExternalHyperlink({link:repositoryUrl,children:[
        new TextRun({text:repositoryLabel,size:17,color:colors.accent,underline:{type:UnderlineType.SINGLE}}),
      ]}),
    ],
  })]})
}

export async function render(report: Report) {
  const widths = [4190,width-4190]
  const children = report.sections.flatMap(section=>{
    const heading = new Paragraph({
      keepNext:true,spacing:{before:175,after:75},
      children:[new TextRun({text:section.heading,bold:true,size:18,color:colors.accent,characterSpacing:12})],
    })
    const rows = section.rows.map((row,i)=>new TableRow({
      cantSplit:true,
      children:[row.label,row.text].map((text,index) => new TableCell({
        width:dimensions(widths[index]),
        shading:{fill:row.final ? colors.ink : row.total ? colors.tint : i%2 ? colors.stripe : 'FFFFFF'},
        children:[new Paragraph({
          alignment:index ? AlignmentType.RIGHT : AlignmentType.LEFT,
          keepNext:i<section.rows.length-1,
          spacing:{before:row.final ? 110 : 0,after:row.final ? 110 : 0},
          children:[new TextRun({
            text, size:row.final ? 28 : 20, bold:row.total || row.final,
            color:row.final ? (index ? '87E6FF' : 'FFFFFF') : index || row.total ? colors.ink : colors.muted,
          })],
        })],
      })),
    }))
    return [heading,new Table({
      ...base,rows,columnWidths:widths,
      margins:{top:48,bottom:48,left:140,right:140},
      borders:{...base.borders,top:line,bottom:rule,insideHorizontal:rule},
    })]
  })
  return Packer.toBlob(new Document({
    creator:stamp,title:report.title,
    styles:{default:{document:{run:{font:{ascii:'Calibri',hAnsi:'Calibri',eastAsia:'Yu Gothic'},size:20},paragraph:{spacing:{before:0,after:0}}}}},
    sections:[{
      headers:{default:letterhead(report.title)},footers:{default:attribution(report.credit)},
      properties:{page:{size:{width:11906,height:16838},margin:{top:1500,header:630,footer:560,bottom:1150,left:900,right:900}}},
      children,
    }],
  }))
}
