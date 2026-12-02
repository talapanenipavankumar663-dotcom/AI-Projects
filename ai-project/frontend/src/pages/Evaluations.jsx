
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertCircle,
  Award,
  CheckCircle2,
  Clock3,
  FileSearch,
  RefreshCw,
  ShieldCheck,
  Target,
  TrendingUp,
  XCircle,
  ChevronDown,
  ChevronUp,
  BarChart3,
  AlertTriangle,
  Quote,
} from 'lucide-react'

import {
  getEvaluationReport,
  getEvaluationHistory,
} from '../services/api'

// ============================================================
// UTILITIES
// ============================================================

function formatDate(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function StatusBadge({ status }) {
  const value = (status || 'unknown').toLowerCase()

  return (
    <span className={`evaluation-status evaluation-status-${value}`}>
      {value}
    </span>
  )
}

// ============================================================
// METRIC CARD
// ============================================================

function MetricCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <article className="evaluation-metric-card">
      <div className={`evaluation-metric-icon ${color}`}>
        <Icon size={21} />
      </div>

      <p className="evaluation-metric-title">{title}</p>
      <h2>{value}</h2>
      <span>{subtitle}</span>
    </article>
  )
}

// ============================================================
// SCORE BAR
// ============================================================

function ScoreBar({ title, score, status, feedback }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0))

  return (
    <div className="evaluation-score-item">
      <div className="evaluation-score-heading">
        <div>
          <strong>{title}</strong>
          <p>{feedback || 'No feedback available.'}</p>
        </div>

        <div className="evaluation-score-value">
          <strong>{safeScore.toFixed(2)}%</strong>
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="evaluation-progress-track">
        <div
          className="evaluation-progress-fill"
          style={{ width: `${safeScore}%` }}
        />
      </div>
    </div>
  )
}

// ============================================================
// INSIGHT SCORE
// ============================================================

function InsightScore({ title, description, score, icon: Icon, color }) {
  const safeScore = score == null
    ? null
    : Math.max(0, Math.min(100, Number(score) || 0))

  return (
    <div className="evaluation-insight evaluation-insight-scored">
      <div className={`evaluation-insight-icon ${color}`}>
        <Icon size={19} />
      </div>

      <div className="evaluation-insight-content">
        <div className="evaluation-insight-top">
          <div>
            <strong>{title}</strong>
            <p>{description}</p>
          </div>

          <strong className="evaluation-insight-score">
            {safeScore == null ? '—' : `${safeScore.toFixed(2)}%`}
          </strong>
        </div>

        <div className="evaluation-progress-track">
          <div
            className="evaluation-progress-fill"
            style={{ width: `${safeScore ?? 0}%` }}
          />
        </div>
      </div>
    </div>
  )
}

// ============================================================
// EVALUATION TREND CHART
// ============================================================

