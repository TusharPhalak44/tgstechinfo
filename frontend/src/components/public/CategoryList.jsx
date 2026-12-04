import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Skeleton, Pagination, Tag, Button } from 'antd';
import { CalendarOutlined, EyeOutlined, UserOutlined, SearchOutlined, CompassOutlined, ReadOutlined, FireOutlined, PlayCircleOutlined, VideoCameraOutlined, ClockCircleOutlined, LinkOutlined } from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import { useTheme } from '../../context/ThemeContext';
import { useFeedbackModal } from '../../context/FeedbackModalContext';
import { navigateContentItem, resolveContentRoute } from '../../lib/contentRoute';
import { formatContentPublishDate, formatWebinarDate } from '../../utils/dateHelper';
import { formatViewsToM } from '../../utils/numberHelper';
import { getAuthorSlug } from '../../utils/authorHelper';

// Detect HTML builder or file-based landing page content
const isHtmlBuilderContent = (item) => {
  try {
    if (!item) return false;
    if (item.is_file_landing_page) return true;
    const layout = item.builder_layout
      ? (typeof item.builder_layout === 'string' ? JSON.parse(item.builder_layout) : item.builder_layout)
      : null;
    if (Array.isArray(layout) && (layout[0] === 'html' || layout.includes('file-landing') || layout[0] === 'file-landing')) return true;
    if (typeof item.content === 'string' && item.content.includes('File-based landing page')) return true;
    if (typeof item.url === 'string' && item.url.startsWith('/lp/')) return true;
    return ['landing-page', 'landing page'].includes(
      (item.content_type || item.content_type_name || '').toLowerCase().trim()
    );
  } catch {
    return false;
  }
};

const PAGE_SIZE = 15;
const INITIAL_SHOW = 9;
const SEE_MORE_STEP = 3;

const normalizePublicEventItem = (evt) => ({
  ...evt,
  content_type: 'event',
  content_type_slug: 'event',
  content_type_name: 'Event',
  content_type_id: 5,
  category_name: evt.event_type ? evt.event_type.charAt(0).toUpperCase() + evt.event_type.slice(1) : 'Event',
  webinar_date: evt.end_date || evt.start_date,
  published_date: evt.start_date || evt.created_at,
  views_count: evt.view_count || 0,
  url: `/events/${encodeURIComponent(evt.slug)}`
});

const navigateContent = (item, navigate) => {
  navigateContentItem(item, navigate, { newTab: true });
};

const TYPE_MAP = {
  articles:       { type: 'article',      title: 'Articles',      accent: '#0AAEEF' },
  article:        { type: 'article',      title: 'Articles',      accent: '#0AAEEF' },
  blogs:          { type: 'blog',         title: 'Blogs',         accent: '#6c5ce7' },
  blog:           { type: 'blog',         title: 'Blogs',         accent: '#6c5ce7' },
  news:           { type: 'news',         title: 'News',          accent: '#00b894' },
  interviews:     { type: 'interview',    title: 'Interviews',    accent: '#e17055' },
  interview:      { type: 'interview',    title: 'Interviews',    accent: '#e17055' },
  webinars:       { type: 'webinar',      title: 'Webinars',      accent: '#fd79a8' },
  webinar:        { type: 'webinar',      title: 'Webinars',      accent: '#fd79a8' },
  events:         { type: 'event',        title: 'Events',        accent: '#fdcb6e' },
  event:          { type: 'event',        title: 'Events',        accent: '#fdcb6e' },
  ebooks:         { type: 'ebook',        title: 'eBooks',        accent: '#00cec9' },
  ebook:          { type: 'ebook',        title: 'eBooks',        accent: '#00cec9' },
  whitepapers:    { type: 'whitepaper',   title: 'Whitepapers',   accent: '#e84393' },
  whitepaper:     { type: 'whitepaper',   title: 'Whitepapers',   accent: '#e84393' },
  reports:        { type: 'report',       title: 'Reports',       accent: '#0AAEEF' },
  report:         { type: 'report',       title: 'Reports',       accent: '#0AAEEF' },
  'case-studies': { type: 'case-study',   title: 'Case Studies',  accent: '#0AAEEF' },
  'case-study':   { type: 'case-study',   title: 'Case Studies',  accent: '#0AAEEF' },
  'landing-pages': { type: 'landing-page', title: 'Landing Pages', accent: '#6c5ce7' },
  'landing-page': { type: 'landing-page', title: 'Landing Pages', accent: '#6c5ce7' },
};

const CATEGORY_ACCENT_MAP = {
  'technology': '#6c5ce7',
  'artificial-intelligence': '#6c5ce7',
  'cybersecurity': '#e17055',
  'cloud-computing': '#00b894',
  'data-analytics': '#0AAEEF',
  'devops': '#fd79a8',
  'machine-learning': '#a29bfe',
  'software-development': '#00cec9',
  'healthcare': '#00b894',
  'healthtech': '#00b894',
  'itech': '#0AAEEF',
  'fintech': '#fdcb6e',
  'hr-tech': '#e17055',
  'hrtech': '#e17055',
  'martech': '#fd79a8',
  'edtech': '#6c5ce7',
  'whitepaper': '#0AAEEF'
};

const CUSTOM_TITLES = {
  itech: 'ITech',
  fintech: 'FinTech',
  hrtech: 'HRTech',
  'hr-tech': 'HRTech',
  martech: 'MarTech',
  healthtech: 'HealthTech',
  healthcare: 'HealthTech',
  edtech: 'EdTech'
};

// ── Helper to format "(contentType - category)" metadata label ───────
const formatContentTypeCategory = (item) => {
  if (!item) return '';
  const rawType = (item.content_type_name || item.content_type || '').trim();
  let type = '';
  if (rawType) {
    if (rawType.toLowerCase() === 'ebook' || rawType.toLowerCase() === 'ebooks') {
      type = 'eBook';
    } else {
      type = rawType
        .split(/[-_\s]+/)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
    }
  }
  const category = (item.category_name || '').trim();

  if (type && category) {
    return `(${type} - ${category})`;
  }
  if (category) {
    return `(${category})`;
  }
  if (type) {
    return `(${type})`;
  }
  return '';
};

