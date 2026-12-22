import { strToU8, zipSync } from 'fflate'
import type { Entry } from '../lib/history.ts'
import { reportName } from './report.ts'

export async function historyArchive(
  entries: readonly Entry[],
  render: (entry: Entry) => Promise<Blob>,
  onProgress: (completed: number) => void,
) {
  const files: Record<string,Uint8Array> = { 'history.json': strToU8(JSON.stringify(entries, null, 2)) }
  // Render one file at a time. Numbering keeps duplicate project names distinct.
  for (const [index,entry] of entries.entries()) {
    const number = String(index+1).padStart(4,'0')
    const name = reportName(entry.job.project,entry.format)
    const blob = await render(entry)
    files[number + ' - ' + name] = new Uint8Array(await blob.arrayBuffer())
    onProgress(index+1)
  }
  // PDF and Office documents are already compressed.
  const bytes = zipSync(files, {level:0})
  return new Blob([new Uint8Array(bytes)], {type:'application/zip'})
}
