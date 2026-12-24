/** Models offered in Settings. Newest first; the first entry is the suggested one. */
export const MODEL_MAP: Record<string, string[]> = {
  openai: ['gpt-4', 'gpt-4o', 'gpt-4-turbo', 'gpt-4o-mini', 'gpt-3.5-turbo'],
  anthropic: ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'],
  google: ['gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-2.0-flash'],
  ollama: ['llama3.2', 'codellama', 'mistral', 'mixtral', 'qwen2.5-coder'],
  custom: [],
}

// Retired (or, for Opus 4.5, about to be) models this app used to offer, and the
// current model of the same tier. Saved settings may still name the old ones.
const REPLACED_MODELS: [RegExp, string][] = [
  [/^claude-sonnet-4-5(-\d{8})?$/, 'claude-sonnet-5-6'],
  [/^claude-opus-4-5(-\d{8})?$/, 'claude-opus-5-6'],
  [/^claude-3-opus-\d{8}$/, 'claude-opus-5-6'],
  [/^claude-3-5-haiku-\d{8}$/, 'claude-haiku-5-5'],
]

/** The model to actually use for a saved model name. */
export function currentModel(provider: string, model: string): string {
  if (provider !== 'anthropic') return model
  return REPLACED_MODELS.find(([old]) => old.test(model))?.[1] ?? model
}

/**
 * Current Claude models think before answering, and that thinking counts towards
 * the output limit. Add room so the answer itself still fits.
 */
export const THINKING_ROOM = 8000

export function outputLimit(provider: string, answerTokens: number): number {
  return provider === 'anthropic' ? answerTokens + THINKING_ROOM : answerTokens
}
