import React, { useEffect, useState, Suspense } from 'react';

import { Routes, Route, useLocation } from 'react-router-dom';

import { Layout, ConfigProvider, App as AntApp } from 'antd';

import { CookieProvider } from './context/CookieContext';

import { TrackingProvider } from './context/TrackingContext';

import { ThemeProvider, useTheme } from './context/ThemeContext';

import { AuthProvider } from './context/AuthContext';
import { FeedbackModalProvider } from './context/FeedbackModalContext';

import Navbar from './components/common/Navbar';

import Footer from './components/common/Footer';

import Home from './components/public/Home';

import CookieBanner from './components/common/CookieBanner';

import PrivateRoute from './components/common/PrivateRoute';

import AdminRoute from './components/common/AdminRoute';

import { applyRouteMeta } from './utils/routeMeta';
import ErrorBoundary from './components/common/ErrorBoundary';

import lazyWithRetry from './utils/lazyWithRetry';

const DashboardLayout = lazyWithRetry(() => import('./components/admin/DashboardLayout'));
const UserDashboardLayout = lazyWithRetry(() => import('./components/user/UserDashboardLayout'));
const ChatWidget = lazyWithRetry(() => import('./components/common/chatbot/ChatWidget'));

import axios from 'axios';

// Lazy-loaded public & auth routes
const Login = lazyWithRetry(() => import('./pages/Login'));
const Register = lazyWithRetry(() => import('./pages/Register'));
const ForgotPassword = lazyWithRetry(() => import('./pages/ForgotPassword'));
const ResetPassword = lazyWithRetry(() => import('./pages/ResetPassword'));
const PrivacyPolicy = lazyWithRetry(() => import('./pages/PrivacyPolicy'));
const TermsOfUse = lazyWithRetry(() => import('./pages/TermsOfUse'));
const CookiePolicy = lazyWithRetry(() => import('./pages/CookiePolicy'));
const DataPrivacyNotice = lazyWithRetry(() => import('./pages/DataPrivacyNotice'));
const DataRequests = lazyWithRetry(() => import('./pages/DataRequests'));
const Disclaimer = lazyWithRetry(() => import('./pages/Disclaimer'));
const AccessibilityStatement = lazyWithRetry(() => import('./pages/AccessibilityStatement'));
const AcceptableUsePolicy = lazyWithRetry(() => import('./pages/AcceptableUsePolicy'));
const SecurityStatement = lazyWithRetry(() => import('./pages/SecurityStatement'));
const VendorList = lazyWithRetry(() => import('./pages/VendorList'));
const ContactPrivacyOfficer = lazyWithRetry(() => import('./pages/ContactPrivacyOfficer'));
const UserAccountPolicy = lazyWithRetry(() => import('./pages/UserAccountPolicy'));
const About = lazyWithRetry(() => import('./pages/About'));
const ContactUs = lazyWithRetry(() => import('./pages/ContactUs'));
const Audience = lazyWithRetry(() => import('./pages/Audience'));
const AudienceIntelligence = lazyWithRetry(() => import('./pages/AudienceIntelligence'));
const SharedAudienceView = lazyWithRetry(() => import('./pages/SharedAudienceView'));
const StandaloneLandingPage = lazyWithRetry(() => import('./pages/StandaloneLandingPage'));
const CaseStudyPage = lazyWithRetry(() => import('./pages/CaseStudyPage'));
const Unsubscribe = lazyWithRetry(() => import('./components/public/Unsubscribe'));
const SubscriberPreferences = lazyWithRetry(() => import('./pages/SubscriberPreferences'));
const ArticleDetail = lazyWithRetry(() => import('./components/public/ArticleDetail'));
const CategoryList = lazyWithRetry(() => import('./components/public/CategoryList'));
const SearchResults = lazyWithRetry(() => import('./components/public/SearchResults'));
const Newsletter = lazyWithRetry(() => import('./components/public/Newsletter'));
const SitemapXml = lazyWithRetry(() => import('./pages/SitemapXml'));
const LegacySlugRedirect = lazyWithRetry(() => import('./pages/LegacySlugRedirect'));
const EventsPage = lazyWithRetry(() => import('./pages/EventsPage'));
const EventDetailPage = lazyWithRetry(() => import('./pages/EventDetailPage'));
const AuthorsPage = lazyWithRetry(() => import('./pages/AuthorsPage'));
const AuthorProfilePage = lazyWithRetry(() => import('./pages/AuthorProfilePage'));
const ContentOrCategoryDispatcher = lazyWithRetry(() => import('./components/public/ContentOrCategoryDispatcher'));

