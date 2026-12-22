import { useEffect, useRef, useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, FileBox, RefreshCw, Upload, X } from 'lucide-react'
import type { Model } from '../../domain/object'
import { limits, validateFile } from './limits'

export function ModelUpload({model,onLoad,clear}:{model?:Model;onLoad:(m:Model)=>void;clear:()=>void}) {
  const {t,i18n}=useTranslation()
  const picker=useRef<HTMLInputElement>(null)
  const cancel=useRef<()=>void>(()=>{})
  const [hover,setHover]=useState(false)
  const [stage,setStage]=useState('')
  const [percent,setPercent]=useState<number>()
  const [error,setError]=useState('')
  useEffect(()=>()=>cancel.current(),[])
  function importFile(file:File) {
    cancel.current()
    setError('')
    setPercent(undefined)
    setStage('reading')
    const reader=new FileReader()
    let worker:Worker|undefined
    let disposed=false
    const timer=setTimeout(()=>fail('timeout'),limits.timeout)
    cancel.current=()=>{
      disposed=true
      cancel.current=()=>{}
      clearTimeout(timer)
      if(reader.readyState===FileReader.LOADING) reader.abort()
      worker?.terminate()
    }
    function fail(message:string){
      if(disposed) return
      cancel.current()
      setStage('')
      setError(/^[a-zA-Z]{1,24}$/.test(message) && i18n.exists('obj.errors.'+message)?message:'malformed')
    }
    reader.onprogress=e=>{if(!disposed && e.lengthComputable)setPercent(Math.round(100*e.loaded/e.total))}
    reader.onerror=()=>fail('readError')
    reader.onload=()=>{
      if(disposed)return
      try {
        const buffer=reader.result as ArrayBuffer
        setStage('parsing')
        worker=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'})
        worker.onerror=()=>fail('processing')
        worker.onmessageerror=()=>fail('processing')
        worker.onmessage=({data})=>{
          if(disposed) return
          if(data.error) return fail(data.error)
          if(data.stage) return setStage(data.stage)
          cancel.current()
          setStage('')
          onLoad(data.model)
        }
        worker.postMessage({name:file.name,buffer},[buffer])
      } catch {fail('processing')}
    }
    try {
      validateFile(file.name,file.size)
      reader.readAsArrayBuffer(file)
    } catch (e){fail(e instanceof Error?e.message:'readError')}
  }
  function drop(e:DragEvent) {
    e.preventDefault()
    setHover(false)
    if(e.dataTransfer.files.length===1) importFile(e.dataTransfer.files[0])
    else {cancel.current();setStage('');setError('single')}
  }
  const browse=()=>picker.current?.click()
  return <section className={'panel uploader'+(hover?' dragging':'')} onDrop={drop}
    onDragOver={e=>{e.preventDefault();setHover(true)}} onDragLeave={e=>{
      if(!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget))setHover(false)
    }}>
    <input className="hidden" type="file" accept=".stl,.3mf" ref={picker} aria-label={t('obj.browse')}
      onChange={e=>{const file=e.target.files?.[0];if(file) importFile(file);e.target.value=''}}/>
    {stage ? <div className="file-line" role="status">
      <div><strong>{t('obj.'+stage)}</strong><progress max="100" value={stage==='reading'?percent:undefined}/></div>
      <button onClick={()=>{cancel.current();setStage('')}}>{t('cancel')}</button>
    </div> : model ? <div className="file-line">
      <FileBox/><div><strong>{model.name}</strong>
        <small>{model.format.toUpperCase()} · {t('obj.fileSize',{size:(model.size/1024).toLocaleString(i18n.language,{maximumFractionDigits:2})})}</small>
      </div>
      <button className="button" onClick={browse}><RefreshCw/>{t('obj.replace')}</button>
      <button aria-label={t('obj.remove')} title={t('obj.remove')} onClick={()=>{setError('');clear()}}><X/></button>
    </div> : <div className="drop-area">
      <div className="drop-icon"><Box strokeWidth={1.35}/></div>
      <h2>{t('obj.drop')}</h2>
      <p>{t('obj.support',{size:limits.file/1024/1024})}</p>
      <button className="button primary" onClick={browse}><Upload/>{t('obj.browse')}</button>
      <small>{t('obj.private')}</small>
    </div>}
    {error && <p className="import-error" role="alert">{t('obj.errors.'+error)} {model && t('obj.kept')}</p>}
  </section>
}
