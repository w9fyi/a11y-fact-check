import { describe, it, expect, beforeEach } from 'vitest'
import { loadApiKey, saveApiKey, looksLikeApiKey } from './storage'

describe('storage', () => {
  beforeEach(() => localStorage.clear())

  it('round-trips a saved key', () => {
    saveApiKey('sk-ant-abc123')
    expect(loadApiKey()).toBe('sk-ant-abc123')
  })

  it('clears the key when saving an empty string', () => {
    saveApiKey('sk-ant-abc123')
    saveApiKey('')
    expect(loadApiKey()).toBe('')
  })

  it('returns empty string when nothing is stored', () => {
    expect(loadApiKey()).toBe('')
  })
})

describe('looksLikeApiKey', () => {
  it('accepts a plausible Anthropic key', () => {
    expect(looksLikeApiKey('sk-ant-api03-' + 'a'.repeat(40))).toBe(true)
  })

  it('rejects obvious non-keys', () => {
    expect(looksLikeApiKey('')).toBe(false)
    expect(looksLikeApiKey('hello')).toBe(false)
    expect(looksLikeApiKey('sk-ant-short')).toBe(false)
    expect(looksLikeApiKey('pk-wrong-prefix-' + 'a'.repeat(40))).toBe(false)
  })

  it('tolerates surrounding whitespace', () => {
    expect(looksLikeApiKey('  sk-ant-api03-' + 'a'.repeat(40) + '  ')).toBe(
      true,
    )
  })
})
