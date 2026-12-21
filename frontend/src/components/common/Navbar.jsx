import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Dropdown, Button, Avatar, Badge, List, Typography, Empty, Tag, Spin } from 'antd';
import {
  UserOutlined, LogoutOutlined, DashboardOutlined,
  MenuOutlined, CloseOutlined, SearchOutlined, BellOutlined,
  CheckOutlined, DownOutlined, RightOutlined, SunOutlined, MoonOutlined,
  FileTextOutlined, TeamOutlined, FireOutlined, ReadOutlined,
  GlobalOutlined, FolderOpenOutlined, LineChartOutlined, CalendarOutlined,
  AppstoreOutlined, BuildOutlined, CompassOutlined,
  CheckCircleFilled, LinkedinFilled, TwitterOutlined, BankOutlined
} from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { ButtonWithIcon } from '@/components/ui/button-with-icon';
import { PhoneCall } from 'lucide-react';
import axios from 'axios';
import { resolveContentRoute } from '../../lib/contentRoute';
import { getAuthorSlug } from '../../utils/authorHelper';

const { Text } = Typography;

const NOTIF_COLOR = {
  review: 'blue', approved: 'green', published: 'purple',
  rejected: 'red', changes_requested: 'orange', delete: 'red',
};

const STATIC_NAV = [
  { key: 'home', label: 'Home', to: '/' },
  { key: 'audience', label: 'Audience', to: '/audience', icon: <GlobalOutlined /> },
  {
    key: 'insights', label: 'Insights',
    children: [
      { label: 'Articles', desc: 'In-depth tech analysis & tutorials', to: '/articles', icon: <FileTextOutlined /> },
      { label: 'Interviews', desc: 'Exclusives with CXOs & Tech Leaders', to: '/interviews', icon: <TeamOutlined /> },
      { label: 'News', desc: 'Breaking enterprise tech news', to: '/news', icon: <FireOutlined /> },
      { label: 'eBooks', desc: 'Comprehensive tech guides & books', to: '/ebooks', icon: <ReadOutlined /> },
    ]
  },
  {
    key: 'resources', label: 'Resources',
    children: [
      { label: 'Blog', desc: 'Expert insights & opinion pieces', to: '/blogs', icon: <GlobalOutlined /> },
      { label: 'Whitepapers', desc: 'Research reports & benchmarks', to: '/whitepapers', icon: <FolderOpenOutlined /> },
      { label: 'Webinars', desc: 'Live & on-demand tech webinars', to: '/webinars', icon: <LineChartOutlined /> },
      { label: 'Events', desc: 'Industry summits & conferences', to: '/events', icon: <CalendarOutlined /> },
      { label: 'Case Studies', desc: 'Real-world customer success stories', to: '/case-studies', icon: <CheckOutlined /> },
    ]
  },
  { key: 'technology', label: 'Technology', dynamic: true, icon: <AppstoreOutlined /> },
  {
    key: 'industries', label: 'Industries', dynamic: true, icon: <BuildOutlined />,
    children: [
      { label: 'ITech', to: '/category/itech' },
      { label: 'FinTech', to: '/category/fintech' },
      { label: 'HRTech', to: '/category/hr-tech' },
      { label: 'MarTech', to: '/category/martech' },
      { label: 'HealthTech', to: '/category/healthtech' },
      { label: 'EdTech', to: '/category/edtech' },
    ]
  },
  { key: 'about', label: 'About Us', to: '/about' },
];

