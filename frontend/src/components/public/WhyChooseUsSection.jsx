import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRightOutlined,
  AimOutlined,
  RiseOutlined,
  ApartmentOutlined,
  ShareAltOutlined,
  ThunderboltOutlined,
  CustomerServiceOutlined,
} from '@ant-design/icons';
import './WhyChooseUsSection.css';

const WHY_ITEMS = [
  {
    num: '01',
    icon: <AimOutlined />,
    title: 'Targeted B2B Audience',
    desc: 'Reach 78M+ verified IT decision-makers, CXOs, and tech buyers across industries.',
  },
  {
    num: '02',
    icon: <RiseOutlined />,
    title: 'Measurable ROI',
    desc: 'Real-time analytics dashboard: track impressions, leads, downloads and engagement.',
  },
  {
    num: '03',
    icon: <ApartmentOutlined />,
    title: 'Thought Leadership',
    desc: 'Position your brand as an industry authority with expert-curated editorial placement.',
  },
  {
    num: '04',
    icon: <ShareAltOutlined />,
    title: 'Multi-Channel Distribution',
    desc: 'Your content amplified via newsletter, social, SEO and partner syndication networks.',
  },
  {
    num: '05',
    icon: <ThunderboltOutlined />,
    title: 'Fast-Track Publishing',
    desc: 'Dedicated editorial team ensures your content goes live within 48 hours of approval.',
  },
  {
    num: '06',
    icon: <CustomerServiceOutlined />,
    title: 'Dedicated Account Manager',
    desc: 'White-glove support from strategy to execution, with a single point of contact for your team.',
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

const WhyChooseUsSection = ({ darkMode = false }) => {
  const [ref, visible] = useReveal();

  return (
    <section
      ref={ref}
      className={`tgs-why-section${darkMode ? ' is-dark' : ''}${visible ? ' is-visible' : ''}`}
      aria-label="Why Choose Us"
    >
      {/* Rich Dark Navy Backdrop, Top/Bottom Seamless Curves & Luminous Orange-Gold Wave */}
      <svg
        className="tgs-why-bg-svg"
        viewBox="0 0 1440 640"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="tgsWhyGlowOrangeL" cx="18%" cy="84%" r="48%">
            <stop offset="0%" stopColor="#FF7900" stopOpacity="0.34" />
            <stop offset="45%" stopColor="#1D4ED8" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#030D24" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="tgsWhyGlowBlueC" cx="62%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#0B245B" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#030D24" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tgsWhyRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF9A3C" stopOpacity="0.95" />
            <stop offset="28%" stopColor="#FF7900" stopOpacity="0.82" />
            <stop offset="68%" stopColor="#3B82F6" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#0AAEEF" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="tgsWhyRibbonGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF7900" stopOpacity="0.42" />
            <stop offset="35%" stopColor="#FB923C" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0" />
          </linearGradient>
          <filter id="tgsWhyBlur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>

        {/* Ambient radial light fields */}
        <ellipse cx="260" cy="540" rx="520" ry="260" fill="url(#tgsWhyGlowOrangeL)" />
        <ellipse cx="890" cy="295" rx="640" ry="300" fill="url(#tgsWhyGlowBlueC)" />

        {/* Lower luminous sweeping wave & fine dotted trajectory */}
        <path
          d="M 0,485 C 190,615 410,490 690,565 C 970,640 1240,560 1440,515 L 1440,625 L 0,625 Z"
          fill="#06173B"
          fillOpacity="0.72"
        />
        <path
          d="M -20,455 C 140,605 370,480 650,555 C 940,630 1210,565 1460,520"
          fill="none"
          stroke="url(#tgsWhyRibbonGlow)"
          strokeWidth="16"
          filter="url(#tgsWhyBlur)"
        />
        <path
          d="M -20,455 C 140,605 370,480 650,555 C 940,630 1210,565 1460,520"
          fill="none"
          stroke="url(#tgsWhyRibbon)"
          strokeWidth="2.4"
        />
        <path
          d="M 40,565 C 260,445 520,575 840,525 C 1100,485 1290,555 1450,545"
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.28"
          strokeWidth="1.2"
          strokeDasharray="2 7"
        />
        <path
          d="M 10,520 C 210,595 450,470 740,540 C 1020,608 1260,520 1450,535"
          fill="none"
          stroke="#FDBA74"
          strokeOpacity="0.28"
          strokeWidth="1.3"
          strokeDasharray="1.5 6"
        />

        {/* Smooth top & bottom curved boundary transitions into page bg */}
      </svg>

      {/* Non-stretching Top & Bottom Curved Page-Blend Masks */}
      <svg
        className="tgs-why-edge-mask is-top"
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0,0 L 1440,0 L 1440,26 C 1060,4 380,4 0,26 Z"
          fill={darkMode ? '#0f172a' : '#DCEBFF'}
        />
      </svg>
      <svg
        className="tgs-why-edge-mask is-bottom"
        viewBox="0 0 1440 28"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 0,4 C 380,22 1060,22 1440,4 L 1440,28 L 0,28 Z"
          fill={darkMode ? '#0f172a' : '#E6EEFD'}
        />
      </svg>

      <div className="tgs-why-inner">
        {/* Left Editorial Intro & Primary CTA */}
        <div className="tgs-why-left">
          <div className="tgs-why-eyebrow-row">
            <span className="tgs-why-eyebrow">WHY CHOOSE US</span>
            <span className="tgs-why-eyebrow-line" aria-hidden="true" />
          </div>

          <h2 className="tgs-why-heading">
            The Smartest Way to Publish in{' '}
            <span className="tgs-why-heading-accent">
              B2B Tech
              <svg
                className="tgs-why-underline"
                viewBox="0 0 220 16"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M 4,11 Q 110,3 216,12"
                  fill="none"
                  stroke="#FF7900"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>

          <p className="tgs-why-desc">
            From whitepapers to webinars, we give your content the reach, credibility and conversions it deserves.
          </p>

          <Link to="/register" className="tgs-why-cta-btn">
            <span>Start Publishing Today</span>
            <ArrowRightOutlined className="tgs-why-cta-arrow" />
          </Link>
        </div>

        {/* Right 6-Card Interactive Grid + Orbital Luminous Ring */}
        <div className="tgs-why-right">
          <div className="tgs-why-orbit-ring" aria-hidden="true">
            <span className="tgs-why-orbit-node is-left" />
            <span className="tgs-why-orbit-node is-right" />
          </div>

          <div className="tgs-why-grid">
            {WHY_ITEMS.map((item, idx) => (
              <div
                key={item.num}
                className="tgs-why-card"
                style={{ '--reveal-delay': `${idx * 70}ms` }}
              >
                <div className="tgs-why-card-inner">
                  <div className="tgs-why-card-top">
                    <span className="tgs-why-icon-box" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="tgs-why-card-num" aria-hidden="true">
                      {item.num}
                    </span>
                  </div>

                  <h3 className="tgs-why-card-title">{item.title}</h3>
                  <p className="tgs-why-card-desc">{item.desc}</p>

                  <span className="tgs-why-card-bar" aria-hidden="true" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUsSection;
