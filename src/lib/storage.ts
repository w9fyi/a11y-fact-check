/**
 * The API key is stored only in the browser's localStorage and sent directly
 * to the Anthropic API. It never reaches any server we control (there isn't
 * one). This module is the single place that touches that storage.
 */
const KEY = 'a11y-fact-check.apiKey'

export function loadApiKey(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    // Private-mode / disabled storage — fail soft to no saved key.
    return ''
  }
}

export function saveApiKey(value: string): void {
  try {
    if (value) localStorage.setItem(KEY, value)
    else localStorage.removeItem(KEY)
  } catch {
    /* ignore storage failures; the key still works for this session */
  }
}

/**
 * Lightweight shape check for an Anthropic key. Not authentication — just
 * enough to catch an obviously-wrong paste before spending a request.
 */
export function looksLikeApiKey(value: string): boolean {
  return /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(value.trim())
}
