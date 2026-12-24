import assert from 'assert'
import { MODEL_MAP, currentModel, outputLimit, THINKING_ROOM } from './models'

assert.strictEqual(currentModel('anthropic', 'claude-sonnet-4-5'), 'claude-sonnet-5-6')
assert.strictEqual(currentModel('anthropic', 'claude-opus-4-5-20251101'), 'claude-opus-5-6')
assert.strictEqual(currentModel('anthropic', 'claude-3-5-haiku-20241022'), 'claude-haiku-5-5')
assert.strictEqual(currentModel('anthropic', 'claude-3-opus-20240229'), 'claude-opus-5-6')
assert.strictEqual(currentModel('anthropic', 'claude-opus-5-6'), 'claude-opus-5-6')
assert.strictEqual(currentModel('custom', 'claude-sonnet-4-5'), 'claude-sonnet-4-5', 'only Anthropic itself retired it')
for (const m of MODEL_MAP.anthropic) assert.strictEqual(currentModel('anthropic', m), m, `${m} is offered, so must be current`)
assert.strictEqual(outputLimit('anthropic', 2000), 2000 + THINKING_ROOM)
assert.strictEqual(outputLimit('openai', 2000), 2000)
console.log('✓ AI model tests passed')
