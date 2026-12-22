import { useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, Info, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export function Panel({number, title, children}: {number?: string; title: string; children: ReactNode}) {
  return <section className="panel">
    <h2 className="flex items-center gap-3">{number && <span className="index">{number}</span>}{title}</h2>
    <div className="fields">{children}</div>
  </section>
}

export function Hint({text}: {text: string}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return <span className="hint">
    <button type="button" aria-label={text} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)} onBlur={() => setOpen(false)}
      onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}><Info size={15}/></button>
    <span role="tooltip" id={id} className={open ? 'shown' : ''}>{text}</span>
  </span>
}

type FieldProps = {
  label: string; value: number; onChange: (value: number) => void; unit?: string;
  prefix?: string; stepper?: boolean; disabled?: boolean; min?: number; max?: number;
  decimals?: number; hint?: string; inline?: boolean; toggle?: (on: boolean) => void
}

export function Field({label, value, onChange, unit, prefix, stepper, disabled, min = 0, max = 999999,
  decimals, hint, inline, toggle}: FieldProps) {
  const {t,i18n} = useTranslation()
  const [draft, setDraft] = useState<string>()
  const id = useId()
  // A native number input can keep the OS decimal mark after a language switch.
  // Keep the draft ungrouped so a trailing separator survives while typing.
  const separator = (1.1).toLocaleString(i18n.language)[1]
  const formatted = value.toLocaleString(i18n.language, decimals === undefined
    ? {useGrouping:false,maximumSignificantDigits:10}
    : {useGrouping:false,minimumFractionDigits:decimals,maximumFractionDigits:decimals})
  const invalid = draft !== undefined && (draft === '' || +draft < min || +draft > max || !Number.isFinite(+draft))
  const adjust = (n: number) => Math.max(min, Math.min(max, n))
  return <div className="field">
    {!inline && <div className="label"><label htmlFor={id}>{label}</label>{hint && <Hint text={hint}/>}</div>}
    <div className="flex items-center gap-2">
      {toggle && <input type="checkbox" className="toggle" aria-label={t('includeField',{field:label})} aria-controls={id} checked={!disabled}
        onChange={e => toggle(e.target.checked)}/>}
      <div className="control number">
        {prefix && <span>{prefix}</span>}
        <input id={id} aria-label={label} type="text" inputMode="decimal" role="spinbutton"
          aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} autoComplete="off"
          disabled={disabled} aria-invalid={invalid} value={draft?.replace('.',separator) ?? formatted}
          onFocus={e => e.currentTarget.select()}
          onKeyDown={e => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
            e.preventDefault()
            setDraft(undefined)
            onChange(adjust(value + (e.key === 'ArrowUp' ? 1 : -1)))
          }}
          onChange={e => {
            const raw = e.target.value.normalize('NFKC').trim().replace(',', '.')
            if (!/^\d*\.?\d*$/.test(raw)) return
            setDraft(raw)
            if (raw !== '' && Number.isFinite(+raw)) onChange(adjust(+raw))
          }}
          onBlur={() => {
            if (draft !== undefined && draft !== '.') onChange(adjust(Number(adjust(+draft || 0).toFixed(decimals ?? 6))))
            setDraft(undefined)
          }}/>
        {unit && <span>{unit}</span>}
        {stepper && <div className="steps">{[1,-1].map(n =>
          <button key={n} type="button" disabled={disabled} aria-label={t(n === 1 ? 'increase' : 'decrease', {field: label})}
            onClick={() => onChange(adjust(value + n))}>
            {n === 1 ? <ChevronUp/> : <ChevronDown/>}
          </button>)}</div>}
      </div>
    </div>
  </div>
}

export function Select({label, value, options, onChange, hideLabel, icon, isDisabled, disabled}: {
  label: string; value: string; options: Record<string, string>; onChange: (v:string) => void;
  hideLabel?: boolean; disabled?: boolean; icon?: ReactNode; isDisabled?: (v: string) => boolean
}) {
  return <label className="field">{!hideLabel && <span className="label">{label}</span>}
    <span className="control select">
      {icon}
      <select disabled={disabled} aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
        {Object.entries(options).map(([v, name]) =>
          <option key={v} value={v} disabled={isDisabled?.(v)}>{name}</option>)}
      </select><ChevronDown size={17} className="pointer-events-none absolute right-3"/>
    </span>
  </label>
}

export function Switch({label, choices, value, onChange}: {
  label: string; choices: Record<string, ReactNode>; value: string; onChange: (v:string) => void
}) {
  return <div role="group" aria-label={label} className="segment">
    {Object.entries(choices).map(([key, name]) => <button key={key} type="button" aria-pressed={key === value}
      onClick={() => onChange(key)}>{name}</button>)}
  </div>
}

export function Dialog({title, onClose, children, drawer}: {
  title: string; onClose: () => void; children: ReactNode; drawer?: boolean
}) {
  const {t} = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  return <dialog aria-label={title} className={drawer ? 'drawer' : 'modal'}
    ref={element => { ref.current = element; element?.showModal() }}
    onCancel={onClose} onClick={e => { if (e.target === ref.current) onClose() }}>
    <div className="dialog-content">
      <button type="button" className="close" aria-label={t('close')} onClick={onClose}><X size={21}/></button>
      {children}
    </div>
  </dialog>
}
