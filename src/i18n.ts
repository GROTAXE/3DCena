import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { createStorage } from './lib/storage'
import { isLanguage, translations } from './locales'

const preferences = createStorage()
const resources = Object.fromEntries(
  Object.entries(translations).map(([code, translation]) => [code, { translation }]),
)

i18n.on('languageChanged', language => {
  document.documentElement.lang = language
  document.title = i18n.t('title').replace(/<\/?accent>/g, '') + ' · 3DCena'
  document.querySelector('meta[name=description]')?.setAttribute('content', i18n.t('estimateTitle') + ' · 3DCena')
})

void i18n.use(initReactI18next).init({
  lng: preferences.read('language', isLanguage, 'en'),
  fallbackLng: 'en',
  resources,
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', language => {
  if (isLanguage(language)) preferences.write('language', language)
})

export default i18n
