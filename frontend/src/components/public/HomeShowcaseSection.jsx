import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightOutlined,
  ClockCircleOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import gsap from 'gsap';
import { resolveContentRoute } from '../../lib/contentRoute';
import { sortContentByDate } from '../../utils/dateHelper';
import './HomeShowcaseSection.css';

const FALLBACK_COVERS = [
  '/images/hero/hero_cybersecurity.jpg',
  '/images/hero/hero_ai.jpg',
  '/images/hero/hero_cloud.jpg',
  '/images/hero/hero_data.jpg',
];

const renderCategoryNeonIcon = (slug = '') => {
  const s = String(slug).toLowerCase();

  if (s.includes('itech')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <rect x="18" y="18" width="28" height="28" rx="5" fill="rgba(56, 189, 248, 0.16)" stroke="#7DD3FC" strokeWidth="2.4" />
        <rect x="25" y="25" width="14" height="14" rx="2.5" fill="rgba(56, 189, 248, 0.3)" stroke="#E0F2FE" strokeWidth="1.8" />
        <path d="M25 10 V18 M32 10 V18 M39 10 V18 M25 46 V54 M32 46 V54 M39 46 V54 M10 25 H18 M10 32 H18 M10 39 H18 M46 25 H54 M46 32 H54 M46 39 H54" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (s.includes('hr')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <circle cx="32" cy="21" r="7" fill="rgba(56, 189, 248, 0.22)" stroke="#E0F2FE" strokeWidth="2.2" />
        <path d="M18 47 C18 38.5 24 33 32 33 C40 33 46 38.5 46 47" fill="rgba(56, 189, 248, 0.14)" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="16" cy="26" r="4.5" fill="rgba(56, 189, 248, 0.18)" stroke="#BAE6FD" strokeWidth="1.8" />
        <path d="M9 45 C9 39.5 12 36 16.5 36" fill="none" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="48" cy="26" r="4.5" fill="rgba(56, 189, 248, 0.18)" stroke="#BAE6FD" strokeWidth="1.8" />
        <path d="M55 45 C55 39.5 52 36 47.5 36" fill="none" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (s.includes('edtech') || s.includes('edu')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <polygon points="32,14 54,25 32,36 10,25" fill="rgba(56, 189, 248, 0.22)" stroke="#E0F2FE" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M20 30.5 V42 C20 46 25.4 49 32 49 C38.6 49 44 46 44 42 V30.5" fill="rgba(56, 189, 248, 0.14)" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="51" y1="26.5" x2="51" y2="41" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        <circle cx="51" cy="43" r="2.2" fill="#E0F2FE" />
      </svg>
    );
  }

  if (s.includes('cyber') || s.includes('security')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <defs>
          <linearGradient id="tgsShieldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>
        <path
          d="M32 6 L52 14 V30 C52 43.5 43.2 53.5 32 58 C20.8 53.5 12 43.5 12 30 V14 Z"
          fill="rgba(56, 189, 248, 0.14)"
          stroke="url(#tgsShieldGrad)"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M32 11 L47 17.5 V30 C47 40.5 40.2 48.6 32 52.5 C23.8 48.6 17 40.5 17 30 V17.5 Z"
          fill="none"
          stroke="#7DD3FC"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <rect x="24" y="29" width="16" height="13" rx="3" fill="rgba(14, 165, 233, 0.25)" stroke="#E0F2FE" strokeWidth="2" />
        <path d="M27 29 V24.5 C27 21.5 29.2 19.5 32 19.5 C34.8 19.5 37 21.5 37 24.5 V29" fill="none" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="35" r="1.8" fill="#FFFFFF" />
      </svg>
    );
  }

  if (s.includes('artificial') || s.includes('ai') || s.includes('intelligence')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <path
          d="M25 14 C19 14 15 18.5 15 24 C12 25.5 10.5 29 11.5 32.5 C10 36 11.5 41 15.5 42.5 C16.5 47 20.5 50 25 50 C27.8 50 30 48.5 31 46.5 V17.5 C30 15.5 27.8 14 25 14 Z"
          fill="rgba(56, 189, 248, 0.14)"
          stroke="#7DD3FC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M39 14 C45 14 49 18.5 49 24 C52 25.5 53.5 29 52.5 32.5 C54 36 52.5 41 48.5 42.5 C47.5 47 43.5 50 39 50 C36.2 50 34 48.5 33 46.5 V17.5 C34 15.5 36.2 14 39 14 Z"
          fill="rgba(56, 189, 248, 0.14)"
          stroke="#7DD3FC"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M20 24 L26 28 L21 35 L27 40 M44 24 L38 28 L43 35 L37 40 M26 28 H38 M27 40 H37" stroke="#BAE6FD" strokeWidth="1.4" fill="none" />
        {[
          [20, 24], [26, 28], [21, 35], [27, 40],
          [44, 24], [38, 28], [43, 35], [37, 40],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="2" fill="#E0F2FE" />
        ))}
      </svg>
    );
  }

  if (s.includes('martech') || s.includes('marketing')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <line x1="12" y1="50" x2="52" y2="50" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
        <rect x="16" y="38" width="7" height="12" rx="1.5" fill="rgba(56, 189, 248, 0.3)" stroke="#BAE6FD" strokeWidth="1.8" />
        <rect x="28" y="31" width="7" height="19" rx="1.5" fill="rgba(56, 189, 248, 0.4)" stroke="#BAE6FD" strokeWidth="1.8" />
        <rect x="40" y="23" width="7" height="27" rx="1.5" fill="rgba(56, 189, 248, 0.52)" stroke="#E0F2FE" strokeWidth="1.8" />
        <path d="M15 31 C25 29 35 23 47 13" fill="none" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M40 12.5 L48.5 12 L47 20.5" fill="none" stroke="#E0F2FE" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (s.includes('health')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <path
          d="M32 52 C32 52 11 39 11 23.5 C11 16.5 16.5 11.5 23 11.5 C27 11.5 30.2 13.5 32 16.5 C33.8 13.5 37 11.5 41 11.5 C47.5 11.5 53 16.5 53 23.5 C53 39 32 52 32 52 Z"
          fill="rgba(56, 189, 248, 0.14)"
          stroke="#7DD3FC"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M15 30 H23 L26.5 22 L31.5 38 L35.5 26 L38.5 30 H49"
          fill="none"
          stroke="#E0F2FE"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (s.includes('software') || s.includes('dev')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <path d="M23 20 L11 32 L23 44" fill="none" stroke="#E0F2FE" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M41 20 L53 32 L41 44" fill="none" stroke="#E0F2FE" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="36" y1="16" x2="28" y2="48" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  if (s.includes('fin') || s.includes('data')) {
    return (
      <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
        <ellipse cx="24" cy="24" rx="11" ry="4.5" fill="rgba(56, 189, 248, 0.28)" stroke="#E0F2FE" strokeWidth="2" />
        <path d="M13 24 V44 C13 46.5 17.9 48.5 24 48.5 C30.1 48.5 35 46.5 35 44 V24" fill="rgba(56, 189, 248, 0.14)" stroke="#7DD3FC" strokeWidth="2" />
        <path d="M13 31 C13 33.5 17.9 35.5 24 35.5 C30.1 35.5 35 33.5 35 31" fill="none" stroke="#BAE6FD" strokeWidth="1.7" />
        <path d="M13 38 C13 40.5 17.9 42.5 24 42.5 C30.1 42.5 35 40.5 35 38" fill="none" stroke="#BAE6FD" strokeWidth="1.7" />
        <ellipse cx="42" cy="17" rx="10" ry="4" fill="rgba(56, 189, 248, 0.34)" stroke="#E0F2FE" strokeWidth="2" />
        <path d="M32 17 V41 C32 43.2 36.5 45 42 45 C47.5 45 52 43.2 52 41 V17" fill="rgba(56, 189, 248, 0.18)" stroke="#7DD3FC" strokeWidth="2" />
        <path d="M32 25 C32 27.2 36.5 29 42 29 C47.5 29 52 27.2 52 25" fill="none" stroke="#BAE6FD" strokeWidth="1.7" />
        <path d="M32 33 C32 35.2 36.5 37 42 37 C47.5 37 52 35.2 52 33" fill="none" stroke="#BAE6FD" strokeWidth="1.7" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className="tgs-cat3d-svg-icon" aria-hidden="true">
      <path d="M32 10 L50 20 V44 L32 54 L14 44 V20 Z" fill="rgba(56, 189, 248, 0.14)" stroke="#7DD3FC" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M14 20 L32 30 L50 20 M32 30 V54" fill="none" stroke="#E0F2FE" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
};

const getCardImageSrc = (article, idx) => {
  if (article?.banner_image) {
    return `/uploads/${article.banner_image}`;
  }
  return FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
};

const LUMINOUS_NODES = [
  { pathIndex: 0, offset: 0.08, radius: 2.8, halo: 9 },
  { pathIndex: 1, offset: 0.24, radius: 2.4, halo: 8 },
  { pathIndex: 0, offset: 0.42, radius: 3.1, halo: 10 },
  { pathIndex: 2, offset: 0.62, radius: 2.2, halo: 7.5 },
  { pathIndex: 1, offset: 0.80, radius: 2.7, halo: 9 },
];

// Straight horizontal top edge + balanced sweeping bottom curve integrating seamlessly behind CTA
const BOTTOM_CURVE_SILHOUETTE_PATH =
  'M 0,0 L 1440,0 L 1440,336 C 1220,382 840,394 460,378 C 210,368 78,348 0,318 Z';

const BOTTOM_CURVE_RIM_PATH =
  'M 0,318 C 78,348 210,368 460,378 C 840,394 1220,382 1440,336';

// Normalized objectBoundingBox clip-path matching BOTTOM_CURVE_SILHOUETTE_PATH cleanly
const SECTION_CLIP_NORM_PATH =
  'M 0,0 L 1,0 L 1,0.84 C 0.85,0.955 0.58,0.985 0.32,0.945 C 0.145,0.92 0.054,0.87 0,0.795 Z';

// Aerodynamic asymmetrical CTA with sharper pointed left tip and sweeping upper-left curve
const CTA_SILHOUETTE_PATH =
  'M 2,206 C 78,164 134,26 296,15 C 570,2 860,22 1056,4 C 1030,104 974,182 854,195 C 610,214 250,214 2,206 Z';

const CTA_UPPER_ORANGE_ARC =
  'M 2,206 C 78,164 134,26 296,15 C 570,2 860,22 1056,4';

const CTA_LOWER_WHITE_ARC =
  'M 2,206 C 250,214 610,214 854,195 C 974,182 1030,104 1056,4';

const HomeShowcaseSection = ({
  latestItems = [],
  articles = [],
  blogs = [],
  loading = false,
  dynamicCategories = [],
  catSectionRef,
  newsletterForm,
  darkMode = false,
}) => {
  const stageRef = useRef(null);
  const slotRefs = useRef([]);
  const trailPathRefs = useRef([]);
  const orbGroupRefs = useRef([]);
  const masterTweenRef = useRef(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const journeyPosts = useMemo(() => {
    const raw =
      latestItems && latestItems.length > 0
        ? latestItems.slice(0, 7)
        : sortContentByDate([...(articles || []), ...(blogs || [])]).slice(0, 7);
    const cleaned = raw.filter(Boolean);
    if (!cleaned.length) return [];
    const filled = [...cleaned];
    while (filled.length < 7) {
      filled.push(...cleaned);
    }
    return filled.slice(0, 7);
  }, [latestItems, articles, blogs]);

  slotRefs.current = slotRefs.current.slice(0, journeyPosts.length);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefersReducedMotion(mql.matches);
    update();
    mql.addEventListener?.('change', update);
    return () => mql.removeEventListener?.('change', update);
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || !journeyPosts.length || prefersReducedMotion) return undefined;

    const total = journeyPosts.length;
    const driver = { progress: 0 };

    // Pre-sample each SVG trail path once into a 200-point lookup table to avoid 60fps getPointAtLength() calls
    const SAMPLES = 200;
    const sampledTrails = trailPathRefs.current.map((p) => {
      if (!p) return null;
      try {
        const len = p.getTotalLength();
        if (!len) return null;
        const pts = new Array(SAMPLES + 1);
        for (let s = 0; s <= SAMPLES; s += 1) {
          const pt = p.getPointAtLength((s / SAMPLES) * len);
          pts[s] = { x: pt.x, y: pt.y };
        }
        return pts;
      } catch {
        return null;
      }
    });

    const sampleTrailPoint = (pts, t) => {
      const f = t * SAMPLES;
      const i0 = Math.floor(f) % SAMPLES;
      const i1 = (i0 + 1) <= SAMPLES ? i0 + 1 : 0;
      const frac = f - Math.floor(f);
      const p0 = pts[i0];
      const p1 = pts[i1];
      return {
        x: p0.x + (p1.x - p0.x) * frac,
        y: p0.y + (p1.y - p0.y) * frac,
      };
    };

    const sizeRef = {
      W: stageEl.clientWidth || 1260,
      H: stageEl.clientHeight || 248,
    };

    const layoutCards = () => {
      const { W, H } = sizeRef;
      const isMobile = W <= 640;
      const isTablet = !isMobile && W <= 1024;

      const cardW = isMobile ? 220 : isTablet ? 276 : 344;
      const cardH = isMobile ? 142 : isTablet ? 178 : 214;
      const minScale = isMobile ? 0.28 : isTablet ? 0.26 : 0.24;
      const maxScale = isMobile ? 0.86 : isTablet ? 0.94 : 1.0;

      const startX = isMobile ? 10 : 20;
      const endX = isMobile ? W + 85 : isTablet ? W + 165 : W + 245;
      const yTop = isMobile ? 28 : 38;
      const yDip = isMobile ? 64 : 96;
      const yEnd = Math.max(yTop + 32, H - cardH * maxScale * 0.5 - 10);

      slotRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rawU = (driver.progress + idx / total) % 1;
        const u = rawU < 0 ? rawU + 1 : rawU;

        // Clear 6-step progressive scaling: Smallest -> Small -> Medium -> Medium-large -> Large -> Largest
        const sNorm = Math.min(u / 0.80, 1);
        const scale = minScale + (maxScale - minScale) * Math.pow(sNorm, 1.24);

        // Matched progressive horizontal spacing so cards travel cleanly without colliding
        const xProgress = 0.20 * u + 0.80 * Math.pow(u, 1.58);
        const centerX = startX + (endX - startX) * xProgress;

        // Compact sweeping trajectory placed cleanly above the bottom curve
        const arc = Math.sin(Math.min(u / 0.86, 1) * Math.PI * 0.5);
        const gentleS = Math.sin(u * Math.PI * 1.45) * (isMobile ? 8 : 14);
        const centerY = yTop + (yDip - yTop) * arc + (yEnd - yDip) * Math.pow(u, 0.85) - gentleS;

        let opacity = 1;
        if (u < 0.06) {
          opacity = u / 0.06;
        } else if (u > 0.83) {
          opacity = Math.max(0, 1 - (u - 0.83) / 0.14);
        }

        const zIndex = Math.round(12 + u * 60);
        const shouldBeFeatured = u >= 0.66 && u <= 0.88;
        const hasFeatured = el.dataset.featured === '1';

        if (shouldBeFeatured !== hasFeatured) {
          el.dataset.featured = shouldBeFeatured ? '1' : '0';
          el.classList.toggle('is-featured', shouldBeFeatured);
        }

        gsap.set(el, {
          x: centerX - cardW / 2,
          y: centerY - cardH / 2,
          scale,
          opacity,
          zIndex,
          force3D: true,
        });
      });

      LUMINOUS_NODES.forEach((node, idx) => {
        const gEl = orbGroupRefs.current[idx];
        const pts = sampledTrails[node.pathIndex];
        if (!gEl || !pts) return;
        const t = (driver.progress * 1.35 + node.offset) % 1;
        const pt = sampleTrailPoint(pts, t);
        const edgeOpacity = t < 0.08 ? t / 0.08 : t > 0.9 ? (1 - t) / 0.1 : 1;
        gEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
        gEl.setAttribute('opacity', edgeOpacity.toFixed(2));
      });
    };

    const ctx = gsap.context(() => {
      layoutCards();
      masterTweenRef.current = gsap.to(driver, {
        progress: 1,
        duration: 30,
        ease: 'none',
        repeat: -1,
        onUpdate: layoutCards,
      });
    }, stageRef);

    // Pause GSAP & CSS trail animations when scrolled off-screen to save CPU/GPU
    let visObs = null;
    if (typeof IntersectionObserver !== 'undefined') {
      visObs = new IntersectionObserver(
        ([entry]) => {
          const inView = entry.isIntersecting;
          stageEl.classList.toggle('is-offscreen', !inView);
          if (masterTweenRef.current) {
            if (inView) masterTweenRef.current.play();
            else masterTweenRef.current.pause();
          }
        },
        { rootMargin: '150px 0px' }
      );
      visObs.observe(stageEl);
    }

    const resizeObs = new ResizeObserver(() => {
      sizeRef.W = stageEl.clientWidth || 1260;
      sizeRef.H = stageEl.clientHeight || 248;
      layoutCards();
    });
    resizeObs.observe(stageEl);

    return () => {
      if (visObs) visObs.disconnect();
      resizeObs.disconnect();
      masterTweenRef.current = null;
      ctx.revert();
    };
  }, [journeyPosts, prefersReducedMotion]);

  const pauseJourney = () => {
    if (masterTweenRef.current) {
      gsap.to(masterTweenRef.current, { timeScale: 0, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
    }
  };

  const resumeJourney = () => {
    if (masterTweenRef.current) {
      gsap.to(masterTweenRef.current, { timeScale: 1, duration: 0.45, ease: 'power2.inOut', overwrite: 'auto' });
    }
  };

  const arcCategories = useMemo(() => {
    const FIXED_CATEGORIES = [
      { name: 'ITech', slug: 'itech', aliases: ['itech'] },
      { name: 'FinTech', slug: 'fintech', aliases: ['fintech'] },
      { name: 'HRTech', slug: 'hr-tech', aliases: ['hr-tech', 'hrtech'] },
      { name: 'MarTech', slug: 'martech', aliases: ['martech'] },
      { name: 'HealthTech', slug: 'healthtech', aliases: ['healthtech', 'healthcare'] },
      { name: 'EdTech', slug: 'edtech', aliases: ['edtech'] },
    ];
    const raw = (dynamicCategories || []).filter((c) => c && c.slug);

    return FIXED_CATEGORIES.map((item) => {
      const matched = raw.find((c) => item.aliases.includes(String(c.slug).toLowerCase()));
      return {
        name: item.name,
        slug: matched ? matched.slug : item.slug,
      };
    });
  }, [dynamicCategories]);

  const renderCategoryArcCard = (cat, idx) => {
    if (!cat) return null;
    const isFeatured = idx === 0;

    return (
      <Link
        key={cat.slug}
        to={`/category/${cat.slug}`}
        className={`tgs-cat3d-card tgs-cat3d-slot-${idx}${isFeatured ? ' is-featured' : ''}`}
      >
        <div className="tgs-cat3d-card-grid" aria-hidden="true" />
        <div className="tgs-cat3d-card-sheen" aria-hidden="true" />
        <div className="tgs-cat3d-icon-wrap">
          {renderCategoryNeonIcon(cat.slug)}
        </div>
        <h3 className="tgs-cat3d-name">{cat.name}</h3>
        <span className="tgs-cat3d-dash" aria-hidden="true" />
        <span className="tgs-cat3d-orbit-node" aria-hidden="true" />
      </Link>
    );
  };

  return (
    <section
      className={`tgs-showcase-wrapper${darkMode ? ' is-dark' : ''}`}
      aria-label="Latest Posts, Newsletter Subscription, and Browse by Category"
    >
      {/* Normalized responsive clip-path definition so cards/shadows cannot spill outside bottom curve */}
      <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <clipPath id="tgsSectionClip" clipPathUnits="objectBoundingBox">
            <path d={SECTION_CLIP_NORM_PATH} />
          </clipPath>
        </defs>
      </svg>

      {/* ── 1. Illuminated Latest Posts Composition (Straight Top + Curved Bottom) ── */}
      <div className="tgs-showcase-navy">
        <svg
          className="tgs-circular-backdrop"
          viewBox="0 0 1440 400"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="tgsCircularClip">
              <path d={BOTTOM_CURVE_SILHOUETTE_PATH} />
            </clipPath>

            <linearGradient id="tgsMidnightBase" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#030D24" />
              <stop offset="38%" stopColor="#061942" />
              <stop offset="72%" stopColor="#08245C" />
              <stop offset="100%" stopColor="#03102C" />
            </linearGradient>

            <radialGradient id="tgsHorizonRoyalGlow" cx="56%" cy="54%" r="56%">
              <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.46" />
              <stop offset="52%" stopColor="#0F3482" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#030D24" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="tgsTrailCyanCore" cx="24%" cy="58%" r="40%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.26" />
              <stop offset="55%" stopColor="#22D3EE" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#030D24" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="tgsLatestGoldHint" cx="84%" cy="28%" r="34%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.16" />
              <stop offset="48%" stopColor="#FDE68A" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#030D24" stopOpacity="0" />
            </radialGradient>

            <pattern id="tgsLatestTechDots" width="18" height="18" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="0.85" fill="#93C5FD" fillOpacity="0.16" />
              <circle cx="12" cy="12" r="0.7" fill="#FDE68A" fillOpacity="0.08" />
            </pattern>

            <linearGradient id="tgsLatestFlowLine" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
              <stop offset="30%" stopColor="#38BDF8" stopOpacity="0.28" />
              <stop offset="72%" stopColor="#7DD3FC" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="tgsCircularRimGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="28%" stopColor="#7DD3FC" stopOpacity="0.65" />
              <stop offset="54%" stopColor="#F7941D" stopOpacity="0.52" />
              <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
            </linearGradient>

            <filter id="tgsElectricSoftBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>

          <g clipPath="url(#tgsCircularClip)">
            <rect x="0" y="0" width="1440" height="400" fill="url(#tgsMidnightBase)" />
            <ellipse cx="780" cy="215" rx="680" ry="185" fill="url(#tgsHorizonRoyalGlow)" />
            <ellipse cx="320" cy="235" rx="460" ry="155" fill="url(#tgsTrailCyanCore)" />
            <ellipse cx="1180" cy="125" rx="420" ry="145" fill="url(#tgsLatestGoldHint)" />
            <rect x="0" y="0" width="1440" height="400" fill="url(#tgsLatestTechDots)" />

            {/* Subtle background technology flow lines matching Browse by Category */}
            <path
              d="M -20,108 C 310,66 650,140 1020,88 C 1220,60 1350,92 1460,76"
              fill="none"
              stroke="url(#tgsLatestFlowLine)"
              strokeWidth="1.2"
            />
            <path
              d="M -20,275 C 340,315 710,235 1080,292 C 1250,318 1365,274 1460,290"
              fill="none"
              stroke="url(#tgsLatestFlowLine)"
              strokeWidth="1.1"
            />
            <path
              d="M -20,342 C 390,312 820,368 1460,326"
              fill="none"
              stroke="rgba(247, 148, 29, 0.14)"
              strokeWidth="1"
            />

            {/* Soft royal-blue inner edge illumination along bottom curve (GPU-friendly layered strokes) */}
            <path
              d={BOTTOM_CURVE_RIM_PATH}
              fill="none"
              stroke="#1D63ED"
              strokeWidth="16"
              strokeOpacity="0.12"
            />
            <path
              d={BOTTOM_CURVE_RIM_PATH}
              fill="none"
              stroke="#1D63ED"
              strokeWidth="7"
              strokeOpacity="0.2"
            />
            {/* Refined luminous cyan + selective amber edge highlight */}
            <path
              d={BOTTOM_CURVE_RIM_PATH}
              fill="none"
              stroke="url(#tgsCircularRimGrad)"
              strokeWidth="1.8"
            />
          </g>
        </svg>

        <div className="tgs-showcase-container">
          <div className="tgs-latest-header">
            <div className="tgs-latest-title-group">
              <span className="tgs-latest-icon-badge" aria-hidden="true">
                <ReadOutlined />
              </span>
              <span className="tgs-latest-title-divider" aria-hidden="true" />
              <h2 className="tgs-latest-heading">Latest Posts</h2>
              <span className="tgs-latest-eyebrow-pill">NEW</span>
            </div>

            <Link to="/articles" className="tgs-latest-viewall">
              View All <ArrowRightOutlined style={{ fontSize: 11 }} />
            </Link>
          </div>
        </div>

        {/* GSAP Progressive Travelling Stage + Multi-Layer Flowing Blue Light Trails */}
        {loading && journeyPosts.length === 0 && (
          <div className="tgs-journey-stage" aria-hidden="true" />
        )}
        {journeyPosts.length > 0 && (
          <div
            ref={stageRef}
            className="tgs-journey-stage"
            onMouseEnter={pauseJourney}
            onMouseLeave={resumeJourney}
            onTouchStart={pauseJourney}
            onTouchEnd={resumeJourney}
            onTouchCancel={resumeJourney}
          >
            <svg
              className="tgs-light-trails"
              viewBox="0 0 1360 248"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="tgsTrailGradBright" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
                  <stop offset="10%" stopColor="#7DD3FC" stopOpacity="0.85" />
                  <stop offset="48%" stopColor="#E0F2FE" stopOpacity="0.95" />
                  <stop offset="86%" stopColor="#38BDF8" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="tgsTrailGradCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0" />
                  <stop offset="14%" stopColor="#22D3EE" stopOpacity="0.55" />
                  <stop offset="62%" stopColor="#38BDF8" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                </linearGradient>
                <filter id="tgsBlueTrailGlow" x="-10%" y="-30%" width="120%" height="160%">
                  <feGaussianBlur stdDeviation="3.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                <filter id="tgsOrbFlare" x="-100%" y="-100%" width="300%" height="300%">
                  <feGaussianBlur stdDeviation="3.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Background soft wide aura paths */}
              <path
                d="M -20,56 C 220,152 520,188 890,176 C 1120,168 1265,160 1380,152"
                fill="none"
                stroke="#0EA5E9"
                strokeWidth="7"
                strokeOpacity="0.16"
              />

              {/* Base crisp continuous curved pathways */}
              <path
                ref={(el) => {
                  trailPathRefs.current[0] = el;
                }}
                d="M -20,56 C 220,152 520,188 890,176 C 1120,168 1265,160 1380,152"
                fill="none"
                stroke="url(#tgsTrailGradCyan)"
                strokeWidth="1.6"
              />
              <path
                ref={(el) => {
                  trailPathRefs.current[1] = el;
                }}
                d="M -20,74 C 245,168 550,204 920,190 C 1140,180 1280,172 1380,164"
                fill="none"
                stroke="url(#tgsTrailGradCyan)"
                strokeWidth="1.25"
              />
              <path
                ref={(el) => {
                  trailPathRefs.current[2] = el;
                }}
                d="M -20,40 C 205,134 500,170 860,158 C 1100,150 1255,142 1380,136"
                fill="none"
                stroke="url(#tgsTrailGradCyan)"
                strokeWidth="1.15"
              />
              <path
                d="M -20,92 C 265,184 580,218 950,204 C 1160,194 1295,186 1380,178"
                fill="none"
                stroke="url(#tgsTrailGradCyan)"
                strokeWidth="0.9"
                strokeOpacity="0.65"
              />

              {/* Flowing sharp foreground luminous highlights */}
              <path
                d="M -20,56 C 220,152 520,188 890,176 C 1120,168 1265,160 1380,152"
                fill="none"
                stroke="url(#tgsTrailGradBright)"
                strokeWidth="2.2"
                strokeLinecap="round"
                className="tgs-trail-stream"
              />
              <path
                d="M -20,74 C 245,168 550,204 920,190 C 1140,180 1280,172 1380,164"
                fill="none"
                stroke="url(#tgsTrailGradBright)"
                strokeWidth="1.6"
                strokeLinecap="round"
                className="tgs-trail-stream--delayed"
              />
              <path
                d="M -20,40 C 205,134 500,170 860,158 C 1100,150 1255,142 1380,136"
                fill="none"
                stroke="url(#tgsTrailGradBright)"
                strokeWidth="1.4"
                strokeLinecap="round"
                className="tgs-trail-stream--fast"
              />

              {/* Bright luminous data nodes travelling smoothly along pathways */}
              {LUMINOUS_NODES.map((node, idx) => (
                <g
                  key={idx}
                  ref={(el) => {
                    orbGroupRefs.current[idx] = el;
                  }}
                >
                  <circle r={node.halo * 1.5} fill="#38BDF8" opacity="0.16" />
                  <circle r={node.halo} fill="#7DD3FC" opacity="0.34" />
                  <circle r={node.radius} fill="#F0F9FF" />
                </g>
              ))}
            </svg>

            {/* Progressive Travelling Image-First Editorial Cards */}
            {journeyPosts.map((article, idx) => {
              const targetRoute = resolveContentRoute(article);
              const href = targetRoute?.url || '#';
              const fallbackSrc = FALLBACK_COVERS[idx % FALLBACK_COVERS.length];
              const initialSrc = getCardImageSrc(article, idx);
              const badgeLabel = article.content_type_name || article.category_name;
              const readTimeLabel = `${article.reading_time || 5} min read`;

              return (
                <div
                  key={`${article.id || idx}-${idx}`}
                  ref={(el) => {
                    slotRefs.current[idx] = el;
                  }}
                  className="tgs-journey-slot"
                >
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tgs-editorial-card"
                    onFocus={pauseJourney}
                    onBlur={resumeJourney}
                  >
                    <img
                      src={initialSrc}
                      alt={article.title}
                      loading="lazy"
                      decoding="async"
                      className="tgs-editorial-bg-img"
                      onError={(e) => {
                        if (e.currentTarget.dataset.fallbackApplied) return;
                        e.currentTarget.dataset.fallbackApplied = 'true';
                        e.currentTarget.src = fallbackSrc;
                      }}
                      onLoad={(e) => {
                        if (
                          !e.currentTarget.dataset.fallbackApplied &&
                          e.currentTarget.naturalWidth <= 1 &&
                          e.currentTarget.naturalHeight <= 1
                        ) {
                          e.currentTarget.dataset.fallbackApplied = 'true';
                          e.currentTarget.src = fallbackSrc;
                        }
                      }}
                    />
                    <div className="tgs-editorial-scrim" aria-hidden="true" />
                    <div className="tgs-editorial-overlay">
                      <div className="tgs-editorial-top-row">
                        {badgeLabel && (
                          <span className="tgs-editorial-cat">
                            {badgeLabel}
                          </span>
                        )}
                      </div>

                      <div className="tgs-editorial-bottom-group">
                        <h3 className="tgs-editorial-title">{article.title}</h3>
                        {article.short_description && (
                          <p className="tgs-editorial-excerpt">
                            {article.short_description}
                          </p>
                        )}
                        <span className="tgs-editorial-readtime">
                          <ClockCircleOutlined style={{ fontSize: 10.5 }} />
                          <span>{readTimeLabel}</span>
                        </span>
                      </div>
                    </div>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── 2 & 3. Continuous Light Canvas: CTA Transition + Browse by Category ─── */}
      <div className="tgs-showcase-white">
        {/* Continuous decorative ambient icy-blue backdrop spanning from Latest Posts curve to page surface */}
        <svg
          className="tgs-cat-light-backdrop"
          viewBox="0 0 1440 760"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="tgsCatWaveFill" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#DCE8FF" stopOpacity="0.46" />
              <stop offset="50%" stopColor="#EBF2FF" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#DCE8FF" stopOpacity="0.46" />
            </linearGradient>
            <linearGradient id="tgsCatWaveFadeBottom" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0" />
              <stop offset="68%" stopColor="#F8FAFC" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#F8FAFC" stopOpacity="1" />
            </linearGradient>
            <radialGradient id="tgsCatEdgeCircleL" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#BFDBFE" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F4F8FF" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="tgsCatEdgeCircleR" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#F4F8FF" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle abstract edge circular shapes */}
          <circle cx="52" cy="365" r="145" fill="url(#tgsCatEdgeCircleL)" />
          <circle cx="52" cy="365" r="112" fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1" />
          <circle cx="1392" cy="440" r="175" fill="url(#tgsCatEdgeCircleR)" />
          <circle cx="1392" cy="440" r="134" fill="none" stroke="#FFFFFF" strokeOpacity="0.56" strokeWidth="1" />

          {/* Extremely low-opacity technology hairline paths */}
          <path
            d="M -20,255 C 320,216 680,288 1080,236 C 1260,212 1370,238 1460,224"
            fill="none"
            stroke="#93C5FD"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <path
            d="M -20,475 C 360,512 720,440 1100,492 C 1270,516 1375,482 1460,494"
            fill="none"
            stroke="#93C5FD"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Flowing curved wave pattern smoothly melting into --color-bg-alt (#F8FAFC) */}
          <path
            d="M 0,585 C 310,536 690,636 1080,588 C 1265,564 1370,586 1440,572 L 1440,760 L 0,760 Z"
            fill="url(#tgsCatWaveFill)"
          />
          <path
            d="M -10,585 C 310,536 690,636 1080,588 C 1265,564 1370,586 1450,572"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="1.6"
          />
          <path
            d="M -10,625 C 360,672 760,576 1160,634 C 1300,654 1385,638 1450,628"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1.2"
          />
          <rect x="0" y="620" width="1440" height="140" fill="url(#tgsCatWaveFadeBottom)" />
        </svg>

        <div className="tgs-cta-anchor-row">
          <div className="tgs-cta-panel-wrap">
            <div className="tgs-cta-panel">
              <svg
                className="tgs-cta-panel-bg"
                viewBox="0 0 1060 220"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id="tgsCtaBgClip">
                    <path d={CTA_SILHOUETTE_PATH} />
                  </clipPath>
                  <linearGradient id="tgsCtaNavyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#051332" />
                    <stop offset="45%" stopColor="#081E4C" />
                    <stop offset="100%" stopColor="#040D22" />
                  </linearGradient>
                  <radialGradient id="tgsCtaBlueAtmos" cx="28%" cy="32%" r="45%">
                    <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.34" />
                    <stop offset="55%" stopColor="#0E3A8A" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#040D22" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="tgsCtaCyanAtmos" cx="68%" cy="40%" r="38%">
                    <stop offset="0%" stopColor="#0284C7" stopOpacity="0.22" />
                    <stop offset="60%" stopColor="#0369A1" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#040D22" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="tgsCtaAmberLeft" cx="18%" cy="76%" r="34%">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.14" />
                    <stop offset="55%" stopColor="#F7941D" stopOpacity="0.05" />
                    <stop offset="100%" stopColor="#040D22" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="tgsCtaAmberTop" cx="44%" cy="14%" r="28%">
                    <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.1" />
                    <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.03" />
                    <stop offset="100%" stopColor="#040D22" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="tgsCtaAmberRight" cx="84%" cy="56%" r="28%">
                    <stop offset="0%" stopColor="#F7941D" stopOpacity="0.12" />
                    <stop offset="60%" stopColor="#D97706" stopOpacity="0.04" />
                    <stop offset="100%" stopColor="#040D22" stopOpacity="0" />
                  </radialGradient>
                  <pattern id="tgsCtaTechDots" width="16" height="16" patternUnits="userSpaceOnUse">
                    <circle cx="3" cy="3" r="0.75" fill="#93C5FD" fillOpacity="0.13" />
                    <circle cx="11" cy="11" r="0.55" fill="#FDE68A" fillOpacity="0.07" />
                  </pattern>
                  <linearGradient id="tgsCtaOrangeEdge" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#F7941D" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#FFA940" stopOpacity="1" />
                    <stop offset="85%" stopColor="#F7941D" stopOpacity="0.72" />
                    <stop offset="100%" stopColor="#F7941D" stopOpacity="0.92" />
                  </linearGradient>
                  <linearGradient id="tgsCtaWhiteEdge" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#FFFFFF" stopOpacity="1" />
                    <stop offset="85%" stopColor="#F8FAFC" stopOpacity="0.78" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
                  </linearGradient>
                  <filter id="tgsOrangeArcGlow" x="-4%" y="-20%" width="108%" height="140%">
                    <feGaussianBlur stdDeviation="2.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="tgsWhiteArcGlow" x="-4%" y="-20%" width="108%" height="140%">
                    <feGaussianBlur stdDeviation="2.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <g className="tgs-cta-bg-layer" clipPath="url(#tgsCtaBgClip)">
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaNavyGrad)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaBlueAtmos)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaCyanAtmos)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaAmberLeft)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaAmberTop)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaAmberRight)" />
                  <rect x="0" y="0" width="1060" height="220" fill="url(#tgsCtaTechDots)" />
                  {/* Subtle scattered low-opacity illuminated particles */}
                  <g aria-hidden="true">
                    <circle cx="148" cy="142" r="1.1" fill="#BAE6FD" fillOpacity="0.34" />
                    <circle cx="196" cy="84" r="0.9" fill="#FDE68A" fillOpacity="0.28" />
                    <circle cx="242" cy="168" r="1.2" fill="#7DD3FC" fillOpacity="0.25" />
                    <circle cx="298" cy="48" r="1" fill="#FCD34D" fillOpacity="0.24" />
                    <circle cx="354" cy="134" r="0.8" fill="#BAE6FD" fillOpacity="0.22" />
                    <circle cx="418" cy="36" r="1.2" fill="#93C5FD" fillOpacity="0.32" />
                    <circle cx="472" cy="178" r="1" fill="#FDE68A" fillOpacity="0.26" />
                    <circle cx="534" cy="68" r="0.9" fill="#7DD3FC" fillOpacity="0.28" />
                    <circle cx="586" cy="154" r="1.3" fill="#BAE6FD" fillOpacity="0.24" />
                    <circle cx="648" cy="44" r="0.9" fill="#FCD34D" fillOpacity="0.26" />
                    <circle cx="712" cy="174" r="1.1" fill="#93C5FD" fillOpacity="0.3" />
                    <circle cx="768" cy="52" r="1" fill="#BAE6FD" fillOpacity="0.25" />
                    <circle cx="824" cy="146" r="1.2" fill="#FDE68A" fillOpacity="0.32" />
                    <circle cx="888" cy="40" r="0.9" fill="#7DD3FC" fillOpacity="0.28" />
                    <circle cx="942" cy="118" r="1.1" fill="#FCD34D" fillOpacity="0.26" />
                    <circle cx="984" cy="64" r="1" fill="#BAE6FD" fillOpacity="0.3" />
                  </g>
                </g>
                {/* Selective glowing white SVG stroke on the lower-to-right curved boundary (matching upward orange stroke) */}
                <path
                  d={CTA_LOWER_WHITE_ARC}
                  fill="none"
                  stroke="url(#tgsCtaWhiteEdge)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#tgsWhiteArcGlow)"
                />
                {/* Selective glowing orange SVG stroke on the upper-left-to-top curved boundary */}
                <path
                  d={CTA_UPPER_ORANGE_ARC}
                  fill="none"
                  stroke="url(#tgsCtaOrangeEdge)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#tgsOrangeArcGlow)"
                />
              </svg>

              <div className="tgs-cta-panel-grid">
                <div className="tgs-cta-copy">
                  <div className="tgs-cta-eyebrow">
                    <span>Stay Ahead of the Curve</span>
                    <span className="tgs-cta-eyebrow-line" aria-hidden="true" />
                  </div>
                  <h2 className="tgs-cta-heading">Get the Latest Tech Insights</h2>
                  <p className="tgs-cta-desc">
                    Join 50,000+ tech professionals. Weekly digest of AI, cloud, cybersecurity &amp; more.
                  </p>
                </div>

                <div className="tgs-cta-form-slot">
                  {newsletterForm}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Editorial Grid sitting on soft Sky-Periwinkle (#DCEBFF) with bottom wave to Expert Interviews */}
        <div className="tgs-cat-section" ref={catSectionRef}>
          <svg
            className="tgs-cat-wave-svg"
            viewBox="0 0 1440 540"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M -20,120 C 360,68 740,158 1120,96 C 1280,70 1380,82 1460,66 L 1460,0 L -20,0 Z"
              fill="#FFFFFF"
              fillOpacity="0.34"
            />
            <path
              d="M 0,496 C 380,452 960,528 1440,478 L 1440,540 L 0,540 Z"
              fill={darkMode ? '#0f172a' : '#FAF2E8'}
            />
          </svg>
          <div className="tgs-cat-inner">
            <div className="tgs-cat3d-header">
              <span className="tgs-cat3d-top-bar" aria-hidden="true" />
              <h2 className="tgs-cat3d-heading">
                Browse by <span className="tgs-cat3d-heading-accent">Category</span>
              </h2>
              <p className="tgs-cat3d-subtitle">
                Explore in-depth articles, analysis and insights across key technology domains.
              </p>
            </div>

            {arcCategories.length > 0 && (
              <div className="tgs-cat3d-stage">
                {/* Ambient stage floor glow & concentric orbital light rings */}
                <div className="tgs-cat3d-floor-glow" aria-hidden="true" />

                <svg
                  className="tgs-cat3d-rings-svg"
                  viewBox="0 0 1200 290"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="tgsRingOuterCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.85" />
                      <stop offset="18%" stopColor="#38BDF8" stopOpacity="0.9" />
                      <stop offset="50%" stopColor="#E0F2FE" stopOpacity="0.95" />
                      <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.85" />
                      <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.35" />
                    </linearGradient>
                    <linearGradient id="tgsRingInnerGold" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                      <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.92" />
                      <stop offset="58%" stopColor="#F7941D" stopOpacity="0.95" />
                      <stop offset="85%" stopColor="#FBBF24" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.4" />
                    </linearGradient>
                    <filter id="tgsRingGlow" x="-10%" y="-20%" width="120%" height="140%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <ellipse
                    cx="600"
                    cy="152"
                    rx="530"
                    ry="108"
                    fill="none"
                    stroke="url(#tgsRingOuterCyan)"
                    strokeWidth="2.4"
                    filter="url(#tgsRingGlow)"
                  />
                  <ellipse
                    cx="600"
                    cy="152"
                    rx="500"
                    ry="96"
                    fill="none"
                    stroke="rgba(56, 189, 248, 0.3)"
                    strokeWidth="1.2"
                  />
                  <ellipse
                    cx="600"
                    cy="176"
                    rx="330"
                    ry="64"
                    fill="none"
                    stroke="url(#tgsRingInnerGold)"
                    strokeWidth="2.8"
                    filter="url(#tgsRingGlow)"
                  />
                </svg>

                {/* Semicircular 3D Curved Cards */}
                <div className="tgs-cat3d-arc">
                  {arcCategories.map((cat, idx) => renderCategoryArcCard(cat, idx))}
                </div>

                {/* Central 3D Glowing Processor Chip Core */}
                <div className="tgs-cat3d-chip-anchor" aria-hidden="true">
                  <div className="tgs-cat3d-chip-halo" />
                  <img
                    src="/browse_image.png"
                    alt=""
                    className="tgs-cat3d-chip-img"
                    loading="lazy"
                  />
                </div>
              </div>
            )}

            <div className="tgs-cat3d-footer">
              <Link to="/articles" className="tgs-cat3d-viewall-btn">
                <span>View All Categories</span>
                <span className="tgs-cat3d-viewall-circle" aria-hidden="true">
                  <ArrowRightOutlined />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeShowcaseSection;
