import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './i18n'
import App from './App'
import './style.css'
import './features/object/object.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
