import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { marked } from 'marked'

const repo = 'https://github.com/GROTAXE/3DCena'
const site = 'https://grotaxe.github.io/3DCena/'
const chapters = ['README','quickstart','pricing','models','filament','reports','faq']
const read = file => readFileSync(file, 'utf8')
const version = JSON.parse(read('package.json')).version
const fileName = id => id === 'README' ? 'index.html' : id + '.html'
const output = 'dist/docs'
mkdirSync(output, { recursive: true })
cpSync('docs/assets', output + '/assets', { recursive: true })
cpSync('scripts/guide.css', output + '/guide.css')
cpSync('LICENSE','dist/LICENSE.txt')
cpSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', output + '/latin.woff2')
cpSync('node_modules/@fontsource-variable/inter/LICENSE', output + '/Inter-OFL.txt')

// Markdown links are relative to the source file on GitHub. Map the same links
// to sibling HTML pages, static downloads or the repository on Pages.
function link(path, source) {
  if (path.startsWith(site)) return relative(dirname(source), '.') + '/' + path.slice(site.length)
  if (/^(https?:|#)/.test(path)) return path
  const destination = join(dirname(source), path)
  if (!existsSync(destination)) throw Error(`Broken link in ${source}: ${path}`)
  if (destination === 'LICENSE') return relative(dirname(source), 'LICENSE.txt')
  if (!destination.startsWith('docs/')) return repo + '/blob/main/' + destination
  return path.replace(/README\.md$/, 'index.html').replace(/\.md$/, '.html')
}
const pages = chapters.map(id => {
  const source = 'docs/' + id + '.md'
  const md = read(source)
  const title = md.match(/^# (.+)$/m)[1]
  // The site shell supplies chapter and previous/next navigation.
  const body = md.slice(md.indexOf('\n\n'), md.lastIndexOf('\n---\n'))
  return { id, title, source, body }
})
pages.forEach(({ id, title, source, body }, i) => {
  const toc = []
  const html = marked.parse(body)
    .replace(/(src|href)="([^"]+)"/g, (_, key, path) => `${key}="${link(path,source)}"`)
    .replace(/<h2>(.*?)<\/h2>/g, (_, text) => {
      const anchor = 'section-' + (toc.length + 1)
      toc.push(`<a href="#${anchor}">${text}</a>`)
      return `<h2 id="${anchor}">${text}</h2>`
    })
    .replace(/<table>/g,'<div class="scroll"><table>').replace(/<\/table>/g,'</table></div>')
    .replace(/<img src="([^"]+)" alt="([^"]+)">/g, '<a class="photo" href="$1"><img src="$1" alt="$2"></a>')
    .replace(/<a href="([^"]+\.stl)">/g,'<a href="$1" download>')
  const list = pages.map((p,j) =>
    `<a href="${fileName(p.id)}" ${i===j?'aria-current="page"':''}><span>${String(j).padStart(2,'0')}</span>${p.title}</a>`).join('')
  const prev = pages[i-1], next = pages[i+1] || pages[0]
  const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${i ? title + " · 3DCena" : title}</title>
<meta name="description" content="${i ? title + ' · ' : ''}FDM print costs, STL and 3MF imports and report exports · 3DCena v${version}">
<meta property="og:image" content="${site}docs/assets/banner.jpeg">
<link rel="icon" href="../cube.svg">
<link rel="stylesheet" href="guide.css">
</head>
<body>
<header><div class="bar">
<a class="brand" href="index.html"><img src="../cube.svg" alt="">3DCena</a>
<span class="version">v${version}</span>
<a class="git" href="${repo}">GitHub</a>
<a class="app" href="../">Calculator ↗</a>
</div></header>
<div class="layout">
<aside><div class="rail"><div class="label">User guide</div><nav>${list}</nav>
<div class="label">On this page</div><div class="toc">${toc.join('')}</div></div></aside>
<main><details><summary>Contents</summary><nav>${list}</nav></details>
<article>${html}</article>
<footer>${prev?`<a href="${fileName(prev.id)}">← ${prev.title}</a>`:''}<a href="${fileName(next.id)}">${next.title} →</a></footer>
<div class="credits">3DCena · <a href="${repo}">GitHub</a> · <a href="../LICENSE.txt">Apache 2.0</a> · <a href="${repo}/blob/main/THIRD_PARTY.md">Credits</a></div>
</main></div>
</body></html>`
  writeFileSync(join(output, fileName(id)), page)
})
console.log(`Built ${chapters.length} guide pages in ${resolve(output)}`)