function EvaluationTrendChart({ history }) {
  const records = [...history]
    .filter(
      (item) =>
        item.overall_score != null &&
        Number.isFinite(Number(item.overall_score))
    )
    .sort(
      (a, b) =>
        new Date(a.created_at) - new Date(b.created_at)
    )
    .slice(-10)

  if (records.length === 0) {
    return (
      <div className="evaluation-empty">
        <BarChart3 size={30} />
        <h3>No trend data available</h3>
        <p>Record evaluations to see performance trends.</p>
      </div>
    )
  }

  const width = 700
  const height = 250
  const padding = 38

  const points = records.map((item, index) => {
    const x =
      records.length === 1
        ? width / 2
        : padding +
          (index / (records.length - 1)) *
            (width - padding * 2)

    const score = Math.max(
      0,
      Math.min(100, Number(item.overall_score) || 0)
    )

    const y =
      height - padding -
      (score / 100) * (height - padding * 2)

    return { x, y, score }
  })

  const path = points
    .map(
      (point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
    )
    .join(' ')

  const areaPath = `${path} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`

  const latestScore = points[points.length - 1].score
  const firstScore = points[0].score
  const difference = latestScore - firstScore

  return (
    <div className="evaluation-trend-chart">
      <div className="evaluation-trend-heading">
        <div>
          <span className="evaluation-eyebrow">
            HISTORICAL PERFORMANCE
          </span>
          <h3>Evaluation score trend</h3>
          <p>Latest {records.length} saved evaluation records</p>
        </div>

        <div className="evaluation-trend-stat">
          <strong>{latestScore.toFixed(2)}%</strong>
          <span>Latest score</span>
          <small className={difference >= 0 ? 'evaluation-good' : 'evaluation-bad'}>
            {difference >= 0 ? '+' : ''}
            {difference.toFixed(2)} points from first record
          </small>
        </div>
      </div>

      <div className="evaluation-trend-scroll">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Historical evaluation score trend"
          className="evaluation-trend-svg"
        >
          <defs>
            <linearGradient id="evaluationTrendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((value) => {
            const y =
              height - padding -
              (value / 100) * (height - padding * 2)

            return (
              <g key={value}>
                <line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="currentColor"
                  opacity="0.12"
                  strokeDasharray="4 5"
                />

                <text
                  x="5"
                  y={y + 4}
                  fontSize="11"
                  fill="currentColor"
                >
                  {value}
                </text>
              </g>
            )
          })}

          <path
            d={areaPath}
            fill="url(#evaluationTrendGradient)"
          />

          <path
            d={path}
            fill="none"
            stroke="#2563EB"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((point, index) => (
            <g key={index}>
              <circle
                cx={point.x}
                cy={point.y}
                r="6"
                fill="#2563EB"
                stroke="white"
                strokeWidth="2"
              />

              <text
                x={point.x}
                y={Math.max(16, point.y - 13)}
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill="currentColor"
              >
                {point.score.toFixed(1)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="evaluation-trend-footer">
        <span>Earlier evaluations</span>
        <span>Latest evaluations</span>
      </div>
    </div>
  )
}

// ============================================================
// CLAIM VERDICT
// ============================================================

function ClaimVerdict({ verdict }) {
  const value = (verdict || 'unknown').toLowerCase()

  const config = {
    supported: {
      label: 'Supported',
      icon: CheckCircle2,
    },
    partially_supported: {
      label: 'Partially supported',
      icon: AlertTriangle,
    },
    unsupported: {
      label: 'Unsupported',
      icon: XCircle,
    },
  }

  const item = config[value] || {
    label: value.replaceAll('_', ' '),
    icon: AlertCircle,
  }

  const Icon = item.icon

  return (
    <span className={`evaluation-claim-verdict evaluation-claim-${value}`}>
      <Icon size={14} />
      {item.label}
    </span>
  )
}

// ============================================================
// CLAIM ANALYSIS
// ============================================================

function ClaimAnalysis({ faithfulness }) {
  const claims = faithfulness?.claims || []
  const summary = faithfulness?.claim_summary

  if (claims.length === 0) {
    return (
      <div className="evaluation-claims-empty">
        <FileSearch size={22} />
        <div>
          <strong>No claim-level analysis available</strong>
          <p>This evaluation record does not contain individual claim details.</p>
        </div>
      </div>
    )
  }

  return (
    <section className="evaluation-claims-section">
      <div className="evaluation-claims-heading">
        <div>
          <span className="evaluation-eyebrow">CLAIM-LEVEL VERIFICATION</span>
          <h4>Faithfulness analysis</h4>
          <p>Each answer claim is checked against the supplied context.</p>
        </div>

        <div className="evaluation-claims-total">
          <strong>{summary?.total ?? claims.length}</strong>
          <span>Total claims</span>
        </div>
      </div>

      <div className="evaluation-claim-summary">
        <div className="evaluation-claim-summary-card">
          <CheckCircle2 size={19} />
          <span>Supported</span>
          <strong>{summary?.supported ?? 0}</strong>
        </div>

        <div className="evaluation-claim-summary-card">
          <AlertTriangle size={19} />
          <span>Partially supported</span>
          <strong>{summary?.partially_supported ?? 0}</strong>
        </div>

        <div className="evaluation-claim-summary-card">
          <XCircle size={19} />
          <span>Unsupported</span>
          <strong>{summary?.unsupported ?? 0}</strong>
        </div>
      </div>

      <div className="evaluation-claims-list">
        {claims.map((claim, index) => (
          <article
            className="evaluation-claim-card"
            key={`${index}-${claim.claim}`}
          >
            <div className="evaluation-claim-card-heading">
              <span className="evaluation-claim-number">
                CLAIM {String(index + 1).padStart(2, '0')}
              </span>

              <ClaimVerdict verdict={claim.verdict} />
            </div>

            <p className="evaluation-claim-text">{claim.claim}</p>

            {claim.evidence?.length > 0 && (
              <div className="evaluation-claim-evidence">
                <div className="evaluation-claim-section-title">
                  <Quote size={15} />
                  Supporting evidence
                </div>

                {claim.evidence.map((item, evidenceIndex) => (
                  <blockquote key={evidenceIndex}>
                    {item}
                  </blockquote>
                ))}
              </div>
            )}

            {claim.explanation && (
              <div className="evaluation-claim-explanation">
                <strong>Evaluator explanation</strong>
                <p>{claim.explanation}</p>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

// ============================================================
// EVALUATION DETAILS
// ============================================================

function EvaluationDetails({ evaluation }) {
  const details = evaluation?.evaluation_details || {}
  const retrieval = details.retrieval_relevance || {}
  const relevance = details.answer_relevance || {}
  const faithfulness = details.faithfulness || {}

  const isFaithful =
    faithfulness.faithfulness ??
    evaluation.faithfulness ??
    false

  return (
    <div className="evaluation-expanded">
      <div className="evaluation-expanded-heading">
        <div>
          <span className="evaluation-eyebrow">EVALUATION BREAKDOWN</span>
          <h3>Detailed quality analysis</h3>
        </div>

        <div className="evaluation-overall-score">
          <strong>
            {Number(
              evaluation.overall_score ?? details.overall_score ?? 0
            ).toFixed(2)}
          </strong>
          <span>Overall score / 100</span>
        </div>
      </div>

      <div className="evaluation-score-grid">
        <ScoreBar
          title="Retrieval relevance"
          score={retrieval.score}
          status={retrieval.status}
          feedback={retrieval.feedback}
        />

        <ScoreBar
          title="Answer relevance"
          score={relevance.score}
          status={relevance.status}
          feedback={relevance.feedback}
        />

        <ScoreBar
          title="Faithfulness"
          score={faithfulness.score}
          status={faithfulness.status}
          feedback={faithfulness.feedback}
        />
      </div>

      <div className="evaluation-answer-box">
        <h4>Evaluated answer</h4>
        <p>{evaluation.answer || 'No answer recorded.'}</p>
      </div>

      <div className="evaluation-feedback-grid">
        <div>
          <span>Retrieved chunks</span>
          <strong>{retrieval.retrieved_count ?? '—'}</strong>
        </div>

        <div>
          <span>Relevant chunks</span>
          <strong>{retrieval.relevant_count ?? '—'}</strong>
        </div>

        <div>
          <span>Average similarity</span>
          <strong>
            {retrieval.average_similarity != null
              ? Number(retrieval.average_similarity).toFixed(2)
              : '—'}
          </strong>
        </div>

        <div>
          <span>Faithfulness result</span>
          <strong className={isFaithful ? 'evaluation-good' : 'evaluation-bad'}>
            {isFaithful ? 'Faithful' : 'Unfaithful'}
          </strong>
        </div>
      </div>

      <ClaimAnalysis faithfulness={faithfulness} />

      <div className="evaluation-question-box">
        <h4>Original question</h4>
        <p>{evaluation.question || 'No question recorded.'}</p>
      </div>
    </div>
  )
}

// ============================================================
// MAIN EVALUATIONS PAGE
// ============================================================

export default function Evaluations() {
  const [report, setReport] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [expandedId, setExpandedId] = useState(null)

  const loadEvaluations = useCallback(async (isRefresh = false) => {
    try {
      setError('')

      if (isRefresh) setRefreshing(true)
      else setLoading(true)

      const [reportResponse, historyResponse] = await Promise.all([
        getEvaluationReport(),
        getEvaluationHistory(),
      ])

      setReport(reportResponse.data)
      setHistory(historyResponse.data?.evaluations || [])

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to load evaluation data.'
      )

    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadEvaluations()
  }, [loadEvaluations])

  const averageScore = Number(report?.average_score || 0)
  const faithfulnessRate = Number(report?.faithfulness_rate || 0)

  const statusEntries = useMemo(
    () => Object.entries(report?.status_distribution || {}),
    [report]
  )

  const componentAverages = useMemo(() => {
    const metrics = [
      { key: 'retrieval_relevance', label: 'Retrieval relevance' },
      { key: 'answer_relevance', label: 'Answer relevance' },
      { key: 'faithfulness', label: 'Faithfulness' },
    ]

    return metrics.map((metric) => {
      const scores = history
        .map((item) => item.evaluation_details?.[metric.key]?.score)
        .filter(
          (score) =>
            score !== null &&
            score !== undefined &&
            Number.isFinite(Number(score))
        )
        .map(Number)

      const average = scores.length
        ? scores.reduce((total, score) => total + score, 0) / scores.length
        : null

      return {
        ...metric,
        score: average,
        recordCount: scores.length,
      }
    })
  }, [history])

  if (loading) {
    return (
      <div className="evaluation-loading">
        <RefreshCw className="evaluation-spin" size={28} />
        <p>Loading real evaluation data...</p>
      </div>
    )
  }

  return (
    <main className="evaluations-page">

      {/* PAGE HEADER */}

      <section className="evaluations-hero">
        <div>
          <span className="evaluation-eyebrow">
            <Activity size={14} /> AI QUALITY INTELLIGENCE
          </span>

          <h1>Evaluations & Analytics</h1>

          <p>
            Monitor retrieval quality, answer relevance, and faithfulness
            using your actual RAG evaluation results.
          </p>
        </div>

        <button
          className="evaluation-refresh-button"
          onClick={() => loadEvaluations(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'evaluation-spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </section>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="evaluation-error">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button onClick={() => loadEvaluations(true)}>Retry</button>
        </div>
      )}

      {/* KPI CARDS */}

      <section className="evaluation-metrics-grid">
        <MetricCard
          title="Total evaluations"
          value={report?.total_evaluations ?? 0}
          subtitle="Recorded evaluation runs"
          icon={BarChart3}
          color="blue"
        />

        <MetricCard
          title="Average score"
          value={`${averageScore.toFixed(2)}%`}
          subtitle="Overall evaluation quality"
          icon={TrendingUp}
          color="violet"
        />

        <MetricCard
          title="Faithfulness rate"
          value={`${faithfulnessRate.toFixed(2)}%`}
          subtitle="Answers passing faithfulness"
          icon={ShieldCheck}
          color="green"
        />

        <MetricCard
          title="Unfaithful answers"
          value={report?.unfaithful_count ?? 0}
          subtitle="Answers needing review"
          icon={XCircle}
          color="orange"
        />
      </section>

      {/* PERFORMANCE TREND */}

      <section className="evaluation-panel evaluation-trend-panel">
        <EvaluationTrendChart history={history} />
      </section>

      {/* QUALITY AND INSIGHTS */}

      <section className="evaluation-content-grid">

        <article className="evaluation-panel evaluation-quality-panel">
          <div className="evaluation-panel-heading">
            <div>
              <span className="evaluation-eyebrow">QUALITY MONITORING</span>
              <h2>Evaluation status</h2>
            </div>

            <Award size={22} />
          </div>

          <div className="evaluation-status-list">
            {statusEntries.map(([status, count]) => (
              <div className="evaluation-status-row" key={status}>
                <span className="evaluation-status-label">
                  <span className={`evaluation-dot evaluation-dot-${status}`} />
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </span>

                <strong>{count}</strong>
              </div>
            ))}

            {statusEntries.length === 0 && (
              <p className="evaluation-no-scores">
                No evaluation status data available.
              </p>
            )}
          </div>

          <div className="evaluation-faithfulness-summary">
            <div className="evaluation-faithfulness-icon">
              {Number(report?.faithful_count || 0) > 0
                ? <CheckCircle2 size={20} />
                : <AlertCircle size={20} />}
            </div>

            <div>
              <strong>
                {report?.faithful_count ?? 0} faithful / {report?.unfaithful_count ?? 0} unfaithful
              </strong>

              <p>Based on saved evaluation records</p>
            </div>
          </div>
        </article>

        <article className="evaluation-panel evaluation-insights-panel">
          <div className="evaluation-panel-heading">
            <div>
              <span className="evaluation-eyebrow">PERFORMANCE INSIGHTS</span>
              <h2>Quality overview</h2>

              <p>
                Average component scores across {history.length} recorded
                evaluation{history.length === 1 ? '' : 's'}.
              </p>
            </div>

            <Target size={22} />
          </div>

          <div className="evaluation-insights-score-list">
            <InsightScore
              title="Retrieval relevance"
              description="Quality of retrieved document chunks."
              score={componentAverages[0]?.score}
              icon={FileSearch}
              color="blue"
            />

            <InsightScore
              title="Answer relevance"
              description="How closely the generated answer matches the question."
              score={componentAverages[1]?.score}
              icon={Target}
              color="violet"
            />

            <InsightScore
              title="Faithfulness"
              description="Whether the answer is supported by retrieved context."
              score={componentAverages[2]?.score}
              icon={ShieldCheck}
              color="green"
            />
          </div>

          {history.length === 0 && (
            <p className="evaluation-no-scores">
              Component scores will appear after an evaluation is recorded.
            </p>
          )}
        </article>
      </section>

      {/* EVALUATION HISTORY */}

      <section className="evaluation-panel evaluation-history-panel">
        <div className="evaluation-panel-heading">
          <div>
            <span className="evaluation-eyebrow">AUDIT & TRACEABILITY</span>
            <h2>Evaluation history</h2>
            <p>Real evaluation records returned by your backend.</p>
          </div>

          <div className="evaluation-history-count">
            {history.length} records
          </div>
        </div>

        {history.length === 0 ? (
          <div className="evaluation-empty">
            <FileSearch size={34} />
            <h3>No evaluations recorded yet</h3>
            <p>Run an evaluation to see its results here.</p>
          </div>
        ) : (
          <div className="evaluation-table-wrap">
            <table className="evaluation-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Faithfulness</th>
                  <th>Date</th>
                  <th>Details</th>
                </tr>
              </thead>

              <tbody>
                {history.map((evaluation) => (
                  <EvaluationHistoryRows
                    key={evaluation.id}
                    evaluation={evaluation}
                    expanded={expandedId === evaluation.id}
                    onToggle={() =>
                      setExpandedId(
                        expandedId === evaluation.id
                          ? null
                          : evaluation.id
                      )
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

// ============================================================
// EVALUATION HISTORY ROW
// ============================================================

function EvaluationHistoryRows({ evaluation, expanded, onToggle }) {
  return (
    <>
      <tr>
        <td className="evaluation-question-cell">
          {evaluation.question || '—'}
        </td>

        <td>
          <strong>
            {Number(evaluation.overall_score || 0).toFixed(2)}
          </strong>
        </td>

        <td>
          <StatusBadge status={evaluation.overall_status} />
        </td>

        <td>
          <span className={evaluation.faithfulness ? 'evaluation-good' : 'evaluation-bad'}>
            {evaluation.faithfulness ? (
              <><CheckCircle2 size={14} /> Faithful</>
            ) : (
              <><XCircle size={14} /> Unfaithful</>
            )}
          </span>
        </td>

        <td>
          <span className="evaluation-date">
            <Clock3 size={13} />
            {formatDate(evaluation.created_at)}
          </span>
        </td>

        <td>
          <button
            className="evaluation-details-button"
            onClick={onToggle}
          >
            {expanded ? (
              <>Hide <ChevronUp size={15} /></>
            ) : (
              <>View <ChevronDown size={15} /></>
            )}
          </button>
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={6} className="evaluation-expanded-cell">
            <EvaluationDetails evaluation={evaluation} />
          </td>
        </tr>
      )}
    </>
  )
}
