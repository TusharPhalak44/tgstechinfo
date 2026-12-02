// Home.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Row, Col, Tag, Skeleton, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarOutlined, EyeOutlined, ArrowRightOutlined,
  SearchOutlined, CloseOutlined, FireOutlined,
  ReadOutlined, GlobalOutlined, TeamOutlined,
  FileTextOutlined, FolderOpenOutlined, LineChartOutlined, PlayCircleOutlined
} from '@ant-design/icons';
import axios from 'axios';
import moment from 'moment';
import { Card, CardContent } from '@/components/ui/card';
import { ShimmerButton } from '@/components/ui/shimmer-button';
import { useTheme } from '../../context/ThemeContext';
import { navigateContentItem, resolveContentRoute } from '../../lib/contentRoute';
import { formatContentPublishDate, sortContentByDate } from '../../utils/dateHelper';
import { formatViewsToM } from '../../utils/numberHelper';
import { COUNTRY_CODES, validateProfessionalEmail } from '../../utils/countryCodes';
import { useFeedbackModal } from '../../context/FeedbackModalContext';

// Newsletter Subscribe Form Component
const NewsletterSubscribeForm = ({ darkMode = false }) => {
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

// ── Animated count-up ────────────────────────────────────────────
const useCountUp = (target, visible, duration = 1400) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!visible || !target) return;
    let start = 0;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [visible, target]);
  return count;
};

