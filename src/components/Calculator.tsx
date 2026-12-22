import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Copy, Save, FileText, FileSpreadsheet, FileType } from 'lucide-react'
import { calculate, currencies, powerProfiles, type Estimate, type Currency } from '../domain/cost'
import { downloadReport, makeReport, type Format } from '../reports/report'
import { filamentBrands, modelsFor, printerBrands } from '../domain/catalog'
import { CatalogField } from './CatalogField'
import { MaterialFields } from './MaterialFields'
import { materials } from '../domain/materials'
import { DateField } from './DateField'
import { parseDate } from '../domain/date'
import { Dialog, Field, Hint, Panel, Select, Switch } from './Controls'

type Props = { job: Estimate; currency: Currency; onExport:(format:Format)=>void }

function Result({job, currency, onExport}: Props) {
  const {t, i18n} = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const formats = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<Format>()
  const [error, setError] = useState(false)
  const [copied, setCopied] = useState(false)
  const [manual, setManual] = useState('')
  let result
  try { result = calculate(job, currency) }
  catch (error) {
    if (!(error instanceof RangeError)) throw error
    return <section className="panel result" role="alert">{t('amountTooLarge')}</section>
  }
  const money = new Intl.NumberFormat(i18n.language, {style: 'currency', currency})
  const percent = new Intl.NumberFormat(i18n.language,{maximumFractionDigits:6})
  const invalidDate = !!job.date && !parseDate(job.date)
  function report() { return makeReport(job, currency, i18n.language, t) }
  async function save(format: Format) {
    setError(false)
    setBusy(format)
    try {
      await downloadReport(report(), job.project, format)
      onExport(format)
    } catch (err) {
      console.error(err)
      setError(true)
    } finally { setBusy(undefined) }
  }
  async function copy() {
    const text = report().rows.map(row => row.label + ': ' + row.text).join('\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { setManual(text) }
  }
  function showFormats() {
    formats.current?.scrollIntoView({block:'nearest', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'})
  }
  return <section className="panel result">
    <h2 className="flex items-center gap-4"><span className="bars" aria-hidden="true"><i/><i/><i/></span>{t('result')}</h2>
    <dl>
      {result.items.map(({label,value}) =>
        <div key={label}><dt>{t(label)}</dt><dd>{money.format(value)}</dd></div>)}
      <div className="total"><dt>{t('total')}</dt><dd>{money.format(result.total)}</dd></div>
      {result.showBefore && <div>
        <dt>{t('before')}{job.pricingEnabled && <small>({t(job.useMargin?'withMargin':'withMarkup',{rate:percent.format(job.useMargin?job.margin:job.markup)})})</small>}</dt>
        <dd>{money.format(result.before)}</dd>
      </div>}
      {job.taxed && <div><dt>{t('tax')} ({percent.format(job.tax)}%)</dt><dd>{money.format(result.tax)}</dd></div>}
      <div className="final" aria-live="polite"><dt>{t('final')}</dt><dd>{money.format(result.final)}</dd></div>
    </dl>
    <div className="actions">
      <button className="button" disabled={invalidDate} onClick={copy} aria-live="polite">{copied ? <Check/> : <Copy/>}{t(copied ? 'copied':'copy')}</button>
      <button className="button primary" disabled={invalidDate} aria-expanded={expanded} aria-controls="formats"
        onClick={() => {
          setExpanded(!expanded)
          if (!expanded && matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(showFormats)
        }}><Save/>{t('save')}</button>
      <div className={'formats' + (expanded ? ' expanded' : '')} id="formats" inert={!expanded} ref={formats}
        onTransitionEnd={e => { if (expanded && e.propertyName === 'grid-template-rows') showFormats() }}>
        <div>
          <div className="format-row">
            <button disabled={!!busy || invalidDate} onClick={() => save('docx')}><FileType/> DOCX</button>
            <button disabled={!!busy || invalidDate} onClick={() => save('xlsx')}><FileSpreadsheet/> XLSX</button>
            <button disabled={!!busy || invalidDate} onClick={() => save('pdf')}><FileText/> PDF</button>
          </div>
          {busy && <p role="status">{t('exporting',{format:busy.toUpperCase()})}</p>}
          {error && <p role="alert">{t('exportError')}</p>}
        </div>
      </div>
    </div>
    {manual && <Dialog title={t('manualCopy')} onClose={() => setManual('')}>
      <h2>{t('manualCopy')}</h2>
      <textarea className="mt-4 w-full p-3" readOnly rows={13} value={manual} onFocus={e => e.target.select()}/>
    </Dialog>}
  </section>
}

export function Calculator({job, setJob, currency, onExport}: Props & {setJob: Dispatch<SetStateAction<Estimate>>}) {
  const {t,i18n} = useTranslation()
  const update = (patch: Partial<Estimate>) => setJob(old => ({...old, ...patch}))
  type NumericKey = { [K in keyof Estimate]: Estimate[K] extends number ? K : never }[keyof Estimate]
  const numeric = (name: NumericKey) => ({
    label: t(name), value: job[name], onChange: (v:number) => update({[name]: v}),
  })
  const inclusion = (key:'workEnabled'|'hourlyEnabled'|'wearEnabled'|'packagingEnabled'|'pricingEnabled'|'taxed') => ({
    disabled:!job[key], toggle:(enabled:boolean)=>update({[key]:enabled}),
  })
  const price = {prefix:currencies[currency], decimals: 2}
  const text = (name: 'project'|'note') =>
    <label className="field"><span className="label">{t(name)}</span>
      <input className="control" value={job[name]} maxLength={100} onChange={e => update({[name]:e.target.value})}/>
    </label>
  return <div className="dashboard">
    <div className="inputs">
      <Panel number="01" title={t('general')}>
        {text('project')}
        <DateField value={job.date} onChange={date=>update({date})}/>
        {text('note')}
      </Panel>
      <Panel number="02" title={t('material')}>
        <MaterialFields material={job.material} customMaterial={job.customMaterial}
          onMaterial={material => update({material, price:materials[material]?.price ?? 0})}
          onCustom={customMaterial=>update({customMaterial})}/>
        <CatalogField label={t('brand')} choices={filamentBrands} value={job.brand}
          onChange={brand=>update({brand})}/>
        <Field {...numeric('price')} {...price}/>
        <Field {...numeric('grams')} unit={t('units.gram')} stepper/>
        <Field {...numeric('waste')} unit="%" hint={t('wasteHint')} max={1000}/>
      </Panel>
      <Panel number="03" title={t('print')}>
        <CatalogField label={t('printer')} choices={printerBrands} value={job.printer}
          onChange={printer=>update({printer,printerModel:''})}/>
        <CatalogField key={job.printer} label={t('printerModel')} choices={modelsFor(job.printer)}
          disabled={!job.printer.trim()} value={job.printerModel} onChange={printerModel=>update({printerModel})}/>
        <div className="field">
          <div className="label">{t('power')}</div>
          <Switch label={t('power')} choices={{auto:t('auto'),manual:t('manual')}} value={job.automatic?'auto':'manual'}
            onChange={v => update({automatic:v==='auto',powerProfile:job.powerProfile || 'FDM (0.4 mm)'})}/>
        </div>
        <div className="field print-time">
          <div className="label">{t('time')}</div>
          <div className="time">
            <Field {...numeric('hours')} unit={t('units.hour')} inline decimals={0} max={9999}/>
            <Field {...numeric('minutes')} unit={t('units.minute')} inline decimals={0} max={59}/>
          </div>
        </div>
        {job.automatic
          ? <Select label={t('autoWatts')} value={job.powerProfile}
              options={Object.fromEntries(Object.entries(powerProfiles).map(([name,w])=>[name,w+' '+t('units.watt')+' · '+name.replace('mm',t('units.mm')).replace(/0\.\d/,v=>Number(v).toLocaleString(i18n.language))]))}
              onChange={value=>update({powerProfile:value as Estimate['powerProfile']})}/>
          : <Field {...numeric('watts')} unit={t('units.watt')}/>}
        <Field {...numeric('electricity')} prefix={price.prefix} unit={'/ '+t('units.energy')}/>
      </Panel>
      <Panel number="04" title={t('business')}>
        <Field {...numeric('work')} {...inclusion('workEnabled')} unit={t('units.minute')} stepper/>
        <Field {...numeric('hourly')} {...inclusion('hourlyEnabled')} {...price} unit={'/ '+t('units.hour')}/>
        <Field {...numeric('wear')} {...inclusion('wearEnabled')} {...price} hint={t('wearHint')}/>
        <Field {...numeric('packaging')} {...inclusion('packagingEnabled')} {...price}/>
        <div className="field">
          <div className="label pricing-mode">
            <button type="button" aria-pressed={!job.useMargin} onClick={()=>update({useMargin:false})}>{t('markup')}</button>
            <button type="button" aria-pressed={job.useMargin} onClick={()=>update({useMargin:true})}>{t('margin')}</button>
            <Hint text={t(job.useMargin?'marginHint':'markupHint')}/>
          </div>
          <Field key={String(job.useMargin)} {...numeric(job.useMargin?'margin':'markup')} {...inclusion('pricingEnabled')} inline unit="%" max={job.useMargin?99.99:1000}/>
        </div>
        <Field {...numeric('tax')} unit="%" {...inclusion('taxed')} hint={t('taxHint')} max={100}/>
      </Panel>
    </div>
    <Result job={job} currency={currency} onExport={onExport}/>
  </div>
}
