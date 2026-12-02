
import { useEffect, useRef, useState } from 'react'
import {
  Bot, Plus, Send, User, Sparkles, FileText,
  MessageSquare, Trash2, LoaderCircle, AlertCircle,
  PanelLeftClose, PanelLeftOpen, RefreshCw,
  ShieldCheck, ClipboardCheck, CheckCircle2,
  XCircle, AlertTriangle
} from 'lucide-react'

import {
  getConversations,
  createConversation,
  getConversation,
  sendChatMessage,
  deleteConversation,
  evaluateRAGResponse
} from '../services/api'

export default function AIAssistant() {
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    loadConversations()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function loadConversations() {
    setInitialLoading(true)
    setError('')

    try {
      const response = await getConversations()
      const data = response.data
      const list = Array.isArray(data) ? data : data.conversations || []

      setConversations(list)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to load conversations. Please refresh.'
      )
    } finally {
      setInitialLoading(false)
    }
  }

  async function startNewConversation() {
    setError('')
    setLoading(true)

    try {
      const response = await createConversation({
        title: 'New Conversation'
      })

      const conversation = response.data

      setConversations(prev => [conversation, ...prev])
      setActiveId(conversation.id)
      setMessages([])
      inputRef.current?.focus()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Could not create a new conversation.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function openConversation(id) {
    if (loading) return

    setActiveId(id)
    setMessages([])
    setError('')

    try {
      const response = await getConversation(id)
      const data = response.data

      const history = data.messages || []

      setMessages(history.map(message => ({
        role: message.role,
        content: message.content,
        sources: message.sources || [],
        context: '',
        evaluation: null,
        evaluating: false,
        evaluationError: ''
      })))
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Could not load this conversation.'
      )
    }
  }

  async function handleEvaluate(messageIndex) {
    const message = messages[messageIndex]

    if (!message || message.role !== 'assistant' || message.evaluating) {
      return
    }

    if (!message.context?.trim()) {
      setMessages(prev => prev.map((item, index) =>
        index === messageIndex
          ? {
              ...item,
              evaluationError:
                'Document context is unavailable. Ask a new question to evaluate its answer.'
            }
          : item
      ))
      return
    }

    const retrievedChunks = (message.sources || [])
      .filter(source =>
        typeof source.similarity_score === 'number' &&
        Number.isFinite(source.similarity_score)
      )
      .map(source => ({
        similarity_score: source.similarity_score
      }))

    setMessages(prev => prev.map((item, index) =>
      index === messageIndex
        ? {
            ...item,
            evaluating: true,
            evaluationError: '',
            evaluation: null
          }
        : item
    ))

    try {
      const response = await evaluateRAGResponse({
        question: message.question,
        answer: message.content,
        context: message.context,
        retrieved_chunks: retrievedChunks
      })

      setMessages(prev => prev.map((item, index) =>
        index === messageIndex
          ? {
              ...item,
              evaluating: false,
              evaluation: response.data,
              evaluationError: ''
            }
          : item
      ))
    } catch (err) {
      setMessages(prev => prev.map((item, index) =>
        index === messageIndex
          ? {
              ...item,
              evaluating: false,
              evaluationError:
                err.response?.data?.detail ||
                'Evaluation failed. Please try again.'
            }
          : item
      ))
    }
  }

  async function handleSend(event) {
    event?.preventDefault()

    const text = question.trim()
    if (!text || loading) return

    let conversationId = activeId
    setError('')

    if (!conversationId) {
      try {
        const response = await createConversation({
          title: text.slice(0, 60)
        })

        conversationId = response.data.id
        setActiveId(conversationId)
        setConversations(prev => [response.data, ...prev])
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          'Could not create a conversation.'
        )
        return
      }
    }

    setQuestion('')
    setLoading(true)

    setMessages(prev => [
      ...prev,
      { role: 'user', content: text },
    ])

    try {
      const response = await sendChatMessage(conversationId, text)
      const data = response.data

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer || 'No answer was returned.',
          question: data.question || text,
          context: data.context || '',
          sources: data.sources || [],
          evaluation: null,
          evaluating: false,
          evaluationError: ''
        }
      ])

      loadConversations()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Something went wrong while generating the answer.'
      )
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  async function handleDelete(id, event) {
    event.stopPropagation()

    if (!window.confirm('Delete this conversation?')) return

    try {
      await deleteConversation(id)

      setConversations(prev => prev.filter(item => item.id !== id))

      if (activeId === id) {
        setActiveId(null)
        setMessages([])
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to delete this conversation.'
      )
    }
  }

  function formatDate(value) {
    if (!value) return ''
    return new Date(value).toLocaleDateString()
  }

  function getStatusClass(status) {
    const value = (status || '').toLowerCase()

    if (['excellent', 'good', 'faithful', 'supported'].includes(value)) {
      return 'success'
    }

    if (['poor', 'unfaithful', 'unsupported', 'failed'].includes(value)) {
      return 'danger'
    }

    return 'warning'
  }

  function renderEvaluation(evaluation) {
    if (!evaluation) return null

    const faithfulness = evaluation.faithfulness || {}
    const claims = faithfulness.claims || []
    const summary = faithfulness.claim_summary || {}

    const metrics = [
      {
        label: 'Retrieval Relevance',
        data: evaluation.retrieval_relevance
      },
      {
        label: 'Answer Relevance',
        data: evaluation.answer_relevance
      },
      {
        label: 'Faithfulness',
        data: faithfulness
      }
    ]

    return (
      <div className="evaluation-panel">

        {/* Overall evaluation score */}
        <div className="evaluation-score-panel">
          <div className="evaluation-score-content">
            <div className="evaluation-score-label">
              Overall Quality Score
            </div>

            <div className="evaluation-score-value">
              {typeof evaluation.overall_score === 'number'
                ? `${evaluation.overall_score.toFixed(2)}%`
                : 'N/A'}
            </div>

            <span className="evaluation-score-status">
              {evaluation.overall_status || 'Evaluated'}
            </span>
          </div>

          <ClipboardCheck size={42} />
        </div>

        {/* Evaluation metric cards */}
        <div className="evaluation-metrics-grid">
          {metrics.map(metric => {
            const score = metric.data?.score

            return (
              <div
                className="evaluation-metric-card"
                key={metric.label}
              >
                <div className="evaluation-metric-title">
                  {metric.label}
                </div>

                <div className="evaluation-metric-score">
                  {typeof score === 'number'
                    ? `${score.toFixed(1)}%`
                    : 'N/A'}
                </div>

                <div className="evaluation-progress-track">
                  <div
                    className="evaluation-progress-fill"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, score || 0)
                      )}%`
                    }}
                  />
                </div>

                <small>{metric.data?.status || 'Not available'}</small>
              </div>
            )
          })}
        </div>

        {/* Faithfulness analysis */}
        <div className="evaluation-section">
          <div className="evaluation-section-title">
            <ShieldCheck size={19} />
            Faithfulness Analysis
          </div>

          <div className="evaluation-faithfulness">
            <span className="evaluation-faithfulness-label">
              {faithfulness.faithfulness
                ? 'Answer passed faithfulness check'
                : 'Answer needs faithfulness review'}
            </span>

            <span className={`evaluation-claim-badge ${
              faithfulness.faithfulness
                ? 'supported'
                : 'unsupported'
            }`}>
              {faithfulness.faithfulness
                ? 'Faithful'
                : 'Review required'}
            </span>
          </div>

          {faithfulness.feedback && (
            <p className="evaluation-feedback">
              {faithfulness.feedback}
            </p>
          )}

          {/* Claim summary */}
          <div className="evaluation-claim-list">
            <div className="evaluation-claim-card">
              <strong>Claim Summary</strong>

              <p className="evaluation-feedback">
                Total: {summary.total ?? claims.length}
                {' · '}Supported: {summary.supported ?? 0}
                {' · '}Partially supported: {summary.partially_supported ?? 0}
                {' · '}Unsupported: {summary.unsupported ?? 0}
              </p>
            </div>

            {/* Individual claims */}
            {claims.map((claim, index) => {
              const verdict = (claim.verdict || '').toLowerCase()

              const badgeClass = verdict === 'supported'
                ? 'supported'
                : verdict === 'unsupported'
                  ? 'unsupported'
                  : 'partially_supported'

              const Icon = verdict === 'supported'
                ? CheckCircle2
                : verdict === 'unsupported'
                  ? XCircle
                  : AlertTriangle

              return (
                <div className="evaluation-claim-card" key={index}>
                  <div className="evaluation-section-title">
                    <Icon size={18} />
                    Claim {index + 1}

                    <span className={`evaluation-claim-badge ${badgeClass}`}>
                      {claim.verdict || 'Unclassified'}
                    </span>
                  </div>

                  <p className="evaluation-claim-text">
                    {claim.claim}
                  </p>

                  {claim.evidence?.length > 0 && (
                    <div className="evaluation-evidence">
                      <span className="evaluation-evidence-label">
                        Evidence from documents
                      </span>

                      {claim.evidence.map((evidence, evidenceIndex) => (
                        <blockquote key={evidenceIndex}>
                          {evidence}
                        </blockquote>
                      ))}
                    </div>
                  )}

                  {claim.explanation && (
                    <p className="evaluation-feedback">
                      {claim.explanation}
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="ai-workspace">

      <aside className={`ai-chat-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="ai-sidebar-top">
          <div className="ai-sidebar-brand">
            <div className="ai-brand-icon">
              <Bot size={20} />
            </div>

            {sidebarOpen && (
              <div>
                <strong>NEXUS AI</strong>
                <span>Knowledge Assistant</span>
              </div>
            )}
          </div>

          <button
            className="ai-icon-button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            title="Toggle sidebar"
          >
            {sidebarOpen
              ? <PanelLeftClose size={18} />
              : <PanelLeftOpen size={18} />}
          </button>
        </div>

        <button
          className="ai-new-chat"
          onClick={startNewConversation}
          disabled={loading}
        >
          <Plus size={18} />
          {sidebarOpen && 'New conversation'}
        </button>

        {sidebarOpen && (
          <>
            <div className="ai-history-heading">
              <span>RECENT CONVERSATIONS</span>

              <button
                className="ai-icon-button"
                onClick={loadConversations}
                title="Refresh history"
              >
                <RefreshCw size={15} />
              </button>
            </div>

            <div className="ai-history-list">
              {initialLoading ? (
                <div className="ai-history-empty">
                  <LoaderCircle className="ai-spinner" size={18} />
                  Loading history...
                </div>
              ) : conversations.length === 0 ? (
                <div className="ai-history-empty">
                  No conversations yet.
                </div>
              ) : (
                conversations.map(item => (
                  <div
                    key={item.id}
                    className={`ai-history-item ${
                      activeId === item.id ? 'active' : ''
                    }`}
                    onClick={() => openConversation(item.id)}
                  >
                    <MessageSquare size={16} />

                    <div className="ai-history-text">
                      <span>
                        {item.title || 'Untitled conversation'}
                      </span>
                      <small>{formatDate(item.created_at)}</small>
                    </div>

                    <button
                      className="ai-delete-button"
                      onClick={event => handleDelete(item.id, event)}
                      title="Delete conversation"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        <div className="ai-sidebar-footer">
          <div className="ai-online-dot" />
          {sidebarOpen && (
            <span>Connected to NEXUS backend</span>
          )}
        </div>
      </aside>

      <main className="ai-chat-main">

        <header className="ai-chat-header">
          <div>
            <div className="ai-header-title">
              <Sparkles size={19} />
              <h2>AI Knowledge Assistant</h2>
            </div>

            <p>
              Ask questions about your organization's documents
            </p>
          </div>

          <div className="ai-header-status">
            <span />
            API Connected
          </div>
        </header>

        <section className="ai-chat-content">

          {messages.length === 0 ? (
            <div className="ai-welcome">
              <div className="ai-welcome-icon">
                <Bot size={36} />
                <span><Sparkles size={15} /></span>
              </div>

              <div className="ai-welcome-label">
                NEXUS INTELLIGENCE
              </div>

              <h1>
                Your knowledge.<br />
                <span>One conversation away.</span>
              </h1>

              <p>
                Ask questions about uploaded documents. NEXUS AI
                retrieves relevant information and generates
                context-aware answers.
              </p>

              <div className="ai-suggestions">
                <button
                  onClick={() => setQuestion(
                    'Summarize the key Python topics in my uploaded documents.'
                  )}
                >
                  <FileText size={17} />
                  <span>
                    <strong>Summarize my documents</strong>
                    <small>
                      Get an overview of your knowledge base
                    </small>
                  </span>
                </button>

                <button
                  onClick={() => setQuestion(
                    'Explain Python strings with examples from my documents.'
                  )}
                >
                  <MessageSquare size={17} />
                  <span>
                    <strong>Explain a concept</strong>
                    <small>
                      Find and explain a topic from your files
                    </small>
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="ai-message-list">
              {messages.map((message, index) => (
                <article
                  key={index}
                  className={`ai-message ${
                    message.role === 'user' ? 'user' : 'assistant'
                  }`}
                >
                  <div className="ai-message-avatar">
                    {message.role === 'user'
                      ? <User size={18} />
                      : <Bot size={19} />}
                  </div>

                  <div className="ai-message-body">
                    <div className="ai-message-name">
                      {message.role === 'user' ? 'You' : 'NEXUS AI'}
                    </div>

                    <div className="ai-message-text">
                      {message.content}
                    </div>

                    {message.sources?.length > 0 && (
                      <div className="ai-sources">
                        <div className="ai-sources-title">
                          <FileText size={15} />
                          Retrieved sources ({message.sources.length})
                        </div>

                        {message.sources.map((source, sourceIndex) => (
                          <div
                            className="ai-source-item"
                            key={source.chunk_id || sourceIndex}
                          >
                            <FileText size={16} />

                            <div>
                              <strong>
                                {source.filename || 'Document'}
                              </strong>

                              <small>
                                Chunk {source.chunk_index ?? '-'}
                                {source.page_number != null
                                  ? ` · Page ${source.page_number}`
                                  : ''}
                              </small>
                            </div>

                            <span>
                              {typeof source.similarity_score === 'number'
                                ? `${(
                                    source.similarity_score * 100
                                  ).toFixed(1)}%`
                                : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {message.role === 'assistant' && message.context && (
                      <div className="ai-evaluate-section">
                        <button
                          className="ai-evaluate-button"
                          onClick={() => handleEvaluate(index)}
                          disabled={message.evaluating}
                        >
                          {message.evaluating
                            ? <LoaderCircle
                                size={16}
                                className="ai-spinner"
                              />
                            : <ShieldCheck size={16} />}

                          {message.evaluating
                            ? 'Evaluating answer...'
                            : message.evaluation
                              ? 'Evaluate again'
                              : 'Evaluate Answer'}
                        </button>

                        <span>
                          Check relevance and factual support using retrieved documents
                        </span>
                      </div>
                    )}

                    {message.role === 'assistant' && message.evaluationError && (
                      <div className="ai-evaluation-error">
                        <AlertCircle size={16} />
                        {message.evaluationError}
                      </div>
                    )}

                    {message.role === 'assistant' && message.evaluation && (
                      renderEvaluation(message.evaluation)
                    )}

                    {message.role === 'assistant' &&
                      !message.context &&
                      !message.evaluation && (
                        <div className="ai-no-context-note">
                          <AlertCircle size={14} />
                          Evaluation is unavailable for this historical
                          answer because its original document context
                          was not retained.
                        </div>
                      )}
                  </div>
                </article>
              ))}

              {loading && (
                <div className="ai-message assistant">
                  <div className="ai-message-avatar">
                    <Bot size={19} />
                  </div>

                  <div className="ai-thinking">
                    <LoaderCircle
                      size={17}
                      className="ai-spinner"
                    />
                    Searching knowledge base and generating answer...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}

          {error && (
            <div className="ai-error">
              <AlertCircle size={17} />
              {error}
              <button onClick={() => setError('')}>
                Dismiss
              </button>
            </div>
          )}

        </section>

        <footer className="ai-composer-area">
          <form className="ai-composer" onSubmit={handleSend}>
            <textarea
              ref={inputRef}
              value={question}
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  handleSend(event)
                }
              }}
              placeholder="Ask anything about your documents..."
              rows={1}
              disabled={loading}
            />

            <button
              type="submit"
              className="ai-send-button"
              disabled={!question.trim() || loading}
              title="Send message"
            >
              {loading
                ? <LoaderCircle
                    size={19}
                    className="ai-spinner"
                  />
                : <Send size={19} />}
            </button>
          </form>

          <div className="ai-composer-note">
            <span>
              <Sparkles size={13} />
              Powered by Gemini + RAG
            </span>

            <span>
              Answers are grounded in your workspace documents
            </span>
          </div>
        </footer>

      </main>
    </div>
  )
}
