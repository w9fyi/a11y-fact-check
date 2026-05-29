import { describe, it, expect } from 'vitest'
import { parseReport } from './audit'

const valid = {
  verdict: 'flawed',
  overallAssessment: 'Two of three claims are wrong.',
  findings: [
    {
      severity: 'critical',
      claim: 'Use a div with role=button for the toggle',
      issue: 'Not a heading, so invisible to heading navigation',
      screenReaderReality: 'A VoiceOver user sailing by heading never finds it',
      correction: 'Wrap a real <button> in an <h3>',
    },
    {
      severity: 'good',
      claim: 'aria-expanded reflects open state',
      issue: 'Correct — state is communicated',
      screenReaderReality: 'AT announces "expanded"/"collapsed"',
      correction: 'Keep it',
    },
  ],
}

describe('parseReport', () => {
  it('parses a well-formed report', () => {
    const report = parseReport(JSON.stringify(valid))
    expect(report.verdict).toBe('flawed')
    expect(report.findings).toHaveLength(2)
    expect(report.findings[0].severity).toBe('critical')
    expect(report.findings[1].severity).toBe('good')
  })

  it('accepts an empty findings array', () => {
    const report = parseReport(
      JSON.stringify({
        verdict: 'accurate',
        overallAssessment: 'No accessibility content found.',
        findings: [],
      }),
    )
    expect(report.findings).toEqual([])
  })

  it('throws on invalid JSON', () => {
    expect(() => parseReport('{not json')).toThrow(/valid JSON/)
  })

  it('throws on an unknown verdict', () => {
    expect(() =>
      parseReport(
        JSON.stringify({ ...valid, verdict: 'terrible' }),
      ),
    ).toThrow(/verdict/)
  })

  it('throws on an invalid finding severity', () => {
    const bad = {
      ...valid,
      findings: [{ ...valid.findings[0], severity: 'huge' }],
    }
    expect(() => parseReport(JSON.stringify(bad))).toThrow(/severity/)
  })

  it('throws when a finding is missing a field', () => {
    const bad = {
      ...valid,
      findings: [
        {
          severity: 'minor',
          claim: 'x',
          issue: 'y',
          // screenReaderReality missing
          correction: 'z',
        },
      ],
    }
    expect(() => parseReport(JSON.stringify(bad))).toThrow(
      /screenReaderReality/,
    )
  })
})