// ── Rich Dropdown MegaPanel ───────────────────────────────────────────
const MegaPanel = ({ items, onClose, anchorRect, onMouseEnter, onMouseLeave, darkMode }) => {
  if (!anchorRect) return null;
  const width = Math.min(330, window.innerWidth - 32);
  const left = Math.max(16, Math.min(anchorRect.left + anchorRect.width / 2 - width / 2, window.innerWidth - width - 16));
  const arrowLeft = Math.min(Math.max(16, anchorRect.left + anchorRect.width / 2 - left - 7), width - 24);

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: 'fixed',
        top: anchorRect.bottom + 10,
        left,
        width,
        maxHeight: 'calc(100vh - 85px)',
        overflowY: 'auto',
        zIndex: 99999,
        background: darkMode ? '#0F172A' : '#FFFFFF',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderRadius: 16,
        padding: '10px 8px',
        boxShadow: darkMode ? '0 16px 48px rgba(0,0,0,0.6)' : '0 16px 48px rgba(11,31,77,0.14)',
        border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
        animation: 'navFadeDown .18s ease-out'
      }}>
      {/* Top pointer arrow */}
      <div style={{
        position: 'absolute', top: -7, left: arrowLeft,
        width: 14, height: 14,
        background: darkMode ? '#0F172A' : '#FFFFFF',
        border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
        borderBottom: 'none', borderRight: 'none',
        transform: 'rotate(45deg)', borderRadius: '2px 0 0 0'
      }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {items.map(item => (
          <Link key={item.label} to={item.to} onClick={onClose} style={{ textDecoration: 'none' }}>
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                transition: 'all .18s ease'
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = darkMode ? '#1E3A8A' : '#EAF2FF';
                e.currentTarget.style.transform = 'translateX(4px)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.transform = 'none';
              }}
            >
              {item.icon && (
                <div style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  background: darkMode ? '#1E293B' : '#FFF4E8',
                  border: darkMode ? '1px solid #334155' : '1px solid #FFE0B2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#F7941D',
                  fontSize: 15,
                  flexShrink: 0
                }}>
                  {item.icon}
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: darkMode ? '#F1F5F9' : '#0B1F4D',
                  lineHeight: 1.3
                }}>
                  {item.label}
                </div>
                {item.desc && (
                  <div style={{
                    fontSize: 11,
                    color: darkMode ? '#94A3B8' : '#64748B',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: 2
                  }}>
                    {item.desc}
                  </div>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

// ── Nav Link Component ─────────────────────────────────────────────
const NavLink = ({ item, active, darkMode }) => {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState(null);
  const ref = useRef(null);
  const closeTimer = useRef(null);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const handleMouseEnter = () => {
    clearTimeout(closeTimer.current);
    if (ref.current) setRect(ref.current.getBoundingClientRect());
    setOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimer.current = setTimeout(() => setOpen(false), 120);
  };

  if (!item.children) {
    return (
      <Link
        to={item.to}
        itemProp="url"
        className="nav-link-item"
        style={{
          fontWeight: active ? 700 : 600,
          color: active
            ? (darkMode ? '#3B82F6' : '#0B1F4D')
            : (darkMode ? '#CBD5E1' : '#0F172A'),
          textDecoration: 'none',
          borderRadius: 20,
          background: active
            ? (darkMode ? 'rgba(59, 130, 246, 0.15)' : '#EAF2FF')
            : 'transparent',
          transition: 'all .2s ease',
          whiteSpace: 'nowrap',
          display: 'inline-flex',
          alignItems: 'center',
          position: 'relative',
          lineHeight: 1
        }}
        onMouseEnter={e => {
          if (!active) {
            e.currentTarget.style.color = darkMode ? '#3B82F6' : '#0B1F4D';
            e.currentTarget.style.background = darkMode ? 'rgba(59, 130, 246, 0.1)' : '#EAF2FF';
          }
        }}
        onMouseLeave={e => {
          if (!active) {
            e.currentTarget.style.color = darkMode ? '#CBD5E1' : '#0F172A';
            e.currentTarget.style.background = 'transparent';
          }
        }}
      >
        <span itemProp="name">{item.label}</span>
        {active && (
          <span style={{
            position: 'absolute',
            bottom: 2,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 16,
            height: 2,
            borderRadius: 2,
            background: '#F7941D'
          }} />
        )}
      </Link>
    );
  }

  return (
    <div ref={ref} style={{ position: 'relative' }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        className="nav-link-item"
        style={{
          background: open
            ? (darkMode ? 'rgba(59, 130, 246, 0.15)' : '#EAF2FF')
            : 'transparent',
          border: 'none',
          cursor: 'pointer',
          fontWeight: open ? 700 : 600,
          color: open
            ? (darkMode ? '#3B82F6' : '#0B1F4D')
            : (darkMode ? '#CBD5E1' : '#0F172A'),
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          borderRadius: 20,
          transition: 'all .2s ease',
          whiteSpace: 'nowrap',
          lineHeight: 1
        }}
        onMouseEnter={e => {
          if (!open) {
            e.currentTarget.style.color = darkMode ? '#3B82F6' : '#0B1F4D';
            e.currentTarget.style.background = darkMode ? 'rgba(59, 130, 246, 0.1)' : '#EAF2FF';
          }
        }}
        onMouseLeave={e => {
          if (!open) {
            e.currentTarget.style.color = darkMode ? '#CBD5E1' : '#0F172A';
            e.currentTarget.style.background = 'transparent';
          }
        }}
      >
        <span>{item.label}</span>
        <DownOutlined style={{ fontSize: 9, transition: 'transform .2s ease', transform: open ? 'rotate(180deg)' : 'rotate(0)' }} />
      </button>

      {open && (
        <MegaPanel
          items={item.children}
          onClose={() => setOpen(false)}
          anchorRect={rect}
          onMouseEnter={() => clearTimeout(closeTimer.current)}
          onMouseLeave={handleMouseLeave}
          darkMode={darkMode}
        />
      )}
    </div>
  );
};

// ── Mobile Menu Item with Dropdown Accordion (Only for Mobile <768px) ──
const MobileMenuItem = ({ item, onClose, isAuthenticated, setIsMobileOpen, darkMode }) => {
  const [isOpen, setIsOpen] = useState(false);

  if (!item.children) {
    return (
      <Link to={item.to} onClick={() => { onClose(); setIsMobileOpen(false); }} style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '13px 4px',
        fontSize: 15,
        fontWeight: 600,
        color: darkMode ? '#F1F5F9' : '#0F172A',
        textDecoration: 'none',
        borderBottom: darkMode ? '1px solid #1E293B' : '1px solid #E2E8F0',
        transition: 'color .2s ease'
      }}>
        {item.icon && <span style={{ color: '#F7941D', fontSize: 16 }}>{item.icon}</span>}
        <span>{item.label}</span>
      </Link>
    );
  }

  return (
    <div style={{ borderBottom: darkMode ? '1px solid #1E293B' : '1px solid #E2E8F0' }}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          padding: '13px 4px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          fontSize: 15,
          fontWeight: 600,
          color: darkMode ? '#F1F5F9' : '#0F172A',
          textAlign: 'left'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {item.icon && <span style={{ color: '#F7941D', fontSize: 16 }}>{item.icon}</span>}
          <span>{item.label}</span>
        </span>
        <span style={{
          transition: 'transform .3s ease',
          transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)',
          display: 'flex',
          alignItems: 'center',
          color: '#F7941D'
        }}>
          <RightOutlined style={{ fontSize: 12 }} />
        </span>
      </button>

      <div style={{
        maxHeight: isOpen ? '1000px' : '0',
        overflow: 'hidden',
        transition: 'max-height .35s ease, opacity .25s ease',
        opacity: isOpen ? 1 : 0,
        paddingLeft: 8,
        paddingBottom: isOpen ? 8 : 0
      }}>
        {item.children.map(child => (
          <Link
            key={child.label}
            to={child.to}
            onClick={() => { onClose(); setIsMobileOpen(false); }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              fontSize: 13.5,
              fontWeight: 500,
              color: darkMode ? '#94A3B8' : '#475569',
              textDecoration: 'none',
              borderRadius: 10,
              marginBottom: 2,
              transition: 'background .2s, color .2s'
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = darkMode ? '#1E3A8A' : '#EAF2FF';
              e.currentTarget.style.color = darkMode ? '#60A5FA' : '#0B1F4D';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = darkMode ? '#94A3B8' : '#475569';
            }}
          >
            {child.icon && <span style={{ color: '#F7941D', fontSize: 14 }}>{child.icon}</span>}
            <span>{child.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
};

// ── Notification Panel ───────────────────────────────────────────
const NotifPanel = ({ notifications, onMarkRead }) => (
  <div style={{
    width: 340,
    maxWidth: '90vw',
    background: 'var(--color-surface)',
    borderRadius: 16,
    boxShadow: '0 12px 40px rgba(11,31,77,0.16)',
    border: '1px solid var(--color-border)',
    overflow: 'hidden'
  }}>
    <div style={{
      padding: '14px 18px',
      borderBottom: '1px solid var(--color-border)',
      fontWeight: 700,
      fontSize: 14,
      color: 'var(--color-heading)',
      display: 'flex',
      alignItems: 'center',
      gap: 8
    }}>
      Notifications
      {notifications.length > 0 && <Tag color="orange" style={{ borderRadius: 10, fontSize: 11 }}>{notifications.length}</Tag>}
    </div>
    {notifications.length === 0
      ? <Empty description="No new notifications" style={{ padding: '28px 0' }} />
      : <List
        style={{ maxHeight: 380, overflowY: 'auto' }}
        dataSource={notifications}
        renderItem={item => (
          <List.Item style={{ padding: '12px 18px', alignItems: 'flex-start' }}
            actions={[
              <Button key="r" type="text" size="small" icon={<CheckOutlined />}
                style={{ color: 'var(--color-success)', fontSize: 12 }} onClick={e => onMarkRead(item.id, e)}>
                Read
              </Button>
            ]}>
            <List.Item.Meta
              title={<Tag color={NOTIF_COLOR[item.type] || 'default'} style={{ fontSize: 11 }}>{item.type?.replace('_', ' ').toUpperCase()}</Tag>}
              description={
                <div>
                  <Text style={{ fontSize: 13, color: 'var(--color-body)' }}>{item.message}</Text>
                  <div style={{ fontSize: 11, color: 'var(--color-muted)', marginTop: 2 }}>{new Date(item.created_at).toLocaleString()}</div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    }
  </div>
);

// ── Main Navbar ──────────────────────────────────────────────────
const Navbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const { navbarLogo, logoSizes } = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const isPreviewPage = location.pathname.includes('-preview') || location.pathname.includes('/preview');

  // Mobile strictly < 768px. All desktop & laptop views (>= 768px) share the exact full desktop navbar.
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 768 : false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [liveResults, setLiveResults] = useState([]);
  const [liveAuthors, setLiveAuthors] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showLiveDropdown, setShowLiveDropdown] = useState(false);
  const searchDebounceRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [navItems, setNavItems] = useState(STATIC_NAV);
  const [themeSpin, setThemeSpin] = useState(false);

  const searchRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const pollRef = useRef(null);

  const handleThemeToggle = () => {
    setThemeSpin(true);
    toggleTheme();
    setTimeout(() => setThemeSpin(false), 450);
  };

  useEffect(() => {
    axios.get('/api/public/categories').then(({ data }) => {
      const toChildren = (type) =>
        data
          .filter(c => c.type === type || (!c.type && type === 'technology'))
          .map(c => ({ label: c.name, to: `/category/${c.slug}` }));

      const industrySequence = ['itech', 'fintech', 'hrtech', 'martech', 'healthtech', 'edtech'];
      const normalizeCat = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

      const getIndustryChildren = () => {
        const indItems = data
          .filter(c => c.type === 'industry')
          .map(c => {
            let label = c.name;
            if (label.toLowerCase() === 'healthcare' || label.toLowerCase() === 'healthcare it') {
              label = 'HealthTech';
            } else if (label.toLowerCase() === 'hr tech') {
              label = 'HRTech';
            }
            return {
              label,
              to: `/category/${c.slug}`
            };
          });

        return indItems.sort((a, b) => {
          const aKey = normalizeCat(a.label);
          const bKey = normalizeCat(b.label);
          const aIndex = industrySequence.indexOf(aKey);
          const bIndex = industrySequence.indexOf(bKey);
          if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
          if (aIndex !== -1) return -1;
          if (bIndex !== -1) return 1;
          return a.label.localeCompare(b.label);
        });
      };

      setNavItems(STATIC_NAV.map(item => {
        if (item.key === 'technology') return { ...item, children: toChildren('technology') };
        if (item.key === 'industries') return { ...item, children: getIndustryChildren() };
        return item;
      }));
    }).catch(() => { });
  }, []);

  // Update screen category on resize & scroll
  useEffect(() => {
    const handler = () => {
      setScrolled(window.scrollY > 8);
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('scroll', handler, { passive: true });
    window.addEventListener('resize', handler, { passive: true });
    window.addEventListener('orientationchange', handler, { passive: true });
    return () => {
      window.removeEventListener('scroll', handler);
      window.removeEventListener('resize', handler);
      window.removeEventListener('orientationchange', handler);
    };
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  // Live search query debounced fetch
  useEffect(() => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    const q = searchQuery.trim();
    if (q.length < 2) {
      setLiveResults([]);
      setLiveAuthors([]);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    searchDebounceRef.current = setTimeout(async () => {
      try {
        const { data } = await axios.get('/api/public/search', { params: { q, limit: 6, include_authors: 1 } });
        if (data && !Array.isArray(data)) {
          setLiveAuthors(Array.isArray(data.authors) ? data.authors : []);
          setLiveResults(Array.isArray(data.contents) ? data.contents : []);
        } else {
          setLiveAuthors([]);
          setLiveResults(Array.isArray(data) ? data : []);
        }
      } catch {
        setLiveAuthors([]);
        setLiveResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 250);

    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, [searchQuery]);

  const renderAuthorMatchCards = (compact = false) => {
    if (!liveAuthors || liveAuthors.length === 0) return null;

    const normalizeSocialUrl = (url, prefix) => {
      if (!url) return null;
      const trimmed = String(url).trim();
      if (!trimmed) return null;
      return /^https?:\/\//i.test(trimmed) ? trimmed : `${prefix}${trimmed.replace(/^\/+/, '')}`;
    };

    const resolveAvatarSrc = (avatar) => {
      if (!avatar) return null;
      if (/^(https?:|data:|\/)/i.test(avatar)) return avatar;
      return `/uploads/${avatar}`;
    };

    return (
      <div style={{
        padding: compact ? '10px 12px' : '12px 14px',
        borderBottom: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
        background: darkMode
          ? 'linear-gradient(180deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.85) 100%)'
          : 'linear-gradient(180deg, #FFFFFF 0%, #F1F5F9 100%)'
      }}>
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.5px',
          color: darkMode ? '#94A3B8' : '#64748B',
          marginBottom: 8
        }}>
          AUTHOR PROFILE
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {liveAuthors.map((author) => {
            const fullName = [author.first_name, author.last_name].filter(Boolean).join(' ').trim() || 'Author';
            const initials = `${(author.first_name || 'A')[0]}${(author.last_name || '')[0] || ''}`.toUpperCase();
            const designation = [author.job_title, author.company_name].filter(Boolean).join(' • ');
            const linkedinUrl = normalizeSocialUrl(author.linkedin_url, 'https://linkedin.com/in/');
            const twitterUrl = normalizeSocialUrl(author.twitter_url, 'https://x.com/');
            const avatarSrc = resolveAvatarSrc(author.avatar);

            return (
              <div
                key={`author-${author.id}`}
                onClick={() => {
                  setSearchVisible(false);
                  setMobileSearchOpen(false);
                  setMobileOpen(false);
                  navigate(`/author/${getAuthorSlug(author)}`);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: compact ? 10 : 14,
                  padding: compact ? 10 : 12,
                  borderRadius: 12,
                  background: darkMode ? 'rgba(30, 41, 59, 0.75)' : '#FFFFFF',
                  border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
                  cursor: 'pointer',
                  transition: 'border-color .15s ease, box-shadow .15s ease'
                }}
              >
                {avatarSrc ? (
                  <Avatar
                    size={compact ? 48 : 60}
                    src={avatarSrc}
                    style={{
                      flexShrink: 0,
                      border: '2px solid #0AAEEF',
                      boxShadow: '0 4px 12px rgba(10, 174, 239, 0.2)'
                    }}
                  />
                ) : (
                  <div style={{
                    width: compact ? 48 : 60,
                    height: compact ? 48 : 60,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: 'linear-gradient(135deg, #0AAEEF, #2563EB)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: compact ? 16 : 20,
                    border: '2px solid #38BDF8'
                  }}>
                    {initials}
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{
                      fontSize: compact ? 13.5 : 15,
                      fontWeight: 800,
                      color: darkMode ? '#F8FAFC' : '#0F172A'
                    }}>
                      {fullName}
                    </span>
                    <CheckCircleFilled style={{ color: '#0EA5E9', fontSize: 14 }} />
                  </div>

                  {designation && (
                    <div style={{
                      fontSize: compact ? 11.5 : 12.5,
                      color: darkMode ? '#94A3B8' : '#475569',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      marginTop: 2
                    }}>
                      <BankOutlined style={{ color: '#38BDF8', fontSize: 12 }} />
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {designation}
                      </span>
                    </div>
                  )}

                  {author.bio && (
                    <div style={{
                      marginTop: 6,
                      fontSize: compact ? 11.5 : 12,
                      lineHeight: 1.45,
                      color: darkMode ? '#CBD5E1' : '#334155',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {author.bio}
                    </div>
                  )}

                  {(linkedinUrl || twitterUrl) && (
                    <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      {linkedinUrl && (
                        <a
                          href={linkedinUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 10px',
                            borderRadius: 16,
                            background: '#0A66C2',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none'
                          }}
                        >
                          <LinkedinFilled style={{ fontSize: 12 }} />
                          <span>LinkedIn</span>
                        </a>
                      )}
                      {twitterUrl && (
                        <a
                          href={twitterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '3px 10px',
                            borderRadius: 16,
                            background: darkMode ? '#0F172A' : '#1E293B',
                            color: '#FFFFFF',
                            fontSize: 11,
                            fontWeight: 700,
                            textDecoration: 'none'
                          }}
                        >
                          <TwitterOutlined style={{ fontSize: 12 }} />
                          <span>Twitter</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Close mobile drawer and mobile search on route navigation
  useEffect(() => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
    setShowLiveDropdown(false);
  }, [location.pathname]);

  // Close mobile drawer if resized to desktop/laptop
  useEffect(() => {
    if (!isMobile && mobileOpen) {
      setMobileOpen(false);
    }
  }, [isMobile, mobileOpen]);

  // Autofocus mobile search input when opened
  useEffect(() => {
    if (mobileSearchOpen && mobileSearchInputRef.current) {
      setTimeout(() => mobileSearchInputRef.current?.focus(), 50);
    }
  }, [mobileSearchOpen]);

  // Close mobile search on escape key or outside click
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        setMobileSearchOpen(false);
        setSearchVisible(false);
        setShowLiveDropdown(false);
      }
    };
    const handleClickOutside = (e) => {
      if (mobileSearchRef.current && !mobileSearchRef.current.contains(e.target)) {
        setMobileSearchOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchVisible(false);
        setShowLiveDropdown(false);
        if (!searchQuery) setSearchQuery('');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [searchQuery]);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await axios.get(isAdmin ? '/api/admin/notifications' : '/api/user/notifications');
      setNotifications(data);
    } catch { }
  }, [isAuthenticated, isAdmin]);

  useEffect(() => {
    if (!isAuthenticated) { setNotifications([]); return; }
    fetchNotifications();
    pollRef.current = setInterval(fetchNotifications, 30000);
    return () => clearInterval(pollRef.current);
  }, [isAuthenticated, fetchNotifications]);

  const markAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.put(isAdmin ? `/api/admin/notifications/${id}/read` : `/api/user/notifications/${id}/read`);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch { }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (q.length < 2) return;

    const findMatchingAuthor = (authorsList) => {
      if (!Array.isArray(authorsList) || authorsList.length === 0) return null;
      const lowerQ = q.toLowerCase();
      return authorsList.find((a) => {
        const fullName = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase();
        return fullName === lowerQ;
      }) || null;
    };

    let matchedAuthor = findMatchingAuthor(liveAuthors);
    if (!matchedAuthor && liveAuthors.length === 0) {
      try {
        const { data } = await axios.get('/api/public/search', {
          params: { q, limit: 6, include_authors: 1 }
        });
        matchedAuthor = findMatchingAuthor(data?.authors);
      } catch (_) {}
    }

    if (matchedAuthor) {
      navigate(`/author/${getAuthorSlug(matchedAuthor)}`);
    } else {
      navigate(`/search?${new URLSearchParams({ q }).toString()}`);
    }

    setShowLiveDropdown(false);
    setSearchVisible(false);
    setMobileSearchOpen(false);
    setMobileOpen(false);
    setSearchQuery('');
  };

  const handleSelectResult = (item) => {
    setShowLiveDropdown(false);
    setSearchVisible(false);
    setMobileSearchOpen(false);
    setMobileOpen(false);
    setSearchQuery('');
    try {
      const route = resolveContentRoute(item);
      navigate(route.url);
    } catch {
      navigate(`/search?${new URLSearchParams({ q: item.title }).toString()}`);
    }
  };

  const userMenuItems = [
    { key: 'dashboard', icon: <DashboardOutlined />, label: isAdmin ? 'Admin Dashboard' : 'Dashboard', onClick: () => navigate(isAdmin ? '/dashboard' : '/user-dashboard') },
    { key: 'my-content', icon: <UserOutlined />, label: 'My Content', onClick: () => navigate(isAdmin ? '/dashboard/content' : '/user-dashboard/my-content') },
    ...(isAdmin
      ? [{ key: 'submissions', icon: <UserOutlined />, label: 'Submissions', onClick: () => navigate('/dashboard/submissions') }]
      : [
        { key: 'create', icon: <UserOutlined />, label: 'Create Content', onClick: () => navigate('/user-dashboard/create-post') },
        { key: 'my-submissions', icon: <UserOutlined />, label: 'My Submissions', onClick: () => navigate('/user-dashboard/my-submissions') },
      ]
    ),
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', onClick: async () => { navigate('/'); await logout(); }, danger: true },
  ];

  return (
    <>
      <style>{`
        @keyframes navFadeDown {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes navSlideDown {
          from { opacity: 0; transform: translateY(-14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes navChristmasSway {
          0%, 100% { transform: rotate(-2.2deg); }
          50%      { transform: rotate(2.2deg); }
        }

        /* ── Hanging Merry Christmas Badge on Far Left Side ── */
        .navbar-christmas-hang {
          align-self: flex-start;
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          flex-shrink: 0;
          pointer-events: none;
          user-select: none;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
          margin-right: 4px;
        }
        .navbar-christmas-rig {
          display: flex;
          flex-direction: column;
          align-items: center;
          position: relative;
        }
        .navbar-christmas-pin {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 35%, #FEF9C3 0%, #F59E0B 100%);
          margin-top: 2px;
          box-shadow: 0 0 6px rgba(251, 191, 36, 0.9);
          z-index: 3;
        }
        .navbar-christmas-cords {
          width: 44px;
          height: 8px;
          display: block;
          margin-top: -1px;
          z-index: 1;
        }
        .navbar-christmas-body {
          position: relative;
          display: flex;
          align-items: flex-end;
          justify-content: center;
        }
        .navbar-christmas-grass-top {
          position: absolute;
          top: -7px;
          left: 50%;
          transform: translateX(-50%);
          width: 116%;
          height: 16px;
          pointer-events: none;
          z-index: 3;
        }
        .navbar-christmas-gift-left {
          position: absolute;
          left: -13px;
          bottom: -3px;
          width: 24px;
          height: 24px;
          z-index: 4;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
        }
        .navbar-christmas-gift-right {
          position: absolute;
          right: -13px;
          bottom: -3px;
          width: 24px;
          height: 24px;
          z-index: 4;
          filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35));
        }
        .navbar-christmas-tag {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 6px 18px 7px;
          border-radius: 10px 10px 14px 14px;
          background: linear-gradient(155deg, #DC2626 0%, #B91C1C 52%, #7F1D1D 100%);
          border: 2px solid #FCD34D;
          box-shadow:
            0 8px 18px -4px rgba(127, 29, 29, 0.65),
            0 0 14px -2px rgba(251, 191, 36, 0.4),
            inset 0 1px 0 rgba(254, 249, 195, 0.55);
          line-height: 1.08;
          white-space: nowrap;
        }
        .navbar-christmas-line1 {
          font-size: 11px;
          font-weight: 800;
          font-style: normal;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #FEF08A;
          text-shadow: 0 1px 1px rgba(0, 0, 0, 0.65);
        }
        .navbar-christmas-line2 {
          font-size: 15.5px;
          font-weight: 900;
          font-style: normal;
          letter-spacing: 0.02em;
          color: #FFFFFF;
          text-shadow: 0 1.5px 3px rgba(0, 0, 0, 0.7);
        }
        @media (prefers-reduced-motion: reduce) {
          .navbar-christmas-hang {
            animation: none;
          }
        }
        @media (max-width: 440px) {
          .navbar-brand-group {
            gap: 6px !important;
          }
          .navbar-christmas-cords {
            width: 32px !important;
            height: 5px !important;
          }
          .navbar-christmas-tag {
            padding: 3px 10px 4px !important;
          }
          .navbar-christmas-gift-left,
          .navbar-christmas-gift-right {
            width: 16px !important;
            height: 16px !important;
          }
          .navbar-christmas-gift-left {
            left: -8px;
          }
          .navbar-christmas-gift-right {
            right: -8px;
          }
          .navbar-christmas-line1 {
            font-size: 8.5px !important;
          }
          .navbar-christmas-line2 {
            font-size: 11px !important;
          }
          .navbar-logo-img {
            height: 30px !important;
            max-width: 96px !important;
          }
        }

        /* ── Granular Responsive Styles for Zero-Overlap Desktop & Laptop Navbar ── */
        @media (min-width: 768px) and (max-width: 1040px) {
          .navbar-christmas-cords {
            width: 34px !important;
            height: 6px !important;
          }
          .navbar-christmas-tag {
            padding: 4px 11px 5px !important;
          }
          .navbar-christmas-gift-left,
          .navbar-christmas-gift-right {
            width: 18px !important;
            height: 18px !important;
          }
          .navbar-christmas-gift-left {
            left: -10px !important;
          }
          .navbar-christmas-gift-right {
            right: -10px !important;
          }
          .navbar-christmas-line1 {
            font-size: 9px !important;
          }
          .navbar-christmas-line2 {
            font-size: 12px !important;
          }
          .nav-link-item {
            font-size: 11.5px !important;
            padding: 3px 5px !important;
          }
          .desktop-nav-container {
            gap: 1px !important;
          }
          .navbar-logo-img {
            height: 32px !important;
            max-width: 108px !important;
          }
          .nav-contact-btn {
            height: 34px !important;
            padding-left: 6px !important;
            padding-right: 10px !important;
            font-size: 11.5px !important;
            gap: 5px !important;
          }
          .nav-contact-icon {
            width: 22px !important;
            height: 22px !important;
          }
          .nav-join-btn {
            height: 34px !important;
            padding-left: 10px !important;
            padding-right: 5px !important;
            font-size: 11.5px !important;
            gap: 5px !important;
          }
          .nav-join-icon {
            width: 22px !important;
            height: 22px !important;
          }
          .nav-join-icon svg {
            width: 12px !important;
            height: 12px !important;
          }
          .nav-search-input {
            width: 60px !important;
          }
          .nav-search-input:focus, .nav-search-input.has-query {
            width: 95px !important;
          }
          .nav-theme-btn {
            width: 34px !important;
            height: 34px !important;
          }
          .nav-user-badge {
            padding: 2px 6px 2px 2px !important;
          }
          .nav-user-name {
            font-size: 11.5px !important;
            max-width: 65px !important;
          }
        }

        @media (min-width: 1041px) and (max-width: 1260px) {
          .nav-link-item {
            font-size: 12.5px !important;
            padding: 4px 7px !important;
          }
          .desktop-nav-container {
            gap: 2px !important;
          }
          .navbar-logo-img {
            height: 42px !important;
            max-width: 160px !important;
          }
          .nav-contact-btn {
            height: 36px !important;
            padding-left: 6px !important;
            padding-right: 12px !important;
            font-size: 12px !important;
            gap: 6px !important;
          }
          .nav-contact-icon {
            width: 24px !important;
            height: 24px !important;
          }
          .nav-join-btn {
            height: 36px !important;
            padding-left: 12px !important;
            padding-right: 6px !important;
            font-size: 12px !important;
            gap: 6px !important;
          }
          .nav-join-icon {
            width: 24px !important;
            height: 24px !important;
          }
          .nav-join-icon svg {
            width: 13px !important;
            height: 13px !important;
          }
          .nav-search-input {
            width: 80px !important;
          }
          .nav-search-input:focus, .nav-search-input.has-query {
            width: 120px !important;
          }
          .nav-theme-btn {
            width: 36px !important;
            height: 36px !important;
          }
          .nav-user-badge {
            padding: 3px 8px 3px 3px !important;
          }
          .nav-user-name {
            font-size: 12px !important;
            max-width: 85px !important;
          }
        }

        @media (min-width: 1261px) {
          .nav-link-item {
            font-size: 13.5px !important;
            padding: 5px 8px !important;
          }
          .desktop-nav-container {
            gap: 2px !important;
          }
          .navbar-logo-img {
            height: 46px !important;
            max-width: 185px !important;
          }
          .nav-contact-btn {
            height: 40px !important;
            padding-left: 6px !important;
            padding-right: 16px !important;
            font-size: 13px !important;
            gap: 8px !important;
          }
          .nav-contact-icon {
            width: 28px !important;
            height: 28px !important;
          }
          .nav-join-btn {
            height: 40px !important;
            padding-left: 16px !important;
            padding-right: 6px !important;
            font-size: 13px !important;
            gap: 8px !important;
          }
          .nav-join-icon {
            width: 28px !important;
            height: 28px !important;
          }
          .nav-join-icon svg {
            width: 15px !important;
            height: 15px !important;
          }
          .nav-search-input {
            width: 105px !important;
          }
          .nav-search-input:focus, .nav-search-input.has-query {
            width: 155px !important;
          }
          .nav-theme-btn {
            width: 38px !important;
            height: 38px !important;
          }
          .nav-user-badge {
            padding: 4px 12px 4px 4px !important;
          }
          .nav-user-name {
            font-size: 13px !important;
            max-width: 110px !important;
          }
        }
      `}</style>

      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000 }}>
        <header style={{
          background: scrolled
            ? (darkMode ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.96)')
            : (darkMode ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.92)'),
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
          boxShadow: scrolled
            ? (darkMode ? '0 8px 32px rgba(0,0,0,0.5)' : '0 8px 32px rgba(11,31,77,0.08)')
            : 'none',
          transition: 'all .25s ease',
        }}>
          <div style={{
            width: '100%',
            margin: '0 auto',
            paddingLeft: isMobile ? 14 : 'clamp(20px, 2vw, 34px)',
            paddingRight: isMobile ? 10 : 'clamp(10px, 1.4vw, 24px)',
            height: isMobile ? 60 : 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: isMobile ? 6 : 8,
            position: 'relative'
          }}>

            {/* Left: Hanging Merry Christmas Ornament + Brand Logo */}
            <div className="navbar-brand-group" style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 'clamp(10px, 1.1vw, 18px)', flexShrink: 0, height: '100%' }}>
              <div className="navbar-christmas-hang" aria-label="Merry Christmas">
                <div className="navbar-christmas-rig">
                  <span className="navbar-christmas-pin" aria-hidden="true" />
                  <svg className="navbar-christmas-cords" viewBox="0 0 44 8" aria-hidden="true">
                    <line x1="22" y1="0" x2="6" y2="8" stroke="#FCD34D" strokeWidth="1.6" />
                    <line x1="22" y1="0" x2="38" y2="8" stroke="#FCD34D" strokeWidth="1.6" />
                  </svg>
                  <div className="navbar-christmas-body">
                    {/* Festive Pine / Holly Grass Garland */}
                    <svg className="navbar-christmas-grass-top" viewBox="0 0 140 20" aria-hidden="true">
                      <path d="M8,16 Q16,2 30,12 Q42,1 58,11 Q70,0 82,11 Q98,1 110,12 Q124,2 132,16 Q116,13 102,16 Q86,12 70,16 Q54,12 38,16 Q24,13 8,16 Z" fill="#15803D" />
                      <path d="M16,15 Q26,5 38,13 Q52,4 70,13 Q88,4 102,13 Q114,5 124,15 Q106,12 70,14 Q34,12 16,15 Z" fill="#22C55E" opacity="0.85" />
                      <circle cx="34" cy="11" r="2.2" fill="#EF4444" />
                      <circle cx="38" cy="13" r="1.8" fill="#FCA5A5" />
                      <circle cx="70" cy="10" r="2.4" fill="#EF4444" />
                      <circle cx="104" cy="11" r="2.2" fill="#EF4444" />
                      <circle cx="100" cy="13" r="1.8" fill="#FCA5A5" />
                    </svg>

                    {/* Left Gift Box */}
                    <svg className="navbar-christmas-gift-left" viewBox="0 0 28 28" aria-hidden="true">
                      <rect x="4" y="10" width="20" height="15" rx="2.5" fill="#DC2626" stroke="#FEF08A" strokeWidth="1" />
                      <rect x="2.5" y="7" width="23" height="5" rx="1.5" fill="#EF4444" stroke="#FEF08A" strokeWidth="1" />
                      <rect x="12" y="7" width="4" height="18" fill="#FACC15" />
                      <rect x="4" y="15" width="20" height="3.2" fill="#FACC15" />
                      <path d="M14,7 C10,2 6,4 10,7 M14,7 C18,2 22,4 18,7" fill="none" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>

                    <span className="navbar-christmas-tag">
                      <span className="navbar-christmas-line1">MERRY</span>
                      <span className="navbar-christmas-line2">Christmas</span>
                    </span>

                    {/* Right Gift Box */}
                    <svg className="navbar-christmas-gift-right" viewBox="0 0 28 28" aria-hidden="true">
                      <rect x="4" y="10" width="20" height="15" rx="2.5" fill="#15803D" stroke="#FEF08A" strokeWidth="1" />
                      <rect x="2.5" y="7" width="23" height="5" rx="1.5" fill="#16A34A" stroke="#FEF08A" strokeWidth="1" />
                      <rect x="12" y="7" width="4" height="18" fill="#F59E0B" />
                      <rect x="4" y="15" width="20" height="3.2" fill="#F59E0B" />
                      <path d="M14,7 C10,2 6,4 10,7 M14,7 C18,2 22,4 18,7" fill="none" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>
              </div>

              <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                <img
                  src={navbarLogo || '/images/navbar-logo.png'}
                  alt="TGS TechInfo"
                  className="navbar-logo-img"
                  style={{
                    height: isMobile ? 36 : (logoSizes?.navbar?.height || 48),
                    maxHeight: isMobile ? 38 : 52,
                    maxWidth: isMobile ? 125 : 200,
                    objectFit: 'contain',
                    display: 'block'
                  }}
                  onError={(e) => {
                    if (e.currentTarget.src !== window.location.origin + '/images/navbar-logo.png') {
                      e.currentTarget.src = '/images/navbar-logo.png';
                    }
                  }}
                />
              </Link>
            </div>

            {/* Center: Full Desktop Navigation Links (Hidden on article preview page) */}
            {!isMobile && (
              !isPreviewPage ? (
                <nav
                  className="desktop-nav desktop-nav-container"
                  aria-label="Main Navigation"
                  itemScope
                  itemType="https://schema.org/SiteNavigationElement"
                  role="navigation"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flex: 1,
                    minWidth: 0,
                    margin: '0 4px',
                    overflow: 'visible'
                  }}
                >
                  {navItems.map(item => (
                    <NavLink
                      key={item.key}
                      item={item}
                      active={location.pathname === item.to}
                      darkMode={darkMode}
                    />
                  ))}
                </nav>
              ) : (
                <div style={{ flex: 1 }} />
              )
            )}

            {/* Right: Action Controls (FlexShrink 0 to never get crushed or overlapped) */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: isMobile ? 6 : 'clamp(5px, 0.7vw, 10px)',
              flexShrink: 0
            }}>

              {/* 1. Search Bar */}
              {!isMobile ? (
                <div ref={searchRef} style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    background: darkMode ? 'rgba(255,255,255,0.06)' : '#EAF2FF',
                    borderRadius: 24,
                    padding: '0 10px',
                    border: darkMode ? '1px solid #334155' : '1.5px solid #CBD5E1',
                    height: 36,
                    transition: 'all .25s ease',
                    boxShadow: (showLiveDropdown && searchQuery.trim().length >= 2) ? '0 0 0 2px rgba(59, 130, 246, 0.25)' : 'none'
                  }}>
                    <SearchOutlined
                      aria-label="Search"
                      role="button"
                      tabIndex={0}
                      style={{
                        color: darkMode ? '#94A3B8' : '#0B1F4D',
                        fontSize: 13,
                        flexShrink: 0,
                        cursor: 'pointer'
                      }}
                      onClick={handleSearch}
                      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') handleSearch(); }}
                    />

                    <input
                      value={searchQuery}
                      onChange={e => {
                        setSearchQuery(e.target.value);
                        if (!showLiveDropdown) setShowLiveDropdown(true);
                      }}
                      onFocus={() => {
                        setSearchVisible(true);
                        setShowLiveDropdown(true);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          handleSearch();
                        } else if (e.key === 'Escape') {
                          setShowLiveDropdown(false);
                        }
                      }}
                      placeholder="Search title, author, category, type..."
                      aria-label="Search articles, authors, categories and publications"
                      className={`nav-search-input ${searchQuery ? 'has-query' : ''}`}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        outline: 'none',
                        fontSize: 12,
                        padding: '0 6px',
                        color: darkMode ? '#F1F5F9' : '#0F172A',
                        transition: 'width .25s ease',
                      }}
                    />

                    {searchQuery && (
                      <CloseOutlined
                        aria-label="Clear search input"
                        role="button"
                        tabIndex={0}
                        style={{
                          color: 'var(--color-muted)',
                          fontSize: 11,
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                        onClick={() => {
                          setSearchQuery('');
                          setShowLiveDropdown(false);
                          setLiveResults([]);
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            setSearchQuery('');
                            setShowLiveDropdown(false);
                            setLiveResults([]);
                          }
                        }}
                      />
                    )}
                  </div>

                  {/* Desktop Live Search Dropdown */}
                  {showLiveDropdown && searchQuery.trim().length >= 2 && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 8px)',
                        right: 0,
                        width: 400,
                        maxWidth: 'calc(100vw - 32px)',
                        background: darkMode ? '#0F172A' : '#FFFFFF',
                        borderRadius: 14,
                        border: darkMode ? '1px solid #334155' : '1.5px solid #E2E8F0',
                        boxShadow: darkMode ? '0 16px 40px rgba(0,0,0,0.6)' : '0 16px 40px rgba(11,31,77,0.14)',
                        zIndex: 10001,
                        overflow: 'hidden',
                        animation: 'navFadeDown .15s ease-out'
                      }}
                    >
                      {/* Dropdown Header */}
                      <div style={{
                        padding: '8px 12px',
                        background: darkMode ? '#1E293B' : '#F8FAFC',
                        borderBottom: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: darkMode ? '#94A3B8' : '#64748B', letterSpacing: '0.5px' }}>
                          SEARCH SUGGESTIONS
                        </span>
                        {searchLoading && <Spin size="small" />}
                      </div>

                      {/* Dropdown Results */}
                      {searchLoading && liveResults.length === 0 && liveAuthors.length === 0 ? (
                        <div style={{ padding: '24px 16px', textAlign: 'center', color: darkMode ? '#94A3B8' : '#64748B', fontSize: 12.5 }}>
                          Searching across title, author, category & content type...
                        </div>
                      ) : liveResults.length === 0 && liveAuthors.length === 0 ? (
                        <div style={{ padding: '20px 16px', textAlign: 'center', color: darkMode ? '#94A3B8' : '#64748B', fontSize: 12.5 }}>
                          <div>No immediate results for "<strong>{searchQuery}</strong>"</div>
                          <div style={{ fontSize: 11, marginTop: 4, color: darkMode ? '#64748B' : '#94A3B8' }}>
                            Press <strong style={{ color: '#F7941D' }}>Enter</strong> to search all articles
                          </div>
                        </div>
                      ) : (
                        <div style={{ maxHeight: 420, overflowY: 'auto' }}>
                          {renderAuthorMatchCards(false)}
                          {liveResults.map((item) => (
                            <div
                              key={item.id}
                              onClick={() => handleSelectResult(item)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                padding: '10px 14px',
                                cursor: 'pointer',
                                borderBottom: darkMode ? '1px solid #1E293B' : '1px solid #F1F5F9',
                                transition: 'background .15s ease'
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.06)' : '#F8FAFC'}
                              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            >
                              {item.banner_image ? (
                                <img
                                  src={`/uploads/${item.banner_image}`}
                                  alt=""
                                  style={{ width: 44, height: 34, objectFit: 'cover', borderRadius: 5, flexShrink: 0 }}
                                />
                              ) : (
                                <div style={{
                                  width: 44, height: 34, borderRadius: 5, flexShrink: 0,
                                  background: darkMode ? '#1E293B' : '#EFF6FF',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  color: '#3B82F6', fontSize: 14
                                }}>
                                  <FileTextOutlined />
                                </div>
                              )}
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
                                  {item.content_type_name && (
                                    <Tag color="geekblue" style={{ fontSize: 10, lineHeight: '16px', padding: '0 5px', margin: 0, borderRadius: 3 }}>
                                      {item.content_type_name}
                                    </Tag>
                                  )}
                                  {item.category_name && (
                                    <Tag color="blue" style={{ fontSize: 10, lineHeight: '16px', padding: '0 5px', margin: 0, borderRadius: 3 }}>
                                      {item.category_name}
                                    </Tag>
                                  )}
                                </div>
                                <div style={{
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  color: darkMode ? '#F1F5F9' : '#0F172A',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap'
                                }}>
                                  {item.title}
                                </div>
                                {item.author_name && (
                                  <div style={{ fontSize: 11, color: darkMode ? '#94A3B8' : '#64748B', marginTop: 1 }}>
                                    By <strong style={{ color: darkMode ? '#CBD5E1' : '#475569' }}>{item.author_name}</strong>
                                  </div>
                                )}
                              </div>
                              <RightOutlined style={{ fontSize: 10, color: darkMode ? '#64748B' : '#94A3B8', flexShrink: 0 }} />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Dropdown Footer */}
                      <div
                        onClick={handleSearch}
                        style={{
                          padding: '9px 14px',
                          background: darkMode ? 'rgba(59, 130, 246, 0.12)' : '#F0F7FF',
                          color: darkMode ? '#60A5FA' : '#0B1F4D',
                          fontSize: 12,
                          fontWeight: 600,
                          textAlign: 'center',
                          cursor: 'pointer',
                          borderTop: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6
                        }}
                      >
                        <span>View all results for "{searchQuery}"</span>
                        <RightOutlined style={{ fontSize: 10 }} />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Mobile Search Icon Button */
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen(prev => !prev)}
                  aria-label="Toggle search input"
                  style={{
                    background: mobileSearchOpen
                      ? (darkMode ? '#3B82F6' : '#0B1F4D')
                      : (darkMode ? 'rgba(255,255,255,0.06)' : '#EAF2FF'),
                    border: darkMode ? '1px solid #334155' : '1px solid #CBD5E1',
                    color: mobileSearchOpen ? '#FFFFFF' : (darkMode ? '#94A3B8' : '#0B1F4D'),
                    cursor: 'pointer',
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all .2s ease'
                  }}
                >
                  <SearchOutlined style={{ fontSize: 14 }} />
                </button>
              )}

              {/* 2. Contact Us Button */}
              {!isMobile && (
                <Link
                  to="/contact"
                  aria-label="Contact Us"
                  itemProp="url"
                  style={{ textDecoration: 'none' }}
                  className={`nav-contact-btn group relative rounded-full font-bold transition-all duration-300 inline-flex items-center cursor-pointer select-none ${
                    darkMode
                      ? 'bg-[rgba(59,130,246,0.1)] border-[1.5px] border-[#3B82F6] text-[#3B82F6] hover:bg-[#3B82F6] hover:text-white hover:shadow-[0_6px_18px_rgba(59,130,246,0.35)]'
                      : 'bg-[#EAF2FF] border-[1.5px] border-[#0B1F4D] text-[#0B1F4D] hover:bg-[#0B1F4D] hover:text-white hover:shadow-[0_6px_18px_rgba(11,31,77,0.25)]'
                  } hover:-translate-y-0.5 active:translate-y-0 shadow-xs`}
                >
                  <div className={`nav-contact-icon rounded-full flex items-center justify-center transition-all duration-300 shrink-0 ${
                    darkMode
                      ? 'bg-blue-500/20 text-[#38BDF8] group-hover:bg-white group-hover:text-[#3B82F6]'
                      : 'bg-white text-[#0B1F4D] shadow-xs group-hover:bg-white group-hover:text-[#0B1F4D]'
                  }`}>
                    <PhoneCall className="w-3.5 h-3.5 transition-transform duration-300 group-hover:scale-110 shrink-0" />
                  </div>
                  <span itemProp="name" className="tracking-wide font-extrabold whitespace-nowrap">Contact Us</span>
                </Link>
              )}

              {/* 3. Notifications (Authenticated) */}
              {isAuthenticated && (
                <Dropdown
                  open={notifOpen} onOpenChange={setNotifOpen}
                  dropdownRender={() => <NotifPanel notifications={notifications} onMarkRead={markAsRead} />}
                  trigger={['click']} placement="bottomRight"
                >
                  <Badge count={notifications.length} size="small" overflowCount={99}>
                    <button
                      type="button"
                      aria-label="View notifications"
                      className="nav-theme-btn"
                      style={{
                        background: darkMode ? 'rgba(255,255,255,0.06)' : '#EAF2FF',
                        border: darkMode ? '1px solid #334155' : '1px solid #CBD5E1',
                        cursor: 'pointer',
                        borderRadius: 10,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: darkMode ? '#F1F5F9' : '#0B1F4D',
                        transition: 'all .2s ease'
                      }}
                    >
                      <BellOutlined style={{ fontSize: isMobile ? 14 : 15 }} />
                    </button>
                  </Badge>
                </Dropdown>
              )}

              {/* 4. User Account Menu OR Join Our Community CTA */}
              {isAuthenticated ? (
                <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="User account menu"
                    className="nav-user-badge"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      borderRadius: 24,
                      border: darkMode ? '1.5px solid #334155' : '1.5px solid #0B1F4D',
                      background: darkMode ? 'rgba(255,255,255,0.08)' : '#EAF2FF',
                      transition: 'all .2s ease',
                      flexShrink: 0
                    }}
                  >
                    <Avatar
                      size={isMobile ? 26 : 28}
                      src={user?.avatar || null}
                      icon={<UserOutlined />}
                      style={{ background: darkMode ? '#3B82F6' : '#0B1F4D', flexShrink: 0 }}
                    />
                    {!isMobile && (
                      <span className="nav-user-name" style={{
                        fontWeight: 700,
                        color: darkMode ? '#F1F5F9' : '#0B1F4D',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                        {user?.first_name}
                      </span>
                    )}
                    <DownOutlined style={{ fontSize: 9, color: '#F7941D' }} />
                  </div>
                </Dropdown>
              ) : !isMobile ? (
                <ButtonWithIcon
                  onClick={() => navigate('/login')}
                  size="default"
                  className="nav-join-btn font-bold whitespace-nowrap"
                  circleClassName="nav-join-icon"
                >
                  Join Our Community
                </ButtonWithIcon>
              ) : null}

              {/* 5. Dark Mode Theme Toggle */}
              <button
                type="button"
                onClick={handleThemeToggle}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="nav-theme-btn"
                style={{
                  background: darkMode ? 'rgba(255,255,255,0.08)' : '#EAF2FF',
                  border: darkMode ? '1px solid #334155' : '1px solid #CBD5E1',
                  cursor: 'pointer',
                  borderRadius: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: darkMode ? '#FBBF24' : '#0B1F4D',
                  transition: 'background .25s ease, border-color .25s ease, box-shadow .25s ease, transform .25s ease',
                  flexShrink: 0
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.16)' : '#D0E3FF';
                  e.currentTarget.style.borderColor = darkMode ? '#FBBF24' : '#0B1F4D';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.background = darkMode ? 'rgba(255,255,255,0.08)' : '#EAF2FF';
                  e.currentTarget.style.borderColor = darkMode ? '#334155' : '#CBD5E1';
                }}
              >
                <span style={{
                  display: 'inline-flex',
                  transition: 'transform 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  transform: themeSpin ? 'rotate(360deg) scale(1.2)' : 'rotate(0deg) scale(1)'
                }}>
                  {darkMode ? <SunOutlined style={{ fontSize: isMobile ? 14 : 15 }} /> : <MoonOutlined style={{ fontSize: isMobile ? 14 : 15 }} />}
                </span>
              </button>

              {/* 6. Mobile Hamburger Toggle - ONLY on Mobile (< 768px) */}
              {isMobile && (
                <button
                  type="button"
                  className="mobile-menu-toggle"
                  onClick={() => setMobileOpen(o => !o)}
                  aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                  style={{
                    background: mobileOpen
                      ? (darkMode ? '#3B82F6' : '#0B1F4D')
                      : (darkMode ? 'rgba(255,255,255,0.06)' : '#EAF2FF'),
                    border: darkMode ? '1px solid #334155' : '1px solid #CBD5E1',
                    cursor: 'pointer',
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: mobileOpen ? '#FFFFFF' : (darkMode ? '#F1F5F9' : '#0B1F4D'),
                    flexShrink: 0,
                    transition: 'all .2s ease'
                  }}
                >
                  {mobileOpen ? <CloseOutlined style={{ fontSize: 16 }} /> : <MenuOutlined style={{ fontSize: 16 }} />}
                </button>
              )}
            </div>
          </div>

          {/* Mobile Full-Width Search Dropdown Bar (Only on Mobile) */}
          {isMobile && mobileSearchOpen && (
            <div
              ref={mobileSearchRef}
              style={{
                background: darkMode ? '#0F172A' : '#FFFFFF',
                padding: '10px 12px',
                borderTop: darkMode ? '1px solid #1E293B' : '1px solid #F1F5F9',
                borderBottom: darkMode ? '1px solid #334155' : '1px solid #CBD5E1',
                boxShadow: darkMode ? '0 12px 30px rgba(0,0,0,0.5)' : '0 12px 30px rgba(11,31,77,0.1)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                animation: 'navSlideDown .2s cubic-bezier(0.16, 1, 0.3, 1)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  background: darkMode ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
                  borderRadius: 20,
                  padding: '0 12px',
                  border: darkMode ? '1px solid #334155' : '1.5px solid #CBD5E1',
                  height: 38
                }}>
                  <SearchOutlined style={{ color: darkMode ? '#94A3B8' : '#0B1F4D', fontSize: 14 }} />
                  <input
                    ref={mobileSearchInputRef}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleSearch()}
                    placeholder="Search title, author, category, type..."
                    aria-label="Search articles"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      outline: 'none',
                      fontSize: 13,
                      padding: '0 8px',
                      width: '100%',
                      color: darkMode ? '#F1F5F9' : '#0F172A'
                    }}
                  />
                  {searchQuery && (
                    <CloseOutlined
                      style={{ color: 'var(--color-muted)', fontSize: 12, cursor: 'pointer' }}
                      onClick={() => setSearchQuery('')}
                    />
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSearch}
                  style={{
                    background: '#F7941D',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 18,
                    padding: '8px 14px',
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  Go
                </button>
              </div>

              {/* Mobile Live Suggestions */}
              {searchQuery.trim().length >= 2 && (
                <div style={{
                  background: darkMode ? '#1E293B' : '#FFFFFF',
                  borderRadius: 12,
                  border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  maxHeight: 260,
                  overflowY: 'auto'
                }}>
                  {searchLoading && liveResults.length === 0 && liveAuthors.length === 0 ? (
                    <div style={{ padding: '14px', textAlign: 'center', fontSize: 12, color: darkMode ? '#94A3B8' : '#64748B' }}>
                      <Spin size="small" style={{ marginRight: 6 }} /> Searching...
                    </div>
                  ) : (liveResults.length > 0 || liveAuthors.length > 0) ? (
                    <>
                      {renderAuthorMatchCards(true)}
                      {liveResults.map(item => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectResult(item)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '9px 12px',
                          borderBottom: darkMode ? '1px solid #334155' : '1px solid #F1F5F9',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', gap: 4, marginBottom: 2 }}>
                            {item.content_type_name && <Tag color="geekblue" style={{ fontSize: 9, lineHeight: '14px', margin: 0, padding: '0 4px' }}>{item.content_type_name}</Tag>}
                            {item.category_name && <Tag color="blue" style={{ fontSize: 9, lineHeight: '14px', margin: 0, padding: '0 4px' }}>{item.category_name}</Tag>}
                          </div>
                          <div style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#F1F5F9' : '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.title}
                          </div>
                          {item.author_name && <div style={{ fontSize: 10.5, color: darkMode ? '#94A3B8' : '#64748B' }}>By {item.author_name}</div>}
                        </div>
                        <RightOutlined style={{ fontSize: 10, color: '#94A3B8' }} />
                      </div>
                    ))}
                    </>
                  ) : (
                    <div style={{ padding: '12px', textAlign: 'center', fontSize: 12, color: darkMode ? '#94A3B8' : '#64748B' }}>
                      No direct matches. Tap "View all results" below.
                    </div>
                  )}
                  <div
                    onClick={handleSearch}
                    style={{
                      padding: '8px 12px',
                      background: darkMode ? '#0F172A' : '#F0F7FF',
                      color: darkMode ? '#60A5FA' : '#0B1F4D',
                      fontSize: 11.5,
                      fontWeight: 600,
                      textAlign: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    View all results for "{searchQuery}" →
                  </div>
                </div>
              )}
            </div>
          )}
        </header>
      </div>

      {/* Mobile Drawer Menu - ONLY shown on Mobile (< 768px) */}
      {isMobile && mobileOpen && (
        <div style={{
          position: 'fixed',
          top: 60,
          left: 0,
          right: 0,
          bottom: 0,
          background: darkMode ? '#0F172A' : '#FFFFFF',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          zIndex: 9998,
          overflowY: 'auto',
          padding: '16px 16px 36px',
          borderTop: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
          animation: 'navFadeDown .22s cubic-bezier(0.16, 1, 0.3, 1)'
        }}>
          {/* Quick Search inside Mobile Drawer */}
          <div style={{ marginBottom: 16 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: darkMode ? 'rgba(255,255,255,0.06)' : '#F1F5F9',
              borderRadius: 24,
              padding: '0 12px',
              border: darkMode ? '1px solid #334155' : '1.5px solid #CBD5E1',
              height: 42
            }}>
              <SearchOutlined style={{ color: darkMode ? '#94A3B8' : '#0B1F4D', fontSize: 15 }} />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder="Search title, author, category, type..."
                aria-label="Search articles"
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: 14,
                  padding: '0 8px',
                  width: '100%',
                  color: darkMode ? '#F1F5F9' : '#0F172A'
                }}
              />
              {searchQuery && (
                <CloseOutlined
                  style={{ color: 'var(--color-muted)', fontSize: 13, cursor: 'pointer' }}
                  onClick={() => setSearchQuery('')}
                />
              )}
              <button
                type="button"
                onClick={handleSearch}
                style={{
                  background: '#F7941D',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: 18,
                  padding: '6px 14px',
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: 'pointer',
                  flexShrink: 0,
                  marginLeft: 4
                }}
              >
                Go
              </button>
            </div>

            {/* Mobile Drawer Live Suggestions */}
            {searchQuery.trim().length >= 2 && (
              <div style={{
                marginTop: 8,
                background: darkMode ? '#1E293B' : '#FFFFFF',
                borderRadius: 12,
                border: darkMode ? '1px solid #334155' : '1px solid #E2E8F0',
                boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                maxHeight: 260,
                overflowY: 'auto'
              }}>
                {searchLoading && liveResults.length === 0 && liveAuthors.length === 0 ? (
                  <div style={{ padding: '14px', textAlign: 'center', fontSize: 12, color: darkMode ? '#94A3B8' : '#64748B' }}>
                    <Spin size="small" style={{ marginRight: 6 }} /> Searching...
                  </div>
                ) : (liveResults.length > 0 || liveAuthors.length > 0) ? (
                  <>
                    {renderAuthorMatchCards(true)}
                    {liveResults.map(item => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectResult(item)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '9px 12px',
                        borderBottom: darkMode ? '1px solid #334155' : '1px solid #F1F5F9',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', gap: 4, marginBottom: 2 }}>
                          {item.content_type_name && <Tag color="geekblue" style={{ fontSize: 9, lineHeight: '14px', margin: 0, padding: '0 4px' }}>{item.content_type_name}</Tag>}
                          {item.category_name && <Tag color="blue" style={{ fontSize: 9, lineHeight: '14px', margin: 0, padding: '0 4px' }}>{item.category_name}</Tag>}
                        </div>
                        <div style={{ fontSize: 12, fontWeight: 600, color: darkMode ? '#F1F5F9' : '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.title}
                        </div>
                        {item.author_name && <div style={{ fontSize: 10.5, color: darkMode ? '#94A3B8' : '#64748B' }}>By {item.author_name}</div>}
                      </div>
                      <RightOutlined style={{ fontSize: 10, color: '#94A3B8' }} />
                    </div>
                  ))}
                  </>
                ) : (
                  <div style={{ padding: '12px', textAlign: 'center', fontSize: 12, color: darkMode ? '#94A3B8' : '#64748B' }}>
                    No direct matches. Tap "View all results" below.
                  </div>
                )}
                <div
                  onClick={handleSearch}
                  style={{
                    padding: '8px 12px',
                    background: darkMode ? '#0F172A' : '#F0F7FF',
                    color: darkMode ? '#60A5FA' : '#0B1F4D',
                    fontSize: 11.5,
                    fontWeight: 600,
                    textAlign: 'center',
                    cursor: 'pointer'
                  }}
                >
                  View all results for "{searchQuery}" →
                </div>
              </div>
            )}
          </div>

          {/* Navigation Links with smooth Accordion */}
          {!isPreviewPage && navItems.map(item => (
            <MobileMenuItem
              key={item.key}
              item={item}
              onClose={() => setMobileOpen(false)}
              isAuthenticated={isAuthenticated}
              setIsMobileOpen={setMobileOpen}
              darkMode={darkMode}
            />
          ))}

          {/* Action Buttons for Mobile */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            marginTop: 22,
            paddingTop: 18,
            borderTop: darkMode ? '1px solid #1E293B' : '1px solid #E2E8F0'
          }}>
            <button
              onClick={() => {
                navigate('/contact');
                setMobileOpen(false);
              }}
              className={`w-full rounded-full py-2.5 px-4 font-bold text-sm inline-flex items-center justify-center gap-2.5 transition-all duration-300 ${
                darkMode
                  ? 'bg-slate-900 border border-slate-700 text-slate-200 hover:border-[#0AAEEF] hover:text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-800 hover:border-[#0AAEEF] hover:text-[#0AAEEF] shadow-sm'
              }`}
            >
              <div className="w-7 h-7 rounded-full bg-sky-500/10 text-[#0AAEEF] flex items-center justify-center shrink-0">
                <PhoneCall className="w-3.5 h-3.5" />
              </div>
              <span className="font-extrabold whitespace-nowrap">Contact Us</span>
            </button>

            {!isAuthenticated && (
              <ButtonWithIcon
                onClick={() => {
                  navigate('/login');
                  setMobileOpen(false);
                }}
                size="default"
                className="w-full py-2.5 text-sm"
              >
                Join Our Community
              </ButtonWithIcon>
            )}
          </div>

          {/* Authenticated User Banner */}
          {isAuthenticated && (
            <div style={{
              marginTop: 22,
              paddingTop: 16,
              borderTop: darkMode ? '1px solid #1E293B' : '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              gap: 12
            }}>
              <Avatar
                size={40}
                src={user?.avatar || null}
                icon={<UserOutlined />}
                style={{ background: '#0B1F4D', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: darkMode ? '#F1F5F9' : '#0B1F4D', fontSize: 14 }}>
                  {user?.first_name} {user?.last_name}
                </div>
                <div style={{ fontSize: 12, color: darkMode ? '#94A3B8' : '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user?.email}
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  navigate('/');
                  await logout();
                  setMobileOpen(false);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#EF4444',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <LogoutOutlined />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default Navbar;