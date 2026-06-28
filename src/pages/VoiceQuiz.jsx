import React, { useState, useEffect, useRef, useCallback } from 'react';
import VoiceOrb from '../components/VoiceOrb';
import CompletionScreen from '../components/CompletionScreen';
import { QUIZ_QUESTIONS, BRANDS, JEAN_SIZES } from '../data/quizData';

// ── Speech helpers ──────────────────────────────────────────────────

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

const hasSpeechRecognition = !!SpeechRecognition;
const hasSpeechSynthesis = !!window.speechSynthesis;

function speak(text, onEnd) {
  if (!hasSpeechSynthesis) { onEnd?.(); return; }
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = 1.0;
  utt.pitch = 1.05;
  utt.volume = 1;

  // Prefer a natural-sounding female voice
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(v =>
    /samantha|karen|moira|zira|google us english|microsoft zira|allison/i.test(v.name)
  ) || voices.find(v => v.lang === 'en-US') || voices[0];
  if (preferred) utt.voice = preferred;

  if (onEnd) utt.onend = onEnd;
  window.speechSynthesis.speak(utt);
}

// ── Answer parsing ──────────────────────────────────────────────────

const HEIGHT_WORD_MAP = {
  "four ten": "4'10\"", "four eleven": "4'11\"",
  "five zero": "5'0\"", "five oh": "5'0\"", "five foot": "5'0\"",
  "five one": "5'1\"", "five two": "5'2\"", "five three": "5'3\"",
  "five four": "5'4\"", "five five": "5'5\"", "five six": "5'6\"",
  "five seven": "5'7\"", "five eight": "5'8\"", "five nine": "5'9\"",
  "five ten": "5'10\"", "five eleven": "5'11\"",
  "six zero": "6'0\"", "six oh": "6'0\"", "six foot": "6'0\"",
  "six one": "6'1\"", "six two": "6'2\"",
};

const NUMBER_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  twenty_one: 21, "twenty-one": 21, "twenty one": 21,
  twenty_two: 22, "twenty-two": 22, "twenty two": 22,
  twenty_three: 23, "twenty-three": 23, "twenty three": 23,
  twenty_four: 24, "twenty-four": 24, "twenty four": 24,
  twenty_five: 25, "twenty-five": 25, "twenty five": 25,
  twenty_six: 26, "twenty-six": 26, "twenty six": 26,
  twenty_seven: 27, "twenty-seven": 27, "twenty seven": 27,
  twenty_eight: 28, "twenty-eight": 28, "twenty eight": 28,
  twenty_nine: 29, "twenty-nine": 29, "twenty nine": 29,
  thirty: 30, "thirty-one": 31, "thirty one": 31, "thirty two": 32, "thirty-two": 32,
  "thirty three": 33, "thirty-three": 33, "thirty four": 34, "thirty-four": 34,
  "thirty five": 35, "thirty-five": 35, "thirty six": 36, "thirty-six": 36,
  "thirty seven": 37, "thirty-seven": 37, "thirty eight": 38, "thirty-eight": 38,
  "thirty nine": 39, "thirty-nine": 39,
  forty: 40, "forty-one": 41, "forty one": 41, "forty two": 42, "forty-two": 42,
  "forty three": 43, "forty-three": 43, "forty four": 44, "forty-four": 44,
  "forty five": 45, "forty-five": 45, "forty six": 46, "forty-six": 46,
  "forty seven": 47, "forty-seven": 47, "forty eight": 48, "forty-eight": 48,
  "forty nine": 49, "forty-nine": 49,
  fifty: 50, "fifty-one": 51, "fifty one": 51, "fifty two": 52, "fifty-two": 52,
  sixty: 60,
};

