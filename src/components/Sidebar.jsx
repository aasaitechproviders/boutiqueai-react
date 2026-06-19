import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth, PLAN_LABELS } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

const NAV_ITEMS = [
  { id: 'dashboard',     label: 'Dashboard',      icon: '🏠', to: '/' },
  { id: 'agents',        label: 'My Agents',      icon: '🤖', to: '/agents' },
  { id: 'conversations', label: 'Conversations',  icon: '💬', to: '/conversations' },
  { id: 'credits',       label: 'Credits & Usage',icon: '⚡', to: '/credits' },
]
const NAV_BOTTOM = [
  { id: 'billing', label: 'Billing & Plans',  icon: '💳', to: '/payments' },
  { id: 'account', label: 'Account Settings', icon: '⚙️', to: '/account' },
]

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [avatarError, setAvatarError] = useState(false)
  const sidebarRef = useRef(null)

  // Scroll sidebar back to top whenever it opens
  useEffect(() => {
    if (open && sidebarRef.current) {
      sidebarRef.current.scrollTop = 0
    }
  }, [open])

  // Reset avatar error state if user picture changes
  useEffect(() => {
    setAvatarError(false)
  }, [user?.picture])

  const isActive = (to) => {
    if (to === '/') return location.pathname === '/'
    return location.pathname.startsWith(to)
  }

  const plan = user?.plan || 'free'
  const planLabel = PLAN_LABELS[plan] || plan

  const go = (to) => { navigate(to); onClose && onClose() }

  return (
    <>
      <div className={`sidebar-backdrop${open ? ' open' : ''}`} onClick={onClose} />
      <aside ref={sidebarRef} className={`sidebar${open ? ' open' : ''}`}>

        {/* ── Header: logo + close button ── */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 14px 14px 18px',
          borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}>
          {/* Logo link */}
          <a
            href="#"
            onClick={e => { e.preventDefault(); go('/') }}
            style={{
              display: 'flex', alignItems: 'center', gap: 9,
              fontSize: 17, fontWeight: 800, letterSpacing: '-.04em',
              color: 'var(--text)', textDecoration: 'none',
            }}
          >
            <img
              src="/boutiqueailogo.png"
              alt="BoutiqueAI"
              style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6, flexShrink: 0 }}
            />
            <span>Boutique<span style={{ color: 'var(--accent)' }}>AI</span></span>
          </a>

          {/* Close button — visible only on mobile/tablet via CSS class */}
          <button
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close menu"
            style={{
              width: 32, height: 32, borderRadius: 9,
              border: '1px solid var(--border-md)',
              background: 'var(--surface-2)',
              cursor: 'pointer',
              alignItems: 'center', justifyContent: 'center',
              color: 'var(--text-2)', fontSize: 15,
              transition: 'var(--t)', flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'var(--red-dim)'; e.currentTarget.style.borderColor = 'var(--red-border)'; e.currentTarget.style.color = 'var(--red)' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'var(--surface-2)'; e.currentTarget.style.borderColor = 'var(--border-md)'; e.currentTarget.style.color = 'var(--text-2)' }}
          >
            ✕
          </button>
        </div>

        {/* ── User info ── */}
        {user && (
          <a className="sidebar-user" href="#" onClick={e => { e.preventDefault(); go('/account') }}>
            <div className="sidebar-avatar">
              {user.picture && !avatarError
                ? <img
                    src={user.picture}
                    alt=""
                    loading="lazy"
                    onError={() => setAvatarError(true)}
                  />
                : <span>{(user.name?.[0] || 'U').toUpperCase()}</span>
              }
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user.name || user.email || 'User'}</div>
              <div className="sidebar-user-plan">{planLabel}</div>
            </div>
          </a>
        )}

        {/* ── Main nav ── */}
        <div className="nav-section">
          <div className="nav-section-label">Main</div>
          {NAV_ITEMS.map(item => (
            <div
              key={item.id}
              className={`nav-item${isActive(item.to) ? ' active' : ''}`}
              onClick={() => go(item.to)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* ── Settings nav ── */}
        <div className="nav-section">
          <div className="nav-section-label">Settings</div>
          {NAV_BOTTOM.map(item => (
            <div
              key={item.id}
              className={`nav-item${isActive(item.to) ? ' active' : ''}`}
              onClick={() => go(item.to)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </div>
          ))}
        </div>

        {/* ── Bottom: logout + branding ── */}
        <div className="sidebar-bottom">
          <button
            className="btn-logout btn-logout-danger"
            onClick={logout}
          >
            <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            Sign Out
          </button>
          <a
            href="https://aasaitech.in"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              marginTop: 10, padding: '10px 0 6px',
              fontSize: 10.5, color: 'var(--text-3)', textDecoration: 'none',
              transition: 'color .15s', borderTop: '1px solid var(--border)',
            }}
            onMouseEnter={e => e.currentTarget.style.color = 'var(--accent)'}
            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-3)'}
          >
            <img src="/aasaitech-logo.png" alt="Aasai Tech" style={{ height: 14, width: 'auto', opacity: .85 }}/>
            <span>Powered by <strong style={{ fontWeight: 700 }}>Aasai Tech</strong></span>
          </a>
        </div>
      </aside>
    </>
  )
}
