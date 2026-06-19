import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from './Sidebar'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

export default function Layout({ children, title, topbarLeft, topbarRight }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { dark, toggle } = useTheme()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [avatarError, setAvatarError] = useState(false)

  return (
    <>
      {/* Mobile topbar — logo centred between hamburger and theme toggle */}
      <div className="mobile-topbar">
        <button className="hamburger" onClick={() => setSidebarOpen(true)}>
          <svg viewBox="0 0 16 16">
            <line x1="1" y1="4" x2="15" y2="4"/>
            <line x1="1" y1="8" x2="15" y2="8"/>
            <line x1="1" y1="12" x2="15" y2="12"/>
          </svg>
        </button>

        {/* Absolutely centred brand name */}
        <a
          href="/"
          onClick={e => { e.preventDefault(); navigate('/') }}
          className="mob-logo"
          style={{
            position: 'absolute',
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            textDecoration: 'none',
            pointerEvents: 'auto',
          }}
        >
          <img
            src="/boutiqueailogo.png"
            alt=""
            style={{ height: 26, width: 26, objectFit: 'contain', flexShrink: 0 }}
          />
          Boutique<span>AI</span>
        </a>

        <button className="theme-toggle" onClick={toggle} style={{ fontSize: 15 }}>
          {dark ? '☀️' : '🌙'}
        </button>
      </div>

      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="main-wrap">
        {/* Desktop Topbar */}
        <div className="topbar">
          {topbarLeft !== undefined ? (
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{topbarLeft}</div>
          ) : (
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                background: 'var(--surface-2)', border: '1px solid var(--border)',
                borderRadius: 10, padding: '0 14px', height: 38, width: 300,
                transition: 'var(--t)', cursor: 'text',
              }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-md)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ flexShrink: 0, opacity: .5 }}>
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <input
                placeholder={`Search ${title?.toLowerCase() || 'anything'}...`}
                readOnly
                style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontSize: 13, color: 'var(--text)', fontFamily: 'var(--font)', cursor: 'text' }}
              />
              <span style={{ display: 'inline-flex', alignItems: 'center', background: 'var(--surface-3)', border: '1px solid var(--border-md)', borderRadius: 5, padding: '1px 6px', fontSize: 10, fontWeight: 600, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>⌘K</span>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {topbarRight}
            <button
              onClick={toggle}
              style={{ fontSize: 14, background: 'var(--surface-2)', border: '1px solid var(--border)', cursor: 'pointer', width: 36, height: 36, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'var(--t)' }}
            >
              {dark ? '☀️' : '🌙'}
            </button>
            <button
              style={{ position: 'relative', width: 36, height: 36, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-2)', transition: 'var(--t)' }}
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 01-3.46 0"/>
              </svg>
            </button>
            {user && (
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px 5px 5px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface-2)', cursor: 'pointer', transition: 'var(--t)', fontSize: 13, fontWeight: 600, color: 'var(--text)' }}
                onClick={() => navigate('/account')}
              >
                {/* Avatar — falls back to initials if image missing or broken */}
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'linear-gradient(135deg,var(--accent),var(--accent-3))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0, overflow: 'hidden' }}>
                  {user.picture && !avatarError
                    ? <img
                        src={user.picture}
                        alt=""
                        style={{ width: 28, height: 28, objectFit: 'cover', display: 'block' }}
                        onError={() => setAvatarError(true)}
                      />
                    : <span>{(user.name?.[0] || 'U').toUpperCase()}</span>
                  }
                </div>
                <span>{user.name?.split(' ')[0] || 'Account'}</span>
                <svg width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <polyline points="6 9 12 15 18 9"/>
                </svg>
              </div>
            )}
          </div>
        </div>
        {children}
      </div>
    </>
  )
}
