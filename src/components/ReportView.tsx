import { useId } from 'react'
import type { AuditReport, Finding, Severity, Verdict } from '../lib/audit'

const SEVERITY_ORDER: Severity[] = ['critical', 'serious', 'minor', 'good']

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Critical',
  serious: 'Serious',
  minor: 'Minor',
  good: 'Correct',
}

const VERDICT_LABEL: Record<Verdict, string> = {
  accurate: 'Accurate',
  mostly_accurate: 'Mostly accurate',
  flawed: 'Flawed',
  harmful: 'Harmful',
}

export function ReportView({ report }: { report: AuditReport }) {
  const headingId = useId()

  const sorted = [...report.findings].sort(
    (a, b) =>
      SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity),
  )

  // Counts for a quick text summary (announced, not color-coded).
  const counts = SEVERITY_ORDER.map((sev) => ({
    sev,
    n: report.findings.filter((f) => f.severity === sev).length,
  })).filter((c) => c.n > 0)

  return (
    <section aria-labelledby={headingId} className="report">
      <h2 id={headingId}>Audit result</h2>

      <p className="report__verdict">
        <span className="report__verdict-label">Verdict:</span>{' '}
        <strong data-verdict={report.verdict}>
          {VERDICT_LABEL[report.verdict]}
        </strong>
      </p>
      <p className="report__assessment">{report.overallAssessment}</p>

      {counts.length > 0 && (
        <p className="report__counts">
          {counts.map((c, i) => (
            <span key={c.sev}>
              {i > 0 && ', '}
              {c.n} {SEVERITY_LABEL[c.sev].toLowerCase()}
            </span>
          ))}
          .
        </p>
      )}

      {sorted.length === 0 ? (
        <p>No accessibility-relevant claims were found in the text.</p>
      ) : (
        <ol className="report__findings">
          {sorted.map((finding, i) => (
            <FindingCard key={i} finding={finding} />
          ))}
        </ol>
      )}
    </section>
  )
}

function FindingCard({ finding }: { finding: Finding }) {
  const headingId = useId()
  return (
    <li className="finding">
      <article aria-labelledby={headingId}>
        <h3 id={headingId} className="finding__heading">
          {/* Severity is conveyed in text, not by color alone. */}
          <span
            className="finding__severity"
            data-severity={finding.severity}
          >
            {SEVERITY_LABEL[finding.severity]}
          </span>
          <span className="finding__claim">{finding.claim}</span>
        </h3>
        <dl className="finding__detail">
          <dt>
            {finding.severity === 'good' ? 'Why it’s right' : 'The problem'}
          </dt>
          <dd>{finding.issue}</dd>
          <dt>What a screen-reader user experiences</dt>
          <dd>{finding.screenReaderReality}</dd>
          <dt>{finding.severity === 'good' ? 'Keep' : 'Fix'}</dt>
          <dd>
            <code className="finding__correction">{finding.correction}</code>
          </dd>
        </dl>
      </article>
    </li>
  )
}
