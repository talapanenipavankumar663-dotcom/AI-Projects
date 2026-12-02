
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  XCircle,
  LoaderCircle,
  AlertCircle,
  BrainCircuit,
  Zap,
  X,
  CalendarClock,
  Database,
  FileJson,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'

import {
  getAgentExecutions,
  getAgentExecution,
} from '../services/api.js'

function formatDate(value) {
  if (!value) return 'Not available'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'

  return date.toLocaleString()
}

function getStatus(execution) {
  return String(execution?.status || 'unknown').toLowerCase()
}

function StatusIcon({ status }) {
  if (['completed', 'success', 'succeeded'].includes(status)) {
    return <CheckCircle2 size={16} />
  }

  if (['failed', 'error'].includes(status)) {
    return <XCircle size={16} />
  }

  if (['running', 'processing', 'pending'].includes(status)) {
    return <LoaderCircle size={16} className="agent-spin" />
  }

  return <AlertCircle size={16} />
}

function JsonPanel({ title, data, icon: Icon }) {
  return (
    <div className="agent-detail-panel">
      <div className="agent-detail-panel-heading">
        <div>
          <Icon size={17} />
          <strong>{title}</strong>
        </div>
      </div>

      <pre className="agent-json">
        {data && Object.keys(data).length > 0
          ? JSON.stringify(data, null, 2)
          : 'No data available'}
      </pre>
    </div>
  )
}

