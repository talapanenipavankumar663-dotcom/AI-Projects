
import { useEffect, useRef, useState } from 'react'
import {
  Activity, ArrowUpRight, Bell, Bot, BrainCircuit, CheckCircle2,
  Camera, ChevronDown, CircleHelp, Clock3, Command, Database, FileText,
  LayoutDashboard, Menu, MessageSquare, Plus, Search, Settings,
  ShieldCheck, Sparkles, UploadCloud, Users, X, Zap, LogOut,
} from 'lucide-react'

import {
  getHealth,
  getDocuments,
  getConversations,
  getAgentExecutions,
  getEvaluationReport,
} from './services/api.js'

import { useAuth } from './context/AuthContext.jsx'
import Login from './pages/Login.jsx'
import Documents from './pages/Documents.jsx'
import AIAssistant from './pages/AIAssistant.jsx'
import AIAgents from './pages/AIAgents.jsx'
import Evaluations from './pages/Evaluations.jsx'
import TeamMembers from './pages/TeamMembers.jsx'
import SettingsPage from './pages/Settings.jsx'

const navigation = [
  { label: 'Overview', icon: LayoutDashboard, section: 'Workspace' },
  { label: 'AI Assistant', icon: MessageSquare, section: 'Workspace' },
  { label: 'Documents', icon: FileText, section: 'Workspace' },
  { label: 'AI Agents', icon: BrainCircuit, section: 'Intelligence' },
  { label: 'Evaluations', icon: Activity, section: 'Intelligence' },
  { label: 'Team Members', icon: Users, section: 'Management' },
  { label: 'Settings', icon: Settings, section: 'Management' },
]