function parseHeight(raw) {
  const lower = raw.toLowerCase().trim();

  // Direct word mapping
  for (const [phrase, val] of Object.entries(HEIGHT_WORD_MAP)) {
    if (lower.includes(phrase)) return val;
  }

  // Pattern: "5'6"" or "5 6" or "5-6"
  const m1 = lower.match(/(\d)['\s-](\d{1,2})/);
  if (m1) return `${m1[1]}'${m1[2]}"`;

  // Pattern: "five foot six"
  const footMatch = lower.match(/(\w+)\s*(?:foot|feet|')\s*(\w+)?/);
  if (footMatch) {
    const ft = NUMBER_WORDS[footMatch[1]] ?? parseInt(footMatch[1]);
    const inch = footMatch[2] ? (NUMBER_WORDS[footMatch[2]] ?? parseInt(footMatch[2])) : 0;
    if (!isNaN(ft) && !isNaN(inch)) return `${ft}'${inch}"`;
  }

  return null;
}

function parseNumber(raw) {
  const lower = raw.toLowerCase().trim();
  if (/skip|rather not|prefer not|no thanks|pass|none/i.test(lower)) return 'SKIP';
  const direct = parseInt(lower.replace(/[^\d]/g, ''));
  if (!isNaN(direct) && direct > 0) return direct;
  for (const [word, num] of Object.entries(NUMBER_WORDS)) {
    if (lower.includes(word)) return num;
  }
  return null;
}

function parseMeasurement(raw, min, max) {
  const n = parseNumber(raw);
  if (n === 'SKIP') return null;
  if (n && n >= min && n <= max) return `${n}"`;
  return null;
}

function parseSingleSelect(raw, options) {
  const lower = raw.toLowerCase();
  // Exact match first
  for (const opt of options) {
    if (lower.includes(opt.toLowerCase())) return opt;
  }
  // Fuzzy: first word match
  for (const opt of options) {
    const firstWord = opt.split(' ')[0].toLowerCase();
    if (lower.includes(firstWord)) return opt;
  }
  // Special aliases
  const ALIASES = {
    'tight': 'Snug', 'close': 'Snug', 'fitted': 'Fitted',
    'baggy': 'Loose', 'loose': 'Loose', 'comfort': 'Relaxed',
    'easy': 'Relaxed', 'high': 'High rise', 'mid': 'Mid rise',
    'low': 'Low rise', 'medium': 'Mid rise',
    'waist gap': 'Waist gap at the back', 'gap': 'Waist gap at the back',
    'hip': 'Hip tightness', 'length': 'Wrong length',
    'thigh': 'Thigh fit', 'rise': "Rise doesn't work",
    'other': 'Other',
  };
  for (const [alias, option] of Object.entries(ALIASES)) {
    if (lower.includes(alias)) {
      return options.find(o => o === option) || null;
    }
  }
  return null;
}

function parseBrands(raw) {
  const lower = raw.toLowerCase();
  const found = [];
  for (const brand of BRANDS) {
    // Normalize brand name for matching
    const normalized = brand.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ');
    const shortName = normalized.split(' ')[0];
    if (lower.includes(normalized) || lower.includes(shortName)) {
      found.push(brand);
    }
  }
  return found.length > 0 ? found : null;
}

function parseSize(raw) {
  const lower = raw.toLowerCase().trim();
  // Numeric size
  const num = lower.match(/\b(\d{2})\b/);
  if (num) return num[1];
  // Letter size
  const letter = lower.match(/\b(xxs|xs|s|m|l|xl|xxl)\b/i);
  if (letter) return letter[1].toUpperCase();
  // Number word
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    if (lower.includes(word) && val >= 0 && val <= 50) return `${val}`;
  }
  return null;
}

// ── State Machine Steps ─────────────────────────────────────────────
// Each step maps to a quiz question
const STEPS = QUIZ_QUESTIONS.map(q => q.key);

// ── Main Component ──────────────────────────────────────────────────

export default function VoiceQuiz({ onBack }) {
  const [orbState, setOrbState] = useState('idle'); // idle|speaking|listening|processing
  const [stepKey, setStepKey] = useState(STEPS[0]);
  const [answers, setAnswers] = useState({});
  const [transcript, setTranscript] = useState('');
  const [caption, setCaption] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [done, setDone] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [currentBrandIndex, setCurrentBrandIndex] = useState(0);
  const [pendingBrandSizes, setPendingBrandSizes] = useState({});
  const [fallbackMode, setFallbackMode] = useState(!hasSpeechRecognition);
  const [fallbackInput, setFallbackInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const recognizerRef = useRef(null);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const currentQuestion = QUIZ_QUESTIONS.find(q => q.key === stepKey);
  const stepIndex = STEPS.indexOf(stepKey);

  // ── Speak & Listen ─────────────────────────────────────────────

  const startListening = useCallback(() => {
    if (fallbackMode) {
      setOrbState('listening');
      setStatusMsg('Type your answer below and press Enter');
      return;
    }

    setOrbState('listening');
    setStatusMsg('Listening…');

    const recognizer = new SpeechRecognition();
    recognizer.lang = 'en-US';
    recognizer.interimResults = true;
    recognizer.maxAlternatives = 3;
    recognizerRef.current = recognizer;

    recognizer.onresult = (e) => {
      const interim = Array.from(e.results)
        .map(r => r[0].transcript)
        .join('');
      setTranscript(interim);
    };

    recognizer.onend = () => {
      const final = Array.from(recognizer.results || [])
        .filter(r => r.isFinal)
        .map(r => r[0].transcript)
        .join(' ')
        .trim();
      if (final) {
        handleUserSpeech(final);
      } else {
        // Nothing heard
        setTranscript('');
      }
    };

    recognizer.onerror = (e) => {
      console.warn('Speech recognition error:', e.error);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        setFallbackMode(true);
        setOrbState('idle');
        setStatusMsg('Microphone not available — please type your answer');
      } else {
        setTranscript('');
        setOrbState('idle');
      }
    };

    recognizer.start();
  }, [fallbackMode, stepKey, retryCount]);

  const askQuestion = useCallback((key, retry = false, customText = null) => {
    const q = QUIZ_QUESTIONS.find(q => q.key === key);
    if (!q) return;

    setTranscript('');
    setFallbackInput('');

    let text = customText || (retry
      ? `Sorry, I didn't quite get that. ${q.voicePrompt}`
      : q.voicePrompt);

    setOrbState('speaking');
    setCaption(text);
    setStatusMsg('AI is speaking…');

    speak(text, () => {
      startListening();
    });
  }, [startListening]);

  // ── Answer Handling ─────────────────────────────────────────────

  const saveAnswer = useCallback((key, value) => {
    setAnswers(prev => ({ ...prev, [key]: value }));
    answersRef.current = { ...answersRef.current, [key]: value };
  }, []);

  const advance = useCallback((key, value, confirmText) => {
    saveAnswer(key, value);
    setRetryCount(0);
    setOrbState('speaking');
    setCaption(confirmText);

    speak(confirmText, () => {
      // Determine next step
      const curIdx = STEPS.indexOf(key);
      let nextKey = STEPS[curIdx + 1];

      // Skip Q9 if no brands
      if (nextKey === 'brandSizes') {
        const brands = answersRef.current.brands || (key === 'brands' ? value : []);
        if (!brands || brands.length === 0) {
          nextKey = STEPS[curIdx + 2] || null;
        }
      }

      if (!nextKey) {
        // Done!
        setOrbState('idle');
        setCaption('');
        setDone(true);
        return;
      }

      setStepKey(nextKey);

      // Special handling for brand sizes: ask per-brand
      if (nextKey === 'brandSizes') {
        const brands = answersRef.current.brands || [];
        setCurrentBrandIndex(0);
        setPendingBrandSizes({});
        setTimeout(() => {
          askBrandSize(brands, 0, {});
        }, 300);
        return;
      }

      setTimeout(() => askQuestion(nextKey), 300);
    });
  }, [saveAnswer, askQuestion]);

  const askBrandSize = useCallback((brands, idx, sizes) => {
    if (idx >= brands.length) {
      // All brands done
      saveAnswer('brandSizes', sizes);
      setRetryCount(0);
      const nextKey = STEPS[STEPS.indexOf('brandSizes') + 1];
      setStepKey(nextKey || 'done');
      if (!nextKey) {
        setDone(true);
        return;
      }
      speak(`Great, I've got all your brand sizes!`, () => {
        setTimeout(() => askQuestion(nextKey), 300);
      });
      setCaption(`Great, I've got all your brand sizes!`);
      setOrbState('speaking');
      return;
    }

    const brand = brands[idx];
    const text = `What size do you usually buy in ${brand}?`;
    setCaption(text);
    setOrbState('speaking');
    speak(text, () => {
      setOrbState('listening');
      setStatusMsg('Listening…');

      if (fallbackMode) return;

      const recognizer = new SpeechRecognition();
      recognizer.lang = 'en-US';
      recognizer.interimResults = true;
      recognizerRef.current = recognizer;

      recognizer.onresult = (e) => {
        const interim = Array.from(e.results).map(r => r[0].transcript).join('');
        setTranscript(interim);
      };

      recognizer.onend = () => {
        const final = Array.from(recognizer.results || [])
          .filter(r => r.isFinal).map(r => r[0].transcript).join(' ').trim();
        if (final) {
          const size = parseSize(final);
          if (size) {
            const updated = { ...sizes, [brand]: size };
            setPendingBrandSizes(updated);
            setCurrentBrandIndex(idx + 1);
            setTranscript('');
            setOrbState('speaking');
            const confirmText = `Got it — ${brand}, size ${size}.`;
            setCaption(confirmText);
            speak(confirmText, () => {
              askBrandSize(brands, idx + 1, updated);
            });
          } else {
            // Retry
            setTranscript('');
            speak(`Sorry, what size do you wear in ${brand}?`, () => {
              setOrbState('listening');
            });
          }
        } else {
          askBrandSize(brands, idx, sizes);
        }
      };

      recognizer.onerror = () => {
        setFallbackMode(true);
        setOrbState('idle');
      };

      recognizer.start();
    });
  }, [saveAnswer, askQuestion, fallbackMode]);

  const handleUserSpeech = useCallback((raw) => {
    setOrbState('processing');
    setStatusMsg('Processing…');
    setTranscript(raw);

    setTimeout(() => {
      processAnswer(raw, stepKey);
    }, 400);
  }, [stepKey, retryCount]);

  const processAnswer = useCallback((raw, key) => {
    const q = QUIZ_QUESTIONS.find(q => q.key === key);
    if (!q) return;

    const lower = raw.toLowerCase();

    // Skip detection
    const isSkipIntent = /skip|pass|rather not|prefer not|no thanks|don.t want|none/i.test(lower);

    switch (q.type) {
      case 'dropdown': {
        let parsed = null;
        if (key === 'height') parsed = parseHeight(raw);
        else if (key === 'waist') parsed = parseMeasurement(raw, 24, 52);
        else if (key === 'hip') parsed = parseMeasurement(raw, 32, 60);

        if (parsed) {
          advance(key, parsed, `Got it — ${parsed}. `);
        } else {
          retry(key);
        }
        break;
      }

      case 'number': {
        if (isSkipIntent || q.skippable && isSkipIntent) {
          saveAnswer(key, null);
          setRetryCount(0);
          const nextIdx = STEPS.indexOf(key) + 1;
          const nextKey = STEPS[nextIdx];
          speak("No problem at all — let's move on.", () => {
            setStepKey(nextKey);
            setTimeout(() => askQuestion(nextKey), 200);
          });
          setCaption("No problem at all — let's move on.");
          setOrbState('speaking');
        } else {
          const n = parseNumber(raw);
          if (n && n !== 'SKIP' && n > 50 && n < 500) {
            advance(key, n, `Got it — ${n} lbs.`);
          } else {
            retry(key);
          }
        }
        break;
      }

      case 'single-select': {
        const parsed = parseSingleSelect(raw, q.options);
        if (parsed) {
          advance(key, parsed, `Perfect — ${parsed}.`);
        } else {
          retry(key);
        }
        break;
      }

      case 'multi-select': {
        if (isSkipIntent) {
          advance(key, [], "No worries, we'll skip that.");
        } else {
          const found = parseBrands(raw);
          // Check if user is done listing
          const isDone = /done|that.?s it|that.?s all|finish|no more|those are/i.test(lower);
          const currentBrands = answersRef.current.brands || [];

          if (found && found.length > 0) {
            const merged = [...new Set([...currentBrands, ...found])];
            saveAnswer(key, merged);
            if (isDone || merged.length >= 5) {
              const list = merged.slice(0, 3).join(', ') + (merged.length > 3 ? ` and ${merged.length - 3} more` : '');
              advance(key, merged, `Great — I have ${list}.`);
            } else {
              setOrbState('speaking');
              const confirmText = `Got ${found.join(', ')}. Any others? Say 'done' when finished.`;
              setCaption(confirmText);
              speak(confirmText, () => startListening());
            }
          } else if (isDone && currentBrands.length > 0) {
            advance(key, currentBrands, `Perfect — I have your brands.`);
          } else if (isDone) {
            advance(key, [], "Got it, we'll skip the brands.");
          } else {
            retry(key);
          }
        }
        break;
      }

      default:
        advance(key, raw, 'Got it.');
    }
  }, [advance, saveAnswer, askQuestion, startListening]);

  const retry = useCallback((key) => {
    const newRetry = retryCount + 1;
    setRetryCount(newRetry);
    setTranscript('');

    if (newRetry >= 2) {
      // Skip and move on
      const curIdx = STEPS.indexOf(key);
      const nextKey = STEPS[curIdx + 1];
      speak("Let's move on — you can always update this later.", () => {
        if (nextKey) {
          setStepKey(nextKey);
          setRetryCount(0);
          setTimeout(() => askQuestion(nextKey), 200);
        } else {
          setDone(true);
        }
      });
      setCaption("Let's move on — you can always update this later.");
      setOrbState('speaking');
    } else {
      askQuestion(key, true);
    }
  }, [retryCount, askQuestion]);

  // ── Start the quiz ──────────────────────────────────────────────

  const startQuiz = () => {
    setIsStarted(true);
    const intro = "Hi! I'm your Jackie Jeans stylist. I'll ask you a few quick questions to find your perfect fit. Let's start!";
    setOrbState('speaking');
    setCaption(intro);

    // Load voices first
    if (hasSpeechSynthesis) {
      window.speechSynthesis.getVoices();
      setTimeout(() => {
        speak(intro, () => {
          setTimeout(() => askQuestion(STEPS[0]), 300);
        });
      }, 200);
    } else {
      setTimeout(() => askQuestion(STEPS[0]), 500);
    }
  };

  // ── Fallback text input handler ─────────────────────────────────

  const handleFallbackSubmit = (e) => {
    e.preventDefault();
    if (!fallbackInput.trim()) return;
    handleUserSpeech(fallbackInput);
    setFallbackInput('');
  };

  // ── Re-expose handleUserSpeech for recognizer closure ───────────

  // Patch recognizer onend reference
  useEffect(() => {
    return () => {
      recognizerRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  // ── Render ──────────────────────────────────────────────────────

  const progressPct = Math.round(((stepIndex + 1) / QUIZ_QUESTIONS.length) * 100);

  if (done) {
    return <CompletionScreen answers={answers} />;
  }

  return (
    <div
      className="page"
      style={{
        background: 'var(--bg)',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      {/* Header */}
      <div
        style={{
          width: '100%',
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
          className="btn btn-icon"
          onClick={() => {
            recognizerRef.current?.abort();
            window.speechSynthesis?.cancel();
            onBack();
          }}
          aria-label="Go back"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
        </button>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span className="label-sm">AI Stylist</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--fg-muted)' }}>
              {stepIndex + 1} / {QUIZ_QUESTIONS.length}
            </span>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
      </div>

      {/* Main content */}
      {!isStarted ? (
        /* Pre-start screen */
        <div
          className="animate-fade-in-up"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px 24px',
            textAlign: 'center',
            maxWidth: 400,
          }}
        >
          <VoiceOrb state="idle" size={130} />

          <h2 className="heading-md" style={{ marginTop: 32, marginBottom: 12 }}>
            Your AI Stylist
          </h2>

          <p className="body-sm" style={{ marginBottom: 16, maxWidth: 300 }}>
            I'll ask you 10 quick questions out loud and find your perfect Jean fit. 
            Just speak naturally — like talking to a friend.
          </p>

          {!hasSpeechRecognition && (
            <div
              style={{
                background: 'var(--accent-light)',
                borderRadius: 'var(--radius-md)',
                padding: '12px 16px',
                marginBottom: 16,
                fontSize: '0.8125rem',
                color: 'var(--accent)',
                width: '100%',
                textAlign: 'left',
              }}
            >
              ℹ️ Voice input isn't available in your browser. I'll show a text input instead — everything else works the same!
            </div>
          )}

          <div
            style={{
              background: 'var(--surface-2)',
              borderRadius: 'var(--radius-md)',
              padding: '14px 18px',
              marginBottom: 32,
              fontSize: '0.8125rem',
              color: 'var(--fg-muted)',
              lineHeight: 1.6,
              width: '100%',
              textAlign: 'left',
            }}
          >
            <strong style={{ color: 'var(--fg)', display: 'block', marginBottom: 4 }}>Tips:</strong>
            Speak clearly and naturally. You can say "skip" for optional questions. For brands, list a few and say "done" when finished.
          </div>

          <button
            id="voice-start-btn"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem' }}
            onClick={startQuiz}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="2" width="6" height="11" rx="3" />
              <path d="M19 10a7 7 0 0 1-14 0" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="8" y1="22" x2="16" y2="22" />
            </svg>
            Start voice quiz
          </button>
        </div>
      ) : (
        /* Active voice session */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '40px 24px 36px',
            width: '100%',
            maxWidth: 480,
          }}
        >
          {/* Orb */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 32 }}>
              <VoiceOrb state={orbState} size={150} />

              {/* Status */}
              <p
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: 'var(--fg-muted)',
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase',
                  minHeight: 20,
                }}
              >
                {statusMsg}
              </p>
            </div>
          </div>

          {/* Caption / AI speech bubble */}
          {caption && (
            <div
              className="animate-fade-in"
              style={{
                background: 'var(--surface)',
                borderRadius: 'var(--radius-lg)',
                padding: '18px 22px',
                border: '1px solid var(--border)',
                width: '100%',
                marginBottom: 16,
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <p style={{ fontSize: '0.8rem', color: 'var(--fg-muted)', fontWeight: 600, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: orbState === 'speaking' ? '#0f2240' : orbState === 'listening' ? '#1a6b4a' : 'var(--fg-subtle)',
                  display: 'inline-block',
                }} />
                AI Stylist
              </p>
              <p style={{ fontSize: '0.9375rem', color: 'var(--fg)', lineHeight: 1.55 }}>
                {caption}
              </p>
            </div>
          )}

          {/* User transcript */}
          {transcript && (
            <div
              style={{
                background: 'var(--accent)',
                borderRadius: 'var(--radius-lg)',
                padding: '14px 20px',
                width: '100%',
                marginBottom: 16,
                alignSelf: 'flex-end',
              }}
            >
              <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', fontWeight: 600, marginBottom: 4 }}>
                You
              </p>
              <p style={{ fontSize: '0.9375rem', color: 'white', lineHeight: 1.45, fontStyle: 'italic' }}>
                "{transcript}"
              </p>
            </div>
          )}

          {/* Fallback text input */}
          {(fallbackMode || !hasSpeechRecognition) && orbState === 'listening' && (
            <form
              onSubmit={handleFallbackSubmit}
              style={{ width: '100%', display: 'flex', gap: 10, marginBottom: 8 }}
            >
              <input
                type="text"
                className="number-input"
                placeholder="Type your answer…"
                value={fallbackInput}
                onChange={e => setFallbackInput(e.target.value)}
                style={{ flex: 1 }}
                autoFocus
              />
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flexShrink: 0, padding: '14px 18px' }}
                disabled={!fallbackInput.trim()}
              >
                →
              </button>
            </form>
          )}

          {/* Microphone button (manual trigger for listening) */}
          {orbState === 'idle' && isStarted && !fallbackMode && (
            <button
              className="btn btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '16px' }}
              onClick={() => askQuestion(stepKey)}
            >
              Continue
            </button>
          )}
        </div>
      )}
    </div>
  );
}
