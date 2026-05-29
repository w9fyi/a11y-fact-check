import Anthropic from '@anthropic-ai/sdk'
import { SYSTEM_PROMPT } from './prompt'

export type Severity = 'critical' | 'serious' | 'minor' | 'good'
export type Verdict = 'accurate' | 'mostly_accurate' | 'flawed' | 'harmful'

export interface Finding {
  severity: Severity
  claim: string
  issue: string
  screenReaderReality: string
  correction: string
}

export interface AuditReport {
  verdict: Verdict
  overallAssessment: string
  findings: Finding[]
}

export const MODELS = [
  { id: 'claude-opus-4-8', label: 'Claude Opus 4.8 (most capable)' },
  { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6 (faster, cheaper)' },
] as const

export type ModelId = (typeof MODELS)[number]['id']

/**
 * JSON Schema for structured output. additionalProperties:false is required by
 * the structured-outputs feature; the enums constrain severity/verdict so the
 * UI can rely on them without runtime surprises.
 */
const REPORT_SCHEMA = {
  type: 'object',
  properties: {
    verdict: {
      type: 'string',
      enum: ['accurate', 'mostly_accurate', 'flawed', 'harmful'],
    },
    overallAssessment: { type: 'string' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          severity: {
            type: 'string',
            enum: ['critical', 'serious', 'minor', 'good'],
          },
          claim: { type: 'string' },
          issue: { type: 'string' },
          screenReaderReality: { type: 'string' },
          correction: { type: 'string' },
        },
        required: [
          'severity',
          'claim',
          'issue',
          'screenReaderReality',
          'correction',
        ],
        additionalProperties: false,
      },
    },
  },
  required: ['verdict', 'overallAssessment', 'findings'],
  additionalProperties: false,
} as const

const VALID_SEVERITIES: Severity[] = ['critical', 'serious', 'minor', 'good']
const VALID_VERDICTS: Verdict[] = [
  'accurate',
  'mostly_accurate',
  'flawed',
  'harmful',
]

/**
 * Parse and validate the model's JSON text into an AuditReport. Pure and
 * exported so it can be unit-tested without touching the network. Throws a
 * descriptive Error on anything malformed.
 */
export function parseReport(text: string): AuditReport {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('The model did not return valid JSON.')
  }
  if (typeof data !== 'object' || data === null) {
    throw new Error('The model response was not an object.')
  }
  const obj = data as Record<string, unknown>

  if (!VALID_VERDICTS.includes(obj.verdict as Verdict)) {
    throw new Error(`Unexpected verdict: ${String(obj.verdict)}`)
  }
  if (typeof obj.overallAssessment !== 'string') {
    throw new Error('Missing overallAssessment.')
  }
  if (!Array.isArray(obj.findings)) {
    throw new Error('Missing findings array.')
  }

  const findings: Finding[] = obj.findings.map((raw, i) => {
    if (typeof raw !== 'object' || raw === null) {
      throw new Error(`Finding ${i} is not an object.`)
    }
    const f = raw as Record<string, unknown>
    if (!VALID_SEVERITIES.includes(f.severity as Severity)) {
      throw new Error(`Finding ${i} has an invalid severity.`)
    }
    for (const key of [
      'claim',
      'issue',
      'screenReaderReality',
      'correction',
    ]) {
      if (typeof f[key] !== 'string') {
        throw new Error(`Finding ${i} is missing "${key}".`)
      }
    }
    return {
      severity: f.severity as Severity,
      claim: f.claim as string,
      issue: f.issue as string,
      screenReaderReality: f.screenReaderReality as string,
      correction: f.correction as string,
    }
  })

  return {
    verdict: obj.verdict as Verdict,
    overallAssessment: obj.overallAssessment,
    findings,
  }
}

export interface AuditParams {
  apiKey: string
  input: string
  model?: ModelId
  signal?: AbortSignal
}

/**
 * Send the input to Claude and return a validated AuditReport.
 *
 * Notes on the API usage:
 *   - dangerouslyAllowBrowser: this is a bring-your-own-key static site; the
 *     user's key lives only in their browser and calls the API directly. There
 *     is no server to hold a shared secret, so direct browser access is the
 *     correct (and only) model here.
 *   - The system prompt is sent as a cached block (cache_control: ephemeral)
 *     so repeat audits in a session reuse the prefix.
 *   - Adaptive thinking is on — accessibility judgment benefits from it.
 *   - We stream and await the final message to stay clear of request timeouts,
 *     then parse the structured-output JSON from the text block.
 */
export async function auditText({
  apiKey,
  input,
  model = 'claude-opus-4-8',
  signal,
}: AuditParams): Promise<AuditReport> {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })

  const stream = client.messages.stream(
    {
      model,
      max_tokens: 8000,
      thinking: { type: 'adaptive' },
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      output_config: {
        format: { type: 'json_schema', schema: REPORT_SCHEMA },
      },
      messages: [
        {
          role: 'user',
          content: `Fact-check the accessibility guidance in the following text. It may be an AI assistant's answer, a code snippet, or a mix.\n\n---\n${input}\n---`,
        },
      ],
    },
    { signal },
  )

  const message = await stream.finalMessage()
  const textBlock = message.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') {
    throw new Error('The model returned no text content.')
  }
  return parseReport(textBlock.text)
}
