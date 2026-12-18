// Each offline preview starts at its lesson and keeps the full course navigation.
import { readFile, writeFile } from 'node:fs/promises'
import { lessons } from '../src/lessons.ts'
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
for (const id of Object.keys(lessons)) {
  await writeFile(
    'build/' + id + '.html',
    result.replace('<html lang="en">', '<html lang="en" data-start="' + id + '">'),
  )
}
