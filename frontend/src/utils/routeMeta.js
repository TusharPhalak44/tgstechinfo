const BRAND_NAME = 'TGS Tech Info';

const STATIC_ROUTE_META = {
  '/': {
    title: 'TGS Tech Info - Enterprise Technology Insights, Research & Solutions',
    description: 'Explore enterprise technology articles, whitepapers, webinars, events, case studies, and industry intelligence on TGS Tech Info.',
  },
  '/about': {
    title: `About Us | ${BRAND_NAME}`,
    description: 'Learn about TGS Tech Info, our mission, editorial standards, and global B2B technology publishing community.',
  },
  '/contact': {
    title: `Contact Us | ${BRAND_NAME}`,
    description: 'Get in touch with TGS Tech Info for editorial inquiries, partnerships, media requests, and support.',
  },
  '/audience': {
    title: `Audience Insights | ${BRAND_NAME}`,
    description: 'Explore TGS Tech Info global B2B audience demographics, industry reach, and regional engagement.',
  },
  '/audience-intelligence': {
    title: `Live Audience Intelligence | ${BRAND_NAME}`,
    description: 'Interactive B2B audience sizing and demographic intelligence across regions, industries, and job functions.',
  },
  '/authors': {
    title: `Authors & Contributors | ${BRAND_NAME}`,
    description: 'Meet the verified technology authors, industry analysts, and contributors publishing on TGS Tech Info.',
  },
  '/authors/users': {
    title: `Community Contributors | ${BRAND_NAME}`,
    description: 'Browse verified community authors and technology contributors on TGS Tech Info.',
  },
  '/authors/admin': {
    title: `Editorial Team | ${BRAND_NAME}`,
    description: 'Explore articles and research authored by the TGS Tech Info editorial team.',
  },
  '/newsletter': {
    title: `Newsletter Subscription | ${BRAND_NAME}`,
    description: 'Subscribe to TGS Tech Info newsletters for curated enterprise technology news, research, and events.',
  },
  '/unsubscribe': {
    title: `Unsubscribe | ${BRAND_NAME}`,
    description: 'Manage or unsubscribe from TGS Tech Info email communications.',
  },
  '/subscriber-preferences': {
    title: `Subscriber Preferences | ${BRAND_NAME}`,
    description: 'Customize your TGS Tech Info newsletter topics and email delivery preferences.',
  },
  '/login': {
    title: `Sign In | ${BRAND_NAME}`,
    description: 'Sign in to your TGS Tech Info account to manage your content, submissions, and analytics.',
  },
  '/register': {
    title: `Create Account | ${BRAND_NAME}`,
    description: 'Register for a free TGS Tech Info contributor account to publish articles, whitepapers, and insights.',
  },
  '/forgot-password': {
    title: `Forgot Password | ${BRAND_NAME}`,
    description: 'Reset your TGS Tech Info account password securely.',
  },
  '/reset-password': {
    title: `Reset Password | ${BRAND_NAME}`,
    description: 'Set a new password for your TGS Tech Info account.',
  },
  '/privacy-policy': {
    title: `Privacy Policy | ${BRAND_NAME}`,
    description: 'Read the TGS Tech Info Privacy Policy detailing how we collect, use, and protect your personal data.',
  },
  '/terms-of-use': {
    title: `Terms of Use | ${BRAND_NAME}`,
    description: 'Review the TGS Tech Info Terms of Use governing access to our website and publishing platform.',
  },
  '/cookie-policy': {
    title: `Cookie Policy | ${BRAND_NAME}`,
    description: 'Learn how TGS Tech Info uses cookies and similar technologies, and how to manage your preferences.',
  },
  '/data-privacy-notice': {
    title: `Data Privacy Notice | ${BRAND_NAME}`,
    description: 'Review our Data Privacy Notice covering GDPR, CCPA, and international data protection rights.',
  },
  '/data-requests': {
    title: `Data Subject Access Requests (DSAR) | ${BRAND_NAME}`,
    description: 'Submit a data access, correction, or deletion request to TGS Tech Info.',
  },
  '/do-not-sell': {
    title: `Do Not Sell or Share My Personal Information | ${BRAND_NAME}`,
    description: 'Exercise your CCPA/CPRA opt-out rights on TGS Tech Info.',
  },
  '/disclaimer': {
    title: `Disclaimer | ${BRAND_NAME}`,
    description: 'Read the editorial and legal disclaimer for content published on TGS Tech Info.',
  },
  '/accessibility': {
    title: `Accessibility Statement | ${BRAND_NAME}`,
    description: 'Read TGS Tech Info’s commitment to digital accessibility and WCAG compliance.',
  },
  '/acceptable-use': {
    title: `Acceptable Use Policy | ${BRAND_NAME}`,
    description: 'Review the Acceptable Use Policy for contributors and users of TGS Tech Info.',
  },
  '/security': {
    title: `Security Statement | ${BRAND_NAME}`,
    description: 'Learn about TGS Tech Info’s technical and organizational security practices.',
  },
  '/vendor-list': {
    title: `Vendor & Subprocessor List | ${BRAND_NAME}`,
    description: 'View the third-party service providers and subprocessors used by TGS Tech Info.',
  },
  '/contact-privacy-officer': {
    title: `Contact Privacy Officer | ${BRAND_NAME}`,
    description: 'Contact the TGS Tech Info Data Protection & Privacy Officer directly.',
  },
  '/user-account-policy': {
    title: `User Account Policy | ${BRAND_NAME}`,
    description: 'Review the TGS Tech Info User Account Policy for contributors and readers.',
  },
};

