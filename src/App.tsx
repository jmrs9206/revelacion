import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Howl } from 'howler';
import { VotingService, type VoteCounts } from './services/voting';
import './styles.css';

const MAPS_URL = "https://maps.app.goo.gl/iWFfSa1Pv8iKFs8y7";
const AUDIO_SOURCE = "/audio/music.mp3";
const TARGET_DATE = new Date("2026-04-19T17:00:00").getTime();

/* ─────────────────────────────────────────────────────────────
   CLOUD FADE INTRO — pure canvas fade-out
───────────────────────────────────────────────────────────── */
const CloudIntro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    const puffs = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 300 + Math.random() * 420,
      dx: (Math.random() - 0.5) * 0.25,
      dy: (Math.random() - 0.5) * 0.1,
      alpha: 0.92 + Math.random() * 0.08,
    }));

    let raf: number;
    let globalAlpha = 1;
    let fading = false;

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (fading) globalAlpha = Math.max(0, globalAlpha - 0.016);

      puffs.forEach(p => {
        if (!fading) { p.x += p.dx; p.y += p.dy; }
        const a = p.alpha * globalAlpha;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(255,255,255,${a})`);
        g.addColorStop(0.45, `rgba(249,247,245,${a * 0.5})`);
        g.addColorStop(1, `rgba(255,255,255,0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      });

      if (fading && globalAlpha <= 0) {
        if (!doneRef.current) { doneRef.current = true; onDone(); }
        return;
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    const t = setTimeout(() => { fading = true; }, 2000);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); window.removeEventListener('resize', resize); };
  }, [onDone]);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: '#fbf9f5', pointerEvents: 'none' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   ROBUST WATERCOLOR BEARS
