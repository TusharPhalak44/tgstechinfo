// Home.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Tag, Skeleton, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarOutlined, EyeOutlined, ArrowRightOutlined,
  CloseOutlined, FireOutlined,
  ReadOutlined, TeamOutlined,
  PlayCircleOutlined, MailOutlined
} from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import { useTheme } from '../../context/ThemeContext';
import { navigateContentItem, resolveContentRoute } from '../../lib/contentRoute';
import { formatContentPublishDate, sortContentByDate } from '../../utils/dateHelper';
import { formatViewsToM } from '../../utils/numberHelper';
import { COUNTRY_CODES as _COUNTRY_CODES, validateProfessionalEmail } from '../../utils/countryCodes';
import { useFeedbackModal } from '../../context/FeedbackModalContext';
import HomeShowcaseSection from './HomeShowcaseSection';
import ExpertInterviewsSection from './ExpertInterviewsSection';
import FeaturedArticlesSection from './FeaturedArticlesSection';
import ByTheNumbersSection from './ByTheNumbersSection';
import RelatedPostsSection from './RelatedPostsSection';
import CaseStudiesSection from './CaseStudiesSection';
import WhyChooseUsSection from './WhyChooseUsSection';
import PublishingSolutionsSection from './PublishingSolutionsSection';
import HomepageSnowfall from './HomepageSnowfall';

// Newsletter Subscribe Form Component
const NewsletterSubscribeForm = ({ darkMode = false, variant = 'default' }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { showSuccess, showInfo, showError } = useFeedbackModal();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      showError('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post('/api/public/newsletter', {
        email: email.trim(),
        source: 'homepage',
        source_page_url: typeof window !== 'undefined' ? window.location.href : null,
        source_page_title: typeof document !== 'undefined' ? document.title : null,
        interest_type: 'general',
        interest_value: 'all'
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
      setEmail('');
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
    } finally {
      setLoading(false);
    }
  };

  if (variant === 'showcase') {
    return (
      <form onSubmit={handleSubmit} className="tgs-cta-form">
        <span className="tgs-cta-input-icon" aria-hidden="true">
          <MailOutlined />
        </span>
        <input
          type="email"
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          required
          aria-label="Email address"
          className="tgs-cta-input"
        />
        <button
          type="submit"
          disabled={loading}
          className="tgs-cta-btn"
        >
          {loading ? 'Subscribing...' : 'Subscribe Free'}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="newsletter-form" style={{
      display: 'flex',
      gap: 10,
      maxWidth: 440,
      margin: '0 auto',
      flexWrap: 'wrap',
      justifyContent: 'center'
    }}>
      <input
        type="email"
        placeholder="Enter your email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={loading}
        required
        className="newsletter-input"
        style={{
          flex: 1,
          minWidth: 200,
          padding: '12px 18px',
          borderRadius: 10,
          border: 'none',
          fontSize: 14,
          outline: 'none',
          background: darkMode ? 'rgba(255,255,255,.95)' : 'var(--color-surface)',
          color: darkMode ? '#333' : 'var(--color-heading)'
        }}
      />
      <button
        type="submit"
        disabled={loading}
        className="newsletter-btn"
        style={{
          padding: '12px 24px',
          borderRadius: 10,
          border: 'none',
          background: darkMode ? '#F7941D' : 'var(--color-accent)',
          color: '#fff',
          fontWeight: 600,
          fontSize: 14,
          cursor: loading ? 'not-allowed' : 'pointer',
          whiteSpace: 'nowrap',
          opacity: loading ? 0.7 : 1,
          boxShadow: darkMode ? '0 4px 16px rgba(247, 148, 29, 0.4)' : '0 4px 16px rgba(247, 148, 29, 0.3)',
          transition: 'all 0.3s ease'
        }}
        onMouseEnter={e => {
          if (!loading) {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = darkMode ? '0 6px 20px rgba(247, 148, 29, 0.5)' : '0 6px 20px rgba(247, 148, 29, 0.4)';
          }
        }}
        onMouseLeave={e => {
          if (!loading) {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = darkMode ? '0 4px 16px rgba(247, 148, 29, 0.4)' : '0 4px 16px rgba(247, 148, 29, 0.3)';
          }
        }}
      >
        {loading ? 'Subscribing...' : 'Subscribe Free'}
      </button>
    </form>
  );
};

// ── Scroll-reveal hook ──────────────────────────────────────────
const useReveal = () => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
};

// ── Lightbox ────────────────────────────────────────────────────
const Lightbox = ({ src, alt, onClose }) => (
  <div onClick={onClose} style={{
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.9)',
    zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
  }}>
    <button onClick={onClose} style={{
      position: 'absolute', top: 18, right: 22, background: 'none',
      border: 'none', color: '#fff', fontSize: 28, cursor: 'pointer'
    }}><CloseOutlined /></button>
    <img src={src} alt={alt} onClick={e => e.stopPropagation()}
      style={{ maxWidth: '92vw', maxHeight: '90vh', objectFit: 'contain', borderRadius: 10 }} />
  </div>
);

// ── Helper: detect HTML builder or file-based landing page content ──────────────────────────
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

