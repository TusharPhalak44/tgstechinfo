import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRightOutlined, CalendarOutlined } from '@ant-design/icons';
import { formatContentPublishDate } from '../../utils/dateHelper';
import { COUNTRY_CODES } from '../../utils/countryCodes';
import './CaseStudiesSection.css';

const FALLBACK_IMAGES = [
  '/images/hero/hero_cloud.jpg',
  '/images/hero/hero_cybersecurity.jpg',
];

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

const CaseStudiesSection = ({ navigate, darkMode = false }) => {
  const [ref, visible] = useReveal();
  const [caseStudies, setCaseStudies] = useState([]);
  const [loading, setCsLoading] = useState(true);
  const [gateVisible, setGateVisible] = useState(false);
  const [selectedCs, setSelectedCs] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formValues, setFormValues] = useState({ name: '', email: '', country_code: '+91', contact: '' });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    axios
      .get('/api/public/case-studies?limit=2')
      .then((r) => setCaseStudies(r.data?.data || []))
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
    if (Object.keys(errs).length) {
      setFormErrors(errs);
      return;
    }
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
      <section
        ref={ref}
        className={`tgs-cs-section${darkMode ? ' is-dark' : ''}${visible ? ' is-visible' : ''}`}
        aria-label="Case Studies"
      >
        {/* Normalized SVG Clip-Paths for Card 1 (Slant/Slant) & Card 2 (Slant/Straight) */}
        <svg className="tgs-cs-defs-svg" width="0" height="0" aria-hidden="true">
          <defs>
            <clipPath id="tgsCsClipPrimary" clipPathUnits="objectBoundingBox">
              <path d="M 0.088,0.068 Q 0.095,0 0.138,0 L 0.962,0 Q 0.998,0 0.990,0.072 L 0.934,0.928 Q 0.926,1 0.886,1 L 0.040,1 Q 0.002,1 0.010,0.928 Z" />
            </clipPath>
            <clipPath id="tgsCsClipSecondary" clipPathUnits="objectBoundingBox">
              <path d="M 0.068,0.068 Q 0.076,0 0.116,0 L 0.962,0 Q 1,0 1,0.072 L 1,0.928 Q 1,1 0.962,1 L 0.038,1 Q 0.002,1 0.010,0.928 Z" />
            </clipPath>
          </defs>
        </svg>

        {/* Soft Icy-Blue Top/Bottom Waves + Lower-Right Orange Sweep */}
        <svg
          className="tgs-cs-bg-svg"
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="tgsCsWaveTop" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
              <stop offset="60%" stopColor="#F5F9FF" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.46" />
            </linearGradient>
            <linearGradient id="tgsCsWaveBottom" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="65%" stopColor="#EFF5FF" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.48" />
            </linearGradient>
            <linearGradient id="tgsCsBottomOrange" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF7900" stopOpacity="0" />
              <stop offset="55%" stopColor="#FF8A1F" stopOpacity="0.42" />
              <stop offset="85%" stopColor="#FF7900" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#FB923C" stopOpacity="0.9" />
            </linearGradient>
          </defs>

          <path
            d="M 0,110 C 380,145 640,58 1040,18 C 1220,0 1350,6 1440,20 L 1440,0 L 0,0 Z"
            fill="url(#tgsCsWaveTop)"
          />
          <path
            d="M 0,442 C 320,418 760,482 1140,448 C 1290,434 1385,408 1440,394 L 1440,500 L 0,500 Z"
            fill="url(#tgsCsWaveBottom)"
          />
          <path
            d="M 680,468 C 960,485 1230,454 1440,392 L 1440,406 C 1230,464 960,492 680,470 Z"
            fill="url(#tgsCsBottomOrange)"
          />
        </svg>

        <div className="tgs-cs-inner">
          {/* Standard Top Horizontal Header Row */}
          <div className="tgs-cs-header">
            <div className="tgs-cs-header-left">
              <span className="tgs-cs-accent-bar" aria-hidden="true" />
              <h2 className="tgs-cs-heading">
                Case <span className="tgs-cs-heading-accent">Studies</span>
              </h2>
            </div>

            <Link to="/case-studies" className="tgs-cs-viewall-btn">
              <span>View All</span>
              <ArrowRightOutlined className="tgs-cs-viewall-arrow" />
            </Link>
          </div>

          {/* 2 Full-Width Asymmetric Slanted Cards */}
          {loading ? (
            <div className="tgs-cs-grid">
              {[1, 2].map((i) => (
                <div key={i} className="tgs-cs-skeleton" />
              ))}
            </div>
          ) : (
            <div className="tgs-cs-grid">
              {caseStudies.map((cs, idx) => {
                const fallbackSrc = FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
                const dateText = formatContentPublishDate(cs);
                const headline = cs.case_study_headline || cs.title;
                const isPrimary = idx === 0;

                return (
                  <div
                    key={cs.id || idx}
                    role="button"
                    tabIndex={0}
                    onClick={() => openGate(cs)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openGate(cs);
                      }
                    }}
                    className={`tgs-cs-card${isPrimary ? ' is-primary' : ' is-secondary'}`}
                    style={{ '--reveal-delay': `${idx * 100}ms` }}
                  >
                    {/* Orange Left & Bottom Glow Rim SVG behind Card 1 */}
                    {isPrimary && (
                      <svg
                        className="tgs-cs-orange-rim"
                        viewBox="0 0 640 340"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M 88,3 L 58,5 Q 42,6 37,26 L 3,312 Q -1,337 26,337 L 566,337"
                          fill="none"
                          stroke="#FF7900"
                          strokeWidth="12"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}

                    {/* Clipped Full-Bleed Image & Scrim Surface */}
                    <div className="tgs-cs-card-clip">
                      <div className="tgs-cs-media">
                        {cs.banner_image ? (
                          <img
                            src={`/uploads/${cs.banner_image}`}
                            alt={cs.title}
                            loading="lazy"
                            decoding="async"
                            className="tgs-cs-img"
                            onError={handleImgError(fallbackSrc)}
                            onLoad={handleImgLoad(fallbackSrc)}
                          />
                        ) : (
                          <div className="tgs-cs-media-fallback">📋</div>
                        )}
                        <div className="tgs-cs-scrim" aria-hidden="true" />
                        <div className="tgs-cs-blue-horizon" aria-hidden="true" />
                      </div>

                      <div className="tgs-cs-overlay">
                        {dateText && (
                          <div className="tgs-cs-date">
                            <CalendarOutlined />
                            <span>{dateText}</span>
                          </div>
                        )}

                        <div className="tgs-cs-rule">
                          <span className="tgs-cs-rule-orange" aria-hidden="true" />
                        </div>

                        <div className="tgs-cs-foot">
                          <h3 className="tgs-cs-card-title">{headline}</h3>
                          <span className="tgs-cs-arrow-circle" aria-hidden="true">
                            <ArrowRightOutlined />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Gate Modal — Preserved Identically */}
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
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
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
              overflowY: 'auto',
            }}
          >
            <button
              type="button"
              onClick={() => setGateVisible(false)}
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                background: 'none',
                border: 'none',
                fontSize: 20,
                cursor: 'pointer',
                color: darkMode ? '#94a3b8' : '#8c8c8c',
                lineHeight: 1,
              }}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  background: 'var(--color-primary-light)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                  fontSize: 26,
                }}
              >
                📋
              </div>
              <h3
                style={{
                  fontWeight: 800,
                  fontSize: 'clamp(18px, 1.5vw, 20px)',
                  color: darkMode ? '#f1f5f9' : 'var(--color-heading)',
                  margin: '0 0 6px',
                }}
              >
                Download Case Study
              </h3>
              <p
                style={{
                  fontSize: 'clamp(13px, 0.9vw, 14px)',
                  color: darkMode ? '#94a3b8' : 'var(--color-muted)',
                  margin: 0,
                  lineHeight: 1.5,
                }}
              >
                {selectedCs.case_study_headline || selectedCs.title}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: darkMode ? '#f1f5f9' : 'var(--color-heading)',
                    display: 'block',
                    marginBottom: 5,
                  }}
                >
                  Full Name *
                </label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={formValues.name}
                  onChange={(e) => {
                    setFormValues((p) => ({ ...p, name: e.target.value }));
                    setFormErrors((p) => ({ ...p, name: '' }));
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${formErrors.name ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`,
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                    background: darkMode ? '#0f172a' : '#fff',
                    color: darkMode ? '#f1f5f9' : '#000',
                  }}
                />
                {formErrors.name && (
                  <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>
                    {formErrors.name}
                  </span>
                )}
              </div>

              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: darkMode ? '#f1f5f9' : 'var(--color-heading)',
                    display: 'block',
                    marginBottom: 5,
                  }}
                >
                  Work Email *{' '}
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 400,
                      color: darkMode ? '#94a3b8' : 'var(--color-muted)',
                    }}
                  >
                    (Corporate email only)
                  </span>
                </label>
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={formValues.email}
                  onChange={(e) => {
                    setFormValues((p) => ({ ...p, email: e.target.value }));
                    setFormErrors((p) => ({ ...p, email: '' }));
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: `1px solid ${formErrors.email ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`,
                    fontSize: 14,
                    outline: 'none',
                    boxSizing: 'border-box',
                    background: darkMode ? '#0f172a' : '#fff',
                    color: darkMode ? '#f1f5f9' : '#000',
                  }}
                />
                {formErrors.email && (
                  <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>
                    {formErrors.email}
                  </span>
                )}
              </div>

              <div>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: darkMode ? '#f1f5f9' : 'var(--color-heading)',
                    display: 'block',
                    marginBottom: 5,
                  }}
                >
                  Phone / Contact *
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <select
                    value={formValues.country_code}
                    onChange={(e) => setFormValues((p) => ({ ...p, country_code: e.target.value }))}
                    style={{
                      width: '135px',
                      padding: '10px 6px',
                      borderRadius: 8,
                      border: `1px solid ${darkMode ? '#475569' : '#d9d9d9'}`,
                      background: darkMode ? '#0f172a' : '#fff',
                      color: darkMode ? '#f1f5f9' : '#000',
                      fontSize: 13,
                      outline: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={`${c.code}-${c.dial_code}`} value={c.dial_code}>
                        {c.flag} {c.dial_code} ({c.code})
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    placeholder="98765 43210"
                    value={formValues.contact}
                    onChange={(e) => {
                      setFormValues((p) => ({ ...p, contact: e.target.value }));
                      setFormErrors((p) => ({ ...p, contact: '' }));
                    }}
                    style={{
                      flex: 1,
                      padding: '10px 14px',
                      borderRadius: 8,
                      border: `1px solid ${formErrors.contact ? '#ff4d4f' : darkMode ? '#475569' : '#d9d9d9'}`,
                      fontSize: 14,
                      outline: 'none',
                      boxSizing: 'border-box',
                      background: darkMode ? '#0f172a' : '#fff',
                      color: darkMode ? '#f1f5f9' : '#000',
                    }}
                  />
                </div>
                {formErrors.contact && (
                  <span style={{ fontSize: 11, color: '#ff4d4f', marginTop: 3, display: 'block' }}>
                    {formErrors.contact}
                  </span>
                )}
              </div>

              {formErrors.submit && (
                <div
                  style={{
                    padding: '10px 14px',
                    background: '#fff2f0',
                    border: '1px solid #ffccc7',
                    borderRadius: 8,
                    fontSize: 13,
                    color: '#cf1322',
                  }}
                >
                  {formErrors.submit}
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                style={{
                  width: '100%',
                  padding: '12px',
                  background: submitting ? '#bfbfbf' : 'var(--color-primary)',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 15,
                  border: 'none',
                  borderRadius: 10,
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  marginTop: 4,
                  transition: 'opacity .2s',
                }}
              >
                {submitting ? 'Submitting…' : 'Get Free Access →'}
              </button>

              <p
                style={{
                  textAlign: 'center',
                  fontSize: 11,
                  color: darkMode ? '#94a3b8' : 'var(--color-muted)',
                  margin: 0,
                }}
              >
                By submitting, you agree to receive communications from TGSTechInfo.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CaseStudiesSection;
