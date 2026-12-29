import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

test('the index.html redirect cannot name another host', async () => {
  const caddyfile = await readFile(new URL('../deploy/Caddyfile', import.meta.url), 'utf8')
  const rule = caddyfile.match(/@index path_regexp index (\S+)\s+redir @index (\S+) 308/)
  assert.ok(rule, 'the index.html redirect is in place')
  const [pattern, target] = rule.slice(1)
  // Caddy matches the decoded path and only removes characters while cleaning it,
  // so checking the raw path is the stricter claim about the rule itself.
  const location = (path: string) => {
    const capture = decodeURIComponent(path).match(new RegExp(pattern))?.[1]
    return capture === undefined ? undefined : target.replaceAll('{re.index.1}', capture)
  }
  // A browser resolves each Location against the site; none of these may leave it.
  for (const path of [
    '//evil.example/index.html',
    '/%5Cevil.example/index.html',
    '/%09/evil.example/index.html',
    '/%09%5Cevil.example/index.html',
    '/%0A/evil.example/index.html',
  ]) {
    const to = location(path)
    assert.ok(to === undefined || new URL(to, 'https://enesoglu.com').origin === 'https://enesoglu.com', path)
  }
  // The site's own index.html addresses keep redirecting to their pages.
  assert.deepEqual(
    [location('/index.html'), location('/about/index.html'), location('/designs/index.html')],
    ['/', '/about/', '/designs/'],
  )
})