// ── Premium Executive Frosted Light Band Animation Background ──
const FrostedLightBandBackground = ({ accent = '#0AAEEF', darkMode = false }) => {
  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      maxWidth: '100%',
      overflow: 'hidden',
      pointerEvents: 'none',
      zIndex: 0,
      contain: 'paint',
      clipPath: 'inset(0)'
    }}>
      <style>{`
        @keyframes lightSweep1 {
          0% { transform: translate3d(-18%, -12%, 0) rotate(18deg); opacity: 0.65; }
          50% { transform: translate3d(12%, 8%, 0) rotate(24deg); opacity: 0.95; }
          100% { transform: translate3d(-18%, -12%, 0) rotate(18deg); opacity: 0.65; }
        }
        @keyframes lightSweep2 {
          0% { transform: translate3d(14%, 10%, 0) rotate(-15deg); opacity: 0.55; }
          50% { transform: translate3d(-12%, -8%, 0) rotate(-22deg); opacity: 0.90; }
          100% { transform: translate3d(14%, 10%, 0) rotate(-15deg); opacity: 0.55; }
        }
        @keyframes sheenPulse {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .frosted-light-band { animation: none !important; }
        }
      `}</style>

      {/* Base Gradient Canvas */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: darkMode
          ? 'linear-gradient(135deg, #070F1E 0%, #0F172A 50%, #172554 100%)'
          : 'linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 40%, #BAE6FD 80%, #7DD3FC 100%)',
        transition: 'background 0.3s ease'
      }} />

      {/* Light Band 1: Diagonal Primary Light Beam */}
      <div
        className="frosted-light-band"
        style={{
          position: 'absolute',
          top: '-40%',
          left: '-20%',
          width: '140%',
          maxWidth: '140%',
          height: '180%',
          background: darkMode
            ? 'linear-gradient(120deg, transparent 20%, rgba(14, 165, 233, 0.35) 45%, rgba(59, 130, 246, 0.25) 55%, transparent 80%)'
            : 'linear-gradient(120deg, transparent 20%, rgba(10, 174, 239, 0.45) 45%, rgba(255, 255, 255, 0.8) 55%, transparent 80%)',
          filter: 'blur(12px)',
          animation: 'lightSweep1 14s ease-in-out infinite'
        }}
      />

      {/* Light Band 2: Counter Diagonal Light Beam */}
      <div
        className="frosted-light-band"
        style={{
          position: 'absolute',
          bottom: '-35%',
          right: '-15%',
          width: '130%',
          maxWidth: '130%',
          height: '160%',
          background: darkMode
            ? 'linear-gradient(145deg, transparent 20%, rgba(99, 102, 241, 0.3) 50%, transparent 80%)'
            : 'linear-gradient(145deg, transparent 20%, rgba(141, 213, 238, 0.6) 50%, rgba(255, 255, 255, 0.9) 65%, transparent 85%)',
          filter: 'blur(10px)',
          animation: 'lightSweep2 18s ease-in-out infinite'
        }}
      />

      {/* Radiant Glowing Light Accent Behind Spotlight Card */}
      <div
        className="frosted-light-band"
        style={{
          position: 'absolute',
          top: '5%',
          right: '5%',
          width: 'min(500px, 80vw)',
          height: 'min(500px, 80vw)',
          maxWidth: '100%',
          maxHeight: '100%',
          borderRadius: '50%',
          background: darkMode
            ? 'radial-gradient(circle, rgba(56, 189, 248, 0.3) 0%, transparent 70%)'
            : 'radial-gradient(circle, rgba(14, 165, 233, 0.45) 0%, rgba(186, 230, 253, 0.3) 50%, transparent 75%)',
          filter: 'blur(20px)',
          animation: 'sheenPulse 10s ease-in-out infinite'
        }}
      />
    </div>
  );
};

