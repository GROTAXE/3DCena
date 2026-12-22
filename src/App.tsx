import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { ArrowUpRight, Box, Calculator as CalculatorIcon, Clock3, CircleHelp, Menu, Moon, Ruler, Sun } from 'lucide-react'
import { languages } from './locales'
import { initial, currencies, type Currency, type Estimate } from './domain/cost'
import { Calculator } from './components/Calculator'
import { History } from './components/History'
import { createHistoryStore, type Entry } from './lib/history'
import type { Format } from './reports/report'
import { Help } from './components/Help'
import { ObjectBoundary } from './components/ObjectBoundary'
import type { ObjectSession } from './domain/object'
import { overwrites } from './domain/objectEstimation'
import { Filament } from './components/Filament'
import { Logo } from './components/Logo'
import { Artwork } from './components/Graphics'
import { Dialog, Select, Switch } from './components/Controls'

const ObjectPage = lazy(()=>import('./features/object/ObjectPage'))
const historyStore = createHistoryStore()
const pages = {calculator:CalculatorIcon, filament:Ruler, object:Box, history:Clock3, help:CircleHelp}
type Page = keyof typeof pages
const pageFromHash = () => {
  const page = location.hash.slice(1)
  return Object.hasOwn(pages,page) ? page as Page : 'calculator'
}

export default function App() {
  const {t, i18n} = useTranslation()
  const [session,setSession] = useState<ObjectSession|null>(null)
  const [fromObject,setFromObject] = useState(false)
  const [job,setJob] = useState(initial)
  const [currency,setCurrency] = useState<Currency>('EUR')
  const [theme,setTheme] = useState('dark')
  const content = useRef<HTMLElement>(null)
  const [page,setPage] = useState<Page>(pageFromHash)
  const [entries,setEntries] = useState(historyStore.read)
  const [storageError,setStorageError] = useState('')
  const [menuOpen,setMenuOpen] = useState(false)
  useEffect(() => {
    const navigate = () => {
      const next = pageFromHash()
      if (next !== 'filament') setFromObject(false)
      setPage(next)
      setMenuOpen(false)
      content.current?.scrollTo(0,0)
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange', navigate)
    const refresh = () => setEntries(historyStore.read())
    window.addEventListener('storage',refresh)
    return () => {
      window.removeEventListener('hashchange',navigate)
      window.removeEventListener('storage',refresh)
    }
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name=color-scheme]')?.setAttribute('content','only ' + theme)
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',theme==='dark'?'#090f15':'#ffffff')
  }, [theme])
  function recordExport(format:Format) {
    const saved = historyStore.add(job,currency,format)
    if (saved) setEntries(saved)
    setStorageError(saved ? '' : 'historyWriteError')
  }
  function removeEntry(savedAt:number) {
    const saved = historyStore.remove(savedAt)
    if (saved) setEntries(saved)
    setStorageError(saved ? '' : 'historyRemoveError')
  }
  function clearHistory() {
    const cleared = historyStore.clear()
    if (cleared) setEntries([])
    setStorageError(cleared ? '' : 'clearHistoryError')
  }
  function restore(entry:Entry) {
    setJob(entry.job)
    setCurrency(entry.currency)
    location.hash = 'calculator'
  }
  function apply(patch: Partial<Estimate>) {
    if (overwrites(job,patch) && !window.confirm(t('obj.overwrite'))) return
    setJob({...job,...patch})
    setMenuOpen(false)
    if (page !== 'calculator') location.hash = 'calculator'
  }

  const preferences = <div className="preferences">
    <Select label={t('language')} hideLabel icon={<span className="flag" aria-hidden="true"/>}
      value={i18n.language} options={languages} onChange={v => void i18n.changeLanguage(v)}/>
    <Select label={t('currency')} hideLabel value={currency}
      options={Object.fromEntries(Object.entries(currencies).map(([v,symbol]) => [v,v+' ('+symbol+')']))}
      onChange={v => setCurrency(v as Currency)}/>
    <Switch label={t('theme')} choices={{
      light:<><Sun/><span className="sr-only">{t('light')}</span></>,
      dark:<><Moon/><span className="sr-only">{t('dark')}</span></>
    }} value={theme} onChange={setTheme}/>
  </div>
  const footer = <footer>
    3DCena v.0.1.0
    <small>{t('slogan')}</small>
    <a className="profile-link" href="https://github.com/GROTAXE" target="_blank" rel="noopener noreferrer">
      GROTAXE <ArrowUpRight size="1.15em" aria-hidden="true"/>
    </a>
    <div className="stripes"/>
  </footer>
  const sidebar = <div className="sidebar">
    <Logo/>
    <nav>{Object.entries(pages).map(([key,Icon]) => <a href={'#'+key} key={key} aria-current={page===key ? 'page':undefined}
      onClick={() => setMenuOpen(false)}><Icon/><span>{t(key)}</span></a>)}</nav>
    {footer}
  </div>
  const calculator = page === 'calculator'
  return <div className="shell">
    <aside className="desktop-nav">{sidebar}</aside>
    <div className="mobile-header">
      <Logo/><button aria-label={t('menu')} onClick={() => setMenuOpen(true)}><Menu/></button>
    </div>
    <div className="workspace">
      <div className="header-row">
        <header>
          <h1 className="page-title" id="page-title">
            {calculator ? <Trans i18nKey="title" components={{accent:<span/>}}/> : t(page)}
          </h1>
          {preferences}
        </header>
      </div>
      <main ref={content} aria-labelledby="page-title">
        {storageError && <p className="storage-warning" role="alert">{t(storageError)}
          <button aria-label={t('close')} onClick={()=>setStorageError('')}>×</button></p>}
        {calculator && <Calculator currency={currency} job={job} setJob={setJob} onExport={recordExport}/>}
        {page==='object' && <ObjectBoundary fallback={<p role="alert">{t('obj.errors.processing')}</p>}>
          <Suspense fallback={<p role="status">{t('loading')}</p>}>
            <ObjectPage job={job} currency={currency} apply={apply} session={session} setSession={setSession}
              toFilament={()=>{setFromObject(true);location.hash='filament'}}/>
          </Suspense>
        </ObjectBoundary>}
        {page==='filament' && <Filament job={job} apply={apply} currency={currency} source={session?.input} fromObject={fromObject}/>}
        {page==='history' && <History entries={entries} open={restore} remove={removeEntry} clear={clearHistory}/>}
        {page==='help' && <Help/>}
        {!calculator && <a className="back" href="#calculator">← {t('back')}</a>}
      </main>
    </div>
    <Artwork/>
    {footer}
    {menuOpen && <Dialog title={t('menu')} drawer onClose={() => setMenuOpen(false)}>
      {sidebar}
    </Dialog>}
  </div>
}
