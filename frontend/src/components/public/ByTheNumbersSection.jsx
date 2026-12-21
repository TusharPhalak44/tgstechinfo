import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  UpOutlined,
  DownOutlined,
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
function useCountUp(target, active, duration = 1450) {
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

/* 7 offsets [-3..+3] keyed monotonically by (wheelStep + delta) for continuous cylindrical scroll */
const WHEEL_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

const FALLBACK_CATEGORY_TAGS = ['AI & Data', 'Cybersecurity', 'Cloud', 'MarTech'];

const ByTheNumbersSection = ({
  stats = {},
  categories = [],
  darkMode = false,
}) => {
  const [ref, visible] = useReveal();
  const [wheelStep, setWheelStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const dragRef = useRef({ active: false, startY: 0, moved: false });

  const targetPublished = Number(stats.totalPublished) || 0;
  const targetAuthors = Number(stats.totalAuthors) || 0;
  const targetCategories = Number(stats.totalCategories) || 0;

  const publishedNum = useCountUp(targetPublished, visible, 1500);
  const readsNum = useCountUp(150, visible, 1350);
  const authorsNum = useCountUp(targetAuthors, visible, 1450);
  const categoriesNum = useCountUp(targetCategories, visible, 1200);

  const categoryTags = useMemo(() => {
    const extracted = (Array.isArray(categories) ? categories : [])
      .map((c) => (typeof c === 'string' ? c : c?.name || c?.title || c?.label))
      .filter(Boolean)
      .slice(0, 4);
    return extracted.length > 0 ? extracted : FALLBACK_CATEGORY_TAGS;
  }, [categories]);

  const metrics = [
    {
      id: 'published',
      step: '01',
      verb: 'Write',
      label: 'Articles Published',
      image: '/write.png',
      imageAlt: 'Writing and publishing technical articles on TGSTechInfo',
      fitType: 'scene',
      formattedValue: publishedNum.toLocaleString('en-US'),
      suffix: '+',
      accent: 'orange',
      icon: <EditOutlined />,
      summary: 'Curated tech guides, playbooks & research live on TGSTechInfo.',
      tags: ['Editorial Coverage', 'Technical Guides'],
    },
    {
      id: 'reads',
      step: '02',
      verb: 'Read',
      label: 'Total Reads',
      image: '/read.png',
      imageAlt: 'Technology leaders reading research and articles',
      fitType: 'studio',
      formattedValue: String(readsNum),
      suffix: 'M+',
      accent: 'blue',
      icon: <ReadOutlined />,
      summary: 'Verified B2B buyers, CISOs & engineers reading globally.',
      tags: ['Global Audience', 'Verified Traffic'],
    },
    {
      id: 'contributors',
      step: '03',
      verb: 'Contribute',
      label: 'Verified Contributors',
      image: '/contribute.png',
      imageAlt: 'Verified industry contributors and authors',
      fitType: 'studio-soft',
      formattedValue: authorsNum.toLocaleString('en-US'),
      suffix: '+',
      accent: 'orange',
      icon: <TeamOutlined />,
      summary: 'Vetted founders, engineers & analysts sharing insights.',
      tags: ['Industry Practitioners', 'Vetted Voices'],
    },
    {
      id: 'categories',
      step: '04',
      verb: 'Explore',
      label: 'Tech Categories',
      image: '/explore.png',
      imageAlt: 'Exploring technology topic hubs and categories',
      fitType: 'studio',
      formattedValue: categoriesNum.toLocaleString('en-US'),
      suffix: '',
      accent: 'blue',
      icon: <CompassOutlined />,
      summary: 'Focused vertical hubs spanning enterprise technology.',
      tags: categoryTags,
    },
  ];

  // Smooth continuous wheel cycle
  useEffect(() => {
    if (!visible || paused) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    let intervalId = null;
    const initialTimer = window.setTimeout(() => {
      setWheelStep((prev) => prev + 1);
      intervalId = window.setInterval(() => {
        setWheelStep((prev) => prev + 1);
      }, 2800);
    }, 1500);

    return () => {
      window.clearTimeout(initialTimer);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [visible, paused]);

  const activeMetricIdx = ((wheelStep % 4) + 4) % 4;
  const activeMetric = metrics[activeMetricIdx];

  const moveWheelBy = (delta) => {
    if (delta === 0) return;
    setWheelStep((prev) => prev + delta);
  };

  const jumpToMetric = (targetMetricIdx) => {
    let diff = targetMetricIdx - activeMetricIdx;
    if (diff > 2) diff -= 4;
    if (diff < -2) diff += 4;
    if (diff !== 0) {
      setWheelStep((prev) => prev + diff);
    }
  };

  const handleDrumPointerDown = (e) => {
    dragRef.current = { active: true, startY: e.clientY, moved: false };
    setPaused(true);
  };

  const handleDrumPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dy) >= 38) {
      moveWheelBy(dy < 0 ? 1 : -1);
      dragRef.current.startY = e.clientY;
      dragRef.current.moved = true;
    }
  };

  const handleDrumPointerEnd = () => {
    dragRef.current.active = false;
  };

  const handleDrumKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      moveWheelBy(1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      moveWheelBy(-1);
    }
  };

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

      {/* Ambient Glow Backdrop */}
      <div className="tgs-numbers-backdrop" aria-hidden="true">
        <div className="tgs-numbers-orb is-orb-a" />
        <div className="tgs-numbers-orb is-orb-b" />
      </div>

      {/* Main Compact Container */}
      <div className="tgs-numbers-inner">
        {/* Compact Header */}
        <header className="tgs-numbers-header">
          <div>
            <div className="tgs-numbers-eyebrow-row">
              <span className="tgs-numbers-eyebrow-text">PLATFORM IMPACT</span>
              <span className="tgs-numbers-eyebrow-line" aria-hidden="true" />
            </div>
            <h2 id="tgs-numbers-heading" className="tgs-numbers-title">
              <span className="tgs-numbers-title-main">By the </span>
              <span className="tgs-numbers-title-accent">Numbers</span>
            </h2>
          </div>
          <p className="tgs-numbers-subtitle">
            The content, people and insights that power TGSTechInfo.
          </p>
        </header>

        {/* Compact Single Unified Glass Console: Curved Wheel Counter + Live Visual Pane */}
        <div
          className="tgs-console-unit"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => {
            setPaused(false);
            handleDrumPointerEnd();
          }}
        >
          {/* Left Pane: 3D Curved Cylindrical Wheel Counter */}
          <div
            className="tgs-wheel-chamber"
            tabIndex={0}
            role="listbox"
            aria-label="Platform counters wheel"
            onKeyDown={handleDrumKeyDown}
            onPointerDown={handleDrumPointerDown}
            onPointerMove={handleDrumPointerMove}
            onPointerUp={handleDrumPointerEnd}
            onPointerCancel={handleDrumPointerEnd}
          >
            <button
              type="button"
              className="tgs-wheel-nav-btn is-up"
              aria-label="Previous metric"
              onClick={() => moveWheelBy(-1)}
            >
              <UpOutlined />
            </button>

            <div className="tgs-wheel-viewport">
              <div className="tgs-wheel-focus-guide" aria-hidden="true" />

              {WHEEL_OFFSETS.map((delta) => {
                const virtualStep = wheelStep + delta;
                const metricIdx = ((virtualStep % 4) + 4) % 4;
                const item = metrics[metricIdx];

                const isHiddenEdge = delta === 3 || delta === -3;
                const absD = Math.abs(delta);
                const translateY =
                  delta * 46 - Math.sign(delta) * Math.pow(absD, 1.3) * 2.5;
                const translateX =
                  delta < 0
                    ? -absD * 3.8
                    : delta > 0
                    ? absD * 3.2
                    : 0;
                const rotateZ = delta * 2.35;
                const scale =
                  delta === 0
                    ? 1
                    : absD === 1
                    ? 0.9
                    : absD === 2
                    ? 0.8
                    : 0.7;
                const opacity =
                  isHiddenEdge
                    ? 0
                    : delta === 0
                    ? 1
                    : absD === 1
                    ? 0.52
                    : 0.22;
                const blurPx =
                  delta === 0
                    ? 0
                    : absD === 1
                    ? 0.7
                    : absD === 2
                    ? 1.9
                    : 3.1;

                return (
                  <button
                    key={`wheel-item-${virtualStep}`}
                    type="button"
                    role="option"
                    aria-selected={delta === 0}
                    tabIndex={delta === 0 ? 0 : -1}
                    className={`tgs-wheel-item is-${item.accent}${
                      delta === 0 ? ' is-center' : ''
                    }${isHiddenEdge ? ' is-edge-hidden' : ''}`}
                    style={{
                      transform: `translate3d(${translateX.toFixed(
                        1
                      )}px, ${translateY.toFixed(1)}px, 0) rotate(${rotateZ.toFixed(
                        2
                      )}deg) scale(${scale})`,
                      opacity,
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
                      zIndex: 10 - absD,
                    }}
                    onClick={() => {
                      if (dragRef.current.moved) {
                        dragRef.current.moved = false;
                        return;
                      }
                      if (delta !== 0) moveWheelBy(delta);
                    }}
                  >
                    <span className="tgs-wheel-item-val">
                      {item.formattedValue}
                      <span className="tgs-wheel-item-suffix">
                        {item.suffix}
                      </span>
                    </span>
                    <span className="tgs-wheel-item-title">{item.label}</span>
                  </button>
                );
              })}

              <div className="tgs-wheel-fade is-top" aria-hidden="true" />
              <div className="tgs-wheel-fade is-bottom" aria-hidden="true" />
            </div>

            <button
              type="button"
              className="tgs-wheel-nav-btn is-down"
              aria-label="Next metric"
              onClick={() => moveWheelBy(1)}
            >
              <DownOutlined />
            </button>
          </div>

          {/* Right Pane: Compact Synchronized Artwork & Context Overlay */}
          <div className="tgs-showcase-pane">
            {metrics.map((m, idx) => {
              const isActive = idx === activeMetricIdx;
              return (
                <div
                  key={m.id}
                  className={`tgs-showcase-layer is-${m.fitType}${
                    isActive ? ' is-active' : ''
                  }`}
                  aria-hidden={!isActive}
                >
                  <img
                    src={m.image}
                    alt={m.imageAlt}
                    className="tgs-showcase-img"
                    loading="lazy"
                    decoding="async"
                  />
                </div>
              );
            })}

            {/* Top Row: Stage Pill + Quick Selector Dots */}
            <div className="tgs-showcase-topbar">
              <span className={`tgs-showcase-badge is-${activeMetric.accent}`}>
                {activeMetric.icon}
                <span>
                  {activeMetric.step} · {activeMetric.verb}
                </span>
              </span>

              <div
                className="tgs-showcase-dots"
                role="tablist"
                aria-label="Jump to counter"
              >
                {metrics.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeMetricIdx}
                    aria-label={m.label}
                    className={`tgs-showcase-dot${
                      idx === activeMetricIdx ? ' is-active' : ''
                    }`}
                    onClick={() => jumpToMetric(idx)}
                  >
                    <span>{m.verb}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Transparent Glass Info Ribbon */}
            <div className="tgs-showcase-caption">
              <p className="tgs-showcase-summary">{activeMetric.summary}</p>
              <div className="tgs-showcase-tags">
                {activeMetric.tags.map((tag) => (
                  <span key={tag} className="tgs-showcase-tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ByTheNumbersSection;