// Format large numbers to readable format (e.g., 376543303 -> "376.5M+", 1500000000 -> "1.5B+")
function formatNumber(num) {
  if (!num || num === 0) return '0';

  let formatted;
  if (num >= 1000000000) {
    formatted = (num / 1000000000).toFixed(1).replace(/\.0$/, '') + 'B+';
  } else if (num >= 1000000) {
    formatted = (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M+';
  } else if (num >= 1000) {
    formatted = (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K+';
  } else {
    formatted = num.toString();
  }

  return formatted;
}

// ── Single Stat Item ──────────────────────────────────────────
const StatCard = ({ s, i, visible, darkMode = false, isLast = false }) => {
  const num = useCountUp(Number(s.value) || 0, visible);
  const formattedNum = formatNumber(Number(s.value) || 0);
  const displayNum = s.formatLarge ? formattedNum : num.toLocaleString();
  return (
    <div
      className="stat-simple-card"
      style={{
        padding: '24px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        position: 'relative',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(24px)',
        transition: `opacity 0.6s ease ${i * 100}ms, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${i * 100}ms, background .25s ease`,
        borderRadius: 16,
        background: 'transparent'
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.04)' : '#EAF2FF';
        e.currentTarget.style.transform = 'translateY(-4px)';
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = 'transparent';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      {/* Icon Badge */}
      <div style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        background: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(10,174,239,0.08)',
        border: darkMode ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(10,174,239,0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 20,
        color: s.color,
        marginBottom: 14,
        transition: 'transform 0.3s ease'
      }}>
        {s.icon}
      </div>

      {/* Number Counter */}
      <div style={{
        fontSize: 'clamp(32px, 3.2vw, 44px)',
        fontWeight: 900,
        color: darkMode ? '#F1F5F9' : '#0B1F4D',
        letterSpacing: '-1.5px',
        lineHeight: 1,
        marginBottom: 6,
        display: 'flex',
        alignItems: 'baseline',
        gap: 2
      }}>
        <span>{displayNum}</span>
        {s.suffix && <span style={{ color: s.color, fontSize: '0.7em' }}>{s.suffix}</span>}
      </div>

      {/* Label */}
      <div style={{
        fontSize: 13,
        fontWeight: 700,
        color: darkMode ? '#94A3B8' : '#475569',
        letterSpacing: '-0.2px'
      }}>
        {s.label}
      </div>

      {/* Divider line for desktop */}
      {!isLast && (
        <div className="stat-divider" style={{
          position: 'absolute',
          right: 0,
          top: '20%',
          height: '60%',
          width: 1,
          background: darkMode ? 'rgba(255,255,255,0.1)' : 'var(--color-border)'
        }} />
      )}
    </div>
  );
};

const StatsBar = ({ stats, darkMode = false }) => {
  const [ref, visible] = useReveal();

  const items = [
    { label: 'Articles Published', value: stats.totalPublished, icon: <FileTextOutlined />, color: '#0AAEEF', suffix: '+' },
    { label: 'Total Reads', value: 150, icon: <EyeOutlined />, color: '#F7941D', suffix: 'M+' },
    { label: 'Verified Contributors', value: stats.totalAuthors, icon: <TeamOutlined />, color: '#16A34A', suffix: '+' },
    { label: 'Tech Categories', value: stats.totalCategories, icon: <FolderOpenOutlined />, color: '#8B5CF6' },
  ];

  return (
    <div ref={ref} style={{ margin: '48px 0' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <span style={{
          fontSize: 11,
          fontWeight: 800,
          color: '#F7941D',
          textTransform: 'uppercase',
          letterSpacing: 2,
          background: 'rgba(247,148,29,0.1)',
          padding: '4px 12px',
          borderRadius: 16,
          display: 'inline-block',
          marginBottom: 10
        }}>
          By The Numbers
        </span>
        <h2 style={{
          fontSize: 'clamp(24px, 2.5vw, 36px)',
          fontWeight: 900,
          color: darkMode ? '#F1F5F9' : '#0B1F4D',
          margin: '0 0 8px',
          letterSpacing: '-0.5px'
        }}>
          Trusted by Tech Professionals
        </h2>
        <p style={{
          color: darkMode ? '#94A3B8' : '#64748B',
          fontSize: 'clamp(14px, 1vw, 15px)',
          margin: 0,
          fontWeight: 500
        }}>
          Insights into our growing developer community.
        </p>
      </div>

      {/* Modern Minimal Grid Container */}
      <div style={{
        background: darkMode ? '#0F172A' : '#FFFFFF',
        borderRadius: 24,
        border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
        boxShadow: darkMode ? '0 12px 32px rgba(0,0,0,0.4)' : '0 8px 30px rgba(11,31,77,0.06)',
        padding: '12px 16px',
        maxWidth: 1140,
        margin: '0 auto'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          alignItems: 'center'
        }} className="stats-simple-grid">
          {items.map((s, i) => (
            <StatCard key={i} s={s} i={i} visible={visible} darkMode={darkMode} isLast={i === items.length - 1} />
          ))}
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .stats-simple-grid {
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 16px;
          }
          .stat-divider {
            display: none !important;
          }
        }
        @media (max-width: 480px) {
          .stats-simple-grid {
            grid-template-columns: 1fr !important;
            gap: 12px;
          }
        }
      `}</style>
    </div>
  );
};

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

const CategoryNav = ({ activeTab, setActiveTab, dynamicCategories = [] }) => {
  // Only use dynamic categories (top viewed categories from API)
  const allTabs = dynamicCategories.map(cat => ({
    label: cat.name,
    key: cat.slug,
    param: 'category',
    color: 'var(--color-primary)',
    count: cat.content_count || 0
  }));

  return (
    <div className="category-nav" style={{ margin: '32px 0 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ width: 4, height: 20, background: 'var(--color-primary)', borderRadius: 4, display: 'inline-block' }} />
        <span style={{ fontWeight: 700, fontSize: 'clamp(14px, 1.2vw, 16px)', color: 'var(--color-heading)' }}>Browse by Category</span>
      </div>
      <div className="category-tabs" style={{
        display: 'flex',
        gap: 10,
        flexWrap: 'nowrap',
        overflowX: 'auto',
        overflowY: 'visible',
        paddingBottom: 8,
        paddingTop: 4,
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--color-primary) transparent',
        WebkitOverflowScrolling: 'touch'
      }}
        css={{
          '&::-webkit-scrollbar': {
            height: '6px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb': {
            background: 'var(--color-primary)',
            borderRadius: '3px',
          },
          '&::-webkit-scrollbar-thumb:hover': {
            background: 'var(--color-accent)',
          }
        }}>
        {allTabs.map(c => {
          const isActive = activeTab === c.key;
          return (
            <button
              key={c.key}
              onClick={() => setActiveTab(c.key)}
              className="category-tab"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: 'clamp(8px, 0.8vw, 12px) clamp(16px, 1.5vw, 22px)',
                borderRadius: 8,
                fontSize: 'clamp(12px, 0.8vw, 13px)',
                fontWeight: 600,
                background: isActive ? c.color : 'var(--color-surface)',
                color: isActive ? '#fff' : 'var(--color-heading)',
                border: isActive ? `1.5px solid ${c.color}` : '1.5px solid var(--color-border)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: isActive ? `0 4px 16px ${c.color}40` : '0 1px 4px rgba(0,0,0,0.06)',
                transition: 'all .2s ease',
                transform: isActive ? 'translateY(-2px)' : 'translateY(0)'
              }}
              onMouseEnter={e => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = c.color;
                  e.currentTarget.style.color = c.color;
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = `0 4px 12px ${c.color}25`;
                  const countSpan = e.currentTarget.querySelector('span');
                  if (countSpan) {
                    countSpan.style.background = `${c.color}20`;
                    countSpan.style.color = c.color;
                  }
                }
              }}
              onMouseLeave={e => {
                if (!isActive) {
                  e.currentTarget.style.borderColor = 'var(--color-border)';
                  e.currentTarget.style.color = 'var(--color-heading)';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.06)';
                  const countSpan = e.currentTarget.querySelector('span');
                  if (countSpan) {
                    countSpan.style.background = 'var(--color-primary-light)';
                    countSpan.style.color = 'var(--color-primary)';
                  }
                }
              }}
            >
              {c.label}
              {c.count > 0 && (
                <span style={{
                  fontSize: 'clamp(10px, 0.7vw, 11px)',
                  fontWeight: 700,
                  padding: '2px 6px',
                  borderRadius: 4,
                  background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--color-primary-light)',
                  color: isActive ? '#fff' : 'var(--color-primary)',
                  transition: 'all .2s ease'
                }}>
                  {c.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ── Case Studies Section ─────────────────────────────────────────
const CaseStudiesSection = ({ navigate, darkMode = false }) => {
  const [ref, visible] = useReveal();
  const [caseStudies, setCaseStudies] = useState([]);
  const [loading, setCsLoading] = useState(true);
  const [gateVisible, setGateVisible] = useState(false);
  const [selectedCs, setSelectedCs] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formValues, setFormValues] = useState({ name: '', email: '', contact: '' });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    axios.get('/api/public/case-studies?limit=2')
      .then(r => setCaseStudies(r.data?.data || []))
      .catch(() => setCaseStudies([]))
      .finally(() => setCsLoading(false));
  }, []);

  if (!loading && caseStudies.length === 0) return null;

  const openGate = (cs) => {
    try {
      if (localStorage.getItem(`cs_gated_${cs.slug}`) === 'true') {
        navigate(`/case-study/${cs.slug}`);
        return;
      }
    } catch (e) {
      console.error(e);
    }
    setSelectedCs(cs);
    setFormValues({ name: '', email: '', country_code: '+91', contact: '' });
    setFormErrors({});
    setGateVisible(true);
  };

  const validate = () => {
    const errs = {};
    if (!formValues.name.trim()) errs.name = 'Name is required';
    if (!formValues.email.trim()) errs.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email)) errs.email = 'Invalid email';
    if (!formValues.contact.trim()) errs.contact = 'Contact is required';
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setFormErrors(errs); return; }
    setSubmitting(true);
    try {
      const fullContact = formValues.contact.trim().startsWith('+')
        ? formValues.contact.trim()
        : `${formValues.country_code} ${formValues.contact.trim()}`;

      await axios.post('/api/public/case-study-gate', {
        slug: selectedCs.slug,
        name: formValues.name.trim(),
        email: formValues.email.trim(),
        country_code: formValues.country_code,
        contact: fullContact,
      });
      try {
        localStorage.setItem(`cs_gated_${selectedCs.slug}`, 'true');
      } catch (e) {
        console.error(e);
      }
      setGateVisible(false);
      navigate(`/case-study/${selectedCs.slug}`);
    } catch (err) {
      setFormErrors({ submit: err.response?.data?.message || 'Submission failed. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div ref={ref} className="case-studies-section" style={{
        margin: '56px 0',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(32px)',
        transition: 'opacity .6s ease, transform .6s ease'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 4, height: 24, background: 'var(--color-primary)', borderRadius: 4, display: 'inline-block' }} />
            <span style={{ fontSize: 'clamp(18px, 1.5vw, 20px)', color: 'var(--color-primary)', lineHeight: 1 }}></span>
            <span style={{ fontWeight: 800, fontSize: 'clamp(18px, 1.5vw, 20px)', color: darkMode ? '#f1f5f9' : 'var(--color-heading)' }}>Case Studies</span>
          </div>
          <a href="/case-studies" style={{ fontSize: 13, color: 'var(--color-primary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none', padding: '5px 16px', borderRadius: 20, border: darkMode ? '1px solid #334155' : '1px solid var(--color-border)', background: darkMode ? '#1e293b' : 'var(--color-primary-light)' }}>
            View All <ArrowRightOutlined style={{ fontSize: 11 }} />
          </a>
        </div>

        {/* Cards */}
        {loading ? (
          <div className="case-studies-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
            {[1, 2].map(i => (
              <div key={i} style={{ height: 260, background: darkMode ? '#1e293b' : 'var(--color-surface)', borderRadius: 16, border: darkMode ? '1px solid #334155' : '1px solid var(--color-border)', padding: 28 }}>
                <div style={{ height: 20, background: '#f0f0f0', borderRadius: 6, marginBottom: 14, width: '60%' }} />
                <div style={{ height: 14, background: '#f0f0f0', borderRadius: 4, marginBottom: 8, width: '90%' }} />
                <div style={{ height: 14, background: '#f0f0f0', borderRadius: 4, width: '75%' }} />
              </div>
            ))}
          </div>
        ) : (
          <div className="case-studies-grid" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 24
          }}>
            {caseStudies.map((cs, idx) => (
              <div
                key={cs.id}
                onClick={() => openGate(cs)}
                className="case-study-card"
                style={{
                  background: darkMode ? '#1e293b' : 'var(--color-surface)',
                  borderRadius: 16,
                  overflow: 'hidden',
                  border: darkMode ? '1.5px solid #334155' : '1.5px solid var(--color-border)',
                  boxShadow: darkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer',
                  transition: 'all .3s cubic-bezier(0.4,0,0.2,1)',
                  opacity: visible ? 1 : 0,
                  transform: visible ? 'translateY(0)' : 'translateY(28px)',
                  transitionDelay: `${idx * 120}ms`,
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-8px) scale(1.015)';
                  e.currentTarget.style.boxShadow = darkMode ? '0 24px 48px rgba(0,0,0,0.4)' : '0 24px 48px rgba(11,31,77,0.10)';
                  e.currentTarget.style.borderColor = 'var(--color-primary)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0) scale(1)';
                  e.currentTarget.style.boxShadow = darkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.05)';
                  e.currentTarget.style.borderColor = darkMode ? '#334155' : 'var(--color-border)';
                }}
              >
                {/* Banner */}
                <div style={{ position: 'relative', overflow: 'hidden', height: 'clamp(140px, 15vw, 180px)', background: 'linear-gradient(135deg, #0b2a5e 0%, #0AAEEF 100%)' }}>
                  {cs.banner_image ? (
                    <img src={`/uploads/${cs.banner_image}`} alt={cs.title} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.85 }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 48, opacity: 0.4 }}>📋</span>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div style={{ padding: 'clamp(16px, 1.5vw, 22px) clamp(16px, 1.5vw, 24px) clamp(18px, 1.5vw, 24px)', flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 style={{ fontWeight: 800, fontSize: 'clamp(15px, 1.2vw, 18px)', lineHeight: 1.4, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {cs.case_study_headline || cs.title}
                  </h3>
                  <p style={{ fontSize: 'clamp(13px, 0.9vw, 14px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', lineHeight: 1.6, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {cs.case_study_summary || cs.short_description}
                  </p>
                  <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: darkMode ? '1px solid #334155' : '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 12, color: darkMode ? '#94a3b8' : 'var(--color-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <CalendarOutlined style={{ fontSize: 11 }} />
                      {formatContentPublishDate(cs)}
                    </span>
                    <button className="download-btn" style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '8px 18px',
                      background: 'var(--color-primary)',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 'clamp(12px, 0.8vw, 13px)',
                      border: 'none',
                      borderRadius: 20,
                      cursor: 'pointer',
                      transition: 'opacity .2s'
                    }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.85'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                    >
                      View <ArrowRightOutlined style={{ fontSize: 11 }} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Gate Modal - Rendered outside section to avoid transform issues */}
      {gateVisible && selectedCs && (
        <div
          onClick={() => setGateVisible(false)}
          className="gate-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="gate-modal"
            style={{
              background: darkMode ? '#1e293b' : '#fff',
              borderRadius: 20,
              width: '100%',
              maxWidth: 460,
              padding: 'clamp(24px, 3vw, 36px)',
              position: 'relative',
              boxShadow: '0 32px 80px rgba(0,0,0,0.2)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            <button onClick={() => setGateVisible(false)} style={{ position: 'absolute', top: 14, right: 14, background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: darkMode ? '#94a3b8' : '#8c8c8c', lineHeight: 1 }}>✕</button>

            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div style={{ width: 56, height: 56, background: 'var(--color-primary-light)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 26 }}>📋</div>
              <h3 style={{ fontWeight: 800, fontSize: 'clamp(18px, 1.5vw, 20px)', color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: '0 0 6px' }}>Download Case Study</h3>
              <p style={{ fontSize: 'clamp(13px, 0.9vw, 14px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', margin: 0, lineHeight: 1.5 }}>
                {selectedCs.case_study_headline || selectedCs.title}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', display: 'block', marginBottom: 5 }}>Full Name *</label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={formValues.name}
                  onChange={e => { setFormValues(p => ({ ...p, name: e.target.value })); setFormErrors(p => ({ ...p, name: '' })); }}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: `1px solid ${formErrors.name ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: darkMode ? '#0f172a' : '#fff', color: darkMode ? '#f1f5f9' : '#000' }}
                />
                {formErrors.name && <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>{formErrors.name}</span>}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', display: 'block', marginBottom: 5 }}>
                  Work Email * <span style={{ fontSize: 11, fontWeight: 400, color: darkMode ? '#94a3b8' : 'var(--color-muted)' }}>(Corporate email only)</span>
                </label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={formValues.email}
                  onChange={e => { setFormValues(p => ({ ...p, email: e.target.value })); setFormErrors(p => ({ ...p, email: '' })); }}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: `1px solid ${formErrors.email ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: darkMode ? '#0f172a' : '#fff', color: darkMode ? '#f1f5f9' : '#000' }}
                />
                {formErrors.email && <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>{formErrors.email}</span>}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', display: 'block', marginBottom: 5 }}>Phone / Contact *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    value={formValues.country_code}
                    onChange={e => setFormValues(p => ({ ...p, country_code: e.target.value }))}
                    style={{
                      width: '135px',
                      padding: '10px 6px',
                      borderRadius: 8,
                      border: `1px solid ${darkMode ? '#475569' : '#d9d9d9'}`,
                      background: darkMode ? '#0f172a' : '#fff',
                      color: darkMode ? '#f1f5f9' : '#000',
                      fontSize: 13,
                      outline: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {COUNTRY_CODES.map(c => (
                      <option key={`${c.code}-${c.dial_code}`} value={c.dial_code}>
                        {c.flag} {c.dial_code} ({c.code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    placeholder="98765 43210"
                    value={formValues.contact}
                    onChange={e => { setFormValues(p => ({ ...p, contact: e.target.value })); setFormErrors(p => ({ ...p, contact: '' })); }}
                    style={{ flex: 1, padding: '10px 14px', borderRadius: 8, border: `1px solid ${formErrors.contact ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', background: darkMode ? '#0f172a' : '#fff', color: darkMode ? '#f1f5f9' : '#000' }}
                  />
                </div>
                {formErrors.contact && <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>{formErrors.contact}</span>}
              </div>

              {formErrors.submit && (
                <div style={{ padding: '10px 14px', background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 8, fontSize: 13, color: '#cf1322' }}>{formErrors.submit}</div>
              )}

              <button
                onClick={handleSubmit}
                disabled={submitting}
                style={{ width: '100%', padding: '12px', background: submitting ? '#bfbfbf' : 'var(--color-primary)', color: '#fff', fontWeight: 700, fontSize: 15, border: 'none', borderRadius: 10, cursor: submitting ? 'not-allowed' : 'pointer', marginTop: 4, transition: 'opacity .2s' }}
              >
                {submitting ? 'Submitting…' : 'Get Free Access →'}
              </button>

              <p style={{ textAlign: 'center', fontSize: 11, color: darkMode ? '#94a3b8' : 'var(--color-muted)', margin: 0 }}>
                By submitting, you agree to our Privacy Policy. No spam, ever.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// ── Why Publish With Us ─────────────────────────────────────────
const WHY_ITEMS = [
  { title: 'Targeted B2B Audience', desc: 'Reach 78M+ verified IT decision-makers, CXOs, and tech buyers across industries.' },
  { title: 'Measurable ROI', desc: 'Real-time analytics dashboard: track impressions, leads, downloads and engagement.' },
  { title: 'Thought Leadership', desc: 'Position your brand as an industry authority with expert-curated editorial placement.' },
  { title: 'Multi-Channel Distribution', desc: 'Your content amplified via newsletter, social, SEO and partner syndication networks.' },
  { title: 'Fast-Track Publishing', desc: 'Dedicated editorial team ensures your content goes live within 48 hours of approval.' },
  { title: 'Dedicated Account Manager', desc: 'White-glove support from strategy to execution, with a single point of contact for your team.' },
];

const WhyPublishSection = ({ darkMode = false }) => {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} className="why-publish-section" style={{
      margin: '56px 0',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(32px)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: 2 }}>Why Choose Us</span>
        <h2 style={{ fontSize: 'clamp(22px, 2.5vw, 28px)', fontWeight: 900, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: '8px 0 12px', lineHeight: 1.2 }}>The Smartest Way to Publish in B2B Tech</h2>
        <p style={{ color: darkMode ? '#94a3b8' : 'var(--color-muted)', fontSize: 'clamp(14px, 1vw, 15px)', maxWidth: 520, margin: '0 auto', padding: '0 16px' }}>From whitepapers to webinars, we give your content the reach, credibility and conversions it deserves.</p>
      </div>
      <div className="why-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 20
      }}>
        {WHY_ITEMS.map((item, i) => (
          <div key={i} className="why-item" style={{
            background: darkMode ? '#1e293b' : 'var(--color-surface)',
            borderRadius: 16,
            padding: 'clamp(20px, 2vw, 28px) clamp(18px, 1.5vw, 24px)',
            border: darkMode ? '1px solid #334155' : '1px solid #e5e7eb',
            boxShadow: darkMode ? '0 2px 12px rgba(0,0,0,0.3)' : '0 2px 12px rgba(74,124,255,0.06)',
            transition: 'transform .22s, box-shadow .22s',
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(20px)',
            transitionDelay: `${i * 80}ms`
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = darkMode ? '0 12px 32px rgba(0,0,0,0.4)' : '0 12px 32px rgba(74,124,255,0.14)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = darkMode ? '0 2px 12px rgba(0,0,0,0.3)' : '0 2px 12px rgba(74,124,255,0.06)'; }}
          >
            <div style={{ fontWeight: 700, fontSize: 'clamp(15px, 1.1vw, 16px)', color: darkMode ? '#f1f5f9' : 'var(--color-heading)', marginBottom: 8 }}>{item.title}</div>
            <div style={{ fontSize: 'clamp(13px, 0.9vw, 13.5px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', lineHeight: 1.65 }}>{item.desc}</div>
            <div style={{ marginTop: 18, height: 3, borderRadius: 2, background: 'var(--color-primary)', width: '40%' }} />
          </div>
        ))}
      </div>
      <div style={{ textAlign: 'center', marginTop: 36 }}>
        <Link to="/register" className="publish-cta" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--color-accent)',
          color: '#fff',
          fontWeight: 700,
          fontSize: 'clamp(14px, 1vw, 15px)',
          padding: 'clamp(11px, 1vw, 13px) clamp(24px, 2.5vw, 32px)',
          borderRadius: 12,
          textDecoration: 'none',
          boxShadow: '0 6px 20px rgba(74,124,255,0.35)',
          transition: 'transform .2s, box-shadow .2s'
        }}
          onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 10px 28px rgba(74,124,255,0.45)'; }}
          onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(74,124,255,0.35)'; }}
        >
          Start Publishing Today <ArrowRightOutlined style={{ fontSize: 13 }} />
        </Link>
      </div>
    </div>
  );
};

