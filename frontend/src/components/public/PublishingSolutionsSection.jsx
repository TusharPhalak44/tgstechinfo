import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightOutlined,
  ReadOutlined,
  FileTextOutlined,
  VideoCameraOutlined,
  NotificationOutlined,
} from '@ant-design/icons';
import './PublishingSolutionsSection.css';

const SOLUTIONS = [
  {
    key: 'articles',
    to: '/articles',
    theme: 'blue',
    icon: <ReadOutlined />,
    label: 'Articles & Blogs',
    desc: 'Long-form thought leadership, how-tos and opinion pieces that rank on Google and drive organic traffic.',
    tags: ['SEO Optimised', 'Editorial Review', 'Author Profile'],
  },
  {
    key: 'whitepapers',
    to: '/whitepapers',
    theme: 'emerald',
    icon: <FileTextOutlined />,
    label: 'Whitepapers & Reports',
    desc: 'Gated research assets that generate qualified leads. We handle design, hosting and lead capture forms.',
    tags: ['Lead Gen', 'Branded Design', 'CRM Integration'],
  },
  {
    key: 'webinars',
    to: '/events',
    theme: 'orange',
    icon: <VideoCameraOutlined />,
    label: 'Webinars & Events',
    desc: 'Live and on-demand virtual events promoted to our engaged audience of IT professionals.',
    tags: ['Registration Page', 'Email Promotion', 'Recording Hosting'],
  },
  {
    key: 'news',
    to: '/news',
    theme: 'violet',
    icon: <NotificationOutlined />,
    label: 'Sponsored News',
    desc: 'Get your product launches, partnerships and announcements in front of the right audience instantly.',
    tags: ['Instant Publish', 'Homepage Feature', 'Newsletter Blast'],
  },
];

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

const PublishingSolutionsSection = ({ darkMode = false }) => {
  const [ref, visible] = useReveal();

  return (
    <section
      ref={ref}
      className={`tgs-sol-section${darkMode ? ' is-dark' : ''}${visible ? ' is-visible' : ''}`}
      aria-label="Publishing Solutions"
    >

      <div className="tgs-sol-inner">
        {/* Left Editorial Column + Desk Illustration */}
        <div className="tgs-sol-left">
          <div className="tgs-sol-eyebrow-row">
            <span className="tgs-sol-eyebrow">PUBLISHING SOLUTIONS</span>
            <span className="tgs-sol-eyebrow-line" aria-hidden="true" />
          </div>

          <h2 className="tgs-sol-heading">
            Content Formats
            <br />
            Built for{' '}
            <span className="tgs-sol-heading-highlight">
              B2B Impact
              <svg
                className="tgs-sol-underline"
                viewBox="0 0 230 16"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M 4,12 Q 115,2 226,11"
                  fill="none"
                  stroke="#FF7900"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>

          <p className="tgs-sol-desc">
            Choose the format that fits your marketing goals. We handle the rest.
          </p>

          <div className="tgs-sol-desk-wrap">
            <img
              src="/Publishing_Solution.png"
              alt="TGSTechInfo B2B Publishing Solutions"
              loading="lazy"
              decoding="async"
              className="tgs-sol-desk-img"
            />
          </div>
        </div>

        {/* Center Curved Orange Connector Arc with 4 Glowing Beads */}
        <svg
          className="tgs-sol-orbit-svg"
          viewBox="0 0 76 440"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="tgsSolOrbitGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFB347" stopOpacity="0.7" />
              <stop offset="25%" stopColor="#FF7900" stopOpacity="1" />
              <stop offset="75%" stopColor="#FF7900" stopOpacity="1" />
              <stop offset="100%" stopColor="#FFB347" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <path
            d="M 68,26 C 14,132 14,308 68,414"
            fill="none"
            stroke="#FF7900"
            strokeOpacity="0.22"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M 68,26 C 14,132 14,308 68,414"
            fill="none"
            stroke="url(#tgsSolOrbitGrad)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {[
            { cx: 47.3, cy: 78 },
            { cx: 29.8, cy: 169.5 },
            { cx: 29.8, cy: 270.5 },
            { cx: 47.3, cy: 362 },
          ].map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.cx} cy={pt.cy} r="9.5" fill="#FF7900" fillOpacity="0.18" />
              <circle cx={pt.cx} cy={pt.cy} r="5.8" fill="#FF7900" stroke="#FFFFFF" strokeWidth="1.5" />
            </g>
          ))}
        </svg>

        {/* Right Stack of 4 Horizontal Slanted Format Cards */}
        <div className="tgs-sol-list">
          {SOLUTIONS.map((item, idx) => (
            <Link
              key={item.key}
              to={item.to}
              className={`tgs-sol-card is-${item.theme}`}
              style={{ '--reveal-delay': `${idx * 85}ms` }}
            >
              <div className="tgs-sol-card-inner">
                <span className={`tgs-sol-icon is-${item.theme}`} aria-hidden="true">
                  {item.icon}
                </span>

                <div className="tgs-sol-card-content">
                  <h3 className="tgs-sol-card-title">{item.label}</h3>
                  <p className="tgs-sol-card-desc">{item.desc}</p>
                  <div className="tgs-sol-tags">
                    {item.tags.map((tag) => (
                      <span key={tag} className={`tgs-sol-tag is-${item.theme}`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <span className={`tgs-sol-arrow-btn is-${item.theme}`} aria-hidden="true">
                  <ArrowRightOutlined />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PublishingSolutionsSection;
