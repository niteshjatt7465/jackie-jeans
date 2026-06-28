import React, { useState, useCallback } from 'react';
import ProgressBar from '../components/ProgressBar';
import OptionChip from '../components/OptionChip';
import CompletionScreen from '../components/CompletionScreen';
import { QUIZ_QUESTIONS, TOTAL_QUESTIONS, JEAN_SIZES } from '../data/quizData';

export default function ManualQuiz({ onBack }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [animating, setAnimating] = useState(false);
  const [done, setDone] = useState(false);

  const question = QUIZ_QUESTIONS[currentIndex];

  // Get the effective questions (skip Q9 if no brands selected)
  const getNextIndex = useCallback((fromIndex, fromAnswers) => {
    let next = fromIndex + 1;
    while (next < QUIZ_QUESTIONS.length) {
      const q = QUIZ_QUESTIONS[next];
      if (q.type === 'brand-sizes') {
        const brands = fromAnswers.brands;
        if (!brands || brands.length === 0) {
          next++;
          continue;
        }
      }
      break;
    }
    return next;
  }, []);

  const getPrevIndex = useCallback((fromIndex) => {
    let prev = fromIndex - 1;
    while (prev >= 0) {
      const q = QUIZ_QUESTIONS[prev];
      if (q.type === 'brand-sizes') {
        const brands = answers.brands;
        if (!brands || brands.length === 0) {
          prev--;
          continue;
        }
      }
      break;
    }
    return prev;
  }, [answers]);

  const transitionNext = (nextIdx) => {
    if (nextIdx >= QUIZ_QUESTIONS.length) {
      setDone(true);
      return;
    }
    setAnimating(true);
    setTimeout(() => {
      setCurrentIndex(nextIdx);
      setAnimating(false);
    }, 280);
  };

  const handleNext = () => {
    const nextIdx = getNextIndex(currentIndex, answers);
    transitionNext(nextIdx);
  };

  const handleBack = () => {
    if (currentIndex === 0) {
      onBack();
      return;
    }
    const prevIdx = getPrevIndex(currentIndex);
    setAnimating(true);
    setTimeout(() => {
      setCurrentIndex(Math.max(0, prevIdx));
      setAnimating(false);
    }, 280);
  };

  const setAnswer = (key, value) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
  };

  const canProceed = () => {
    if (!question.required && question.skippable) return true;
    const val = answers[question.key];
    if (question.type === 'multi-select') return true; // always allow skip
    if (question.type === 'brand-sizes') return true;
    if (question.type === 'number') return val !== undefined && val !== '';
    return !!val;
  };

  // Count effective questions for progress
  const effectiveTotal = answers.brands?.length > 0 ? TOTAL_QUESTIONS : TOTAL_QUESTIONS - 1;
  const effectiveCurrent = currentIndex + 1;

  if (done) {
    return <CompletionScreen answers={answers} />;
  }

  return (
    <div
      className="page"
      style={{ background: 'var(--bg)', minHeight: '100dvh', flexDirection: 'column' }}
    >
      {/* Top bar */}
      <div
        style={{
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          borderBottom: '1px solid var(--border)',
          background: 'var(--surface)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}
      >
        <button
          className="btn-icon btn"
          onClick={handleBack}
          aria-label="Go back"
          style={{ flexShrink: 0 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div style={{ flex: 1 }}>
          <ProgressBar current={effectiveCurrent} total={effectiveTotal} />
        </div>
      </div>

      {/* Question area */}
      <div
        style={{
          flex: 1,
          padding: '32px 20px 120px',
          overflowY: 'auto',
        }}
      >
        <div
          key={question.id}
          style={{
            animation: animating ? 'none' : 'slideIn 0.35s ease both',
            maxWidth: 480,
            margin: '0 auto',
          }}
        >
          {/* Question number badge */}
          <p className="label-sm" style={{ marginBottom: 12 }}>
            Question {effectiveCurrent}
          </p>

          {/* Question text */}
          <h2 className="heading-md" style={{ marginBottom: 8 }}>
            {question.question}
          </h2>

          {/* Hint */}
          {question.hint && (
            <p className="hint-text" style={{ marginBottom: 28 }}>
              {question.hint}
            </p>
          )}

          {/* Input rendering */}
          {question.type === 'dropdown' && (
            <DropdownQuestion
              question={question}
              value={answers[question.key] || ''}
              onChange={v => setAnswer(question.key, v)}
            />
          )}

          {question.type === 'number' && (
            <NumberQuestion
              question={question}
              value={answers[question.key] || ''}
              onChange={v => setAnswer(question.key, v)}
              onSkip={() => {
                setAnswer(question.key, null);
                const nextIdx = getNextIndex(currentIndex, { ...answers, [question.key]: null });
                transitionNext(nextIdx);
              }}
            />
          )}

          {question.type === 'single-select' && (
            <SingleSelectQuestion
              question={question}
              value={answers[question.key] || ''}
              onChange={v => {
                setAnswer(question.key, v);
                // Auto-advance for single-select
                setTimeout(() => {
                  const nextIdx = getNextIndex(currentIndex, { ...answers, [question.key]: v });
                  transitionNext(nextIdx);
                }, 280);
              }}
            />
          )}

          {question.type === 'multi-select' && (
            <MultiSelectQuestion
              question={question}
              value={answers[question.key] || []}
              onChange={v => setAnswer(question.key, v)}
              onSkip={() => {
                setAnswer(question.key, []);
                const nextIdx = getNextIndex(currentIndex, { ...answers, brands: [] });
                transitionNext(nextIdx);
              }}
            />
          )}

          {question.type === 'brand-sizes' && (
            <BrandSizesQuestion
              brands={answers.brands || []}
              value={answers[question.key] || {}}
              onChange={v => setAnswer(question.key, v)}
            />
          )}
        </div>
      </div>

      {/* Bottom CTA (not shown for single-select which auto-advances) */}
      {question.type !== 'single-select' && (
        <div
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '16px 20px 32px',
            background: 'linear-gradient(to top, var(--bg) 70%, transparent)',
            maxWidth: 480,
            margin: '0 auto',
          }}
        >
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem' }}
            onClick={handleNext}
            disabled={!canProceed()}
          >
            {currentIndex === QUIZ_QUESTIONS.length - 1 ? 'See my fit' : 'Continue'}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Sub-components ── */

function DropdownQuestion({ question, value, onChange }) {
  return (
    <div className="select-wrapper">
      <select
        id={`q-${question.id}`}
        className="select-native"
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        <option value="" disabled>Select {question.question.split('?')[0].toLowerCase()}…</option>
        {question.options.map(opt => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function NumberQuestion({ question, value, onChange, onSkip }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="number-input-wrap">
        <input
          id={`q-${question.id}`}
          type="number"
          className="number-input"
          placeholder="Enter your weight"
          value={value}
          onChange={e => onChange(e.target.value)}
          min="50"
          max="500"
          inputMode="numeric"
        />
        <span className="number-unit">{question.unit}</span>
      </div>
      {question.skippable && (
        <button className="skip-link" type="button" onClick={onSkip}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9 9l6 6M15 9l-6 6" />
          </svg>
          {question.skipLabel}
        </button>
      )}
    </div>
  );
}

function SingleSelectQuestion({ question, value, onChange }) {
  return (
    <div className="chip-grid">
      {question.options.map(opt => (
        <OptionChip
          key={opt}
          label={opt}
          active={value === opt}
          onClick={() => onChange(opt)}
        />
      ))}
    </div>
  );
}

function MultiSelectQuestion({ question, value, onChange, onSkip }) {
  const toggle = (opt) => {
    if (value.includes(opt)) {
      onChange(value.filter(v => v !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="chip-grid">
        {question.options.map(opt => (
          <OptionChip
            key={opt}
            label={opt}
            active={value.includes(opt)}
            onClick={() => toggle(opt)}
            size="brand"
          />
        ))}
      </div>
      {value.length > 0 && (
        <p style={{ fontSize: '0.8rem', color: 'var(--fg-muted)', fontWeight: 500 }}>
          {value.length} brand{value.length !== 1 ? 's' : ''} selected
        </p>
      )}
      {question.skipLabel && (
        <button className="skip-link" type="button" onClick={onSkip}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9 9l6 6M15 9l-6 6" />
          </svg>
          {question.skipLabel}
        </button>
      )}
    </div>
  );
}

function BrandSizesQuestion({ brands, value, onChange }) {
  const updateSize = (brand, size) => {
    onChange({ ...value, [brand]: size });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {brands.map(brand => (
        <div key={brand}>
          <p style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 10 }}>{brand}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {JEAN_SIZES.map(size => (
              <button
                key={size}
                type="button"
                className={`chip brand-chip${value[brand] === size ? ' active' : ''}`}
                onClick={() => updateSize(brand, size)}
                style={{ minWidth: 44, justifyContent: 'center' }}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
