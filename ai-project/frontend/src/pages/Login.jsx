
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BrainCircuit,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Building2,
  UserRound,
  UserPlus,
  LogIn,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { registerUser } from '../services/api'

export default function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [isRegister, setIsRegister] = useState(false)

  const [companyName, setCompanyName] = useState('')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  function switchMode(registerMode) {
    setIsRegister(registerMode)
    setError('')
    setSuccess('')
    setPassword('')
    setConfirmPassword('')
  }

  async function handleLogin(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    try {
      await login(email.trim().toLowerCase(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Login failed. Please check your credentials and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function handleRegister(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (password.length < 12) {
      setError('Password must contain at least 12 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.')
      return
    }

    setLoading(true)

    try {
      await registerUser({
        company_name: companyName.trim(),
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
      })

      setSuccess(
        'Company account created successfully! Please sign in using your registered email and password.'
      )

      setIsRegister(false)
      setCompanyName('')
      setFullName('')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Registration failed. Please check your information and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="login-brand">
          <div className="login-brand-icon">
            <BrainCircuit size={30} />
          </div>
          <div>
            <h1>NEXUS<span>AI</span></h1>
            <p>KNOWLEDGE INTELLIGENCE</p>
          </div>
        </div>

        <div className="login-visual-content">
          <div className="login-orbit">
            <div className="login-orbit-ring ring-one" />
            <div className="login-orbit-ring ring-two" />
            <div className="login-orbit-core">
              <BrainCircuit size={58} />
            </div>
            <span className="orbit-dot dot-one" />
            <span className="orbit-dot dot-two" />
            <span className="orbit-dot dot-three" />
          </div>

          <span className="login-eyebrow">
            <Sparkles size={15} /> INTELLIGENCE AT WORK
          </span>

          <h2>
            {isRegister ? (
              <>Build your intelligent<br />workspace.</>
            ) : (
              <>Your knowledge.<br />Connected intelligently.</>
            )}
          </h2>

          <p>
            {isRegister
              ? 'Create your organization workspace and bring your enterprise knowledge together with NEXUS AI.'
              : 'Discover information, ask questions, and transform enterprise knowledge into actionable insights with NEXUS AI.'}
          </p>
        </div>

        <div className="login-visual-footer">
          <ShieldCheck size={17} />
          Secure enterprise knowledge workspace
        </div>
      </section>

      <section className="login-form-section">
        <div className="login-form-wrapper">
          <div className="login-mobile-brand">
            <BrainCircuit size={28} />
            <strong>NEXUS<span>AI</span></strong>
          </div>

          <div className="login-heading">
            <span>
              {isRegister ? 'CREATE YOUR WORKSPACE' : 'WELCOME BACK'}
            </span>

            <h2>
              {isRegister
                ? 'Register your company'
                : 'Sign in to your workspace'}
            </h2>

            <p>
              {isRegister
                ? 'Create your company and administrator account.'
                : 'Enter your account details to continue.'}
            </p>
          </div>

          <form
            className="login-form"
            onSubmit={isRegister ? handleRegister : handleLogin}
          >
            {isRegister && (
              <>
                <label htmlFor="company-name">Company name</label>
                <div className="login-input-wrap">
                  <Building2 size={19} />
                  <input
                    id="company-name"
                    type="text"
                    placeholder="Enter your company name"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    minLength={2}
                    maxLength={150}
                    autoComplete="organization"
                    required
                  />
                </div>

                <label htmlFor="full-name">Administrator full name</label>
                <div className="login-input-wrap">
                  <UserRound size={19} />
                  <input
                    id="full-name"
                    type="text"
                    placeholder="Enter your full name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    minLength={2}
                    maxLength={150}
                    autoComplete="name"
                    required
                  />
                </div>
              </>
            )}

            <label htmlFor="login-email">Email address</label>
            <div className="login-input-wrap">
              <Mail size={19} />
              <input
                id="login-email"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="login-password-heading">
              <label htmlFor="login-password">Password</label>
            </div>

            <div className="login-input-wrap">
              <LockKeyhole size={19} />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder={
                  isRegister
                    ? 'Create a password (minimum 12 characters)'
                    : 'Enter your password'
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={
                  isRegister ? 'new-password' : 'current-password'
                }
                minLength={isRegister ? 12 : undefined}
                maxLength={128}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}
              </button>
            </div>

            {isRegister && (
              <>
                <label htmlFor="confirm-password">
                  Confirm password
                </label>

                <div className="login-input-wrap">
                  <LockKeyhole size={19} />
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                  >
                    {showConfirmPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </div>
              </>
            )}

            {isRegister && (
              <p style={{ fontSize: '12px', color: '#64748b', margin: '0' }}>
                Password must contain at least 12 characters.
              </p>
            )}

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  background: '#dcfce7',
                  color: '#166534',
                  fontSize: '13px',
                  lineHeight: 1.5,
                }}
              >
                {success}
              </div>
            )}

            <button
              className="login-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? isRegister
                  ? 'Creating account...'
                  : 'Signing in...'
                : isRegister
                  ? 'Create Company Account'
                  : 'Sign in to NEXUS AI'}

              {!loading && (
                isRegister
                  ? <UserPlus size={19} />
                  : <ArrowRight size={19} />
              )}
            </button>
          </form>

          <div className="login-security-note">
            <ShieldCheck size={17} />
            Your workspace is protected by secure authentication.
          </div>

          <div style={{
            textAlign: 'center',
            marginTop: '22px',
            fontSize: '14px',
            color: '#64748b',
          }}>
            {isRegister
              ? 'Already have an account? '
              : "Don't have an account? "}

            <button
              type="button"
              onClick={() => switchMode(!isRegister)}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#0284c7',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '14px',
                padding: '4px',
              }}
            >
              {isRegister ? (
                <>
                  <LogIn size={14} style={{ verticalAlign: 'middle' }} /> Sign in
                </>
              ) : (
                'Register'
              )}
            </button>
          </div>

          <p className="login-copyright">
            © 2026 NEXUS AI. Enterprise Knowledge Intelligence.
          </p>
        </div>
      </section>
    </main>
  )
}
