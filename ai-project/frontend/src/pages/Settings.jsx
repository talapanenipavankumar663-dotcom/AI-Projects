
import { useEffect, useState } from 'react'
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Save,
  Settings as SettingsIcon,
  ShieldCheck,
  User,
  Mail,
  AlertCircle,
} from 'lucide-react'

import { getCompanySettings, updateCompanySettings } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Settings() {
  const { user } = useAuth()

  const [company, setCompany] = useState(null)
  const [companyName, setCompanyName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const isAdmin = user?.role === 'company_admin'

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true)
        setError('')

        const response = await getCompanySettings()

        setCompany(response.data)
        setCompanyName(response.data.name || '')
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          'Unable to load workspace settings.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadSettings()
  }, [])

  async function handleSave(event) {
    event.preventDefault()

    if (!isAdmin) return

    const trimmedName = companyName.trim()

    if (trimmedName.length < 2) {
      setError('Company name must contain at least 2 characters.')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const response = await updateCompanySettings({
        name: trimmedName,
      })

      setCompany(response.data)
      setCompanyName(response.data.name)
      setMessage('Workspace settings updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Unable to update workspace settings.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="settings-loading">
        <Loader2 className="spin" size={26} />
        <span>Loading workspace settings...</span>
      </div>
    )
  }

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <div>
          <div className="settings-eyebrow">
            <SettingsIcon size={15} />
            WORKSPACE MANAGEMENT
          </div>
          <h1>Settings</h1>
          <p>Manage your organization profile and account information.</p>
        </div>

        <div className="settings-heading-icon">
          <SettingsIcon size={25} />
        </div>
      </div>

      {error && (
        <div className="settings-alert error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="settings-alert success">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      <div className="settings-layout">
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-card-icon blue">
              <Building2 size={21} />
            </div>
            <div>
              <h2>Organization Profile</h2>
              <p>Basic information about your workspace.</p>
            </div>
          </div>

          <form onSubmit={handleSave}>
            <div className="settings-field">
              <label htmlFor="companyName">Company / Workspace Name</label>
              <input
                id="companyName"
                type="text"
                value={companyName}
                onChange={(event) => setCompanyName(event.target.value)}
                disabled={!isAdmin || saving}
                minLength={2}
                maxLength={150}
                required
                placeholder="Enter company name"
              />
              <span className="settings-hint">
                {isAdmin
                  ? 'Only workspace administrators can change this name.'
                  : 'Only workspace administrators can edit this field.'}
              </span>
            </div>

            <div className="settings-field">
              <label>Workspace Created</label>
              <div className="settings-readonly">
                <CalendarDays size={17} />
                {company?.created_at
                  ? new Date(company.created_at).toLocaleDateString(
                      undefined,
                      {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      }
                    )
                  : 'Not available'}
              </div>
            </div>

            {isAdmin && (
              <div className="settings-actions">
                <button
                  type="submit"
                  className="settings-save-button"
                  disabled={saving || !companyName.trim()}
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            )}
          </form>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-card-icon violet">
              <User size={21} />
            </div>
            <div>
              <h2>Account Information</h2>
              <p>Your authenticated workspace account.</p>
            </div>
          </div>

          <div className="settings-field">
            <label>Full Name</label>
            <div className="settings-readonly">
              <User size={17} />
              {user?.full_name || 'Not available'}
            </div>
          </div>

          <div className="settings-field">
            <label>Email Address</label>
            <div className="settings-readonly">
              <Mail size={17} />
              {user?.email || 'Not available'}
            </div>
          </div>

          <div className="settings-field">
            <label>Account Role</label>
            <div className="settings-role">
              <ShieldCheck size={17} />
              {user?.role === 'company_admin'
                ? 'Company Administrator'
                : 'Employee'}
            </div>
          </div>
        </section>
      </div>

      <div className="settings-security-note">
        <ShieldCheck size={20} />
        <div>
          <strong>Workspace access protection</strong>
          <p>
            Organization settings are protected by backend authentication
            and role-based access control.
          </p>
        </div>
      </div>
    </div>
  )
}
