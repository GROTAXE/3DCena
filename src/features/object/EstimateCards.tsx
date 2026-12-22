import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { currencies, type Currency } from '../../domain/cost'
import { materials } from '../../domain/materials'
import { estimate } from '../../domain/objectEstimation'
import type { SizeInput } from '../../domain/object'
import { filamentBrands } from '../../domain/catalog'
import { CatalogField } from '../../components/CatalogField'
import { MaterialFields } from '../../components/MaterialFields'
import { Field, Select } from '../../components/Controls'

export function SizeSettings({input,update,currency,editable=false,children}:{
  input:SizeInput;update:(patch:Partial<SizeInput>)=>void;currency:Currency;editable?:boolean;children?:ReactNode
}) {
  const {t}=useTranslation()
  return <section className="panel obj-settings">
    <h2>{t('obj.settings')}</h2>
    <div className="fields">
      <label className="field">
        <span className="label">{t('obj.name')}</span>
        <input className="control" maxLength={100} value={input.project} onChange={e=>update({project:e.target.value})}/>
      </label>
      <CatalogField label={t('brand')} choices={filamentBrands} value={input.brand} onChange={brand=>update({brand})}/>
      <MaterialFields material={input.material} customMaterial={input.customMaterial}
        onCustom={customMaterial=>update({customMaterial})}
        onMaterial={material=>update({material,density:materials[material]?.density??0,price:materials[material]?.price??0})}/>
      <Field label={t('density')} unit={t('units.density')} max={30} value={input.density} onChange={density=>update({density})}/>
      <Field label={t('price')} decimals={2} prefix={currencies[currency]} value={input.price} onChange={price=>update({price})}/>
      <Field label={t('obj.infill')} unit="%" max={100} value={input.fill} onChange={fill=>update({fill})}/>
      <Field label={t('waste')} unit="%" max={1000} value={input.waste} onChange={waste=>update({waste})}/>
      {children}
      {editable && (['width','depth','height'] as const).map(key=>
        <Field key={key} label={t(key)} unit={t('units.mm')} value={input[key]} onChange={v=>update({[key]:v})}/>)}
    </div>
    <Select label={t('obj.method')} value={input.method} options={{mesh:t('obj.mesh'),box:t('obj.box')}}
      isDisabled={v=>v==='mesh'&&input.meshVolume===null}
      onChange={v=>update({method:v==='mesh'?'mesh':'box'})}/>
  </section>
}

export function formatted(n:number,language:string) {
  return n.toLocaleString(language,n!==0 && Math.abs(n)<.001
    ? {notation:'scientific',maximumSignificantDigits:4} : {maximumFractionDigits:5})
}

function hasMaterial(input:SizeInput) {
  return !!input.material && (input.material!=='custom'||!!input.customMaterial.trim())
}

export function canTransfer(input:SizeInput) {
  const {base}=estimate(input)
  return base>0 && base<=999999 && hasMaterial(input)
}

export function ObjectResultCard({input,currency,children}:{input:SizeInput;currency:Currency;children:ReactNode}) {
  const {t,i18n}=useTranslation()
  const result=estimate(input)
  const n=(v:number)=>formatted(v,i18n.language)
  const money=new Intl.NumberFormat(i18n.language,{style:'currency',currency})
  return <section className="panel obj-result">
    <h2>{t('obj.'+input.method)}</h2>
    <dl>
      <div><dt>{t('obj.dimensions')}</dt><dd>{[input.width,input.depth,input.height].map(n).join(' × ')} {t('units.mm')}</dd></div>
      <div><dt>{t('obj.source')}</dt><dd>{n(result.source)} {t('units.volume')}</dd></div>
      <div><dt>{t('obj.effective')}</dt><dd>{n(result.effective)} {t('units.volume')}</dd></div>
      <div><dt>{t('obj.base')}</dt><dd>{n(result.base)} {t('units.gram')}</dd></div>
      <div><dt>{t('obj.reserve')}</dt><dd>{n(result.reserve)} {t('units.gram')}</dd></div>
      <div><dt>{t('obj.weight')}</dt><dd>{n(result.grams)} {t('units.gram')} · {n(result.kg)} {t('units.kilo')}</dd></div>
      <div className="final"><dt>{t('obj.cost')}</dt><dd>{money.format(result.cost)}</dd></div>
    </dl>
    {(!input.price || !input.density || !input.fill || !canTransfer(input)) &&
      <p className="notice">{t(!input.fill?'obj.zero':!hasMaterial(input)?'obj.noMaterial':!input.density?'obj.noDensity':!canTransfer(input)?'obj.invalidWeight':'obj.noPrice')}</p>}
    {children}
    <p>{t('obj.disclaimer')}</p>
  </section>
}
