import {readFileSync, writeFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
const asset=path=>'data:image/'+(path.endsWith('svg')?'svg+xml':'webp')+';base64,'+readFileSync('dist'+path).toString('base64')
const inline=html.replace(/<script type="module"[^>]+src="([^"]+)"><\/script>/, (_,path)=>'<script type="module">'+readFileSync('dist'+path,'utf8').replaceAll('</script>', '<\\/script>')+'</script>')
.replace(/<link rel="stylesheet"[^>]+href="([^"]+)">/, (_,path)=>'<style>'+readFileSync('dist'+path,'utf8')+'</style>')
.replace(/<link rel="preload".+?>/g,'')
.replace(/\/(celebration\.webp|horizon\.webp|lettering\.webp|spark\.svg)/g,asset)
writeFileSync(process.argv[2] ?? 'Happy-New-Year-2027.html',inline)
