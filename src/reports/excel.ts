import writeXlsxFile, {type Row} from 'write-excel-file'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { colors, repositoryLabel, repositoryUrl, stamp, type Report } from './report'
import { logoBytes } from './logo'

// write-excel-file has no native hyperlink or fit-to-page option. Extend the
// worksheet we just generated, keeping the drawing relationship intact.
async function finishSheet(blob:Blob, footerRow:number) {
  const files=unzipSync(new Uint8Array(await blob.arrayBuffer()))
  const path='xl/worksheets/sheet1.xml'
  const rels='xl/worksheets/_rels/sheet1.xml.rels'
  const relType='http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink'
  const sheet=strFromU8(files[path])
  const relationships=strFromU8(files[rels])
  const footer=[
    '<hyperlinks><hyperlink ref="B'+footerRow+'" r:id="rIdRepo"/></hyperlinks>',
    '<printOptions horizontalCentered="1"/>',
    '<pageMargins left="0.55" right="0.55" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>',
    '<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="1"/>',
  ].join('')
  files[path]=strToU8(sheet
    .replace('<sheetViews>', '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews>')
    .replace('<drawing ',footer+'<drawing '))
  files[rels]=strToU8(relationships.replace('</Relationships>',
    '<Relationship Id="rIdRepo" Type="'+relType+'" Target="'+repositoryUrl+'" TargetMode="External"/></Relationships>'))
  return new Blob([new Uint8Array(zipSync(files))],{type:blob.type})
}

export async function render(report: Report) {
  const ink = '#'+colors.ink
  const blue = '#'+colors.accent
  const muted = '#'+colors.muted
  const rule = '#'+colors.rule
  const data:Row[] = [[
    {value:report.title,span:2,color:ink,fontWeight:'bold',fontSize:19,height:42,alignVertical:'center',
      bottomBorderColor:rule,bottomBorderStyle:'thin'},null,
    {value:'',bottomBorderColor:rule,bottomBorderStyle:'thin'},
  ]]
  const money = '#,##0' + (report.currency === 'JPY' ? '' : '.00') + ' "' + report.currency + '"'
  for (const section of report.sections) {
    data.push([{
      value:section.heading,span:3,fontSize:10,fontWeight:'bold',height:27,
      alignVertical:'bottom',color:blue,bottomBorderColor:blue,bottomBorderStyle:'thin',
    },null,null])
    for (const [i,row] of section.rows.entries()) {
      const style = {
        backgroundColor:row.final ? ink : row.total ? '#'+colors.tint : i%2 ? '#'+colors.stripe : '#FFFFFF',
        fontSize:row.final ? 14 : 10,
        fontWeight:row.final || row.total ? 'bold' : undefined,
        alignVertical:'center',indent:1,
        bottomBorderStyle:'thin',bottomBorderColor:rule,
      } as const
      // Only numeric fields become numbers. A project starting with "=" stays text.
      data.push([
        {...style, value:row.label,wrap:true,align:'left',color:row.final ? '#FFFFFF' : row.total ? ink : muted,
          height:row.final ? 34 : Math.max(19, Math.ceil(row.label.length/28)*17+2, Math.ceil(row.text.replace(/[^\u0000-\u04ff]/g,'xx').length/36)*17+2)},
        {...style,align:'right',span:2,wrap:true,color:row.final ? '#87E6FF' : ink,
          ...(typeof row.raw === 'number'
            ? {value:row.raw,type:Number,format:row.amount ? money : row.key==='grams' && row.raw>=.001 ? '0.00###' : undefined}
            : {value:row.raw,type:String})},
        null,
      ])
    }
  }
  data.push([
    {value:report.credit,color:muted,fontSize:9,height:32,alignVertical:'bottom'},
    {value:repositoryLabel,color:blue,fontSize:9,span:2,align:'right',alignVertical:'bottom'},null,
  ])
  const blob=await writeXlsxFile(data, {
    columns:[{width:32},{width:28},{width:19}],showGridLines:false,stickyRowsCount:1,sheet:stamp,
    images:[{content:logoBytes().buffer,contentType:'image/png',width:116,height:29,dpi:96,
      anchor:{row:1,column:3},offsetX:4,offsetY:13,title:stamp,description:stamp}],
  })
  return finishSheet(blob,data.length)
}
