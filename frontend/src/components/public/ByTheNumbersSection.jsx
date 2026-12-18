import React, { useEffect, useRef, useState } from 'react';
import {
  EditOutlined,
  ReadOutlined,
  TeamOutlined,
  CompassOutlined,
} from '@ant-design/icons';
import './ByTheNumbersSection.css';

/* ── Viewport reveal hook ───────────────────────────────────────────────────── */
function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px -30px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return [ref, visible];
}

/* ── Smooth eased counter hook ──────────────────────────────────────────────── */
function useCountUp(target, active, duration = 1550) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return undefined;
    const end = Math.max(0, Number(target) || 0);
    if (end === 0) {
      setValue(0);
      return undefined;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setValue(end);
      return undefined;
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(end * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, active, duration]);

  return value;
}

const ByTheNumbersSection = ({ stats = {}, darkMode = false }) => {
  const [ref, visible] = useReveal();
  const [activeIdx, setActiveIdx] = useState(null);

  const targetPublished = Number(stats.totalPublished) || 0;
  const targetAuthors = Number(stats.totalAuthors) || 0;
  const targetCategories = Number(stats.totalCategories) || 0;

  const publishedNum = useCountUp(targetPublished, visible, 1600);
  const readsNum = useCountUp(150, visible, 1400);
  const authorsNum = useCountUp(targetAuthors, visible, 1500);
  const categoriesNum = useCountUp(targetCategories, visible, 1250);

  const entries = [
    {
      id: 'published',
      step: '01',
      verb: 'Write',
      image: '/write.png',
      imageAlt: 'Writing and drafting articles at workspace desk',
      fitMode: 'scene',
      label: 'Articles Published',
      formattedValue: publishedNum.toLocaleString('en-US'),
      suffix: '+',
      fillPct: '88%',
      accent: 'orange',
      layerClass: 'is-layer-1',
      icon: <EditOutlined />,
    },
    {
      id: 'reads',
      step: '02',
      verb: 'Read',
      image: '/read.png',
      imageAlt: 'Reading and exploring curated publications',
      fitMode: 'studio',
      label: 'Total Reads',
      formattedValue: String(readsNum),
      suffix: 'M+',
      fillPct: '96%',
      accent: 'blue',
      layerClass: 'is-layer-2',
      icon: <ReadOutlined />,
    },
    {
      id: 'contributors',
      step: '03',
      verb: 'Contribute',
      image: '/contribute.png',
      imageAlt: 'Verified contributors and technology authors',
      fitMode: 'studio-soft',
      label: 'Verified Contributors',
      formattedValue: authorsNum.toLocaleString('en-US'),
      suffix: '+',
      fillPct: '80%',
      accent: 'orange',
      layerClass: 'is-layer-3',
      icon: <TeamOutlined />,
    },
    {
      id: 'categories',
      step: '04',
      verb: 'Explore',
      image: '/explore.png',
      imageAlt: 'Exploring specialized technology categories',
      fitMode: 'studio',
      label: 'Tech Categories',
      formattedValue: categoriesNum.toLocaleString('en-US'),
      suffix: '',
      fillPct: '74%',
      accent: 'blue',
      layerClass: 'is-layer-4',
      icon: <CompassOutlined />,
    },
  ];

  const hasHover = activeIdx !== null;

  return (
    <section
      ref={ref}
      id="by-the-numbers"
      aria-labelledby="tgs-numbers-heading"
      className={`tgs-numbers-section${visible ? ' is-visible' : ''}${
        darkMode ? ' is-dark' : ''
      }`}
    >
      {/* Top & Bottom Curved Page-Continuity Masks matching adjacent sections */}
      <svg
        className="tgs-numbers-edge-mask is-top"
        viewBox="0 0 1440 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0,0 L 1440,0 L 1440,26 C 1060,4 380,4 0,26 Z"
          fill={darkMode ? '#0f172a' : '#CFE0FE'}
        />
      </svg>
      <svg
        className="tgs-numbers-edge-mask is-bottom"
        viewBox="0 0 1440 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0,8 C 360,28 1080,28 1440,8 L 1440,34 L 0,34 Z"
          fill={darkMode ? '#0f172a' : '#F8EFE4'}
        />
      </svg>

      {/* Luminous Atmospheric Glows behind Transparent Counter Ledger */}
      <div className="tgs-numbers-backdrop" aria-hidden="true">
        <div className="tgs-numbers-orb is-orb-left" />
        <div className="tgs-numbers-orb is-orb-right" />
        <div className="tgs-numbers-orb is-orb-center" />
        <div className="tgs-numbers-subtle-grid" />
      </div>

      {/* Main Content Container */}
      <div className="tgs-numbers-inner">
        <div className="tgs-ledger-layout">
          {/* Left Sticky Column: Header + Transparent Frosted Glass Giant Counter Scoreboard */}
          <div className="tgs-ledger-col">
            <header className="tgs-numbers-header">
              <div className="tgs-numbers-eyebrow-row">
                <span className="tgs-numbers-eyebrow-text">
                  PLATFORM IMPACT
                </span>
                <span
                  className="tgs-numbers-eyebrow-line"
                  aria-hidden="true"
                />
              </div>
              <h2 id="tgs-numbers-heading" className="tgs-numbers-title">
                <span className="tgs-numbers-title-main">By the </span>
                <span className="tgs-numbers-title-accent">Numbers</span>
              </h2>
              <p className="tgs-numbers-subtitle">
                The content, people and insights that power TGSTechInfo.
              </p>
            </header>

            {/* Transparent Glass Counter Scoreboard Ledger */}
            <div className="tgs-ledger-list" role="list">
              {entries.map((item, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <div
                    key={item.id}
                    role="listitem"
                    tabIndex={0}
                    className={`tgs-ledger-row is-${item.accent}${
                      isActive ? ' is-active' : ''
                    }`}
                    style={{
                      '--row-idx': idx,
                      '--fill-pct': item.fillPct,
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onMouseLeave={() => setActiveIdx(null)}
                    onFocus={() => setActiveIdx(idx)}
                    onBlur={() => setActiveIdx(null)}
                  >
                    {/* Left Label & Stage Pill */}
                    <div className="tgs-ledger-meta">
                      <span className="tgs-ledger-icon" aria-hidden="true">
                        {item.icon}
                      </span>
                      <div className="tgs-ledger-text-group">
                        <span className="tgs-ledger-tag">
                          {item.step} · {item.verb}
                        </span>
                        <span className="tgs-ledger-label">{item.label}</span>
                      </div>
                    </div>

                    {/* Right Giant Counter Scoreboard Readout */}
                    <div className="tgs-ledger-score">
                      <span className="tgs-ledger-digits">
                        {item.formattedValue}
                      </span>
                      {item.suffix && (
                        <span className="tgs-ledger-suffix">{item.suffix}</span>
                      )}
                    </div>

                    {/* Animated Progress Track across bottom edge */}
                    <span className="tgs-ledger-track" aria-hidden="true">
                      <span className="tgs-ledger-track-fill" />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Layered Offset 3D Floating Glass Image Stack */}
          <div
            className={`tgs-stack-col${hasHover ? ' has-active' : ''}`}
            onMouseLeave={() => setActiveIdx(null)}
          >
            <div className="tgs-stack-canvas">
              {entries.map((item, idx) => {
                const isActive = activeIdx === idx;
                return (
                  <figure
                    key={item.id}
                    className={`tgs-stack-plate ${item.layerClass} is-${item.accent}${
                      isActive ? ' is-active' : ''
                    }`}
                    style={{ '--plate-idx': idx }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => setActiveIdx(isActive ? null : idx)}
                  >
                    <div className={`tgs-plate-media is-${item.fitMode}`}>
                      <img
                        src={item.image}
                        alt={item.imageAlt}
                        className="tgs-plate-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="tgs-plate-sheen" aria-hidden="true" />
                    </div>

                    {/* Floating Transparent Glass Pill Caption */}
                    <figcaption className="tgs-plate-badge">
                      <span className="tgs-plate-badge-verb">
                        {item.step} · {item.verb}
                      </span>
                      <span className="tgs-plate-badge-val">
                        {item.formattedValue}
                        {item.suffix}
                      </span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ByTheNumbersSection;
