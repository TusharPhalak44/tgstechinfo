import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AudioOutlined,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  EyeOutlined,
  PlayCircleOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import { resolveContentRoute } from '../../lib/contentRoute';
import { formatContentPublishDate } from '../../utils/dateHelper';
import { formatViewsToM } from '../../utils/numberHelper';
import './ExpertInterviewsSection.css';

const AUTO_SCROLL_INTERVAL_MS = 4200;

const FALLBACK_IMAGES = [
  '/images/hero/hero_ai.jpg',
  '/images/hero/hero_cloud.jpg',
  '/images/hero/hero_data.jpg',
  '/images/hero/hero_cybersecurity.jpg',
];

const getFallbackImage = (item, idx = 0) => {
  const cat = String(item?.category_slug || item?.category_name || '').toLowerCase();
  if (cat.includes('health')) return '/images/hero/hero_data.jpg';
  if (cat.includes('cyber') || cat.includes('security')) return '/images/hero/hero_cybersecurity.jpg';
  if (cat.includes('cloud')) return '/images/hero/hero_cloud.jpg';
  return FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
};

const handleImgError = (fallbackSrc) => (e) => {
  if (e.currentTarget.dataset.fallbackApplied) return;
  e.currentTarget.dataset.fallbackApplied = 'true';
  e.currentTarget.src = fallbackSrc;
};

const handleImgLoad = (fallbackSrc) => (e) => {
  if (
    !e.currentTarget.dataset.fallbackApplied &&
    e.currentTarget.naturalWidth <= 1 &&
    e.currentTarget.naturalHeight <= 1
  ) {
    e.currentTarget.dataset.fallbackApplied = 'true';
    e.currentTarget.src = fallbackSrc;
  }
};

const cleanText = (text) => {
  if (!text) return '';
  return String(text).replace(/^\s*[-•]\s+/, '').trim();
};

