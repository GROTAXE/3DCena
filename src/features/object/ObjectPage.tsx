import { ObjectBoundary } from '../../components/ObjectBoundary'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Ruler, TriangleAlert } from 'lucide-react'
import type { Currency, Estimate } from '../../domain/cost'
import type { Model, ObjectSession, SizeInput, Unit } from '../../domain/object'
import { calculationPatch, dimensions, startSession } from '../../domain/objectEstimation'
import { boxVolume } from '../../domain/filament'
import { Select } from '../../components/Controls'
import { ModelUpload } from './ModelUpload'
import { ModelViewer } from './ModelViewer'
import { canTransfer, formatted, ObjectResultCard, SizeSettings } from './EstimateCards'

function Information({session,changeUnit}:{session:ObjectSession;changeUnit:(u:Unit)=>void}) {
  const {t,i18n}=useTranslation()
  const {model,unit,input}=session
  const a=model.analysis
  const fmt=(n:number)=>formatted(n,i18n.language)
  const items=[
    ['objects',fmt(a.objects)],['meshes',fmt(a.meshes)],['triangles',fmt(a.triangles)],['vertices',fmt(a.vertices)],
    ['width',fmt(input.width)+' '+t('units.mm')],['depth',fmt(input.depth)+' '+t('units.mm')],['height',fmt(input.height)+' '+t('units.mm')],
    ['envelope',fmt(boxVolume(input))+' '+t('units.volume')],
    ['solid',input.meshVolume===null?t('obj.unavailable'):fmt(input.meshVolume)+' '+t('units.volume')],
    ['status',t('obj.'+a.reliability)],
  ]
  return <section className="panel obj-info">
    <h2>{t('obj.info')}</h2>
    {model.format==='stl'? <>
      <Select label={t('obj.units')} value={unit}
        options={{mm:t('obj.mm'),cm:t('obj.cm'),m:t('obj.m'),inch:t('obj.inch')}}
        onChange={v=>changeUnit(v as Unit)}/>
      <p>{t('obj.stlUnits')}</p>
    </>:<p>{t(model.assumed?'obj.defaultUnit':'obj.declared',{unit:t('obj.'+unit)})}</p>}
    <dl>{items.map(([label,value])=><div key={label}><dt>{t('obj.'+label)}</dt><dd>{value}</dd></div>)}</dl>
    {input.meshVolume===null && <p className="notice"><TriangleAlert size={16}/> {t('obj.unreliable')}</p>}
    {a.warnings.map(code=><p className="notice" key={code}>{t('obj.warnings.'+code)}</p>)}
    <p>{t('obj.topology')}</p>
  </section>
}

export default function ObjectPage({job,currency,session,setSession,toFilament,apply}:{
  job:Estimate;currency:Currency;session:ObjectSession|null;setSession:(v:ObjectSession|null)=>void
  toFilament:()=>void;apply:(v:Partial<Estimate>)=>void
}) {
  const {t}=useTranslation()
  const [revision,setRevision]=useState(0)
  function load(model:Model){
    setRevision(n=>n+1)
    setSession(startSession(model,job))
  }
  function changeUnit(unit:Unit){
    if(session) setSession({...session,unit,input:{...session.input,...dimensions(session.model,unit)}})
  }
  function update(patch:Partial<SizeInput>){
    if(session) setSession({...session,input:{...session.input,...patch}})
  }
  return <div className={'object-page'+(session?' has-model':'')}>
    <div className="model-source">
      <ModelUpload model={session?.model} onLoad={load} clear={()=>setSession(null)}/>
      {session &&
        <ObjectBoundary key={revision} fallback={<p role="status">{t('obj.noGL')}</p>}>
          <ModelViewer positions={session.model.positions}/>
        </ObjectBoundary>
      }
    </div>
    {session ? <>
      <Information session={session} changeUnit={changeUnit}/>
      <SizeSettings currency={currency} input={session.input} update={update}/>
      <ObjectResultCard currency={currency} input={session.input}>
        <button className="button" onClick={toFilament}><Ruler/>{t('obj.toFilament')}</button>
        <button className="button primary" disabled={!canTransfer(session.input)}
          onClick={()=>apply(calculationPatch(session.input))}>{t('obj.toCalculator')}<ArrowRight/></button>
      </ObjectResultCard>
    </> : <p className="object-caption">{t('obj.intro')}</p>}
  </div>
}
