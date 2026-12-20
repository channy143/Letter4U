import React, { useState, useEffect, useRef, useCallback, useMemo, useId } from 'react';
import { createPortal } from 'react-dom';

// Chapter 7 — "For You, On Your Special Day"
// Opens with the perspective-tunnel intro adapted from the reference site:
// a cream dotted backdrop, giant serif title, and 15 photo cards floating in
// 3D depth. Scrolling (or dragging / clicking a card) flies the camera
// through the tunnel; at the end it zooms past the last card and opens the
// chapter page — the vinyl records modal from the reference site, adapted
// here (light-blue palette, Kikayyy-focused texts, this project's photos).
const CHAPTER_TITLE = 'For You, On Your Special Day';
const CHAPTER_DESCRIPTION = 'For the days worth celebrating, no matter when the words arrive.';

// Tunnel cards (this project's photos).
const TUNNEL_IMAGES = [
  '/moments/1.jpg', '/moments/2.jpg', '/moments/3.jpg', '/moments/4.jpg', '/moments/5.jpg',
  '/moments/6.png', '/moments/7.jpg', '/moments/8.jpg', '/moments/9.jpg', '/moments/10.jpg',
  '/moments/11.jpg', '/moments/12.jpg', '/moments/13.jpg', '/moments/14.jpg', '/moments/15.jpg',
];

// Tunnel geometry (matches the reference intro's measured values).
const MAX_PROGRESS = 4000; // px of travel through the tunnel
const CARD_GAP = 120; // depth step between cards
const Z_FAR = -1700;
const Z_NEAR = 500;

// Exact per-card placements measured from the reference intro's tunnel:
// fx/fy are offsets as fractions of viewport width/height, rot is rotateZ deg.
const CARD_PLACEMENTS = [
  { fx: 0.28, fy: 0, rot: 3 },
  { fx: -0.26542, fy: 0.23646, rot: -5 },
  { fx: 0.03835, fy: -0.25901, rot: 7 },
  { fx: 0.17045, fy: 0.27767, rot: -9 },
  { fx: -0.35453, fy: -0.04515, rot: 11 },
  { fx: 0.37109, fy: -0.18805, rot: -3 },
  { fx: -0.07247, fy: 0.25114, rot: 5 },
  { fx: -0.16623, fy: -0.31045, rot: -7 },
  { fx: 0.41346, fy: 0.08893, rot: 9 },
  { fx: -0.25869, fy: 0.13394, rot: -11 },
  { fx: 0.15214, fy: -0.23564, rot: 3 },
  { fx: 0.13231, fy: 0.3338, rot: -5 },
  { fx: -0.24249, fy: -0.13, rot: 7 },
  { fx: 0.35147, fy: -0.07575, rot: -9 },
  { fx: -0.25237, fy: 0.21298, rot: 11 },
];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const pad2 = (n) => String(n).padStart(2, '0');

// ---------------------------------------------------------------------------
// Vinyl records (post-intro page)
// Audio: official 30-second preview streams, one unique track per disc.
// Record 1 is the FULL "Happy Birthday" by Kambing and Friends (3:26,
// saved locally in public/music) so it always plays from the very start —
// the earlier Deezer preview clip began mid-song. Disc artwork: this
// project's favorite photos of her (public/pictures/fav).
// ---------------------------------------------------------------------------
const FAV_IMAGES = [
  '/pictures/fav/00e5842e-86c2-4091-a4f6-57a104f66cc3.jpg',
  '/pictures/fav/0358b1bd-d14f-4de8-82f4-99a8ebf1af75.jpg',
  '/pictures/fav/12fbdabf-1d55-43ad-b78c-5c5c3c1b4e85.jpe',
  '/pictures/fav/13f2fff2-5730-499d-b351-89804b85cb23.jpe',
  '/pictures/fav/1bfbce7f-00d0-4b6a-9355-4b6562f4532e.jpg',
  '/pictures/fav/25b714e2-6c5c-4dd8-8c13-fe320b7f221f.jpg',
  '/pictures/fav/30b8abe8-e16e-4bce-9056-13b9c4158ecf.jpe',
  '/pictures/fav/3aa10a1b-a6eb-4faa-b0a5-807aa3dc5da9.jpg',
  '/pictures/fav/40c82bf2-428f-4b48-851e-08a986be77c1.jpg',
  '/pictures/fav/4ebe17c3-4828-4335-932c-6330f4329afe.jpg',
  '/pictures/fav/5a349e23-c636-40e3-8073-7a14a1beb111.jpg',
  '/pictures/fav/73d3135c-3c36-47b9-957a-37dac432b8b9.jpg',
  '/pictures/fav/fa501300-9c29-4321-be7d-fb445f288c11.jpg',
];

const RECORDS = [
  {
    title: 'Happy Birthday', artist: 'Kambing and Friends',
    dedication: 'Happy birthday, Kikayyy ♡', mood: 'Pure birthday joy',
    quote: 'Happy birthday, Kikayyy — these past months with you already feel like a gift.',
    src: '/music/happy-birthday-kambing-full.m4a',
  },
  {
    title: 'BAD', artist: 'wave to earth',
    dedication: 'For my bad days, thank you for staying', mood: 'Dreamy & honest',
    quote: 'Even on my bad days, you make everything feel softer.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bb/45/00/bb450092-ca6b-6331-f24a-ad9d3ecf2533/mzaf_1089370878879280731.plus.aac.p.m4a',
  },
  {
    title: 'Good Days', artist: 'SZA',
    dedication: 'More good days with you', mood: 'Hopeful & calm',
    quote: 'May your days bring you more good days than you can count.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9b/32/fe/9b32fec3-fbfb-db0f-3dcf-bb089d412f23/mzaf_15200324731067771849.plus.aac.p.m4a',
  },
  {
    title: 'The Nights', artist: 'Avicii',
    dedication: 'For adventures still ahead', mood: 'Free-spirited & hopeful',
    quote: "Here's to a life we'll smile about when we're old.",
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/20/32/b6/2032b6a6-11e6-b49d-d24d-f5ac0e436f93/mzaf_3388554548944023785.plus.aac.p.m4a',
  },
  {
    title: 'Unwritten', artist: 'Natasha Bedingfield',
    dedication: 'For your story still unfolding', mood: 'Empowering & bright',
    quote: "Your best chapters are still unwritten — I'll be cheering.",
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c1/9f/d1/c19fd1a0-81c2-e342-0b05-709a07b1c320/mzaf_6968857392182098040.plus.aac.p.m4a',
  },
  {
    title: 'Sunroof', artist: 'Nicky Youre & dazy',
    dedication: 'Ordinary days, special with you', mood: 'Sunny & carefree',
    quote: 'Even ordinary days with you feel like a celebration.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/72/9c/71/729c7199-c955-ab55-62f3-869ebe63c48e/mzaf_16715795347793260423.plus.aac.p.m4a',
  },
  {
    title: 'A Sky Full of Stars', artist: 'Coldplay',
    dedication: 'For my light in dark days', mood: 'Euphoric & grateful',
    quote: 'You light up my darkest days, Kikayyy.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/f1/24/d0/f124d058-5d43-73ca-79e4-36f5eb42b172/mzaf_12358370529108063354.plus.aac.p.m4a',
  },
  {
    title: 'Keep Your Head Up', artist: 'Ben Howard',
    dedication: 'Always right here for you', mood: 'Gentle & reassuring',
    quote: "No matter the storm, I'll be right here cheering you on.",
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6d/58/91/6d5891b1-aeba-0477-b67a-36a5217c067f/mzaf_14939926159617261010.plus.aac.p.m4a',
  },
  {
    title: 'Three Little Birds', artist: 'Bob Marley & The Wailers',
    dedication: 'Let every little worry go', mood: 'Light & hopeful',
    quote: 'Every little thing will be alright — especially with you.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/af/fc/90/affc9056-e658-fe90-0f07-a8790d1d7265/mzaf_9608562567489878696.plus.aac.p.m4a',
  },
  {
    title: 'Roar', artist: 'Katy Perry',
    dedication: 'For the strong woman you are', mood: 'Fierce & empowering',
    quote: 'Watching you grow stronger every day makes me so proud.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/21/a8/76/21a87607-1fe3-2bd2-753c-0b4b73c22b90/mzaf_9666996724668759977.plus.aac.p.m4a',
  },
  {
    title: 'Golden Hour', artist: 'JVKE',
    dedication: 'Golden moments with you', mood: 'Warm & romantic',
    quote: 'Every hour with you feels golden, Kikayyy.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/30/02/8c/30028c8a-a125-5466-bcc6-27a83b1c0135/mzaf_16911571635366913039.plus.aac.p.m4a',
  },
  {
    title: 'Count on Me', artist: 'Bruno Mars',
    dedication: 'Count on me, always', mood: 'Sweet & devoted',
    quote: 'You can count on me — for all the days still to come.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5e/92/52/5e9252df-60a0-1125-a172-b815aba4d091/mzaf_2590488776063542214.plus.aac.p.m4a',
  },
  {
    title: 'What a Wonderful World', artist: 'Louis Armstrong',
    dedication: 'Grateful for life — and you in it', mood: 'Grateful & timeless',
    quote: 'With you in it, this wonderful world feels even brighter.',
    src: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f0/28/3e/f0283e36-b2b5-ae0d-5276-9b55535cbdf4/mzaf_12728860797817529355.plus.aac.p.m4a',
  },
].map((r, i) => ({ ...r, img: FAV_IMAGES[i], side: i < 6 ? 'A' : 'B' }));

const trackLabel = (i) => (i < 6 ? `Side A · ${pad2(i + 1)}` : `Side B · ${pad2(i - 5)}`);
const wrapIndex = (i) => ((i % RECORDS.length) + RECORDS.length) % RECORDS.length;
// Signed circular distance to [-6.5, 6.5)
const wrapDelta = (d) => {
  let x = ((d % 13) + 13) % 13;
  if (x > 6.5) x -= 13;
  return x;
};