// Lazy-loaded dashboard & admin routes
const Dashboard = lazyWithRetry(() => import('./components/user/Dashboard'));
const CreateContent = lazyWithRetry(() => import('./components/user/CreateContent'));
const MyContent = lazyWithRetry(() => import('./components/user/MyContent'));
const UserSubmissions = lazyWithRetry(() => import('./components/user/UserSubmissions'));
const ArticlePreview = lazyWithRetry(() => import('./components/user/ArticlePreview'));
const UserProfile = lazyWithRetry(() => import('./components/user/UserProfile'));
const AdminDashboard = lazyWithRetry(() => import('./components/admin/AdminDashboard'));
const AdminAudienceDashboard = lazyWithRetry(() => import('./components/admin/audience/AdminAudienceDashboard'));
const UserManagement = lazyWithRetry(() => import('./components/admin/UserManagement'));
const ArticleReviewPage = lazyWithRetry(() => import('./components/admin/ArticleReviewPage'));
const AdminEditContent = lazyWithRetry(() => import('./components/admin/AdminEditContent'));
const AdminSubmissions = lazyWithRetry(() => import('./components/admin/AdminSubmissions'));
const DashboardHome = lazyWithRetry(() => import('./components/admin/DashboardHome'));
const Analytics = lazyWithRetry(() => import('./components/admin/Analytics'));
const ContentListing = lazyWithRetry(() => import('./components/admin/ContentListing'));
const AdminContent = lazyWithRetry(() => import('./components/admin/AdminContent'));
const ContentReview = lazyWithRetry(() => import('./components/admin/ContentReview'));
const ContentReviewDetail = lazyWithRetry(() => import('./components/admin/ContentReviewDetail'));
const ContentDetail = lazyWithRetry(() => import('./components/admin/ContentDetail'));
const MediaLibrary = lazyWithRetry(() => import('./components/admin/MediaLibrary'));
const Uploads = lazyWithRetry(() => import('./components/admin/Uploads'));
const Categories = lazyWithRetry(() => import('./components/admin/Categories'));
const ContentAnalytics = lazyWithRetry(() => import('./components/user/ContentAnalytics'));
const AuditLogs = lazyWithRetry(() => import('./components/admin/AuditLogs'));
const Forms = lazyWithRetry(() => import('./components/admin/Forms'));
const SEO = lazyWithRetry(() => import('./components/admin/SEO'));
const Roles = lazyWithRetry(() => import('./components/admin/Roles'));
const Permissions = lazyWithRetry(() => import('./components/admin/Permissions'));
const SessionManagement = lazyWithRetry(() => import('./components/admin/SessionManagement'));
const Settings = lazyWithRetry(() => import('./components/admin/Settings'));
const EmailTemplates = lazyWithRetry(() => import('./components/admin/EmailTemplates'));
const Tags = lazyWithRetry(() => import('./components/admin/Tags'));
const AdminEvents = lazyWithRetry(() => import('./components/admin/AdminEvents'));

import { Navigate } from 'react-router-dom';

import { ChatProvider } from './context/ChatContext';

import RouteLoadingFallback from './components/common/RouteLoadingFallback';

import { SiteSettingsProvider, useSiteSettings } from './context/SiteSettingsContext';



