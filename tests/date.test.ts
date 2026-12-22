import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseDate, displayDate } from '../src/domain/date.ts'

test('manual dates and the calendar use the same local day', () => {
  for (const input of ['2024-02-29','29.02.2024','29022024','29/2/2024']) {
    assert.equal(displayDate(parseDate(input)!), '29.02.2024')
  }
})

test('incomplete and impossible dates do not roll into a different month', () => {
  for (const input of ['','31.04.2026','29.02.2025','32.12.2026','01.00.2026','1/2','1.2.0000']) {
    assert.equal(parseDate(input),null)
  }
})
