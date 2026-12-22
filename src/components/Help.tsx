import {
  ArrowRightLeft, Box, BriefcaseBusiness, Calculator, ChevronDown, Clock3, Download,
  Layers, Percent, Plug, Ruler, Scan, Settings, TriangleAlert,
} from 'lucide-react'
import { Trans, useTranslation } from 'react-i18next'
import { limits } from '../features/object/limits'

const topics = [
  ['gettingStarted',Calculator], ['material',Layers], ['weight',Ruler],
  ['object',Box], ['geometry',Scan], ['importError',TriangleAlert], ['transfer',ArrowRightLeft],
  ['energy',Plug], ['work',BriefcaseBusiness], ['pricing',Percent],
  ['download',Download], ['history',Clock3], ['units',Settings],
] as const

const links = {
  calculatorLink:<a href="#calculator"/>, filamentLink:<a href="#filament"/>,
  objectLink:<a href="#object"/>, historyLink:<a href="#history"/>,
}

export function Help() {
  const {t,i18n} = useTranslation()
  const values = {size:limits.file / 1024 / 1024, triangles:limits.triangles.toLocaleString(i18n.language)}
  return <section className="panel help">
    <h2>{t('helpTitle')}</h2>
    <p className="mb-4 help-answer"><a href={import.meta.env.DEV ? "https://grotaxe.github.io/3DCena/docs/" : "./docs/"} target="_blank" rel="noopener noreferrer" lang="en">3DCena guide ↗</a></p>
    {topics.map(([key,Icon],index) =>
      <details key={key} open={index===0}>
        <summary><Icon size={20}/>{t('guide.'+key+'.question')}<ChevronDown size={18}/></summary>
        <div className="help-answer">
          <p><Trans i18nKey={'guide.'+key+'.answer'} components={links} values={values}/></p>
          {key==='history' && <p>{t('archiveInfo')}</p>}
          <p><Trans i18nKey={'guide.'+key+'.detail'} components={links} values={values}/></p>
        </div>
      </details>)}
  </section>
}
