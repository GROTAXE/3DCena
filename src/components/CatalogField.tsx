import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { List } from 'lucide-react'
import { Select } from './Controls'

type Props = {
  label:string
  value:string
  choices:readonly string[]
  onChange:(value:string)=>void
  disabled?:boolean
}

// Free text replaces the selector in place so the form keeps the same grid.
// Unlisted values from saved calculations remain visible and editable.
export function CatalogField({label,value,choices,onChange,disabled}:Props) {
  const {t} = useTranslation()
  const id = useId()
  const [manual,setManual] = useState(false)
  const unlisted = !!value && !choices.includes(value)
  if (manual || unlisted || (!disabled && !choices.length)) {
    const reset = t('backToList',{field:label})
    return <div className="field">
      <label className="label" htmlFor={id}>{label}</label>
      <div className="control catalog-custom">
        <input id={id} autoFocus={manual} maxLength={100} value={value}
          placeholder={t('custom')} onChange={event=>onChange(event.target.value)}/>
        {choices.length>0 && <button type="button" aria-label={reset} title={reset}
          onClick={()=>{setManual(false);onChange('')}}><List size={17}/></button>}
      </div>
    </div>
  }
  return <Select label={label} value={value} disabled={disabled}
    options={{'':t('select'), ...Object.fromEntries(choices.map(name=>[name,name])), custom:t('custom')}}
    onChange={next=>{
      setManual(next==='custom')
      onChange(next==='custom'?'':next)
    }}/>
}