// ── Category chip nav ────────────────────────────────────────────
const CAT_TABS = [
  { label: 'AI & ML', key: 'artificial-intelligence', param: 'category', color: 'var(--color-primary)' },
  { label: 'Cybersecurity', key: 'cybersecurity', param: 'category', color: 'var(--color-primary)' },
  { label: 'Cloud', key: 'cloud-computing', param: 'category', color: 'var(--color-primary)' },
  { label: 'DevOps', key: 'devops', param: 'category', color: 'var(--color-primary)' },
  { label: 'Data Analytics', key: 'data-analytics', param: 'category', color: 'var(--color-primary)' },
  { label: 'ITech', key: 'itech', param: 'category', color: 'var(--color-primary)' },
  { label: 'FinTech', key: 'fintech', param: 'category', color: 'var(--color-primary)' },
  { label: 'HRTech', key: 'hr-tech', param: 'category', color: 'var(--color-primary)' },
  { label: 'MarTech', key: 'martech', param: 'category', color: 'var(--color-primary)' },
  { label: 'HealthTech', key: 'healthtech', param: 'category', color: 'var(--color-primary)' },
  { label: 'EdTech', key: 'edtech', param: 'category', color: 'var(--color-primary)' },
  { label: 'Interviews', key: 'interview', param: 'content_type', color: 'var(--color-primary)' },
];

// ── TGS Tech Info Platform Pillars (Concept Showcase) ──
const PIPELINE_CARDS = [
  {
    step: '01',
    tag: 'EXPLORE & READ',
    status: '1,200+ INSIGHTS',
    title: 'Read Deep Tech Insights',
    desc: 'Enterprise Tech • AI & Cloud • Cybersecurity • Software Reviews',
    subtitle: 'Stay ahead with daily research-backed tech articles, analysis, and breaking news.',
    accentColor: '#38BDF8',
    leftHeader: 'Free Knowledge',
    leftSubtitle: 'Curated Topics',
    leftTitle: '14+ Tech Categories',
    leftDesc: 'In-depth coverage of AI, Cloud Infrastructure, HR Tech, ERP & Cybersecurity.',
    leftBadges: ['1,200+ Articles', 'Fact-Checked', 'Free Access'],
    rightHeader: 'Value For You',
    rightSubtitle: 'Always Ahead',
    rightTitle: 'Make Smarter Decisions',
    rightDesc: 'Actionable takeaways designed for developers, IT managers & technology leaders.',
    rightBadges: ['3-5 Min Reads', 'Zero Clickbait', 'Expert Verified ✓'],
  },
  {
    step: '02',
    tag: 'BECOME AN AUTHOR',
    status: 'OPEN TO ALL',
    title: 'Publish Your Own Content',
    desc: 'Open Contributor Community • Visual Builder • Global Byline',
    subtitle: 'Write and submit your insights. Get published with your own permanent author byline.',
    accentColor: '#F59E0B',
    leftHeader: 'Write & Submit',
    leftSubtitle: 'Author Studio',
    leftTitle: 'Draft in Rich Editor',
    leftDesc: 'Submit blogs, tutorials, and opinion pieces with formatting, images & code blocks.',
    leftBadges: ['Fast 24h Review', 'SEO Optimized', 'Easy Editor'],
    rightHeader: 'Your Recognition',
    rightSubtitle: 'Global Reach',
    rightTitle: 'Reach 2.4M+ Global Readers',
    rightDesc: 'Build your industry authority, verified author profile, and expand professional network.',
    rightBadges: ['Permanent Byline ✓', 'Author Profile', 'Social Reach'],
  },
  {
    step: '03',
    tag: 'BUYING DECISIONS',
    status: 'DATA-DRIVEN',
    title: 'Comparison Reports & Guides',
    desc: 'HR Tech • ERP • CRM • Cloud & DevOps Software Evaluations',
    subtitle: 'Unbiased side-by-side software evaluations to help companies pick the right tools.',
    accentColor: '#10B981',
    leftHeader: 'Software Matrix',
    leftSubtitle: 'Direct Evaluation',
    leftTitle: 'Side-by-Side Analysis',
    leftDesc: 'Compare top tools: ADP vs Paylocity, Workday vs SAP, NetSuite vs Sage & more.',
    leftBadges: ['Feature Matrix', 'Transparent Pricing', 'Pros & Cons'],
    rightHeader: 'Buyer Confidence',
    rightSubtitle: 'Save Months',
    rightTitle: 'Choose The Right Tech Stack',
    rightDesc: 'Data-backed comparisons and consultation requests ensure confident buying decisions.',
    rightBadges: ['Zero Guesswork', 'Free Consultation', 'ROI Evaluated ✓'],
  },
  {
    step: '04',
    tag: 'FOR TECH BRANDS',
    status: 'LEAD ENGINE',
    title: 'Whitepapers & B2B Enquiries',
    desc: 'Free Research Downloads • In-depth Case Studies • B2B Enquiry Engine',
    subtitle: 'Download research papers for free, or publish your whitepaper to capture leads.',
    accentColor: '#F7941D',
    leftHeader: 'Research Library',
    leftSubtitle: 'Free Access',
    leftTitle: 'Download Whitepapers',
    leftDesc: 'Access downloadable enterprise guides, vendor whitepapers, and customer case studies.',
    leftBadges: ['Free PDF Access', 'Real Case Studies', 'Deep Research'],
    rightHeader: 'B2B Lead Engine',
    rightSubtitle: 'CRM Connected',
    rightTitle: 'Connect With Tech Buyers',
    rightDesc: 'Tech companies capture high-intent enquiries from verified enterprise decision makers.',
    rightBadges: ['Verified CXO Leads ✓', 'Instant CRM Sync', 'High Intent'],
  },
  {
    step: '05',
    tag: 'COMMUNITY & SCALE',
    status: '115+ COUNTRIES',
    title: 'Global Tech Intelligence Hub',
    desc: '2.4M+ Annual Readers • 500+ Top Contributors • Weekly Briefings',
    subtitle: 'A vibrant knowledge ecosystem connecting technology creators, enterprise buyers, and thinkers.',
    accentColor: '#06B6D4',
    leftHeader: 'Global Readership',
    leftSubtitle: 'Worldwide',
    leftTitle: '115+ Countries Connected',
    leftDesc: 'Read by CIOs, CTOs, engineers, startup founders, and enterprise IT leaders worldwide.',
    leftBadges: ['500+ Writers', 'Global Edge CDN', 'Fast Loading'],
    rightHeader: 'Trusted Media',
    rightSubtitle: 'Pure Value',
    rightTitle: 'Zero Spam, Pure Tech',
    rightDesc: 'Free weekly briefings, newsletter digests, and curated industry spotlights.',
    rightBadges: ['100% Free Access ✓', 'Community Driven', 'High Trust'],
  }
];