// ── Modern Executive Publishing Hero Header ─────────────────────────
const PublishingHeroHeader = ({ title, accent, totalCount, featuredPost, navigate, darkMode, searchTerm, setSearchTerm, isMobile, isTablet, isTabletOrMobile, isCategoryPage = false }) => {
  return (
    <div style={{
      position: 'relative',
      borderBottom: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid #CBD5E1',
      padding: isMobile ? '36px 16px' : '52px 24px',
      overflow: 'hidden',
      contain: 'paint'
    }}>
      {/* Keyframe Badge Animation */}
      <style>{`
        @keyframes badgePulse {
          0%, 100% { box-shadow: 0 0 0 0 ${accent}66; }
          50% { box-shadow: 0 0 0 6px ${accent}00; }
        }
      `}</style>

      {/* ── Frosted Glass Light Band Animation Background ── */}
      <FrostedLightBandBackground accent={accent} darkMode={darkMode} />

      <div style={{ maxWidth: 1200, margin: '0 auto', position: 'relative', zIndex: 1, width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', flexDirection: isTabletOrMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isTabletOrMobile ? 'flex-start' : 'center', gap: 32, width: '100%', boxSizing: 'border-box' }}>
          
          {/* Left Column: Publication Title & Search */}
          <div style={{ flex: 1, minWidth: 0, maxWidth: featuredPost && !isTabletOrMobile ? 620 : '100%', width: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <span style={{
                background: darkMode ? 'rgba(10, 174, 239, 0.15)' : 'rgba(10, 174, 239, 0.1)',
                color: accent,
                fontSize: '0.72rem',
                fontWeight: 800,
                padding: '4px 14px',
                borderRadius: 20,
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
                border: `1px solid ${accent}40`,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                animation: 'badgePulse 3s infinite'
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent }} />
                TGS EXECUTIVE JOURNAL
              </span>
              <span style={{ fontSize: '0.8125rem', color: darkMode ? '#94A3B8' : '#64748B', fontWeight: 600 }}>
                • {totalCount} Verified {title} Published
              </span>
            </div>

            <h1 style={{
              margin: '0 0 12px 0',
              fontSize: 'clamp(2.2rem, 4.4vw, 3.3rem)',
              fontWeight: 900,
              color: darkMode ? '#F8FAFC' : '#0F172A',
              letterSpacing: '-0.035em',
              lineHeight: 1.15
            }}>
              {title} <span style={{ color: accent }}>& Perspectives</span>
            </h1>

            <p style={{
              margin: '0 0 26px 0',
              fontSize: 'clamp(0.95rem, 1.5vw, 1.08rem)',
              color: darkMode ? '#94A3B8' : '#475569',
              lineHeight: 1.65,
              maxWidth: 600
            }}>
              Curated enterprise intelligence, executive CXO thought leadership, emerging tech market trends, and high-impact strategy reports.
            </p>

            {/* Quick Filter Search Bar */}
            <div style={{ display: 'flex', alignItems: 'center', maxWidth: 480, width: '100%', position: 'relative' }}>
              <input
                type="text"
                placeholder={`Search ${title.toLowerCase()} by keyword...`}
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                style={{
                  width: '100%',
                  padding: '13px 18px 13px 44px',
                  borderRadius: 12,
                  border: darkMode ? '1px solid rgba(10, 174, 239, 0.4)' : '1px solid #CBD5E1',
                  background: darkMode ? 'rgba(15, 23, 42, 0.85)' : '#FFFFFF',
                  backdropFilter: 'blur(8px)',
                  color: darkMode ? '#F8FAFC' : '#0F172A',
                  fontSize: '0.875rem',
                  outline: 'none',
                  boxShadow: darkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 14px rgba(0,0,0,0.06)',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease'
                }}
              />
              <SearchOutlined style={{ position: 'absolute', left: 16, color: accent, fontSize: 17 }} />
            </div>
          </div>

          {/* Right Column: Featured Spotlight Article / Webinar Hero Story */}
          {featuredPost && (() => {
            const featuredType = (featuredPost.content_type || featuredPost.content_type_name || '').toLowerCase().trim();
            const isFeaturedWebinar = featuredType === 'webinar';
            const isFeaturedLiveWebinar = isFeaturedWebinar && (featuredPost.webinar_type === 'live' || (!featuredPost.webinar_type && featuredPost.webinar_date));
            const isFeaturedOnDemandWebinar = isFeaturedWebinar && (featuredPost.webinar_type === 'on_demand' || (!isFeaturedLiveWebinar && featuredPost.video_file));
            const featuredRoute = resolveContentRoute(featuredPost);
            const featuredUrl = featuredRoute?.url || '#';

            return (
              <a
                href={featuredUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  width: isTabletOrMobile ? '100%' : 440,
                  maxWidth: 440,
                  boxSizing: 'border-box',
                  flexShrink: isTabletOrMobile ? 1 : 0,
                  background: darkMode ? 'rgba(15, 23, 42, 0.9)' : '#FFFFFF',
                  border: isFeaturedWebinar
                    ? (darkMode ? '2px solid #ef4444' : '2px solid #3b82f6')
                    : (darkMode ? '1px solid rgba(10, 174, 239, 0.3)' : '1px solid rgba(0, 0, 0, 0.08)'),
                  backdropFilter: 'blur(16px)',
                  borderRadius: 16,
                  padding: 18,
                  cursor: 'pointer',
                  transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: darkMode ? '0 12px 35px rgba(0,0,0,0.5)' : '0 12px 30px rgba(0,0,0,0.08)',
                  position: 'relative',
                  display: 'block',
                  textDecoration: 'none',
                  color: 'inherit'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-6px) scale(1.01)';
                  e.currentTarget.style.boxShadow = `0 20px 40px ${accent}35`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = darkMode ? '0 12px 35px rgba(0,0,0,0.5)' : '0 12px 30px rgba(0,0,0,0.08)';
                }}
              >
                <div style={{ height: 185, borderRadius: 12, overflow: 'hidden', position: 'relative', marginBottom: 14, background: '#1E293B' }}>
                  {featuredPost.banner_image ? (
                    <img
                      src={getBannerSrc(featuredPost.banner_image)}
                      alt={featuredPost.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { e.target.src = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80'; }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>⚡</div>
                  )}

                  {/* Hero Badge */}
                  {isFeaturedWebinar ? (
                    <span style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      background: isFeaturedOnDemandWebinar ? '#3b82f6' : '#ef4444',
                      color: '#FFF',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      padding: '4px 12px',
                      borderRadius: 14,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.4)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6
                    }}>
                      {isFeaturedOnDemandWebinar ? (
                        <><PlayCircleOutlined /> On-Demand Video</>
                      ) : (
                        <><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff', animation: 'badgePulse 1.5s infinite' }} /> Upcoming Live Webinar</>
                      )}
                    </span>
                  ) : (
                    <span style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      background: accent,
                      color: '#FFF',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      padding: '3px 10px',
                      borderRadius: 12,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
                    }}>
                      Spotlight Story
                    </span>
                  )}
                </div>

                {/* Host & Platform Info if Webinar */}
                {isFeaturedWebinar && featuredPost.hosted_by && (
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#3b82f6', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>Hosted by {featuredPost.hosted_by}</span>
                    {featuredPost.platform && <Tag color="blue" style={{ fontSize: 10 }}>{featuredPost.platform}</Tag>}
                  </div>
                )}

                {/* Content Type - Category Badge in Featured Spotlight (only on Technology / Industry category pages) */}
                {isCategoryPage && formatContentTypeCategory(featuredPost) && (
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: accent, marginBottom: 6, letterSpacing: .5 }}>
                    {formatContentTypeCategory(featuredPost)}
                  </div>
                )}

                <h3 style={{
                  margin: '0 0 8px 0',
                  fontSize: '1.08rem',
                  fontWeight: 800,
                  color: darkMode ? '#F8FAFC' : '#0F172A',
                  lineHeight: 1.35,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  {featuredPost.title}
                </h3>

                <p style={{
                  margin: 0,
                  fontSize: '0.8125rem',
                  color: darkMode ? '#94A3B8' : '#64748B',
                  lineHeight: 1.5,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  {featuredPost.short_description}
                </p>
              </a>
            );
          })()}

        </div>
      </div>
    </div>
  );
};

// ── Helper to resolve media/banner URLs safely ───────────────────────
const getBannerSrc = (banner) => {
  if (!banner) return null;
  if (banner.startsWith('http://') || banner.startsWith('https://') || banner.startsWith('data:')) return banner;
  if (banner.startsWith('/')) return banner;
  return `/uploads/${banner}`;
};

// ── Main List Article Item ───────────────────────────────────────────
const ListItem = ({ item, navigate, accent, darkMode, isMobile: propIsMobile, isCategoryPage = false }) => {
  const isMobile = typeof propIsMobile === 'boolean' ? propIsMobile : (typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const isLandingPage = isHtmlBuilderContent(item);
  const isWebinar = (item.content_type_name || item.content_type || '').toLowerCase() === 'webinar';
  const isEvent = (item.content_type_name || item.content_type || '').toLowerCase() === 'event' || item.content_type_id === 5;
  const isLive = isWebinar && (item.webinar_type === 'live' || (!item.webinar_type && item.webinar_date));
  const isOnDemand = isWebinar && (item.webinar_type === 'on_demand' || item.video_file);
  const bannerSrc = getBannerSrc(item.banner_image);
  const targetRoute = resolveContentRoute(item);
  const targetUrl = targetRoute?.url || '#';

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'flex', gap: isMobile ? 12 : 20, padding: isMobile ? '16px 0' : '20px 0',
        borderBottom: darkMode ? '1px solid #334155' : '1px solid #eef0f5', cursor: 'pointer',
        transition: 'background .15s', borderRadius: 6,
        flexDirection: isMobile ? 'column' : 'row',
        width: '100%', maxWidth: '100%', boxSizing: 'border-box',
        textDecoration: 'none', color: 'inherit'
      }}
      className="cat-list-item"
      onMouseEnter={e => e.currentTarget.style.background = darkMode ? '#1e293b' : '#fafbff'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      {/* Thumbnail */}
      <div style={{ 
        width: isMobile ? '100%' : 260, 
        maxWidth: '100%',
        height: isMobile ? 190 : 155, 
        flexShrink: 0, 
        borderRadius: 10, 
        overflow: 'hidden', 
        background: darkMode ? '#0f172a' : '#f1f5f9', 
        position: 'relative',
        minHeight: isMobile ? 190 : 155,
        maxHeight: isMobile ? 190 : 155,
        boxSizing: 'border-box'
      }} className="cat-list-item-thumb">
        {bannerSrc
          ? <img src={bannerSrc} alt={item.title} className="cat-list-item-thumb-img" style={{ width: '100%', height: '100%', objectFit: 'contain', imageRendering: 'auto' }}
              onError={e => { e.target.src = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop&q=80'; }}
            />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isMobile ? 40 : 32 }}>{isEvent ? '📅' : '📄'}</div>
        }

        {/* Play Icon Overlay for On-Demand Video Webinars */}
        {isOnDemand && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,0.4)' }}>
              <PlayCircleOutlined style={{ fontSize: 24, color: '#fff' }} />
            </div>
          </div>
        )}

        {/* Badge Overlay */}
        <span style={{
          position: 'absolute', top: 8, left: 8,
          background: isLive ? '#ef4444' : (isOnDemand ? '#3b82f6' : (isLandingPage ? '#6c5ce7' : (isEvent ? '#f59e0b' : accent))),
          color: '#fff', fontSize: isMobile ? 9 : 10, fontWeight: 800,
          padding: isMobile ? '2px 8px' : '3px 10px', borderRadius: 20, letterSpacing: .5, textTransform: 'uppercase',
          display: 'flex', alignItems: 'center', gap: 5, boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
        }}>
          {isLive ? (
            <><span style={{ width: 6, height: 6, borderRadius: '50%', background: '#fff' }} /> LIVE WEBINAR</>
          ) : isOnDemand ? (
            <><PlayCircleOutlined /> ON-DEMAND</>
          ) : isLandingPage ? (
            'Landing Page'
          ) : isEvent ? (
            item.webinar_date && new Date(item.webinar_date) < new Date() ? 'EVENT • CONCLUDED' : 'UPCOMING EVENT'
          ) : (
            item.content_type_name || item.content_type || ''
          )}
        </span>
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: isMobile ? 6 : 8, flexWrap: 'wrap' }}>
          {isCategoryPage ? (
            (item.category_name || item.content_type_name || item.content_type) && (
              <span style={{ fontSize: isMobile ? 10 : 11, fontWeight: 700, color: accent, letterSpacing: .5 }}>
                {formatContentTypeCategory(item)}
              </span>
            )
          ) : (
            item.category_name && (
              <span style={{ fontSize: isMobile ? 10 : 11, fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: .8 }}>
                {item.category_name}
              </span>
            )
          )}
          {isWebinar && item.hosted_by && (
            <span style={{ fontSize: isMobile ? 10 : 11, fontWeight: 600, color: darkMode ? '#cbd5e1' : '#475569' }}>
              • Hosted by <strong style={{ color: darkMode ? '#f1f5f9' : '#0f172a' }}>{item.hosted_by}</strong>
            </span>
          )}
          {isWebinar && item.platform && (
            <Tag color="blue" style={{ fontSize: 10, margin: 0 }}>{item.platform}</Tag>
          )}
        </div>

        <h3 style={{
          fontWeight: 700, fontSize: isMobile ? 15 : 16, color: darkMode ? '#f1f5f9' : '#0f172a', margin: '0 0 8px', lineHeight: 1.4,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
        }}>
          {item.title}
        </h3>

        <p style={{
          fontSize: isMobile ? 12 : 13, color: darkMode ? '#94a3b8' : '#64748b', lineHeight: 1.65, margin: '0 0 12px',
          display: '-webkit-box', WebkitLineClamp: isMobile ? 2 : 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
        }}>
          {item.short_description}
        </p>

        {/* Live Webinar Countdown preview line */}
        {isLive && item.webinar_date && (
          <div style={{ fontSize: 12, fontWeight: 600, color: '#ef4444', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ClockCircleOutlined /> Live Event: {formatWebinarDate(item.webinar_date)}
          </div>
        )}

        {/* Event Schedule preview line */}
        {isEvent && item.webinar_date && (
          <div style={{ fontSize: 12, fontWeight: 700, color: '#f59e0b', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <CalendarOutlined /> Scheduled Event: {formatWebinarDate(item.webinar_date)}
            {new Date(item.webinar_date) < new Date() && (
              <span style={{ fontSize: 10.5, fontWeight: 600, color: darkMode ? '#cbd5e1' : '#64748b', background: darkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0', padding: '1px 6px', borderRadius: 4, marginLeft: 2 }}>
                Concluded
              </span>
            )}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 12 : 16, fontSize: isMobile ? 11 : 12, color: darkMode ? '#94a3b8' : '#94a3b8', flexWrap: 'wrap' }}>
          <span
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              navigate(`/author/${getAuthorSlug(item)}`);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              cursor: 'pointer',
              color: darkMode ? '#93c5fd' : '#2563eb',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
            onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
            title="View Author Profile"
          >
            <UserOutlined style={{ fontSize: isMobile ? 10 : 11 }} />
            {item.first_name || 'TGS'} {item.last_name || 'Editorial'}
          </span>
          {((!isLive && !isEvent) || !item.webinar_date) && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <CalendarOutlined style={{ fontSize: isMobile ? 10 : 11 }} />
              {formatContentPublishDate(item)}
            </span>
          )}
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <EyeOutlined style={{ fontSize: isMobile ? 10 : 11 }} />
            {formatViewsToM(item.view_count)}
          </span>
          <span style={{
            marginLeft: isMobile ? 0 : 'auto', fontSize: isMobile ? 11 : 12, fontWeight: 700,
            color: isLive ? '#ef4444' : (isOnDemand ? '#3b82f6' : (isLandingPage ? '#6c5ce7' : (isEvent ? '#f59e0b' : accent))),
            display: 'flex', alignItems: 'center', gap: 4
          }}>
            {isLive ? '🔴 Register for Live Webinar →' : (isOnDemand ? '📹 Watch Video Recording →' : (isLandingPage ? '→ View Landing Page' : (isEvent ? '📅 Register for Event →' : '→ Read Article')))}
          </span>
        </div>
      </div>
    </a>
  );
};

// ── Sidebar Recent Post Item ─────────────────────────────────────────
const SidebarPost = ({ item, index = 0, navigate, accent, darkMode, isCategoryPage = false }) => {
  const isMobile = window.innerWidth < 768;
  const isLandingPage = isHtmlBuilderContent(item);
  const views = Number(item.views_count || item.view_count || 0);
  const targetRoute = resolveContentRoute(item);
  const targetUrl = targetRoute?.url || '#';

  return (
    <a 
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{ 
        display: 'flex', 
        flexDirection: 'row', 
        gap: isMobile ? 12 : 10, 
        padding: isMobile ? '10px 0' : '12px 0', 
        borderBottom: darkMode ? '1px solid #334155' : '1px solid #eef0f5', 
        cursor: 'pointer', 
        alignItems: 'flex-start',
        textDecoration: 'none',
        color: 'inherit'
      }}
      onMouseEnter={e => e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'}
      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
    >
      <div style={{ width: isMobile ? 80 : 64, height: isMobile ? 60 : 52, flexShrink: 0, borderRadius: 7, overflow: 'hidden', background: darkMode ? '#0f172a' : '#f1f5f9', position: 'relative' }}>
        {getBannerSrc(item.banner_image)
          ? <img src={getBannerSrc(item.banner_image)} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={e => { e.target.style.display = 'none'; }} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: isMobile ? 24 : 20 }}>{((item.content_type_name || item.content_type || '').toLowerCase() === 'event' || item.content_type_id === 5) ? '📅' : '📄'}</div>
        }
        {/* Trending Rank Pill */}
        <span style={{
          position: 'absolute',
          top: 3,
          left: 3,
          background: index === 0 ? 'linear-gradient(135deg, #ef4444 0%, #f59e0b 100%)' : 'rgba(15, 23, 42, 0.75)',
          color: '#fff',
          fontSize: 9,
          fontWeight: 800,
          padding: '1px 5px',
          borderRadius: 4,
          lineHeight: '12px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }}>
          {index === 0 && <FireOutlined style={{ fontSize: 8 }} />}#{index + 1}
        </span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h4 style={{
          fontWeight: 700, fontSize: isMobile ? 14 : 13, color: darkMode ? '#f1f5f9' : '#0f172a', margin: '0 0 3px', lineHeight: 1.4,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          transition: 'color .2s'
        }}
          onMouseEnter={e => e.currentTarget.style.color = isLandingPage ? '#6c5ce7' : accent}
          onMouseLeave={e => e.currentTarget.style.color = darkMode ? '#f1f5f9' : '#0f172a'}
        >
          {item.title}
        </h4>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: darkMode ? '#38bdf8' : '#0284c7', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <EyeOutlined style={{ fontSize: 11 }} /> {formatViewsToM(views)} views
          </span>
          {item.reading_time ? (
            <span style={{ fontSize: 10.5, color: darkMode ? '#94a3b8' : '#64748b', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <ClockCircleOutlined style={{ fontSize: 10 }} /> {item.reading_time} min read
            </span>
          ) : null}
          {isCategoryPage ? (
            (item.category_name || item.content_type_name || item.content_type) && (
              <span style={{ fontSize: 10, color: darkMode ? '#94a3b8' : '#64748b', background: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
                {formatContentTypeCategory(item)}
              </span>
            )
          ) : (
            item.category_name && (
              <span style={{ fontSize: 10, color: darkMode ? '#94a3b8' : '#64748b', background: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', padding: '1px 6px', borderRadius: 4 }}>
                {item.category_name}
              </span>
            )
          )}
        </div>
      </div>
    </a>
  );
};

// ── Main CategoryList Component ─────────────────────────────────────
const CategoryList = () => {
  const { slug: paramSlug, category: paramCategory, contentType: paramContentType } = useParams();
  const location = useLocation();
  const pathParts = location.pathname.split('/').filter(Boolean);
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const { showSuccess, showInfo, showError } = useFeedbackModal();
  const [windowWidth, setWindowWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200);

  const [contents, setContents] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [categoriesTree, setCategoriesTree] = useState([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [visibleCount, setVisibleCount] = useState(INITIAL_SHOW);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedContentType, setSelectedContentType] = useState(null);
  const [contentTypesTree, setContentTypesTree] = useState([]);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = windowWidth < 768;
  const isTablet = windowWidth >= 768 && windowWidth < 1024;
  const isTabletOrMobile = windowWidth < 1024;

  // Determine active contentType and active categorySlug from URL structure
  let activeContentType = null;
  let activeCategorySlug = null;
  let typeInfo = null;

  if (pathParts[0] === 'category' || pathParts[0] === 'industry' || pathParts[0] === 'industries') {
    activeCategorySlug = pathParts[1] || paramSlug || '';
  } else if (pathParts.length >= 2 && TYPE_MAP[pathParts[0]?.toLowerCase()]) {
    typeInfo = TYPE_MAP[pathParts[0]?.toLowerCase()];
    activeContentType = typeInfo.type;
    activeCategorySlug = pathParts[1] || paramCategory || '';
  } else if (pathParts.length === 1 && TYPE_MAP[pathParts[0]?.toLowerCase()]) {
    typeInfo = TYPE_MAP[pathParts[0]?.toLowerCase()];
    activeContentType = typeInfo.type;
  } else if (paramContentType && TYPE_MAP[paramContentType.toLowerCase()]) {
    typeInfo = TYPE_MAP[paramContentType.toLowerCase()];
    activeContentType = typeInfo.type;
    activeCategorySlug = paramCategory || paramSlug || '';
  } else {
    const fallbackSlug = paramSlug || pathParts[pathParts.length - 1] || '';
    if (TYPE_MAP[fallbackSlug.toLowerCase()]) {
      typeInfo = TYPE_MAP[fallbackSlug.toLowerCase()];
      activeContentType = typeInfo.type;
    } else {
      activeCategorySlug = fallbackSlug;
    }
  }

  const isCompositePage = Boolean(activeContentType && activeCategorySlug);
  const isCategoryPage = Boolean(activeCategorySlug);
  const findCategoryInTree = (nodes, rawSlug) => {
    if (!rawSlug || !Array.isArray(nodes)) return null;
    let decoded = String(rawSlug).trim().toLowerCase();
    try { decoded = decodeURIComponent(decoded); } catch (_) {}
    const normalized = decoded === 'healthcare' || decoded === 'healthcare-it'
      ? 'healthtech'
      : decoded === 'hrtech'
        ? 'hr-tech'
        : decoded;
    for (const node of nodes) {
      const nodeSlug = (node.slug || '').trim().toLowerCase();
      if (nodeSlug === decoded || nodeSlug === normalized) return node;
      if (Array.isArray(node.children) && node.children.length > 0) {
        const childMatch = findCategoryInTree(node.children, rawSlug);
        if (childMatch) return childMatch;
      }
    }
    return null;
  };
  const matchedCategory = findCategoryInTree(categoriesTree, activeCategorySlug);
  const isCategoryNotFound =
    categoriesLoaded &&
    isCategoryPage &&
    categoriesTree.length > 0 &&
    !matchedCategory;
  const categoryTitle = activeCategorySlug
    ? (CUSTOM_TITLES[activeCategorySlug.toLowerCase()]
      || matchedCategory?.name
      || activeCategorySlug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()))
    : '';

  const accent = (activeCategorySlug && CATEGORY_ACCENT_MAP[activeCategorySlug.toLowerCase()])
    || typeInfo?.accent
    || '#0AAEEF';

  let pageTitle = 'Articles';
  if (isCompositePage && typeInfo) {
    pageTitle = `${categoryTitle} ${typeInfo.title}`;
  } else if (typeInfo) {
    pageTitle = typeInfo.title;
  } else if (activeCategorySlug) {
    pageTitle = categoryTitle || 'Articles';
  }

  const trendingTitle = isCompositePage
    ? `Trending ${pageTitle}`
    : (typeInfo?.title ? `Trending ${typeInfo.title}` : (categoryTitle ? `Trending ${categoryTitle}` : 'Trending Articles'));

  useEffect(() => {
    setCurrentPage(1);
    setVisibleCount(INITIAL_SHOW);
    setSearchTerm('');
    setSelectedCategory(null);
    setSelectedContentType(null);
    setCategoriesLoaded(false);
    fetchSidebar();
  }, [location.pathname]);

  useEffect(() => {
    setVisibleCount(INITIAL_SHOW);
    fetchMainList();
  }, [location.pathname, currentPage, selectedCategory, selectedContentType]);

  const fetchSidebar = async () => {
    try {
      const trendingParams = {
        status: 'published',
        limit: 5,
        sort_by: 'views',
      };
      if (activeContentType) trendingParams.content_type = activeContentType;
      if (activeCategorySlug) trendingParams.category = activeCategorySlug;

      const catCountParams = activeContentType ? { content_type: activeContentType } : {};
      const ctCountParams = activeCategorySlug ? { category: activeCategorySlug } : {};

      const requests = [
        axios.get('/api/public/content', { params: trendingParams }),
        axios.get('/api/public/categories-with-count', { params: catCountParams }),
      ];

      if (activeCategorySlug || !typeInfo) {
        requests.push(axios.get('/api/public/content-types-with-count', { params: ctCountParams }));
      }

      const results = await Promise.all(requests);
      const recentRes = results[0];
      const catRes = results[1];
      const ctRes = results[2];
      let trendingList = recentRes.data?.data || [];
      if (activeContentType === 'event' && trendingList.length === 0) {
        try {
          const evTrendRes = await axios.get('/api/public/events', {
            params: { timeline: 'upcoming', page: 1, limit: 5 }
          });
          trendingList = (evTrendRes.data?.events || []).map(normalizePublicEventItem);
        } catch (evTrendErr) {
          console.warn('Events trending fetch error:', evTrendErr);
        }
      } else if (trendingList.length < 3) {
        try {
          const fallbackParams = {
            status: 'published',
            limit: 5,
            sort_by: 'views',
          };
          if (activeContentType) fallbackParams.content_type = activeContentType;
          else if (activeCategorySlug) fallbackParams.category = activeCategorySlug;

          const fallbackRes = await axios.get('/api/public/content', { params: fallbackParams });
          const existingIds = new Set(trendingList.map(d => d.id));
          for (const it of fallbackRes.data?.data || []) {
            if (!existingIds.has(it.id)) {
              trendingList.push(it);
              existingIds.add(it.id);
              if (trendingList.length >= 5) break;
            }
          }
        } catch (fbErr) {
          console.warn('Fallback trending fetch error:', fbErr);
        }
      }
      // Filter out concluded events and live sessions from trending posts
      trendingList = (trendingList || []).filter(item => {
        const isEv = (item.content_type === 'event' || item.content_type_slug === 'event' || item.content_type_id === 5 || typeInfo?.type === 'event');
        if (isEv && item.webinar_date && new Date(item.webinar_date) < new Date()) return false;
        const isLiveWeb = (item.content_type === 'webinar' || item.content_type_slug === 'webinar' || item.content_type_id === 4 || typeInfo?.type === 'webinar') && (item.webinar_type === 'live' || !item.webinar_type);
        if (isLiveWeb && item.webinar_date && new Date(item.webinar_date) < new Date()) return false;
        return true;
      });

      setRecentPosts(trendingList);
      setCategoriesTree(catRes.data || []);
      if (ctRes?.data) {
        setContentTypesTree(ctRes.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCategoriesLoaded(true);
    }
  };

  const fetchMainList = async () => {
    setLoading(true);
    try {
      const params = { status: 'published', limit: PAGE_SIZE, offset: (currentPage - 1) * PAGE_SIZE };
      if (activeContentType) {
        params.content_type = activeContentType;
      }
      if (activeCategorySlug) {
        params.category = activeCategorySlug;
      }

      if (selectedCategory) {
        params.category = selectedCategory;
      }
      if (selectedContentType) {
        params.content_type = selectedContentType;
      }

      const effectiveType = selectedContentType || activeContentType;
      if (effectiveType === 'event') {
        const eventsRes = await axios.get('/api/public/events', {
          params: { timeline: 'upcoming', page: currentPage, limit: PAGE_SIZE }
        });
        const mappedEvents = (eventsRes.data?.events || []).map(normalizePublicEventItem);
        setContents(mappedEvents);
        setTotal(eventsRes.data?.pagination?.total ?? mappedEvents.length);
        return;
      }

      const mainRes = await axios.get('/api/public/content', { params });
      setContents(mainRes.data?.data || []);
      setTotal(mainRes.data?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Filter contents by inline search term and omit concluded events & live sessions
  const rawContents = Array.isArray(contents) ? contents : [];
  const safeContents = rawContents.filter(item => {
    const isEvent = (
      item.content_type === 'event' || item.content_type_slug === 'event' ||
      item.content_type_id === 5 || (typeInfo && typeInfo.type === 'event')
    );
    // Hide events whose scheduled date has concluded
    if (isEvent && item.webinar_date && new Date(item.webinar_date) < new Date()) {
      return false;
    }

    const isLiveWebinar = (
      item.content_type === 'webinar' || item.content_type_slug === 'webinar' ||
      item.content_type_id === 4 || (typeInfo && typeInfo.type === 'webinar')
    ) && (item.webinar_type === 'live' || !item.webinar_type);

    // Only hide live webinars whose live broadcast has concluded
    if (isLiveWebinar && item.webinar_date && new Date(item.webinar_date) < new Date()) {
      return false;
    }
    return true;
  });
  const filteredContents = safeContents.filter(item => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      (item.title && item.title.toLowerCase().includes(q)) ||
      (item.short_description && item.short_description.toLowerCase().includes(q)) ||
      (item.category_name && item.category_name.toLowerCase().includes(q))
    );
  });

  const featuredPost = safeContents[0];

  if (isCategoryNotFound) {
    return (
      <div style={{
        background: darkMode ? '#0f172a' : '#f8fafc',
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
      }}>
        <div style={{
          maxWidth: 520,
          width: '100%',
          textAlign: 'center',
          background: darkMode ? '#1e293b' : '#ffffff',
          border: `1px solid ${darkMode ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}`,
          borderRadius: 16,
          padding: '40px 28px',
          boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
        }}>
          <div style={{ fontSize: 48, fontWeight: 800, color: '#0AAEEF', lineHeight: 1, marginBottom: 12 }}>404</div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: darkMode ? '#f8fafc' : '#0f172a', marginBottom: 10 }}>
            Category Not Found
          </h1>
          <p style={{ fontSize: 15, color: darkMode ? '#94a3b8' : '#64748b', marginBottom: 24, lineHeight: 1.6 }}>
            The category you are looking for does not exist or may have been moved.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button type="primary" onClick={() => navigate('/')} style={{ borderRadius: 8, height: 40, fontWeight: 600 }}>
              Back to Home
            </Button>
            <Button onClick={() => navigate('/articles')} style={{ borderRadius: 8, height: 40, fontWeight: 600 }}>
              Browse All Articles
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: darkMode ? '#0f172a' : '#f8fafc', minHeight: '100vh' }}>

      {/* ── Redesigned Modern Executive Publishing Hero Header ── */}
      <PublishingHeroHeader
        title={pageTitle}
        accent={accent}
        totalCount={total}
        featuredPost={featuredPost}
        navigate={navigate}
        darkMode={darkMode}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        isMobile={isMobile}
        isTablet={isTablet}
        isTabletOrMobile={isTabletOrMobile}
        isCategoryPage={isCategoryPage}
      />

      {/* ── Content Area ── */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: isMobile ? '24px 16px' : '40px 24px', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ display: 'flex', gap: isMobile ? 24 : 40, alignItems: 'flex-start', flexDirection: isTabletOrMobile ? 'column' : 'row', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }} className="cat-layout">

          {/* ── Main List Column ── */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>

            {/* Horizontal Categories */}
            <div style={{ marginBottom: isMobile ? 16 : 24, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
              <style>{`
                .topic-cat-pill {
                  transition: all 0.2s ease;
                }
                .topic-cat-pill:hover, .topic-cat-pill.is-active {
                  background: ${accent} !important;
                  color: #ffffff !important;
                  border-color: ${accent} !important;
                  box-shadow: 0 4px 12px ${accent}33;
                }
                .topic-cat-pill:hover .topic-cat-count, .topic-cat-pill.is-active .topic-cat-count {
                  background: #ffffff !important;
                  color: ${accent} !important;
                }
              `}</style>
              <div style={{ fontWeight: 700, fontSize: isMobile ? 13 : 14, color: darkMode ? '#94a3b8' : '#64748b', marginBottom: isMobile ? 10 : 12, textTransform: 'uppercase', letterSpacing: 1 }}>
                {typeInfo ? 'Explore Topics & Categories' : `Browse ${pageTitle} by Content Type`}
              </div>
              <div style={{ display: 'flex', gap: isMobile ? 8 : 10, overflowX: 'auto', paddingBottom: 10, scrollbarWidth: 'thin', width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
                {loading
                  ? <Skeleton active paragraph={{ rows: 1 }} />
                  : typeInfo ? (
                      // ── INSIGHTS & RESOURCES: In-place Category Filter Pills ──
                      (() => {
                        const totalCatCount = categoriesTree.reduce((sum, parent) => sum + (Number(parent.count) || 0), 0);
                        const currentCatFilter = selectedCategory || (isCompositePage ? activeCategorySlug : null);
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (isCompositePage) {
                                  navigate('/' + (pathParts[0] || 'articles'));
                                } else if (selectedCategory) {
                                  setSelectedCategory(null);
                                  setCurrentPage(1);
                                }
                              }}
                              className={`topic-cat-pill ${!currentCatFilter ? 'is-active' : ''}`}
                              style={{
                                padding: isMobile ? '6px 12px' : '8px 16px',
                                background: !currentCatFilter ? accent : (darkMode ? '#1e293b' : '#fff'),
                                border: `1.5px solid ${!currentCatFilter ? accent : `${accent}33`}`,
                                borderRadius: 20,
                                fontSize: isMobile ? 12 : 13,
                                fontWeight: 600,
                                color: !currentCatFilter ? '#fff' : (darkMode ? '#f1f5f9' : '#0f172a'),
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexShrink: 0
                              }}
                            >
                              All {typeInfo?.title || 'Articles'}
                              <span
                                className="topic-cat-count"
                                style={{
                                  fontSize: isMobile ? 10 : 11,
                                  fontWeight: 700,
                                  background: !currentCatFilter ? '#ffffff' : `${accent}18`,
                                  color: accent,
                                  borderRadius: 12,
                                  padding: '1px 6px',
                                  minWidth: 20,
                                  textAlign: 'center',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                {totalCatCount !== undefined && totalCatCount !== null ? totalCatCount : (filteredContents.length === 0 ? 0 : total)}
                              </span>
                            </button>

                            {categoriesTree.filter(parent => parent.count > 0).map(parent => {
                              const isActive = (currentCatFilter || '').toLowerCase() === (parent.slug || '').toLowerCase();
                              return (
                                <button
                                  key={parent.id}
                                  type="button"
                                  onClick={() => {
                                    if (isCompositePage) {
                                      navigate('/' + (pathParts[0] || 'articles') + '/' + parent.slug);
                                    } else {
                                      setSelectedCategory(prev => prev === parent.slug ? null : parent.slug);
                                      setCurrentPage(1);
                                    }
                                  }}
                                  className={`topic-cat-pill ${isActive ? 'is-active' : ''}`}
                                  style={{
                                    padding: isMobile ? '6px 12px' : '8px 16px',
                                    background: isActive ? accent : (darkMode ? '#1e293b' : '#fff'),
                                    border: `1.5px solid ${isActive ? accent : `${accent}33`}`,
                                    borderRadius: 20,
                                    fontSize: isMobile ? 12 : 13,
                                    fontWeight: 600,
                                    color: isActive ? '#fff' : (darkMode ? '#f1f5f9' : '#0f172a'),
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    flexShrink: 0
                                  }}
                                >
                                  {parent.name}
                                  <span
                                    className="topic-cat-count"
                                    style={{
                                      fontSize: isMobile ? 10 : 11,
                                      fontWeight: 700,
                                      background: isActive ? '#ffffff' : `${accent}18`,
                                      color: accent,
                                      borderRadius: 12,
                                      padding: '1px 6px',
                                      minWidth: 20,
                                      textAlign: 'center',
                                      transition: 'all 0.2s ease'
                                    }}
                                  >
                                    {parent.count}
                                  </span>
                                </button>
                              );
                            })}
                          </>
                        );
                      })()
                    ) : (
                      // ── TECHNOLOGY & INDUSTRY: In-place Content Type Filter Pills ──
                      (() => {
                        const availableTypes = contentTypesTree.filter(ct => ct.count > 0);
                        const typesToRender = availableTypes.length > 0 ? availableTypes : contentTypesTree;
                        const totalTypesCount = typesToRender.reduce((sum, ct) => sum + (Number(ct.count) || 0), 0);
                        return (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedContentType) {
                                  setSelectedContentType(null);
                                  setCurrentPage(1);
                                }
                              }}
                              className={`topic-cat-pill ${!selectedContentType ? 'is-active' : ''}`}
                              style={{
                                padding: isMobile ? '6px 12px' : '8px 16px',
                                background: !selectedContentType ? accent : (darkMode ? '#1e293b' : '#fff'),
                                border: `1.5px solid ${!selectedContentType ? accent : `${accent}33`}`,
                                borderRadius: 20,
                                fontSize: isMobile ? 12 : 13,
                                fontWeight: 600,
                                color: !selectedContentType ? '#fff' : (darkMode ? '#f1f5f9' : '#0f172a'),
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexShrink: 0
                              }}
                            >
                              All Formats
                              <span
                                className="topic-cat-count"
                                style={{
                                  fontSize: isMobile ? 10 : 11,
                                  fontWeight: 700,
                                  background: !selectedContentType ? '#ffffff' : `${accent}18`,
                                  color: accent,
                                  borderRadius: 12,
                                  padding: '1px 6px',
                                  minWidth: 20,
                                  textAlign: 'center',
                                  transition: 'all 0.2s ease'
                                }}
                              >
                                {totalTypesCount || total}
                              </span>
                            </button>

                            {typesToRender.map(ct => {
                              const isActive = selectedContentType === ct.slug;
                              return (
                                <button
                                  key={ct.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedContentType(prev => prev === ct.slug ? null : ct.slug);
                                    setCurrentPage(1);
                                  }}
                                  className={`topic-cat-pill ${isActive ? 'is-active' : ''}`}
                                  style={{
                                    padding: isMobile ? '6px 12px' : '8px 16px',
                                    background: isActive ? accent : (darkMode ? '#1e293b' : '#fff'),
                                    border: `1.5px solid ${isActive ? accent : `${accent}33`}`,
                                    borderRadius: 20,
                                    fontSize: isMobile ? 12 : 13,
                                    fontWeight: 600,
                                    color: isActive ? '#fff' : (darkMode ? '#f1f5f9' : '#0f172a'),
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    flexShrink: 0
                                  }}
                                >
                                  {ct.name}
                                  <span
                                    className="topic-cat-count"
                                    style={{
                                      fontSize: isMobile ? 10 : 11,
                                      fontWeight: 700,
                                      background: isActive ? '#ffffff' : `${accent}18`,
                                      color: accent,
                                      borderRadius: 12,
                                      padding: '1px 6px',
                                      minWidth: 20,
                                      textAlign: 'center',
                                      transition: 'all 0.2s ease'
                                    }}
                                  >
                                    {ct.count}
                                  </span>
                                </button>
                              );
                            })}
                          </>
                        );
                      })()
                    )
                }
              </div>
            </div>

            {/* Title & Count bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, paddingBottom: isMobile ? 12 : 16, borderBottom: `3px solid ${accent}`, flexShrink: 0, width: '100%', maxWidth: '100%', boxSizing: 'border-box' }}>
              <span style={{ fontWeight: 800, fontSize: isMobile ? 16 : 18, color: darkMode ? '#f1f5f9' : '#0f172a', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {searchTerm
                  ? `Search Results for "${searchTerm}"`
                  : selectedCategory
                    ? `Latest ${pageTitle}: ${categoriesTree.find(c => c.slug === selectedCategory)?.name || selectedCategory}`
                    : selectedContentType
                      ? `Latest ${pageTitle}: ${contentTypesTree.find(c => c.slug === selectedContentType)?.name || selectedContentType}`
                      : `Latest ${pageTitle}`}
                {(selectedCategory || selectedContentType) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory(null);
                      setSelectedContentType(null);
                      setCurrentPage(1);
                    }}
                    title="Clear filter"
                    style={{
                      background: darkMode ? 'rgba(239, 68, 68, 0.2)' : '#fee2e2',
                      color: '#ef4444',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      borderRadius: 12,
                      padding: '2px 8px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4
                    }}
                  >
                    Clear Filter ✕
                  </button>
                )}
              </span>
              <span style={{ fontSize: isMobile ? 12 : 13, color: darkMode ? '#94a3b8' : '#94a3b8' }}>
                {filteredContents.length === 0 ? 0 : total} {selectedContentType ? (contentTypesTree.find(c => c.slug === selectedContentType)?.name || 'items') : (typeInfo ? pageTitle.toLowerCase() : 'items')} found
              </span>
            </div>

            {/* Articles List */}
            <div>
              {loading
                ? <Skeleton active paragraph={{ rows: 6 }} />
                : filteredContents.length === 0
                  ? <div style={{ textAlign: 'center', padding: isMobile ? '40px 0' : '60px 0', color: darkMode ? '#94a3b8' : '#94a3b8', fontSize: isMobile ? 14 : 15 }}>{searchTerm ? 'No articles matched your search query.' : (typeInfo?.type === 'event' || pageTitle.toLowerCase().includes('event')) ? 'No upcoming events scheduled right now.' : `No articles published yet in ${pageTitle}.`}</div>
                  : filteredContents.slice(0, visibleCount).map(item => (
                    <ListItem key={item.id} item={item} navigate={navigate} accent={accent} darkMode={darkMode} isMobile={isMobile} isCategoryPage={isCategoryPage} />
                  ))
              }
            </div>

            {/* See More button */}
            {!loading && filteredContents.length > 0 && visibleCount < filteredContents.length && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: isMobile ? 20 : 24 }}>
                <button
                  onClick={() => setVisibleCount(v => Math.min(v + SEE_MORE_STEP, filteredContents.length))}
                  style={{ padding: isMobile ? '10px 28px' : '11px 36px', background: darkMode ? '#1e293b' : '#fff', color: accent, border: `2px solid ${accent}`, borderRadius: 30, fontWeight: 700, fontSize: isMobile ? 13 : 14, cursor: 'pointer', transition: 'all .2s', display: 'flex', alignItems: 'center', gap: 8 }}
                  onMouseEnter={e => { e.currentTarget.style.background = accent; e.currentTarget.style.color = '#fff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = darkMode ? '#1e293b' : '#fff'; e.currentTarget.style.color = accent; }}
                >
                  Load More Articles
                </button>
              </div>
            )}

            {/* Pagination */}
            {!loading && total > PAGE_SIZE && visibleCount >= filteredContents.length && (
              <div style={{ marginTop: isMobile ? 16 : 24, display: 'flex', justifyContent: 'center' }}>
                <Pagination
                  current={currentPage}
                  total={total}
                  pageSize={PAGE_SIZE}
                  onChange={page => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  showSizeChanger={false}
                  showTotal={isMobile ? false : t => `Total ${t} articles`}
                  simple={isMobile}
                  size={isMobile ? 'small' : 'default'}
                />
              </div>
            )}
          </div>

          {/* ── Sidebar (Tablet & Desktop) ── */}
          {!isMobile && (
            <div style={{ width: isTablet ? '100%' : 300, maxWidth: '100%', flexShrink: isTablet ? 1 : 0, boxSizing: 'border-box' }} className="cat-sidebar">
              {/* Newsletter Box */}
              <div style={{
                background: 'linear-gradient(135deg, #0AAEEF 0%, #0284C7 50%, #0369A1 100%)',
                borderRadius: 16,
                padding: '24px',
                boxShadow: '0 4px 20px rgba(10, 174, 239, 0.3)',
                position: 'relative',
                overflow: 'hidden',
                marginBottom: 24
              }}>
                <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <ReadOutlined style={{ color: '#fff', fontSize: 18 }} />
                  <span style={{ fontWeight: 800, fontSize: 13, color: '#fff', letterSpacing: 1.5, textTransform: 'uppercase' }}>
                    Executive Digest
                  </span>
                </div>

                <div style={{ position: 'relative', zIndex: 1, fontSize: 15, color: '#fff', fontWeight: 700, marginBottom: 16, lineHeight: 1.4 }}>
                  Subscribe to Weekly Tech Intelligence
                </div>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const emailVal = (e.target.email.value || '').trim();
                  if (!emailVal || !emailVal.includes('@')) {
                    alert('Please enter a valid email address');
                    return;
                  }
                  try {
                    // Determine if this is a topic page (technology/industry) or general listing page
                    const effectiveSlug = activeCategorySlug || paramSlug || '';
                    const matchedCat = matchedCategory || categoriesTree.find(c => (c.slug || '').toLowerCase() === effectiveSlug.toLowerCase() || String(c.id) === String(selectedCategory));
                    let subSource = 'articles';
                    let interestType = 'general';
                    let interestValue = 'all';

                    if (isCategoryPage || matchedCat) {
                      interestType = matchedCat?.type || 'technology';
                      interestValue = matchedCat?.slug || effectiveSlug || 'all';
                      subSource = interestType === 'industry' ? 'industry_page' : 'technology_page';
                    } else if (activeContentType || paramContentType || effectiveSlug) {
                      subSource = String(activeContentType || paramContentType || effectiveSlug).replace(/-/g, '_');
                    }

                    const res = await axios.post('/api/public/newsletter', {
                      email: emailVal,
                      source: subSource,
                      source_page_url: typeof window !== 'undefined' ? window.location.href : null,
                      source_page_title: typeof document !== 'undefined' ? document.title : null,
                      interest_type: interestType,
                      interest_value: interestValue
                    });
                    if (res.data?.alreadySubscribed) {
                      showInfo(
                        'Already Subscribed 📬',
                        res.data?.message || 'This email address is already subscribed to our newsletter.'
                      );
                      return;
                    }
                    showSuccess(
                      'Subscribed Successfully! 🎉',
                      res.data?.message || 'Thank you for subscribing to TGS Tech Info! We have sent a confirmation email to your inbox.'
                    );
                    e.target.email.value = '';
                  } catch (error) {
                    const errMsg = error.response?.data?.message;
                    const isAlreadySub = error.response?.status === 409 || error.response?.data?.alreadySubscribed || (errMsg && errMsg.toLowerCase().includes('already subscribed'));
                    if (isAlreadySub) {
                      showInfo(
                        'Already Subscribed 📬',
                        errMsg || 'This email address is already subscribed to our newsletter.'
                      );
                    } else if (error.response?.status === 400) {
                      showError(
                        'Invalid Email Address',
                        errMsg || 'Please enter a valid business email address.'
                      );
                    } else {
                      showError(
                        'Subscription Notice',
                        errMsg || 'Failed to complete subscription. Please try again.'
                      );
                    }
                  }
                }} style={{ position: 'relative', zIndex: 1, display: 'flex', gap: 8 }}>
                  <input
                    type="email"
                    name="email"
                    placeholder="Enter corporate email..."
                    required
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: 'none',
                      background: 'rgba(255,255,255,0.95)',
                      color: '#1f2937',
                      fontSize: 12,
                      outline: 'none',
                      fontWeight: 500
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '10px 16px',
                      background: '#0F172A',
                      color: '#fff',
                      border: 'none',
                      borderRadius: 8,
                      cursor: 'pointer',
                      fontWeight: 700,
                      fontSize: 12
                    }}
                  >
                    Join
                  </button>
                </form>
              </div>

              {/* Recent Posts Card */}
              <div style={{ background: darkMode ? '#1e293b' : '#fff', borderRadius: 14, padding: '20px', boxShadow: darkMode ? '0 2px 16px rgba(0,0,0,.3)' : '0 2px 16px rgba(0,0,0,.06)', border: darkMode ? '1px solid #334155' : '1px solid #eef0f5' }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: accent, marginBottom: 4, paddingBottom: 12, borderBottom: `2px solid ${accent}22`, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FireOutlined /> {trendingTitle}
                </div>
                {loading
                  ? <Skeleton active paragraph={{ rows: 6 }} />
                  : recentPosts.length === 0
                    ? <div style={{ textAlign: 'center', padding: '24px 12px', fontSize: 13, color: darkMode ? '#94a3b8' : '#64748b' }}>
                        No upcoming {trendingTitle.toLowerCase()} at this time.
                      </div>
                    : recentPosts.map((item, index) => (
                      <SidebarPost key={item.id} item={item} index={index} navigate={navigate} accent={accent} darkMode={darkMode} isCategoryPage={isCategoryPage} />
                    ))
                }
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
};

export default CategoryList;
