import { useEffect, useId, useRef, useState } from 'react'
import {
  auditText,
  MODELS,
  type AuditReport,
  type ModelId,
} from './lib/audit'
import { loadApiKey, looksLikeApiKey, saveApiKey } from './lib/storage'
import { ReportView } from './components/ReportView'
import './app.css'

const SAMPLE = `Here's an accessible accordion:

<div class="accordion">
  <div role="button" aria-expanded="false" onclick="toggle()">
    Shipping info
  </div>
  <div class="panel">...</div>
</div>

This is accessible because it uses role="button" and aria-expanded, and screen readers will announce it as a button.`

type Status = 'idle' | 'auditing' | 'done' | 'error'

export default function App() {
  // Lazy initializer reads any previously-saved key without an effect.
  const [apiKey, setApiKey] = useState(() => loadApiKey())
  const [input, setInput] = useState('')
  const [model, setModel] = useState<ModelId>('claude-opus-4-8')
  const [status, setStatus] = useState<Status>('idle')
  const [report, setReport] = useState<AuditReport | null>(null)
  const [error, setError] = useState('')

  const abortRef = useRef<AbortController | null>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  const keyId = useId()
  const inputId = useId()
  const modelId = useId()

  // Move focus to the results once an audit finishes, so keyboard and screen
  // reader users are taken straight to what they asked for.
  useEffect(() => {
    if (status === 'done' && resultRef.current) resultRef.current.focus()
  }, [status])

  const keyLooksValid = looksLikeApiKey(apiKey)
  const canSubmit =
    keyLooksValid && input.trim().length > 0 && status !== 'auditing'

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!canSubmit) return
    saveApiKey(apiKey.trim())
    setStatus('auditing')
    setError('')
    setReport(null)

    const controller = new AbortController()
    abortRef.current = controller
    try {
      const result = await auditText({
        apiKey: apiKey.trim(),
        input,
        model,
        signal: controller.signal,
      })
      setReport(result)
      setStatus('done')
    } catch (err) {
      if (controller.signal.aborted) {
        setStatus('idle')
        return
      }
      setError(messageFor(err))
      setStatus('error')
    } finally {
      abortRef.current = null
    }
  }

  function onCancel() {
    abortRef.current?.abort()
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="wrap">
          <p className="eyebrow">a11y-fact-check</p>
          <h1>Does that accessibility advice actually work?</h1>
          <p className="lede">
            Paste an AI-generated answer or code snippet. Claude — guided by the
            lived expertise of a blind screen-reader user — checks whether the
            accessibility guidance is genuinely correct, or just looks correct
            to an automated checker. It judges behavior, not the mere presence
            of ARIA attributes.
          </p>
        </div>
      </header>

      <main id="main" className="wrap">
        <form onSubmit={onSubmit} className="form" aria-describedby="privacy">
          <div className="field">
            <label htmlFor={keyId}>Anthropic API key</label>
            <input
              id={keyId}
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-ant-…"
              aria-describedby={`${keyId}-help`}
              className="field__input"
            />
            <p id={`${keyId}-help`} className="field__help">
              Stored only in this browser and sent directly to Anthropic. It
              never passes through any server.{' '}
              {apiKey.length > 0 && !keyLooksValid && (
                <span className="field__warn">
                  This doesn’t look like an Anthropic key (expected
                  <code> sk-ant-…</code>).
                </span>
              )}
            </p>
          </div>

          <div className="field">
            <div className="field__row">
              <label htmlFor={inputId}>Text to fact-check</label>
              <button
                type="button"
                className="link-button"
                onClick={() => setInput(SAMPLE)}
              >
                Load an example
              </button>
            </div>
            <textarea
              id={inputId}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              rows={12}
              placeholder="Paste an AI assistant's accessibility answer or a code snippet…"
              className="field__input field__textarea"
            />
          </div>

          <div className="field field--model">
            <label htmlFor={modelId}>Model</label>
            <select
              id={modelId}
              value={model}
              onChange={(e) => setModel(e.target.value as ModelId)}
              className="field__input field__select"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="actions">
            <button type="submit" className="btn" disabled={!canSubmit}>
              {status === 'auditing' ? 'Auditing…' : 'Fact-check it'}
            </button>
            {status === 'auditing' && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={onCancel}
              >
                Cancel
              </button>
            )}
          </div>

          <p id="privacy" className="form__privacy">
            This is a bring-your-own-key tool. Nothing you paste is stored or
            sent anywhere except the Anthropic API, using your key.
          </p>
        </form>

        {/* Status announcements for assistive tech. */}
        <div className="visually-hidden" role="status" aria-live="polite">
          {status === 'auditing' && 'Auditing the text, please wait.'}
          {status === 'done' &&
            report &&
            `Audit complete. ${report.findings.length} ${
              report.findings.length === 1 ? 'finding' : 'findings'
            }.`}
        </div>

        {status === 'error' && (
          <div role="alert" className="error">
            <strong>Couldn’t complete the audit.</strong> {error}
          </div>
        )}

        {status === 'done' && report && (
          <div ref={resultRef} tabIndex={-1} className="result">
            <ReportView report={report} />
          </div>
        )}
      </main>

      <footer className="site-footer wrap">
        <p>
          A companion to{' '}
          <a
            href="https://github.com/w9fyi/aria-first"
            rel="noopener noreferrer"
          >
            aria-first
          </a>
          , an accessible React component library. Read{' '}
          <a
            href="https://github.com/w9fyi/aria-first/blob/main/WHY.md"
            rel="noopener noreferrer"
          >
            why these exist
          </a>
          .{' '}
          <a
            href="https://github.com/w9fyi/a11y-fact-check"
            rel="noopener noreferrer"
          >
            Source on GitHub
          </a>
          .
        </p>
      </footer>
    </>
  )
}

function messageFor(err: unknown): string {
  if (err && typeof err === 'object' && 'status' in err) {
    const status = (err as { status?: number }).status
    if (status === 401)
      return 'The API key was rejected (401). Check that it’s correct and active.'
    if (status === 403)
      return 'That key doesn’t have permission for this model (403).'
    if (status === 429) return 'Rate limited (429). Wait a moment and try again.'
    if (status && status >= 500)
      return 'Anthropic had a server error. Try again shortly.'
  }
  if (err instanceof Error) return err.message
  return 'An unknown error occurred.'
}
