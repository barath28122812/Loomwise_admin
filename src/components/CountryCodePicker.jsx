import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { COUNTRY_CODES } from '../data/countryCodes'
import './CountryCodePicker.css'

// Lowercase without accents, so "aland" finds "Åland Islands".
const searchable = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function Flag({ iso2, name, flagSrc }) {
  if (flagSrc) return <img className="ccp-flag" src={flagSrc} width="20" height="15" alt={`${name} flag`} loading="lazy" />
  const src = `https://flagcdn.com/w20/${iso2.toLowerCase()}.png`
  const src2x = `https://flagcdn.com/w40/${iso2.toLowerCase()}.png`
  return <img className="ccp-flag" src={src} srcSet={`${src2x} 2x`} width="20" height="15" alt={`${name} flag`} loading="lazy" />
}

export default function CountryCodePicker({
  valueIso2 = 'us',
  onChange,
  disabled = false,
  ariaLabel = 'Country code',
  className = '',
  menuClassName = '',
  dialCodeOnRight = false,
  showParentheses = false,
  countries = COUNTRY_CODES,
  searchPlaceholder = 'Search country...',
  closeOnEscape = false,
  flip = false,
  upDownChevron = false,
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const [q, setQ] = useState('')
  const btnRef = useRef(null)
  const menuRef = useRef(null)
  const searchRef = useRef(null)

  const selected = countries.find((c) => c.iso2 === valueIso2) || countries[0]
  const filtered = countries.filter((c) => {
    const s = searchable(q.trim())
    if (!s) return true
    return searchable(c.name).includes(s) || c.dialCode.includes(s) || c.dialCode.replace('+','').includes(s)
  })

  const updatePos = () => {
    const r = btnRef.current?.getBoundingClientRect()
    if (!r) return
    const below = window.innerHeight - r.bottom - 12
    const above = r.top - 12
    if (flip) {
      const openAbove = below < 300 && above > below
      const maxH = Math.min(360, openAbove ? above : below)
      const width = Math.min(Math.max(320, r.width), window.innerWidth - 24)
      const left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12))
      setPos({ left, top: openAbove ? r.top - maxH - 6 : r.bottom + 6, width, maxHeight: maxH })
      return
    }
    const maxH = Math.min(360, Math.max(200, below))
    setPos({ left: r.left, top: r.bottom + 6, width: Math.max(320, r.width), maxHeight: maxH })
  }

  useLayoutEffect(() => {
    if (!open) return
    updatePos()
    window.addEventListener('resize', updatePos)
    window.addEventListener('scroll', updatePos, true)
    return () => { window.removeEventListener('resize', updatePos); window.removeEventListener('scroll', updatePos, true) }
  }, [open])

  useEffect(() => { if (open) searchRef.current?.focus() }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  useEffect(() => {
    if (!open || !closeOnEscape) return undefined
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      btnRef.current?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, closeOnEscape])

  const pick = (c) => {
    onChange(c)
    setOpen(false)
    setQ('')
    btnRef.current?.focus()
  }

  const menu = open && pos && (
    <div className={`ccp-menu${menuClassName ? ` ${menuClassName}` : ''}`} ref={menuRef} style={{ left: pos.left, top: pos.top, width: pos.width, maxHeight: pos.maxHeight }} role="listbox" aria-label={ariaLabel}>
      <div className="ccp-menu__search-wrap">
        <input ref={searchRef} className="ccp-menu__search" type="text" placeholder={searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search country" />
      </div>
      <div className="ccp-menu__list">
        {filtered.map((c) => {
          const isSel = c.iso2 === selected.iso2
          return (
            <button type="button" key={c.iso2 + '-' + c.dialCode} role="option" aria-selected={isSel} className={`ccp-menu__item${isSel ? ' ccp-menu__item--selected' : ''}`} onClick={() => pick(c)}>
              <span className="ccp-menu__left">
                <Flag iso2={c.iso2} name={c.name} flagSrc={c.flagSrc} />
                <span className="ccp-menu__name">{c.name}{!dialCodeOnRight && <> <span className="ccp-menu__code-inline">({c.dialCode})</span></>}</span>
              </span>
              <span className="ccp-menu__right">
                {dialCodeOnRight && <span className="ccp-menu__code">{c.dialCode}</span>}
                {isSel && <span className="ccp-menu__check" aria-hidden="true">✓</span>}
              </span>
            </button>
          )
        })}
        {filtered.length === 0 && <div className="ccp-menu__empty">No countries found</div>}
      </div>
    </div>
  )

  return (
    <>
      <button type="button" ref={btnRef} className={`ccp-btn${open ? ' ccp-btn--open' : ''}${className ? ` ${className}` : ''}`} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} disabled={disabled} onClick={() => { if (!disabled) { setQ(''); setOpen((p) => !p) } }}>
        <Flag iso2={selected.iso2} name={selected.name} flagSrc={selected.flagSrc} />
        <span className="ccp-btn__code">{showParentheses ? `(${selected.dialCode})` : selected.dialCode}</span>
        <svg className="ccp-btn__chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{upDownChevron ? <><polyline points="7 9 12 4 17 9"/><polyline points="7 15 12 20 17 15"/></> : <polyline points="6 9 12 15 18 9"/>}</svg>
      </button>
      {typeof document !== 'undefined' && menu ? createPortal(menu, document.body) : null}
    </>
  )
}