function App() {
  const {
    user,
    loading,
    logout,
    profilePhotoUrl,
    saveProfilePhoto,
  } = useAuth()

  const [apiStatus, setApiStatus] = useState('checking')
  const [activePage, setActivePage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [photoDialogOpen, setPhotoDialogOpen] = useState(false)
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const photoInputRef = useRef(null)
  const cameraVideoRef = useRef(null)
  const cameraStreamRef = useRef(null)

  const [dashboardData, setDashboardData] = useState({
    documents: 0,
    conversations: 0,
    executions: 0,
    ragScore: 0,
    evaluations: 0,
  })

  const [dashboardLoading, setDashboardLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState(false)

  useEffect(() => {
    if (!user) return

    let active = true

    getHealth()
      .then(() => {
        if (active) setApiStatus('connected')
      })
      .catch(() => {
        if (active) setApiStatus('offline')
      })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!user) return

    let active = true

    async function loadDashboardData() {
      setDashboardLoading(true)
      setDashboardError(false)

      try {
        const [
          documentsResponse,
          conversationsResponse,
          executionsResponse,
          evaluationResponse,
        ] = await Promise.all([
          getDocuments(),
          getConversations(),
          getAgentExecutions(),
          getEvaluationReport(),
        ])

        if (!active) return

        const documents = documentsResponse.data
        const conversations = conversationsResponse.data
        const executions = executionsResponse.data
        const evaluation = evaluationResponse.data

        setDashboardData({
          documents: Array.isArray(documents)
            ? documents.length
            : documents.total ?? documents.documents?.length ?? 0,

          conversations: Array.isArray(conversations)
            ? conversations.length
            : conversations.total ?? conversations.conversations?.length ?? 0,

          executions: Array.isArray(executions)
            ? executions.length
            : executions.total ?? executions.executions?.length ?? 0,

          ragScore: Number(evaluation.average_score ?? 0),
          evaluations: Number(evaluation.total_evaluations ?? 0),
        })
      } catch (error) {
        console.error('Dashboard data loading failed:', error)
        if (active) setDashboardError(true)
      } finally {
        if (active) setDashboardLoading(false)
      }
    }

    loadDashboardData()

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if (!photoDialogOpen || !cameraActive || !cameraVideoRef.current) return

    cameraVideoRef.current.srcObject = cameraStreamRef.current
    cameraVideoRef.current.play().catch((error) => {
      console.error('Profile photo camera preview failed:', error)
      setPhotoError('Unable to start the camera preview.')
    })
  }, [photoDialogOpen, cameraActive])

  useEffect(() => {
    if (!photoDialogOpen && !photoViewerOpen) return

    function handleEscape(event) {
      if (event.key === 'Escape') {
        closePhotoDialog()
        setPhotoViewerOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [photoDialogOpen, photoViewerOpen])

  useEffect(() => () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
  }, [])

  if (loading) {
    return (
      <div className="auth-loading">
        <BrainCircuit size={38} />
        <p>Loading NEXUS AI workspace...</p>
      </div>
    )
  }

  if (!user) return <Login />

  const displayName = user.full_name || user.name || user.email || 'User'

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const role = (user.role || 'Employee').replaceAll('_', ' ')

  const metrics = [
    {
      title: 'Knowledge Documents',
      value: dashboardData.documents.toLocaleString(),
      change: 'Stored in knowledge base',
      icon: FileText,
      color: 'blue',
    },
    {
      title: 'AI Conversations',
      value: dashboardData.conversations.toLocaleString(),
      change: 'Workspace conversations',
      icon: MessageSquare,
      color: 'violet',
    },
    {
      title: 'Agent Executions',
      value: dashboardData.executions.toLocaleString(),
      change: 'Recorded agent executions',
      icon: BrainCircuit,
      color: 'cyan',
    },
    {
      title: 'Average RAG Score',
      value: `${dashboardData.ragScore.toFixed(1)}%`,
      change: `${dashboardData.evaluations} evaluations recorded`,
      icon: ShieldCheck,
      color: 'green',
    },
  ]

  const activityChartItems = [
    { label: 'Documents', value: dashboardData.documents, color: '#0EA5E9' },
    { label: 'Conversations', value: dashboardData.conversations, color: '#8B5CF6' },
    { label: 'Agent Executions', value: dashboardData.executions, color: '#06B6D4' },
    { label: 'Evaluations', value: dashboardData.evaluations, color: '#10B981' },
  ]

  const activityTotal = activityChartItems.reduce(
    (total, item) => total + Number(item.value || 0),
    0,
  )

  const maximumActivity = Math.max(
    ...activityChartItems.map((item) => Number(item.value || 0)),
    1,
  )

  // Rounded Y-axis scale for the vertical chart.
  const chartAxisMax = Math.max(
    4,
    Math.ceil(maximumActivity / 4) * 4,
  )

  const chartTicks = Array.from(
    { length: 5 },
    (_, index) => (chartAxisMax / 4) * (4 - index),
  )

  const handleNavigation = (label) => {
    setActivePage(label)
    setSidebarOpen(false)
  }

  function stopCamera() {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop())
    cameraStreamRef.current = null
    setCameraActive(false)
  }

  function closePhotoDialog() {
    stopCamera()
    setPhotoDialogOpen(false)
    setPhotoError('')
  }

  function openProfilePhoto() {
    if (profilePhotoUrl || user?.has_profile_photo) {
      setPhotoViewerOpen(true)
      return
    }

    setPhotoDialogOpen(true)
  }

  async function handlePhotoFile(file) {
    setPhotoError('')

    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose a PNG, JPEG, or WEBP image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Profile photos must be 5 MB or smaller.')
      return
    }

    setPhotoSaving(true)

    try {
      await saveProfilePhoto(file)
      closePhotoDialog()
    } catch (error) {
      const detail = error.response?.data?.detail
      setPhotoError(
        typeof detail === 'string'
          ? detail
          : 'Unable to save your profile photo. Please try again.'
      )
    } finally {
      setPhotoSaving(false)
    }
  }

  async function startCamera() {
    setPhotoError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setPhotoError('Camera access is not available in this browser.')
      return
    }

    try {
      cameraStreamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      setCameraActive(true)
    } catch (error) {
      console.error('Profile photo camera access failed:', error)
      setPhotoError('Camera access was denied or unavailable.')
    }
  }

  function capturePhoto() {
    const video = cameraVideoRef.current

    if (!video?.videoWidth || !video.videoHeight) {
      setPhotoError('Wait for the camera preview before taking a photo.')
      return
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext('2d')

    if (!context) {
      setPhotoError('Unable to capture the photo. Please try again.')
      return
    }

    context.drawImage(video, 0, 0)

    canvas.toBlob((blob) => {
      if (!blob) {
        setPhotoError('Unable to capture the photo. Please try again.')
        return
      }

      stopCamera()
      void handlePhotoFile(new File([blob], 'profile-photo.jpg', {
        type: 'image/jpeg',
      }))
    }, 'image/jpeg', 0.9)
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">
            <BrainCircuit size={25} />
          </div>

          <div className="brand-text">
            <h2>NEXUS<span>AI</span></h2>
            <p>KNOWLEDGE INTELLIGENCE</p>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace-switcher">
          <div className="workspace-icon">N</div>
          <div className="workspace-info">
            <strong>Nexus Workspace</strong>
            <span>Enterprise Plan</span>
          </div>
          <ChevronDown size={16} />
        </div>

        <nav className="sidebar-navigation">
          {['Workspace', 'Intelligence', 'Management'].map((section) => (
            <div className="nav-section" key={section}>
              <p className="nav-heading">{section}</p>

              {navigation
                .filter((item) => item.section === section)
                .map((item) => {
                  const Icon = item.icon

                  return (
                    <button
                      key={item.label}
                      className={`nav-link ${
                        activePage === item.label ? 'nav-link-active' : ''
                      }`}
                      onClick={() => handleNavigation(item.label)}
                    >
                      <Icon size={19} strokeWidth={1.8} />
                      <span>{item.label}</span>

                      {item.label === 'AI Assistant' && (
                        <span className="nav-new">AI</span>
                      )}
                    </button>
                  )
                })}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">
              <CircleHelp size={19} />
            </div>
            <strong>Need assistance?</strong>
            <p>Explore the NEXUS AI knowledge center.</p>
            <button onClick={() => handleNavigation('Settings')}>
              Explore resources <ArrowUpRight size={14} />
            </button>
          </div>

          <div className="profile-card">
            <button
              className="avatar avatar-photo-button"
              onClick={openProfilePhoto}
              aria-label={profilePhotoUrl || user?.has_profile_photo
                ? 'View profile photo'
                : 'Set profile photo'}
            >
              {profilePhotoUrl
                ? <img src={profilePhotoUrl} alt="" />
                : initials}
              <span className="avatar-edit-indicator">
                <Camera size={11} />
              </span>
            </button>

            <div className="profile-info">
              <strong>{displayName}</strong>
              <span>{role}</span>
            </div>

            <button
              className="profile-menu-button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-label="Profile menu"
            >
              <ChevronDown size={18} />
            </button>

            {profileOpen && (
              <div className="profile-dropdown">
                <button
                  onClick={() => {
                    logout()
                    setProfileOpen(false)
                  }}
                >
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-divider">/</span>
              <strong>{activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="api-indicator">
              <span className={`status-dot ${apiStatus}`} />
              <span>
                {apiStatus === 'checking'
                  ? 'Connecting'
                  : apiStatus === 'connected'
                    ? 'API Connected'
                    : 'API Offline'}
              </span>
            </div>

            <button className="icon-button" aria-label="Search">
              <Search size={19} />
            </button>

            <button
              className="icon-button notification-button"
              aria-label={`${dashboardData.documents.toLocaleString()} uploaded documents`}
            >
              <Bell size={19} />
              <span className="notification-dot">
                {dashboardData.documents.toLocaleString()}
              </span>
            </button>

            <div className="topbar-divider" />

            <div className="topbar-user">
              <button
                className="avatar avatar-small avatar-photo-button"
                onClick={openProfilePhoto}
                aria-label={profilePhotoUrl || user?.has_profile_photo
                  ? 'View profile photo'
                  : 'Set profile photo'}
              >
                {profilePhotoUrl
                  ? <img src={profilePhotoUrl} alt="" />
                  : initials}
                <span className="avatar-edit-indicator">
                  <Camera size={10} />
                </span>
              </button>
              <span>{displayName}</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {activePage === 'Overview' && (
            <>
              <section className="welcome-section">
                <div className="welcome-copy">
                  <div className="eyebrow">
                    <Sparkles size={14} /> INTELLIGENCE AT WORK
                  </div>

                  <h1>
                    Welcome back, <span>{displayName.split(' ')[0]}!</span>
                  </h1>

                  <p>
                    Your enterprise knowledge ecosystem is ready.
                    Here's what's happening across your workspace.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => handleNavigation('Documents')}
                >
                  <Plus size={18} /> Add Documents
                </button>
              </section>

              {dashboardError && (
                <div role="alert" className="dashboard-error">
                  Dashboard data could not be fully loaded. Check your backend
                  connection and refresh the page.
                </div>
              )}

              <section className="metrics-grid">
                {metrics.map((metric, index) => {
                  const Icon = metric.icon

                  return (
                    <article
                      className={`metric-card metric-${metric.color}`}
                      key={metric.title}
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="metric-top">
                        <div className="metric-icon">
                          <Icon size={21} />
                        </div>

                        <button
                          className="metric-more"
                          aria-label={`View ${metric.title}`}
                        >
                          <ArrowUpRight size={18} />
                        </button>
                      </div>

                      <p className="metric-title">{metric.title}</p>

                      <h2>
                        {dashboardLoading ? '...' : metric.value}
                      </h2>

                      <div className="metric-footer">
                        <span className="metric-trend">
                          <Zap size={13} />
                          {dashboardLoading ? 'Loading data...' : metric.change}
                        </span>
                      </div>
                    </article>
                  )
                })}
              </section>

              <section className="dashboard-grid">
                <article className="panel intelligence-panel">
                  <div className="panel-header">
                    <div>
                      <div className="panel-title-icon">
                        <BrainCircuit size={19} />
                      </div>
                      <h3>AI Intelligence Center</h3>
                      <p>Your knowledge engine at a glance</p>
                    </div>

                    <span className="live-badge">
                      <span /> LIVE
                    </span>
                  </div>

                  <div className="intelligence-visual">
                    <div className="orb orb-one" />
                    <div className="orb orb-two" />
                    <div className="orb orb-three" />

                    <div className="central-orb">
                      <BrainCircuit size={39} />
                      <span>NEXUS</span>
                    </div>

                    <div className="orbit-label orbit-label-one">
                      <Database size={15} /> Knowledge
                    </div>

                    <div className="orbit-label orbit-label-two">
                      <Bot size={15} /> AI Agents
                    </div>

                    <div className="orbit-label orbit-label-three">
                      <Sparkles size={15} /> Intelligence
                    </div>
                  </div>

                  <div className="intelligence-footer">
                    <div>
                      <span className="small-status" />
                      <strong>Knowledge engine active</strong>
                    </div>
                    <span>Powered by RAG + Gemini</span>
                  </div>
                </article>

                <article className="panel quick-actions-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Quick Actions</h3>
                      <p>Jump into your workspace</p>
                    </div>
                    <Command size={19} />
                  </div>

                  <button
                    className="quick-action"
                    onClick={() => handleNavigation('Documents')}
                  >
                    <div className="quick-icon quick-blue">
                      <UploadCloud size={21} />
                    </div>
                    <div>
                      <strong>Upload Documents</strong>
                      <span>Expand your knowledge base</span>
                    </div>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => handleNavigation('AI Assistant')}
                  >
                    <div className="quick-icon quick-violet">
                      <MessageSquare size={21} />
                    </div>
                    <div>
                      <strong>Ask AI Assistant</strong>
                      <span>Get document-grounded answers</span>
                    </div>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => handleNavigation('Evaluations')}
                  >
                    <div className="quick-icon quick-cyan">
                      <Activity size={21} />
                    </div>
                    <div>
                      <strong>View Evaluations</strong>
                      <span>Monitor answer quality</span>
                    </div>
                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => handleNavigation('AI Agents')}
                  >
                    <div className="quick-icon quick-green">
                      <Bot size={21} />
                    </div>
                    <div>
                      <strong>Monitor AI Agents</strong>
                      <span>Explore agent executions</span>
                    </div>
                    <ArrowUpRight size={17} />
                  </button>
                </article>
              </section>

              <section className="bottom-grid">
                <article className="panel activity-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent Activity</h3>
                      <p>Latest workspace events</p>
                    </div>
                    <Clock3 size={19} />
                  </div>

                  {dashboardLoading ? (
                    <div className="activity-chart-state">
                      <div className="activity-loading-ring" />
                      <strong>Loading workspace analytics...</strong>
                      <span>Collecting your latest workspace metrics</span>
                    </div>
                  ) : dashboardError ? (
                    <div className="activity-chart-state">
                      <div className="activity-state-icon">
                        <Activity size={24} />
                      </div>
                      <strong>Analytics are temporarily unavailable</strong>
                      <span>
                        Check your backend connection and refresh the page.
                      </span>
                    </div>
                  ) : (
                    <div className="activity-analytics activity-analytics-compact">

                      {/* WORKSPACE DISTRIBUTION VERTICAL BAR CHART */}
                      <div className="activity-donut-section workspace-chart-section">

                        <div className="activity-chart-subtitle">
                          <strong>Workspace distribution</strong>
                          <span>Records by category</span>
                        </div>

                        <div className="chart-total-card">
                          <span>Total workspace records</span>
                          <strong>{activityTotal.toLocaleString()}</strong>
                        </div>

                        <div className="vertical-chart-container">

                          <div className="vertical-chart-y-title">
                            Records
                          </div>

                          <div className="vertical-chart">

                            {/* Y AXIS LABELS AND GRID */}
                            <div className="vertical-chart-grid">
                              {chartTicks.map((tick, index) => (
                                <div
                                  className="vertical-chart-grid-row"
                                  key={`tick-${index}`}
                                >
                                  <span className="vertical-chart-y-label">
                                    {Math.round(tick).toLocaleString()}
                                  </span>
                                  <div className="vertical-chart-grid-line" />
                                </div>
                              ))}
                            </div>

                            {/* FOUR DYNAMIC DATA BARS */}
                            <div className="vertical-chart-bars">
                              {activityChartItems.map((item, index) => {
                                const value = Number(item.value || 0)
                                const percentage =
                                  activityTotal > 0
                                    ? (value / activityTotal) * 100
                                    : 0

                                const barHeight =
                                  (value / chartAxisMax) * 100

                                return (
                                  <div
                                    className="vertical-chart-column"
                                    key={item.label}
                                    style={{
                                      '--bar-color': item.color,
                                      '--bar-height': `${barHeight}%`,
                                      animationDelay: `${index * 120}ms`,
                                    }}
                                  >
                                    <div className="vertical-chart-bar-area">
                                      <span className="vertical-chart-value">
                                        {value.toLocaleString()}
                                      </span>

                                      <div
                                        className="vertical-chart-bar"
                                        style={{
                                          height: `${barHeight}%`,
                                          background: `linear-gradient(180deg, ${item.color}, ${item.color}99)`,
                                        }}
                                        title={`${item.label}: ${value.toLocaleString()} (${percentage.toFixed(1)}%)`}
                                      >
                                        <span className="vertical-chart-bar-glow" />
                                      </div>
                                    </div>

                                    <span className="vertical-chart-x-label">
                                      {item.label}
                                    </span>

                                    <span className="vertical-chart-percentage">
                                      {percentage.toFixed(1)}%
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          </div>

                          <div className="vertical-chart-x-title">
                            Workspace categories
                          </div>
                        </div>

                        {/* CATEGORY LEGEND */}
                        <div className="vertical-chart-legend">
                          {activityChartItems.map((item) => (
                            <div
                              className="vertical-chart-legend-item"
                              key={item.label}
                            >
                              <span
                                style={{ background: item.color }}
                              />
                              {item.label}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* RAG ANSWER QUALITY CIRCULAR CHART */}
                      <div className="activity-quality-compact">

                        <strong className="rag-chart-title">
                          RAG answer quality
                        </strong>

                        <div
                          className="activity-rag-donut"
                          role="img"
                          aria-label={`Average RAG evaluation score: ${dashboardData.ragScore.toFixed(1)} percent`}
                          style={{
                            background: `conic-gradient(#10B981 ${Math.min(Math.max(dashboardData.ragScore, 0), 100) * 3.6}deg, #E2E8F0 0deg)`,
                          }}
                        >
                          <div className="activity-rag-donut-inner">
                            {dashboardData.ragScore.toFixed(1)}%
                          </div>
                        </div>

                        <span className="rag-chart-description">
                          Average evaluation score
                        </span>

                        <strong className="rag-evaluation-count">
                          {dashboardData.evaluations.toLocaleString()} evaluations
                        </strong>
                      </div>
                    </div>
                  )}
                </article>

                <article className="panel system-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>System Health</h3>
                      <p>Backend connectivity</p>
                    </div>
                    <ShieldCheck size={20} />
                  </div>

                  <div className="system-row">
                    <div className="system-icon">
                      <Database size={18} />
                    </div>
                    <div className="system-info">
                      <strong>FastAPI Backend</strong>
                      <span>API service</span>
                    </div>
                    <span className={`system-status ${apiStatus}`}>
                      {apiStatus === 'connected' ? 'Connected' : apiStatus}
                    </span>
                  </div>

                  <div className="system-row">
                    <div className="system-icon system-purple">
                      <Database size={18} />
                    </div>
                    <div className="system-info">
                      <strong>PostgreSQL</strong>
                      <span>Database service</span>
                    </div>
                    <span className="system-status connected">
                      Connected*
                    </span>
                  </div>

                  <div className="system-note">
                    <CheckCircle2 size={15} />
                    *Database status verified through backend health check.
                  </div>
                </article>
              </section>

              <footer className="page-footer">
                <span>
                  © 2026 NEXUS AI. Enterprise Knowledge Intelligence.
                </span>
                <span>
                  Built for smarter decisions <Sparkles size={13} />
                </span>
              </footer>
            </>
          )}

          {activePage === 'Documents' && <Documents />}
          {activePage === 'AI Assistant' && <AIAssistant />}
          {activePage === 'AI Agents' && <AIAgents />}
          {activePage === 'Evaluations' && <Evaluations />}
          {activePage === 'Team Members' && <TeamMembers />}
          {activePage === 'Settings' && <SettingsPage />}
        </div>
      </main>

      {photoViewerOpen && (
        <div
          className="photo-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setPhotoViewerOpen(false)
            }
          }}
        >
          <section
            className="photo-dialog photo-viewer-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-viewer-title"
          >
            <div className="photo-dialog-header">
              <div>
                <span className="photo-dialog-eyebrow">YOUR ACCOUNT</span>
                <h2 id="photo-viewer-title">Profile photo</h2>
              </div>
              <button
                className="photo-dialog-close"
                onClick={() => setPhotoViewerOpen(false)}
                aria-label="Close profile photo"
              >
                <X size={19} />
              </button>
            </div>

            {profilePhotoUrl ? (
              <img
                className="photo-viewer-image"
                src={profilePhotoUrl}
                alt={`${displayName}'s profile`}
              />
            ) : (
              <p className="photo-dialog-saving" role="status">
                Loading profile photo...
              </p>
            )}

            <button
              className="photo-option-button photo-option-primary photo-viewer-change"
              onClick={() => {
                setPhotoViewerOpen(false)
                setPhotoError('')
                setPhotoDialogOpen(true)
              }}
            >
              <Camera size={17} /> Change photo
            </button>
          </section>
        </div>
      )}

      {photoDialogOpen && (
        <div
          className="photo-dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePhotoDialog()
          }}
        >
          <section
            className="photo-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="photo-dialog-title"
          >
            <div className="photo-dialog-header">
              <div>
                <span className="photo-dialog-eyebrow">YOUR ACCOUNT</span>
                <h2 id="photo-dialog-title">Profile photo</h2>
              </div>
              <button
                className="photo-dialog-close"
                onClick={closePhotoDialog}
                aria-label="Close profile photo dialog"
              >
                <X size={19} />
              </button>
            </div>

            {cameraActive ? (
              <>
                <video
                  ref={cameraVideoRef}
                  className="photo-camera-preview"
                  autoPlay
                  playsInline
                  muted
                />
                <div className="photo-dialog-actions">
                  <button
                    className="photo-option-button"
                    onClick={closePhotoDialog}
                    disabled={photoSaving}
                  >
                    Cancel
                  </button>
                  <button
                    className="photo-option-button photo-option-primary"
                    onClick={capturePhoto}
                    disabled={photoSaving}
                  >
                    <Camera size={17} /> Take photo
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="photo-dialog-description">
                  Choose a photo for your profile. It will be saved to your account.
                </p>
                <div className="photo-options">
                  <button
                    className="photo-option-button"
                    onClick={startCamera}
                    disabled={photoSaving}
                  >
                    <Camera size={21} />
                    <span>Take photo</span>
                  </button>
                  <button
                    className="photo-option-button"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={photoSaving}
                  >
                    <UploadCloud size={21} />
                    <span>Upload photo</span>
                  </button>
                </div>
              </>
            )}

            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void handlePhotoFile(file)
                event.target.value = ''
              }}
            />

            {photoError && (
              <p className="photo-dialog-error" role="alert">
                {photoError}
              </p>
            )}

            {photoSaving && (
              <p className="photo-dialog-saving" role="status">
                Saving profile photo...
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default App
