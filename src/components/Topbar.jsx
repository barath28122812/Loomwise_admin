import { useState } from 'react'
import './Topbar.css'

export default function Topbar({ region = 'UK', onRegionChange, onLogoClick, onSignOut }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const notifications = 3

  return (
    <header className="topbar">
      <div className="topbar__left">
        <a
          className="topbar__brand"
          href="/dashboard"
          onClick={(e) => {
            e.preventDefault()
            onLogoClick?.()
          }}
        >
          <img src="/logo.png" alt="Loomwise logo" className="topbar__brand-logo" />
          <span className="topbar__brand-name">Loomwise</span>
        </a>
      </div>
      <div className="topbar__right">
        <label className="topbar__region" htmlFor="region-select">
          <select
            id="region-select"
            className="topbar__region-select"
            value={region}
            onChange={(e) => onRegionChange?.(e.target.value)}
            aria-label="Region selector"
          >
            <option value="UK">UK</option>
            <option value="EUR">EUR</option>
          </select>
        </label>

        <button className="topbar__icon-btn" type="button" aria-label={`Notifications, ${notifications} unread`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          {notifications > 0 && <span className="topbar__badge">{notifications}</span>}
        </button>

        <div className="topbar__profile-wrap">
          <button
            className="topbar__profile"
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Open user profile menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span className="topbar__avatar" aria-hidden="true">AM</span>
            <span className="topbar__profile-text">
              <span className="topbar__profile-name">Alex Morgan</span>
              <span className="topbar__profile-role">Administrator</span>
            </span>
          </button>
          {menuOpen && (
            <div className="topbar__menu" role="menu">
              <div className="topbar__menu-mobile-meta">
                <div className="topbar__menu-mobile-name">Alex Morgan</div>
                <div className="topbar__menu-mobile-role">Administrator</div>
                <label className="topbar__menu-mobile-region">
                  <span>Region</span>
                  <select
                    className="topbar__region-select topbar__region-select--menu"
                    value={region}
                    onChange={(e) => onRegionChange?.(e.target.value)}
                    aria-label="Region selector"
                  >
                    <option value="UK">UK</option>
                    <option value="EUR">EUR</option>
                  </select>
                </label>
              </div>
              <button role="menuitem" className="topbar__menu-item" type="button">Profile</button>
              <button
                role="menuitem"
                className="topbar__menu-item"
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  onSignOut?.()
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
