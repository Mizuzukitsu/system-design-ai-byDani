// Bundle the single-route preview so it can also be opened directly from disk.
import { readFile, writeFile } from 'node:fs/promises'
const read = (file) => readFile('build/' + file, 'utf8')
const html = await read('index.html')
const jsFile = html.match(/src="\.\/(assets\/[^"]+\.js)"/)?.[1]
const cssFile = html.match(/href="\.\/(assets\/[^"]+\.css)"/)?.[1]
if (!jsFile || !cssFile) throw Error('Expected one script and stylesheet in the preview')
const js = (await read(jsFile)).replaceAll('</script', '<\\/script')
const font = (await readFile('build/mono.woff2')).toString('base64')
const css = (await read(cssFile)).replace('../mono.woff2', 'data:font/woff2;base64,' + font)
const license = await read('OFL.txt')
const result = html
  .replace(/<link rel="preload".*?>/, '')
  .replace(/<script type="module".*?<\/script>/, () => '<script type="module">' + js + '</script>')
  .replace(/<link rel="stylesheet".*?>/, () => '<style>/*' + license + '*/' + css + '</style>')
await writeFile('build/L01.html', result)
