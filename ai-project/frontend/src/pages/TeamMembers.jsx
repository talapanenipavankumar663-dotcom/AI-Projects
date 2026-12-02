
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  ShieldCheck,
  Mail,
  CheckCircle2,
  XCircle,
  UserRound,
  LoaderCircle,
  X,
  LockKeyhole,
  AlertCircle,
  Building2,
} from 'lucide-react'

import {
  getTeamMembers,
  createTeamMember,
  updateTeamMemberStatus,
} from '../services/api.js'

import { useAuth } from '../context/AuthContext'

function getErrorMessage(error) {
  return (
    error.response?.data?.detail ||
    error.message ||
    'Something went wrong. Please try again.'
  )
}

function TeamMembers() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'company_admin'

  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')

  const [showModal, setShowModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
  })

  const loadMembers = useCallback(async (isRefresh = false) => {
    if (!isAdmin) {
      setMembers([])
      setError('')
      setLoading(false)
      setRefreshing(false)
      return
    }

    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const response = await getTeamMembers()
      const data = response.data

      setMembers(Array.isArray(data) ? data : data.members || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [isAdmin])

  useEffect(() => {
    loadMembers()
  }, [loadMembers])

  const stats = useMemo(() => {
    const total = members.length
    const active = members.filter((member) => member.is_active).length
    const inactive = total - active
    const admins = members.filter(
      (member) => member.role === 'company_admin',
    ).length

    return { total, active, inactive, admins }
  }, [members])

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        member.full_name?.toLowerCase().includes(query) ||
        member.email?.toLowerCase().includes(query) ||
        member.role?.toLowerCase().includes(query)

      const matchesFilter =
        filter === 'all' ||
        (filter === 'active' && member.is_active) ||
        (filter === 'inactive' && !member.is_active)

      return matchesSearch && matchesFilter
    })
  }, [members, search, filter])

  const handleFormChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleCreateMember = async (event) => {
    event.preventDefault()
    setFormError('')

    if (form.password.length < 12) {
      setFormError('Password must contain at least 12 characters.')
      return
    }

    setSubmitting(true)

    try {
      await createTeamMember({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
      })

      setForm({
        full_name: '',
        email: '',
        password: '',
      })

      setShowModal(false)
      await loadMembers(true)
    } catch (err) {
      setFormError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleStatusChange = async (member) => {
    setActionError('')
    setUpdatingId(member.id)

    try {
      await updateTeamMemberStatus(member.id, !member.is_active)
      await loadMembers(true)
    } catch (err) {
      setActionError(getErrorMessage(err))
    } finally {
      setUpdatingId(null)
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return '—'

    const date = new Date(dateString)

    if (Number.isNaN(date.getTime())) return '—'

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  }

  const getInitials = (name = 'User') =>
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase()

  // Employee access-restricted view
  if (!isAdmin) {
    return (
      <div className="team-page">
        <section className="team-hero">
          <div className="team-hero-content">
            <div className="team-eyebrow">
              <Users size={15} />
              WORKSPACE MANAGEMENT
            </div>

            <h1>
              Team <span>Members</span>
            </h1>

            <p>
              Team member management is available only to company
              administrators.
            </p>

            <div className="team-hero-meta">
              <span>
                <Building2 size={15} />
                Enterprise Workspace
              </span>
              <span>
                <ShieldCheck size={15} />
                Secure member management
              </span>
            </div>
          </div>

          <div className="team-hero-art">
            <div className="team-art-ring team-ring-one" />
            <div className="team-art-ring team-ring-two" />
            <div className="team-art-core">
              <Users size={43} />
              <span>NEXUS</span>
            </div>
            <div className="team-art-node node-one">
              <UserRound size={17} />
            </div>
            <div className="team-art-node node-two">
              <ShieldCheck size={17} />
            </div>
            <div className="team-art-node node-three">
              <Mail size={17} />
            </div>
          </div>
        </section>

        <section className="team-table-panel">
          <div className="team-access-denied">
            <div className="team-stat-icon stat-orange">
              <LockKeyhole size={26} />
            </div>

            <h2>Administrator Access Required</h2>

            <p>
              You are signed in as an employee. Only company
              administrators can view the workspace directory,
              create employee accounts, and manage member access.
            </p>

            <span className="team-protected">
              <ShieldCheck size={15} />
              Your account is secure
            </span>
          </div>
        </section>
      </div>
    )
  }

  // Company Admin view
  return (
    <div className="team-page">
      <section className="team-hero">
        <div className="team-hero-content">
          <div className="team-eyebrow">
            <Users size={15} />
            WORKSPACE MANAGEMENT
          </div>

          <h1>
            Team <span>Members</span>
          </h1>

          <p>
            Manage your workspace people, control access, and keep your
            organization connected.
          </p>

          <div className="team-hero-meta">
            <span>
              <Building2 size={15} />
              Enterprise Workspace
            </span>
            <span>
              <ShieldCheck size={15} />
              Secure member management
            </span>
          </div>
        </div>

        <div className="team-hero-art">
          <div className="team-art-ring team-ring-one" />
          <div className="team-art-ring team-ring-two" />
          <div className="team-art-core">
            <Users size={43} />
            <span>NEXUS</span>
          </div>
          <div className="team-art-node node-one">
            <UserRound size={17} />
          </div>
          <div className="team-art-node node-two">
            <ShieldCheck size={17} />
          </div>
          <div className="team-art-node node-three">
            <Mail size={17} />
          </div>
        </div>
      </section>

      <section className="team-stats-grid">
        <article className="team-stat-card">
          <div className="team-stat-icon stat-blue">
            <Users size={21} />
          </div>
          <div>
            <span>Total Members</span>
            <strong>{loading ? '—' : stats.total}</strong>
            <small>Workspace accounts</small>
          </div>
        </article>

        <article className="team-stat-card">
          <div className="team-stat-icon stat-green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Active Members</span>
            <strong>{loading ? '—' : stats.active}</strong>
            <small>Access enabled</small>
          </div>
        </article>

        <article className="team-stat-card">
          <div className="team-stat-icon stat-orange">
            <XCircle size={21} />
          </div>
          <div>
            <span>Inactive Members</span>
            <strong>{loading ? '—' : stats.inactive}</strong>
            <small>Access disabled</small>
          </div>
        </article>

        <article className="team-stat-card">
          <div className="team-stat-icon stat-violet">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span>Administrators</span>
            <strong>{loading ? '—' : stats.admins}</strong>
            <small>Privileged accounts</small>
          </div>
        </article>
      </section>

      <section className="team-table-panel">
        <div className="team-panel-header">
          <div>
            <div className="team-panel-title">
              <h2>Workspace Directory</h2>
              <span className="team-count">{members.length}</span>
            </div>
            <p>View and manage everyone in your organization.</p>
          </div>

          <div className="team-header-actions">
            <button
              className="team-refresh-button"
              onClick={() => loadMembers(true)}
              disabled={refreshing || loading}
              title="Refresh members"
            >
              <RefreshCw
                size={16}
                className={refreshing ? 'team-spinning' : ''}
              />
              Refresh
            </button>

            <button
              className="primary-button team-add-button"
              onClick={() => {
                setFormError('')
                setShowModal(true)
              }}
            >
              <UserPlus size={17} />
              Add Member
            </button>
          </div>
        </div>

        <div className="team-toolbar">
          <div className="team-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by name, email, or role..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div className="team-filters">
            {[
              { label: 'All Members', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ].map((item) => (
              <button
                key={item.value}
                className={filter === item.value ? 'filter-active' : ''}
                onClick={() => setFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="team-alert team-alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => loadMembers()}>Retry</button>
          </div>
        )}

        {actionError && (
          <div className="team-alert team-alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{actionError}</span>
            <button onClick={() => setActionError('')}>
              Dismiss
            </button>
          </div>
        )}

        <div className="team-table-wrap">
          <table className="team-table">
            <thead>
              <tr>
                <th>MEMBER</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>JOINED</th>
                <th className="team-action-heading">ACCESS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="team-table-message">
                    <LoaderCircle className="team-spinning" size={23} />
                    Loading workspace members...
                  </td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="team-table-message">
                    <Users size={26} />
                    <strong>No members found</strong>
                    <span>Try changing your search or filter.</span>
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const memberIsAdmin = member.role === 'company_admin'

                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="team-member-cell">
                          <div
                            className={`team-member-avatar ${
                              memberIsAdmin ? 'team-admin-avatar' : ''
                            }`}
                          >
                            {getInitials(member.full_name)}
                          </div>

                          <div className="team-member-details">
                            <strong>{member.full_name}</strong>
                            <span>{member.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`team-role ${
                            memberIsAdmin
                              ? 'team-role-admin'
                              : 'team-role-employee'
                          }`}
                        >
                          {memberIsAdmin ? (
                            <ShieldCheck size={13} />
                          ) : (
                            <UserRound size={13} />
                          )}
                          {memberIsAdmin ? 'Administrator' : member.role}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`team-status ${
                            member.is_active ? 'status-active' : 'status-inactive'
                          }`}
                        >
                          <span />
                          {member.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="team-date">
                        {formatDate(member.created_at)}
                      </td>

                      <td className="team-action-cell">
                        {memberIsAdmin ? (
                          <span className="team-protected">
                            <LockKeyhole size={14} />
                            Protected
                          </span>
                        ) : (
                          <button
                            className={`team-access-button ${
                              member.is_active
                                ? 'access-disable'
                                : 'access-enable'
                            }`}
                            disabled={updatingId === member.id}
                            onClick={() => handleStatusChange(member)}
                          >
                            {updatingId === member.id ? (
                              <LoaderCircle
                                size={14}
                                className="team-spinning"
                              />
                            ) : member.is_active ? (
                              <XCircle size={14} />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            {member.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="team-table-footer">
          <span>
            Showing <strong>{filteredMembers.length}</strong> of{' '}
            <strong>{members.length}</strong> members
          </span>
          <span>
            <ShieldCheck size={14} />
            Company-scoped access
          </span>
        </div>
      </section>

      {showModal && (
        <div
          className="team-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setShowModal(false)
            }
          }}
        >
          <section
            className="team-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-modal-title"
          >
            <div className="team-modal-header">
              <div className="team-modal-icon">
                <UserPlus size={22} />
              </div>

              <button
                className="team-modal-close"
                onClick={() => setShowModal(false)}
                disabled={submitting}
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <h2 id="team-modal-title">Add a team member</h2>
            <p>
              Create an employee account for your NEXUS AI workspace.
            </p>

            <form onSubmit={handleCreateMember}>
              <label htmlFor="team-full-name">Full name</label>
              <input
                id="team-full-name"
                name="full_name"
                type="text"
                placeholder="Enter employee name"
                value={form.full_name}
                onChange={handleFormChange}
                minLength={2}
                maxLength={150}
                required
              />

              <label htmlFor="team-email">Work email</label>
              <input
                id="team-email"
                name="email"
                type="email"
                placeholder="employee@company.com"
                value={form.email}
                onChange={handleFormChange}
                required
              />

              <label htmlFor="team-password">Temporary password</label>
              <input
                id="team-password"
                name="password"
                type="password"
                placeholder="Minimum 12 characters"
                value={form.password}
                onChange={handleFormChange}
                minLength={12}
                maxLength={128}
                autoComplete="new-password"
                required
              />

              <div className="team-password-note">
                <LockKeyhole size={14} />
                Password must contain at least 12 characters.
              </div>

              {formError && (
                <div className="team-form-error" role="alert">
                  <AlertCircle size={16} />
                  {formError}
                </div>
              )}

              <div className="team-modal-actions">
                <button
                  type="button"
                  className="team-cancel-button"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={16}
                        className="team-spinning"
                      />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus size={16} />
                      Create Member
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default TeamMembers