// Circular text + silver hub artwork for one disc (adapted from the reference).
function DiscArt({ record, index }) {
  const prefix = `sdaydcc${index}`;
  const arcText = `ARTIST ${record.artist} · DEDICATION ${record.dedication} · TRACK ${trackLabel(index)} · MOOD ${record.mood}`;
  return (
    <>
      <span className="dcc-roll">
        <span className="dcc-idle" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
          <img src={record.img} alt={record.title} draggable="false" decoding="async" width="600" height="600" style={{ maxWidth: 'none' }} />
          <svg viewBox="0 0 200 200" aria-hidden="true" style={{ maxWidth: 'none' }}>
            <defs>
              <path id={`${prefix}top`} d="M28 100a72 72 0 1 1 144 0" />
              <path id={`${prefix}bot`} d="M14 100a86 86 0 0 0 172 0" />
            </defs>
            <text fill="#ffffff" fontSize="21" fontWeight="700" textAnchor="middle" textLength="141.1" lengthAdjust="spacingAndGlyphs" stroke="rgba(0,0,0,.45)" strokeWidth="0.96" strokeLinejoin="round" paintOrder="stroke">
              <textPath href={`#${prefix}top`} startOffset="50%">{record.title.toUpperCase()}</textPath>
            </text>
            <text fill="#ffffff" fontSize="5.2" letterSpacing=".7" textAnchor="middle" opacity=".86" stroke="rgba(0,0,0,.45)" strokeWidth="0.48" strokeLinejoin="round" paintOrder="stroke">
              <textPath href={`#${prefix}bot`} startOffset="50%">{arcText.toUpperCase().slice(0, 100)}…</textPath>
            </text>
            <text x="100" y="150" fill="#ffffff" fontSize="10" fontWeight="800" letterSpacing="-.4" textAnchor="middle" stroke="rgba(0,0,0,.45)" strokeWidth="0.48" strokeLinejoin="round" paintOrder="stroke">K ♡ C</text>
          </svg>
        </span>
      </span>
      <svg className="dcc-hub" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id={`${prefix}metal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbfbfc" />
            <stop offset=".45" stopColor="#a9adb3" />
            <stop offset=".55" stopColor="#eef0f2" />
            <stop offset="1" stopColor="#8f949a" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="35.5" fill="none" stroke={`url(#${prefix}metal)`} strokeWidth="4" />
        <circle cx="100" cy="100" r="25.5" fill="rgba(232,235,239,.82)" stroke="rgba(232,235,239,.82)" strokeWidth="16" />
        <circle cx="100" cy="100" r="17.6" fill="none" stroke="rgba(255,255,255,.95)" strokeWidth="1.4" />
        <circle cx="100" cy="100" r="22" fill="none" stroke="rgba(0,0,0,.12)" strokeWidth=".6" />
        <circle cx="100" cy="100" r="27" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="1.6" />
        <circle cx="100" cy="100" r="28.6" fill="none" stroke="rgba(0,0,0,.1)" strokeWidth=".6" />
        <circle cx="100" cy="100" r="33.3" fill="none" stroke="rgba(0,0,0,.16)" strokeWidth=".7" />
        <circle cx="100" cy="100" r="99.3" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="1.2" />
      </svg>
      <span className="dcc-sheen" />
    </>
  );
}

function VinylRecordsPage({ onBackToVault }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const audioRef = useRef(null);
  const posRef = useRef(0);
  const targetRef = useRef(0);
  const selectedRef = useRef(0);
  const playingRef = useRef(false);
  const loadedIndexRef = useRef(-1);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const tapRef = useRef({ idx: -1, t: 0 });
  const tiltRef = useRef({ x: 0, y: 0 });

  // Smooth carousel motion (float position eases toward the target record).
  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const tick = () => {
      if (cancelled) return;
      const diff = targetRef.current - posRef.current;
      if (Math.abs(diff) > 0.0004) {
        posRef.current += diff * 0.11;
        setPos(posRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, []);

  // Stop audio when leaving the page.
  useEffect(
    () => () => {
      const a = audioRef.current;
      if (a) {
        a.pause();
        a.removeAttribute('src');
        try { a.load(); } catch (e) { /* noop */ }
      }
    },
    []
  );

  const loadTrack = useCallback((i) => {
    const a = audioRef.current;
    if (!a) return;
    // Also re-set when the element has no src (StrictMode remounts run the
    // unmount cleanup, which strips it, while refs survive).
    if (loadedIndexRef.current !== i || !a.getAttribute('src')) {
      a.src = RECORDS[i].src;
      loadedIndexRef.current = i;
    }
  }, []);

  const canvasRef = useRef(null);
  const confettiRafRef = useRef(0);

  // Endless light-blue confetti while the Happy Birthday record (index 0)
  // is selected. Stops only when another record is picked. The canvas is
  // portaled to <body> so it falls OUTSIDE/around the vinyl modal.
  const confettiStateRef = useRef({ running: false, parts: [] });
  const startConfetti = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const st = confettiStateRef.current;
    if (st.running) return;
    st.running = true;
    const colors = ['#7fb8e8', '#a8d8f5', '#2e7fc2', '#d9ecf8', '#ffffff', '#5aa7dd'];
    const spawn = (fromTop) => ({
      x: Math.random() * window.innerWidth,
      y: fromTop ? -24 - Math.random() * window.innerHeight * 0.5 : -24,
      w: 5 + Math.random() * 7,
      h: 8 + Math.random() * 10,
      vy: 1.7 + Math.random() * 2.8,
      vx: -0.6 + Math.random() * 1.2,
      rot: Math.random() * Math.PI,
      vr: -0.06 + Math.random() * 0.12,
      sway: Math.random() * Math.PI * 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      circle: Math.random() < 0.3,
    });
    if (!st.parts.length) {
      st.parts = Array.from({ length: 170 }, () => spawn(true));
    }
    const tick = () => {
      if (!st.running) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of st.parts) {
        p.sway += 0.03;
        p.x += p.vx + Math.sin(p.sway) * 1.1;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > h + 24 || p.x < -30 || p.x > w + 30) {
          Object.assign(p, spawn(false));
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.circle) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      confettiRafRef.current = requestAnimationFrame(tick);
    };
    confettiRafRef.current = requestAnimationFrame(tick);
  }, []);

  const stopConfetti = useCallback(() => {
    confettiStateRef.current.running = false;
    cancelAnimationFrame(confettiRafRef.current);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  // When the page first appears, autoplay the Happy Birthday record (the
  // default selection) from the start — browsers may block this without a
  // prior gesture, in which case the Play button remains one tap away.
  useEffect(() => {
    loadTrack(0);
    const a = audioRef.current;
    if (a) {
      try { a.currentTime = 0; } catch (e) { /* noop */ }
      a.play().catch(() => {});
    }
    startConfetti();
    return () => stopConfetti();
  }, [loadTrack, startConfetti, stopConfetti]);

  // Select a record: updates carousel target + info panel; plays its song
  // when `autoplay` is set (or keeps playing if a song is already on).
  const selectRecord = useCallback(
    (i, autoplay = false) => {
      const idx = wrapIndex(i);
      selectedRef.current = idx;
      setSelectedIndex(idx);
      targetRef.current = posRef.current + wrapDelta(idx - targetRef.current);
      loadTrack(idx);
      const a = audioRef.current;
      if (a && (autoplay || playingRef.current)) {
        a.currentTime = 0;
        a.play().catch(() => {});
      }
      if (idx === 0) startConfetti();
      else stopConfetti();
      setMenuOpen(false);
    },
    [loadTrack, startConfetti, stopConfetti]
  );

  const togglePlay = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playingRef.current) {
      a.pause();
    } else {
      loadTrack(selectedRef.current);
      // The Happy Birthday track always starts from the beginning.
      if (selectedRef.current === 0) {
        try { a.currentTime = 0; } catch (e) { /* noop */ }
      }
      a.play().catch(() => {});
    }
  }, [loadTrack]);

  const exitToVault = useCallback(() => {
    const a = audioRef.current;
    if (a) a.pause();
    onBackToVault?.();
  }, [onBackToVault]);

  const record = RECORDS[selectedIndex];
  const selectedSide = record.side;

  // --- Drag to browse the carousel (pointer) + hover tilt ---
  const handlePointerDown = (e) => {
    dragRef.current = { startX: e.clientX, startTarget: targetRef.current, moved: false };
    setIsDragging(true);
    // NOTE: do not capture the pointer here — capturing on the root would
    // retarget pointerup/click away from the tapped disc. Capture only
    // kicks in once an actual drag is underway (see pointermove).
  };
  const handlePointerMove = (e) => {
    const stage = e.currentTarget;
    const rect = stage.getBoundingClientRect();
    if (dragRef.current) {
      const dx = dragRef.current.startX - e.clientX;
      if (Math.abs(dx) > 6 && !dragRef.current.moved) {
        dragRef.current.moved = true;
        suppressClickRef.current = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      }
      targetRef.current = dragRef.current.startTarget + dx / 180;
      posRef.current = targetRef.current;
      setPos(posRef.current);
      return;
    }
    const nx = clamp((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5, -0.5, 0.5) * 2;
    const ny = clamp((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5, -0.5, 0.5) * 2;
    if (Math.abs(nx - tiltRef.current.x) > 0.02 || Math.abs(ny - tiltRef.current.y) > 0.02) {
      tiltRef.current = { x: nx, y: ny };
      setTilt({ x: nx, y: ny });
    }
  };
  const endDrag = (e) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setIsDragging(false);
    if (drag?.moved) {
      selectRecord(Math.round(targetRef.current), false);
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    } else if (e) {
      // Tap (no drag): center the tapped disc and play it right away.
      const slideEl = e.target?.closest?.('.dcc-slide');
      if (slideEl) {
        const idx = Number(slideEl.dataset.index);
        if (Number.isInteger(idx)) {
          tapRef.current = { idx, t: Date.now() };
          selectRecord(idx, true);
        }
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectRecord(selectedRef.current + 1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectRecord(selectedRef.current - 1, true);
    }
  };

  return (
    <div className="music-modal-overlay">
      <style>{VINYL_CSS}</style>
      {createPortal(
        <canvas ref={canvasRef} className="sday-confetti" aria-hidden="true" />,
        document.body
      )}
      <div className="music-modal-container">
        <audio
          ref={audioRef}
          preload="none"
          onPlay={() => {
            playingRef.current = true;
            setIsPlaying(true);
          }}
          onPause={() => {
            playingRef.current = false;
            setIsPlaying(false);
          }}
          onEnded={() => {
            selectRecord(selectedRef.current + 1, true);
          }}
          onError={() => {
            playingRef.current = false;
            setIsPlaying(false);
          }}
        />

        <div className="music-modal-header">
          <div className="music-modal-brand-wrap">
            <span className="music-modal-eyebrow">Happy Birthday · 13 Records For You</span>
            <h3 className="music-modal-headline">Kikayyy&rsquo;s Birthday Vinyl Records</h3>
          </div>
          <div className="music-modal-header-actions">
            <span className="music-modal-tip">Tap any disc to play</span>
            <button type="button" className="music-modal-close-btn" aria-label="Back to OurFlix" onClick={exitToVault}>
              <span>Back to OurFlix</span>
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>

        <div className="music-modal-carousel-stage">
          <div
            className="dcc-root"
            role="group"
            aria-roledescription="carousel"
            aria-label="Birthday record catalogue"
            tabIndex={0}
            {...(isPlaying ? { 'data-spin': '' } : {})}
            {...(isDragging ? { 'data-dragging': '' } : {})}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            style={{
              height: '100%',
              background: 'radial-gradient(120% 90% at 50% 35%, #dceffb, #bcd9f2)',
              color: '#174a75',
              fontFamily: "'DM Sans', Arial, sans-serif",
              '--dcc-s': 'clamp(170px, min(50vmin, 38vw), 420px)',
              '--dcc-sheen': 0.6,
              '--dcc-spin': '22s',
              '--dcc-px': tilt.x,
              '--dcc-py': tilt.y,
              '--color-foreground': '#174a75',
              '--color-background': '#eef6fc',
              '--color-primary': '#2e7fc2',
            }}
          >
            <div className="dcc-frame" />

            <nav className="dcc-nav" aria-label="Catalogue">
              <span className="dcc-brand">K ♡ C</span>
              <span
                className="dcc-link"
                role="button"
                tabIndex={0}
                aria-current={selectedSide === 'A' ? true : undefined}
                onClick={() => selectRecord(0, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') selectRecord(0, true);
                }}
              >
                Side A · Favorites
              </span>
              <span
                className="dcc-link"
                role="button"
                tabIndex={0}
                aria-current={selectedSide === 'B' ? true : undefined}
                onClick={() => selectRecord(6, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') selectRecord(6, true);
                }}
              >
                Side B · Romance
              </span>
              <div className="dcc-menu">
                <button
                  type="button"
                  className="dcc-menubtn"
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  aria-controls="sday-vinyl-list"
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  All 13 Tracks
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ maxWidth: 'none' }}>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                {menuOpen && (
                  <ul className="dcc-list" id="sday-vinyl-list">
                    {RECORDS.map((r, i) => (
                      <li key={r.title}>
                        <button
                          type="button"
                          className="dcc-opt"
                          {...(i === selectedIndex ? { 'aria-current': true } : {})}
                          onClick={() => selectRecord(i, true)}
                        >
                          <span className="dcc-optn">{pad2(i + 1)}</span>
                          <span className="dcc-optt">{r.title}</span>
                          <span className="dcc-opty">{r.side}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </nav>

            <div className="dcc-head" key={selectedIndex}>
              <h2 className="dcc-title dcc-in" style={{ '--i': 0 }}>{record.title}</h2>
              <dl className="dcc-dl">
                {[
                  ['Artist', record.artist],
                  ['Dedication', record.dedication],
                  ['Track', trackLabel(selectedIndex)],
                  ['Mood', record.mood],
                ].map(([label, value], rowIdx) => (
                  <div className="dcc-row dcc-in" key={label} style={{ '--i': rowIdx + 1 }}>
                    <dt>{label}</dt>
                    <dd>
                      <span>{value}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="dcc-stage">
              {RECORDS.map((r, i) => {
                const rel = wrapDelta(i - pos);
                const zUnits = rel >= 0 ? Math.min(rel * 0.42, 0.924) : rel * 0.42;
                const hidden = rel > 2.5 || rel < -3.5;
                const opacity = rel < -2 ? clamp(1 - (Math.abs(rel) - 2) * 0.42, 0, 1) : 1;
                return (
                  <button
                    key={r.title}
                    type="button"
                    className="dcc-slide"
                    data-index={i}
                    aria-label={`${i + 1} of 13: ${r.title}`}
                    {...(i === selectedIndex ? { 'data-active': '' } : {})}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      if (tapRef.current.idx === i && Date.now() - tapRef.current.t < 450) return;
                      selectRecord(i, true);
                    }}
                    style={{
                      transform: `translate3d(calc(${rel * 1.02} * var(--dcc-s)), calc(${-rel * 0.24} * var(--dcc-s)), calc(${zUnits} * var(--dcc-s))) rotateZ(-6deg) rotateY(${22 - rel * 10}deg) rotateX(8deg)`,
                      zIndex: 100 + Math.round(rel) * 10,
                      visibility: hidden ? 'hidden' : undefined,
                      opacity: hidden ? 0 : opacity,
                      '--dcc-roll': `${rel * 110}deg`,
                      '--dcc-glint': `${66 + rel * 10.8}deg`,
                    }}
                  >
                    <span className="dcc-tilt">
                      <span className="dcc-shade" />
                      <span className="dcc-edge" />
                      <span className="dcc-disc">
                        <DiscArt record={r} index={i} />
                      </span>
                    </span>
                  </button>
                );
              })}
              {/* Fade dip on every record switch (remounts per selection) */}
              <div key={selectedIndex} className="sday-switch-fade" aria-hidden="true" />
            </div>

            <div className="dcc-revs">
              <figure className="dcc-rev dcc-in" key={selectedIndex} style={{ margin: 0, '--i': 3 }}>
                <div className="dcc-stars">★★★★★</div>
                <figcaption className="dcc-src">Kikayyy</figcaption>
                <blockquote className="dcc-quote" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  “{record.quote}”
                </blockquote>
              </figure>
              <figure className="dcc-rev dcc-in" style={{ margin: 0, '--i': 3 }}>
                <div className="dcc-stars">★★★★★</div>
                <figcaption className="dcc-src">Happy Birthday</figcaption>
                <blockquote className="dcc-quote" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                  “Three months in, and I still choose you every single day.”
                </blockquote>
              </figure>
            </div>

            <div className="dcc-hint">Click or drag any record to play</div>

            <div className="dcc-ctl">
              <button
                type="button"
                className="dcc-btn"
                aria-label="Previous record"
                onClick={() => selectRecord(selectedRef.current - 1, true)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m15 5-7 7 7 7" />
                </svg>
              </button>
              <span className="dcc-count" aria-live="polite">
                <b>{pad2(selectedIndex + 1)}</b> / 13
              </span>
              <button
                type="button"
                className="dcc-btn"
                aria-label="Next record"
                onClick={() => selectRecord(selectedRef.current + 1, true)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </button>
            </div>

            <div className="dcc-sr" role="status" aria-live="polite">
              {`${selectedIndex + 1} of 13: ${record.title} by ${record.artist}`}
            </div>
          </div>
        </div>

        <div className="music-modal-footer">
          <div className="music-footer-track-info">
            <span className="music-footer-now-tag">Selected Record</span>
            <h4 key={selectedIndex} className="music-footer-title dcc-in">
              {record.title} <span className="music-footer-artist">· {record.artist}</span>
            </h4>
          </div>
          <div className="music-footer-cta-wrap">
            <button
              type="button"
              className={`music-footer-play-btn${isPlaying ? ' is-active-btn' : ''}`}
              onClick={togglePlay}
            >
              {isPlaying ? (
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <rect x="5" y="4" width="5" height="16" rx="1" />
                  <rect x="14" y="4" width="5" height="16" rx="1" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              )}
              <span>{isPlaying ? 'Pause Record' : 'Play This Record'}</span>
            </button>
            <button type="button" className="music-footer-continue-btn" onClick={exitToVault}>
              Back to OurFlix →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// The Museum of Kikay — her solo photos only (this project's pictures of her),
// each with a title + compliment matched to what the photo actually shows.
// Excluded: night/dark frames, frames containing other people, near-duplicate
// burst shots (one best frame per pose/outfit), one extreme close crop, and
// one near-black frame. Aspect ratios are the source files' own proportions.
// ---------------------------------------------------------------------------
const HER_EXHIBITS = [
  { src: '/moments/her.png', aspect: 0.8, title: 'Those lips', note: 'headband on, and that little thing you do with your lips. it gets me every time, honestly' },
  { src: '/moments/her1.png', aspect: 0.8, title: 'Quiet look', note: 'you\'re not even trying here. just looking at the camera and it still works' },
  { src: '/moments/her3.png', aspect: 0.8, title: 'That tilted smile', note: 'head tilted to the side. this is the smile i keep coming back to' },
  { src: '/pictures/her/1b9284df-8f79-4470-9e91-c0703d09f80d.jpg', aspect: 0.75, title: 'Under the palms', note: 'yellow top, white shorts, just sitting there. you make simple photos look good' },
  { src: '/pictures/her/1d54297a-4439-4ebb-a274-ffc96cf9fada.jpg', aspect: 0.75, title: 'By the lighthouse', note: 'shades on, sitting against the lighthouse. you look so at ease here' },
  { src: '/pictures/her/1f033229-5d46-49ad-9ebf-8ec92c0e3a12.jpg', aspect: 0.75, title: 'Standing under the palms', note: 'full outfit, palm trees behind you. this one feels like a summer postcard' },
  { src: '/pictures/her/2358d632-8b38-4563-ad0c-be8e4e3b0b13.jpg', aspect: 0.75, title: 'Sitting in the grass', note: 'shades on, legs crossed in the grass. relaxed really suits you' },
  { src: '/pictures/her/2750da9c-8b49-411f-8399-839f42c02ba1.jpg', aspect: 1, title: 'First-sip face', note: 'that scrunched face while drinking. you don\'t care how it looks, that\'s why it\'s my favorite' },
  { src: '/pictures/her/28d6ce82-afec-4300-b74a-b60691f98d9b.jpg', aspect: 0.563, title: 'Glasses and cheeks', note: 'palms on your cheeks under the string lights. too cute, honestly' },
  { src: '/pictures/her/2bf7b3e7-8e56-4ce1-ad71-7085c2d65a19.jpg', aspect: 1, title: 'Just smiling', note: 'simple selfie, big smile. nothing special going on and somehow it\'s my favorite' },
  { src: '/pictures/her/3325e53d-fd2e-4681-8b05-9d7ec2b80a11.jpg', aspect: 0.75, title: 'By the pool', note: 'red lipstick and that smile by the pool. you really don\'t miss a shot' },
  { src: '/pictures/her/380c6506-f628-40eb-9e5f-f8f278b2b9f4.jpg', aspect: 1, title: 'That lip expression', note: 'you do that thing with your lips and i just give up trying to stay serious' },
  { src: '/pictures/her/3d8bf314-49d1-4809-9e8d-f9480c6b0238.jpg', aspect: 0.75, title: 'By the sea', note: 'leaning on the railing, hand in your hair, sea behind you. quiet but striking' },
  { src: '/pictures/her/4928c727-3692-4b55-92a5-e7a271653546.jpg', aspect: 0.75, title: 'Watching the sunset', note: 'back turned, arm up to the sky. i like that you just enjoy the moment' },
  { src: '/pictures/her/6473b6f0-6615-4ce0-9f98-da11ff78864e.jpg', aspect: 0.563, title: 'Double peace sign', note: 'both hands up, biggest grin. this is peak kikayyy energy' },
  { src: '/pictures/her/9fdc9852-aa15-4d53-90a2-e74a5abfe2b2.jpg', aspect: 0.75, title: 'Shades by the lighthouse', note: 'standing by the lighthouse fixing your shades. main character energy, honestly' },
  { src: '/pictures/her/c877af18-4858-491a-bc0e-9b3949b5b767.jpg', aspect: 1, title: 'Cafe grin', note: 'holding your drinks and grinning like that. happiness really looks good on you' },
  { src: '/pictures/her/d7eba3e7-b44a-4eb2-bc15-01cfa6e63694.jpg', aspect: 0.563, title: 'Glasses, and that look', note: 'glasses on, looking straight at the camera. your lips, that little look — how is anyone supposed to stay normal about that. it\'s actually unfair' },
  { src: '/pictures/her/d958e97a-179b-424e-b87a-3d2f266dde3e.jpg', aspect: 1, title: 'Peace-sign grin', note: 'winking through a peace sign. never change' },
  { src: '/pictures/her/f99290aa-ef92-443d-a717-995b9b5ad731.jpg', aspect: 0.75, title: 'Flower in your hair', note: 'side profile, shades on, flower in your hair. soft and pretty' },
  { src: '/pictures/her/ff2f50e0-0c42-473e-b08e-70037d3fee11.jpg', aspect: 1, title: 'Caught laughing', note: 'hand over your face, laughing mid-drink. these unguarded moments are my favorites' },
  { src: '/pictures/her/04d72daf-b609-455a-b359-a357f1fc08b3.jpg', aspect: 0.75, title: 'By the christmas tree', note: 'standing by the tree at school. trying to look simple, still standing out' },
  { src: '/pictures/her/13e152a6-2f91-4d53-8b32-d1486d584615.jpg', aspect: 0.75, title: 'Red top, party mode', note: 'red top and long skirt under all those streamers. you dressed up and it shows' },
  { src: '/pictures/her/55059b76-f673-4b94-8ea8-1642e6c09431.jpg', aspect: 1.333, title: 'Doodle wall selfie', note: 'glasses on, doodle wall behind you, soft smile. simple, but you look so good here' },
  { src: '/pictures/her/81aea841-f50a-4a7c-9c76-f6c425d484c4.jpg', aspect: 0.75, title: 'Doodle wall look', note: 'sitting in front of the drawings with that look on your face. your lips doing that thing again. okay, you win against the wall too' },
];

const MOULD_COLORS = ['#2b2b2b', '#8a6b4a', '#e9e2d6', '#4a3428', '#b08d57'];

function MuseumSection() {
  const stageRef = useRef(null);
  const [stageW, setStageW] = useState(0);
  const [selected, setSelected] = useState(2);
  const [lifted, setLifted] = useState(true);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const offsetRef = useRef(0);
  const targetRef = useRef(0);
  const prevVelRef = useRef(0);
  // Per-frame pendulum state (angle / angular velocity, degrees per frame).
  const swingRefs = useRef([]);
  const anglesRef = useRef(new Float32Array(HER_EXHIBITS.length));
  const angVelRef = useRef(new Float32Array(HER_EXHIBITS.length));
  const selectedRef = useRef(2);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const tweenRef = useRef(null);

  const layout = useMemo(
    () =>
      HER_EXHIBITS.map((ex, i) => {
        const h = 156 + ((i * 53) % 43);
        const w = clamp(h * ex.aspect, 104, 232);
        const top = 136 + ((i * 37) % 31);
        return { ...ex, w, h, top };
      }),
    []
  );
  const { positions, totalW } = useMemo(() => {
    const pos = [];
    let cursor = 0;
    for (const f of layout) {
      pos.push(cursor);
      cursor += f.w + 26;
    }
    return { positions: pos, totalW: cursor - 26 };
  }, [layout]);

  const centerOffsetFor = useCallback(
    (i) => {
      if (!stageW) return 0;
      return positions[i] + layout[i].w / 2 - stageW / 2;
    },
    [positions, layout, stageW]
  );

  // Measure stage width.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setStageW(el.clientWidth));
    ro.observe(el);
    setStageW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Center the selected frame (eased tween) when selection/stage size changes.
  useEffect(() => {
    if (stageW > 0) {
      const to = centerOffsetFor(selected);
      targetRef.current = to;
      tweenRef.current = {
        from: offsetRef.current,
        to,
        start: performance.now(),
        dur: clamp(Math.abs(to - offsetRef.current) * 0.55, 350, 950),
      };
    }
  }, [selected, stageW, centerOffsetFor]);

  // Wall motion + per-frame pendulum physics. The wall springs toward its
  // target; each picture is a pendulum hanging from its hook, kicked by the
  // rail's acceleration and settling with damped oscillation. Swing angles
  // are written straight to the DOM (no React re-render per frame); a tiny
  // idle sway keeps settled frames alive.
  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    const tick = (t) => {
      if (cancelled) return;
      const prevPos = offsetRef.current;
      if (tweenRef.current) {
        // Eased fly-to-center for programmatic selection (gentle accel profile).
        const tw = tweenRef.current;
        const p = clamp((t - tw.start) / tw.dur, 0, 1);
        const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        offsetRef.current = tw.from + (tw.to - tw.from) * eased;
        if (p >= 1) tweenRef.current = null;
      } else {
        const k = dragRef.current?.moved ? 0.32 : 0.12;
        offsetRef.current += (targetRef.current - offsetRef.current) * k;
      }
      const vel = offsetRef.current - prevPos; // px per frame
      const accel = clamp(vel - prevVelRef.current, -12, 12);
      prevVelRef.current = vel;
      if (Math.abs(targetRef.current - offsetRef.current) > 0.02 || Math.abs(vel) > 0.02) {
        setOffset(offsetRef.current);
      }
      const angles = anglesRef.current;
      const angVels = angVelRef.current;
      for (let i = 0; i < HER_EXHIBITS.length; i++) {
        const el = swingRefs.current[i];
        if (!el) continue;
        const lenFactor = layout[i].top / 150; // longer wires swing slower
        const stiffness = 0.012 / lenFactor;
        const drive = (-accel * 0.008) / lenFactor;
        let a = angles[i];
        let av = angVelRef.current[i] + drive - stiffness * a - angVelRef.current[i] * 0.055;
        av = clamp(av, -1.1, 1.1);
        a = clamp(a + av, -12, 12);
        angles[i] = a;
        angVelRef.current[i] = av;
        const idle = Math.sin(t * 0.0011 + i * 1.37) * 0.55;
        el.style.transform = `rotate(${a + idle}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [layout]);

  const museumFadeRef = useRef(null);

  // Fade museum elements in/out on scroll (both directions). Observed from
  // inside this component so it re-registers correctly on remount/HMR.
  useEffect(() => {
    const root = museumFadeRef.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('.sday-fade')];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => en.target.classList.toggle('is-visible', en.isIntersecting));
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const selectFrame = useCallback((i, toggleLift = true) => {
    if (i === selectedRef.current && toggleLift) {
      setLifted((v) => !v);
      return;
    }
    selectedRef.current = i;
    setSelected(i);
    setLifted(true);
  }, []);

  const handlePointerDown = (e) => {
    tweenRef.current = null;
    dragRef.current = {
      startX: e.clientX,
      startTarget: targetRef.current,
      moved: false,
      lastX: e.clientX,
      lastT: performance.now(),
      vel: 0, // pointer velocity, px/ms
    };
    setIsDragging(true);
  };
  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    if (Math.abs(dx) > 6 && !drag.moved) {
      drag.moved = true;
      suppressClickRef.current = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    }
    if (drag.moved) {
      // Track pointer velocity for release momentum.
      const nowMs = performance.now();
      const dt = Math.max(nowMs - drag.lastT, 1);
      drag.vel = drag.vel * 0.6 + ((e.clientX - drag.lastX) / dt) * 0.4;
      drag.lastX = e.clientX;
      drag.lastT = nowMs;
      // Only move the target; the spring in the animation loop follows with
      // a slight lag, which is what makes the pictures swing naturally.
      const minOff = -60;
      const maxOff = Math.max(totalW - stageW, 0) + 60;
      targetRef.current = clamp(drag.startTarget - dx, minOff, maxOff);
    }
  };
  const endDrag = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setIsDragging(false);
    if (drag?.moved) {
      // Flick momentum: throw the wall by the pointer's release velocity.
      const minOff = -60;
      const maxOff = Math.max(totalW - stageW, 0) + 60;
      const throwPx = clamp(-drag.vel * 180, -650, 650);
      targetRef.current = clamp(targetRef.current + throwPx, minOff, maxOff);
      setTimeout(() => {
        suppressClickRef.current = false;
      }, 80);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectFrame(clamp(selectedRef.current + 1, 0, HER_EXHIBITS.length - 1), false);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectFrame(clamp(selectedRef.current - 1, 0, HER_EXHIBITS.length - 1), false);
    }
  };

  const exhibit = HER_EXHIBITS[selected];

  return (
    <section ref={museumFadeRef} className="sday-museum">
      <style>{MUSEUM_CSS}</style>
      <div className="sday-museum-intro sday-fade">
        <p className="sday-museum-eyebrow">The Museum</p>
        <h2>
          The museum
          <br />
          <em>of Kikay.</em>
        </h2>
        <p className="sday-museum-subtitle">Every little thing that makes you, you.</p>
        <p className="sday-museum-plaque">
          This little exhibition is a collection of the little details I never get tired of — familiar
          expressions, beautiful imperfections, and all the quiet qualities that make you special and
          worth celebrating. Drag the wall sideways, and lift the ones you love most.
        </p>
      </div>

      <div className="sday-museum-prg">
        <div
          ref={stageRef}
          className="sday-museum-stage"
          role="group"
          aria-label="Picture rail"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          {...(isDragging ? { 'data-dragging': '' } : {})}
          {...(lifted ? { 'data-lifted': '' } : {})}
        >
          <div className="sday-museum-rail" aria-hidden="true" />
          {layout.map((f, i) => {
            const isSel = i === selected;
            const wireH = f.top + 16;
            return (
              <div
                key={f.src}
                className={`sday-museum-hang${isSel ? ' is-selected' : ''}`}
                style={{
                  width: f.w,
                  transform: `translate3d(${positions[i] - offset}px, 0, 0)`,
                  zIndex: isSel ? 30 : 10 + i,
                }}
              >
                <span className="sday-museum-hook" aria-hidden="true" style={{ left: f.w / 2 - 5 }}>
                  <span className="sday-museum-hook-bar" />
                  <span className="sday-museum-hook-shaft" />
                  <svg className="sday-museum-hook-curl" width="10" height="7" viewBox="0 0 10 7" aria-hidden="true">
                    <path d="M3.1,0 Q3.1,6.2 5,6.2 Q6.9,6.2 6.9,2.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </span>
                <span
                  className="sday-museum-swing"
                  ref={(el) => {
                    swingRefs.current[i] = el;
                  }}
                  style={{ width: f.w, transformOrigin: `${f.w / 2}px 29px` }}
                >
                  <svg className="sday-museum-wires" width={f.w} height={wireH} aria-hidden="true">
                    <g>
                      <line x1={f.w / 2 + 0.7} y1="29.8" x2={f.w * 0.18} y2={wireH} stroke="black" strokeOpacity="0.14" strokeWidth="1.4" />
                      <line x1={f.w / 2} y1="29" x2={f.w * 0.18 - 0.7} y2={wireH} stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
                      <line x1={f.w / 2 - 0.3} y1="29" x2={f.w * 0.18 - 1} y2={wireH} stroke="white" strokeOpacity="0.35" strokeWidth="0.4" />
                    </g>
                    <g>
                      <line x1={f.w / 2 + 0.7} y1="29.8" x2={f.w * 0.82} y2={wireH} stroke="black" strokeOpacity="0.14" strokeWidth="1.4" />
                      <line x1={f.w / 2} y1="29" x2={f.w * 0.82 - 0.7} y2={wireH} stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
                      <line x1={f.w / 2 - 0.3} y1="29" x2={f.w * 0.82 - 1} y2={wireH} stroke="white" strokeOpacity="0.35" strokeWidth="0.4" />
                    </g>
                  </svg>
                  <button
                    type="button"
                    className="sday-museum-frame"
                    aria-label={f.title}
                    aria-pressed={isSel && lifted}
                    onClick={() => {
                      if (!suppressClickRef.current) selectFrame(i);
                    }}
                    style={{ top: f.top, width: f.w, height: f.h }}
                  >
                    <span className={`sday-museum-tilt${isSel && lifted ? ' is-lifted' : ''}`}>
                      <span className={`sday-museum-fixture${isSel && lifted ? ' is-lit' : ''}`} aria-hidden="true" />
                      <span className="sday-museum-art" style={{ borderColor: MOULD_COLORS[i % MOULD_COLORS.length] }}>
                        <span className="sday-museum-mat">
                          <img src={f.src} alt={f.title} loading="lazy" draggable="false" />
                        </span>
                        <span className="sday-museum-glass" aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                </span>
              </div>
            );
          })}
        </div>

        <div className="sday-museum-caption sday-fade" aria-live="polite">
          <p className="sday-museum-caption-title">{exhibit.title}</p>
          <p className="sday-museum-caption-sub">
            {exhibit.note} · <span className="sday-museum-caption-open">{lifted ? 'click again to lower it' : 'click to lift it'} ♡</span>
          </p>
        </div>

        <div className="sday-museum-dots">
          {HER_EXHIBITS.map((f, i) => (
            <button
              key={f.src}
              type="button"
              className={`sday-museum-dot${i === selected ? ' is-active' : ''}`}
              aria-label={f.title}
              aria-current={i === selected || undefined}
              onClick={() => selectFrame(i, false)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

const MUSEUM_CSS = `
  .sday-entered-page{position:fixed;inset:0;z-index:100040;overflow-y:auto;background:linear-gradient(180deg,#dceffb,#eaf4fc);animation:sdayPageIn .9s cubic-bezier(.22,1,.36,1) both}
  .sday-vinyl-sticky-wrap{position:relative;height:340vh}
  .sday-vinyl-sticky{position:sticky;top:0;height:100svh;overflow:hidden}
  .sday-vinyl-hint{position:absolute;left:0;right:0;bottom:2px;z-index:20;pointer-events:none;padding:0}
  @keyframes sdayPageIn{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
  .sday-fade{opacity:0;transform:translateY(30px);transition:opacity .9s cubic-bezier(.22,1,.36,1),transform .9s cubic-bezier(.22,1,.36,1)}
  .sday-fade.is-visible{opacity:1;transform:none}
  .sday-scroll-hint{text-align:center;padding:6px 16px 26px;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:rgba(23,74,117,.65);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
  .sday-scroll-hint b{display:block;margin-top:8px;font-size:18px;color:#2e7fc2;animation:sdayHintBob 1.8s ease-in-out infinite}
  @keyframes sdayHintBob{0%,100%{transform:translateY(0)}50%{transform:translateY(5px)}}
  .sday-museum{position:relative;padding-top:clamp(26px,5vh,64px);background:linear-gradient(180deg,#eef6fc,#dceffc);color:#174a75;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;overflow:hidden}
  .sday-museum *, .sday-museum *::before, .sday-museum *::after{box-sizing:border-box}
  .sday-museum-intro{text-align:center;padding:clamp(52px,11svh,120px) 24px 8px}
  .sday-museum-eyebrow{color:#2e7fc2;text-transform:uppercase;letter-spacing:.16em;font-size:10px;font-weight:600;margin:0}
  .sday-museum-intro h2{margin:14px auto 14px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(38px,5.5vw,72px);line-height:1.02;color:#174a75}
  .sday-museum-intro h2 em{font-style:italic;color:#2b6a9e}
  .sday-museum-subtitle{margin:0 auto 16px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-style:italic;font-size:clamp(19px,2.4vw,26px);color:#1f639e}
  .sday-museum-plaque{max-width:560px;font-size:clamp(14px,1.4vw,16px);line-height:1.75;color:rgba(23,74,117,.75);margin:0 auto}
  .sday-museum-prg{position:relative;width:100%;color:#174a75;overflow:hidden;background:radial-gradient(72% 58% at 50% 44%,rgba(46,109,166,.06),transparent 78%)}
  .sday-museum-stage{touch-action:pan-y;user-select:none;width:100%;height:440px;margin-top:22px;position:relative;overflow:hidden;cursor:grab;outline:none}
  .sday-museum-stage[data-dragging]{cursor:grabbing}
  .sday-museum-stage:focus-visible{outline:2px solid #2e7fc2;outline-offset:-4px}
  .sday-museum-rail{pointer-events:none;z-index:1;position:absolute;left:0;right:0;top:8px;height:14px;border-radius:999px;background:linear-gradient(180deg,#ffffff 0%,#f2f8fd 16%,#cfdff0 55%,#a9c4da 82%,#8fb0cb 100%);box-shadow:0 8px 14px rgba(23,74,117,.18)}
  .sday-museum-rail::after{content:'';position:absolute;left:0;right:0;top:100%;height:12px;opacity:.10;filter:blur(5px);background:#000}
  .sday-museum-hang{pointer-events:none;position:absolute;top:0;left:0;height:0}
  .sday-museum-hook{position:absolute;top:3px;width:10px;height:28px;color:#8a6d1f}
  .sday-museum-hook-bar{display:block;height:4px;border-radius:999px;background:linear-gradient(180deg,#f3e2b3,#b08a2e 55%,#7a5c14);box-shadow:0 1px 1px rgba(0,0,0,.3)}
  .sday-museum-hook-shaft{display:block;position:absolute;left:2.5px;bottom:5px;width:5px;height:19px;border-radius:0 0 1px 1px;background:linear-gradient(90deg,#d9b65c,#7a5c14)}
  .sday-museum-hook-curl{position:absolute;bottom:0;left:0;overflow:visible}
  .sday-museum-swing{position:absolute;top:0;left:0;height:0}
  .sday-museum-wires{pointer-events:none;color:#174a75;position:absolute;top:0;left:0;overflow:visible}
  .sday-museum-frame{pointer-events:auto;cursor:pointer;background:transparent;border:0;border-radius:2px;outline:none;padding:0;margin:0;font:inherit;color:inherit;position:absolute;left:0}
  .sday-museum-frame:focus-visible{outline:2px solid #2e7fc2;outline-offset:6px}
  .sday-museum-tilt{display:block;position:absolute;inset:0;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
  .sday-museum-tilt.is-lifted{transform:translateY(-6px) scale(1.07)}
  .sday-museum-stage[data-lifted] .sday-museum-hang:not(.is-selected) .sday-museum-art{filter:brightness(.88) saturate(.92)}
  .sday-museum-fixture{position:absolute;left:50%;top:-17px;transform:translateX(-50%);width:62%;height:6px;border-radius:999px;background:linear-gradient(90deg,#b08a2e,#f6dd8a,#b08a2e);opacity:0;transition:opacity .45s;pointer-events:none;z-index:3}
  .sday-museum-fixture.is-lit{opacity:1;box-shadow:0 0 20px 7px rgba(246,221,138,.75),0 14px 26px rgba(246,221,138,.35)}
  .sday-museum-art{display:block;position:relative;width:100%;height:100%;border:6px solid #2b2b2b;background:#fdfefe;box-shadow:0 16px 32px rgba(23,74,117,.28)}
  .sday-museum-mat{display:block;width:100%;height:100%;padding:10px;background:#ffffff}
  .sday-museum-mat img{display:block;width:100%;height:100%;object-fit:cover}
  .sday-museum-glass{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(255,255,255,.28) 0%,transparent 42%),radial-gradient(circle at 32% 24%,rgba(255,255,255,.18),transparent 46%)}
  .sday-museum-caption{text-align:center;padding:10px 24px 0;max-width:620px;margin:0 auto;min-height:86px}
  .sday-museum-caption-title{margin:0;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(19px,2.4vw,25px);color:#123f66}
  .sday-museum-caption-sub{margin:6px auto 0;font-size:12.5px;line-height:1.6;color:rgba(23,74,117,.75);text-wrap:balance}
  .sday-museum-caption-open{color:#2e7fc2;white-space:nowrap}
  .sday-museum-dots{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;max-width:720px;margin:14px auto 0;padding:0 24px 72px}
  .sday-museum-dot{background:rgba(46,109,166,.28);cursor:pointer;border:0;border-radius:999px;width:6px;height:6px;padding:0;transition:width .3s,background-color .3s}
  .sday-museum-dot:hover{background:rgba(46,109,166,.5)}
  .sday-museum-dot.is-active{background:#2e7fc2;width:18px}
  @media (prefers-reduced-motion:reduce){.sday-scroll-hint b{animation:none}.sday-museum-tilt{transition:none}}
`;

// ---------------------------------------------------------------------------
// The important part — the birthday letter (after the museum). Adapted from
// the reference site's anniversary letter section to a birthday message.
// ---------------------------------------------------------------------------
const LETTER_PARAGRAPHS = [
  'Happy birthday, Kikay! ❤️',
  'I hope today reminds you of how special you are and how much you deserve to be celebrated. I wish I could make this day even more special for you, but for now, I hope this little surprise brings a smile to your face.',
  "I want you to know how much I appreciate you, not just for the things you do, but simply for being you. I love your smile, your laugh, your little expressions, your random moments, and even the smallest things you probably don't notice about yourself. There's just so much about you that I adore, and I hope you never feel like you have to be someone else to be appreciated.",
  "I'm proud of you and everything you've been working hard for. I hope this new chapter of your life brings you more opportunities, wonderful experiences, genuine happiness, and the courage to pursue everything you've been dreaming of. I hope you never stop discovering new things about yourself and becoming the person you want to be.",
  "And of course, I want you to know that I love you, kikayy. I love you for who you are, and I'm genuinely grateful that I got to know someone like you. I hope you never run out of reasons to smile, laugh, and enjoy the little things in life.",
  'You deserve all the beautiful things this world has to offer. Happy birthday again, Kikay. I love you. Always take care of yourself. ❤️',
];
const LETTER_TEXT = LETTER_PARAGRAPHS.join('\n\n');

function BirthdayLetterSection() {
  const sectionRef = useRef(null);
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);
  const total = LETTER_TEXT.length;
  const done = count >= total;

  // Typewriter start trigger, same as the reference site: begin when the
  // section is 12% visible.
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setStarted(true);
      },
      { threshold: 0.12 }
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  // Scroll reveal that fades elements in AND out (both scroll directions),
  // matching the reference's GSAP reveal values (y:38 -> 0, opacity 0 -> 1,
  // 1s power3.out, stagger .06, top 88%).
  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('.sday-letter-reveal')];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => en.target.classList.toggle('is-visible', en.isIntersecting));
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Typewriter: +3 characters every 20ms, exactly as the reference site.
  useEffect(() => {
    if (!started || count >= total) return undefined;
    const id = setInterval(() => {
      setCount((c) => {
        const n = c + 3;
        if (n >= total) {
          clearInterval(id);
          return total;
        }
        return n;
      });
    }, 20);
    return () => clearInterval(id);
  }, [started, count, total]);

  const visibleParas = LETTER_TEXT.slice(0, count).split('\n\n');
  const signoffOpacity = Math.min(1, Math.max(0, (count - total * 0.88) / (total * 0.12 || 1)));

  return (
    <section ref={sectionRef} className="sday-letter" aria-label="The important part — a birthday letter">
      <style>{LETTER_CSS}</style>
      <div className="sday-letter-intro sday-letter-reveal">
        <p className="sday-letter-eyebrow">For You, On Your Special Day</p>
        <h2>
          The important <em>part.</em>
        </h2>
      </div>

      <article className="sday-letter-paper sday-letter-reveal" style={{ transitionDelay: '0.06s' }}>
        <span className="sday-letter-seal" aria-hidden="true">♡</span>
        <TulipCorner className="sday-tulip-tr" />
        <TulipCorner className="sday-tulip-bl" />
        <div className="sday-letter-top">
          <span className="sday-letter-from">For Kikayyy ♡</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="sday-letter-pill">
              <span
                className="sday-letter-dot"
                style={{ background: done ? '#22c55e' : '#2e7fc2', animation: done ? 'none' : 'sdayBlink 1s infinite' }}
              />
              {done ? 'Written with all my heart ♡' : 'Handwriting in progress…'}
            </span>
            {done ? (
              <button
                type="button"
                className="sday-letter-action"
                title="Watch letter write again"
                onClick={() => {
                  setCount(0);
                  setStarted(true);
                }}
              >
                Replay ↺
              </button>
            ) : (
              <button
                type="button"
                className="sday-letter-action"
                title="Reveal all text immediately"
                onClick={() => setCount(total)}
              >
                Skip ⏩
              </button>
            )}
          </span>
        </div>
        {visibleParas.map((para, i) => (
          <p key={i} className={i === 0 ? 'sday-letter-greeting' : undefined}>
            {para}
            {i === visibleParas.length - 1 && !done && <span className="sday-writing-cursor" aria-hidden="true" />}
          </p>
        ))}
        <div className="sday-letter-signoff" style={{ opacity: signoffOpacity }}>
          Love always,
          <br />
          <em>always yours. ♡</em>
        </div>
      </article>
    </section>
  );
}

// Tulip corner artwork for the letter, adapted from the reference site's
// letter design (pink tulip bouquet in opposite corners of the paper).
function TulipCorner({ className }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const petal1 = `tulipPetal1-${uid}`;
  const petal2 = `tulipPetal2-${uid}`;
  const stem = `tulipStem-${uid}`;
  const head = (
    <>
      <path
        d="M-13 -8 C-15 -18 -10 -26 -5 -28 L0 -15 L5 -28 C10 -26 15 -18 13 -8 C12 4 7 14 0 16 C-7 14 -12 4 -13 -8 Z"
        fill={`url(#${petal1})`}
      />
      <path d="M0 -15 C4 -7 4 5 0 14 C-4 5 -4 -7 0 -15 Z" fill={`url(#${petal2})`} opacity="0.6" />
      <path d="M-13 -8 C-11 -16 -7 -22 -4 -25" stroke="#be185d" strokeWidth="1.1" opacity="0.35" fill="none" />
      <path d="M13 -8 C11 -16 7 -22 4 -25" stroke="#be185d" strokeWidth="1.1" opacity="0.35" fill="none" />
    </>
  );
  return (
    <svg viewBox="0 0 160 172" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={petal1} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="45%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id={petal2} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fce7f3" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <linearGradient id={stem} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#86efac" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      <path d="M80 160 C70 122 58 94 48 68" stroke={`url(#${stem})`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M80 160 C80 122 80 92 80 64" stroke={`url(#${stem})`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M80 160 C90 122 102 94 112 68" stroke={`url(#${stem})`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M80 152 C58 140 44 120 42 97 C60 106 74 126 80 152 Z" fill={`url(#${stem})`} opacity="0.95" />
      <path d="M80 152 C102 140 116 120 118 97 C100 106 86 126 80 152 Z" fill={`url(#${stem})`} opacity="0.9" />
      <g transform="translate(48 60) rotate(-16) scale(0.92)">{head}</g>
      <g transform="translate(80 48) scale(1.06)">{head}</g>
      <g transform="translate(112 60) rotate(16) scale(0.92)">{head}</g>
      <rect x="69" y="154" width="22" height="8" rx="4" fill="#be185d" opacity="0.85" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// After the letter: the belated-monthsary part. Scroll twist first — a big
// sticky title that changes from "And speaking of Celebration" to
// "Belated Happy 3rd Monthsary" — then the story/message reveals slowly.
// Adapted from the reference site's opening/story section.
// ---------------------------------------------------------------------------
const MONTHSARY_PARAGRAPHS = [
  'Happy Belated 3rd Monthsary, Kikay. ♡',
  "I know this is a little late, but I still wanted to make something special for our third monthsary. I didn't want the day to pass without taking a moment to appreciate us, the memories we've made, and the little things that have made these past three months meaningful to me.",
  'Three months with you. It may sound like a short time to some, but for me, it has been filled with so many little moments that I genuinely treasure. From our random conversations and silly jokes to the times we would talk about our days, share our thoughts, and simply keep each other company. Even the ordinary moments became something I looked forward to because I got to share them with you.',
  "I appreciate getting to know you beyond the things that people usually see. I appreciate the way you express yourself, your random thoughts, your little moods, your laughter, your stories, and even the things you sometimes don't think are worth sharing. I like hearing about your day, what happened during your duty, the things that made you laugh, the things that annoyed you, and all those random details in between. You don't have to have something extraordinary to tell me. Sometimes, just hearing about the little things that happened in your day is already enough to make me happy.",
  "And I hope you know that I don't only appreciate the happy and easy parts of being with you. I appreciate you as a person, including the parts of you that are still growing, learning, and figuring things out. I know you have your own responsibilities, priorities, and things you want to accomplish. I know there are days when you're tired, when your patience runs low, when you have a lot on your mind, or when you simply want to focus on yourself. I may not always know exactly what you're going through, but I want to be someone who makes an effort to understand instead of immediately making assumptions.",
  "I also want to take this opportunity to tell you something that I hope you can feel through these words. I have been listening to the things you've told me, especially the things you wished I had understood sooner.",
  'I understand now that there were times when you needed me to be more honest about what I was feeling. You wanted me to speak up instead of keeping everything to myself and letting things build up. You wanted me to take the initiative, not just wait for the right moment or hope that things would eventually become okay on their own. You wanted to see that I was also willing to do something about the things happening between us, rather than simply saying that I wanted things to be better.',
  'And I understand why that mattered to you.',
  "I know there were moments when you wanted us to work things out together, but I wasn't always able to show up in the way you needed me to. There were situations I got myself into, responsibilities I had to deal with, and things happening around me that took up my time, energy, and attention. Sometimes, I had to focus on getting through what was in front of me, and there were things I wanted to do but couldn't manage to do at that moment.",
  "But I don't want those circumstances to become excuses for the things I could have handled better. I could have communicated more clearly. I could have let you know what was happening instead of leaving you to wonder. I could have made more effort to understand what you needed from me and find ways to be present, even when things weren't going as smoothly as I wanted them to.",
  "I am sorry for being slow to understand some things, kikayyy. I'm sorry for the times when you had to repeat yourself, for the moments when my actions didn't match what I was saying, and for the times when you probably felt like you were the only one trying to make certain things work. I know you can be impatient sometimes, and I know you don't always have the longest patience when something keeps happening. But I also understand that patience shouldn't always have to come from you. I have to learn to be more attentive, to recognize things sooner, and to do my part without always needing to be reminded.",
  "I don't expect you to overlook everything just because I'm saying these things now. I would rather learn from what you've told me and let my actions gradually show that I am taking it seriously.",
  "One thing I also want you to understand is that even during the times when I wasn't doing things right, I never stopped caring about you. I may have been quieter than usual, and there were moments when I didn't know how to approach certain situations, but it wasn't because I no longer wanted to be here. Sometimes I was dealing with my own thoughts and circumstances, trying to figure out how to handle things without making them more complicated. I thought I was doing enough by keeping the little things going, but I understand now that sometimes being present means more than simply being around. It also means making the effort to listen, communicate, understand, and show that the other person isn't facing everything alone.",
  'I still want to be that person who listens to your stories, even when they\'re random. The person you can tell about your tiring day, your little achievements, your frustrations, and the things you can\'t easily tell anyone else. I want to hear about the things you\'re excited about, the things you\'re looking forward to, and even the smallest updates that you might think I wouldn\'t care about. I do care, kikayyy. I want to know those parts of your life, too.',
  "And I want to share mine with you as well. I want to be able to tell you about my day without overthinking whether it's worth sharing. I want us to have those random conversations again, to laugh at things that probably wouldn't make sense to anyone else, to tease each other, and to feel comfortable being ourselves. Not because we have to force things to be like before, but because we are both making room for those little moments to happen naturally again.",
  "I know that sometimes things can feel a little awkward between us now. And that's okay to acknowledge. We don't have to pretend that every conversation is perfect or that we always know what to say. I would rather we be honest with each other, even about the awkward little moments, than feel like we have to act a certain way just to avoid them. We can take our time learning how to communicate better, understanding each other more, and becoming comfortable with one another in our own way.",
  "I also want to know that I recognize you have your own things to work on, just as I have mine. I don't expect you to have everything figured out, and I don't expect myself to become a completely different person overnight either. What matters to me is that we continue learning, not only about each other but also about ourselves. I want to be more mindful of how I treat you, more open about what I feel, and more intentional with the little things I do. I want to become someone who doesn't just say he understands but actually makes the effort to understand.",
  'Little by little, I want to make things right. Through the way I communicate, the way I listen, the way I show up, and the way I make time for the person I care about. I know that consistency is built through small actions repeated over time, and that\'s something I want to work on. Not just for the sake of saying that things have improved, but because I genuinely want to become better at loving and appreciating you.',
  "And please don't think that you have to wait for some grand gesture from me to know that I care. I want to show it in the ordinary days, too. In checking how your day went, remembering the little things you tell me, making time for you, being interested in what you're doing, and being someone you can comfortably talk to. I want to appreciate the little opportunities we get to spend time together, whether we're going somewhere, having a conversation, or simply keeping each other company.",
  "I may not always get everything right, but I don't want to stop learning how to do better. I hope we can give ourselves the chance to enjoy the good things while also growing through the things we still need to understand. There's no need to rush every step. We can start with the little things and let them become something meaningful through time.",
  'Most importantly, I want you to feel appreciated. Not only on your birthday, not only on our monthsary, and not only when I have something special prepared. I want you to feel that you are appreciated even on the most ordinary days. I hope you never feel that you have to do something extraordinary just to deserve affection, attention, or kindness. You deserve to be celebrated simply because you\'re you.',
  'Thank you for the three months, kikayyy. Thank you for the memories, the laughter, the conversations, the little adventures, and all the moments that became part of our story. Thank you for letting me get to know you, for sharing pieces of your life with me, and for being someone who has given me so many reasons to appreciate the little things.',
  'I am genuinely happy that I got to meet you and have you become part of my life. And even though I know I still have plenty to learn, I hope I can continue discovering more about you, supporting the things you want to achieve, celebrating your accomplishments, and being someone who makes your days a little lighter.',
  "Here's to more random stories, more laughter, more pictures, more little adventures, more late-night conversations, and more moments that we can look back on and smile about. Here's to learning each other's ways, being more understanding, and finding more reasons to enjoy the time we share.",
  'I hope this new month brings us more beautiful memories and opportunities to grow together. And I hope that, as time goes by, we become better at showing each other the love and care that we both deserve.',
  'Happy belated 3rd monthsary again, Kikay. I love you, kikayyy. Thank you for being you, and thank you for being part of my three months. I look forward to all the little things still waiting for us.',
];

// One distinct couple photo per paragraph, all from pictures/together.
// Excludes the 3 story-gallery photos below (also from together/).
const MONTHSARY_ROW_IMAGES = [
  '/pictures/together/7f7597e4-44c0-4d06-add7-aa1328da62e5.jpg',
  '/pictures/together/8281c346-c0e2-4911-9c12-46f24d3664e1.jpg',
  '/pictures/together/88a9eb5b-fac0-4b72-a16f-3a43449a4e94.jpg',
  '/pictures/together/895d94ad-b653-496e-b601-044795d8bc7c.jpg',
  '/pictures/together/8abf54f9-819f-43ae-9145-ac771c58faca.jpg',
  '/pictures/together/8c2100d2-c7bc-4271-91ae-0ab1f520e832.jpg',
  '/pictures/together/a0f99ea6-0554-45b0-b68d-784dddb21d9c.jpg',
  '/pictures/together/a2a42202-c13a-4310-94cb-06fbc768fede.jpg',
  '/pictures/together/a7faaf24-7cb5-4179-819b-0bdc1604716c.jpg',
  '/pictures/together/a9377ed5-534c-4c98-a0a7-75453f375b6e.jpg',
  '/pictures/together/aa72054d-b83c-4af9-8675-e82834f16631.jpg',
  '/pictures/together/ac90e66d-bef6-41ea-b605-fa3260d3dfd6.jpg',
  '/pictures/together/b039b49d-d7d2-4500-8353-e74ccff7ae12.jpg',
  '/pictures/together/b1e6ff4d-4c94-4ea7-a51e-a54b056aa7ac.jpg',
  '/pictures/together/b394079f-8d74-4bf6-b4b8-326a3ebff162.jpg',
  '/pictures/together/b39bfaf3-2e30-4fa1-969e-85fde36c553a.jpg',
  '/pictures/together/b5fc5913-54bf-4e3b-9019-cfb4cf68ab04.jpg',
  '/pictures/together/b9705932-e7eb-4791-aadf-1c866ccfcb72.jpg',
  '/pictures/together/c8d60067-0a25-4555-b9e9-cc831e36ec2f.jpg',
  '/pictures/together/ce0a4795-6163-49df-8d0d-43150997064e.jpg',
  '/pictures/together/d1510227-b805-4bd1-a875-10bdcd23d34f.jpg',
  '/pictures/together/d29af61d-c883-48c7-b9c9-e24e4fe2ab69.jpg',
  '/pictures/together/d7dbecf5-ac65-465d-a455-547729978dc1.jpg',
  '/pictures/together/d906cef1-15ce-404e-99b3-d7efe3e76e46.jpg',
  '/pictures/together/dcde40c1-22a2-4962-95d5-8978f00d0be4.jpg',
  '/pictures/together/dda26c36-8866-4ef6-9007-7fd8f7879e0d.jpg',
];

const MONTHSARY_PHOTOS = [
  { src: '/pictures/date/eae3ebe5-a333-4768-a8fe-8a3428dac5d0.jpg', caption: 'us.', rot: '-4deg' },
  { src: '/pictures/pics/6eab60c0-fb96-4a59-9254-18e4a71a167c.jpe', caption: 'three months in', rot: '3deg' },
  { src: '/pictures/fav/12fbdabf-1d55-43ad-b78c-5c5c3c1b4e85.jpe', caption: 'always choosing you', rot: '-2deg' },
];

// ---------------------------------------------------------------------------
// The sealed letter (last part, after the belated monthsary), adapted from
// the reference site's envelope finale: click the wax seal, the flap folds
// open and the letter modal appears. Closing it glides back up to the vinyl.
// ---------------------------------------------------------------------------
const SEALED_LETTER_PARAGRAPHS = [
  "I know we've talked before about how greetings and little gestures might not feel the same anymore, especially with how things have been between us lately. And honestly, kikayyy, I understand what you mean. I know things aren't as comfortable as they used to be, and I won't pretend that I haven't noticed the difference between how we were before and where we are now. I realize that there's already a gap, and I know it didn't happen without a reason. I also understand that even the simplest things can feel a little awkward when things between two people have changed.",
  "But even then, I still want to do these little things for you. Not to invalidate what happened, not to act like everything is okay, and not because I expect a simple greeting to change everything. I just want to stay genuine with the things I want to do for you. I don't want the awkwardness between us to make me forget to appreciate you, especially on days that are worth celebrating.",
  "I know I still have things to improve, and I know I have to be more consistent with my actions. I don't want to keep making promises without putting in the effort behind them. I want to show you, little by little, that I can be more understanding, more attentive, and more intentional. I also want to respect your feelings and the pace you're comfortable with while doing so.",
  "I hope that, in time, these little gestures won't feel awkward anymore and that we can enjoy them naturally again. No need to force anything. I just want to keep being sincere with you.",
  "And oh, not to mention, **Advance Merry Christmas, kikayyy!** I hope you get to enjoy the holidays, have some well-deserved rest, eat lots of good food, and spend beautiful moments with the people you love. I hope the coming days bring you more reasons to smile and more things to look forward to.",
  'Have a good day, kikayyy! Take care of yourself always. Sending you lots of love. ♡',
];

function SealedLetterSection() {
  const sectionRef = useRef(null);
  const [flapOpen, setFlapOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const timersRef = useRef([]);

  useEffect(() => {
    const root = sectionRef.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('.sday-fade')];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => en.target.classList.toggle('is-visible', en.isIntersecting));
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const openLetter = useCallback(() => {
    setFlapOpen(true);
    const t = setTimeout(() => setModalOpen(true), 620);
    timersRef.current.push(t);
  }, []);

  const closeLetter = useCallback(() => {
    setClosing(true);
    const t = setTimeout(() => {
      setModalOpen(false);
      setClosing(false);
      setFlapOpen(false);
      const scroller = sectionRef.current?.closest('.sday-entered-page');
      if (scroller) {
        scroller.style.overflowY = '';
        scroller.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 320);
    timersRef.current.push(t);
  }, []);

  // Lock background scroll while the modal is open; Escape closes it.
  useEffect(() => {
    if (!modalOpen) return undefined;
    const scroller = sectionRef.current?.closest('.sday-entered-page');
    const prevOverflow = scroller ? scroller.style.overflowY : '';
    if (scroller) scroller.style.overflowY = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') closeLetter();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (scroller) scroller.style.overflowY = prevOverflow;
    };
  }, [modalOpen, closeLetter]);

  useEffect(
    () => () => {
      timersRef.current.forEach(clearTimeout);
    },
    []
  );

  const renderPara = (para) =>
    para.split('**').map((seg, i) => (i % 2 ? <strong key={i}>{seg}</strong> : seg));

  return (
    <section ref={sectionRef} className="sday-sealed" aria-label="A sealed letter for Kikayy">
      <style>{SEALED_CSS}</style>
      <div className={`sday-envelope sday-fade${flapOpen ? ' is-open' : ''}`}>
        <div className="sday-envelope-body">
          <p className="sday-envelope-sign">Sealed with love ♡</p>
        </div>
        <div className="sday-envelope-flap">
          <h2 className="sday-envelope-title">
            Happy <em>Birthday</em>
            <span className="sday-envelope-name">
              <em>Kikayyy!</em>
            </span>
          </h2>
          <div className="sday-envelope-ribbons">
            <span className="sday-ribbon sday-ribbon-a">To Kikayy</span>
            <span className="sday-ribbon sday-ribbon-b">Click the Button ♡</span>
          </div>
        </div>
        <button
          type="button"
          className="sday-envelope-seal"
          onClick={openLetter}
          aria-label="Open the sealed letter"
          aria-haspopup="dialog"
        >
          <span className="sday-seal-heart" aria-hidden="true">♡</span>
          <span className="sday-seal-text" aria-hidden="true">K ♡ C</span>
        </button>
      </div>

      {modalOpen &&
        createPortal(
        <div
          className={`sday-letter-modal-backdrop${closing ? ' is-closing' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="A letter for Kikayy"
          onClick={closeLetter}
        >
          <div
            className="sday-letter-modal-paper"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sday-letter-modal-scroll">
              <div className="sday-letter-modal-head">
                <span>For you · always</span>
                <span className="sday-letter-modal-head-right">
                  <span>K ♡ C</span>
                  <button
                    type="button"
                    className="sday-letter-modal-close"
                    onClick={closeLetter}
                    aria-label="Close letter"
                  >
                    ✕
                  </button>
                </span>
              </div>
              <p className="sday-letter-modal-eyebrow">A letter for my</p>
              <h3 className="sday-letter-modal-title">Kikayy.</h3>
              <div className="sday-letter-modal-body">
                {SEALED_LETTER_PARAGRAPHS.map((para, i) => (
                  <p key={i}>{renderPara(para)}</p>
                ))}
                <TulipCorner className="sday-letter-modal-tulip" />
              </div>
            </div>
            <span className="sday-letter-modal-frame" aria-hidden="true" />
          </div>
        </div>,
        document.body
        )}
    </section>
  );
}

const SEALED_CSS = `
  .sday-sealed{position:relative;padding:clamp(56px,10vh,120px) clamp(14px,4vw,44px) clamp(64px,10vh,120px);background:linear-gradient(180deg,#bcd9f2,#e8f3fb);color:#174a75;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;overflow-x:clip}
  .sday-sealed *, .sday-sealed *::before, .sday-sealed *::after{box-sizing:border-box}
  .sday-envelope{position:relative;width:min(980px,100%);height:clamp(400px,60vw,580px);margin:0 auto;perspective:1400px}
  .sday-envelope-body{position:absolute;inset:0;border-radius:28px;background:linear-gradient(180deg,#2b6a9e,#174a75);box-shadow:0 34px 70px rgba(23,74,117,.35)}
  .sday-envelope-sign{position:absolute;left:0;right:0;bottom:22px;text-align:center;margin:0;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-style:italic;font-size:clamp(16px,2vw,21px);color:rgba(255,255,255,.75)}
  .sday-envelope-flap{position:absolute;top:0;left:0;right:0;height:64%;padding:clamp(26px,5vw,54px) 24px 0;text-align:center;background:linear-gradient(180deg,#fffdf8,#fdf6ec);border-radius:28px 28px 170px 170px;box-shadow:0 18px 40px rgba(23,74,117,.18);transform-origin:top center;transition:transform .65s cubic-bezier(.6,.05,.2,1),opacity .65s ease;z-index:2}
  .sday-envelope.is-open .sday-envelope-flap{transform:rotateX(-104deg);opacity:.25}
  .sday-envelope-title{margin:0;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(40px,8vw,92px);line-height:1.02;color:#123f66;letter-spacing:-.01em}
  .sday-envelope-title em{font-style:italic;color:#2b6a9e}
  .sday-envelope-name{display:block;font-size:.82em}
  .sday-envelope-ribbons{margin-top:clamp(12px,2.4vw,24px);display:flex;flex-direction:column;align-items:center;gap:7px}
  .sday-ribbon{display:inline-block;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(17px,2.6vw,27px);font-weight:600;color:#fdf6ec;padding:5px 22px 7px;box-shadow:0 8px 18px rgba(23,74,117,.25);clip-path:polygon(2% 6%,98% 0,100% 50%,98% 100%,2% 94%,0 50%)}
  .sday-ribbon-a{background:#2e7fc2;transform:rotate(-1.5deg)}
  .sday-ribbon-b{background:#123f66;transform:rotate(1deg)}
  .sday-envelope-seal{position:absolute;left:50%;top:70%;transform:translate(-50%,-50%);z-index:5;width:clamp(88px,12vw,112px);height:clamp(88px,12vw,112px);border-radius:50%;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;color:#fff;background:radial-gradient(circle at 35% 30%,#8fc3ec,#2e7fc2 62%,#1f639e);box-shadow:0 16px 34px rgba(31,99,158,.5),inset 0 0 0 3px rgba(255,255,255,.35),inset 0 -8px 18px rgba(18,63,102,.35);transition:transform .35s cubic-bezier(.22,1,.36,1),opacity .5s ease;font-family:inherit}
  .sday-envelope-seal::after{content:'';position:absolute;inset:-9px;border-radius:50%;border:2px solid rgba(46,127,194,.55);animation:sdaySealPulse 2.2s ease-out infinite}
  @keyframes sdaySealPulse{0%{transform:scale(.92);opacity:.9}70%{transform:scale(1.18);opacity:0}100%{opacity:0}}
  .sday-envelope-seal:hover{transform:translate(-50%,-50%) scale(1.06)}
  .sday-envelope.is-open .sday-envelope-seal{opacity:0;transform:translate(-50%,-50%) scale(.6);pointer-events:none}
  .sday-seal-heart{font-size:clamp(26px,4vw,38px);line-height:1;text-shadow:0 2px 8px rgba(18,63,102,.4)}
  .sday-seal-text{font-size:10px;letter-spacing:.18em;font-weight:600;opacity:.9;margin-top:2px}
  .sday-letter-modal-backdrop{position:fixed;inset:0;z-index:100090;background:rgba(18,52,84,.55);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:20px;animation:sdayModalIn .45s cubic-bezier(.22,1,.36,1) both}
  .sday-letter-modal-backdrop.is-closing{animation:sdayModalOut .32s ease both}
  @keyframes sdayModalIn{from{opacity:0}to{opacity:1}}
  @keyframes sdayModalOut{from{opacity:1}to{opacity:0}}
  .sday-letter-modal-paper{position:relative;width:min(680px,94vw);max-height:88svh;background:#fffaf2;border-radius:16px;box-shadow:0 40px 100px rgba(10,35,60,.55);overflow:hidden;animation:sdayPaperIn .55s cubic-bezier(.22,1,.36,1) both}
  .sday-letter-modal-backdrop.is-closing .sday-letter-modal-paper{animation:sdayPaperOut .3s ease both}
  @keyframes sdayPaperIn{from{opacity:0;transform:translateY(26px) scale(.97)}to{opacity:1;transform:none}}
  @keyframes sdayPaperOut{from{opacity:1;transform:none}to{opacity:0;transform:translateY(16px) scale(.98)}}
  .sday-letter-modal-scroll{max-height:88svh;overflow-y:auto;padding:26px clamp(24px,6vw,56px) 44px;touch-action:pan-y}
  .sday-letter-modal-frame{position:absolute;inset:12px;border:1px dashed rgba(46,127,194,.35);border-radius:10px;pointer-events:none;z-index:6}
  .sday-letter-modal-head{position:sticky;top:-26px;z-index:5;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:26px 0 14px;margin:-26px 0 20px;background:linear-gradient(180deg,#fffaf2 78%,transparent);font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:rgba(23,74,117,.7)}
  .sday-letter-modal-head-right{display:inline-flex;align-items:center;gap:14px}
  .sday-letter-modal-close{width:32px;height:32px;border-radius:50%;border:1px solid rgba(46,127,194,.4);background:#eef6fc;color:#174a75;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex:none;transition:.2s}
  .sday-letter-modal-close:hover{background:#2e7fc2;color:#fff;transform:rotate(90deg)}
  .sday-letter-modal-eyebrow{margin:0;font-size:11px;letter-spacing:.3em;text-transform:uppercase;color:rgba(23,74,117,.65);text-align:center}
  .sday-letter-modal-title{margin:6px 0 26px;text-align:center;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(44px,8vw,68px);line-height:1;color:#123f66}
  .sday-letter-modal-body{position:relative}
  .sday-letter-modal-body p{margin:0 0 24px;text-align:center;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(18px,2.2vw,21.5px);line-height:1.75;color:rgba(18,52,84,.92)}
  .sday-letter-modal-body strong{color:#123f66}
  .sday-letter-modal-tulip{position:absolute;right:-30px;bottom:-46px;width:230px;height:auto;opacity:.13;transform:rotate(180deg);pointer-events:none}
`;

const PHASE_A_TEXT = 'And speaking of Celebration';

function BelatedMonthsarySection() {
  const twistRef = useRef(null);
  const bodyRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [typingStarted, setTypingStarted] = useState(false);
  const typedDoneRef = useRef(false);
  const typingStartedRef = useRef(false);
  const progressAtDoneRef = useRef(null);
  const typedDone = typedCount >= PHASE_A_TEXT.length;

  useEffect(() => {
    const root = twistRef.current;
    if (!root) return undefined;
    const scroller = root.closest('.sday-entered-page') || window;
    let raf = 0;
    const measure = () => {
      raf = 0;
      const rect = root.getBoundingClientRect();
      const total = root.offsetHeight - window.innerHeight;
      const p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
      setProgress(p);
      if (!typingStartedRef.current && rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
        typingStartedRef.current = true;
        setTypingStarted(true);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Typewriter plays by itself (time-based) once the twist scrolls into
  // view — it is not tied to scroll position.
  useEffect(() => {
    const root = twistRef.current;
    if (!root) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          typingStartedRef.current = true;
          setTypingStarted(true);
        }
      },
      { threshold: 0 }
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!typingStarted || typedCount >= PHASE_A_TEXT.length) return undefined;
    const id = setInterval(() => setTypedCount((c) => Math.min(c + 1, PHASE_A_TEXT.length)), 70);
    return () => clearInterval(id);
  }, [typingStarted, typedCount]);

  // Remember where scrolling had reached when typing finished, so the
  // transition to Phase B only advances with scrolling AFTER that point —
  // the next text cannot appear before the typewriter completes.
  useEffect(() => {
    if (typedDone && !typedDoneRef.current) {
      typedDoneRef.current = true;
      progressAtDoneRef.current = progress;
    }
  }, [typedDone, progress]);

  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('.sday-fade')];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => en.target.classList.toggle('is-visible', en.isIntersecting));
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const progressAtDone = progressAtDoneRef.current;
  const effProgress =
    typedDone && progressAtDone !== null
      ? clamp((progress - progressAtDone) / Math.max(0.0001, 1 - progressAtDone), 0, 1)
      : 0;
  const phaseAOut = clamp((effProgress - 0.15) / 0.25, 0, 1);
  const phaseBIn = clamp((effProgress - 0.38) / 0.25, 0, 1);
  const typedA = PHASE_A_TEXT.slice(0, typedCount);

  return (
    <section className="sday-monthsary" aria-label="Belated happy 3rd monthsary">
      <style>{MONTHSARY_CSS}</style>

      <div className="sday-monthsary-twist" ref={twistRef}>
        <div className="sday-monthsary-sticky">
          <p className="sday-monthsary-eyebrow">One More Celebration</p>
          <h2 className="sday-monthsary-title">
            <span
              className="sday-monthsary-phase"
              style={{
                opacity: 1 - phaseAOut,
                transform: `translateY(${-34 * phaseAOut}px) scale(${1 + 0.1 * effProgress})`,
              }}
            >
              <span>
                {typedA.slice(0, 16)}
                {typedA.length > 16 && <em>{typedA.slice(16)}</em>}
                {typingStarted && !typedDone && <span className="sday-type-cursor" aria-hidden="true" />}
              </span>
            </span>
            <span
              className="sday-monthsary-phase"
              style={{
                opacity: phaseBIn,
                transform: `translateY(${24 * (1 - phaseBIn)}px) scale(${0.92 + 0.08 * phaseBIn})`,
              }}
            >
              <span>Belated Happy <em>3rd Monthsary</em></span>
            </span>
          </h2>
          <p className="sday-monthsary-hint" style={{ opacity: clamp(1 - progress / 0.15, 0, 1) }}>
            Keep scrolling <b>↓</b>
          </p>
        </div>
      </div>

      <div className="sday-monthsary-body" ref={bodyRef}>
        <div className="sday-monthsary-story">
          <div className="sday-fade">
            <p className="sday-monthsary-kicker"><span>01</span> Our First Three Months</p>
            <h3>
              Three months of little moments, <em>one story still growing.</em>
            </h3>
            <p className="sday-monthsary-lede">
              A belated celebration for the little things that made these past three months
              ours — the random talks, the silly jokes, and the ordinary days we got to share.
              From how it all began to everything we&rsquo;re still learning, this is our story
              so far.
            </p>
            <div className="sday-monthsary-stats">
              <div><b>03</b><span>Months of us</span></div>
              <div><b>∞</b><span>Love, endless</span></div>
              <div><b>♡</b><span>Always choosing you</span></div>
            </div>
          </div>

          <div className="sday-monthsary-gallery">
            {MONTHSARY_PHOTOS.map((ph) => (
              <figure key={ph.src} className="sday-fade" style={{ '--tilt': ph.rot }}>
                <img src={ph.src} alt={ph.caption} loading="lazy" draggable="false" />
                <figcaption>{ph.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>

        <div className="sday-monthsary-message">
          {MONTHSARY_PARAGRAPHS.map((para, i) => (
            <div key={i} className={`sday-monthsary-row${i % 2 ? ' is-flipped' : ''}`}>
              <p className={`sday-fade${i === 0 ? ' sday-monthsary-greeting' : ''}`}>{para}</p>
              <figure
                className="sday-fade sday-monthsary-photo"
                style={{ '--tilt': i % 2 ? '3deg' : '-3deg' }}
              >
                <img
                  src={MONTHSARY_ROW_IMAGES[i % MONTHSARY_ROW_IMAGES.length]}
                  alt=""
                  loading="lazy"
                  draggable="false"
                />
              </figure>
            </div>
          ))}
          <div className="sday-fade sday-monthsary-signoff">
            Always with love,
            <br />
            <em>Chan. ♡</em>
          </div>
        </div>
      </div>
    </section>
  );
}

const MONTHSARY_CSS = `
  .sday-monthsary{position:relative;background:linear-gradient(180deg,#bcd9f2,#eef6fc 30%,#dceffc);color:#174a75;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;overflow-x:clip}
  .sday-monthsary *, .sday-monthsary *::before, .sday-monthsary *::after{box-sizing:border-box}
  .sday-monthsary-twist{position:relative;height:340vh}
  .sday-monthsary-sticky{position:sticky;top:0;height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;overflow:hidden}
  .sday-monthsary-eyebrow{color:#2e7fc2;text-transform:uppercase;letter-spacing:.24em;font-size:10.5px;font-weight:600;margin:0 0 26px}
  .sday-monthsary-title{position:relative;margin:0;width:min(1060px,100%);min-height:2.35em;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(44px,9vw,118px);line-height:1.05;color:#174a75}
  .sday-monthsary-title em{font-style:italic;color:#2b6a9e}
  .sday-monthsary-phase{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;will-change:opacity,transform}
  .sday-monthsary-hint{margin:34px 0 0;font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:rgba(23,74,117,.65)}
  .sday-monthsary-hint b{display:block;margin-top:8px;font-size:18px;color:#2e7fc2;animation:sdayHintBob 1.8s ease-in-out infinite}
  .sday-type-cursor{display:inline-block;width:3px;height:.72em;background:#2b6a9e;margin-left:5px;vertical-align:-4px;animation:sdayBlink 1s steps(1) infinite}
  @keyframes sdayBlink{0%,49%{opacity:1}50%,100%{opacity:0}}
  .sday-monthsary-body{position:relative;padding:clamp(30px,6vh,80px) clamp(18px,5vw,64px) clamp(80px,12vh,140px)}
  .sday-monthsary-story{max-width:1100px;margin:0 auto;text-align:center}
  .sday-monthsary-kicker{display:flex;align-items:center;justify-content:center;gap:16px;color:#2e7fc2;text-transform:uppercase;letter-spacing:.22em;font-size:10.5px;font-weight:600;margin:0}
  .sday-monthsary-kicker span{opacity:.65}
  .sday-monthsary-story h3{margin:18px 0 18px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(40px,6.5vw,84px);line-height:1.02;color:#174a75}
  .sday-monthsary-story h3 em{font-style:italic;color:#2b6a9e}
  .sday-monthsary-lede{max-width:620px;margin:0 auto;font-size:clamp(15px,1.6vw,18px);line-height:1.8;color:rgba(23,74,117,.78)}
  .sday-monthsary-stats{display:flex;justify-content:center;gap:clamp(22px,5vw,64px);margin:38px auto 0;flex-wrap:wrap}
  .sday-monthsary-stats div{display:flex;flex-direction:column;align-items:center;gap:2px}
  .sday-monthsary-stats b{font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(30px,4vw,44px);color:#174a75}
  .sday-monthsary-stats span{font-size:10px;letter-spacing:.18em;text-transform:uppercase;color:rgba(23,74,117,.65)}
  .sday-monthsary-gallery{display:flex;justify-content:center;align-items:flex-start;gap:clamp(14px,3vw,34px);margin:54px auto 0;flex-wrap:wrap}
  .sday-monthsary-gallery figure{margin:0;width:clamp(200px,26vw,300px);background:#fff;padding:12px 12px 16px;border-radius:4px;box-shadow:0 24px 50px rgba(23,74,117,.25);transform:rotate(var(--tilt,0deg))}
  .sday-monthsary-gallery img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;background:#d9ecf8}
  .sday-monthsary-gallery figcaption{margin-top:10px;font-family:'Caveat',cursive;font-size:19px;color:#2b6a9e;text-align:center}
  .sday-monthsary-message{max-width:1100px;margin:clamp(56px,9vh,100px) auto 0}
  .sday-monthsary-message p{margin:0 0 26px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(19px,2.1vw,23px);line-height:1.8;color:rgba(18,52,84,.92)}
  .sday-monthsary-row{display:grid;grid-template-columns:1fr minmax(240px,340px);gap:clamp(24px,4vw,56px);align-items:center;margin:0 0 clamp(46px,7vh,76px)}
  .sday-monthsary-row.is-flipped{grid-template-columns:minmax(240px,340px) 1fr}
  .sday-monthsary-row.is-flipped .sday-monthsary-photo{order:-1}
  .sday-monthsary-row p{margin:0}
  .sday-monthsary-row .sday-monthsary-greeting{text-align:left}
  .sday-monthsary-photo{margin:0;background:#fff;padding:12px 12px 14px;border-radius:4px;box-shadow:0 24px 50px rgba(23,74,117,.25);transform:rotate(var(--tilt,0deg))}
  .sday-monthsary-photo img{display:block;width:100%;aspect-ratio:4/5;object-fit:cover;background:#d9ecf8}
  .sday-monthsary-photo.sday-fade{transform:translateY(30px) rotate(var(--tilt,0deg))}
  .sday-monthsary-photo.sday-fade.is-visible{transform:rotate(var(--tilt,0deg))}
  .sday-monthsary-gallery figure.sday-fade{transform:translateY(30px) rotate(var(--tilt,0deg))}
  .sday-monthsary-gallery figure.sday-fade.is-visible{transform:rotate(var(--tilt,0deg))}
  @media (max-width:760px){.sday-monthsary-row,.sday-monthsary-row.is-flipped{grid-template-columns:1fr}.sday-monthsary-photo{width:min(340px,100%);margin:0 auto}}
  .sday-monthsary-greeting{font-size:clamp(26px,3.4vw,36px)!important;font-weight:600;color:#174a75!important;text-align:center;margin-bottom:38px!important}
  .sday-monthsary-signoff{margin-top:36px;text-align:right;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(21px,2.4vw,26px);line-height:1.5;color:#174a75}
  .sday-monthsary-signoff em{font-style:italic;color:#2b6a9e}
  @media (max-width:640px){.sday-monthsary-gallery figure{width:min(300px,82vw)}}
`;

const LETTER_CSS = `
  .sday-letter{position:relative;padding:clamp(48px,9vh,110px) clamp(14px,3vw,40px) clamp(72px,12vh,130px);background:linear-gradient(180deg,#dceffc,#bcd9f2);color:#174a75;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;overflow:hidden}
  .sday-letter *, .sday-letter *::before, .sday-letter *::after{box-sizing:border-box}
  .sday-letter-intro{text-align:center;padding:0 0 34px}
  .sday-letter-eyebrow{color:#2e7fc2;text-transform:uppercase;letter-spacing:.16em;font-size:10px;font-weight:600;margin:0}
  .sday-letter-intro h2{margin:14px auto 14px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-weight:500;font-size:clamp(38px,5.5vw,72px);line-height:1.02;color:#174a75}
  .sday-letter-intro h2 em{font-style:italic;color:#2b6a9e}
  .sday-letter-subtitle{margin:0 auto;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-style:italic;font-size:clamp(19px,2.4vw,26px);color:#1f639e}
  .sday-letter-paper{position:relative;max-width:1100px;margin:0 auto;background:#fdfefe;border:1px solid rgba(46,127,194,.3);border-radius:6px 22px 6px 22px;box-shadow:0 30px 70px rgba(23,74,117,.25);padding:clamp(44px,6vw,68px) clamp(26px,6vw,64px) clamp(76px,9vw,118px)}
  .sday-letter-paper::before{content:'';position:absolute;inset:10px;border:1px solid rgba(46,127,194,.18);border-radius:4px 16px 4px 16px;pointer-events:none}
  .sday-letter-seal{position:absolute;top:-24px;left:50%;transform:translateX(-50%);width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;color:#fff;background:radial-gradient(circle at 35% 30%,#7fb8e8,#2e7fc2 65%,#1f639e);box-shadow:0 8px 20px rgba(31,99,158,.45),inset 0 0 0 3px rgba(255,255,255,.35)}
  .sday-letter-paper p{position:relative;margin:0 0 22px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(18px,2vw,21px);line-height:1.75;color:rgba(18,52,84,.92)}
  .sday-letter-paper p:last-child{margin-bottom:0}
  .sday-letter-greeting{font-size:clamp(24px,3vw,30px)!important;font-weight:600;color:#174a75!important}
  .sday-tulip-tr{position:absolute;top:-88px;right:-84px;width:clamp(118px,15vw,166px);height:auto;transform:rotate(8deg);pointer-events:none;z-index:2;overflow:visible;filter:drop-shadow(0 10px 18px rgba(190,24,93,.16))}
  .sday-tulip-bl{position:absolute;bottom:-108px;left:-92px;width:clamp(104px,13vw,142px);height:auto;transform:scaleX(-1) rotate(-7deg);pointer-events:none;z-index:2;overflow:visible;filter:drop-shadow(0 10px 18px rgba(190,24,93,.16))}
  .sday-letter-paper p,.sday-letter-top,.sday-letter-signoff{position:relative;z-index:3}
  @media (max-width:640px){.sday-tulip-tr{top:-52px;right:-44px;width:104px}.sday-tulip-bl{bottom:-64px;left:-52px;width:92px}}
  .sday-letter-reveal{opacity:0;transform:translateY(38px);transition:opacity 1s cubic-bezier(.215,.61,.355,1),transform 1s cubic-bezier(.215,.61,.355,1)}
  .sday-letter-reveal.is-visible{opacity:1;transform:none}
  .sday-letter-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:24px;position:relative;padding-right:clamp(72px,10vw,118px)}
  .sday-letter-from{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:600;color:#2b6a9e}
  .sday-letter-pill{display:inline-flex;align-items:center;gap:7px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:#2b6a9e;border:1px solid rgba(46,127,194,.35);border-radius:999px;padding:6px 12px;background:#eef6fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
  .sday-letter-dot{width:6px;height:6px;border-radius:50%;display:inline-block;flex:none}
  .sday-letter-action{cursor:pointer;font:600 11px -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;letter-spacing:.06em;color:#1f639e;background:#fff;border:1px solid rgba(46,127,194,.45);border-radius:999px;padding:7px 14px;transition:.2s}
  .sday-letter-action:hover{background:#2e7fc2;color:#fff}
  .sday-writing-cursor{display:inline-block;width:2px;height:1em;background:#2e7fc2;margin-left:3px;vertical-align:-2px;animation:sdayBlink 1s steps(1) infinite}
  @keyframes sdayBlink{0%,49%{opacity:1}50%,100%{opacity:0}}
  .sday-letter-signoff{position:relative;margin-top:26px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;font-size:clamp(19px,2.2vw,23px);line-height:1.5;color:#174a75;transition:opacity .6s ease}
  .sday-letter-signoff em{font-style:italic;color:#2b6a9e}
`;

export default function SpecialDayPage({ onBackToVault }) {
  // Always start at the tunnel intro — never skip it based on the
  // device's reduced-motion setting.
  const [entered, setEntered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [viewport, setViewport] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const enteringRef = useRef(false);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const containerRef = useRef(null);

  const startEntering = useCallback(() => {
    if (enteringRef.current) return;
    enteringRef.current = true;
    targetRef.current = MAX_PROGRESS + 1600;
  }, []);

  // Track viewport size for scatter offsets.
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Tunnel animation loop: smoothed progress, wheel/drag input, exit zoom.
  useEffect(() => {
    if (entered) return undefined;
    let raf = 0;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const speed = enteringRef.current ? 0.14 : 0.09;
      currentRef.current += (targetRef.current - currentRef.current) * speed;
      if (enteringRef.current && currentRef.current >= MAX_PROGRESS + 1100) {
        setEntered(true);
        return;
      }
      setProgress(currentRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const container = containerRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY * (e.deltaMode === 1 ? 33 : 1);
      targetRef.current = clamp(targetRef.current + delta, 0, MAX_PROGRESS + 1600);
      if (targetRef.current >= MAX_PROGRESS) startEntering();
    };
    container?.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      container?.removeEventListener('wheel', onWheel);
    };
  }, [entered, startEntering]);

  // Drag to travel (touch / mouse), mirroring the scroll-to-explore prompt.
  const handlePointerDown = (e) => {
    dragRef.current = { startY: e.clientY, startTarget: targetRef.current, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dy = drag.startY - e.clientY;
    if (Math.abs(dy) > 6) {
      drag.moved = true;
      suppressClickRef.current = true;
    }
    targetRef.current = clamp(drag.startTarget + dy, 0, MAX_PROGRESS + 1600);
    if (targetRef.current >= MAX_PROGRESS) startEntering();
  };
  const endDrag = () => {
    dragRef.current = null;
    // Clear click suppression shortly after pointer-up so a real click still works.
    setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  // Start the entered page at the very top (vinyl modal) regardless of any
  // scroll momentum carried over from the tunnel fling.
  useEffect(() => {
    if (entered) {
      document.querySelector('.sday-entered-page')?.scrollTo(0, 0);
    }
  }, [entered]);

  const titleScale = 0.7 + 0.6 * clamp(progress / MAX_PROGRESS, 0, 1.2);
  const titleOpacity = progress > MAX_PROGRESS ? clamp(1 - (progress - MAX_PROGRESS) / 600, 0, 1) : 1;
  const promptOpacity = clamp(1 - progress / 500, 0, 1);

  if (entered) {
    return (
      <div className="sday-entered-page">
        <div className="sday-vinyl-sticky-wrap">
          <div className="sday-vinyl-sticky">
            <VinylRecordsPage onBackToVault={onBackToVault} />
            <div className="sday-scroll-hint sday-vinyl-hint" aria-hidden="true">
              Scroll down for the museum <b>↓</b>
            </div>
          </div>
        </div>
        <MuseumSection />
        <BirthdayLetterSection />
        <BelatedMonthsarySection />
        <SealedLetterSection />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="sday-tunnel-env"
      style={{ position: 'fixed', inset: 0, zIndex: 100035 }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      <style>{TUNNEL_CSS}</style>
      <main className="sday-tunnel" style={{ perspective: '1200px' }}>
        <div className="sday-tunnel-grid" />
        <div className="sday-tunnel-glow" />
        <div className="sday-tunnel-ring sday-tunnel-ring-near" />
        <div className="sday-tunnel-ring sday-tunnel-ring-far" />

        <div
          className="sday-tunnel-title"
          style={{ transform: `scale(${titleScale})`, opacity: titleOpacity }}
        >
          <p>For you, on your special day</p>
          <h1>
            A DAY TO
            <br />
            <em>CELEBRATE</em>
          </h1>
          <span>{CHAPTER_DESCRIPTION}</span>
        </div>

        <div className="sday-tunnel-prompt" style={{ opacity: promptOpacity }}>
          Scroll to explore <b>↓</b>
        </div>

        <div className="sday-tunnel-cards">
          {TUNNEL_IMAGES.map((src, i) => {
            const zRaw = Z_FAR + progress - i * CARD_GAP;
            const z = clamp(zRaw, Z_FAR, Z_NEAR);
            const fadeIn = clamp((z - Z_FAR) / 500, 0, 1);
            const fadeOut = clamp((Z_NEAR - z) / 250, 0, 1);
            const opacity = Math.pow(fadeIn, 0.8) * fadeOut;
            const x = CARD_PLACEMENTS[i].fx * viewport.w;
            const y = CARD_PLACEMENTS[i].fy * viewport.h;
            return (
              <button
                key={src}
                type="button"
                className="sday-tunnel-card"
                aria-label={`Open Memory ${String(i + 1).padStart(2, '0')}`}
                onClick={() => {
                  if (!suppressClickRef.current && opacity > 0.5) startEntering();
                }}
                style={{
                  width: '180px',
                  zIndex: i + 1,
                  opacity,
                  pointerEvents: opacity > 0.5 ? 'auto' : 'none',
                  transform: `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), ${z}px) rotateZ(${CARD_PLACEMENTS[i].rot}deg)`,
                }}
              >
                <img src={src} alt={`Memory ${String(i + 1).padStart(2, '0')}`} draggable="false" />
                <span>Memory {String(i + 1).padStart(2, '0')}</span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}

const TUNNEL_CSS = `
  .sday-tunnel-env{box-sizing:border-box;-webkit-font-smoothing:antialiased;touch-action:none}
  .sday-tunnel-env *,.sday-tunnel-env *::before,.sday-tunnel-env *::after{box-sizing:border-box}
  .sday-tunnel{background:#edf5fb;width:100%;height:100%;color:#174a75;user-select:none;isolation:isolate;justify-content:center;align-items:center;display:flex;position:relative;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
  .sday-tunnel-grid{opacity:.35;background-image:radial-gradient(rgba(46,109,166,.30) 1px,rgba(0,0,0,0) 1px);background-size:28px 28px;position:absolute;inset:0;-webkit-mask-image:radial-gradient(70% 70%,#000 55%,rgba(0,0,0,0) 100%);mask-image:radial-gradient(70% 70%,#000 55%,rgba(0,0,0,0) 100%)}
  .sday-tunnel-glow{pointer-events:none;background:radial-gradient(circle,rgba(168,216,245,.55),rgba(0,0,0,0) 68%);position:absolute;inset:0}
  .sday-tunnel-ring{pointer-events:none;border-radius:50%;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)}
  .sday-tunnel-ring-near{border:1px solid rgba(46,109,166,.28);width:48vmin;height:48vmin}
  .sday-tunnel-ring-far{border:1px dashed rgba(46,109,166,.24);width:76vmin;height:76vmin}
  .sday-tunnel-title{pointer-events:none;z-index:0;text-align:center;max-width:720px;padding:0 24px;font-family:'Cormorant Garamond','Playfair Display',Georgia,serif;will-change:transform,opacity}
  .sday-tunnel-title p{text-transform:uppercase;letter-spacing:.35em;font-size:10px;font-weight:600;margin:0 0 18px}
  .sday-tunnel-title h1{font-weight:500;font-size:clamp(54px,8vw,125px);line-height:.86;letter-spacing:-.06em;margin:0}
  .sday-tunnel-title h1 em{font-style:italic}
  .sday-tunnel-title span{font-size:14px;line-height:1.5;opacity:.7;margin-top:24px;display:block}
  .sday-tunnel-prompt{z-index:4;text-transform:uppercase;letter-spacing:.24em;font-size:10px;position:absolute;bottom:30px;left:50%;transform:translateX(-50%);text-align:center;pointer-events:none}
  .sday-tunnel-prompt b{text-align:center;color:#2e7fc2;margin-top:10px;font-size:18px;font-weight:400;display:block}
  .sday-tunnel-cards{transform-style:preserve-3d;pointer-events:none;position:absolute;inset:0}
  .sday-tunnel-card{aspect-ratio:4/5;background:#bfe0f2;cursor:pointer;transform-style:preserve-3d;will-change:transform,opacity;pointer-events:auto;border:1px solid rgba(46,109,166,.25);border-radius:14px;padding:0;margin:0;font:inherit;color:inherit;position:absolute;top:50%;left:50%;overflow:hidden;box-shadow:rgba(46,109,166,.18) 0 20px 36px}
  .sday-tunnel-card:hover{border-color:#2e7fc2}
  .sday-tunnel-card img{object-fit:cover;width:100%;height:100%;display:block}
  .sday-tunnel-card span{color:#f2f9ff;text-transform:uppercase;letter-spacing:.12em;text-align:left;background:linear-gradient(rgba(0,0,0,0),rgba(23,74,117,.78));padding:28px 14px 14px;font-size:9px;position:absolute;bottom:0;left:0;right:0}
  @media(prefers-reduced-motion:reduce){.sday-tunnel-card{transition:none}}
`;

const VINYL_CSS = `
  .music-modal-overlay{z-index:1;background:transparent;justify-content:center;align-items:center;padding:clamp(8px,2.5vw,24px);display:flex;position:relative;min-height:100svh;box-sizing:border-box}
  .music-modal-overlay *,.music-modal-overlay *::before,.music-modal-overlay *::after{box-sizing:border-box}
  .music-modal-container{isolation:isolate;background:#eaf4fc;border:1px solid rgba(46,127,194,.35);border-radius:26px;flex-direction:column;width:100%;max-width:1240px;height:min(880px,calc(100svh - 48px));display:flex;position:relative;overflow:hidden;box-shadow:0 40px 100px rgba(23,74,117,.35),0 0 50px rgba(56,150,214,.18);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}
  .music-modal-header{z-index:10;background:rgba(234,244,252,.92);border-bottom:1px solid rgba(46,127,194,.18);justify-content:space-between;align-items:center;padding:18px 32px;display:flex}
  .music-modal-eyebrow{letter-spacing:.18em;text-transform:uppercase;color:#2e7fc2;font-size:10px;margin-bottom:2px;display:block}
  .music-modal-headline{font:500 20px/1.2 'Cormorant Garamond','Playfair Display',Georgia,serif;color:#123f66;letter-spacing:-.01em;margin:0}
  .music-modal-header-actions{align-items:center;gap:16px;display:flex}
  .music-modal-tip{letter-spacing:.08em;color:rgba(23,74,117,.65);font-size:11px}
  .music-modal-close-btn{color:#174a75;font-size:12px;cursor:pointer;background:rgba(46,127,194,.12);border:1px solid rgba(46,127,194,.35);border-radius:9999px;align-items:center;gap:8px;padding:8px 18px;transition:.25s;display:inline-flex;font:inherit}
  .music-modal-close-btn:hover{background:#2e7fc2;border-color:#2e7fc2;color:#fff;transform:translateY(-1px)}
  .music-modal-carousel-stage{flex:1 1 0%;width:100%;min-height:0;position:relative;overflow:hidden}
  .music-modal-footer{z-index:10;background:rgba(232,243,251,.96);border-top:1px solid rgba(46,127,194,.18);justify-content:space-between;align-items:center;padding:16px 32px;display:flex}
  .music-footer-now-tag{letter-spacing:.16em;text-transform:uppercase;color:#2e7fc2;margin-bottom:3px;font-size:9.5px;font-weight:600;display:block}
  .music-footer-title{font:500 18px/1.2 'Cormorant Garamond','Playfair Display',Georgia,serif;color:#123f66;margin:0}
  .music-footer-artist{color:rgba(23,74,117,.65);font-size:14px}
  .music-footer-cta-wrap{align-items:center;gap:14px;display:flex}
  .music-footer-play-btn{color:#fff;font:600 13px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;cursor:pointer;background:#2e7fc2;border:1px solid rgba(56,150,214,.5);border-radius:9999px;align-items:center;gap:9px;padding:11px 26px;transition:.25s cubic-bezier(.22,1,.36,1);display:inline-flex;box-shadow:rgba(46,127,194,.4) 0 4px 18px}
  .music-footer-play-btn:hover{background:#1f639e;transform:translateY(-1px) scale(1.02);box-shadow:rgba(31,99,158,.5) 0 8px 26px}
  .music-footer-play-btn.is-active-btn{background:#1f639e}
  .music-footer-continue-btn{color:#174a75;font:500 12.5px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;cursor:pointer;background:transparent;border:1px solid rgba(23,74,117,.3);border-radius:9999px;align-items:center;padding:11px 22px;transition:.2s;display:inline-flex}
  .music-footer-continue-btn:hover{color:#123f66;background:rgba(168,216,245,.35);border-color:#2e7fc2}
  @media (width <= 640px){.music-modal-container{border-radius:18px;height:98vh}.music-modal-header{padding:14px 18px}.music-modal-tip{display:none}.music-modal-footer{flex-direction:column;gap:12px;padding:12px 18px}.music-footer-cta-wrap{justify-content:space-between;width:100%}}
  .dcc-root{position:relative;overflow:hidden;width:100%;container-type:inline-size;color:var(--color-foreground,#174a75);user-select:none;-webkit-user-select:none;touch-action:pan-y;outline:none;-webkit-tap-highlight-color:transparent;--dcc-pad:clamp(16px,3.6cqw,44px)}
  .dcc-root:focus-visible{box-shadow:inset 0 0 0 2px var(--color-primary,#2e7fc2)}
  .dcc-root[data-dragging],.dcc-root[data-dragging] .dcc-slide{cursor:grabbing}
  .dcc-frame{position:absolute;inset:calc(var(--dcc-pad) * .45);pointer-events:none;z-index:1;border:1px solid color-mix(in oklab,currentColor 14%,transparent)}
  .dcc-stage{position:absolute;left:50%;top:52%;width:var(--dcc-s);aspect-ratio:1/1;transform:translate(-50%,-50%);perspective:calc(var(--dcc-s) * 3.2)}
  .dcc-slide{position:absolute;inset:0;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;border-radius:50%;cursor:pointer;will-change:transform;transform-style:preserve-3d;-webkit-tap-highlight-color:transparent;outline:none}
  .dcc-tilt{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.7,.2,1)}
  .dcc-slide[data-active] .dcc-tilt{transform:translateZ(var(--dcc-lift,0px)) rotateX(calc(var(--dcc-py,0) * -12deg)) rotateY(calc(var(--dcc-px,0) * 12deg))}
  .dcc-slide[data-active]:hover{--dcc-lift:calc(var(--dcc-s) * .05)}
  .dcc-shade{position:absolute;inset:0;border-radius:50%;pointer-events:none;transform:translate3d(0,7%,-18px) scale(.97);background:radial-gradient(circle closest-side,transparent 30%,rgba(23,74,117,.22) 52%,rgba(23,74,117,.1) 80%,transparent 100%)}
  .dcc-edge,.dcc-disc{position:absolute;inset:0;border-radius:50%;-webkit-mask:radial-gradient(circle closest-side,transparent 16.6%,#000 17.1%);mask:radial-gradient(circle closest-side,transparent 16.6%,#000 17.1%)}
  .dcc-edge{transform:translateZ(-4px);background:linear-gradient(160deg,#d7d9dc,#8d9196 55%,#c4c7cb)}
  .dcc-disc{overflow:hidden;background:#cfd2d6;box-shadow:inset 0 0 0 1px rgba(255,255,255,.28),inset 0 0 0 2px rgba(0,0,0,.08)}
  .dcc-roll,.dcc-idle{position:absolute;inset:0;border-radius:50%}
  .dcc-roll{transform:rotate(var(--dcc-roll,0deg))}
  .dcc-idle{animation-name:dcc-spin;animation-duration:var(--dcc-spin,22s);animation-timing-function:linear;animation-iteration-count:infinite;animation-play-state:paused}
  .dcc-slide[data-active] .dcc-idle{animation-play-state:running}
  .dcc-root[data-dragging] .dcc-slide .dcc-idle{animation-play-state:paused}
  @keyframes dcc-spin{to{transform:rotate(1turn)}}
  .dcc-idle>img{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;object-fit:cover}
  .dcc-idle>svg,.dcc-hub{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;overflow:visible}
  .dcc-hub{pointer-events:none}
  .dcc-sheen{position:absolute;inset:0;border-radius:50%;pointer-events:none;mix-blend-mode:screen;opacity:var(--dcc-sheen);background:conic-gradient(from calc(var(--dcc-glint,0deg) + var(--dcc-px,0) * 70deg),transparent 0deg,rgba(255,255,255,.5) 16deg,transparent 38deg,transparent 140deg,rgba(150,215,255,.32) 168deg,rgba(255,170,225,.32) 186deg,rgba(255,236,170,.26) 200deg,transparent 224deg,transparent 360deg),radial-gradient(circle at 32% 24%,rgba(255,255,255,.3),transparent 46%)}
  .dcc-slide:focus-visible .dcc-disc{box-shadow:inset 0 0 0 3px var(--color-background,#eef6fc),inset 0 0 0 6px var(--color-primary,#2e7fc2)}
  .dcc-nav{position:absolute;top:calc(var(--dcc-pad) * .9);left:50%;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:clamp(12px,1.8cqw,22px);font-size:12px;white-space:nowrap}
  .dcc-brand{font-weight:800;font-size:15px;letter-spacing:-.04em;margin-right:clamp(6px,1.4cqw,18px)}
  .dcc-link{position:relative;color:inherit;text-decoration:none;opacity:.6;transition:opacity .2s;padding:4px 0;cursor:pointer}
  .dcc-link:hover,.dcc-link[aria-current]{opacity:1}
  .dcc-link[aria-current]::after{content:"";position:absolute;left:50%;bottom:-5px;width:3px;height:3px;margin-left:-1.5px;border-radius:50%;background:currentColor}
  .dcc-menu{position:relative}
  .dcc-menubtn{display:inline-flex;align-items:center;gap:4px;margin:0;padding:4px 0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;opacity:.6;transition:opacity .2s}
  .dcc-menubtn:hover,.dcc-menubtn[aria-expanded=true]{opacity:1}
  .dcc-menubtn svg{transition:transform .25s}
  .dcc-menubtn[aria-expanded=true] svg{transform:rotate(180deg)}
  .dcc-list{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);min-width:240px;margin:0;padding:6px;list-style:none;border-radius:10px;background:color-mix(in oklab,var(--color-background,#eef6fc) 88%,transparent);border:1px solid color-mix(in oklab,currentColor 14%,transparent);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 12px 32px -12px rgba(23,74,117,.35);animation:dcc-drop .22s cubic-bezier(.2,.7,.2,1) both;z-index:20}
  @keyframes dcc-drop{from{opacity:0;transform:translate(-50%,-6px)}}
  .dcc-opt{display:flex;align-items:baseline;gap:10px;width:100%;margin:0;padding:7px 10px;border:0;border-radius:6px;background:none;color:inherit;font:inherit;font-size:12px;text-align:left;cursor:pointer}
  .dcc-opt:hover,.dcc-opt:focus-visible{outline:none;background:color-mix(in oklab,currentColor 8%,transparent)}
  .dcc-opt[aria-current] .dcc-optt{font-weight:600}
  .dcc-optn{font-size:10px;opacity:.5;font-variant-numeric:tabular-nums}
  .dcc-opty{margin-left:auto;font-size:10px;opacity:.5}
  .dcc-head{position:absolute;top:var(--dcc-pad);left:var(--dcc-pad);z-index:4;width:clamp(170px,21cqw,290px);pointer-events:none}
  .dcc-title{margin:0 0 10px;font-family:'Playfair Display',Georgia,serif;font-weight:400;font-size:clamp(20px,2.5cqw,34px);line-height:.98;letter-spacing:-.01em;text-transform:uppercase;text-wrap:balance}
  .dcc-dl{margin:0}
  .dcc-row{display:flex;justify-content:space-between;gap:12px;padding:5px 0 6px;border-top:1px solid color-mix(in oklab,currentColor 45%,transparent)}
  .dcc-row dt{font-size:7.5px;line-height:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;opacity:.75}
  .dcc-row dd{margin:0;font-size:10.5px;line-height:13px;text-align:right}
  .dcc-row dd span{display:block}
  .dcc-in{animation:dcc-in .8s cubic-bezier(.2,.7,.1,1) both;animation-delay:calc(var(--i,0) * 60ms)}
  @keyframes dcc-in{from{opacity:0;transform:translateY(12px);filter:blur(5px)}}
  .dcc-revs{position:absolute;bottom:calc(var(--dcc-pad) * 1.1);left:50%;transform:translateX(-50%);z-index:4;display:flex;gap:clamp(24px,7cqw,96px);pointer-events:none}
  .dcc-rev{width:clamp(130px,15cqw,200px);text-align:center}
  .dcc-stars{font-size:8px;letter-spacing:3px;margin-bottom:6px;color:#2e7fc2}
  .dcc-src{font-size:6.5px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;margin-bottom:4px}
  .dcc-quote{margin:0;font-size:clamp(13px,1.35cqw,17px);line-height:1.02;text-transform:uppercase;text-wrap:balance}
  .dcc-ctl{position:absolute;right:var(--dcc-pad);bottom:var(--dcc-pad);z-index:5;display:flex;align-items:center;gap:10px}
  .dcc-btn{display:grid;place-items:center;width:34px;height:34px;margin:0;padding:0;border-radius:999px;border:1px solid color-mix(in oklab,currentColor 25%,transparent);background:rgba(255,255,255,.25);color:inherit;cursor:pointer;transition:background .2s,opacity .2s,transform .2s}
  .dcc-btn:hover:not(:disabled){background:color-mix(in oklab,currentColor 10%,transparent)}
  .dcc-btn:active:not(:disabled){transform:scale(.9)}
  .dcc-btn:disabled{opacity:.28;cursor:default}
  .dcc-btn:focus-visible,.dcc-menubtn:focus-visible,.dcc-link:focus-visible{outline:2px solid currentColor;outline-offset:3px}
  .dcc-count{font-size:11px;letter-spacing:.08em;font-variant-numeric:tabular-nums;min-width:58px;text-align:center}
  .dcc-count b{font-weight:600}
  .dcc-hint{position:absolute;left:var(--dcc-pad);bottom:var(--dcc-pad);z-index:4;font-size:9px;letter-spacing:.18em;text-transform:uppercase;opacity:.55;pointer-events:none;line-height:34px}
  .dcc-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
  @container (max-width:720px){.dcc-link{display:none}.dcc-rev+.dcc-rev{display:none}.dcc-hint{display:none}.dcc-head{width:clamp(150px,44cqw,230px);top:calc(var(--dcc-pad) * 3.2)}.dcc-row:nth-child(n+3){display:none}}
  @container (max-width:420px){.dcc-revs{bottom:calc(var(--dcc-pad) * 4.4)}}
  @media (prefers-reduced-motion:reduce){.dcc-in,.dcc-list{animation:none}.dcc-tilt,.dcc-btn,.dcc-link,.dcc-menubtn svg{transition:none}}
  @keyframes sdayFadeDown{from{opacity:0;transform:translateY(-16px)}to{opacity:1;transform:none}}
  @keyframes sdayFadeUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
  @keyframes sdayDiscIn{from{opacity:0;transform:translate(-50%,-46%) scale(.94)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
  .music-modal-container{animation:sdayPageIn .9s cubic-bezier(.22,1,.36,1) both}
  .music-modal-header{animation:sdayFadeDown .8s .12s cubic-bezier(.22,1,.36,1) both}
  .music-modal-footer{animation:sdayFadeUp .8s .3s cubic-bezier(.22,1,.36,1) both}
  .dcc-stage{animation:sdayDiscIn 1s .2s cubic-bezier(.22,1,.36,1) both}
  .sday-confetti{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100060}
  @keyframes sdaySwitchFade{from{opacity:.92}to{opacity:0}}
  .sday-switch-fade{position:absolute;inset:0;pointer-events:none;z-index:999;opacity:0;animation:sdaySwitchFade .5s ease-out both;background:radial-gradient(120% 90% at 50% 35%,#dceffb,#bcd9f2);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px)}
`;
