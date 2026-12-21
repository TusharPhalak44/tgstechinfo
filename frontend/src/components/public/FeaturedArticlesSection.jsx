import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  ReadOutlined,
} from '@ant-design/icons';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { resolveContentRoute } from '../../lib/contentRoute';
import './FeaturedArticlesSection.css';

gsap.registerPlugin(ScrollTrigger);

const FALLBACK_IMAGES = [
  '/images/hero/hero_ai.jpg',
  '/images/hero/hero_cybersecurity.jpg',
];

const API_CHUNK_SIZE = 20;

const cleanExcerpt = (text) => {
  if (!text) return '';
  return String(text).replace(/^\s*[-•]\s+/, '').trim();
};

const FeaturedArticlesSection = ({ articles = [], darkMode = false }) => {
  const sectionRef = useRef(null);
  const bookStageRef = useRef(null);
  const turningLeafRef = useRef(null);
  const isFlippingRef = useRef(false);

  // Pointer drag state for flipping pages with the mouse
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastDx: 0,
    moved: false,
    suppressClick: false,
  });

  // Maintain indexed cache of published articles using the existing public content endpoint
  const [articleMap, setArticleMap] = useState(() => {
    const initial = {};
    (articles || []).forEach((item, idx) => {
      if (item) initial[idx] = item;
    });
    return initial;
  });
  const [totalArticles, setTotalArticles] = useState(() => (articles || []).length);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [flipState, setFlipState] = useState(null);
  const [loadingPage, setLoadingPage] = useState(false);

  const articleMapRef = useRef(articleMap);
  articleMapRef.current = articleMap;
  const hasPreloadedRef = useRef(false);

  // Sync initial prop updates from Home.jsx
  useEffect(() => {
    if (!articles || articles.length === 0) return;
    setArticleMap((prev) => {
      const next = { ...prev };
      articles.forEach((item, idx) => {
        if (item) next[idx] = item;
      });
      return next;
    });
    setTotalArticles((prev) => Math.max(prev, articles.length));
  }, [articles]);

  // Preload total article count & next batch from existing /api/public/content endpoint
  useEffect(() => {
    if (hasPreloadedRef.current) return undefined;
    hasPreloadedRef.current = true;
    let cancelled = false;
    const initialOffset = (articles || []).length;

    axios
      .get('/api/public/content', {
        params: {
          status: 'published',
          content_type: 'article',
          limit: API_CHUNK_SIZE,
          offset: initialOffset,
        },
      })
      .then((res) => {
        if (cancelled) return;
        const rows = res.data?.data || [];
        const total = Number(res.data?.total);
        if (rows.length > 0) {
          setArticleMap((prev) => {
            const next = { ...prev };
            rows.forEach((item, idx) => {
              if (item) next[initialOffset + idx] = item;
            });
            return next;
          });
        }
        if (!Number.isNaN(total) && total > 0) {
          setTotalArticles(total);
        }
      })
      .catch(() => {
        // Keep initial articles gracefully if background preload fails
      });

    return () => {
      cancelled = true;
    };
  }, [articles]);

  // Ensure a target spread's articles are loaded from the backend/database
  const ensureSpreadLoaded = useCallback(async (targetSpread, knownTotal) => {
    const startIdx = targetSpread * 2;
    const endIdx = Math.min(knownTotal - 1, startIdx + 1);
    const cache = articleMapRef.current;

    if (cache[startIdx] && (endIdx < startIdx + 1 || cache[endIdx])) {
      return cache;
    }

    const fetchOffset = Math.max(0, startIdx - (startIdx % API_CHUNK_SIZE));
    setLoadingPage(true);
    try {
      const res = await axios.get('/api/public/content', {
        params: {
          status: 'published',
          content_type: 'article',
          limit: API_CHUNK_SIZE,
          offset: fetchOffset,
        },
      });
      const rows = res.data?.data || [];
      const total = Number(res.data?.total);
      const updated = { ...articleMapRef.current };
      rows.forEach((item, idx) => {
        if (item) updated[fetchOffset + idx] = item;
      });
      articleMapRef.current = updated;
      setArticleMap(updated);
      if (!Number.isNaN(total) && total > 0) {
        setTotalArticles(total);
      }
      return updated;
    } catch {
      return articleMapRef.current;
    } finally {
      setLoadingPage(false);
    }
  }, []);

  const totalCount = Math.max(totalArticles, Object.keys(articleMap).length);
  const totalSpreads = Math.max(1, Math.ceil(totalCount / 2));
  const canFlip = totalCount > 2;
  const hasArticles = totalCount > 0;

  // Scroll-scrubbed 3D Closed-to-Open Book Animation (GSAP ScrollTrigger)
  useLayoutEffect(() => {
    const sectionEl = sectionRef.current;
    const stageEl = bookStageRef.current;
    if (!sectionEl || !stageEl || !hasArticles) return undefined;

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', () => {
      const shell = stageEl.querySelector('.tgs-book-shell');
      const leafHinge = stageEl.querySelector('.tgs-book-leaf-hinge');
      const frontCover = stageEl.querySelector('.tgs-book-front-cover');
      const leftCover = stageEl.querySelector('.tgs-book-cover-half.is-left');
      const leftUnderpages = stageEl.querySelector('.tgs-book-underpages.is-left');
      const centerGutter = stageEl.querySelector('.tgs-book-center-gutter');
      const sheens = stageEl.querySelectorAll('.tgs-book-page-sheen');
      const tableShadow = stageEl.querySelector('.tgs-book-table-shadow');
      const ribbon = stageEl.querySelector('.tgs-book-ribbon');
      const pages = stageEl.querySelectorAll('.tgs-book-page');

      gsap.set([shell, leafHinge], { clearProps: 'transform' });
      gsap.set(frontCover, { opacity: 0, pointerEvents: 'none' });
      gsap.set([leftCover, leftUnderpages, centerGutter, ribbon], { opacity: 1 });
      gsap.set(sheens, { opacity: 0 });
      gsap.set(tableShadow, { left: '-14px' });
      gsap.set(pages, { opacity: 1, y: 0, rotateX: 0 });
    });

    mm.add('(min-width: 769px) and (prefers-reduced-motion: no-preference)', () => {
      const shell = stageEl.querySelector('.tgs-book-shell');
      const leafHinge = stageEl.querySelector('.tgs-book-leaf-hinge');
      const frontCover = stageEl.querySelector('.tgs-book-front-cover');
      const leftPage = stageEl.querySelector('.tgs-book-page.is-left-page');
      const rightPage = stageEl.querySelector('.tgs-book-page.is-right-page');
      const leftCover = stageEl.querySelector('.tgs-book-cover-half.is-left');
      const leftUnderpages = stageEl.querySelector('.tgs-book-underpages.is-left');
      const centerGutter = stageEl.querySelector('.tgs-book-center-gutter');
      const sheens = stageEl.querySelectorAll('.tgs-book-page-sheen');
      const tableShadow = stageEl.querySelector('.tgs-book-table-shadow');
      const ribbon = stageEl.querySelector('.tgs-book-ribbon');

      gsap.set(shell, { xPercent: -25, scale: 0.94 });
      gsap.set(leafHinge, { rotateY: 176 });
      gsap.set(frontCover, { opacity: 1, pointerEvents: 'auto' });
      gsap.set([leftPage, rightPage], { opacity: 0 });
      gsap.set([leftCover, leftUnderpages, centerGutter], { opacity: 0 });
      gsap.set(sheens, { opacity: 0.65 });
      gsap.set(tableShadow, { left: '50%' });
      gsap.set(ribbon, { y: -12, opacity: 0.85 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stageEl,
          start: 'top 88%',
          end: 'top 26%',
          scrub: 1.45,
          invalidateOnRefresh: true,
        },
      });

      tl.to(shell, { xPercent: 0, scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
        .to(leafHinge, { rotateY: 0, duration: 1, ease: 'power2.inOut' }, 0)
        .to(rightPage, { opacity: 1, duration: 0.25, ease: 'power1.out' }, 0.24)
        .to(frontCover, { opacity: 0, pointerEvents: 'none', duration: 0.08, ease: 'none' }, 0.46)
        .to(leftPage, { opacity: 1, duration: 0.12, ease: 'none' }, 0.48)
        .to([leftCover, leftUnderpages], { opacity: 1, duration: 0.24, ease: 'power1.out' }, 0.38)
        .to(tableShadow, { left: '-14px', duration: 0.72, ease: 'power2.inOut' }, 0.22)
        .to(centerGutter, { opacity: 1, duration: 0.35, ease: 'power1.out' }, 0.56)
        .to(sheens, { opacity: 0, duration: 0.45, ease: 'power1.out' }, 0.5)
        .to(ribbon, { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out' }, 0.56);
    });

    mm.add('(max-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const pages = stageEl.querySelectorAll('.tgs-book-page');
      gsap.set(pages, { opacity: 0, y: 26, rotateX: 14, transformOrigin: 'center top' });

      gsap.to(pages, {
        opacity: 1,
        y: 0,
        rotateX: 0,
        duration: 0.9,
        stagger: 0.16,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: stageEl,
          start: 'top 86%',
          end: 'top 34%',
          scrub: 1.1,
          invalidateOnRefresh: true,
        },
      });
    });

    const refreshTimer = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 350);

    let resizeTimer = null;
    let bodyResizeObs = null;
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      bodyResizeObs = new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          ScrollTrigger.refresh();
        }, 180);
      });
      bodyResizeObs.observe(document.body);
    }

    return () => {
      clearTimeout(refreshTimer);
      clearTimeout(resizeTimer);
      if (bodyResizeObs) bodyResizeObs.disconnect();
      mm.revert();
    };
  }, [hasArticles]);

  // Execute smooth GSAP 3D page-turn animation when flipState becomes active
  useEffect(() => {
    if (!flipState) return undefined;

    const { direction, targetSpread } = flipState;
    const isDesktop =
      typeof window !== 'undefined' ? window.innerWidth > 768 : true;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setSpreadIndex(targetSpread);
      setFlipState(null);
      isFlippingRef.current = false;
      return undefined;
    }

    if (!isDesktop) {
      const pages = bookStageRef.current?.querySelectorAll('.tgs-book-page');
      if (!pages || pages.length === 0) {
        setSpreadIndex(targetSpread);
        setFlipState(null);
        isFlippingRef.current = false;
        return undefined;
      }

      const xShift = direction === 'next' ? -34 : 34;
      const tween = gsap.to(pages, {
        opacity: 0,
        x: xShift,
        duration: 0.24,
        ease: 'power2.in',
        onComplete: () => {
          setSpreadIndex(targetSpread);
          setFlipState(null);
          gsap.fromTo(
            pages,
            { opacity: 0, x: -xShift },
            {
              opacity: 1,
              x: 0,
              duration: 0.36,
              stagger: 0.06,
              ease: 'power2.out',
              onComplete: () => {
                isFlippingRef.current = false;
              },
            }
          );
        },
      });
      return () => tween.kill();
    }

    const leafEl = turningLeafRef.current;
    if (!leafEl) {
      setSpreadIndex(targetSpread);
      setFlipState(null);
      isFlippingRef.current = false;
      return undefined;
    }

    const targetAngle = direction === 'next' ? -180 : 180;
    gsap.set(leafEl, { rotateY: 0, z: 4 });

    const tl = gsap.timeline({
      onComplete: () => {
        setSpreadIndex(targetSpread);
        setFlipState(null);
        isFlippingRef.current = false;
      },
    });

    tl.to(leafEl, {
      rotateY: targetAngle,
      duration: 0.82,
      ease: 'power2.inOut',
    });

    return () => {
      tl.kill();
    };
  }, [flipState]);

  const triggerFlip = useCallback(
    async (direction) => {
      if (!canFlip || isFlippingRef.current || loadingPage) return;

      isFlippingRef.current = true;
      const targetSpread =
        direction === 'next'
          ? (spreadIndex + 1) % totalSpreads
          : (spreadIndex - 1 + totalSpreads) % totalSpreads;

      await ensureSpreadLoaded(targetSpread, totalCount);

      setFlipState({
        direction,
        fromSpread: spreadIndex,
        targetSpread,
      });
    },
    [canFlip, ensureSpreadLoaded, loadingPage, spreadIndex, totalCount, totalSpreads]
  );

  // Mouse / pointer drag handlers so user can grab and flip pages with the mouse
  const handleStagePointerDown = (e) => {
    if (!canFlip || isFlippingRef.current) return;
    if (e.button !== undefined && e.button !== 0) return;

    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      lastDx: 0,
      moved: false,
      suppressClick: false,
    };
  };

  const handleStagePointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    dragRef.current.lastDx = dx;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
      dragRef.current.moved = true;
    }
  };

  const handleStagePointerUp = (e) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const wasHorizontalSwipe = Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.1;

    dragRef.current.active = false;
    if (dragRef.current.moved || wasHorizontalSwipe) {
      dragRef.current.suppressClick = true;
      setTimeout(() => {
        dragRef.current.suppressClick = false;
      }, 220);
    }

    if (wasHorizontalSwipe) {
      if (dx < 0) {
        triggerFlip('next');
      } else {
        triggerFlip('prev');
      }
    }
  };

  const handleStagePointerCancel = () => {
    dragRef.current.active = false;
    dragRef.current.moved = false;
  };

  const handleClosedCoverClick = () => {
    const stageEl = bookStageRef.current;
    if (!stageEl) return;
    stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  if (totalCount === 0) return null;

  const getSpreadPair = (sIdx) => {
    const leftIdx = sIdx * 2;
    const rightIdx = leftIdx + 1;
    return {
      leftIdx,
      rightIdx,
      leftArticle: articleMap[leftIdx] || null,
      rightArticle: rightIdx < totalCount ? articleMap[rightIdx] || null : null,
    };
  };

  const currentPair = getSpreadPair(spreadIndex);
  const nextPair = flipState ? getSpreadPair(flipState.targetSpread) : null;

  // Determine what sits on the stationary base pages vs the 3D turning leaf during a flip
  const displayedLeftArticle =
    flipState && flipState.direction === 'prev'
      ? nextPair.leftArticle
      : currentPair.leftArticle;
  const displayedLeftIdx =
    flipState && flipState.direction === 'prev'
      ? nextPair.leftIdx
      : currentPair.leftIdx;

  const displayedRightArticle =
    flipState && flipState.direction === 'next'
      ? nextPair.rightArticle
      : currentPair.rightArticle;
  const displayedRightIdx =
    flipState && flipState.direction === 'next'
      ? nextPair.rightIdx
      : currentPair.rightIdx;

  const renderPageContent = (article, globalIdx, side) => {
    if (!article) {
      return (
        <div className="tgs-book-colophon">
          <span className="tgs-book-colophon-tag">END OF EDITION</span>
          <h3 className="tgs-book-colophon-title">
            All {totalCount} Featured Stories Viewed
          </h3>
          <p className="tgs-book-colophon-desc">
            Flip the page forward to return to Story 01, or flip left to revisit previous pages.
          </p>
          <button
            type="button"
            className="tgs-book-colophon-btn"
            onClick={() => triggerFlip('next')}
          >
            <span>Back to Story 01</span>
            <ArrowRightOutlined />
          </button>
        </div>
      );
    }

    const targetRoute = resolveContentRoute(article);
    const fallbackSrc = FALLBACK_IMAGES[globalIdx % FALLBACK_IMAGES.length];
    const categoryLabel =
      article.category_name || article.content_type_name || 'Article';
    const excerpt = cleanExcerpt(article.short_description);
    const isOrangeAccent = side === 'left';
    const storyTag = `STORY ${String(globalIdx + 1).padStart(2, '0')}`;

    return (
      <a
        href={targetRoute?.url || '#'}
        target="_blank"
        rel="noopener noreferrer"
        draggable={false}
        className="tgs-book-page-link"
        onClick={(e) => {
          if (dragRef.current.suppressClick) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
      >
        {/* Portrait Visual with Curved Accent Corner Swoop */}
        <div className="tgs-book-media-wrap">
          <div className="tgs-book-media">
            {article.banner_image ? (
              <img
                src={`/uploads/${article.banner_image}`}
                alt={article.title}
                className="tgs-book-img"
                loading="lazy"
                decoding="async"
                draggable={false}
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
            ) : (
              <div className="tgs-book-media-fallback">
                <ReadOutlined />
              </div>
            )}

            {/* Bottom Curved Corner Ribbon Accent */}
            <svg
              className={`tgs-book-media-swoop ${isOrangeAccent ? 'is-orange' : 'is-blue'}`}
              viewBox="0 0 260 44"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M 0,44 Q 165,38 260,0 L 260,44 Z" fill="currentColor" />
            </svg>
          </div>
        </div>

        {/* Right Editorial Copy Column inside Page */}
        <div className="tgs-book-copy">
          <div className="tgs-book-meta-row">
            <span className={`tgs-book-cat-pill ${isOrangeAccent ? 'is-orange' : 'is-blue'}`}>
              <span className="tgs-book-cat-dot" aria-hidden="true" />
              <span>{categoryLabel}</span>
            </span>

            <span className="tgs-book-story-tag">
              <span>{storyTag}</span>
              <span className="tgs-book-story-line" aria-hidden="true" />
            </span>
          </div>

          <h3 className="tgs-book-article-title">{article.title}</h3>

          <span
            className={`tgs-book-accent-bar ${isOrangeAccent ? 'is-orange' : 'is-blue'}`}
            aria-hidden="true"
          />

          {excerpt && (
            <p className="tgs-book-article-desc">{excerpt}</p>
          )}

          <div className="tgs-book-cta-row">
            <span className="tgs-book-cta-text">Explore Article</span>
            <span className="tgs-book-cta-circle" aria-hidden="true">
              <ArrowRightOutlined className="tgs-book-cta-arrow" />
            </span>
          </div>
        </div>
      </a>
    );
  };

  const activeStartStory = spreadIndex * 2 + 1;
  const activeEndStory = Math.min(totalCount, spreadIndex * 2 + 2);

  return (
    <section
      ref={sectionRef}
      className={`tgs-featured-section${darkMode ? ' is-dark' : ''}`}
      aria-label="Featured Articles"
    >
      {/* Normalized SVG Clip-Paths for Realistic Arched Book Pages */}
      <svg className="tgs-book-defs-svg" width="0" height="0" aria-hidden="true">
        <defs>
          <clipPath id="tgsBookLeftPageClip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.052 Q 0.46,0 1,0.086 L 1,0.922 Q 0.48,0.996 0,0.952 Z" />
          </clipPath>
          <clipPath id="tgsBookRightPageClip" clipPathUnits="objectBoundingBox">
            <path d="M 0,0.086 Q 0.54,0 1,0.052 L 1,0.952 Q 0.52,0.996 0,0.922 Z" />
          </clipPath>
        </defs>
      </svg>

      {/* Cohesive Curved SVG Waves matching the page-wide visual language */}
      <svg
        className="tgs-featured-bg-svg"
        viewBox="0 0 1440 820"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tgsFeatWaveRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="52%" stopColor="#E6F0FF" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id="tgsFeatOrangeArc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF7900" stopOpacity="0" />
            <stop offset="28%" stopColor="#FF7900" stopOpacity="0.52" />
            <stop offset="72%" stopColor="#FB923C" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#FF7900" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M 0,140 C 380,92 780,192 1180,118 C 1320,92 1390,104 1440,94 L 1440,260 C 1100,320 620,220 0,290 Z"
          fill="url(#tgsFeatWaveRibbon)"
        />
        <path
          d="M -20,468 C 340,418 780,520 1220,444 C 1340,424 1410,432 1460,418"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeOpacity="0.72"
        />
        <path
          d="M 90,746 C 460,708 980,782 1350,736"
          fill="none"
          stroke="url(#tgsFeatOrangeArc)"
          strokeWidth="2.4"
        />
        <path
          d="M 0,774 C 420,732 1020,806 1440,758 L 1440,820 L 0,820 Z"
          fill={darkMode ? '#0f172a' : '#CFE0FE'}
        />
      </svg>

      <div className="tgs-featured-inner">
        <div className="tgs-featured-header">
          <div className="tgs-featured-header-left">
            <div className="tgs-featured-eyebrow-row">
              <span className="tgs-featured-eyebrow">
                Editor&apos;s Picks
              </span>
              <span className="tgs-featured-eyebrow-line" aria-hidden="true" />
            </div>
            <h2 className="tgs-featured-heading">
              Featured <span className="tgs-featured-heading-accent">Articles</span>
            </h2>
            <p className="tgs-featured-subtitle">
              Handpicked insights, expert analysis and must-read stories from our latest coverage.
            </p>
          </div>

          <Link to="/articles" className="tgs-featured-viewall-btn">
            <span>View All Articles</span>
            <span className="tgs-featured-viewall-circle" aria-hidden="true">
              <ArrowRightOutlined className="tgs-featured-viewall-arrow" />
            </span>
          </Link>
        </div>

        {/* 3D Open Hardcover Book Stage with Mouse Drag & Corner Curl Page Flipping */}
        <div
          className={`tgs-book-stage${canFlip ? ' is-interactive' : ''}`}
          ref={bookStageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          onKeyDown={(e) => {
            if (!canFlip) return;
            if (e.key === 'ArrowRight') triggerFlip('next');
            if (e.key === 'ArrowLeft') triggerFlip('prev');
          }}
        >
          <div className="tgs-book-shell">
            {/* Grounded Table Shadow under Book */}
            <div className="tgs-book-table-shadow" aria-hidden="true" />

            {/* Left & Right Hardcover Backings */}
            <div className="tgs-book-cover-half is-left" aria-hidden="true" />
            <div className="tgs-book-cover-half is-right" aria-hidden="true" />

            {/* Bottom Center Recessed Binding Cradle */}
            <div className="tgs-book-spine-cradle" aria-hidden="true" />

            {/* Thick Layered Page Stacks (Sides + Curved Bottom Paper Edge) */}
            <div className="tgs-book-underpages is-left" aria-hidden="true" />
            <div className="tgs-book-underpages is-right" aria-hidden="true" />

            {/* Two-Page Open Spread */}
            <div className="tgs-book-spread">
              {/* Center Vertical Spine Crease */}
              <div className="tgs-book-center-gutter" aria-hidden="true" />

              {/* Left Hinged Leaf: Front Cover (when closed) <-> Left Article Page (when open) */}
              <div className="tgs-book-leaf-hinge">
                {/* Closed Front Hardcover Face */}
                <div
                  className="tgs-book-front-cover"
                  onClick={handleClosedCoverClick}
                  aria-hidden="true"
                >
                  <div className="tgs-book-front-spine-grooves" aria-hidden="true" />
                  <div className="tgs-book-front-frame">
                    <span className="tgs-book-front-brand">TGS TECH INFO</span>
                    <div className="tgs-book-front-badge">EDITOR&apos;S PICKS</div>
                    <div className="tgs-book-front-title">
                      Featured
                      <br />
                      <span>Articles</span>
                    </div>
                    <p className="tgs-book-front-caption">
                      Curated enterprise technology insights &amp; analysis
                    </p>
                    <span className="tgs-book-front-emblem" aria-hidden="true">
                      <ReadOutlined />
                    </span>
                  </div>
                </div>

                {/* Inner Face of Left Leaf */}
                <article className="tgs-book-page is-left-page">
                  <div className="tgs-book-page-sheen" aria-hidden="true" />
                  {renderPageContent(displayedLeftArticle, displayedLeftIdx, 'left')}

                  {/* Interactive Left Page Curl Corner (Flip Backward / To Last Pages) */}
                  {canFlip && (
                    <button
                      type="button"
                      className="tgs-book-corner-curl is-left"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerFlip('prev');
                      }}
                      title={
                        spreadIndex === 0
                          ? 'Flip to last pages'
                          : 'Flip to previous articles'
                      }
                      aria-label={
                        spreadIndex === 0
                          ? 'Flip to last pages'
                          : 'Flip to previous articles'
                      }
                    >
                      <span className="tgs-book-corner-fold" aria-hidden="true" />
                      <span className="tgs-book-corner-hint">
                        <ArrowLeftOutlined /> {spreadIndex === 0 ? 'Last' : 'Prev'}
                      </span>
                    </button>
                  )}
                </article>
              </div>

              {/* Right Leaf */}
              <article className="tgs-book-page is-right-page">
                <div className="tgs-book-page-sheen" aria-hidden="true" />
                {renderPageContent(displayedRightArticle, displayedRightIdx, 'right')}

                {/* Interactive Right Page Curl Corner (Flip Forward / Loop to First) */}
                {canFlip && (
                  <button
                    type="button"
                    className="tgs-book-corner-curl is-right"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerFlip('next');
                    }}
                    title={
                      spreadIndex === totalSpreads - 1
                        ? 'Flip back to first pages'
                        : 'Flip to next articles'
                    }
                    aria-label={
                      spreadIndex === totalSpreads - 1
                        ? 'Flip back to first pages'
                        : 'Flip to next articles'
                    }
                  >
                    <span className="tgs-book-corner-fold" aria-hidden="true" />
                    <span className="tgs-book-corner-hint">
                      {spreadIndex === totalSpreads - 1 ? 'First' : 'Next'} <ArrowRightOutlined />
                    </span>
                  </button>
                )}
              </article>

              {/* 3D Animated Turning Paper Leaf Overlay during Flip */}
              {flipState && (
                <div
                  ref={turningLeafRef}
                  className={`tgs-book-turning-leaf is-${flipState.direction}`}
                  aria-hidden="true"
                >
                  {/* Front face: current page lifting off */}
                  <div
                    className={`tgs-book-turn-face is-front ${
                      flipState.direction === 'next' ? 'is-right-shape' : 'is-left-shape'
                    }`}
                  >
                    <div className="tgs-book-page is-turn-surface">
                      {flipState.direction === 'next'
                        ? renderPageContent(currentPair.rightArticle, currentPair.rightIdx, 'right')
                        : renderPageContent(currentPair.leftArticle, currentPair.leftIdx, 'left')}
                    </div>
                  </div>

                  {/* Back face: target spread page landing on opposite side */}
                  <div
                    className={`tgs-book-turn-face is-back ${
                      flipState.direction === 'next' ? 'is-right-shape' : 'is-left-shape'
                    }`}
                  >
                    <div className="tgs-book-page is-turn-surface">
                      {flipState.direction === 'next'
                        ? renderPageContent(nextPair.leftArticle, nextPair.leftIdx, 'left')
                        : renderPageContent(nextPair.rightArticle, nextPair.rightIdx, 'right')}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Orange Swallowtail Ribbon Bookmark emerging from Bottom Spine */}
            <div className="tgs-book-ribbon" aria-hidden="true" />
          </div>

          {/* Sleek Page Flip Controls & Story Counter Bar below Book */}
          {canFlip && (
            <div className="tgs-book-pager-bar">
              <button
                type="button"
                className="tgs-book-pager-btn"
                onClick={() => triggerFlip('prev')}
                disabled={loadingPage}
              >
                <ArrowLeftOutlined />
                <span>{spreadIndex === 0 ? 'Last Pages' : 'Previous Pages'}</span>
              </button>

              <div className="tgs-book-pager-status">
                <span className="tgs-book-pager-count">
                  {activeStartStory === activeEndStory
                    ? `Story ${activeStartStory} of ${totalCount}`
                    : `Stories ${activeStartStory}–${activeEndStory} of ${totalCount}`}
                </span>
                <span className="tgs-book-pager-hint">
                  Drag page or click corner to flip
                </span>
              </div>

              <button
                type="button"
                className="tgs-book-pager-btn is-next"
                onClick={() => triggerFlip('next')}
                disabled={loadingPage}
              >
                <span>{spreadIndex === totalSpreads - 1 ? 'First Pages' : 'Next Pages'}</span>
                <ArrowRightOutlined />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FeaturedArticlesSection;
