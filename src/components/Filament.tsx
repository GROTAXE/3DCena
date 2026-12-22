import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight } from 'lucide-react'
import { filament, filamentArea } from '../domain/filament'
import type { SizeInput } from '../domain/object'
import { calculationPatch, editSize, estimate } from '../domain/objectEstimation'
import { canTransfer, ObjectResultCard, SizeSettings } from '../features/object/EstimateCards'
import type { Currency, Estimate } from '../domain/cost'
import { materials } from '../domain/materials'
import { filamentBrands } from '../domain/catalog'
import { CatalogField } from './CatalogField'
import { MaterialFields } from './MaterialFields'
import { Field, Switch } from './Controls'

export function Filament({job, apply, currency, source, fromObject}: {
  job:Estimate; apply:(patch:Partial<Estimate>)=>void;currency:Currency;source?:SizeInput;fromObject:boolean
}) {
  const {t,i18n} = useTranslation()
  const meters = new Intl.NumberFormat(i18n.language,{minimumFractionDigits:2,maximumFractionDigits:2})
  const [byLength,setByLength] = useState(!fromObject)
  const [imported,setImported]=useState(fromObject?source:undefined)
  const [diameter,setDiameter]=useState(0)
  const [brand,setBrand] = useState(job.brand)
  const [material,setMaterial] = useState(job.material)
  const [customMaterial,setCustomMaterial] = useState(job.customMaterial)
  const [values,setValues] = useState({
    diameter: 0, density: materials[job.material]?.density ?? 0,
    length: 0, width: 0, depth: 0, height: 0, fill: 0,
  })
  const field = (name: keyof typeof values, unit=t('units.mm'), min=0, max=9999) =>
    <Field label={t(name)} value={values[name]} unit={unit} min={min} max={max}
      onChange={v => setValues({...values, [name]:v})}/>
  const ready = values.density > 0 && values.diameter > 0
  const result = ready
    ? filament(byLength ? {...values, mode:'length'} : {...values, mode:'size'})
    : {grams:0, meters:0}
  const grams = +result.grams.toFixed(2)
  const valid = grams > 0 && grams <= 999999
  function importModel() {
    if(source) setImported(source)
    else location.hash='object'
  }
  return <div className={'filament-page'+(!byLength && imported?' has-model':'')}>
    <section className="panel filament">
    <Switch label={t('mode')} choices={{length:t('byLength'),size:t('bySize')}}
      value={byLength?'length':'size'} onChange={v => setByLength(v==='length')}/>
    {!byLength && <div className="import-actions">
      <button className="button" onClick={importModel}>{t('obj.import')}</button>
      {imported && <button className="button" onClick={()=>setImported(undefined)}>{t('manual')}</button>}
    </div>}
    {(byLength || !imported) && <>
    <div className="fields">
      <MaterialFields material={material} customMaterial={customMaterial} onCustom={setCustomMaterial}
        onMaterial={value => {
          setMaterial(value)
          setValues({...values,density:materials[value]?.density ?? 0})
        }}/>
      <CatalogField label={t('brand')} choices={filamentBrands} value={brand} onChange={setBrand}/>
      {field('density',t('units.density'),0,30)}
      {field('diameter',t('units.mm'),0,10)}
      {byLength ? field('length',t('units.meter')) : <>
        {field('fill','%',0,100)}{field('width')}{field('depth')}{field('height')}
      </>}
    </div>
    {!ready && <p>{t('dimensionsRequired')}</p>}
    {!byLength && <p>{t('sizeHint')}</p>}
    <div className="final"><span>{t('estimate')}</span><strong>{grams.toLocaleString(i18n.language)} {t('units.gram')}{!byLength && ' · ' + meters.format(result.meters) + ' ' + t('units.meter')}</strong></div>
    <button className="button primary w-full" disabled={!valid} onClick={() => apply({
      grams, material, customMaterial, brand,
      price:material === job.material && (material !== 'custom' || customMaterial === job.customMaterial)
        ? job.price : materials[material]?.price ?? 0
    })}>{t('apply')} <ArrowRight/></button>
    </>}
    </section>
    {!byLength && imported && <div className="object-page has-model">
      <SizeSettings editable currency={currency} input={imported}
        update={patch=>setImported(editSize(imported,patch))}>
        <Field label={t('diameter')} unit={t('units.mm')} value={diameter} max={10} onChange={setDiameter}/>
      </SizeSettings>
      <ObjectResultCard currency={currency} input={imported}>
        {source?.meshVolume!=null && imported.meshVolume===null && <p className="notice">{t('obj.invalidated')}</p>}
        {diameter>0 && imported.density>0 && <p>{t('length')} · {meters.format(estimate(imported).grams/(imported.density*filamentArea(diameter)))} {t('units.meter')}</p>}
        <button className="button primary" disabled={!canTransfer(imported)}
          onClick={()=>apply(calculationPatch(imported))}>{t('obj.toCalculator')}<ArrowRight/></button>
      </ObjectResultCard>
    </div>}
  </div>
}
