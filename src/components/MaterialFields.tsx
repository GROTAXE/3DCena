import { useTranslation } from 'react-i18next'
import { materials } from '../domain/materials'
import { Select } from './Controls'

const choices = Object.fromEntries(Object.keys(materials).map(name=>[name,name]))

export function MaterialFields({material, customMaterial, onMaterial, onCustom}: {
  material:string; customMaterial:string; onMaterial:(value:string)=>void; onCustom:(value:string)=>void
}) {
  const {t} = useTranslation()
  return <>
    <Select label={t('material')} value={material}
      options={{'':t('select'), ...choices, custom:t('custom')}} onChange={onMaterial}/>
    {material==='custom' && <label className="field">
      <span className="label">{t('customMaterial')}</span>
      <input className="control" value={customMaterial} maxLength={100}
        onChange={e=>onCustom(e.target.value)}/>
    </label>}
  </>
}