const LISTING_LABELS = {
  articles: 'Articles',
  blogs: 'Blogs',
  news: 'Technology News',
  interviews: 'Executive Interviews',
  webinars: 'Webinars',
  events: 'Events',
  ebooks: 'eBooks',
  whitepapers: 'Whitepapers',
  reports: 'Research Reports',
  'case-studies': 'Case Studies',
  'landing-pages': 'Featured Resources',
};

const formatSlugLabel = (slug) =>
  decodeURIComponent(String(slug || ''))
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const getRouteMeta = (pathname, search = '', siteSeo = null) => {
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (cleanPath === '/' && siteSeo) {
    return {
      title: siteSeo.siteTitle || STATIC_ROUTE_META['/'].title,
      description: siteSeo.metaDescription || STATIC_ROUTE_META['/'].description,
    };
  }

  if (STATIC_ROUTE_META[cleanPath]) {
    return STATIC_ROUTE_META[cleanPath];
  }

  if (cleanPath === '/search') {
    const q = new URLSearchParams(search).get('q')?.trim();
    return {
      title: q ? `Search: ${q} | ${BRAND_NAME}` : `Search | ${BRAND_NAME}`,
      description: q
        ? `Search results for "${q}" across articles, whitepapers, webinars, and authors on ${BRAND_NAME}.`
        : `Search enterprise technology articles, whitepapers, webinars, and authors on ${BRAND_NAME}.`,
    };
  }

  const segments = cleanPath.split('/').filter(Boolean);

  if (segments.length >= 1 && LISTING_LABELS[segments[0]]) {
    const label = LISTING_LABELS[segments[0]];
    if (segments[1]) {
      const cat = formatSlugLabel(segments[1]);
      return {
        title: `${cat} ${label} | ${BRAND_NAME}`,
        description: `Browse the latest ${cat} ${label.toLowerCase()} and enterprise insights on ${BRAND_NAME}.`,
      };
    }
    return {
      title: `${label} | ${BRAND_NAME}`,
      description: `Explore the latest enterprise ${label.toLowerCase()} and expert insights on ${BRAND_NAME}.`,
    };
  }

  if ((segments[0] === 'category' || segments[0] === 'industry' || segments[0] === 'industries') && segments[1]) {
    const cat = formatSlugLabel(segments[1]);
    return {
      title: `${cat} Insights & Resources | ${BRAND_NAME}`,
      description: `Discover articles, whitepapers, webinars, and news in ${cat} on ${BRAND_NAME}.`,
    };
  }

  if ((segments[0] === 'author' || segments[0] === 'authors') && segments[1]) {
    return {
      title: `Author Profile | ${BRAND_NAME}`,
      description: `Read published articles, research, and insights by this contributor on ${BRAND_NAME}.`,
    };
  }

  if (segments[0] === 'dashboard') {
    return {
      title: `Admin Dashboard | ${BRAND_NAME}`,
      description: `TGS Tech Info administration and content management portal.`,
    };
  }

  if (segments[0] === 'user-dashboard') {
    return {
      title: `Contributor Dashboard | ${BRAND_NAME}`,
      description: `Manage your published stories, drafts, leads, and analytics on ${BRAND_NAME}.`,
    };
  }

  if (segments.length >= 2) {
    const topic = formatSlugLabel(segments[segments.length - 1]);
    if (topic) {
      return {
        title: `${topic} | ${BRAND_NAME}`,
        description: `Read "${topic}" and related enterprise technology insights on ${BRAND_NAME}.`,
      };
    }
  }

  return {
    title: `${BRAND_NAME} - Enterprise Technology Insights`,
    description: `Explore enterprise technology articles, research, webinars, and industry intelligence on ${BRAND_NAME}.`,
  };
};

export const applyRouteMeta = (pathname, search = '', siteSeo = null) => {
  const { title, description } = getRouteMeta(pathname, search, siteSeo);
  document.title = title;

  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.setAttribute('name', 'description');
    document.head.appendChild(metaDesc);
  }
  metaDesc.setAttribute('content', description);

  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  const canonicalUrl = `${window.location.origin}${cleanPath}`;
  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);
};