// ── Hero Animated Headline ──
const HeroHeadline = () => {
  const fullText = "Submit it. Get published.";
  const [displayedText, setDisplayedText] = useState("");
  const [typingComplete, setTypingComplete] = useState(false);

  useEffect(() => {
    let typeTimer;
    let typeInterval;
    let loopTimer;

    const startSequence = () => {
      setDisplayedText("");
      setTypingComplete(false);

      typeTimer = setTimeout(() => {
        let i = 0;
        typeInterval = setInterval(() => {
          i++;
          setDisplayedText(fullText.slice(0, i));
          if (i >= fullText.length) {
            clearInterval(typeInterval);
            setTypingComplete(true);

            loopTimer = setTimeout(() => {
              startSequence();
            }, 7000);
          }
        }, 95);
      }, 250);
    };

    startSequence();

    return () => {
      clearTimeout(typeTimer);
      clearInterval(typeInterval);
      clearTimeout(loopTimer);
    };
  }, []);

  const splitIndex = "Submit it. ".length;
  const part1 = displayedText.slice(0, splitIndex);
  const part2 = displayedText.slice(splitIndex);

  return (
    <div
      className="hero-headline-wrap"
      style={{
        margin: '0 0 6px',
        width: '100%',
        maxWidth: '100%',
        textAlign: 'left',
        fontStyle: 'italic',
      }}
    >
      <h1
        style={{
          margin: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          flexWrap: 'wrap',
          minHeight: 'clamp(44px, 4vw, 52px)',
          width: '100%',
          maxWidth: '100%',
          fontStyle: 'italic',
        }}
      >
        <span
          style={{
            fontSize: 'clamp(24px, 2.9vw, 38px)',
            fontWeight: 800,
            fontStyle: 'italic',
            letterSpacing: '-0.7px',
            lineHeight: 1.15,
            wordBreak: 'break-word',
          }}
        >
          <span style={{ color: '#FFFFFF', fontStyle: 'italic' }}>{part1}</span>
          {part2 && (
            <span
              className="orange-shimmer-text"
              style={{
                background: 'linear-gradient(120deg, #F7941D 20%, #FFE0B2 50%, #38BDF8 80%)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'shimmerGrad 4s linear infinite',
                fontStyle: 'italic',
                paddingRight: '6px',
              }}
            >
              {part2}
            </span>
          )}
        </span>
        {/* Glowing typing cursor (pure CSS blink — no React re-renders) */}
        <span
          style={{
            display: 'inline-block',
            width: '3px',
            height: 'clamp(22px, 2.4vw, 32px)',
            background: '#F7941D',
            marginLeft: '4px',
            borderRadius: '2px',
            animation: typingComplete ? 'cursorBlink 1s step-end infinite' : 'none',
            boxShadow: '0 0 8px #F7941D',
            verticalAlign: 'middle',
            flexShrink: 0,
          }}
        />
      </h1>
    </div>
  );
};

