import React, { useEffect, useRef } from 'react';

const DARK_SECTION_SELECTORS = [
  '.hero-section',
  '.ticker-strip',
  '.tgs-showcase-navy',
  '.tgs-numbers-section',
  '.tgs-why-section',
];

// Pre-render reusable offscreen sprites once so each frame only does fast drawImage() blits
const createSoftFlakeSprite = (size, isLightBg) => {
  const c = document.createElement('canvas');
  const pad = 4;
  const dim = size * 2 + pad * 2;
  c.width = dim;
  c.height = dim;
  const sctx = c.getContext('2d');
  const cx = dim / 2;

  if (isLightBg) {
    sctx.shadowColor = 'rgba(15, 35, 80, 0.24)';
    sctx.shadowBlur = 3;
    sctx.shadowOffsetY = 1;
  }

  const grad = sctx.createRadialGradient(cx, cx, 0, cx, cx, size);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  sctx.fillStyle = grad;
  sctx.beginPath();
  sctx.arc(cx, cx, size, 0, Math.PI * 2);
  sctx.fill();
  return c;
};

const createCrystalSprite = (size, isLightBg) => {
  const c = document.createElement('canvas');
  const pad = 6;
  const dim = size * 2 + pad * 2;
  c.width = dim;
  c.height = dim;
  const sctx = c.getContext('2d');
  const cx = dim / 2;

  sctx.translate(cx, cx);
  if (isLightBg) {
    sctx.shadowColor = 'rgba(15, 35, 80, 0.28)';
    sctx.shadowBlur = 3;
    sctx.shadowOffsetY = 1;
  } else {
    sctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
    sctx.shadowBlur = 3;
  }

  sctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  sctx.lineWidth = Math.max(1.1, size * 0.16);
  sctx.lineCap = 'round';

  for (let i = 0; i < 6; i += 1) {
    sctx.rotate(Math.PI / 3);
    sctx.beginPath();
    sctx.moveTo(0, 0);
    sctx.lineTo(0, -size);
    sctx.stroke();

    const b1 = size * 0.62;
    const len1 = size * 0.26;
    sctx.beginPath();
    sctx.moveTo(0, -b1);
    sctx.lineTo(-len1 * 0.65, -b1 - len1 * 0.65);
    sctx.moveTo(0, -b1);
    sctx.lineTo(len1 * 0.65, -b1 - len1 * 0.65);
    sctx.stroke();

    const b2 = size * 0.34;
    const len2 = size * 0.18;
    sctx.beginPath();
    sctx.moveTo(0, -b2);
    sctx.lineTo(-len2 * 0.65, -b2 - len2 * 0.65);
    sctx.moveTo(0, -b2);
    sctx.lineTo(len2 * 0.65, -b2 - len2 * 0.65);
    sctx.stroke();
  }

  sctx.fillStyle = 'rgba(255, 255, 255, 1)';
  sctx.beginPath();
  sctx.arc(0, 0, Math.max(1.0, size * 0.16), 0, Math.PI * 2);
  sctx.fill();
  return c;
};

const HomepageSnowfall = ({ darkMode = false }) => {
  const canvasRef = useRef(null);
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;
  const updateDarkBandsRef = useRef(null);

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
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const softDarkSprite = createSoftFlakeSprite(10, false);
    const softLightSprite = createSoftFlakeSprite(10, true);
    const crystalDarkSprite = createCrystalSprite(13, false);
    const crystalLightSprite = createCrystalSprite(13, true);

    let darkBands = [];
    const updateDarkBands = () => {
      if (darkModeRef.current) {
        darkBands = [{ top: 0, bottom: height }];
        return;
      }
      const next = [];
      for (let i = 0; i < DARK_SECTION_SELECTORS.length; i += 1) {
        const el = document.querySelector(DARK_SECTION_SELECTORS[i]);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > height) continue;
        next.push({ top: rect.top, bottom: rect.bottom });
      }
      darkBands = next;
    };
    updateDarkBandsRef.current = updateDarkBands;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      updateDarkBands();
    };

    resize();

    let bandsScheduled = false;
    const scheduleBandUpdate = () => {
      if (bandsScheduled) return;
      bandsScheduled = true;
      window.requestAnimationFrame(() => {
        bandsScheduled = false;
        updateDarkBands();
      });
    };

    const flakeCount = width < 640 ? 60 : width < 1024 ? 95 : 125;
    const flakes = Array.from({ length: flakeCount }, (_, idx) => {
      const isCrystal = idx % 5 === 0;
      const depth = 0.45 + Math.random() * 0.55;
      const radius = isCrystal
        ? 6.5 + Math.random() * 4.5
        : 2.8 + depth * 4.4;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r: radius,
        drawSize: radius * 2.2,
        vy: (0.45 + Math.random() * 0.85) * depth,
        vx: (Math.random() - 0.5) * 0.25,
        swayAmp: 0.25 + Math.random() * 0.55,
        swayFreq: 0.007 + Math.random() * 0.013,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.01,
        alpha: 0.55 + depth * 0.4,
        isCrystal,
      };
    });

    const isLightAtY = (y) => {
      for (let i = 0; i < darkBands.length; i += 1) {
        if (y >= darkBands[i].top && y <= darkBands[i].bottom) return false;
      }
      return true;
    };

    let rafId = null;
    let tick = 0;

    const render = () => {
      if (!document.hidden) {
        tick += 1;
        ctx.clearRect(0, 0, width, height);

        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          f.y += f.vy;
          f.x += f.vx + Math.sin(tick * f.swayFreq + f.phase) * f.swayAmp;
          f.rot += f.rotSpeed;

          if (f.y > height + 18) {
            f.y = -18;
            f.x = Math.random() * width;
          }
          if (f.x > width + 18) f.x = -18;
          else if (f.x < -18) f.x = width + 18;

          const lightBg = isLightAtY(f.y);
          ctx.globalAlpha = f.alpha;

          if (f.isCrystal) {
            const sprite = lightBg ? crystalLightSprite : crystalDarkSprite;
            const half = f.drawSize * 0.5;
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.drawImage(sprite, -half, -half, f.drawSize, f.drawSize);
            ctx.restore();
          } else {
            const sprite = lightBg ? softLightSprite : softDarkSprite;
            const half = f.drawSize * 0.5;
            ctx.drawImage(sprite, f.x - half, f.y - half, f.drawSize, f.drawSize);
          }
        }
        ctx.globalAlpha = 1;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', scheduleBandUpdate, { passive: true });

    return () => {
      updateDarkBandsRef.current = null;
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', scheduleBandUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    updateDarkBandsRef.current?.();
  }, [darkMode]);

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
