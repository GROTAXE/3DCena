import { en } from './en.ts'
import de from './de.ts'
import es from './es.ts'
import ru from './ru.ts'
import uk from './uk.ts'
import cs from './cs.ts'
import pl from './pl.ts'
import ja from './ja.ts'

export const translations = { en, de, es, ru, uk, cs, pl, ja }
export type Language = keyof typeof translations

export const languages: Record<Language, string> = {
  en: 'English', de: 'Deutsch', es: 'Español', ru: 'Русский', uk: 'Українська',
  cs: 'Čeština', pl: 'Polski', ja: '日本語',
}

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && Object.hasOwn(translations, value)
}
