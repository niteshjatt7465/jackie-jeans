import React from 'react';

/* 
  VoiceOrb — animated microphone orb with three states:
  - idle:      dim, slow breathe
  - speaking:  bright wave bars, AI is talking
  - listening: ripple rings, waiting for user voice
  - processing: spinner, analyzing input
*/

const COLORS = {
  idle:       { orb: '#e8edf5', bar: '#0f2240', ring: 'transparent' },
  speaking:   { orb: '#0f2240', bar: '#ffffff', ring: 'rgba(15,34,64,0.15)' },
  listening:  { orb: '#111111', bar: '#fbf9f6', ring: 'rgba(17,17,17,0.12)' },
  processing: { orb: '#c8a96e', bar: '#ffffff', ring: 'rgba(200,169,110,0.15)' },
};

export default function VoiceOrb({ state = 'idle', size = 140 }) {
  const colors = COLORS[state] || COLORS.idle;
  const isSpeaking   = state === 'speaking';
  const isListening  = state === 'listening';
  const isProcessing = state === 'processing';

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      aria-label={`Voice status: ${state}`}
      role="status"
    >
      {/* Ripple rings for listening */}
      {(isListening || isSpeaking) && (
        <>
          <div style={{
            position: 'absolute',
            inset: -20,
            borderRadius: '50%',
            border: `2px solid ${colors.ring}`,
            animation: 'ripple 2s ease-out infinite',
            animationDelay: '0s',
          }} />
          <div style={{
            position: 'absolute',
            inset: -20,
            borderRadius: '50%',
            border: `2px solid ${colors.ring}`,
            animation: 'ripple 2s ease-out infinite',
            animationDelay: '0.7s',
          }} />
          <div style={{
            position: 'absolute',
            inset: -20,
            borderRadius: '50%',
            border: `2px solid ${colors.ring}`,
            animation: 'ripple 2s ease-out infinite',
            animationDelay: '1.4s',
          }} />
        </>
      )}

      {/* Main orb */}
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: colors.orb,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'background 0.4s ease',
          animation: state === 'idle'
            ? 'breathe 3s ease-in-out infinite'
            : undefined,
          boxShadow: isSpeaking
            ? '0 0 40px rgba(15,34,64,0.3)'
            : isListening
            ? '0 0 40px rgba(17,17,17,0.25)'
            : isProcessing
            ? '0 0 30px rgba(200,169,110,0.3)'
            : '0 4px 20px rgba(0,0,0,0.08)',
        }}
      >
        {isProcessing ? (
          /* Spinner */
          <svg
            width={size * 0.3}
            height={size * 0.3}
            viewBox="0 0 24 24"
            fill="none"
            stroke={colors.bar}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ animation: 'spin 1s linear infinite' }}
          >
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
        ) : isSpeaking ? (
          /* Wave bars */
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 28 }}>
            {[0, 1, 2, 3, 4].map(i => (
              <div
                key={i}
                style={{
                  width: 4,
                  height: 6,
                  borderRadius: 2,
                  background: colors.bar,
                  animation: `waveBar 0.8s ease-in-out infinite`,
                  animationDelay: `${i * 0.12}s`,
                }}
              />
            ))}
          </div>
        ) : isListening ? (
          /* Mic icon */
          <svg
            width={size * 0.35}
            height={size * 0.35}
            viewBox="0 0 24 24"
            fill="none"
            stroke={colors.bar}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="9" y="2" width="6" height="11" rx="3" />
            <path d="M19 10a7 7 0 0 1-14 0" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="8" y1="22" x2="16" y2="22" />
          </svg>
        ) : (
          /* Idle mic icon */
          <svg
            width={size * 0.35}
            height={size * 0.35}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0f2240"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ opacity: 0.6 }}
          >
            <rect x="9" y="2" width="6" height="11" rx="3" />
            <path d="M19 10a7 7 0 0 1-14 0" />
            <line x1="12" y1="19" x2="12" y2="22" />
            <line x1="8" y1="22" x2="16" y2="22" />
          </svg>
        )}
      </div>
    </div>
  );
}
