import assert from 'node:assert'
import { isCrossSiteMutation, safeRedirectPath } from './request-guards'

const SITE = 'https://app.example'
for (const ok of ['/', '/servers', '/tools?branch=a#x', '/update-password']) {
  assert.strictEqual(safeRedirectPath(ok, SITE), ok)
}
for (const bad of [
  null, '', 'https://evil.example', '//evil.example', '/\\evil.example', '\\\\evil.example',
  '@evil.example', '.evil.example', '/\t/evil.example', '/.//evil.example', 'javascript:alert(1)',
]) {
  assert.strictEqual(safeRedirectPath(bad, SITE), '/', `should reject ${bad}`)
}
assert.strictEqual(safeRedirectPath('https://app.example/update-password', SITE), '/update-password')
assert.strictEqual(safeRedirectPath('https://app.example.evil.example/x', SITE), '/')
assert.strictEqual(safeRedirectPath('https://app.example@evil.example/x', SITE), '/')
console.log('  ✓ safeRedirectPath only allows same-site paths')

const req = (method: string, headers: Record<string, string> = {}) =>
  new Request('https://app.example/api/x', { method, headers })

assert.strictEqual(isCrossSiteMutation(req('POST', { 'sec-fetch-site': 'same-origin' })), false)
assert.strictEqual(isCrossSiteMutation(req('POST', { 'sec-fetch-site': 'cross-site' })), true)
assert.strictEqual(isCrossSiteMutation(req('DELETE', { 'sec-fetch-site': 'same-site' })), true)
assert.strictEqual(isCrossSiteMutation(req('GET', { 'sec-fetch-site': 'cross-site' })), false)
assert.strictEqual(isCrossSiteMutation(req('POST')), false, 'non-browser clients pass through')
assert.strictEqual(isCrossSiteMutation(req('POST', { origin: 'https://evil.example', host: 'app.example' })), true)
assert.strictEqual(isCrossSiteMutation(req('POST', { origin: 'https://app.example', host: 'app.example' })), false)
assert.strictEqual(isCrossSiteMutation(req('POST', { origin: 'null', host: 'app.example' })), true)
console.log('  ✓ isCrossSiteMutation blocks other sites and allows the app itself')
