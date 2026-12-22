import { exportRows, type Currency, type Estimate } from '../domain/cost.ts'
import { displayDate, parseDate } from '../domain/date.ts'

export const stamp = '3DCena'
export const repositoryLabel = 'github.com/GROTAXE/3DCena'
export const repositoryUrl = 'https://' + repositoryLabel
export const colors = {
  ink: '132D46', muted: '46627B', accent: '006EB7', rule: 'D6E4EE', tint: 'E9F6FF', stripe:'F5F9FC',
}

export function makeReport(job: Estimate, currency: Currency, language: string, t: (key:string) => string) {
  const money = new Intl.NumberFormat(language, {style:'currency', currency, currencyDisplay:'code'})
  const number = new Intl.NumberFormat(language, {useGrouping:false,maximumSignificantDigits:15})
  const units: Record<string,string> = language === 'en' ? {} : {
    g:t('units.gram'), h:t('units.hour'), min:t('units.minute'), W:t('units.watt'),
    [currency+'/kWh']:currency+'/'+t('units.energy'), [currency+'/h']:currency+'/'+t('units.hour'),
  }
  const date = parseDate(job.date)
  if (job.date && !date) throw new RangeError('Invalid estimate date')
  const rows = exportRows({...job,date:date ? displayDate(date,language) : ''}, currency)
    .filter(row => row.value !== '')
    .map(({label, value, unit, amount}) => {
      const name = t(label==='note' ? 'reportNote' : label)
      const suffix = unit && (units[unit] ?? unit)
      return {
        key:label,
        label: suffix && suffix !== name ? name + ' (' + suffix + ')' : name,
        raw:value,
        text: typeof value === 'string' ? value : amount ? money.format(value) : number.format(label==='grams' ? +value.toPrecision(8) : value),
        amount, total:label === 'total', final:label === 'final',
      }
    })
  const groups = [
    {name:'details', keys:['project','date','note','currency']},
    {name:'specs', keys:['material','brand','price','grams','waste','printer','hours','minutes','watts','autoWatts','electricity','work','hourly']},
    {name:'breakdown', keys:['materialCost','electricityCost','labor','wear','packaging','total']},
    {name:'pricing', keys:['markup','margin','before','taxPercent','tax','final']},
  ]
  const sections = groups.map(({name,keys},index) => ({
    heading:'0' + (index + 1) + '    ' + t(name).toLocaleUpperCase(language),
    rows:rows.filter(row=>keys.includes(row.key)),
  }))
  return {title:t('estimateTitle'), credit:t('generatedBy'), currency, rows, sections}
}

export type Report = ReturnType<typeof makeReport>
export type Format = 'docx' | 'xlsx' | 'pdf'

export function reportName(project:string, format:Format) {
  const name = project.replace(/[\\/:*?"<>|]/g,'-').trim().replace(/[. ]+$/, '')
  return '3DCena' + (name ? ' - ' + Array.from(name).slice(0,50).join('') : '') + '.' + format
}

export async function renderReport(report:Report, format:Format) {
  const writers = {
    docx: () => import('./word.ts'),
    xlsx: () => import('./excel.ts'),
    pdf: () => import('./pdf.ts'),
  }
  const {render} = await writers[format]()
  return render(report)
}

export async function downloadReport(report:Report, project:string, format:Format) {
  downloadFile(await renderReport(report,format), reportName(project,format))
}

export function downloadFile(blob:Blob, name:string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(blob)
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 60000)
}
