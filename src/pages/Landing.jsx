import React from 'react';

export default function Landing({ onManual, onVoice }) {
  return (
    <div
      className="page"
      style={{
        background: 'var(--bg)',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.1rem',
            fontWeight: 600,
            letterSpacing: '0.01em',
            color: 'var(--fg)',
          }}
        >
          Jackie Jeans
        </span>
      </header>

      {/* Hero */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 24px 60px',
          textAlign: 'center',
        }}
      >
        <div className="animate-fade-in-up" style={{ maxWidth: 420, width: '100%' }}>
          {/* Badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'var(--accent-light)',
              color: 'var(--accent)',
              borderRadius: 'var(--radius-full)',
              padding: '5px 14px',
              fontSize: '0.75rem',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 24,
            }}
          >
            <span>✦</span> Your Virtual Stylist
          </div>

          {/* Headline */}
          <h1 className="heading-xl" style={{ marginBottom: 16 }}>
            Jeans that fit.<br />
            <em>The first time.</em>
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: 'var(--fg-muted)',
              lineHeight: 1.65,
              marginBottom: 44,
              maxWidth: 340,
              margin: '0 auto 44px',
            }}
          >
            A quick 60-second quiz — and we'll find the exact pair you'll actually want to wear.
          </p>

          {/* Flow choice cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
            {/* Manual */}
            <button
              id="start-manual"
              onClick={onManual}
              style={{
                width: '100%',
                padding: '22px 24px',
                background: 'var(--fg)',
                color: 'var(--bg)',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                textAlign: 'left',
                transition: 'var(--transition)',
                boxShadow: 'var(--shadow-sm)',
              }}
              onMouseOver={e => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              }}
              onMouseOut={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <path d="M9 9h6M9 12h6M9 15h4" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, fontSize: '1rem', marginBottom: 3, color: 'white' }}>
                  Take the quiz yourself
                </p>
                <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.55)', lineHeight: 1.4 }}>
                  10 quick questions · ~60 seconds
                </p>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>

            {/* Voice */}
            <button
              id="start-voice"
              onClick={onVoice}
              style={{
                width: '100%',
                padding: '22px 24px',
                background: 'var(--surface)',
                color: 'var(--fg)',
                border: '1.5px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                textAlign: 'left',
                transition: 'var(--transition)',
              }}
              onMouseOver={e => {
                e.currentTarget.style.borderColor = 'var(--fg)';
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = 'var(--shadow-md)';
              }}
              onMouseOut={e => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: 'var(--accent-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="2" width="6" height="11" rx="3" />
                  <path d="M19 10a7 7 0 0 1-14 0" />
                  <line x1="12" y1="19" x2="12" y2="22" />
                  <line x1="8" y1="22" x2="16" y2="22" />
                </svg>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                  <p style={{ fontWeight: 700, fontSize: '1rem' }}>Talk to our AI stylist</p>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      background: 'var(--accent)',
                      color: 'white',
                      padding: '2px 7px',
                      borderRadius: 4,
                    }}
                  >
                    New
                  </span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)', lineHeight: 1.4 }}>
                  Speak naturally · hands-free
                </p>
              </div>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--fg-subtle)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>

          {/* Trust signal */}
          <p
            style={{
              marginTop: 32,
              fontSize: '0.78rem',
              color: 'var(--fg-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Your answers are private and not stored
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer
        style={{
          padding: '20px 24px',
          textAlign: 'center',
          borderTop: '1px solid var(--border)',
        }}
      >
        <p style={{ fontSize: '0.75rem', color: 'var(--fg-subtle)' }}>
          © 2024 Jackie Jeans · Made in India
        </p>
      </footer>
    </div>
  );
}