// ── Hero Section (TRANSPARENT COMMUNITY VIDEO + OVERLAPPING PLAYING CARDS) ──
const HeroSection = () => {
  const [hoveredCard, setHoveredCard] = useState(null);
  const navigate = useNavigate();

  const cardFanStyles = [
    { rotate: -2.6, translateY: 8 },
    { rotate: -1.3, translateY: 3 },
    { rotate: 0, translateY: 0 },
    { rotate: 1.3, translateY: 3 },
    { rotate: 2.6, translateY: 8 },
  ];

  return (
    <div
      className="hero-section"
      style={{
        background: 'linear-gradient(135deg, #0B1F4D 0%, #0A1229 58%, #070D1E 100%)',
        position: 'relative',
        overflow: 'hidden',
        padding: '20px 0 26px',
        textAlign: 'left',
      }}
    >
      {/* Transparent Community Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.36,
          pointerEvents: 'none',
          zIndex: 0,
          transform: 'translateZ(0)',
        }}
      >
        <source src="/community.mp4" type="video/mp4" />
      </video>

      {/* Translucent Brand Navy Scrim over Video */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(135deg, rgba(11, 31, 77, 0.72) 0%, rgba(10, 18, 41, 0.54) 50%, rgba(7, 13, 30, 0.76) 100%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      {/* Subtle Ambient Brand Glows (static radial gradients — zero blur-filter flicker) */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-18%',
          left: '-8%',
          width: 460,
          height: 460,
          background: 'radial-gradient(circle, rgba(247,148,29,0.14) 0%, rgba(247,148,29,0) 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: '-18%',
          right: '-8%',
          width: 520,
          height: 520,
          background: 'radial-gradient(circle, rgba(10,174,239,0.16) 0%, rgba(10,174,239,0) 70%)',
          pointerEvents: 'none',
          zIndex: 1,
        }}
      />

      <div
        className="hero-inner"
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '0 clamp(16px, 3vw, 36px)',
          position: 'relative',
          zIndex: 2,
          width: '100%',
          boxSizing: 'border-box',
        }}
      >
        {/* TOP MESSAGING BAND: Eyebrow, Title & Subtitle (Left-to-Right full width, Italic) */}
        <div
          className="hero-header-band"
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            fontStyle: 'italic',
            marginBottom: 12,
          }}
        >
          {/* Plain Italic Eyebrow Text spanning left to right (No capsule, no dot) */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              marginBottom: 6,
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: '#38BDF8',
                fontWeight: 700,
                fontStyle: 'italic',
                letterSpacing: 1.5,
                textTransform: 'uppercase',
                flexShrink: 0,
              }}
            >
              Live B2B Intelligence
            </span>

            <div
              aria-hidden="true"
              style={{
                flex: 1,
                height: 1,
                background: 'linear-gradient(90deg, rgba(56, 189, 248, 0.45) 0%, rgba(247, 148, 29, 0.3) 50%, rgba(255,255,255,0.06) 100%)',
              }}
            />
          </div>

          {/* Animated Headline */}
          <HeroHeadline />

          {/* Subtitle spanning left to right */}
          <p
            className="hero-wide-subtitle"
            style={{
              color: 'rgba(241, 245, 249, 0.92)',
              fontSize: 'clamp(13.5px, 1vw, 15.5px)',
              lineHeight: 1.48,
              margin: '0 0 10px',
              width: '100%',
              maxWidth: '100%',
              fontWeight: 400,
              fontStyle: 'italic',
              textAlign: 'left',
            }}
          >
            Write your own article, hit submit, and watch it go live on TGS with your name on it. Join the contributor community and publish whenever you have something to say.
          </p>

          {/* Topic Pills Row */}
          <div className="hero-tag-pills" style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', fontStyle: 'italic' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: 1, fontStyle: 'italic' }}>
              Top Topics:
            </span>
            {[
              { label: 'AI & ML', slug: 'artificial-intelligence' },
              { label: 'Cybersecurity', slug: 'cybersecurity' },
              { label: 'Cloud', slug: 'cloud-computing' },
              { label: 'DevOps', slug: 'devops' }
            ].map(t => (
              <span
                key={t.label}
                onClick={() => navigate(`/category/${t.slug}`)}
                style={{
                  fontSize: 11.5,
                  color: 'rgba(255,255,255,0.9)',
                  background: 'rgba(255,255,255,0.09)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: 16,
                  padding: '3px 12px',
                  cursor: 'pointer',
                  fontStyle: 'italic',
                  transition: 'all .2s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(10, 174, 239, 0.24)';
                  e.currentTarget.style.borderColor = '#38BDF8';
                  e.currentTarget.style.color = '#FFFFFF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.09)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.18)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.9)';
                }}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>

        {/* CENTER PLAYING-CARD STEPS SHOWCASE (Overlapping without hiding content + Hover Popup) */}
        <div
          className="hero-playing-cards-stage"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'stretch',
            width: '100%',
            padding: '10px 4px 16px',
            position: 'relative',
          }}
        >
          {PIPELINE_CARDS.map((card, idx) => {
            const isHovered = hoveredCard === idx;
            const fan = cardFanStyles[idx] || { rotate: 0, translateY: 0 };
            const hasRightOverlap = idx < PIPELINE_CARDS.length - 1;

            return (
              <div
                key={card.step}
                className={`hero-playing-card ${isHovered ? 'is-hovered' : ''}`}
                tabIndex={0}
                onMouseEnter={() => setHoveredCard(idx)}
                onMouseLeave={() => setHoveredCard(null)}
                onFocus={() => setHoveredCard(idx)}
                onBlur={() => setHoveredCard(null)}
                style={{
                  position: 'relative',
                  width: 268,
                  minWidth: 232,
                  flex: '0 1 268px',
                  marginLeft: idx === 0 ? 0 : -24,
                  padding: hasRightOverlap ? '12px 30px 12px 14px' : '12px 14px',
                  borderRadius: 16,
                  background: isHovered
                    ? 'linear-gradient(160deg, rgba(186, 230, 253, 0.32) 0%, rgba(125, 211, 252, 0.24) 52%, rgba(56, 189, 248, 0.2) 100%)'
                    : 'linear-gradient(160deg, rgba(186, 230, 253, 0.2) 0%, rgba(125, 211, 252, 0.14) 54%, rgba(56, 189, 248, 0.1) 100%)',
                  backdropFilter: 'blur(6px)',
                  WebkitBackdropFilter: 'blur(6px)',
                  border: isHovered
                    ? '1.5px solid rgba(125, 211, 252, 0.9)'
                    : '1.5px solid rgba(125, 211, 252, 0.42)',
                  boxShadow: isHovered
                    ? '0 24px 48px rgba(10, 174, 239, 0.36), 0 10px 22px rgba(7, 13, 30, 0.45), inset 0 1px 0 rgba(255,255,255,0.45)'
                    : '0 12px 28px rgba(7, 13, 30, 0.34), inset 0 1px 0 rgba(255,255,255,0.25)',
                  transform: isHovered
                    ? 'translateY(-16px) scale(1.06) rotate(0deg)'
                    : `translateY(${fan.translateY}px) rotate(${fan.rotate}deg)`,
                  zIndex: isHovered ? 80 : 10 + idx,
                  transition:
                    'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.38s ease, background 0.3s ease, border-color 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 7,
                  cursor: 'pointer',
                  textAlign: 'left',
                  outline: 'none',
                }}
              >
                {/* Playing-Card Corner Pip & Status Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 11,
                      fontWeight: 800,
                      color: '#FFFFFF',
                      background: 'rgba(56, 189, 248, 0.22)',
                      border: '1px solid rgba(125, 211, 252, 0.45)',
                      borderRadius: 7,
                      padding: '1px 6px',
                      lineHeight: 1.3,
                    }}
                  >
                    {card.step}
                  </span>

                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 9,
                      fontWeight: 800,
                      color: '#E0F2FE',
                      background: 'rgba(11, 31, 77, 0.42)',
                      border: '1px solid rgba(125, 211, 252, 0.3)',
                      borderRadius: 7,
                      padding: '1px 6px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span style={{ color: '#F7941D', marginRight: 3 }}>●</span>
                    {card.status}
                  </span>
                </div>

                {/* Tag + Card Title + Description */}
                <div>
                  <div
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      letterSpacing: '0.07em',
                      color: '#7DD3FC',
                      textTransform: 'uppercase',
                      marginBottom: 2,
                    }}
                  >
                    {card.tag}
                  </div>
                  <h3
                    style={{
                      margin: '0 0 3px',
                      color: '#FFFFFF',
                      fontSize: 14.5,
                      fontWeight: 800,
                      lineHeight: 1.22,
                      letterSpacing: '-0.2px',
                    }}
                  >
                    {card.title}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 11,
                      color: 'rgba(224, 242, 254, 0.92)',
                      lineHeight: 1.38,
                      fontWeight: 500,
                    }}
                  >
                    {card.subtitle}
                  </p>
                </div>

                {/* Crisp Inner Highlights (What You Get -> Your Benefit) */}
                <div
                  style={{
                    background: 'rgba(11, 31, 77, 0.36)',
                    border: '1px solid rgba(125, 211, 252, 0.26)',
                    borderRadius: 10,
                    padding: '7px 9px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        color: '#7DD3FC',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        marginBottom: 1,
                      }}
                    >
                      {card.leftHeader}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
                      {card.leftTitle}
                    </div>
                  </div>

                  <div style={{ height: 1, background: 'rgba(125, 211, 252, 0.2)' }} />

                  <div>
                    <div
                      style={{
                        fontSize: 9,
                        fontWeight: 800,
                        color: '#FBBF24',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        marginBottom: 1,
                      }}
                    >
                      {card.rightHeader}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2, marginBottom: 4 }}>
                      {card.rightTitle}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                      {card.rightBadges &&
                        card.rightBadges.slice(0, 2).map((badge, bIdx) => (
                          <span
                            key={bIdx}
                            style={{
                              fontSize: 8.5,
                              fontWeight: 700,
                              color: '#E0F2FE',
                              background: 'rgba(56, 189, 248, 0.2)',
                              padding: '1.5px 5px',
                              borderRadius: 5,
                            }}
                          >
                            {badge}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Playing-Card Footer Pip (kept inside safe non-overlapped area) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 9.5,
                    fontWeight: 700,
                    color: '#BAE6FD',
                    paddingTop: 1,
                  }}
                >
                  <span>{card.leftSubtitle} ➔ {card.rightSubtitle}</span>
                  <span
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontWeight: 800,
                      color: '#FFFFFF',
                      transform: 'rotate(180deg)',
                      display: 'inline-block',
                    }}
                  >
                    {card.step}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* CENTERED DUAL CTA BUTTONS BELOW CARDS (Borderless + Soft Orange Gradient + Hover Popup) */}
        <div
          className="hero-cta-row"
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            marginTop: 4,
          }}
        >
          {/* Primary CTA: Explore Insights */}
          <button
            type="button"
            onClick={() => navigate('/articles')}
            className="hero-cta-btn hero-cta-primary"
            style={{
              padding: '10px 26px',
              borderRadius: 26,
              border: 'none',
              outline: 'none',
              background: 'linear-gradient(135deg, #F7941D 0%, #FB923C 55%, #FFB347 100%)',
              color: '#FFFFFF',
              fontSize: 14,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 20px rgba(247, 148, 29, 0.36)',
            }}
          >
            <span>Explore Insights</span>
            <ArrowRightOutlined style={{ fontSize: 13 }} />
          </button>

          {/* Secondary CTA: Publish Content (Soft Gradient Orange Shade replacing White Button, Borderless) */}
          <button
            type="button"
            onClick={() => navigate('/register')}
            className="hero-cta-btn hero-cta-secondary"
            style={{
              padding: '10px 26px',
              borderRadius: 26,
              border: 'none',
              outline: 'none',
              background: 'linear-gradient(135deg, #FFF3E4 0%, #FFDDB5 52%, #FFC27A 100%)',
              color: '#0B1F4D',
              fontSize: 14,
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 20px rgba(255, 194, 122, 0.3)',
            }}
          >
            <span>Publish Content</span>
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes cursorBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes heroProgress { 0% { width: 0%; } 100% { width: 100%; } }
        @keyframes heroBlobFloat {
          0% { transform: translate(0, 0) scale(1); }
          100% { transform: translate(30px, -20px) scale(1.08); }
        }
        @keyframes pulseDot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.85); }
        }
        @keyframes shimmerGrad {
          0% { background-position: 200% center; }
          100% { background-position: -200% center; }
        }
        .orange-shimmer-text {
          color: transparent;
          -webkit-background-clip: text;
          background-clip: text;
          animation: shimmerGrad 4s linear infinite;
          display: inline-block;
        }

        .hero-cta-btn {
          border: none !important;
          outline: none !important;
          transition: transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.32s ease, filter 0.32s ease;
        }
        .hero-cta-primary:hover {
          transform: translateY(-5px) scale(1.06);
          box-shadow: 0 16px 34px rgba(247, 148, 29, 0.55) !important;
          filter: brightness(1.05);
        }
        .hero-cta-secondary:hover {
          transform: translateY(-5px) scale(1.06);
          box-shadow: 0 16px 34px rgba(255, 194, 122, 0.5) !important;
          filter: brightness(1.03);
        }
        .hero-cta-btn:active {
          transform: translateY(-2px) scale(1.02);
        }

        /* Responsive Playing-Card Layout */
        @media (max-width: 1180px) {
          .hero-playing-cards-stage {
            flex-wrap: wrap !important;
            gap: 16px !important;
            padding: 16px 0 22px !important;
          }
          .hero-playing-card {
            margin-left: 0 !important;
            padding: 16px 18px !important;
            flex: 1 1 230px !important;
            max-width: 280px !important;
            transform: none !important;
          }
          .hero-playing-card.is-hovered,
          .hero-playing-card:hover {
            transform: translateY(-14px) scale(1.04) !important;
          }
        }

        @media (max-width: 640px) {
          .hero-section {
            padding: 28px 0 36px !important;
          }
          .hero-playing-cards-stage {
            flex-direction: column !important;
            align-items: center !important;
            gap: 14px !important;
          }
          .hero-playing-card {
            width: 100% !important;
            max-width: 100% !important;
            flex: none !important;
            margin-left: 0 !important;
            padding: 16px 18px !important;
            transform: none !important;
          }
          .hero-playing-card.is-hovered,
          .hero-playing-card:hover {
            transform: translateY(-8px) scale(1.02) !important;
          }
          .hero-cta-row {
            flex-direction: column !important;
            width: 100% !important;
          }
          .hero-cta-btn {
            width: 100% !important;
            max-width: 300px !important;
            justify-content: center !important;
          }
        }
      `}</style>
    </div>
  );
};

// ── Ticker strip ─────────────────────────────────────────────────
const TickerStrip = ({ items }) => {
  const doubled = [...items, ...items];
  return (
    <div className="ticker-strip" style={{ background: 'var(--color-primary)', overflow: 'hidden', padding: '9px 0', width: '100%', maxWidth: '100%', position: 'relative', contain: 'paint', clipPath: 'inset(0)' }}>
      <div style={{ display: 'flex', animation: 'ticker 28s linear infinite', whiteSpace: 'nowrap', width: 'max-content' }}>
        {doubled.map((item, i) => (
          <span key={i} style={{ fontSize: 'clamp(12px, 0.9vw, 13px)', color: '#fff', fontWeight: 500, padding: '0 clamp(16px, 2vw, 32px)', opacity: .92 }}>
            <FireOutlined style={{ marginRight: 6, color: 'var(--color-accent)' }} />{item.title}
          </span>
        ))}
      </div>
      <style>{`
        @keyframes ticker { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
      `}</style>
    </div>
  );
};

// ── Section wrapper with reveal ──────────────────────────────────
const RevealSection = ({ children, delay = 0 }) => {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} style={{
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(32px)',
      transition: `opacity .55s ease ${delay}ms, transform .55s ease ${delay}ms`
    }}>
      {children}
    </div>
  );
};

// ── Section header ───────────────────────────────────────────────
const SectionHead = ({ icon, label, viewAllTo, accent = 'var(--color-primary)' }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
    flexWrap: 'wrap',
    gap: 12
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ width: 4, height: 22, background: accent, borderRadius: 4, display: 'inline-block' }} />
      <span style={{ fontSize: 'clamp(16px, 1.3vw, 18px)', color: accent, lineHeight: 1 }}>{icon}</span>
      <span style={{ fontWeight: 700, fontSize: 'clamp(16px, 1.3vw, 18px)', color: 'var(--color-heading)' }}>{label}</span>
    </div>
    <Link to={viewAllTo} style={{
      fontSize: 'clamp(12px, 0.9vw, 13px)',
      color: accent,
      fontWeight: 500,
      display: 'flex',
      alignItems: 'center',
      gap: 4,
      textDecoration: 'none',
      padding: '5px 14px',
      borderRadius: 20,
      border: '1px solid var(--color-border)',
      background: 'var(--color-primary-light)',
      transition: 'background .2s'
    }}>
      View All <ArrowRightOutlined style={{ fontSize: 11 }} />
    </Link>
  </div>
);

// ── Helper function to determine route based on content type ─────────
const getArticleRoute = (article) => {
  return resolveContentRoute(article);
};

// ── Helper to navigate or open new tab ──────────────────────────
const navigateArticle = (article, navigate) => {
  navigateContentItem(article, navigate, { newTab: true });
};

// ── Magazine HeroCard ────────────────────────────────────────────
const HeroCard = ({ article, navigate, onImgClick, accent = 'var(--color-primary)' }) => {
  const targetRoute = resolveContentRoute(article);
  const targetUrl = targetRoute?.url || '#';

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        borderRadius: 14,
        overflow: 'hidden',
        background: 'var(--color-surface)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.10)',
        border: '1px solid var(--color-border)',
        transition: 'transform .22s, box-shadow .22s',
        textDecoration: 'none',
        color: 'inherit'
      }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = '0 14px 36px rgba(0,0,0,0.15)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,0.10)'; }}
    >
      <div style={{ position: 'relative', lineHeight: 0, overflow: 'hidden' }}
        onClick={e => { e.stopPropagation(); if (article.banner_image) onImgClick(`/uploads/${article.banner_image}`, article.title); }}>
        {article.banner_image
          ? <img src={`/uploads/${article.banner_image}`} alt={article.title} style={{ width: '100%', height: 'auto', display: 'block', transition: 'transform .4s' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.04)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
          : <div style={{ height: 'clamp(140px, 15vw, 180px)', background: 'var(--color-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReadOutlined style={{ fontSize: 32, color: 'var(--color-primary)' }} /></div>
        }
        {article.content_type_name && <span style={{ position: 'absolute', top: 10, left: 10, zIndex: 2, display: 'inline-flex', alignItems: 'center', lineHeight: 1.2, background: accent, color: '#fff', fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 20, letterSpacing: .6, textTransform: 'uppercase' }}>{article.content_type_name}</span>}
        {article.video_file && <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20, letterSpacing: .6, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}><PlayCircleOutlined /> Video</span>}
      </div>
      <div style={{ padding: 'clamp(14px, 1.2vw, 16px) clamp(14px, 1.2vw, 18px) clamp(14px, 1.2vw, 18px)', flex: 1, display: 'flex', flexDirection: 'column' }}>
        {article.category_name && <span style={{ fontSize: 'clamp(10px, 0.7vw, 11px)', fontWeight: 700, color: accent, textTransform: 'uppercase', letterSpacing: .8, marginBottom: 8, display: 'block' }}>{article.category_name}</span>}
        <div style={{ fontWeight: 700, fontSize: 'clamp(14px, 1vw, 15px)', lineHeight: 1.45, color: 'var(--color-heading)', marginBottom: 8, flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
        <div style={{ fontSize: 'clamp(12px, 0.8vw, 12.5px)', color: 'var(--color-muted)', lineHeight: 1.6, marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.short_description}</div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', paddingTop: 10, borderTop: '1px solid var(--color-border)', fontSize: 'clamp(11px, 0.7vw, 11.5px)', color: 'var(--color-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><EyeOutlined />{formatViewsToM(article.view_count)}</span>
        </div>
      </div>
    </a>
  );
};

// ── Compact list card ────────────────────────────────────────────
const ListCard = ({ article, navigate, onImgClick, isLast }) => {
  const targetRoute = resolveContentRoute(article);
  const targetUrl = targetRoute?.url || '#';

  return (
    <a
      href={targetUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 0',
        flex: 1,
        borderBottom: isLast ? 'none' : '1px solid var(--color-border)',
        cursor: 'pointer',
        borderRadius: 8,
        transition: 'padding-left .18s',
        alignItems: 'center',
        textDecoration: 'none',
        color: 'inherit'
      }}
      onMouseEnter={e => e.currentTarget.style.paddingLeft = '6px'}
      onMouseLeave={e => e.currentTarget.style.paddingLeft = '0'}
    >
      <div style={{ width: 76, height: 56, flexShrink: 0, borderRadius: 8, overflow: 'hidden', lineHeight: 0, position: 'relative' }}
        onClick={e => { e.stopPropagation(); if (article.banner_image) onImgClick(`/uploads/${article.banner_image}`, article.title); }}>
        {article.banner_image
          ? <img src={`/uploads/${article.banner_image}`} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: 76, height: 56, background: 'var(--color-primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReadOutlined style={{ color: 'var(--color-primary)', fontSize: 16 }} /></div>
        }
        {article.video_file && <span style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.7)', color: '#fff', fontSize: 8, fontWeight: 700, padding: '2px 6px', borderRadius: 10, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 2 }}><PlayCircleOutlined /></span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {article.category_name && <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: .6 }}>{article.category_name} · </span>}
        <div style={{ fontWeight: 600, fontSize: 'clamp(13px, 0.9vw, 14px)', color: 'var(--color-heading)', lineHeight: 1.4, margin: '2px 0 4px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</div>
        <span style={{ fontSize: 'clamp(11px, 0.7vw, 12px)', color: 'var(--color-muted)' }}><CalendarOutlined style={{ marginRight: 3 }} />{formatContentPublishDate(article)}</span>
      </div>
    </a>
  );
};

// ── Main Home ────────────────────────────────────────────────────
const Home = () => {
  const navigate = useNavigate();
  const { darkMode } = useTheme();
  const [data, setData] = useState({ latest: [], articles: [], blogs: [], news: [], interviews: [] });
  const [stats, setStats] = useState({ totalPublished: 0, totalViews: 0, totalAuthors: 0, totalCategories: 0 });
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);
  const [activeTab, setActiveTab] = useState(null);
  const [tabData, setTabData] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [dynamicCategories, setDynamicCategories] = useState([]);
  const catSectionRef = useRef(null);

  const trendingTopics = React.useMemo(() => {
    const combined = [
      ...(data.latest || []),
      ...(data.articles || []),
      ...(data.blogs || []),
      ...(data.news || [])
    ];
    if (!combined.length) return [];
    const uniqueMap = new Map();
    combined.forEach(item => {
      if (item && item.id && !uniqueMap.has(item.id)) {
        uniqueMap.set(item.id, item);
      }
    });
    return sortContentByDate(Array.from(uniqueMap.values()), 'desc').slice(0, 6);
  }, [data]);

  useEffect(() => { fetchHomeData(); }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    // Fetch top viewed categories from API (limit to 6)
    axios.get('/api/public/top-categories?limit=6')
      .then(res => {
        const categories = res.data || [];
        setDynamicCategories(categories);
        // Set first category as active tab if no tab is selected
        if (categories.length > 0 && !activeTab) {
          setActiveTab(categories[0].slug);
        }
      })
      .catch(err => {
        console.error('Failed to fetch top categories:', err);
      });
  }, []);

  useEffect(() => {
    if (!activeTab) { setTabData([]); return; }
    setTabLoading(true);
    // Only check dynamic categories
    const dynamicTab = dynamicCategories.find(c => c.slug === activeTab);
    const tab = dynamicTab ? { key: dynamicTab.slug, param: 'category' } : null;

    if (!tab) {
      setTabData([]);
      setTabLoading(false);
      return;
    }

    const qs = tab.param === 'content_type' ? `content_type=${tab.key}` : `category=${tab.key}`;
    axios.get(`/api/public/content?status=published&${qs}&limit=3`)
      .then(r => setTabData(r.data?.data || []))
      .catch(() => setTabData([]))
      .finally(() => setTabLoading(false));
  }, [activeTab, dynamicCategories]);

  const fetchHomeData = async () => {
    setLoading(true);
    try {
      const [latestRes, aR, bR, nR, iR, sR] = await Promise.all([
        axios.get('/api/public/content?status=published&limit=8'),
        axios.get('/api/public/content?status=published&content_type=article&limit=6'),
        axios.get('/api/public/content?status=published&content_type=blog&limit=4'),
        axios.get('/api/public/content?status=published&content_type=news&limit=4'),
        axios.get('/api/public/content?status=published&content_type=interview&limit=4'),
        axios.get('/api/public/stats'),
      ]);
      setData({
        latest: latestRes.data?.data || [],
        articles: aR.data?.data || [],
        blogs: bR.data?.data || [],
        news: nR.data?.data || [],
        interviews: iR.data?.data || []
      });
      setStats(sR.data || {});
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  if (loading) return (
    <div style={{ padding: '40px 0' }}>
      <Skeleton active paragraph={{ rows: 3 }} style={{ marginBottom: 32 }} />
      <Skeleton active paragraph={{ rows: 6 }} />
    </div>
  );

  return (
    <div className="home-page" style={{
      paddingBottom: 0,
      background: darkMode ? '#0f172a' : 'var(--tgs-surface-light, #FFFFFF)',
      minHeight: '100vh',
      overflowX: 'hidden'
    }}>
      {lightbox && <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />}

      <HomepageSnowfall darkMode={darkMode} />

      <HeroSection />
      {data.news.length > 0 && <TickerStrip items={data.news} />}

      {/* Integrated Latest Posts + Curved Transition + Relocated CTA + Browse by Category */}
      <HomeShowcaseSection
        latestItems={data.latest}
        articles={data.articles}
        blogs={data.blogs}
        dynamicCategories={dynamicCategories}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tabData={tabData}
        tabLoading={tabLoading}
        catSectionRef={catSectionRef}
        catTabsFallback={CAT_TABS}
        isHtmlBuilderContent={isHtmlBuilderContent}
        newsletterForm={<NewsletterSubscribeForm darkMode={true} variant="showcase" />}
        darkMode={darkMode}
      />

      {/* Expert Interviews — Relocated Above Featured Articles with Auto-Scroll */}
      {data.interviews.length > 0 && (
        <ExpertInterviewsSection
          interviews={data.interviews}
          onImgClick={(src, alt) => setLightbox({ src, alt })}
          darkMode={darkMode}
        />
      )}

      {/* Featured Articles — Full-Width Seamless Section */}
      {data.articles.length > 0 && (
        <FeaturedArticlesSection articles={data.articles} darkMode={darkMode} />
      )}

      {/* By The Numbers — Full-Width Interactive Stats Showcase */}
      <ByTheNumbersSection
        stats={stats}
        categories={dynamicCategories}
        darkMode={darkMode}
      />

      {/* Related Posts — Full-Width Circular Medallion Showcase */}
      <RelatedPostsSection items={trendingTopics} darkMode={darkMode} />

      {/* Case Studies — Full-Width Slanted Showcase */}
      <CaseStudiesSection navigate={navigate} darkMode={darkMode} />

      {/* Why Choose Us — Full-Width Midnight Showcase */}
      <WhyChooseUsSection darkMode={darkMode} />

      {/* Publishing Solutions — Full-Width Desk + 4 Slanted Format Cards */}
      <PublishingSolutionsSection darkMode={darkMode} />

      <style>{`
        @keyframes catCardIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

        /* Responsive Grids */
        @media (max-width: 1024px) {
          .latest-articles-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .glass-stats-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 20px !important; }
          .trending-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .solutions-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }

        @media (max-width: 768px) {
          .featured-articles-grid { grid-template-columns: 1fr !important; }
          .why-grid { grid-template-columns: 1fr 1fr !important; }
          .case-studies-grid { grid-template-columns: 1fr !important; }
          .cat-cards-grid { grid-template-columns: 1fr !important; }
          .container { padding: 0 16px !important; }
        }

        @media (max-width: 640px) {
          .latest-articles-grid { grid-template-columns: 1fr !important; }
          .solutions-grid { grid-template-columns: 1fr !important; }
          .why-grid { grid-template-columns: 1fr !important; }
          .trending-grid { grid-template-columns: 1fr !important; }
          .glass-stats-grid { grid-template-columns: 1fr !important; }
          .category-tabs { flex-wrap: nowrap !important; overflow-x: auto !important; -webkit-overflow-scrolling: touch; padding-bottom: 8px; }
          .category-tabs::-webkit-scrollbar { height: 4px; }
          .category-tabs::-webkit-scrollbar-thumb { background: var(--color-primary); border-radius: 4px; }
          .category-tab { flex-shrink: 0 !important; }
          .hero-tag-pills { display: none !important; }
          .hero-section { min-height: auto !important; }
          .newsletter-form { flex-direction: column !important; max-width: 100% !important; }
          .newsletter-input { width: 100% !important; border-radius: 10px !important; }
          .newsletter-btn { width: 100% !important; border-radius: 10px !important; }
          .gate-modal { padding: 24px !important; margin: 12px !important; }
        }

        @media (max-width: 480px) {
          .latest-article-card > div:first-child { height: auto !important; aspect-ratio: 16 / 9; }
          .case-study-card > div:first-child { height: 130px !important; }
          .featured-article-card > div:first-child { height: 160px !important; }
          .trending-card > div:first-child { padding-top: 40% !important; }
        }
      `}</style>
    </div>
  );
};

export default Home;