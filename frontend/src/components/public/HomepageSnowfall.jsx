import React, { useEffect, useRef } from 'react';

const SECTION_SELECTORS = [
  { selector: '.hero-section', theme: 'dark' },
  { selector: '.ticker-strip', theme: 'dark' },
  { selector: '.tgs-showcase-navy', theme: 'dark' },
  { selector: '.tgs-showcase-white', theme: 'light-ice' },
  { selector: '.tgs-interviews-section', theme: 'light-cream' },
  { selector: '.tgs-featured-section', theme: 'light-ice' },
  { selector: '.tgs-numbers-section', theme: 'light-ice' },
  { selector: '.tgs-related-section', theme: 'light-cream' },
  { selector: '.tgs-cs-section', theme: 'light-ice' },
  { selector: '.tgs-why-section', theme: 'dark' },
  { selector: '.tgs-sol-section', theme: 'light-ice' },
];

const drawCrystal = (ctx, x, y, r, rotation, strokeColor, coreColor) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = Math.max(0.85, r * 0.24);
  ctx.lineCap = 'round';

  for (let i = 0; i < 3; i += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();

    const tip = r * 0.58;
    const branch = r * 0.28;
    ctx.beginPath();
    ctx.moveTo(tip, 0);
    ctx.lineTo(tip + branch * 0.55, branch * 0.72);
    ctx.moveTo(tip, 0);
    ctx.lineTo(tip + branch * 0.55, -branch * 0.72);
    ctx.moveTo(-tip, 0);
    ctx.lineTo(-tip - branch * 0.55, branch * 0.72);
    ctx.moveTo(-tip, 0);
    ctx.lineTo(-tip - branch * 0.55, -branch * 0.72);
    ctx.stroke();
  }

  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.9, r * 0.24), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const HomepageSnowfall = ({ darkMode = false }) => {
  const canvasRef = useRef(null);
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return undefined;

    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const flakeCount = width < 640 ? 36 : width < 1024 ? 52 : 68;
    const flakes = Array.from({ length: flakeCount }, (_, idx) => {
      const isCrystal = idx % 4 === 0;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: isCrystal ? 3.2 + Math.random() * 2.4 : 1.4 + Math.random() * 2.4,
        vy: 0.42 + Math.random() * 0.88,
        vx: (Math.random() - 0.5) * 0.28,
        swayAmp: 0.25 + Math.random() * 0.55,
        swayFreq: 0.008 + Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.012,
        alpha: 0.42 + Math.random() * 0.38,
        isCrystal,
      };
    });

    const getBands = () => {
      if (darkModeRef.current) return [];
      const bands = [];
      for (let i = 0; i < SECTION_SELECTORS.length; i += 1) {
        const entry = SECTION_SELECTORS[i];
        const el = document.querySelector(entry.selector);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > height) continue;
        bands.push({ top: rect.top, bottom: rect.bottom, theme: entry.theme });
      }
      return bands;
    };

    const getThemeAtY = (y, bands) => {
      if (darkModeRef.current) return 'dark';
      for (let i = 0; i < bands.length; i += 1) {
        const b = bands[i];
        if (y >= b.top && y <= b.bottom) return b.theme;
      }
      return 'light-ice';
    };

    let rafId = null;
    let tick = 0;

    const render = () => {
      if (!document.hidden) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);
        const bands = getBands();

        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;
          f.rot += f.rotSpeed;

          if (f.y > height + 12) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 12) f.x = -12;
          else if (f.x < -12) f.x = width + 12;

          const theme = getThemeAtY(f.y, bands);

          if (theme === 'dark') {
            const fill = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
            const glow = `rgba(224, 242, 254, ${(f.alpha * 0.65).toFixed(2)})`;
            if (f.isCrystal) {
              drawCrystal(ctx, f.x, f.y, f.r, f.rot, glow, fill);
            } else {
              ctx.fillStyle = fill;
              ctx.beginPath();
              ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (theme === 'light-cream') {
            const stroke = `rgba(37, 99, 235, ${(f.alpha * 0.52).toFixed(2)})`;
            const outer = `rgba(56, 189, 248, ${(f.alpha * 0.62).toFixed(2)})`;
            const core = `rgba(255, 255, 255, ${(Math.min(1, f.alpha + 0.18)).toFixed(2)})`;
            if (f.isCrystal) {
              drawCrystal(ctx, f.x, f.y, f.r, f.rot, stroke, core);
            } else {
              ctx.fillStyle = outer;
              ctx.beginPath();
              ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = core;
              ctx.beginPath();
              ctx.arc(f.x, f.y, Math.max(0.7, f.r * 0.45), 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // light-ice (#CFE0FE / #DCEBFF / #E6EEFD)
            const stroke = `rgba(2, 132, 199, ${(f.alpha * 0.62).toFixed(2)})`;
            const outer = `rgba(14, 165, 233, ${(f.alpha * 0.58).toFixed(2)})`;
            const core = `rgba(255, 255, 255, ${(Math.min(1, f.alpha + 0.2)).toFixed(2)})`;
            if (f.isCrystal) {
              drawCrystal(ctx, f.x, f.y, f.r, f.rot, stroke, core);
            } else {
              ctx.fillStyle = outer;
              ctx.beginPath();
              ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = core;
              ctx.beginPath();
              ctx.arc(f.x, f.y, Math.max(0.7, f.r * 0.45), 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 35,
      }}
    />
  );
};

export default HomepageSnowfall;