const ExpertInterviewsSection = ({ interviews = [], onImgClick, darkMode = false }) => {
  const sectionRef = useRef(null);
  const items = Array.isArray(interviews) ? interviews : [];
  const total = items.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '120px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (activeIndex >= total && total > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  useEffect(() => {
    if (total <= 1 || isPaused || !inView) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [total, isPaused, inView]);

  if (total === 0) return null;

  const currentHero = items[activeIndex % total];
  const heroRoute = resolveContentRoute(currentHero);
  const heroDate = formatContentPublishDate(currentHero);
  const heroExcerpt = cleanText(currentHero.short_description);

  const sideCount = Math.min(3, Math.max(0, total - 1));
  const sideItems = Array.from({ length: sideCount }, (_, offset) => ({
    item: items[(activeIndex + 1 + offset) % total],
    offset,
  }));

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      ref={sectionRef}
      className={`tgs-interviews-section${darkMode ? ' is-dark' : ''}`}
      aria-label="Expert Interviews"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsPaused(false);
        }
      }}
    >
      <svg
        className="tgs-interviews-bg-svg"
        viewBox="0 0 1440 620"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M -20,160 C 320,90 760,210 1180,120 C 1320,92 1400,104 1460,88"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeOpacity="0.82"
        />
        <path
          d="M -20,515 C 340,460 880,555 1460,485"
          fill="none"
          stroke="#FDBA74"
          strokeWidth="1.8"
          strokeOpacity="0.45"
        />
        <path
          d="M 0,578 C 400,536 1020,606 1440,564 L 1440,620 L 0,620 Z"
          fill={darkMode ? '#0f172a' : '#CFE0FE'}
        />
      </svg>

      <div className="tgs-interviews-inner">
        {/* Horizontal Editorial Header Bar */}
        <div className="tgs-interviews-header">
          <div className="tgs-interviews-header-left">
            <div className="tgs-interviews-title-group">
              <span className="tgs-interviews-accent-bar" aria-hidden="true" />
              <AudioOutlined className="tgs-interviews-mic-icon" aria-hidden="true" />
              <h2 className="tgs-interviews-heading">
                Expert{' '}
                <span className="tgs-interviews-heading-highlight">
                  Interviews
                </span>
              </h2>
            </div>

            <p className="tgs-interviews-subtitle">
              In-depth conversations with industry leaders, technology experts, and decision-makers.
            </p>
          </div>

          <Link to="/interviews" className="tgs-interviews-viewall">
            <span>View all</span>
            <ArrowRightOutlined className="tgs-interviews-viewall-arrow" />
          </Link>
        </div>

        {/* Asymmetrical Editorial Showcase + Auto-Scrolling Spotlight */}
        <div className="tgs-interviews-stage">
          {/* Left Featured Spotlight Card + Floating Detail Overlay */}
          <div
            key={`hero-${currentHero.id || activeIndex}`}
            className="tgs-interview-hero-wrap"
          >
            <a
              href={heroRoute?.url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="tgs-interview-hero-link"
            >
              <div
                className="tgs-interview-hero-media"
                onClick={(e) => {
                  if (onImgClick && currentHero.banner_image && e.target.closest('.tgs-interview-zoom-trigger')) {
                    e.preventDefault();
                    e.stopPropagation();
                    onImgClick(`/uploads/${currentHero.banner_image}`, currentHero.title);
                  }
                }}
              >
                {currentHero.banner_image ? (
                  <img
                    src={`/uploads/${currentHero.banner_image}`}
                    alt={currentHero.title}
                    loading="lazy"
                    decoding="async"
                    className="tgs-interview-hero-img"
                    onError={handleImgError(getFallbackImage(currentHero, activeIndex))}
                    onLoad={handleImgLoad(getFallbackImage(currentHero, activeIndex))}
                  />
                ) : (
                  <div className="tgs-interview-hero-fallback">
                    <ReadOutlined />
                  </div>
                )}

                <div className="tgs-interview-hero-scrim" aria-hidden="true" />

                <span className="tgs-interview-hero-badge">
                  {(currentHero.category_name || currentHero.content_type_name || 'INTERVIEW').toUpperCase()}
                </span>

                <span className="tgs-interview-play-btn" aria-hidden="true">
                  <PlayCircleOutlined />
                </span>
              </div>

              <div className="tgs-interview-hero-card">
                <h3 className="tgs-interview-hero-title">{currentHero.title}</h3>
                {heroExcerpt && (
                  <p className="tgs-interview-hero-desc">{heroExcerpt}</p>
                )}
                <div className="tgs-interview-meta">
                  {heroDate && (
                    <span className="tgs-interview-meta-item">
                      <CalendarOutlined className="tgs-interview-meta-icon" />
                      <span>{heroDate}</span>
                    </span>
                  )}
                  <span className="tgs-interview-meta-item">
                    <EyeOutlined />
                    <span>{formatViewsToM(currentHero.view_count)}</span>
                  </span>
                </div>
              </div>
            </a>
          </div>

          {/* Right 2-Column Queue of Compact Horizontal Cards */}
          {sideItems.length > 0 && (
            <div className="tgs-interviews-side-grid">
              {sideItems.map(({ item, offset }) => {
                const route = resolveContentRoute(item);
                const dateText = formatContentPublishDate(item);
                const excerpt = cleanText(item.short_description);

                return (
                  <a
                    key={`side-${item.id || offset}-${activeIndex}`}
                    href={route?.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tgs-interview-side-card"
                    style={{ '--slide-delay': `${offset * 70}ms` }}
                  >
                    <div className="tgs-interview-side-main">
                      <div className="tgs-interview-side-thumb">
                        {item.banner_image ? (
                          <img
                            src={`/uploads/${item.banner_image}`}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="tgs-interview-side-img"
                            onError={handleImgError(getFallbackImage(item, activeIndex + 1 + offset))}
                            onLoad={handleImgLoad(getFallbackImage(item, activeIndex + 1 + offset))}
                          />
                        ) : (
                          <div className="tgs-interview-side-fallback">
                            <ReadOutlined />
                          </div>
                        )}
                      </div>

                      <div className="tgs-interview-side-content">
                        <span className="tgs-interview-side-cat">
                          {(item.category_name || item.content_type_name || 'INTERVIEW').toUpperCase()}
                        </span>
                        <h4 className="tgs-interview-side-title">{item.title}</h4>
                        {excerpt && (
                          <p className="tgs-interview-side-desc">{excerpt}</p>
                        )}
                      </div>
                    </div>

                    <div className="tgs-interview-side-foot">
                      {dateText ? (
                        <span className="tgs-interview-meta-item">
                          <CalendarOutlined className="tgs-interview-meta-icon" />
                          <span>{dateText}</span>
                        </span>
                      ) : (
                        <span />
                      )}
                      <span className="tgs-interview-meta-item">
                        <EyeOutlined />
                        <span>{formatViewsToM(item.view_count)}</span>
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Carousel Navigation & Auto-Scroll Indicator Dots */}
        {total > 1 && (
          <div className="tgs-interviews-controls">
            <button
              type="button"
              className="tgs-interviews-nav-btn"
              onClick={handlePrev}
              aria-label="Previous interview"
            >
              <ArrowLeftOutlined />
            </button>

            <div className="tgs-interviews-dots" role="tablist" aria-label="Interview slides">
              {items.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show interview ${idx + 1}: ${item.title}`}
                    className={`tgs-interviews-dot${isActive ? ' is-active' : ''}`}
                    onClick={() => setActiveIndex(idx)}
                  />
                );
              })}
            </div>

            <button
              type="button"
              className="tgs-interviews-nav-btn"
              onClick={handleNext}
              aria-label="Next interview"
            >
              <ArrowRightOutlined />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default ExpertInterviewsSection;