const { Content } = Layout;



const ScrollToTop = () => {

  const { pathname } = useLocation();

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return null;

};



// Simple 404 page
const NotFound = () => (
  <div style={{ textAlign: 'center', padding: '80px 24px', background: '#f8f9fa', minHeight: '100vh' }}>
    <h1 style={{ fontSize: 72, fontWeight: 900, color: 'var(--color-primary)', margin: 0 }}>404</h1>
    <p style={{ fontSize: 20, color: 'var(--color-muted)', marginBottom: 32 }}>Page not found</p>
    <a href="/" style={{ background: 'var(--color-accent)', color: '#fff', padding: '12px 28px', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}>
      Back to Home
    </a>
  </div>
);

// Backward-compatible redirect from legacy /admin/* to canonical /dashboard/*
const AdminRedirect = () => {
  const location = useLocation();
  const targetPath = (location.pathname === '/admin' || location.pathname === '/admin/')
    ? '/dashboard'
    : location.pathname.replace(/^\/admin(\/|$)/, '/dashboard$1');

  return (
    <Navigate
      to={`${targetPath}${location.search}`}
      replace
      state={location.state}
    />
  );
};




// Ant Design Theme Configuration

const theme = {

  token: {

    colorPrimary: '#0AAEEF',

    colorSuccess: '#5BBD2B',

    colorWarning: '#F7941D',

    colorError: '#c92a2a',

    colorInfo: '#0AAEEF',

    borderRadius: 8,

    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',

    fontSize: 14,

    colorText: '#0D2B4E',

    colorTextSecondary: '#2a5070',

    colorBgContainer: '#ffffff',

    colorBorder: '#d0eaf8',

    boxShadow: '0 1px 3px rgba(10,174,239,0.08)',

    controlHeight: 36,

    controlHeightLG: 40,

    controlHeightSM: 28,

  },

  components: {

    Button: {

      borderRadius: 16,

      controlHeight: 36,

      fontWeight: 500,

    },

    Card: {

      borderRadius: 8,

      boxShadow: '0 1px 3px rgba(0,0,0,0.06)',

    },

    Input: {

      borderRadius: 8,

      controlHeight: 36,

    },

    Select: {

      borderRadius: 8,

      controlHeight: 36,

    },

    Table: {

      borderRadius: 8,

    },

    Menu: {

      itemHeight: 40,

      itemFontSize: 13,

      itemColor: '#495057',

    },

    Typography: {

      titleMarginBottom: 16,

    },

  },

};



function AppContent() {

  const { darkMode } = useTheme();

  const { favicon } = useSiteSettings();

  // All URL prefixes that render as a full-screen standalone landing page (no Navbar/Footer)

  // All URL prefixes that render as a full-screen standalone landing page (no Navbar/Footer)

  const STANDALONE_PREFIXES = [
    '/content/',
    '/lp/',
    '/landing-page/',
    '/audience-intelligence',
    '/audience/view/',
    '/audience-intelligence/view/',
    '/sitemap.xml'
  ];

  const dashboardRoutes = ['/dashboard', '/admin', '/user-dashboard'];

  // Auth pages (login/register) are accessed via new tab — hide navbar/footer for them

  const authRoutes = ['/login', '/register', '/forgot-password', '/reset-password'];

  const location = useLocation();

  const isAuthRoute = authRoutes.includes(location.pathname);

  const isStandaloneRoute = STANDALONE_PREFIXES.some(prefix =>

    location.pathname.startsWith(prefix)

  );

  const isDashboardRoute = dashboardRoutes.some(route => {

    if (route.includes(':')) {

      return location.pathname.startsWith(route.split(':')[0]);

    }

    return location.pathname === route || location.pathname.startsWith(route + '/');

  });



  // Apply website favicon from CMS settings

  useEffect(() => {

    if (favicon) {

      let link = document.querySelector("link[rel~='icon']");

      if (!link) {

        link = document.createElement('link');

        link.rel = 'icon';

        link.sizes = '64x64';

        document.head.appendChild(link);

      }

      link.href = favicon;

    }

  }, [favicon]);



  const [siteSeo, setSiteSeo] = useState(null);

  // Load SEO settings and apply route-specific title + meta description
  useEffect(() => {
    const loadSeoSettings = async () => {
      try {
        const response = await axios.get('/api/seo/settings');
        if (response.data) {
          setSiteSeo(response.data);
        }
      } catch (error) {
        console.error('Failed to load SEO settings:', error);
      }
    };

    loadSeoSettings();
  }, []);

  useEffect(() => {
    applyRouteMeta(location.pathname, location.search, siteSeo);
  }, [location.pathname, location.search, siteSeo]);

  // Track Google Analytics pageviews on SPA route changes
  useEffect(() => {
    if (typeof window.gtag === 'function') {
      window.gtag('config', 'G-YQQGJH8LT4', {
        page_path: location.pathname + location.search,
        page_location: window.location.href,
        page_title: document.title
      });
      window.gtag('event', 'page_view', {
        page_path: location.pathname + location.search,
        page_location: window.location.href,
        page_title: document.title
      });
    }
  }, [location.pathname, location.search]);



  return (

    <>

      <ScrollToTop />



      {/* Standalone pages — no Navbar/Footer — served at /content/:slug, /lp/:slug, /landing-page/:slug, /audience-intelligence, or shared audience links */}

      {isStandaloneRoute ? (

        <Suspense fallback={<RouteLoadingFallback />}>

          <Routes>

            <Route path="/content/:slug" element={<StandaloneLandingPage />} />

            <Route path="/lp/:slug" element={<StandaloneLandingPage />} />

            <Route path="/landing-page/:slug" element={<StandaloneLandingPage />} />

            <Route path="/audience-intelligence" element={<PrivateRoute><AudienceIntelligence /></PrivateRoute>} />

            <Route path="/audience/view/:token" element={<SharedAudienceView />} />

            <Route path="/audience-intelligence/view/:token" element={<SharedAudienceView />} />
            <Route path="/sitemap.xml" element={<SitemapXml />} />

          </Routes>

        </Suspense>

      ) : (

        <Layout className="app-layout" style={{ background: darkMode ? '#0f172a' : '#f8f9fa', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

          {!isAuthRoute && !isDashboardRoute && <Navbar />}

          <Content className="app-content" style={{

            minHeight: isAuthRoute || isDashboardRoute ? '100vh' : 'auto',

            background: isAuthRoute || isDashboardRoute ? 'transparent' : (darkMode ? '#0f172a' : '#f8f9fa'),

            flex: 1,

            display: 'flex',

            flexDirection: 'column',

            paddingTop: isAuthRoute || isDashboardRoute ? 0 : 61

          }}>

            <Suspense fallback={<RouteLoadingFallback />}>

              <Routes>

                {/* Public Routes */}

                <Route path="/" element={<Home />} />

                <Route path="/login" element={<Login />} />

                <Route path="/register" element={<Register />} />

                <Route path="/forgot-password" element={<ForgotPassword />} />

                {/* 3-segment canonical content detail routes */}
                <Route path="/article/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/blog/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route
                  path="/news/itech/wisestamp-enables-zoho-mail-integration-through-api-key-for-centralized-email-signature-management"
                  element={<Navigate to="/news/itech/wisestamp-launches-zoho-mail-integration-for-centrally-managed-email-signatures" replace />}
                />
                <Route path="/news/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/interview/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/webinar/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/event/:category/:slug" element={<EventDetailPage />} />
                <Route path="/ebook/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/whitepaper/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/report/:category/:slug" element={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />
                <Route path="/case-study/:category/:slug" element={<CaseStudyPage />} />

                {/* 2-segment singular routes: if slug is category -> CategoryList, else detail page */}
                <Route path="/article/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/blog/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/news/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/interview/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/webinar/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/event/:slug" element={<ContentOrCategoryDispatcher detailElement={<EventDetailPage />} />} />
                <Route path="/ebook/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/whitepaper/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/report/:slug" element={<ContentOrCategoryDispatcher detailElement={<div style={{ padding: '24px' }}><ArticleDetail /></div>} />} />
                <Route path="/case-study/:slug" element={<ContentOrCategoryDispatcher detailElement={<CaseStudyPage />} />} />

                {/* Top-level singular aliases redirect to plural listings */}
                <Route path="/article" element={<Navigate to="/articles" replace />} />
                <Route path="/blog" element={<Navigate to="/blogs" replace />} />
                <Route path="/interview" element={<Navigate to="/interviews" replace />} />
                <Route path="/webinar" element={<Navigate to="/webinars" replace />} />
                <Route path="/ebook" element={<Navigate to="/ebooks" replace />} />
                <Route path="/whitepaper" element={<Navigate to="/whitepapers" replace />} />
                <Route path="/report" element={<Navigate to="/reports" replace />} />

                {/* Authors Hub & Profile Routes */}
                <Route path="/authors" element={<AuthorsPage />} />
                <Route path="/authors/users" element={<AuthorsPage defaultType="user" />} />
                <Route path="/authors/admin" element={<AuthorsPage defaultType="admin" />} />
                <Route path="/author/:id" element={<AuthorProfilePage />} />
                <Route path="/author/:id/:slug" element={<AuthorProfilePage />} />
                <Route path="/authors/:id" element={<AuthorProfilePage />} />

                {/* Plural listing routes + Category-filtered plural routes */}
                <Route path="/articles" element={<CategoryList />} />
                <Route path="/articles/:category" element={<CategoryList />} />

                <Route path="/blogs" element={<CategoryList />} />
                <Route path="/blogs/:category" element={<CategoryList />} />

                <Route path="/news" element={<CategoryList />} />
                <Route path="/news/:category" element={<CategoryList />} />

                <Route path="/interviews" element={<CategoryList />} />
                <Route path="/interviews/:category" element={<CategoryList />} />

                <Route path="/webinars" element={<CategoryList />} />
                <Route path="/webinars/:category" element={<CategoryList />} />

                <Route path="/events" element={<CategoryList />} />
                <Route path="/event" element={<Navigate to="/events" replace />} />
                <Route path="/events/:slug" element={<ContentOrCategoryDispatcher detailElement={<EventDetailPage />} />} />

                <Route path="/ebooks" element={<CategoryList />} />
                <Route path="/ebooks/:category" element={<CategoryList />} />

                <Route path="/whitepapers" element={<CategoryList />} />
                <Route path="/whitepapers/:category" element={<CategoryList />} />

                <Route path="/reports" element={<CategoryList />} />
                <Route path="/reports/:category" element={<CategoryList />} />

                <Route path="/case-studies" element={<CategoryList />} />
                <Route path="/case-studies/:category" element={<CategoryList />} />
                <Route path="/case-study" element={<Navigate to="/case-studies" replace />} />

                {/* Direct category routes */}
                <Route path="/category/:slug" element={<CategoryList />} />
                <Route path="/industry/:slug" element={<CategoryList />} />
                <Route path="/industries/:slug" element={<CategoryList />} />

                {/* Informational & Utility Public Pages */}
                <Route path="/user-account-policy" element={<UserAccountPolicy />} />
                <Route path="/search" element={<div style={{ padding: '24px' }}><SearchResults /></div>} />
                <Route path="/newsletter" element={<div style={{ padding: '24px' }}><Newsletter /></div>} />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                <Route path="/subscriber-preferences" element={<SubscriberPreferences />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/contact-us" element={<Navigate to="/contact" replace />} />
                <Route path="/about" element={<About />} />

                {/* Landing pages listing + direct access */}

                <Route path="/landing-pages" element={<CategoryList />} />

                <Route path="/lp/:slug" element={<StandaloneLandingPage />} />

                <Route path="/landing-page/:slug" element={<StandaloneLandingPage />} />

                <Route path="/privacy-policy" element={<PrivacyPolicy />} />

                <Route path="/terms-of-use" element={<TermsOfUse />} />

                <Route path="/cookie-policy" element={<CookiePolicy />} />

                <Route path="/data-privacy-notice" element={<DataPrivacyNotice />} />

                <Route path="/data-requests" element={<DataRequests />} />

                <Route path="/do-not-sell" element={<DataRequests />} />

                <Route path="/disclaimer" element={<Disclaimer />} />

                <Route path="/accessibility" element={<AccessibilityStatement />} />

                <Route path="/acceptable-use" element={<AcceptableUsePolicy />} />

                <Route path="/security" element={<SecurityStatement />} />

                <Route path="/vendor-list" element={<VendorList />} />

                <Route path="/contact-privacy-officer" element={<ContactPrivacyOfficer />} />

                <Route path="/reset-password" element={<ResetPassword />} />

                <Route path="/audience" element={<Audience />} />

                <Route path="/audience-intelligence" element={<PrivateRoute><AudienceIntelligence /></PrivateRoute>} />

                <Route path="/audience/view/:token" element={<SharedAudienceView />} />
                <Route path="/sitemap.xml" element={<SitemapXml />} />



                {/* Dashboard — Admin gets DashboardLayout */}

                <Route path="/dashboard" element={

                  <PrivateRoute>

                    <AdminRoute>

                      <ErrorBoundary>

                        <DashboardLayout />

                      </ErrorBoundary>

                    </AdminRoute>

                  </PrivateRoute>

                }>

                  <Route path="analytics" element={<Analytics />} />

                  <Route path="content" element={<AdminContent />} />

                  <Route path="content/:id" element={<ContentDetail />} />

                  <Route path="article/:id" element={<ContentDetail />} />
                  <Route path="blog/:id" element={<ContentDetail />} />
                  <Route path="news/:id" element={<ContentDetail />} />
                  <Route path="interview/:id" element={<ContentDetail />} />
                  <Route path="webinar/:id" element={<ContentDetail />} />
                  <Route path="event/:id" element={<ContentDetail />} />
                  <Route path="ebook/:id" element={<ContentDetail />} />
                  <Route path="whitepaper/:id" element={<ContentDetail />} />
                  <Route path="report/:id" element={<ContentDetail />} />
                  <Route path="case-study/:id" element={<ContentDetail />} />
                  <Route path="landing-page/:id" element={<ContentDetail />} />
                  <Route path="guide/:id" element={<ContentDetail />} />

                  <Route path="pending-review" element={<ContentReview />} />

                  <Route path="content-review/:id" element={<ContentReviewDetail />} />
                  <Route path="review/:id" element={<ContentReviewDetail />} />

                  <Route path="drafts" element={

                    <AdminRoute fallback={<MyContent />}>

                      <ContentListing />

                    </AdminRoute>

                  } />

                  <Route path="media-library" element={<MediaLibrary />} />

                  <Route path="create-post" element={<CreateContent />} />
                  <Route path="create-post/:id" element={<CreateContent />} />
                  <Route path="edit/:id" element={<CreateContent />} />

                  <Route path="tags" element={<Tags />} />


                  <Route path="uploads" element={<Uploads />} />

                  <Route path="categories" element={<Categories />} />

                  <Route path="forms" element={<Forms />} />

                  <Route path="seo" element={<SEO />} />

                  <Route path="users" element={<UserManagement />} />

                  <Route path="roles" element={<Roles />} />

                  <Route path="permissions" element={<Permissions />} />

                  <Route path="audit-logs" element={<AuditLogs />} />

                  {/* <Route path="integrations" element={<Integrations />} /> */}

                  <Route path="sessions" element={<SessionManagement />} />

                  <Route path="profile" element={<UserProfile />} />

                  <Route path="settings" element={<Settings />} />

                  <Route path="email-templates" element={<EmailTemplates />} />

                  <Route path="submissions" element={<AdminSubmissions />} />

                  <Route path="events" element={<AdminEvents />} />

                  <Route path="audience" element={<AdminAudienceDashboard />} />

                  <Route index element={<DashboardHome />} />

                  <Route path="overview" element={<DashboardHome />} />

                  <Route path="my-content" element={<MyContent />} />

                  <Route path="my-submissions" element={<UserSubmissions />} />

                  <Route path="scheduled" element={<MyContent />} />

                </Route>



                {/* User Dashboard — Regular users get UserDashboardLayout with sidebar+header */}

                <Route path="/user-dashboard" element={

                  <PrivateRoute>

                    <ErrorBoundary>

                      <UserDashboardLayout />

                    </ErrorBoundary>

                  </PrivateRoute>

                }>

                  <Route index element={<Dashboard />} />

                  <Route path="my-content" element={<MyContent />} />

                  <Route path="my-submissions" element={<UserSubmissions />} />

                  <Route path="create-post" element={<CreateContent />} />
                  <Route path="create-post/:id" element={<CreateContent />} />

                  <Route path="media-library" element={<MediaLibrary />} />

                  <Route path="drafts" element={<ContentListing />} />

                  <Route path="analytics" element={<ContentAnalytics />} />

                  <Route path="profile" element={<UserProfile />} />

                  <Route path="scheduled" element={<MyContent />} />

                </Route>



                {/* Legacy /admin/* routes — Seamlessly redirect to canonical /dashboard/* */}
                <Route path="/admin" element={
                  <PrivateRoute>
                    <AdminRoute>
                      <AdminRedirect />
                    </AdminRoute>
                  </PrivateRoute>
                } />

                <Route path="/admin/*" element={
                  <PrivateRoute>
                    <AdminRoute>
                      <AdminRedirect />
                    </AdminRoute>
                  </PrivateRoute>
                } />



                {/* Legacy routes - redirect to user-dashboard */}

                <Route path="/create-content" element={<Navigate to="/user-dashboard/create-post" replace />} />

                <Route path="/my-content" element={<Navigate to="/user-dashboard/my-content" replace />} />

                <Route path="/my-submissions" element={<Navigate to="/user-dashboard/my-submissions" replace />} />

                <Route path="/edit-content/:id" element={

                  <PrivateRoute>

                    <CreateContent />

                  </PrivateRoute>

                } />

                <Route path="/preview/:type/:id" element={

                  <PrivateRoute>

                    <ArticlePreview />

                  </PrivateRoute>

                } />



                {/* Legacy root slugs fallback for older indexed URLs */}
                <Route path="/:slug" element={<LegacySlugRedirect />} />

                {/* 404 catch-all */}

                <Route path="*" element={<NotFound />} />

              </Routes>

            </Suspense>

          </Content>

          {!isAuthRoute && !isDashboardRoute && <Footer />}

          <CookieBanner />

        </Layout>

      )}

    </>

  );

}



function App() {

  return (

    <ConfigProvider theme={theme}>

      <AuthProvider>

        <ThemeProvider>

          <SiteSettingsProvider>

            <FeedbackModalProvider>

              <CookieProvider>

                <TrackingProvider>

                  <ChatProvider>

                    <AntApp>

                      <AppContent />

                      <Suspense fallback={null}>
                        <ChatWidget />
                      </Suspense>

                    </AntApp>

                  </ChatProvider>

                </TrackingProvider>

              </CookieProvider>

            </FeedbackModalProvider>

          </SiteSettingsProvider>

        </ThemeProvider>

      </AuthProvider>

    </ConfigProvider>

  );

}



export default App;

