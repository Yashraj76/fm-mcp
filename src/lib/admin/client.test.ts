import assert from 'node:assert'
import { FMAdminClient } from './client'
import { encrypt } from '../crypto'
import { fetchODataMetadata } from '../filemaker/odata-metadata'

async function main() {
  delete process.env.SSRF_ALLOW_PRIVATE_HOSTS
  const realFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = (async () => { calls++; return new Response('{}') }) as typeof fetch
  try {
    for (const host of ['127.0.0.1', 'http://169.254.169.254', '10.0.0.5', 'localhost']) {
      const client = new FMAdminClient({
        host, port: 443, adminUsername: 'a', adminPasswordEncrypted: encrypt('p'), sslVerify: true,
      } as ConstructorParameters<typeof FMAdminClient>[0])
      await assert.rejects(client.login(), /not allowed/, `admin client must refuse ${host}`)
      await client.close()

      const meta = await fetchODataMetadata({
        host, port: 443, database: 'd', username: 'u', password: encrypt('p'), sslVerify: true,
      } as Parameters<typeof fetchODataMetadata>[0])
      assert.deepStrictEqual(meta.meta, {})
    }
    assert.strictEqual(calls, 0, 'no request may leave for an internal host')
    console.log('  ✓ Admin API and OData refuse internal hosts before sending credentials')
  } finally {
    globalThis.fetch = realFetch
  }
}
main().catch((e) => { console.error(e); process.exit(1) })