───────────────────────────────────────────────────────────── */
const BearIllustration: React.FC<{ palette: 'blue' | 'pink' }> = ({ palette }) => {
  const isBlue = palette === 'blue';
  const body   = isBlue ? '#a8c8e8' : '#f0b8c4';
  const bodyDk = isBlue ? '#84aece' : '#e898a8';
  const ear    = isBlue ? '#90b8dc' : '#e8a0b0';
  const belly  = isBlue ? '#d4e8f8' : '#fad4dc';
  const cloth  = isBlue ? '#7aaed8' : '#e090a4';
  const bal1   = isBlue ? '#d4e8f8' : '#fce0e6';
  const bal2   = isBlue ? '#c5a059' : '#c5a059';
  const bal3   = isBlue ? '#b8d4f0' : '#f4b8c4';

  return (
    <svg style={{ height: '100%', width: 'auto', maxHeight: '220px' }} viewBox="0 0 100 220" fill="none" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <defs>
        <radialGradient id={`body-${palette}`} cx="40%" cy="38%" r="62%">
          <stop offset="0%" stopColor={belly} />
          <stop offset="100%" stopColor={bodyDk} />
        </radialGradient>
        <radialGradient id={`belly-${palette}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={belly} stopOpacity="0.9" />
          <stop offset="100%" stopColor={body} stopOpacity="0.4" />
        </radialGradient>
      </defs>

      {/* Balloon strings */}
      <path d="M28 128 Q22 95 16 62" stroke="#c5a059" strokeWidth="0.7" strokeOpacity="0.5" fill="none"/>
      <path d="M50 126 Q50 90 50 55" stroke="#c5a059" strokeWidth="0.7" strokeOpacity="0.5" fill="none"/>
      <path d="M72 128 Q78 95 84 62" stroke="#c5a059" strokeWidth="0.7" strokeOpacity="0.5" fill="none"/>

      {/* Balloons */}
      <ellipse cx="16" cy="50" rx="14" ry="16" fill={bal1} opacity="0.88"/>
      <ellipse cx="10" cy="43" rx="4" ry="5" fill="white" opacity="0.5"/>
      <ellipse cx="50" cy="43" rx="14" ry="16" fill={bal2} opacity="0.75"/>
      <ellipse cx="44" cy="36" rx="4" ry="5" fill="white" opacity="0.4"/>
      <ellipse cx="84" cy="50" rx="14" ry="16" fill={bal3} opacity="0.88"/>
      <ellipse cx="78" cy="43" rx="4" ry="5" fill="white" opacity="0.5"/>

      {/* Shadow */}
      <ellipse cx="50" cy="214" rx="28" ry="5" fill={bodyDk} opacity="0.12"/>

      {/* Body */}
      <ellipse cx="50" cy="178" rx="35" ry="40" fill={`url(#body-${palette})`}/>
      {/* Body highlight */}
      <ellipse cx="38" cy="163" rx="14" ry="16" fill="white" opacity="0.18"/>
      {/* Belly patch */}
      <ellipse cx="50" cy="184" rx="20" ry="24" fill={`url(#belly-${palette})`}/>

      {/* Clothes bow / collar */}
      <path d={`M28 152 Q50 142 72 152`} stroke={cloth} strokeWidth="4" strokeLinecap="round" fill="none"/>
      <circle cx="50" cy="152" r="4" fill={cloth}/>

      {/* Legs */}
      <ellipse cx="34" cy="210" rx="11" ry="8" fill={bodyDk}/>
      <ellipse cx="66" cy="210" rx="11" ry="8" fill={bodyDk}/>
      <ellipse cx="34" cy="209" rx="8" ry="5" fill={body} opacity="0.6"/>
      <ellipse cx="66" cy="209" rx="8" ry="5" fill={body} opacity="0.6"/>

      {/* Arms */}
      <ellipse cx="18" cy="170" rx="10" ry="15" fill={body} transform="rotate(-20 18 170)"/>
      <ellipse cx="82" cy="170" rx="10" ry="15" fill={body} transform="rotate(20 82 170)"/>
      <ellipse cx="18" cy="170" rx="6" ry="10" fill={belly} opacity="0.5" transform="rotate(-20 18 170)"/>
      <ellipse cx="82" cy="170" rx="6" ry="10" fill={belly} opacity="0.5" transform="rotate(20 82 170)"/>

      {/* Head */}
      <circle cx="50" cy="130" r="30" fill={`url(#body-${palette})`}/>
      {/* Head highlight */}
      <ellipse cx="38" cy="118" rx="12" ry="10" fill="white" opacity="0.2"/>

      {/* Ears (behind head) */}
      <circle cx="25" cy="108" r="14" fill={ear}/>
      <circle cx="75" cy="108" r="14" fill={ear}/>
      <circle cx="25" cy="108" r="8" fill={belly} opacity="0.7"/>
      <circle cx="75" cy="108" r="8" fill={belly} opacity="0.7"/>

      {/* Eye whites */}
      <ellipse cx="41" cy="127" rx="6" ry="6.5" fill="white" opacity="0.9"/>
      <ellipse cx="59" cy="127" rx="6" ry="6.5" fill="white" opacity="0.9"/>
      {/* Irises */}
      <circle cx="42" cy="128" r="4" fill="#3d2b1f"/>
      <circle cx="60" cy="128" r="4" fill="#3d2b1f"/>
      {/* Pupils */}
      <circle cx="43" cy="127" r="1.8" fill="#1a1008"/>
      <circle cx="61" cy="127" r="1.8" fill="#1a1008"/>
      {/* Eye shine */}
      <circle cx="44" cy="125.5" r="1.2" fill="white"/>
      <circle cx="62" cy="125.5" r="1.2" fill="white"/>

      {/* Nose */}
      <ellipse cx="50" cy="136" rx="6" ry="4.5" fill="#3d2b1f" opacity="0.8"/>
      <ellipse cx="49" cy="135" rx="2" ry="1.5" fill="white" opacity="0.35"/>
      {/* Mouth */}
      <path d="M44 140 Q50 146 56 140" stroke="#3d2b1f" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6"/>

      {/* Cheek blush */}
      <ellipse cx="31" cy="135" rx="8" ry="5" fill={isBlue ? '#f0b8c4' : '#f4c0c0'} opacity="0.45"/>
      <ellipse cx="69" cy="135" rx="8" ry="5" fill={isBlue ? '#f0b8c4' : '#f4c0c0'} opacity="0.45"/>
    </svg>
  );
};

const BearHero: React.FC<{ visible: boolean; onLanded: () => void }> = ({ visible, onLanded }) => {
  const landed = useRef(false);
  const cb = useCallback(() => { if (!landed.current) { landed.current = true; onLanded(); } }, [onLanded]);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(cb, 3200);
    return () => clearTimeout(t);
  }, [visible, cb]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div className="bears-row"
          initial={{ y: -280, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 2.6, ease: [0.12, 1, 0.3, 1] }}
          onAnimationComplete={cb}
        >
          <motion.div animate={{ y: [-4, 4, -4] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}>
            <BearIllustration palette="blue" />
          </motion.div>
          <motion.div animate={{ y: [4, -4, 4] }} transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}>
            <BearIllustration palette="pink" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ─────────────────────────────────────────────────────────────
   COUNTDOWN
───────────────────────────────────────────────────────────── */
const Countdown: React.FC = () => {
  const [tl, setTl] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    const tick = () => {
      const t = Math.max(0, TARGET_DATE - Date.now());
      setTl({ d: Math.floor(t / 864e5), h: Math.floor((t / 36e5) % 24), m: Math.floor((t / 6e4) % 60), s: Math.floor((t / 1e3) % 60) });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="cd-row">
      {[{ v: tl.d, l: 'Días' }, { v: tl.h, l: 'Hrs' }, { v: tl.m, l: 'Min' }, { v: tl.s, l: 'Seg' }].map((u, i) => (
        <div key={i} className="cd-pill">
          <span className="cd-num">{String(u.v).padStart(2, '0')}</span>
          <span className="cd-lbl">{u.l}</span>
        </div>
      ))}
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   APP
───────────────────────────────────────────────────────────── */
export default function App() {
  const [started, setStarted] = useState(false);
  const [phase, setPhase] = useState<'clouds' | 'revealed'>('clouds');
  const [bearDone, setBearDone] = useState(false);
  const [counts, setCounts] = useState<VoteCounts>({ boy: 0, girl: 0 });
  // justVotedNow: only true if user clicked in THIS session
  const [justVotedNow, setJustVotedNow] = useState<'boy' | 'girl' | null>(null);
  // music.mp3  → background loop
  const musicRef  = useRef<Howl | null>(null);
  // reveal-track.mp3 → plays once, no loop
  const revealRef = useRef<Howl | null>(null);

  useEffect(() => {
    musicRef.current = new Howl({
      src: [import.meta.env.BASE_URL + 'audio/music.mp3'],
      loop: true,
      volume: 0,
      html5: true, // Use HTML5 audio to prevent waiting for big files
    });
    revealRef.current = new Howl({
      src: [import.meta.env.BASE_URL + 'audio/reveal-track.mp3'],
      loop: false,
      volume: 0,
      html5: true,
    });
    VotingService.getCounts().then(setCounts);
    const sub = VotingService.subscribeToChanges(setCounts);
    
    // Ya no usamos useEffect dependiente de estado para reproducir, porque Safari iOS lo bloquea.
    // La reproducción síncrona exacta ocurre en handleStart().

    return () => {
      sub.unsubscribe();
      musicRef.current?.stop();
      revealRef.current?.stop();
    };
  }, []);

  const handleStart = () => {
    if (started) return;
    
    // Resume context AND play exactly on user interaction frame
    Howler.ctx?.resume();
    musicRef.current?.play();
    musicRef.current?.fade(0, 0.45, 3500);
    revealRef.current?.play();
    revealRef.current?.fade(0, 0.65, 2000);
    
    setStarted(true);
  };

  const handleVote = async (t: 'boy' | 'girl') => {
    if (justVotedNow) return;
    try {
      await VotingService.submitVote(t);
      const fresh = await VotingService.getCounts();
      setCounts(fresh);
      setJustVotedNow(t);
      confetti({
        particleCount: 200, spread: 90, origin: { y: 0.7 }, angle: t === 'boy' ? 60 : 120,
        colors: t === 'boy' ? ['#a7c7e7', '#d4e8f8', '#ffffff', '#7aaed8'] : ['#f0b8c4', '#fce0e6', '#ffffff', '#e090a4'],
      });
    } catch (e) { console.error(e); }
  };

  const total = Math.max(1, (counts.boy || 0) + (counts.girl || 0));
  const pBoy  = Math.round(((counts.boy || 0) / total) * 100);
  const pGirl = 100 - pBoy;

  return (
    <div className="app-root">
      <AnimatePresence>
        {!started && (
          <motion.div 
            className="envelope-overlay" 
            exit={{ opacity: 0, scale: 1.05 }} 
            transition={{ duration: 1.2, ease: "easeInOut" }}
          >
            <motion.div 
              className="vintage-envelope"
              onClick={handleStart}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            >
              <div className="env-back" />
              <div className="env-front" />
              <div className="env-flap" />
              <div className="env-seal">M</div>
              <p className="env-text">Abrir invitación</p>
            </motion.div>
            <motion.button 
              className="env-audio-hint"
              onClick={handleStart}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: [0.8, 1, 0.8], y: 0, scale: [1, 1.05, 1] }}
              transition={{ 
                delay: 0.8, 
                duration: 2,
                repeat: Infinity
              }}
              style={{
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.4)',
                padding: '10px 18px',
                borderRadius: '30px',
                cursor: 'pointer',
                backdropFilter: 'blur(4px)'
              }}
            >
              <span className="env-icon">🔊</span>
              <span>Toca para activar el audio y entrar</span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Atmospheric blobs */}
      <div className="bg-blob bg-blob-blue" />
      <div className="bg-blob bg-blob-pink" />

      <AnimatePresence>
        {started && phase === 'clouds' && <CloudIntro key="clouds" onDone={() => setPhase('revealed')} />}
      </AnimatePresence>

      {/* Bears stage */}
      <div className="bears-stage">
        <BearHero visible={phase === 'revealed'} onLanded={() => setBearDone(true)} />
      </div>

      {/* Invitation card */}
      <AnimatePresence>
        {bearDone && (
          <motion.div className="invitation-card"
            initial={{ opacity: 0, y: 50, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Inner frame ornament */}
            <div className="card-inner-frame">
              {/* Corner ornaments */}
              <span className="corner c-tl">✦</span>
              <span className="corner c-tr">✦</span>
              <span className="corner c-bl">✦</span>
              <span className="corner c-br">✦</span>

              {/* Header */}
              <h1 className="title-reveal">BABY REVEAL</h1>
              <p className="title-sub">¿Los descubrimos juntos?</p>
              <div className="ornament-rule">
                <span className="orn-diamond">◆</span>
                <div className="orn-line" />
                <span className="orn-diamond">◆</span>
              </div>

              {/* Message */}
              <p className="inv-msg">
                Queremos que seas parte de este momento especial.<br />
                Acompáñanos en la revelación del género de nuestr@ bebé.
              </p>

              {/* Event details */}
              <div className="event-row">
                <div className="ev-col">
                  <span className="ev-label">CUANDO</span>
                  <span className="ev-date">Domingo 19 de Abril</span>
                  <span className="ev-time">17 : 00 Hrs</span>
                </div>
                <div className="ev-sep" />
                <div className="ev-col">
                  <span className="ev-label">PADRES</span>
                  <span className="parent pink">Milagros Soto</span>
                  <span className="parent blue">Julio Rodríguez</span>
                </div>
              </div>

              {/* Countdown */}
              <Countdown />

              {/* Vote */}
              <p className="vote-q">¿Qué crees que será?</p>
              <div className="vote-row">
                <button
                  className={`vote-btn vote-boy${justVotedNow === 'boy' ? ' chosen' : ''}${justVotedNow && justVotedNow !== 'boy' ? ' faded' : ''}`}
                  onClick={() => handleVote('boy')}
                  disabled={!!justVotedNow}
                >
                  <span className="v-emoji">👦🏻</span>
                  <span className="v-label-row">
                    <span className="v-label">Niño</span>
                    {justVotedNow && (
                      <motion.span className="v-pct" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                        {pBoy}<sup>%</sup>
                      </motion.span>
                    )}
                  </span>
                </button>
                <button
                  className={`vote-btn vote-girl${justVotedNow === 'girl' ? ' chosen' : ''}${justVotedNow && justVotedNow !== 'girl' ? ' faded' : ''}`}
                  onClick={() => handleVote('girl')}
                  disabled={!!justVotedNow}
                >
                  <span className="v-emoji">👧🏻</span>
                  <span className="v-label-row">
                    <span className="v-label">Niña</span>
                    {justVotedNow && (
                      <motion.span className="v-pct" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                        {pGirl}<sup>%</sup>
                      </motion.span>
                    )}
                  </span>
                </button>
              </div>

              {/* Location */}
              <a href={MAPS_URL} target="_blank" rel="noreferrer" className="btn-location">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                Ver Ubicación
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
