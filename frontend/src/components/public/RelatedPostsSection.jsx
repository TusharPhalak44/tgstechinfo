import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import { resolveContentRoute } from '../../lib/contentRoute';
import { formatContentPublishDate } from '../../utils/dateHelper';
import './RelatedPostsSection.css';

const FALLBACK_IMAGES = [
  '/images/hero/hero_ai.jpg',
  '/images/hero/hero_data.jpg',
  '/images/hero/hero_cybersecurity.jpg',
  '/images/hero/hero_cloud.jpg',
];

const getFallbackImage = (item, idx = 0) => {
  const cat = String(item?.category_slug || item?.category_name || '').toLowerCase();
  if (cat.includes('cyber') || cat.includes('security')) return '/images/hero/hero_cybersecurity.jpg';
  if (cat.includes('health') || cat.includes('data')) return '/images/hero/hero_data.jpg';
  if (cat.includes('cloud')) return '/images/hero/hero_cloud.jpg';
  if (cat.includes('ai') || cat.includes('hr')) return '/images/hero/hero_ai.jpg';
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

const useReveal = () => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return [ref, visible];
};

const RelatedPostsSection = ({ items = [], darkMode = false }) => {
  const [ref, visible] = useReveal();
  const [startIndex, setStartIndex] = useState(0);

  const list = Array.isArray(items) ? items : [];
  const total = list.length;

  useEffect(() => {
    if (startIndex >= total && total > 0) {
      setStartIndex(0);
    }
  }, [startIndex, total]);

  if (total === 0) return null;

  const visibleCount = Math.min(3, total);
  const visibleItems = Array.from({ length: visibleCount }, (_, i) => ({
    item: list[(startIndex + i) % total],
    slotIdx: i,
  }));

  const handlePrev = () => {
    if (total <= 1) return;
    setStartIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    if (total <= 1) return;
    setStartIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      ref={ref}
      className={`tgs-related-section${darkMode ? ' is-dark' : ''}${visible ? ' is-visible' : ''}`}
      aria-label="Related Posts"
    >
      {/* Subtle Light Flowing Wave Backdrop */}
      <svg
        className="tgs-related-bg-svg"
        viewBox="0 0 1440 540"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tgsRelBottomWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.58" />
            <stop offset="50%" stopColor="#FCE9D2" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.62" />
          </linearGradient>
        </defs>

        {/* Subtle warm-white flowing contours on #F8EFE4 with smooth wave into Case Studies (#DCEBFF) */}
        <path
          d="M 0,435 C 320,390 660,505 1040,460 C 1220,440 1350,455 1440,430 L 1440,540 L 0,540 Z"
          fill="url(#tgsRelBottomWave)"
        />
        <path
          d="M -20,76 C 340,34 720,126 1140,68 C 1290,46 1380,60 1460,44"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeOpacity="0.88"
        />
        <path
          d="M -20,468 C 360,510 740,422 1140,478 C 1280,496 1380,470 1460,448"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeOpacity="0.92"
        />
        <path
          d="M 0,506 C 420,476 980,524 1440,490 L 1440,540 L 0,540 Z"
          fill={darkMode ? '#0f172a' : '#DCEBFF'}
        />
      </svg>

      <div className="tgs-related-inner">
        {/* Top Header + Navigation Arrows */}
        <div className="tgs-related-header">
          <div className="tgs-related-header-left">
            <div className="tgs-related-eyebrow-row">
              <span className="tgs-related-eyebrow">TRENDING</span>
              <span className="tgs-related-eyebrow-line" aria-hidden="true" />
            </div>

            <div className="tgs-related-title-row">
              <div className="tgs-related-heading-wrap">
                <h2 className="tgs-related-heading">
                  Related <span className="tgs-related-heading-accent">Posts</span>
                </h2>
                <span className="tgs-related-underline" aria-hidden="true" />
              </div>

              <span className="tgs-related-vsep" aria-hidden="true" />

              <p className="tgs-related-subtitle">
                Expand your knowledge with these hand-picked posts.
              </p>
            </div>
          </div>

          <div className="tgs-related-nav">
            <button
              type="button"
              className="tgs-related-nav-btn is-prev"
              onClick={handlePrev}
              aria-label="Previous related posts"
            >
              <ArrowLeftOutlined />
            </button>
            <button
              type="button"
              className="tgs-related-nav-btn is-next"
              onClick={handleNext}
              aria-label="Next related posts"
            >
              <ArrowRightOutlined />
            </button>
          </div>
        </div>

        {/* 3 Circular Medallion Posts with Connecting Curved Orange Arcs */}
        <div className="tgs-related-stage">
          {/* Desktop Curved Bridges Connecting Circle 1->2 and Circle 2->3 */}
          {visibleItems.length >= 2 && (
            <svg
              className="tgs-related-connectors"
              viewBox="0 0 1200 260"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="tgsRelBridgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#FFB347" stopOpacity="0.28" />
                  <stop offset="50%" stopColor="#FF7900" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#FFB347" stopOpacity="0.28" />
                </linearGradient>
              </defs>

              <path
                d="M 280,152 Q 400,118 520,152"
                fill="none"
                stroke="url(#tgsRelBridgeGrad)"
                strokeWidth="2.4"
              />
              <circle cx="400" cy="135" r="14" fill="#FF7900" fillOpacity="0.14" />
              <circle cx="400" cy="135" r="6" fill="#FF7900" stroke="#FFFFFF" strokeWidth="1.5" />

              {visibleItems.length >= 3 && (
                <>
                  <path
                    d="M 680,152 Q 800,118 920,152"
                    fill="none"
                    stroke="url(#tgsRelBridgeGrad)"
                    strokeWidth="2.4"
                  />
                  <circle cx="800" cy="135" r="14" fill="#FF7900" fillOpacity="0.14" />
                  <circle cx="800" cy="135" r="6" fill="#FF7900" stroke="#FFFFFF" strokeWidth="1.5" />
                </>
              )}
            </svg>
          )}

          <div className="tgs-related-grid">
            {visibleItems.map(({ item, slotIdx }) => {
              const targetRoute = resolveContentRoute(item);
              const publishDate = formatContentPublishDate(item);
              const fallbackSrc = getFallbackImage(item, startIndex + slotIdx);

              return (
                <a
                  key={`${item.id || slotIdx}-${startIndex}`}
                  href={targetRoute?.url || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`tgs-related-card is-slot-${slotIdx}`}
                  style={{ '--reveal-delay': `${slotIdx * 80}ms` }}
                >
                  {/* Circular Medallion Photo Frame with Partial Orange Halo */}
                  <div className="tgs-related-circle-outer">
                    <div className="tgs-related-circle-inner">
                      {item.banner_image ? (
                        <img
                          src={`/uploads/${item.banner_image}`}
                          alt={item.title}
                          loading="lazy"
                          decoding="async"
                          className="tgs-related-circle-img"
                          onError={handleImgError(fallbackSrc)}
                          onLoad={handleImgLoad(fallbackSrc)}
                        />
                      ) : (
                        <div className="tgs-related-circle-fallback">
                          <ReadOutlined />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Clean Editorial Content Below Circle */}
                  <div className="tgs-related-meta-row">
                    {publishDate && (
                      <span className="tgs-related-date">
                        <CalendarOutlined className="tgs-related-date-icon" />
                        <span>{publishDate}</span>
                      </span>
                    )}
                    {item.category_name && (
                      <span className="tgs-related-cat-pill">
                        {item.category_name}
                      </span>
                    )}
                  </div>

                  <div className="tgs-related-title-block">
                    <span className="tgs-related-title-bar" aria-hidden="true" />
                    <h3 className="tgs-related-card-title">{item.title}</h3>
                  </div>

                  <span className="tgs-related-readmore">
                    <span>Read More</span>
                    <ArrowRightOutlined className="tgs-related-readmore-arrow" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default RelatedPostsSection;
