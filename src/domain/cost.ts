import { printerName } from './catalog.ts'
import { materialName } from './materials.ts'

export const currencies = { EUR: '€', USD: '$', CZK: 'Kč', UAH: '₴', PLN: 'zł', GBP: '£', JPY: '¥' }
export type Currency = keyof typeof currencies
export const powerProfiles = { 'FDM (0.4 mm)': 120, 'FDM (0.6 mm)': 150 }

// Jobs created before these switches existed included all five fields.
export const businessDefaults = {
  workEnabled:true, hourlyEnabled:true, wearEnabled:true, packagingEnabled:true, pricingEnabled:true,
}

export const initial = {
  ...businessDefaults,
  project: '', date: '', note: '', material: '', customMaterial: '', brand: '',
  price: 0, grams: 0, waste: 0,
  printer: '', printerModel: '', powerProfile: '' as keyof typeof powerProfiles | '',
  hours: 0, minutes: 0, automatic: false, watts: 0, electricity: 0,
  work: 0, hourly: 0, wear: 0, packaging: 0, markup: 0, margin: 0, useMargin:false, taxed: false, tax: 0,
}
export type Estimate = typeof initial

export function averagePower(job: Estimate) {
  if (!job.automatic) return job.watts
  return job.powerProfile ? powerProfiles[job.powerProfile] : 0
}

export function calculate(job: Estimate, currency: Currency) {
  const scale = currency === 'JPY' ? 1 : 100
  // Round each invoice line before summing, so displayed amounts reconcile.
  const units = (amount: number) => {
    const scaled = amount * scale
    const value = Math.round(scaled + Number.EPSILON * scaled)
    if (!Number.isSafeInteger(value) || amount < 0) throw new RangeError('Invalid amount')
    return value
  }
  for (const n of Object.values(job)) {
    if (typeof n === 'number' && (!Number.isFinite(n) || n < 0)) throw new RangeError('Invalid input')
  }
  const watts = averagePower(job)
  const costs = {
    materialCost: units(job.price * job.grams * (1 + job.waste / 100) / 1000),
    electricityCost: units(watts / 1000 * (job.hours + job.minutes / 60) * job.electricity),
    ...(job.workEnabled && job.hourlyEnabled && {labor:units(job.work / 60 * job.hourly)}),
    ...(job.wearEnabled && {wear:units(job.wear)}),
    ...(job.packagingEnabled && {packaging:units(job.packaging)}),
  }
  const total = Object.values(costs).reduce((a,b) => a+b, 0)
  if (job.pricingEnabled && job.useMargin && job.margin >= 100) throw new RangeError('Margin must be below 100%')
  const before = !job.pricingEnabled ? total : units(job.useMargin
    ? total / scale * 100 / (100 - job.margin)
    : total / scale * (1 + job.markup / 100))
  const tax = job.taxed ? units(before / scale * job.tax / 100) : 0
  if (!Number.isSafeInteger(before + tax)) throw new RangeError('Invalid total')
  return {
    items: Object.entries(costs).map(([label, amount]) => ({label, value: amount / scale})),
    showBefore:job.pricingEnabled || job.taxed,
    total: total / scale, before: before / scale, tax: tax / scale, final: (before + tax) / scale,
  }
}

export interface ExportRow {
  label: string
  value: string | number
  unit?: string
  amount?: boolean
}

export function exportRows(job: Estimate, currency: Currency): ExportRow[] {
  const result = calculate(job, currency)
  return [
    {label:'project', value:job.project}, {label:'date', value:job.date}, {label:'note', value:job.note},
    {label:'currency', value:currency}, {label:'material', value:materialName(job)},
    {label:'brand', value:job.brand}, {label:'price', value:job.price, unit:currency},
    {label:'grams', value:job.grams, unit:'g'}, {label:'waste', value:job.waste, unit:'%'},
    {label:'printer', value:printerName(job)},
    {label:'hours', value:job.hours, unit:'h'}, {label:'minutes', value:job.minutes, unit:'min'},
    {label:job.automatic ? 'autoWatts' : 'watts', value:averagePower(job), unit:'W'},
    {label:'electricity', value:job.electricity, unit:currency + '/kWh'},
    ...(job.workEnabled ? [{label:'work', value:job.work, unit:'min'}] : []),
    ...(job.hourlyEnabled ? [{label:'hourly', value:job.hourly, unit:currency + '/h'}] : []),
    ...result.items.map(item => ({...item, amount:true})),
    {label:'total', value:result.total, amount:true},
    ...(job.pricingEnabled ? [{
      label:job.useMargin?'margin':'markup', value:job.useMargin?job.margin:job.markup, unit:'%',
    }] : []),
    ...(result.showBefore ? [{label:'before', value:result.before, amount:true}] : []),
    ...(job.taxed ? [
      {label:'taxPercent', value:job.tax},
      {label:'tax', value:result.tax, amount:true},
    ] : []),
    {label:'final', value:result.final, amount:true},
  ]
}
