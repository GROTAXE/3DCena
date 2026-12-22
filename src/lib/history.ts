import { businessDefaults, calculate, currencies, initial, powerProfiles, type Estimate, type Currency } from '../domain/cost.ts'
import { parseDate } from '../domain/date.ts'
import { materials } from '../domain/materials.ts'
import type { Format } from '../reports/report.ts'
import { createStorage } from './storage.ts'

export type Entry = {
  savedAt: number
  job: Estimate
  currency: Currency
  format: Format
}

function isEntry(value:unknown): value is Entry {
  if (!value || typeof value !== 'object') return false
  const {job,currency,format,savedAt} = value as Entry
  if (!job || typeof job !== 'object' || !Number.isSafeInteger(savedAt) || !Number.isFinite(new Date(savedAt).getTime())
    || typeof currency !== 'string' || !Object.hasOwn(currencies,currency)
    || !['docx','xlsx','pdf'].includes(format)) return false
  for (const key of Object.keys(initial) as (keyof Estimate)[]) {
    const field = job[key]
    if (typeof field !== typeof initial[key]) return false
    if (typeof field === 'number' && (!Number.isFinite(field) || field<0 || field>999999)) return false
    if (typeof field === 'string' && field.length>100) return false
  }
  if ((job.date && !parseDate(job.date)) || (job.powerProfile && !Object.hasOwn(powerProfiles,job.powerProfile))
    || (job.material && job.material !== 'custom' && !Object.hasOwn(materials,job.material))) return false
  try { calculate(job,currency); return true } catch { return false }
}

export function createHistoryStore(storage=createStorage()) {
  const key = 'history-v1'
  function read():Entry[] {
    const rows = storage.read<unknown[]>(key,Array.isArray,[])
    for (const row of rows) {
      // Older entries stored the entire printer name in one field.
      const job = (row as Entry | null)?.job
      if (job && typeof job === 'object') {
        for (const key of Object.keys(businessDefaults) as (keyof typeof businessDefaults)[]) {
          job[key] ??= businessDefaults[key]
        }
        job.printerModel ??= ''
        job.margin ??= 0
        job.useMargin ??= false
      }
    }
    return rows.filter(isEntry)
  }
  function commit(entries:Entry[]) {
    return storage.write(key,entries) ? entries : null
  }
  return {
    read,
    add(job:Estimate, currency:Currency, format:Format) {
      const entries = read()
      const savedAt = Math.max(Date.now(),(entries[0]?.savedAt ?? 0)+1)
      const snapshot = {...job, customMaterial:job.material==='custom' ? job.customMaterial : ''}
      return commit([{savedAt,job:snapshot,currency,format},...entries])
    },
    clear() {
      return storage.remove(key)
    },
    remove(savedAt:number) {
      return commit(read().filter(entry=>entry.savedAt!==savedAt))
    },
  }
}
