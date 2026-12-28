import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const site = await readFile('deploy/Caddyfile', 'utf8')
const caddy = spawn(process.env.SITE_CADDY, ['run', '--config', '-', '--adapter', 'caddyfile'], {
  env: { ...process.env, SITE_ROOT: resolve('build').replaceAll('\\', '/') },
  stdio: ['pipe', 'inherit', 'inherit'],
})
caddy.stdin.end(`{\n\tadmin off\n}\n${site.replace('enesoglu.com {', 'http://127.0.0.1:4317 {')}`)
caddy.on('close', (code) => { process.exitCode = code ?? 1 })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => caddy.kill(signal))
