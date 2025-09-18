// src/components/Navbar.jsx
import React, { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8)
    }
    window.addEventListener('scroll', onScroll)
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu when route changes (simple heuristic)
  useEffect(() => {
    const closeOnRoute = () => setMobileOpen(false)
    window.addEventListener('popstate', closeOnRoute)
    return () => window.removeEventListener('popstate', closeOnRoute)
  }, [])

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/analysis', label: 'Analysis' },
    { to: '/drone-order', label: 'Drone Order' }
  ]

  return (
    <>
      <header style={{
        position: 'sticky',
        top: 0,
        zIndex: 60,
        backdropFilter: 'saturate(120%) blur(6px)',
        transition: 'box-shadow .2s ease, background-color .2s ease',
        boxShadow: scrolled ? '0 6px 20px rgba(2,8,4,0.12)' : 'none',
        backgroundColor: scrolled ? 'rgba(6,78,59,0.95)' : 'rgba(6,78,59,0.9)'
      }}>
        <div style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 18px',
          gap: 12
        }}>
          {/* Left: logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Logo />
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
              <span style={{ color: '#bbf7d0', fontWeight: 800, letterSpacing: 0.2 }}>FarmGuard</span>
              <small style={{ color: 'rgba(236,253,245,0.85)', fontSize: 11 }}>Precision spraying</small>
            </div>
          </div>

          {/* Desktop links */}
          <nav style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ display: 'none', gap: 16 }} className="nav-desktop">
              {/* this block is left for CSS expansion if needed */}
            </div>

            <div style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center'
            }} className="links-group">
              {navLinks.map(l => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === '/'}
                  style={({ isActive }) => ({
                    padding: '8px 10px',
                    textDecoration: 'none',
                    color: isActive ? '#bbf7d0' : '#ecfdf5',
                    borderBottom: isActive ? '2px solid #10b981' : '2px solid transparent',
                    transition: 'color .15s ease, border-bottom .15s ease'
                  })}
                >
                  {l.label}
                </NavLink>
              ))}
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <NavLink to="/login" style={{ color: '#ecfdf5', textDecoration: 'none', fontSize: 13 }}>Login</NavLink>
              <NavLink to="/contact"
                style={{
                  display: 'inline-block',
                  padding: '8px 12px',
                  borderRadius: 8,
                  backgroundColor: '#10b981',
                  color: '#fff',
                  textDecoration: 'none',
                  fontWeight: 700,
                  boxShadow: '0 6px 14px rgba(16,185,129,0.18)',
                  transition: 'transform .12s ease, box-shadow .12s ease'
                }}
                onMouseDown={e => e.currentTarget.style.transform = 'scale(.98)'}
                onMouseUp={e => e.currentTarget.style.transform = 'scale(1)'}
              >
                Get Started
              </NavLink>

              {/* Mobile hamburger */}
              <button
                onClick={() => setMobileOpen(v => !v)}
                aria-label="Toggle menu"
                aria-expanded={mobileOpen}
                style={{
                  marginLeft: 4,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: mobileOpen ? 'rgba(236,253,245,0.08)' : 'transparent',
                  border: 'none',
                  color: '#ecfdf5',
                  cursor: 'pointer'
                }}
              >
                <Hamburger open={mobileOpen} />
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* Mobile menu overlay */}
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: mobileOpen ? 'auto' : 'none',
          zIndex: 55
        }}
      >
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(2,6,6,0.45)',
            opacity: mobileOpen ? 1 : 0,
            transition: 'opacity .18s ease'
          }}
        />
        <div style={{
          position: 'absolute',
          right: 0,
          top: 0,
          height: '100%',
          width: 300,
          maxWidth: '80%',
          background: '#f0fff8',
          transform: mobileOpen ? 'translateX(0)' : 'translateX(18%)',
          opacity: mobileOpen ? 1 : 0,
          boxShadow: '-8px 0 30px rgba(2,6,23,0.12)',
          transition: 'transform .22s cubic-bezier(.2,.9,.3,1), opacity .18s ease',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 12
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 800, color: '#064e3b' }}>Menu</div>
            <button onClick={() => setMobileOpen(false)} aria-label="Close menu" style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: 6,
              color: '#064e3b',
              fontSize: 18
            }}>✕</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {navLinks.map(l => (
              <NavLink key={l.to} to={l.to} end={l.to === '/'}
                onClick={() => setMobileOpen(false)}
                style={({ isActive }) => ({
                  padding: '10px 12px',
                  borderRadius: 8,
                  textDecoration: 'none',
                  color: isActive ? '#064e3b' : '#07584b',
                  background: isActive ? '#bbf7d0' : 'transparent',
                  fontWeight: 700
                })}
              >
                {l.label}
              </NavLink>
            ))}

            <NavLink to="/login" onClick={() => setMobileOpen(false)} style={{ padding: '10px 12px', color: '#07584b', textDecoration: 'none', fontWeight: 700 }}>Login</NavLink>

            <NavLink to="/contact" onClick={() => setMobileOpen(false)} style={{
              padding: '10px 12px',
              textDecoration: 'none',
              display: 'inline-block',
              borderRadius: 8,
              background: '#10b981',
              color: '#fff',
              fontWeight: 800,
              textAlign: 'center'
            }}>
              Get Started
            </NavLink>
          </div>

          <div style={{ marginTop: 'auto', fontSize: 13, color: '#065f46' }}>
            <div style={{ fontWeight: 700 }}>FarmGuard</div>
            <div style={{ marginTop: 8, color: '#6b7280' }}>Precision spraying for sustainable farms.</div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- small components ---------- */

function Logo() {
  // simple leaf + map marker logomark (SVG)
  return (
    <svg width="44" height="44" viewBox="0 0 48 48" fill="none" aria-hidden>
      <rect width="48" height="48" rx="10" fill="#ecfdf5" />
      <g transform="translate(8,8)">
        <path d="M16 0C10 0 6 4 6 9.5C6 16 16 24 16 24s10-8 10-14.5C26 4 22 0 16 0z" fill="#10b981" />
        <circle cx="16" cy="9" r="2.5" fill="#064e3b" />
      </g>
    </svg>
  )
}

function Hamburger({ open }) {
  const common = { display: 'block', width: 18, height: 2, background: 'currentColor', borderRadius: 2, transition: 'transform .18s ease, opacity .18s ease' }
  return (
    <span style={{ position: 'relative', display: 'inline-block', width: 18, height: 14 }}>
      <span style={{ ...common, position: 'absolute', top: 0, transform: open ? 'translateY(7px) rotate(45deg)' : 'none' }} />
      <span style={{ ...common, position: 'absolute', top: 6, opacity: open ? 0 : 1 }} />
      <span style={{ ...common, position: 'absolute', top: 12, transform: open ? 'translateY(-7px) rotate(-45deg)' : 'none' }} />
    </span>
  )
}