function ExecutionDetailsModal({ execution, onClose }) {
  const [details, setDetails] = useState(null)
  const [loadingDetails, setLoadingDetails] = useState(true)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    let active = true

    async function loadDetails() {
      try {
        setLoadingDetails(true)
        setDetailError('')

        const response = await getAgentExecution(execution.id)

        if (active) {
          setDetails(response.data)
        }
      } catch (error) {
        console.error('Execution details loading failed:', error)

        if (active) {
          setDetailError(
            error.response?.data?.detail ||
            'Unable to load execution details.'
          )
        }
      } finally {
        if (active) setLoadingDetails(false)
      }
    }

    loadDetails()

    return () => {
      active = false
    }
  }, [execution.id])

  const status = getStatus(details || execution)

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'rgba(10, 20, 45, 0.78)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="agent-details-title"
        onClick={(event) => event.stopPropagation()}
        style={{
          position: 'relative',
          width: 'min(920px, 100%)',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderRadius: '20px',
          padding: '28px',
          color: '#0f172a',
          boxShadow: '0 30px 90px rgba(0,0,0,0.35)',
          animation: 'agentModalEnter 0.25s ease-out',
        }}
      >
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '20px',
          borderBottom: '1px solid #e2e8f0',
          paddingBottom: '20px',
          marginBottom: '22px',
        }}>
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: '#0284c7',
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '1px',
            }}>
              <BrainCircuit size={16} />
              EXECUTION INSPECTOR
            </div>

            <h2 id="agent-details-title" style={{
              margin: '10px 0 5px',
              fontSize: '25px',
              color: '#172554',
            }}>
              Execution Details
            </h2>

            <p style={{ margin: 0, color: '#64748b' }}>
              Inspect the recorded LangGraph execution.
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close execution details"
            style={{
              border: 'none',
              background: '#f1f5f9',
              borderRadius: '10px',
              padding: '10px',
              cursor: 'pointer',
              color: '#334155',
            }}
          >
            <X size={21} />
          </button>
        </header>

        {loadingDetails ? (
          <div style={{
            minHeight: '220px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '15px',
            color: '#2563eb',
          }}>
            <LoaderCircle size={34} className="agent-spin" />
            <strong>Loading execution details...</strong>
          </div>
        ) : detailError ? (
          <div className="agents-error" role="alert">
            <AlertCircle size={18} />
            {detailError}
          </div>
        ) : details ? (
          <div>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: '16px',
              padding: '20px',
              background: '#f0f9ff',
              border: '1px solid #bae6fd',
              borderRadius: '15px',
              marginBottom: '20px',
            }}>
              <div style={{
                width: '48px',
                height: '48px',
                display: 'grid',
                placeItems: 'center',
                borderRadius: '13px',
                background: '#dbeafe',
                color: '#2563eb',
              }}>
                <BrainCircuit size={25} />
              </div>

              <div style={{ flex: 1, minWidth: '180px' }}>
                <small style={{
                  color: '#64748b',
                  fontWeight: 700,
                }}>
                  AGENT NAME
                </small>
                <h3 style={{ margin: '4px 0', color: '#172554' }}>
                  {details.agent_name || 'Unnamed Agent'}
                </h3>
                <code style={{
                  fontSize: '11px',
                  color: '#64748b',
                  overflowWrap: 'anywhere',
                }}>
                  {details.id || execution.id}
                </code>
              </div>

              <span className={`agent-status agent-status-${status}`}>
                <StatusIcon status={status} />
                {status.replaceAll('_', ' ')}
              </span>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '14px',
              marginBottom: '22px',
            }}>
              <div style={{
                padding: '17px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                display: 'flex',
                gap: '12px',
              }}>
                <CalendarClock size={19} color="#2563eb" />
                <div>
                  <small style={{ display: 'block', color: '#64748b' }}>
                    Started At
                  </small>
                  <strong style={{ fontSize: '13px' }}>
                    {formatDate(details.started_at)}
                  </strong>
                </div>
              </div>

              <div style={{
                padding: '17px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                display: 'flex',
                gap: '12px',
              }}>
                <Clock3 size={19} color="#7c3aed" />
                <div>
                  <small style={{ display: 'block', color: '#64748b' }}>
                    Completed At
                  </small>
                  <strong style={{ fontSize: '13px' }}>
                    {formatDate(details.completed_at)}
                  </strong>
                </div>
              </div>
            </div>

            {details.error_message && (
              <div style={{
                padding: '17px',
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '12px',
                color: '#b91c1c',
                marginBottom: '20px',
              }}>
                <strong>Execution Error</strong>
                <p style={{ marginBottom: 0 }}>
                  {details.error_message}
                </p>
              </div>
            )}

            {details.output_data?.validation_feedback && (
              <div style={{
                padding: '18px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                borderRadius: '13px',
                marginBottom: '22px',
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  color: '#15803d',
                }}>
                  <ShieldCheck size={20} />
                  <strong>Validation Feedback</strong>
                </div>

                <p style={{ color: '#334155', lineHeight: 1.6 }}>
                  {details.output_data.validation_feedback}
                </p>

                <span style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: details.output_data.is_valid
                    ? '#15803d'
                    : '#b45309',
                }}>
                  {details.output_data.is_valid
                    ? 'Validation passed'
                    : 'Validation requires attention'}
                </span>
              </div>
            )}

            <div style={{ marginBottom: '22px' }}>
              <h3 style={{
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
                color: '#172554',
                marginBottom: '15px',
              }}>
                <Zap size={19} color="#2563eb" />
                Execution Pipeline
              </h3>

              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
                padding: '18px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '13px',
              }}>
                {(details.output_data?.execution_steps || []).map(
                  (step, index, steps) => (
                    <div
                      key={`${step}-${index}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <span style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '10px 13px',
                        background: '#eff6ff',
                        color: '#1d4ed8',
                        border: '1px solid #bfdbfe',
                        borderRadius: '9px',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}>
                        <CheckCircle2 size={16} />
                        {String(step).replaceAll('_', ' ')}
                      </span>

                      {index < steps.length - 1 && (
                        <ArrowRight size={16} color="#94a3b8" />
                      )}
                    </div>
                  )
                )}

                {(!details.output_data?.execution_steps ||
                  details.output_data.execution_steps.length === 0) && (
                  <p style={{ color: '#64748b' }}>
                    No execution steps recorded.
                  </p>
                )}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '16px',
            }}>
              <JsonPanel
                title="Input Data"
                data={details.input_data}
                icon={Database}
              />

              <JsonPanel
                title="Output Data"
                data={details.output_data}
                icon={FileJson}
              />
            </div>
          </div>
        ) : (
          <p>No execution details available.</p>
        )}

        <footer style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          borderTop: '1px solid #e2e8f0',
          marginTop: '24px',
          paddingTop: '18px',
        }}>
          <span style={{ color: '#94a3b8', fontSize: '12px' }}>
            Powered by NEXUS AI · LangGraph
          </span>

          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: '#172554',
              color: '#ffffff',
              padding: '11px 20px',
              borderRadius: '9px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Close Details
          </button>
        </footer>
      </section>
    </div>
  )
}

function AIAgents() {
  const [executions, setExecutions] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedExecution, setSelectedExecution] = useState(null)

  const loadExecutions = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      setError('')

      const response = await getAgentExecutions()
      const data = response.data

      const records = Array.isArray(data)
        ? data
        : data.executions || []

      setExecutions(records)
    } catch (err) {
      console.error('Agent executions loading failed:', err)
      setError(
        err.response?.data?.detail ||
        'Unable to load agent executions. Check your backend connection.'
      )
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadExecutions()
  }, [loadExecutions])

  const filteredExecutions = useMemo(() => {
    return executions.filter((execution) => {
      const name = String(execution.agent_name || '').toLowerCase()
      const status = getStatus(execution)
      const query = search.toLowerCase()

      const matchesSearch = name.includes(query)
      const matchesStatus =
        statusFilter === 'all' ||
        status === statusFilter ||
        (statusFilter === 'completed' && status === 'success') ||
        (statusFilter === 'failed' && status === 'error')

      return matchesSearch && matchesStatus
    })
  }, [executions, search, statusFilter])

  const completedCount = executions.filter((item) =>
    ['completed', 'success', 'succeeded'].includes(getStatus(item))
  ).length

  const failedCount = executions.filter((item) =>
    ['failed', 'error'].includes(getStatus(item))
  ).length

  const runningCount = executions.filter((item) =>
    ['running', 'processing', 'pending'].includes(getStatus(item))
  ).length

  return (
    <div className="agents-page">
      <section className="agents-hero">
        <div>
          <div className="agents-eyebrow">
            <BrainCircuit size={15} />
            INTELLIGENT AUTOMATION
          </div>

          <h1>AI Agent Control Center</h1>

          <p>
            Monitor real LangGraph agent executions and track
            your knowledge intelligence workflows.
          </p>
        </div>

        <button
          className="agents-refresh-button"
          onClick={() => loadExecutions(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={17}
            className={refreshing ? 'agent-spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </section>

      <section className="agents-stats">
        <article className="agent-stat-card">
          <div className="agent-stat-icon agent-stat-blue">
            <Activity size={21} />
          </div>
          <span>Total Executions</span>
          <strong>{loading ? '...' : executions.length}</strong>
          <small>Recorded workflows</small>
        </article>

        <article className="agent-stat-card">
          <div className="agent-stat-icon agent-stat-green">
            <CheckCircle2 size={21} />
          </div>
          <span>Completed</span>
          <strong>{loading ? '...' : completedCount}</strong>
          <small>Successful executions</small>
        </article>

        <article className="agent-stat-card">
          <div className="agent-stat-icon agent-stat-red">
            <XCircle size={21} />
          </div>
          <span>Failed</span>
          <strong>{loading ? '...' : failedCount}</strong>
          <small>Failed executions</small>
        </article>

        <article className="agent-stat-card">
          <div className="agent-stat-icon agent-stat-violet">
            <Zap size={21} />
          </div>
          <span>In Progress</span>
          <strong>{loading ? '...' : runningCount}</strong>
          <small>Active or pending</small>
        </article>
      </section>

      <section className="panel agents-workspace">
        <div className="agents-section-header">
          <div>
            <h3>Execution History</h3>
            <p>Real execution records from your backend</p>
          </div>
          <span className="agents-live-indicator">
            <span /> BACKEND DATA
          </span>
        </div>

        <div className="agents-toolbar">
          <div className="agents-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search agent names..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter executions by status"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="running">Running</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        {error && (
          <div className="agents-error" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {loading ? (
          <div className="agents-empty">
            <LoaderCircle size={28} className="agent-spin" />
            <strong>Loading agent executions...</strong>
          </div>
        ) : filteredExecutions.length === 0 ? (
          <div className="agents-empty">
            <div className="agents-empty-icon">
              <Bot size={30} />
            </div>
            <strong>
              {executions.length === 0
                ? 'No agent executions recorded yet'
                : 'No matching executions found'}
            </strong>
            <p>
              {executions.length === 0
                ? 'Run a question through the AI Assistant to create agent execution records.'
                : 'Try another search term or status filter.'}
            </p>
            {executions.length > 0 && (
              <button
                className="agents-clear-button"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('all')
                }}
              >
                <X size={15} /> Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="agents-table-wrap">
            <table className="agents-table">
              <thead>
                <tr>
                  <th>Agent</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Execution ID</th>
                </tr>
              </thead>

              <tbody>
                {filteredExecutions.map((execution, index) => {
                  const status = getStatus(execution)

                  return (
                    <tr
                      key={execution.id || index}
                      className="agent-clickable-row"
                      onClick={() => setSelectedExecution(execution)}
                      style={{ cursor: 'pointer' }}
                      title="Click to view execution details"
                    >
                      <td>
                        <div className="agent-name-cell">
                          <div className="agent-row-icon">
                            <BrainCircuit size={18} />
                          </div>
                          <div>
                            <strong>
                              {execution.agent_name || 'Unnamed Agent'}
                            </strong>
                            <span>View execution details ↗</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className={`agent-status agent-status-${status}`}>
                          <StatusIcon status={status} />
                          {status.replaceAll('_', ' ')}
                        </span>
                      </td>

                      <td>
                        <span className="agent-date">
                          <Clock3 size={14} />
                          {formatDate(
                            execution.started_at || execution.created_at
                          )}
                        </span>
                      </td>

                      <td>
                        <span className="agent-id">
                          {execution.id || 'Not available'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="agents-table-footer">
          Showing {filteredExecutions.length} of {executions.length} executions
        </div>
      </section>

      {selectedExecution && (
        <ExecutionDetailsModal
          execution={selectedExecution}
          onClose={() => setSelectedExecution(null)}
        />
      )}
    </div>
  )
}

export default AIAgents
