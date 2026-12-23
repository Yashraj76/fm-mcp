import assert from 'assert'
import { api, ApiError, shouldRetryQuery } from './api-client'

async function run() {
  const realFetch = globalThis.fetch
  const realTimeout = AbortSignal.timeout
  try {
    // A server that never answers must surface an error, not hang the loader.
    AbortSignal.timeout = () => realTimeout.call(AbortSignal, 20)
    globalThis.fetch = ((_url: string, init?: RequestInit) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal!.reason))
    })) as typeof fetch
    // The abort timer does not keep Node alive on its own.
    const keepAlive = setInterval(() => {}, 10)
    await assert.rejects(api.get('/slow'), (e: unknown) => e instanceof ApiError && e.code === 'TIMEOUT')
    clearInterval(keepAlive)
    console.log('  ✓ Reads that never finish fail with TIMEOUT')

    // Mutations can legitimately run for minutes (AI generation).
    let postSignal: unknown = 'unset'
    globalThis.fetch = (async (_url: string, init?: RequestInit) => {
      postSignal = init?.signal
      return new Response(JSON.stringify({ success: true, data: 1 }))
    }) as typeof fetch
    assert.strictEqual(await api.post('/generate', {}), 1)
    assert.strictEqual(postSignal, undefined)
    console.log('  ✓ Mutations have no default timeout')

    assert.strictEqual(shouldRetryQuery(0, new ApiError('x', 500)), true)
    assert.strictEqual(shouldRetryQuery(1, new ApiError('x', 500)), false)
    assert.strictEqual(shouldRetryQuery(0, new ApiError('x', 404)), false)
    assert.strictEqual(shouldRetryQuery(0, new ApiError('x', 0, 'TIMEOUT')), false)
    assert.strictEqual(shouldRetryQuery(0, new TypeError('network')), true)
    console.log('  ✓ Retry only network and 5xx errors, once')
  } finally {
    globalThis.fetch = realFetch
    AbortSignal.timeout = realTimeout
  }
}

run().catch((e) => { console.error(e); process.exit(1) })
