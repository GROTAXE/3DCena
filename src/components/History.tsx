import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Clock3, FileArchive, Trash2 } from 'lucide-react'
import { displayDate, parseDate } from '../domain/date'
import { calculate } from '../domain/cost'
import { printerName } from '../domain/catalog'
import { materialName } from '../domain/materials'
import type { Entry } from '../lib/history'
import { Dialog } from './Controls'
import { downloadFile, makeReport, renderReport } from '../reports/report'

export function History({entries, open, remove, clear}: {
  entries:Entry[]; open:(entry:Entry)=>void; remove:(savedAt:number)=>void; clear:()=>void
}) {
  const {t,i18n} = useTranslation()
  const [confirm,setConfirm] = useState<number>()
  const time = new Intl.DateTimeFormat(i18n.language,{dateStyle:'medium',timeStyle:'short'})
  const [confirmClear,setConfirmClear] = useState(false)
  const [completed,setCompleted] = useState<number>()
  const [error,setError] = useState(false)
  const busy = completed !== undefined
  const disabled = busy || !entries.length
  async function saveHistory() {
    const language = i18n.language
    const translate = i18n.getFixedT(language)
    setCompleted(0)
    setError(false)
    try {
      const {historyArchive} = await import('../reports/archive')
      const zip = await historyArchive(entries, ({job,currency,format}) =>
        renderReport(makeReport(job,currency,language,translate),format), setCompleted)
      downloadFile(zip, '3DCena - History.zip')
    } catch (reason) {
      console.error(reason)
      setError(true)
    } finally { setCompleted(undefined) }
  }
  return <section className="panel history">
    <div className="history-tools">
      <div>
        {!entries.length && <h2 className="flex items-center gap-3"><Clock3/>{t('emptyHistory')}</h2>}
        <p>{t(entries.length ? 'archiveInfo' : 'historyInfo')}</p>
      </div>
      <div className="history-actions">
        <button className="button primary" disabled={disabled} onClick={saveHistory}>
          <FileArchive/>{t('saveHistory')}
        </button>
        <button className="button delete" disabled={disabled} onClick={()=>{
          setConfirm(undefined)
          setConfirmClear(true)
        }}><Trash2/>{t('clearHistory')}</button>
      </div>
    </div>
    {busy && <p role="status">{t('archiveProgress',{completed,total:entries.length})}</p>}
    {error && <p role="alert">{t('exportError')}</p>}
    {confirmClear && <Dialog title={t('clearHistory')} onClose={()=>setConfirmClear(false)}>
      <div className="panel history-confirm">
        <h2>{t('clearHistory')}</h2>
        <p>{t('clearHistoryPrompt')}</p>
        <div className="history-actions">
          <button className="button" onClick={()=>setConfirmClear(false)}>{t('cancel')}</button>
          <button className="button confirm-delete" onClick={()=>{
            setConfirmClear(false)
            setError(false)
            clear()
          }}>{t('ok')}</button>
        </div>
      </div>
    </Dialog>}
    <ul>{entries.map(entry=>{
      const {job,currency,format,savedAt} = entry
      const date = parseDate(job.date)
      const title = job.project.trim() || t('untitled')
      const price = new Intl.NumberFormat(i18n.language,{style:'currency',currency,currencyDisplay:'code'})
      return <li key={savedAt}>
        <div className="history-info">
          <div className="flex items-center gap-3">
            <span className="file-format">{format.toUpperCase()}</span>
            <time dateTime={new Date(savedAt).toISOString()}>{time.format(savedAt)}</time>
          </div>
          <h2>{title}</h2>
          <p>{[date && displayDate(date,i18n.language),materialName(job),job.brand,printerName(job)].filter(Boolean).join(' · ')}</p>
        </div>
        <strong>{price.format(calculate(job,currency).final)}</strong>
        <div className="history-actions">
          {confirm===savedAt ? <>
            <button className="button" onClick={()=>setConfirm(undefined)}>{t('cancel')}</button>
            <button className="button delete" disabled={busy} onClick={()=>{remove(savedAt);setConfirm(undefined)}}>{t('remove')}</button>
          </> : <>
            <button className="button" onClick={()=>open(entry)}>{t('open')} <ArrowRight/></button>
            <button className="button delete" disabled={busy} aria-label={t('deleteEntry',{title})}
              onClick={()=>setConfirm(savedAt)}><Trash2/></button>
          </>}
        </div>
      </li>
    })}</ul>
  </section>
}
