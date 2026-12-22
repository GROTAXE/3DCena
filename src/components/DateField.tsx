import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { displayDate, parseDate } from '../domain/date'

export function DateField({value,onChange}: {value:string; onChange:(value:string)=>void}) {
  const {t,i18n} = useTranslation()
  const id = useId()
  const wrapper = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open,setOpen] = useState(false)
  const [touched,setTouched] = useState(!!value)
  const [cursor,setCursor] = useState(new Date())
  const selected = parseDate(value)
  const invalid = !!value && !selected && touched
  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const offset = (new Date(year,month,1).getDay()+6)%7
  const days = new Date(year,month+1,0).getDate()
  const today = new Date()
  const locale = i18n.language

  useEffect(() => {
    if (!open) return
    const outside = (e:Event) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown',outside)
    document.addEventListener('focusin',outside)
    return () => {
      document.removeEventListener('pointerdown',outside)
      document.removeEventListener('focusin',outside)
    }
  },[open])

  function finish(date?:Date) {
    if (date) { setTouched(true); onChange(displayDate(date)) }
    setOpen(false)
    trigger.current?.focus({preventScroll:true})
  }
  function focusDay() {
    requestAnimationFrame(() => wrapper.current?.querySelector<HTMLButtonElement>('.day[tabindex="0"]')?.focus())
  }
  function show() {
    setCursor(selected ?? today)
    setOpen(true)
    focusDay()
  }
  function move(delta:number) {
    const next = new Date(year,month+delta,1)
    if (next.getFullYear() >= 1000 && next.getFullYear() <= 9999) setCursor(next)
  }
  function navigate(e:KeyboardEvent) {
    const shifts:Record<string,number> = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}
    if (!Object.hasOwn(shifts,e.key)) return
    e.preventDefault()
    const next = new Date(year,month,cursor.getDate()+shifts[e.key])
    if (next.getFullYear()<1000 || next.getFullYear()>9999) return
    setCursor(next)
    focusDay()
  }

  return <div ref={wrapper} className="field date-field" onKeyDown={e => {
    if (open && e.key==='Escape') { e.preventDefault(); finish() }
  }}>
    <label htmlFor={id} className="label">{t('date')}</label>
    <div className="control">
      <input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={t('dateFormat')}
        maxLength={10} value={selected && touched ? displayDate(selected,locale) : value} aria-invalid={invalid} aria-describedby={invalid ? id+'-error' : undefined}
        onChange={e => {
          setTouched(false)
          const input = e.target.value
          onChange(locale === 'ja' ? input.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : input)
        }}
        onBlur={() => {setTouched(true); if (selected) onChange(displayDate(selected))}}
        onKeyDown={e => {
          if (e.key==='ArrowDown') { e.preventDefault(); show() }
          if (e.key==='Enter') e.currentTarget.blur()
        }}/>
      <button type="button" ref={trigger} aria-haspopup="dialog" aria-expanded={open}
        aria-label={t('chooseDate')} onClick={() => open ? finish() : show()}><CalendarDays size={18}/></button>
    </div>
    {invalid && <small id={id+'-error'} role="alert">{t('invalidDate')}</small>}
    {open && <div role="dialog" className="calendar" aria-label={t('chooseDate')}>
      <div className="month">
        <button type="button" aria-label={t('previousMonth')} onClick={()=>move(-1)}><ChevronLeft size={18}/></button>
        <strong aria-live="polite">{cursor.toLocaleDateString(locale,{month:'long',year:'numeric'})}</strong>
        <button type="button" aria-label={t('nextMonth')} onClick={()=>move(1)}><ChevronRight size={18}/></button>
      </div>
      <div className="days">
        {Array.from({length:7},(_,i)=><span key={i}>{new Date(2024,0,i+1).toLocaleDateString(locale,{weekday:'short'})}</span>)}
        {Array.from({length:days},(_,i)=>{
          const day = new Date(year,month,i+1)
          return <button type="button" key={i} style={i===0?{gridColumnStart:offset+1}:undefined}
            className="day" tabIndex={i+1===cursor.getDate()?0:-1} onKeyDown={navigate}
            aria-label={day.toLocaleDateString(locale,{dateStyle:'long'})}
            aria-pressed={!!selected && displayDate(selected)===displayDate(day)}
            aria-current={displayDate(today)===displayDate(day)?'date':undefined}
            onClick={()=>finish(day)}>{i+1}</button>
        })}
      </div>
      <div className="calendar-links">
        <button type="button" onClick={()=>{onChange('');finish()}}>{t('clear')}</button>
        <button type="button" onClick={()=>finish(today)}>{t('today')}</button>
      </div>
    </div>}
  </div>
}
