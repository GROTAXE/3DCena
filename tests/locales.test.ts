import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createInstance } from 'i18next'
import { isLanguage, languages, translations } from '../src/locales/index.ts'
import { initial } from '../src/domain/cost.ts'
import { displayDate, parseDate } from '../src/domain/date.ts'
import { makeReport } from '../src/reports/report.ts'

function messages(obj:object, prefix=''): Record<string,string> {
  const result:Record<string,string> = {}
  for (const [key,value] of Object.entries(obj)) {
    if (typeof value === 'string') result[prefix+key] = value
    else Object.assign(result,messages(value,prefix+key+'.'))
  }
  return result
}

test('the language picker only offers complete, supported locales',()=>{
  assert.deepEqual(Object.keys(languages),Object.keys(translations))
  for (const value of ['constructor','__proto__','xx',null,1]) assert.equal(isLanguage(value),false)
})

const source = messages(translations.en)
const tokens = (s:string) => s.match(/{{\w+}}|<\/?(?:\w+Link|accent)>/g)?.sort() ?? []
for (const [language,translation] of Object.entries(translations)) {
  test(language+' includes all messages, placeholders and navigation links',()=>{
    assert.ok(isLanguage(language))
    const localized = messages(translation)
    assert.deepEqual(Object.keys(localized).sort(),Object.keys(source).sort())
    for(const [key,value] of Object.entries(localized)) {
      assert.ok(value.trim(),key)
      assert.deepEqual(tokens(value),tokens(source[key]),key)
      assert.equal(value.split('<strong>').length,value.split('</strong>').length,key)
    }
  })
  test(language+' preserves input values while localizing reports',async()=>{
    const i18n=createInstance()
    await i18n.init({lng:language,resources:{[language]:{translation}},fallbackLng:false})
    const job={...initial,date:'21.12.2026',project:'試作 №1',grams:250.5,price:20,wearEnabled:false,wear:12}
    const report=makeReport(job,'EUR',language,key=>i18n.t(key))
    const row=(key:string)=>report.rows.find(r=>r.key===key)
    assert.equal(report.title,translation.estimateTitle)
    assert.equal(row('project')?.text,job.project)
    assert.equal(row('grams')?.raw,250.5)
    assert.equal(row('grams')?.text,(250.5).toLocaleString(language))
    assert.equal(row('grams')?.label,translation.grams+' ('+translation.units.gram+')')
    assert.equal(row('date')?.text,language==='ja'?'2026-12-21':language==='es'?'21/12/2026':'21.12.2026')
    assert.equal(displayDate(parseDate(row('date')!.text)!),job.date)
    assert.equal(row('wear'),undefined)
    assert.equal(row('final')?.raw,5.01)
    assert.equal(row('final')?.label,translation.final)
  })
}