// ── Publishing Solutions ─────────────────────────────────────────
const SOLUTIONS = [
  { accent: 'var(--color-primary)', bg: 'var(--color-primary-light)', label: 'Articles & Blogs', desc: 'Long-form thought leadership, how-tos and opinion pieces that rank on Google and drive organic traffic.', tags: ['SEO Optimised', 'Editorial Review', 'Author Profile'] },
  { accent: 'var(--color-success)', bg: 'var(--color-primary-light)', label: 'Whitepapers & Reports', desc: 'Gated research assets that generate qualified leads. We handle design, hosting and lead capture forms.', tags: ['Lead Gen', 'Branded Design', 'CRM Integration'] },
  { accent: 'var(--color-accent)', bg: 'var(--color-primary-light)', label: 'Webinars & Events', desc: 'Live and on-demand virtual events promoted to our engaged audience of IT professionals.', tags: ['Registration Page', 'Email Promotion', 'Recording Hosting'] },
  { accent: 'var(--color-primary)', bg: 'var(--color-primary-light)', label: 'Sponsored News', desc: 'Get your product launches, partnerships and announcements in front of the right audience instantly.', tags: ['Instant Publish', 'Homepage Feature', 'Newsletter Blast'] },
];

const PublishingSolutions = ({ darkMode = false }) => {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} className="solutions-section" style={{
      margin: '56px 0',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(32px)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>
      <div style={{ textAlign: 'center', marginBottom: 36 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: '#6c5ce7', textTransform: 'uppercase', letterSpacing: 2 }}>Publishing Solutions</span>
        <h2 style={{ fontSize: 'clamp(22px, 2.2vw, 26px)', fontWeight: 900, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: '8px 0 10px' }}>Content Formats Built for B2B Impact</h2>
        <p style={{ color: darkMode ? '#94a3b8' : 'var(--color-muted)', fontSize: 'clamp(14px, 1vw, 14.5px)', maxWidth: 480, margin: '0 auto', padding: '0 16px' }}>Choose the format that fits your marketing goals. We handle the rest.</p>
      </div>
      <div className="solutions-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 18
      }}>
        {SOLUTIONS.map((s, i) => (
          <div key={i} className="solution-card" style={{
            background: darkMode ? '#1e293b' : 'var(--color-surface)',
            borderRadius: 18,
            overflow: 'hidden',
            border: `1px solid ${s.accent}22`,
            boxShadow: darkMode ? `0 4px 18px ${s.accent}15` : `0 4px 18px ${s.accent}0d`,
            transition: 'transform .22s, box-shadow .22s',
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(24px)',
            transitionDelay: `${i * 90}ms`
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = darkMode ? `0 16px 36px ${s.accent}33` : `0 16px 36px ${s.accent}22`; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = darkMode ? `0 4px 18px ${s.accent}15` : `0 4px 18px ${s.accent}0d`; }}
          >
            <div style={{ height: 5, background: s.accent }} />
            <div style={{ padding: 'clamp(18px, 1.8vw, 24px) clamp(16px, 1.5vw, 22px) clamp(20px, 1.8vw, 26px)' }}>
              <div style={{ fontWeight: 800, fontSize: 'clamp(15px, 1.2vw, 16px)', color: darkMode ? '#f1f5f9' : 'var(--color-heading)', marginBottom: 10 }}>{s.label}</div>
              <div style={{ fontSize: 'clamp(13px, 0.85vw, 13.5px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', lineHeight: 1.65, marginBottom: 18 }}>{s.desc}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {s.tags.map(t => (
                  <span key={t} style={{ fontSize: 11, fontWeight: 600, color: s.accent, background: s.bg, borderRadius: 20, padding: '3px 10px', border: `1px solid ${s.accent}33` }}>{t}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ── Newsletter box ───────────────────────────────────────────────
const NewsletterBox = () => {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} className="newsletter-box" style={{
      background: 'var(--color-primary)',
      borderRadius: 20,
      padding: 'clamp(32px, 4vw, 48px) clamp(20px, 3vw, 40px)',
      textAlign: 'center',
      margin: '48px 0',
      opacity: visible ? 1 : 0,
      transform: visible ? 'scale(1)' : 'scale(.97)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>
      <div style={{ fontSize: 13, color: 'rgba(255,255,255,.7)', fontWeight: 600, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 12 }}>Stay Ahead of the Curve</div>
      <h2 style={{ color: '#fff', fontSize: 'clamp(22px, 2.5vw, 28px)', fontWeight: 800, margin: '0 0 10px' }}>Get the Latest Tech Insights</h2>
      <p style={{ color: 'rgba(255,255,255,.8)', fontSize: 'clamp(14px, 1vw, 15px)', margin: '0 0 28px', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto' }}>
        Join 50,000+ tech professionals. Weekly digest of AI, cloud, cybersecurity & more.
      </p>
      <NewsletterSubscribeForm darkMode={true} />
    </div>
  );
};

// ── TGS Tech Info Platform Pillars (Concept Showcase) ──
const PIPELINE_CARDS = [
  {
    step: '01',
    tag: 'EXPLORE & READ',
    status: '1,200+ INSIGHTS',
    icon: '📰',
    title: 'Read Deep Tech Insights',
    desc: 'Enterprise Tech • AI & Cloud • Cybersecurity • Software Reviews',
    subtitle: 'Stay ahead with daily research-backed tech articles, analysis, and breaking news.',
    accentColor: '#38BDF8',
    leftHeader: '📖 Free Knowledge',
    leftSubtitle: 'Curated Topics',
    leftTitle: '14+ Tech Categories',
    leftDesc: 'In-depth coverage of AI, Cloud Infrastructure, HR Tech, ERP & Cybersecurity.',
    leftBadges: ['1,200+ Articles', 'Fact-Checked', 'Free Access'],
    rightHeader: '💡 Value For You',
    rightSubtitle: 'Always Ahead',
    rightTitle: 'Make Smarter Decisions',
    rightDesc: 'Actionable takeaways designed for developers, IT managers & technology leaders.',
    rightBadges: ['3-5 Min Reads', 'Zero Clickbait', 'Expert Verified ✓'],
  },
  {
    step: '02',
    tag: 'BECOME AN AUTHOR',
    status: 'OPEN TO ALL',
    icon: '✍️',
    title: 'Publish Your Own Content',
    desc: 'Open Contributor Community • Visual Builder • Global Byline',
    subtitle: 'Write and submit your insights. Get published with your own permanent author byline.',
    accentColor: '#F59E0B',
    leftHeader: '📝 Write & Submit',
    leftSubtitle: 'Author Studio',
    leftTitle: 'Draft in Rich Editor',
    leftDesc: 'Submit blogs, tutorials, and opinion pieces with formatting, images & code blocks.',
    leftBadges: ['Fast 24h Review', 'SEO Optimized', 'Easy Editor'],
    rightHeader: '🚀 Your Recognition',
    rightSubtitle: 'Global Reach',
    rightTitle: 'Reach 2.4M+ Global Readers',
    rightDesc: 'Build your industry authority, verified author profile, and expand professional network.',
    rightBadges: ['Permanent Byline ✓', 'Author Profile', 'Social Reach'],
  },
  {
    step: '03',
    tag: 'BUYING DECISIONS',
    status: 'DATA-DRIVEN',
    icon: '⚖️',
    title: 'Comparison Reports & Guides',
    desc: 'HR Tech • ERP • CRM • Cloud & DevOps Software Evaluations',
    subtitle: 'Unbiased side-by-side software evaluations to help companies pick the right tools.',
    accentColor: '#10B981',
    leftHeader: '📊 Software Matrix',
    leftSubtitle: 'Direct Evaluation',
    leftTitle: 'Side-by-Side Analysis',
    leftDesc: 'Compare top tools: ADP vs Paylocity, Workday vs SAP, NetSuite vs Sage & more.',
    leftBadges: ['Feature Matrix', 'Transparent Pricing', 'Pros & Cons'],
    rightHeader: '🎯 Buyer Confidence',
    rightSubtitle: 'Save Months',
    rightTitle: 'Choose The Right Tech Stack',
    rightDesc: 'Data-backed comparisons and consultation requests ensure confident buying decisions.',
    rightBadges: ['Zero Guesswork', 'Free Consultation', 'ROI Evaluated ✓'],
  },
  {
    step: '04',
    tag: 'FOR TECH BRANDS',
    status: 'LEAD ENGINE',
    icon: '🎯',
    title: 'Whitepapers & B2B Enquiries',
    desc: 'Free Research Downloads • In-depth Case Studies • B2B Enquiry Engine',
    subtitle: 'Download research papers for free, or publish your whitepaper to capture leads.',
    accentColor: '#F7941D',
    leftHeader: '📄 Research Library',
    leftSubtitle: 'Free Access',
    leftTitle: 'Download Whitepapers',
    leftDesc: 'Access downloadable enterprise guides, vendor whitepapers, and customer case studies.',
    leftBadges: ['Free PDF Access', 'Real Case Studies', 'Deep Research'],
    rightHeader: '👥 B2B Lead Engine',
    rightSubtitle: 'CRM Connected',
    rightTitle: 'Connect With Tech Buyers',
    rightDesc: 'Tech companies capture high-intent enquiries from verified enterprise decision makers.',
    rightBadges: ['Verified CXO Leads ✓', 'Instant CRM Sync', 'High Intent'],
  },
  {
    step: '05',
    tag: 'COMMUNITY & SCALE',
    status: '115+ COUNTRIES',
    icon: '🌐',
    title: 'Global Tech Intelligence Hub',
    desc: '2.4M+ Annual Readers • 500+ Top Contributors • Weekly Briefings',
    subtitle: 'A vibrant knowledge ecosystem connecting technology creators, enterprise buyers, and thinkers.',
    accentColor: '#06B6D4',
    leftHeader: '🌍 Global Readership',
    leftSubtitle: 'Worldwide',
    leftTitle: '115+ Countries Connected',
    leftDesc: 'Read by CIOs, CTOs, engineers, startup founders, and enterprise IT leaders worldwide.',
    leftBadges: ['500+ Writers', 'Global Edge CDN', 'Fast Loading'],
    rightHeader: '📈 Trusted Media',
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
  const [strikeActive, setStrikeActive] = useState(false);
  const [typingComplete, setTypingComplete] = useState(false);
  const [cursorBlink, setCursorBlink] = useState(true);

  // Blinking cursor
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setCursorBlink((prev) => !prev);
    }, 500);
    return () => clearInterval(blinkInterval);
  }, []);

  useEffect(() => {
    let strikeTimer;
    let typeTimer;
    let typeInterval;
    let loopTimer;

    const startSequence = () => {
      setStrikeActive(false);
      setDisplayedText("");
      setTypingComplete(false);

      // Delay before line 1 strike-through line draws
      strikeTimer = setTimeout(() => {
        setStrikeActive(true);

        // Once strike line finishes drawing across the words (~1600ms), start typing line 2
        typeTimer = setTimeout(() => {
          let i = 0;
          typeInterval = setInterval(() => {
            i++;
            setDisplayedText(fullText.slice(0, i));
            if (i >= fullText.length) {
              clearInterval(typeInterval);
              setTypingComplete(true);

              // Pause 7s before repeating sequence smoothly
              loopTimer = setTimeout(() => {
                startSequence();
              }, 7000);
            }
          }, 115);
        }, 1650);
      }, 500);
    };

    startSequence();

    return () => {
      clearTimeout(strikeTimer);
      clearTimeout(typeTimer);
      clearInterval(typeInterval);
      clearTimeout(loopTimer);
    };
  }, []);

  const splitIndex = "Submit it. ".length;
  const part1 = displayedText.slice(0, splitIndex);
  const part2 = displayedText.slice(splitIndex);

  return (
    <div style={{ margin: '0 0 20px', minHeight: 'clamp(90px, 9vw, 130px)', width: '100%', maxWidth: '100%' }}>
      {/* 1st Line: Pitch. Wait. Hope. with animated center horizontal strike line */}
      <div style={{ marginBottom: 6 }}>
        <span
          style={{
            position: 'relative',
            display: 'inline-block',
            fontSize: 'clamp(20px, 2.4vw, 32px)',
            fontWeight: 700,
            color: strikeActive ? 'rgba(255, 255, 255, 0.42)' : '#FFFFFF',
            transition: 'color 1.2s ease',
            whiteSpace: 'nowrap',
            lineHeight: 1.2,
          }}
        >
          Pitch. Wait. Hope.
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              top: '52%',
              height: '3.5px',
              width: strikeActive ? '100%' : '0%',
              background: 'linear-gradient(90deg, #F7941D 0%, #FF5722 100%)',
              borderRadius: '2px',
              boxShadow: '0 0 10px rgba(247, 148, 29, 0.7)',
              transition: 'width 1.6s cubic-bezier(0.25, 1, 0.5, 1)',
              pointerEvents: 'none',
            }}
          />
        </span>
      </div>

      {/* 2nd Line: Submit it. Get published. with typing animation */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          minHeight: 'clamp(36px, 4.4vw, 56px)',
          width: '100%',
          maxWidth: '100%',
        }}
      >
        <span
          style={{
            fontSize: 'clamp(24px, 2.7vw, 40px)',
            fontWeight: 900,
            letterSpacing: '-0.8px',
            lineHeight: 1.15,
            wordBreak: 'break-word',
          }}
        >
          <span style={{ color: '#FFFFFF' }}>{part1}</span>
          {part2 && (
            <span
              className="orange-shimmer-text"
              style={{
                background: 'linear-gradient(120deg, #F7941D 20%, #FFE0B2 50%, #0AAEEF 80%)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'shimmerGrad 4s linear infinite',
              }}
            >
              {part2}
            </span>
          )}
        </span>
        {/* Glowing typing cursor */}
        <span
          style={{
            display: 'inline-block',
            width: '3px',
            height: 'clamp(22px, 2.4vw, 34px)',
            background: '#F7941D',
            marginLeft: '4px',
            borderRadius: '2px',
            opacity: typingComplete ? (cursorBlink ? 1 : 0) : 1,
            boxShadow: '0 0 8px #F7941D',
            verticalAlign: 'middle',
            flexShrink: 0,
            transition: 'opacity 0.12s ease',
          }}
        />
      </div>
    </div>
  );
};

// ── Hero Section (WITH PIPELINE CARDS SHOWCASE) ──
const HeroSection = () => {
  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const navigate = useNavigate();
  const timerRef = useRef(null);

  const startTimer = () => {
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActive(prev => (prev + 1) % PIPELINE_CARDS.length);
    }, 3800);
  };

  useEffect(() => {
    if (!isPaused) {
      startTimer();
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPaused]);

  const goTo = i => {
    setActive(i);
    startTimer();
  };

  return (
    <div className="hero-section" style={{
      background: 'linear-gradient(135deg, #0B1F4D 0%, #0A1229 60%, #070D1E 100%)',
      position: 'relative',
      overflow: 'hidden',
      contain: 'paint',
      clipPath: 'inset(0)',
      padding: '40px 0 48px'
    }}>
      {/* Animated Floating Ambient Background Mesh Blobs */}
      <div style={{
        position: 'absolute',
        top: '-20%',
        left: '-10%',
        width: 500,
        height: 500,
        background: 'radial-gradient(circle, rgba(247,148,29,0.18) 0%, rgba(247,148,29,0) 70%)',
        filter: 'blur(80px)',
        pointerEvents: 'none',
        animation: 'heroBlobFloat 12s infinite alternate ease-in-out'
      }} />

      <div style={{
        position: 'absolute',
        bottom: '-20%',
        right: '-10%',
        width: 550,
        height: 550,
        background: 'radial-gradient(circle, rgba(10,174,239,0.2) 0%, rgba(10,174,239,0) 70%)',
        filter: 'blur(90px)',
        pointerEvents: 'none',
        animation: 'heroBlobFloat 15s infinite alternate-reverse ease-in-out'
      }} />

      {/* Modern Tech Grid Pattern Overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        opacity: 0.05,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
        backgroundSize: '36px 36px',
        pointerEvents: 'none'
      }} />

      <div className="hero-grid" style={{
        maxWidth: 1240,
        margin: '0 auto',
        padding: '0 24px',
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
        gap: 'clamp(32px, 4vw, 56px)',
        alignItems: 'center',
        position: 'relative',
        zIndex: 2,
        width: '100%',
        boxSizing: 'border-box'
      }}>
        {/* LEFT COLUMN - Messaging & CTAs */}
        <div className="hero-left" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          textAlign: 'left',
          minWidth: 0,
          width: '100%'
        }}>
          {/* Top Status Pill Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 30,
            padding: '7px 18px',
            marginBottom: 20,
            backdropFilter: 'blur(12px)',
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
          }}>
            <span style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: '#5BBD2B',
              display: 'inline-block',
              boxShadow: '0 0 10px #5BBD2B',
              animation: 'pulseDot 2s infinite'
            }} />
            <span style={{
              fontSize: 12,
              color: '#FFFFFF',
              fontWeight: 700,
              letterSpacing: 1.2,
              textTransform: 'uppercase'
            }}>
              Live B2B Intelligence
            </span>
          </div>

          {/* Main Dynamic Headline */}
          <HeroHeadline />

          {/* Subtitle */}
          <p style={{
            color: 'rgba(241, 245, 249, 0.88)',
            fontSize: 'clamp(15px, 1.1vw, 17.5px)',
            lineHeight: 1.7,
            margin: '0 0 28px',
            maxWidth: 540,
            fontWeight: 400
          }}>
            Write your own article, hit submit, and watch it go live on TGS with your name on it. Join the contributor community and publish whenever you have something to say.
          </p>

          {/* Dual Action CTA Buttons */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 28 }}>
            {/* Primary CTA: Explore Insights (Animated Shimmer Button) */}
            <ShimmerButton
              onClick={() => navigate('/articles')}
              shimmerColor="#FFFFFF"
              shimmerSize="0.1em"
              shimmerDuration="2.5s"
              borderRadius="24px"
              background="linear-gradient(135deg, #F7941D 0%, #E67E00 100%)"
              className="px-7 py-3 text-sm font-extrabold shadow-[0_6px_24px_rgba(247,148,29,0.45)] hover:shadow-[0_10px_30px_rgba(247,148,29,0.65)] hover:-translate-y-0.5 hover:scale-[1.03] transition-all duration-300 gap-2 border-0"
            >
              <span className="flex items-center gap-2 text-white font-extrabold text-sm tracking-wide z-10">
                Explore Insights <ArrowRightOutlined style={{ fontSize: 13 }} />
              </span>
            </ShimmerButton>

            {/* Secondary CTA: Publish Content */}
            <button
              onClick={() => navigate('/register')}
              style={{
                padding: '12px 26px',
                borderRadius: 24,
                border: '1.5px solid rgba(255, 255, 255, 0.3)',
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#FFFFFF',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                backdropFilter: 'blur(10px)',
                transition: 'all .25s ease',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#0AAEEF';
                e.currentTarget.style.background = 'rgba(10, 174, 239, 0.15)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Publish Content
            </button>
          </div>

          {/* Topic Pills Row */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>Top Topics:</span>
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
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.85)',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 16,
                  padding: '4px 14px',
                  cursor: 'pointer',
                  transition: 'all .2s ease'
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = 'rgba(10, 174, 239, 0.2)';
                  e.currentTarget.style.borderColor = '#0AAEEF';
                  e.currentTarget.style.color = '#FFFFFF';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.14)';
                  e.currentTarget.style.color = 'rgba(255,255,255,0.85)';
                }}
              >
                {t.label}
              </span>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN - Precision Mechanical Pipeline Cards Showcase */}
        <div
          className="hero-right"
          style={{ position: 'relative', minWidth: 0, width: '100%' }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          <div
            style={{
              position: 'relative',
              borderRadius: 24,
              overflow: 'hidden',
              boxShadow: '0 32px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(255,255,255,0.14)',
              background: 'linear-gradient(145deg, rgba(11, 20, 44, 0.94) 0%, rgba(15, 23, 42, 0.98) 100%)',
              backdropFilter: 'blur(20px)',
              padding: '20px 22px 18px',
              minHeight: 'clamp(460px, 38vw, 510px)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            {/* Ambient Background Tech Grid Overlay */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                opacity: 0.08,
                backgroundImage: 'linear-gradient(rgba(56, 189, 248, 0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.4) 1px, transparent 1px)',
                backgroundSize: '24px 24px',
                pointerEvents: 'none',
              }}
            />

            {/* Ambient Neon Radial Blobs */}
            <div
              style={{
                position: 'absolute',
                top: '-20%',
                right: '-10%',
                width: 260,
                height: 260,
                background: 'radial-gradient(circle, rgba(247, 148, 29, 0.22) 0%, transparent 70%)',
                filter: 'blur(50px)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: '-20%',
                left: '-10%',
                width: 260,
                height: 260,
                background: 'radial-gradient(circle, rgba(56, 189, 248, 0.2) 0%, transparent 70%)',
                filter: 'blur(50px)',
                pointerEvents: 'none',
              }}
            />

            {/* ── TOP HUD HEADER BAR ── */}
            <div
              style={{
                position: 'relative',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
                paddingBottom: 10,
                marginBottom: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#38BDF8',
                    boxShadow: '0 0 10px #38BDF8',
                    display: 'inline-block',
                    animation: 'pulseDot 2s infinite',
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 1.4,
                    textTransform: 'uppercase',
                    background: 'linear-gradient(90deg, #38BDF8 0%, #FFFFFF 50%, #F7941D 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  Platform Ecosystem • What We Offer
                </span>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#F7941D',
                    boxShadow: '0 0 10px #F7941D',
                    display: 'inline-block',
                    animation: 'pulseDot 2s infinite 1s',
                  }}
                />
              </div>

              {/* Step indicator counter badge */}
              <div
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#F7941D',
                  background: 'rgba(247, 148, 29, 0.12)',
                  border: '1px solid rgba(247, 148, 29, 0.35)',
                  borderRadius: 12,
                  padding: '2px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>PILLAR {active + 1} / {PIPELINE_CARDS.length}</span>
              </div>
            </div>

            {/* ── TOP INTERACTIVE TIMELINE TABS (01 Read → 02 Publish → 03 Compare → 04 Whitepapers → 05 Global Reach) ── */}
            <div
              style={{
                position: 'relative',
                zIndex: 10,
                display: 'grid',
                gridTemplateColumns: 'repeat(5, 1fr)',
                gap: 4,
                background: 'rgba(5, 12, 28, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                borderRadius: 14,
                padding: '4px',
                marginBottom: 12,
              }}
            >
              {[
                { idx: 0, num: '01', label: 'Read Tech', icon: '📰', color: '#38BDF8' },
                { idx: 1, num: '02', label: 'Publish', icon: '✍️', color: '#F59E0B' },
                { idx: 2, num: '03', label: 'Compare', icon: '⚖️', color: '#10B981' },
                { idx: 3, num: '04', label: 'Whitepapers', icon: '🎯', color: '#F7941D' },
                { idx: 4, num: '05', label: 'Global Reach', icon: '🌐', color: '#06B6D4' },
              ].map(tab => {
                const isActive = active === tab.idx;
                const isPassed = active > tab.idx;
                return (
                  <button
                    key={tab.num}
                    onClick={() => goTo(tab.idx)}
                    style={{
                      outline: 'none',
                      cursor: 'pointer',
                      padding: '5px 3px',
                      borderRadius: 10,
                      background: isActive
                        ? `linear-gradient(135deg, ${tab.color}25 0%, ${tab.color}10 100%)`
                        : 'transparent',
                      border: isActive ? `1px solid ${tab.color}66` : '1px solid transparent',
                      boxShadow: isActive ? `0 0 12px ${tab.color}25` : 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 2,
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                      position: 'relative',
                    }}
                    onMouseEnter={e => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                      }
                    }}
                    onMouseLeave={e => {
                      if (!isActive) {
                        e.currentTarget.style.background = 'transparent';
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ fontSize: 11 }}>{tab.icon}</span>
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: isActive ? 800 : 600,
                          color: isActive ? '#FFFFFF' : isPassed ? 'rgba(255, 255, 255, 0.75)' : 'rgba(255, 255, 255, 0.45)',
                          letterSpacing: '-0.2px',
                        }}
                      >
                        {tab.label}
                      </span>
                    </div>

                    {/* Mini Pipeline Active Tracker Bar */}
                    <div
                      style={{
                        width: '100%',
                        height: 2.5,
                        borderRadius: 2,
                        background: isActive
                          ? tab.color
                          : isPassed
                            ? 'rgba(16, 185, 129, 0.45)'
                            : 'rgba(255, 255, 255, 0.1)',
                        boxShadow: isActive ? `0 0 6px ${tab.color}` : 'none',
                        transition: 'all 0.3s ease',
                        marginTop: 2,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* ── CARD STAGE DISPLAY AREA (3D Layered Card Deck - Apple / Stripe Style) ── */}
            <div
              style={{
                position: 'relative',
                flex: 1,
                minHeight: 'clamp(320px, 28vw, 360px)',
                display: 'flex',
                alignItems: 'center',
                zIndex: 10,
                perspective: '1200px',
                perspectiveOrigin: '50% 30%',
                transformStyle: 'preserve-3d',
                paddingTop: 24,
                marginBottom: 6,
              }}
            >
              {PIPELINE_CARDS.map((card, i) => {
                const total = PIPELINE_CARDS.length;
                const offset = (i - active + total) % total;
                const isCurrent = offset === 0;
                const isNext = offset === 1;
                const isNextNext = offset === 2;
                const isExiting = offset === total - 1;

                let transform = 'translate3d(0, -30px, -110px) scale(0.85)';
                let opacity = 0;
                let zIndex = 1;
                let pointerEvents = 'none';
                let filter = 'none';
                let cursor = 'default';

                if (isCurrent) {
                  transform = 'translate3d(0, 0px, 0px) scale(1) rotateX(0deg)';
                  opacity = 1;
                  zIndex = 25;
                  pointerEvents = 'auto';
                  filter = 'none';
                } else if (isNext) {
                  transform = 'translate3d(0, -12px, -40px) scale(0.955) rotateX(1.6deg)';
                  opacity = 0.72;
                  zIndex = 18;
                  pointerEvents = 'auto';
                  cursor = 'pointer';
                  filter = 'brightness(0.78) contrast(0.95)';
                } else if (isNextNext) {
                  transform = 'translate3d(0, -22px, -80px) scale(0.91) rotateX(3deg)';
                  opacity = 0.42;
                  zIndex = 12;
                  pointerEvents = 'auto';
                  cursor = 'pointer';
                  filter = 'brightness(0.6) blur(0.4px)';
                } else if (isExiting) {
                  transform = 'translate3d(0, 36px, 20px) scale(0.97) rotateX(-2deg)';
                  opacity = 0;
                  zIndex = 30;
                  pointerEvents = 'none';
                }

                return (
                  <div
                    key={card.step}
                    onClick={() => {
                      if (isNext || isNextNext) goTo(i);
                    }}
                    style={{
                      position: isCurrent ? 'relative' : 'absolute',
                      inset: 0,
                      opacity,
                      transform,
                      zIndex,
                      pointerEvents,
                      filter,
                      cursor,
                      transition: 'all 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
                      borderRadius: 18,
                      background: isCurrent
                        ? 'linear-gradient(160deg, rgba(16, 28, 62, 0.94) 0%, rgba(10, 18, 42, 0.98) 100%)'
                        : 'linear-gradient(160deg, rgba(12, 22, 48, 0.92) 0%, rgba(8, 14, 32, 0.96) 100%)',
                      border: `1.5px solid ${isCurrent ? card.accentColor : isNext ? `${card.accentColor}77` : 'rgba(255, 255, 255, 0.12)'}`,
                      boxShadow: isCurrent
                        ? `0 0 32px ${card.accentColor}33, 0 20px 45px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255,255,255,0.2)`
                        : isNext
                          ? `0 -8px 24px rgba(0, 0, 0, 0.5), 0 0 18px ${card.accentColor}25, inset 0 1px 0 rgba(255,255,255,0.12)`
                          : `0 -12px 30px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255,255,255,0.06)`,
                      padding: '18px 20px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      width: '100%',
                    }}
                    onMouseEnter={e => {
                      if (isNext) e.currentTarget.style.transform = 'translate3d(0, -15px, -30px) scale(0.965) rotateX(1deg)';
                    }}
                    onMouseLeave={e => {
                      if (isNext) e.currentTarget.style.transform = 'translate3d(0, -12px, -40px) scale(0.955) rotateX(1.6deg)';
                    }}
                  >
                    {/* Glowing Laser Scanner Line (Active Card Only) */}
                    {isCurrent && (
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          height: '2.5px',
                          background: `linear-gradient(90deg, transparent 0%, ${card.accentColor} 30%, #FFFFFF 50%, ${card.accentColor} 70%, transparent 100%)`,
                          boxShadow: `0 0 14px ${card.accentColor}, 0 0 28px ${card.accentColor}`,
                          animation: 'cardScanLine 2.2s ease-in-out infinite alternate',
                          zIndex: 20,
                          pointerEvents: 'none',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            left: '15%',
                            right: '15%',
                            top: '-8px',
                            height: '18px',
                            background: `radial-gradient(ellipse at center, ${card.accentColor}55 0%, transparent 80%)`,
                            filter: 'blur(3px)',
                          }}
                        />
                      </div>
                    )}

                    {/* Top Node Tag & Status */}
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span
                            style={{
                              fontFamily: "'JetBrains Mono', monospace",
                              fontSize: 11,
                              fontWeight: 800,
                              letterSpacing: '0.08em',
                              color: card.accentColor,
                            }}
                          >
                            {card.tag}
                          </span>
                          {(isNext || isNextNext) && (
                            <span
                              style={{
                                fontFamily: "'JetBrains Mono', monospace",
                                fontSize: 9.5,
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: 8,
                                background: `${card.accentColor}25`,
                                border: `1px solid ${card.accentColor}66`,
                                color: card.accentColor,
                                letterSpacing: 0.5,
                              }}
                            >
                              {isNext ? '▶ NEXT' : 'STAGE'}
                            </span>
                          )}
                        </div>
                        <span
                          style={{
                            fontFamily: "'JetBrains Mono', monospace",
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: `${card.accentColor}22`,
                            color: card.accentColor,
                            border: `1px solid ${card.accentColor}55`,
                            boxShadow: `0 0 10px ${card.accentColor}33`,
                          }}
                        >
                          ● {card.status}
                        </span>
                      </div>

                      {/* Title Row */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 6 }}>
                        <span style={{ fontSize: 26, lineHeight: 1 }}>{card.icon}</span>
                        <div>
                          <h3
                            style={{
                              margin: 0,
                              color: '#FFFFFF',
                              fontSize: 'clamp(17px, 1.6vw, 22px)',
                              fontWeight: 800,
                              letterSpacing: '-0.3px',
                            }}
                          >
                            {card.title}
                          </h3>
                          <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.65)', fontWeight: 500, marginTop: 2 }}>
                            {card.desc}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── SPLIT-SCREEN PLATFORM CAPABILITY SHOWCASE ── */}
                    <div
                      style={{
                        background: 'rgba(4, 9, 22, 0.85)',
                        border: `1px solid ${card.accentColor}33`,
                        borderRadius: 14,
                        padding: '12px',
                        margin: '8px 0 6px',
                        boxShadow: `0 10px 30px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08)`,
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      {/* Ambient background illumination */}
                      <div
                        style={{
                          position: 'absolute',
                          top: '-40%',
                          right: '-20%',
                          width: 150,
                          height: 150,
                          background: `radial-gradient(circle, ${card.accentColor}20 0%, transparent 70%)`,
                          pointerEvents: 'none',
                        }}
                      />

                      {/* Header bar showing Platform Concept Mode */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: 8,
                          paddingBottom: 6,
                          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
                          fontSize: 10,
                          fontFamily: "'JetBrains Mono', monospace",
                        }}
                      >
                        <span style={{ color: 'rgba(255, 255, 255, 0.55)', display: 'flex', alignItems: 'center', gap: 5 }}>
                          <span>PLATFORM CAPABILITY:</span>
                          <span style={{ color: card.accentColor, fontWeight: 700 }}>WHAT YOU GET ➔ YOUR BENEFIT</span>
                        </span>
                        <span
                          style={{
                            color: '#34D399',
                            background: 'rgba(16, 185, 129, 0.15)',
                            padding: '1px 7px',
                            borderRadius: 4,
                            fontWeight: 700,
                          }}
                        >
                          ● LIVE ECOSYSTEM
                        </span>
                      </div>

                      {/* The 2-Column Split Screen Layout */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 28px 1fr',
                          gap: 6,
                          alignItems: 'stretch',
                        }}
                      >
                        {/* ── LEFT HALF: WHAT YOU GET / ACCESS ── */}
                        <div
                          style={{
                            background: 'rgba(15, 23, 42, 0.7)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRadius: 10,
                            padding: '8px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 9.5, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.8, textTransform: 'uppercase' }}>
                              {card.leftHeader}
                            </span>
                            <span style={{ fontSize: 8.5, color: '#64748B', fontFamily: "'JetBrains Mono', monospace" }}>
                              {card.leftSubtitle}
                            </span>
                          </div>

                          <div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: '#F1F5F9', marginBottom: 3 }}>
                              {card.leftTitle}
                            </div>
                            <div style={{ fontSize: 9.5, color: '#94A3B8', lineHeight: 1.35, marginBottom: 6 }}>
                              {card.leftDesc}
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {card.leftBadges && card.leftBadges.map((badge, bIdx) => (
                                <span key={bIdx} style={{ fontSize: 8.5, background: 'rgba(255,255,255,0.06)', padding: '1px 5px', borderRadius: 3, color: '#CBD5E1' }}>
                                  {badge}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* ── CENTER DIVIDER: CONNECTOR ── */}
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                          }}
                        >
                          <div style={{ width: 1.5, flex: 1, background: `linear-gradient(180deg, transparent, ${card.accentColor}66, transparent)` }} />
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              background: '#0B1530',
                              border: `1.5px solid ${card.accentColor}`,
                              boxShadow: `0 0 10px ${card.accentColor}66`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 10,
                              color: card.accentColor,
                              margin: '4px 0',
                              fontWeight: 900,
                            }}
                          >
                            ➔
                          </div>
                          <div style={{ width: 1.5, flex: 1, background: `linear-gradient(180deg, transparent, ${card.accentColor}66, transparent)` }} />
                        </div>

                        {/* ── RIGHT HALF: YOUR BENEFIT / OUTCOME ── */}
                        <div
                          style={{
                            background: `linear-gradient(145deg, rgba(16, 32, 70, 0.85) 0%, rgba(9, 20, 48, 0.95) 100%)`,
                            border: `1px solid ${card.accentColor}55`,
                            borderRadius: 10,
                            padding: '8px 10px',
                            boxShadow: `0 4px 16px ${card.accentColor}18`,
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                            <span style={{ fontSize: 9.5, fontWeight: 800, color: card.accentColor, letterSpacing: 0.8, textTransform: 'uppercase' }}>
                              {card.rightHeader}
                            </span>
                            <span style={{ fontSize: 8.5, color: '#34D399', fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>
                              {card.rightSubtitle}
                            </span>
                          </div>

                          <div>
                            <div style={{ fontSize: 11, fontWeight: 800, color: '#FFFFFF', marginBottom: 3 }}>
                              {card.rightTitle}
                            </div>
                            <div style={{ fontSize: 9.5, color: '#BFDBFE', lineHeight: 1.35, marginBottom: 6 }}>
                              {card.rightDesc}
                            </div>
                            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                              {card.rightBadges && card.rightBadges.map((badge, bIdx) => (
                                <span key={bIdx} style={{ fontSize: 8.5, background: `${card.accentColor}25`, color: card.accentColor, padding: '1px 6px', borderRadius: 3, fontWeight: 700 }}>
                                  {badge}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Subtitle */}
                    <div style={{ fontSize: 11, color: 'rgba(255, 255, 255, 0.55)', fontStyle: 'italic', marginTop: 4 }}>
                      ⚡ {card.subtitle}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ── BOTTOM PIPELINE STEP SELECTORS / PROGRESS DOTS ── */}
            <div
              style={{
                position: 'relative',
                zIndex: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 12,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                marginTop: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {PIPELINE_CARDS.map((card, idx) => (
                  <button
                    key={card.step}
                    onClick={() => goTo(idx)}
                    title={`Stage ${idx + 1}: ${card.title}`}
                    style={{
                      width: active === idx ? 28 : 8,
                      height: 8,
                      borderRadius: 10,
                      border: 'none',
                      cursor: 'pointer',
                      background: active === idx ? card.accentColor : 'rgba(255, 255, 255, 0.25)',
                      boxShadow: active === idx ? `0 0 10px ${card.accentColor}` : 'none',
                      transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                      padding: 0,
                    }}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: 'rgba(255, 255, 255, 0.45)', fontFamily: "'JetBrains Mono', monospace", letterSpacing: 0.8, textTransform: 'uppercase', marginRight: 2 }}>
                  3D Deck Stack
                </span>
                <button
                  onClick={() => goTo((active - 1 + PIPELINE_CARDS.length) % PIPELINE_CARDS.length)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#FFFFFF',
                    borderRadius: 8,
                    width: 26,
                    height: 26,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: 11,
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(247, 148, 29, 0.25)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; }}
                >
                  ◀
                </button>
                <button
                  onClick={() => goTo((active + 1) % PIPELINE_CARDS.length)}
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#FFFFFF',
                    borderRadius: 8,
                    width: 26,
                    height: 26,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    fontSize: 11,
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(247, 148, 29, 0.25)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)'; }}
                >
                  ▶
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes cursorBlink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes cardScanLine {
          0% { top: 0%; opacity: 0.85; }
          50% { opacity: 1; }
          100% { top: 96%; opacity: 0.85; }
        }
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

        /* Desktop & Large Screens */
        @media (min-width: 1025px) {
          .hero-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            gap: 44px !important;
            min-height: 220px !important;
          }
          .hero-left {
            order: 0 !important;
            min-width: 0 !important;
            width: 100% !important;
          }
          .hero-right {
            order: 1 !important;
            min-width: 0 !important;
            width: 100% !important;
          }
          .hero-section {
            min-height: 220px !important;
          }
          .hero-right img {
            height: 280px !important;
          }
          .hero-left h1 {
            font-size: 52px !important;
          }
          .hero-left p {
            font-size: 18px !important;
            max-width: 520px !important;
          }
          .hero-left .hero-tag {
            font-size: 14px !important;
            padding: 6px 18px !important;
          }
          .hero-left .hero-badge {
            font-size: 13px !important;
            padding: 6px 18px !important;
          }
        }

        /* Tablet/Laptop */
        @media (min-width: 769px) and (max-width: 1024px) {
          .hero-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important;
            gap: 32px !important;
            min-height: 200px !important;
          }
          .hero-left {
            order: 0 !important;
            min-width: 0 !important;
            width: 100% !important;
          }
          .hero-right {
            order: 1 !important;
            min-width: 0 !important;
            width: 100% !important;
          }
          .hero-section {
            min-height: 200px !important;
          }
          .hero-right img {
            height: 240px !important;
          }
          .hero-left h1 {
            font-size: 38px !important;
          }
          .hero-left p {
            font-size: 16px !important;
            max-width: 480px !important;
          }
          .hero-left .hero-tag {
            font-size: 13px !important;
            padding: 5px 16px !important;
          }
        }

        /* Mobile Styles - Left on top, Right below with LARGER images */
        @media (max-width: 768px) {
          .hero-grid {
            grid-template-columns: 1fr !important;
            gap: 16px !important;
            min-height: auto !important;
            padding: 16px 16px !important;
          }
          
          .hero-left {
            order: 0 !important;
            padding: 4px 0 2px 0 !important;
          }
          
          .hero-right {
            order: 1 !important;
            padding: 2px 0 4px 0 !important;
          }
          
          .hero-section {
            min-height: auto !important;
          }
          
          .hero-tag-pills {
            display: flex !important;
            flex-wrap: wrap !important;
            gap: 6px !important;
          }

          .hero-left h1 {
            font-size: clamp(24px, 5vw, 30px) !important;
          }
          
          .hero-left p {
            font-size: clamp(13px, 2.8vw, 14px) !important;
            max-width: 100% !important;
          }

          .hero-left .hero-tag {
            font-size: 10px !important;
            padding: 3px 10px !important;
          }

          .hero-left .hero-badge {
            font-size: 10px !important;
            padding: 3px 10px !important;
          }

          /* LARGER IMAGES ON MOBILE */
          .hero-right img {
            height: clamp(220px, 50vw, 320px) !important;
          }

          .hero-right .hero-slide-title {
            font-size: clamp(14px, 3vw, 17px) !important;
          }
          
          .hero-right .hero-slide-tag {
            font-size: 10px !important;
            padding: 3px 10px !important;
          }
        }

        /* Small Mobile */
        @media (max-width: 480px) {
          .hero-grid {
            padding: 12px 12px !important;
            gap: 12px !important;
          }
          
          .hero-left h1 {
            font-size: clamp(20px, 4.5vw, 24px) !important;
          }
          
          .hero-left p {
            font-size: clamp(12px, 2.5vw, 13px) !important;
            line-height: 1.5 !important;
          }
          
          .hero-left .hero-tag {
            font-size: 9px !important;
            padding: 2px 8px !important;
          }
          
          .hero-left .hero-badge {
            font-size: 9px !important;
            padding: 3px 10px !important;
          }

          /* EVEN LARGER IMAGES ON SMALL MOBILE */
          .hero-right img {
            height: clamp(200px, 55vw, 280px) !important;
          }

          .hero-right .hero-slide-title {
            font-size: clamp(13px, 3.5vw, 15px) !important;
          }

          .hero-right .hero-slide-tag {
            font-size: 9px !important;
            padding: 2px 8px !important;
          }
        }

        /* Extra Small Mobile */
        @media (max-width: 380px) {
          .hero-grid {
            padding: 10px 8px !important;
          }
          
          .hero-left h1 {
            font-size: 18px !important;
          }
          
          .hero-left p {
            font-size: 11px !important;
          }
          
          .hero-right img {
            height: clamp(180px, 50vw, 240px) !important;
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

// ── Latest Posts Section ─────────────────────────────────────────
const LatestArticlesSection = ({ items, articles, blogs, navigate }) => {
  const combined = (items && items.length > 0)
    ? items.slice(0, 4)
    : sortContentByDate([...(articles || []), ...(blogs || [])]).slice(0, 4);
  const [ref, visible] = useReveal();
  if (!combined.length) return null;
  return (
    <div ref={ref} className="latest-articles-section" style={{
      margin: '48px 0',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(32px)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 4, height: 24, background: 'var(--color-primary)', borderRadius: 4, display: 'inline-block' }} />
          <span style={{ fontSize: 'clamp(18px, 1.5vw, 20px)', color: 'var(--color-primary)', lineHeight: 1 }}><ReadOutlined /></span>
          <span style={{ fontWeight: 800, fontSize: 'clamp(18px, 1.5vw, 20px)', color: 'var(--color-heading)' }}>Latest Posts</span>
          <span style={{ background: 'var(--color-primary-light)', color: 'var(--color-primary)', fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 12, marginLeft: 4 }}>NEW</span>
        </div>
        <Link to="/articles" style={{
          fontSize: 'clamp(12px, 0.9vw, 13px)',
          color: 'var(--color-primary)',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          textDecoration: 'none',
          padding: '5px 16px',
          borderRadius: 20,
          border: '1px solid var(--color-border)',
          background: 'var(--color-primary-light)'
        }}>
          View All <ArrowRightOutlined style={{ fontSize: 11 }} />
        </Link>
      </div>
      <div className="latest-articles-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: 20
      }}>
        {combined.map((article, idx) => {
          const targetRoute = resolveContentRoute(article);
          return (
            <a 
              key={article.id || idx} 
              href={targetRoute?.url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateY(0)' : 'translateY(28px)',
                transition: `opacity .55s ease ${idx * 100}ms, transform .55s ease ${idx * 100}ms`,
                cursor: 'pointer',
                textDecoration: 'none',
                color: 'inherit',
                display: 'block'
              }}
            >
              <Card className="latest-article-card" style={{
                height: '100%',
                border: '1px solid var(--color-border)',
                background: 'var(--color-surface)',
                borderRadius: 16,
                overflow: 'hidden',
                boxShadow: '0 2px 16px rgba(0,0,0,0.07)',
                transition: 'transform .25s ease, box-shadow .25s ease, border-color .25s ease'
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-7px)'; e.currentTarget.style.boxShadow = '0 16px 40px rgba(11,31,77,0.16)'; e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 16px rgba(0,0,0,0.07)'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
              >
                <div style={{ position: 'relative', overflow: 'hidden', lineHeight: 0, aspectRatio: '16 / 9', width: '100%', background: '#f8fafc' }}>
                  {article.banner_image
                    ? <img src={`/uploads/${article.banner_image}`} alt={article.title} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center', display: 'block', transition: 'transform .45s ease' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                    : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, var(--color-primary-light) 0%, #e8edff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReadOutlined style={{ fontSize: 36, color: 'var(--color-primary)', opacity: 0.5 }} /></div>
                  }
                </div>
                <CardContent style={{ padding: 'clamp(14px, 1.2vw, 16px) clamp(14px, 1.2vw, 18px) clamp(14px, 1.2vw, 18px)' }}>
                  {article.category_name && <span style={{ fontSize: 'clamp(10px, 0.7vw, 10.5px)', fontWeight: 700, color: article.content_type_name?.toLowerCase() === 'blog' ? '#6c5ce7' : 'var(--color-primary)', textTransform: 'uppercase', letterSpacing: .8, marginBottom: 8, display: 'block' }}>{article.category_name}</span>}
                  <h3 style={{ fontWeight: 700, fontSize: 'clamp(14px, 1vw, 14.5px)', lineHeight: 1.5, color: 'var(--color-heading)', margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{article.title}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--color-border)', fontSize: 'clamp(11px, 0.7vw, 11.5px)', color: 'var(--color-muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><CalendarOutlined style={{ fontSize: 11 }} />{formatContentPublishDate(article)}</span>
                    <span style={{ color: article.content_type_name?.toLowerCase() === 'blog' ? '#6c5ce7' : 'var(--color-primary)', fontWeight: 600, fontSize: 11, display: 'flex', alignItems: 'center', gap: 3 }}>Read more <ArrowRightOutlined style={{ fontSize: 9 }} /></span>
                  </div>
                </CardContent>
              </Card>
            </a>
          );
        })}
      </div>
    </div>
  );
};

// ── Trending Topics Section ─────────────────────────────────────
const TrendingTopicsSection = ({ items, navigate, darkMode = false }) => {
  const [ref, visible] = useReveal();
  if (!items.length) return null;
  return (
    <div ref={ref} className="trending-section" style={{
      margin: '80px 0 64px',
      opacity: visible ? 1 : 0,
      transform: visible ? 'translateY(0)' : 'translateY(32px)',
      transition: 'opacity .6s ease, transform .6s ease'
    }}>
      <div style={{ marginBottom: 36, textAlign: 'left' }}>
        <span style={{
          fontSize: 12,
          fontWeight: 700,
          color: 'var(--color-primary)',
          background: 'var(--color-primary-light)',
          padding: '4px 12px',
          borderRadius: 20,
          textTransform: 'uppercase',
          letterSpacing: 1,
          display: 'inline-block',
          marginBottom: 12
        }}>Trending</span>
        <h2 style={{ fontSize: 'clamp(28px, 3vw, 36px)', fontWeight: 800, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: '0 0 10px', letterSpacing: '-0.5px' }}>Related Post</h2>
        <p style={{ color: darkMode ? '#94a3b8' : 'var(--color-muted)', fontSize: 'clamp(14px, 1vw, 16px)', margin: 0 }}>Expand your knowledge with these hand-picked posts.</p>
      </div>

      <div className="trending-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 28
      }}>
        {items.map((item, idx) => {
          const targetRoute = resolveContentRoute(item);
          return (
            <a 
              key={item.id || idx} 
              href={targetRoute?.url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                background: darkMode ? '#1e293b' : 'var(--color-surface)',
                borderRadius: 20,
                border: darkMode ? '1px solid #334155' : '1px solid var(--color-border)',
                boxShadow: darkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.04)',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform .3s ease, box-shadow .3s ease, border-color .3s ease',
                overflow: 'hidden',
                textDecoration: 'none',
                color: 'inherit'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-8px)';
                e.currentTarget.style.boxShadow = darkMode ? '0 20px 40px rgba(0,0,0,0.4)' : '0 20px 40px rgba(11,31,77,0.08)';
                e.currentTarget.style.borderColor = 'var(--color-primary)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = darkMode ? '0 4px 20px rgba(0,0,0,0.3)' : '0 4px 20px rgba(0,0,0,0.04)';
                e.currentTarget.style.borderColor = darkMode ? '#334155' : 'var(--color-border)';
              }}
            >
              <div style={{ position: 'relative', overflow: 'hidden', paddingTop: '56.25%', background: darkMode ? '#1e293b' : '#f3f4f6' }}>
                {item.banner_image ? (
                  <img src={`/uploads/${item.banner_image}`} alt={item.title} style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'cover'
                  }} />
                ) : (
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: darkMode ? '#1e293b' : 'var(--color-primary-light)' }}>
                    <ReadOutlined style={{ fontSize: 32, color: 'var(--color-primary)', opacity: 0.5 }} />
                  </div>
                )}
              </div>

              <div style={{ padding: 'clamp(18px, 1.8vw, 24px)', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 6 }}>
                    <span style={{ fontSize: 'clamp(12px, 0.8vw, 13px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <CalendarOutlined style={{ color: 'var(--color-primary)', fontSize: 13 }} />
                      {formatContentPublishDate(item)}
                    </span>
                    {item.category_name && (
                      <span style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--color-primary)',
                        background: 'var(--color-primary-light)',
                        padding: '3px 10px',
                        borderRadius: 12,
                        textTransform: 'uppercase',
                        letterSpacing: 0.5
                      }}>{item.category_name}</span>
                    )}
                  </div>

                  <h3 style={{ fontWeight: 800, fontSize: 'clamp(16px, 1.3vw, 18px)', lineHeight: 1.4, color: darkMode ? '#f1f5f9' : 'var(--color-heading)', margin: '0 0 10px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 'clamp(13px, 0.85vw, 14px)', color: darkMode ? '#94a3b8' : 'var(--color-muted)', lineHeight: 1.6, margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {item.short_description || 'Explore this trending post to learn more about the latest developments and industry best practices.'}
                  </p>
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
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
    return sortContentByDate(Array.from(uniqueMap.values()), 'desc').slice(0, 3);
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
      paddingBottom: 60,
      background: darkMode ? '#0f172a' : 'var(--color-bg-alt)',
      minHeight: '100vh',
      overflowX: 'hidden'
    }}>
      {lightbox && <Lightbox src={lightbox.src} alt={lightbox.alt} onClose={() => setLightbox(null)} />}

      <HeroSection />
      {data.news.length > 0 && <TickerStrip items={data.news} />}

      <div className="container" style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '0 clamp(12px, 2vw, 20px)'
      }}>

        {/* Latest Posts */}
        <LatestArticlesSection items={data.latest} articles={data.articles} blogs={data.blogs} navigate={navigate} />

        {/* Category chips */}
        <CategoryNav activeTab={activeTab} setActiveTab={setActiveTab} dynamicCategories={dynamicCategories} />

        {/* Category filtered content */}
        <div ref={catSectionRef}>
          {activeTab && (() => {
            const activeCat = CAT_TABS.find(c => c.key === activeTab) || dynamicCategories.find(c => c.slug === activeTab);
            return (
              <div style={{ margin: '0 0 40px', minHeight: 120 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 20,
                  flexWrap: 'wrap',
                  gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: 'clamp(16px, 1.3vw, 18px)', color: 'var(--color-heading)' }}>{activeCat?.label || activeCat?.name}</span>
                  </div>
                  <Link to={`/category/${activeTab}`} style={{
                    fontSize: 'clamp(12px, 0.8vw, 13px)',
                    color: activeCat?.color || 'var(--color-primary)',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    textDecoration: 'none',
                    padding: '5px 14px',
                    borderRadius: 8,
                    border: `1px solid ${activeCat?.color || 'var(--color-primary)'}33`,
                    background: `${activeCat?.color || 'var(--color-primary)'}0d`
                  }}>
                    View All <ArrowRightOutlined style={{ fontSize: 10 }} />
                  </Link>
                </div>

                {tabLoading ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
                    {[1, 2, 3].map(i => <Skeleton key={i} active />)}
                  </div>
                ) : tabData.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--color-muted)', fontSize: 14, background: 'var(--color-surface)', borderRadius: 12, border: '1px dashed var(--color-border)' }}>
                    No content found for this category yet.
                  </div>
                ) : (
                  <div className="cat-cards-grid" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 20
                  }}>
                    {tabData.slice(0, 3).map((a, idx) => {
                      const targetRoute = resolveContentRoute(a);
                      return (
                        <div key={a.id} style={{ animation: `catCardIn .4s ease ${idx * 80}ms both` }}>
                          <a 
                            href={targetRoute?.url || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              background: 'var(--color-surface)',
                              borderRadius: 14,
                              overflow: 'hidden',
                              border: `1.5px solid ${activeCat?.color || 'var(--color-primary)'}22`,
                              boxShadow: '0 6px 24px rgba(0,0,0,0.06)',
                              display: 'flex',
                              flexDirection: 'column',
                              transition: 'all .3s cubic-bezier(0.4, 0, 0.2, 1)',
                              cursor: 'pointer',
                              textDecoration: 'none',
                              color: 'inherit'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-8px) scale(1.015)'; e.currentTarget.style.boxShadow = `0 24px 48px ${activeCat?.color || 'var(--color-primary)'}33, 0 12px 24px rgba(0,0,0,0.1)`; }}
                            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.06)'; }}
                          >
                            <div style={{ position: 'relative', overflow: 'hidden', aspectRatio: '16 / 9', width: '100%', background: '#f8fafc', lineHeight: 0 }}>
                              {a.banner_image
                                ? <img src={`/uploads/${a.banner_image}`} alt={a.title} style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center', display: 'block', transition: 'transform .4s ease' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                                : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: `linear-gradient(135deg, ${activeCat?.color || 'var(--color-primary)'}22 0%, #e8edff 100%)` }}><ReadOutlined style={{ fontSize: 40, color: activeCat?.color || 'var(--color-primary)', opacity: 0.4 }} /></div>
                              }
                              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: activeCat?.color || 'var(--color-primary)' }} />
                              {isHtmlBuilderContent(a) && (
                                <span style={{ position: 'absolute', top: 10, right: 10, zIndex: 2, display: 'inline-flex', alignItems: 'center', lineHeight: 1.2, background: '#6c5ce7', color: '#fff', fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 20, letterSpacing: .5, textTransform: 'uppercase' }}>
                                  Landing Page
                                </span>
                              )}
                              {!isHtmlBuilderContent(a) && a.content_type_name && (
                                <span style={{ position: 'absolute', top: 10, right: 10, zIndex: 2, display: 'inline-flex', alignItems: 'center', lineHeight: 1.2, background: activeCat?.color || 'var(--color-primary)', color: '#fff', fontSize: 10, fontWeight: 700, padding: '4px 10px', borderRadius: 20, letterSpacing: .5, textTransform: 'uppercase' }}>
                                  {a.content_type_name}
                                </span>
                              )}
                            </div>
                            <div style={{ padding: 'clamp(16px, 1.5vw, 18px) clamp(16px, 1.5vw, 20px) clamp(16px, 1.5vw, 20px)', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                              <h3 style={{ fontWeight: 700, fontSize: 'clamp(15px, 1.1vw, 16px)', lineHeight: 1.45, color: 'var(--color-heading)', margin: 0, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{a.title}</h3>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 'clamp(11px, 0.8vw, 12px)', color: 'var(--color-muted)', flexWrap: 'wrap' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <span style={{ width: 22, height: 22, borderRadius: '50%', background: `${activeCat?.color || 'var(--color-primary)'}22`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: activeCat?.color || 'var(--color-primary)', fontWeight: 700 }}>
                                    {(a.author_name || a.author || 'A').charAt(0).toUpperCase()}
                                  </span>
                                  <span style={{ fontWeight: 500 }}>{a.author_name || a.author || 'TgsTechInfo'}</span>
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}><CalendarOutlined />{formatContentPublishDate(a)}</span>
                              </div>
                              <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    padding: '8px 0',
                                    background: 'transparent',
                                    color: activeCat?.color || 'var(--color-primary)',
                                    fontWeight: 700,
                                    fontSize: 'clamp(12px, 0.8vw, 13px)',
                                    border: 'none',
                                    cursor: 'pointer',
                                    transition: 'transform .2s ease'
                                  }}
                                >
                                  {isHtmlBuilderContent(a) ? 'View Landing Page' : 'Read More'} <ArrowRightOutlined style={{ fontSize: 11 }} />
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
            );
          })()}
        </div>

        {/* Featured Articles */}
        {data.articles.length > 0 && (
          <RevealSection>
            <SectionHead icon={<FireOutlined />} label="Featured Articles" viewAllTo="/articles" accent="var(--color-primary)" />
            <div className="featured-articles-grid" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 24
            }}>
              {data.articles.slice(0, 2).map((a, idx) => {
                const targetRoute = resolveContentRoute(a);
                return (
                  <a 
                    key={a.id || idx} 
                    href={targetRoute?.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="featured-article-card" 
                    style={{
                      background: 'var(--color-surface)',
                      borderRadius: 16,
                      overflow: 'hidden',
                      border: '1.5px solid var(--color-border)',
                      boxShadow: '0 6px 24px rgba(0,0,0,0.06)',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'all .3s cubic-bezier(0.4, 0, 0.2, 1)',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      color: 'inherit'
                    }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-8px) scale(1.015)'; e.currentTarget.style.boxShadow = `0 24px 48px rgba(0,0,0,0.1), 0 12px 24px rgba(0,0,0,0.08)`; e.currentTarget.style.borderColor = 'var(--color-primary)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; e.currentTarget.style.boxShadow = '0 6px 24px rgba(0,0,0,0.06)'; e.currentTarget.style.borderColor = 'var(--color-border)'; }}
                  >
                    <div style={{ position: 'relative', overflow: 'hidden', height: 'clamp(180px, 18vw, 240px)', lineHeight: 0 }}>
                      {a.banner_image
                        ? <img src={`/uploads/${a.banner_image}`} alt={a.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .4s ease' }} onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'} onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'} />
                        : <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, var(--color-primary-light) 0%, #e8edff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ReadOutlined style={{ fontSize: 40, color: 'var(--color-primary)', opacity: 0.4 }} /></div>
                      }
                    </div>
                    <div style={{ padding: 'clamp(18px, 1.8vw, 24px)', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <h3 style={{ fontWeight: 800, fontSize: 'clamp(17px, 1.5vw, 20px)', lineHeight: 1.4, color: 'var(--color-heading)', margin: '0 0 16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{a.title}</h3>
                      <div style={{ marginTop: 'auto' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '8px 0',
                            background: 'transparent',
                            color: 'var(--color-primary)',
                            fontWeight: 700,
                            fontSize: 'clamp(13px, 0.9vw, 14px)',
                            border: 'none',
                            cursor: 'pointer',
                            transition: 'transform .2s ease'
                          }}
                        >
                          Explore <ArrowRightOutlined style={{ fontSize: 12 }} />
                        </span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </RevealSection>
        )}

        <StatsBar stats={stats} darkMode={darkMode} />

        <TrendingTopicsSection items={trendingTopics} navigate={navigate} darkMode={darkMode} />

        <CaseStudiesSection navigate={navigate} darkMode={darkMode} />

        <WhyPublishSection darkMode={darkMode} />
        <PublishingSolutions darkMode={darkMode} />
        <NewsletterBox darkMode={darkMode} />

        {data.interviews.length > 0 && (
          <RevealSection delay={80}>
            <SectionHead icon={<TeamOutlined />} label="Expert Interviews" viewAllTo="/interviews" accent="#e17055" />
            <Row gutter={[20, 20]}>
              {data.interviews.map(a => (
                <Col xs={24} sm={12} lg={6} key={a.id}>
                  <HeroCard article={a} navigate={navigate} onImgClick={(src, alt) => setLightbox({ src, alt })} accent="#e17055" />
                </Col>
              ))}
            </Row>
          </RevealSection>
        )}

      </div>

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
          .hero-grid { grid-template-columns: 1fr !important; gap: 16px !important; min-height: auto !important; }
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
          .hero-grid h1 { font-size: 26px !important; }
          .hero-grid p { font-size: 14px !important; }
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