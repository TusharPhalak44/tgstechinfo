const express = require('express');
const router = express.Router();
const { pool } = require('../config/database');

const CONTENT_TYPE_ROUTE_MAP = {
    articles: 'article',
    article: 'article',
    blogs: 'blog',
    blog: 'blog',
    news: 'news',
    webinars: 'webinar',
    webinar: 'webinar',
    events: 'event',
    event: 'event',
    whitepapers: 'whitepaper',
    whitepaper: 'whitepaper',
    'white-paper': 'whitepaper',
    ebooks: 'ebook',
    ebook: 'ebook',
    interviews: 'interview',
    interview: 'interview',
    reports: 'report',
    report: 'report',
    'case-study': 'case-study',
    'case study': 'case-study',
    'case-studies': 'case-study',
    casestudy: 'case-study',
    'landing-page': 'article',
    'landing page': 'article'
};

const CONTENT_TYPE_ID_MAP = {
    1: 'news',
    2: 'article',
    3: 'blog',
    4: 'webinar',
    5: 'event',
    6: 'interview',
    7: 'ebook',
    8: 'article',
    9: 'report',
    10: 'whitepaper',
    11: 'case-study'
};

function slugify(value) {
    if (!value) return '';
    return String(value)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function escapeXml(unsafe) {
    if (unsafe === null || unsafe === undefined) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function stripHtml(html) {
    if (!html) return '';
    return String(html)
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getSiteBaseUrl() {
    const raw = (process.env.SITE_URL || 'https://tgstechinfo.com').trim();
    if (/localhost|127\.0\.0\.1/i.test(raw)) {
        return 'https://tgstechinfo.com';
    }
    return raw.replace(/\/+$/, '');
}

function resolveCanonicalItemUrl(baseUrl, item) {
    const slug = (item.slug || '').trim();
    if (!slug) return baseUrl;

    const rawUrl = typeof item.redirect_url === 'string' ? item.redirect_url.trim() : '';
    let parsedLayout = null;
    if (item.builder_layout) {
        try {
            parsedLayout = typeof item.builder_layout === 'string' ? JSON.parse(item.builder_layout) : item.builder_layout;
        } catch (_) {}
    }

    const isFileLanding = Boolean(
        (Array.isArray(parsedLayout) && (parsedLayout.includes('file-landing') || parsedLayout[0] === 'file-landing')) ||
        (typeof item.builder_layout === 'string' && item.builder_layout.includes('file-landing')) ||
        (rawUrl && rawUrl.includes('/lp/'))
    );
    if (isFileLanding) {
        const targetSlug = slug || rawUrl.replace(/^\/lp\//, '');
        return `${baseUrl}/lp/${encodeURIComponent(targetSlug)}`;
    }

    const isHtmlBuilder = Array.isArray(parsedLayout) && parsedLayout[0] === 'html';
    const isLandingType = ['landing-page', 'landing page'].includes(String(item.content_type_slug || item.content_type_name || '').toLowerCase().trim());
    if (isHtmlBuilder || isLandingType) {
        return `${baseUrl}/content/${encodeURIComponent(slug)}`;
    }

    let type = CONTENT_TYPE_ROUTE_MAP[String(item.content_type_slug || '').toLowerCase().trim()]
        || CONTENT_TYPE_ROUTE_MAP[String(item.content_type_name || '').toLowerCase().trim()]
        || CONTENT_TYPE_ID_MAP[item.content_type_id]
        || 'article';

    if (type === 'event' || item.content_type_id === 5) {
        return `${baseUrl}/events/${encodeURIComponent(slug)}`;
    }

    const catSlug = slugify(item.category_slug || item.category_name || '');
    if (catSlug) {
        return `${baseUrl}/${type}/${encodeURIComponent(catSlug)}/${encodeURIComponent(slug)}`;
    }
    return `${baseUrl}/${type}/${encodeURIComponent(slug)}`;
}

function resolveAbsoluteImageUrl(baseUrl, imagePath) {
    if (!imagePath || typeof imagePath !== 'string') return '';
    const trimmed = imagePath.trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) {
        if (/localhost|127\.0\.0\.1/i.test(trimmed)) {
            return trimmed.replace(/^https?:\/\/[^/]+/i, baseUrl);
        }
        return trimmed;
    }
    if (trimmed.startsWith('/')) return `${baseUrl}${trimmed}`;
    return `${baseUrl}/uploads/${trimmed}`;
}

function inferImageMime(url) {
    const lower = String(url || '').toLowerCase().split('?')[0];
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.webp')) return 'image/webp';
    if (lower.endsWith('.gif')) return 'image/gif';
    return 'image/jpeg';
}

function buildRssXml({ title, description, selfUrl, siteUrl, items }) {
    const lastBuildDate = items.length > 0
        ? new Date(items[0].sortDate).toUTCString()
        : new Date().toUTCString();

    const itemsXml = items.map((item) => {
        const link = resolveCanonicalItemUrl(siteUrl, item);
        const rawSummary = stripHtml(item.short_description || item.content || '');
        const summary = rawSummary.length > 360 ? `${rawSummary.slice(0, 357).trim()}...` : rawSummary;
        const pubDate = new Date(item.sortDate).toUTCString();
        const imageUrl = resolveAbsoluteImageUrl(siteUrl, item.banner_image);
        const enclosureXml = imageUrl
            ? `\n      <enclosure url="${escapeXml(imageUrl)}" length="0" type="${inferImageMime(imageUrl)}" />`
            : '';
        const categoryXml = item.category_name
            ? `\n      <category>${escapeXml(item.category_name)}</category>`
            : '';
        const typeLabel = item.content_type_name ? `[${item.content_type_name}] ` : '';

        return `    <item>
      <title>${escapeXml(`${typeLabel}${item.title}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(summary || `Read ${item.title} on TGS Tech Info.`)}</description>${categoryXml}${enclosureXml}
    </item>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(description)}</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <ttl>60</ttl>
${itemsXml}
  </channel>
</rss>`;
}

async function fetchPublishedItems({ categoryId = null, limit = 25 } = {}) {
    const params = [];
    let categoryFilter = '';
    if (categoryId) {
        categoryFilter = 'AND c.category_id = ?';
        params.push(categoryId);
    }
    params.push(limit);

    const [rows] = await pool.query(
        `SELECT c.id, c.title, c.slug, c.short_description, c.banner_image,
                c.builder_layout, c.redirect_url, c.content_type_id, c.category_id,
                c.published_date, c.created_at,
                ct.name AS content_type_name, ct.slug AS content_type_slug,
                cat.name AS category_name, cat.slug AS category_slug, cat.type AS category_type
         FROM contents c
         LEFT JOIN content_types ct ON c.content_type_id = ct.id
         LEFT JOIN categories cat ON c.category_id = cat.id
         WHERE LOWER(c.status) = 'published'
           AND (c.is_visible_on_site = 1 OR c.is_visible_on_site IS NULL)
           AND c.slug IS NOT NULL AND TRIM(c.slug) != ''
           ${categoryFilter}
         ORDER BY COALESCE(c.published_date, c.created_at) DESC
         LIMIT ?`,
        params
    );

    return rows.map((row) => ({
        ...row,
        sortDate: row.published_date || row.created_at || new Date()
    }));
}

async function sendAllFeed(req, res) {
    try {
        const siteUrl = getSiteBaseUrl();
        const items = await fetchPublishedItems({ limit: 25 });
        const selfUrl = `${siteUrl}/api/public/rss.xml`;
        const xml = buildRssXml({
            title: 'TGS Tech Info – Latest Enterprise Technology Intelligence',
            description: 'Daily updates across blogs, news, case studies, whitepapers, eBooks, and webinars from TGS Tech Info.',
            selfUrl,
            siteUrl,
            items
        });
        res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.status(200).send(xml);
    } catch (err) {
        console.error('[RSS] Error generating main RSS feed:', err.message);
        return res.status(500).send('Unable to generate RSS feed.');
    }
}

async function sendCategoryFeed(req, res) {
    try {
        const rawParam = String(req.params.slug || '').replace(/\.xml$/i, '').trim();
        const requestedSlug = slugify(rawParam);
        if (!requestedSlug) {
            return res.status(400).send('Category slug is required.');
        }

        const [cats] = await pool.query('SELECT id, name, slug, type FROM categories');
        const matched = cats.find((cat) =>
            slugify(cat.slug) === requestedSlug ||
            slugify(cat.name) === requestedSlug ||
            String(cat.slug || '').toLowerCase().trim() === rawParam.toLowerCase()
        );

        if (!matched) {
            return res.status(404).send(`Category feed not found for "${rawParam}".`);
        }

        const siteUrl = getSiteBaseUrl();
        const items = await fetchPublishedItems({ categoryId: matched.id, limit: 25 });
        const selfUrl = `${siteUrl}/api/public/rss/category/${encodeURIComponent(requestedSlug)}.xml`;
        const xml = buildRssXml({
            title: `TGS Tech Info – ${matched.name} Updates`,
            description: `Latest ${matched.name} articles, blogs, news, case studies, and research from TGS Tech Info.`,
            selfUrl,
            siteUrl,
            items
        });

        res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=300');
        return res.status(200).send(xml);
    } catch (err) {
        console.error('[RSS] Error generating category RSS feed:', err.message);
        return res.status(500).send('Unable to generate category RSS feed.');
    }
}

// List all available category RSS feed URLs (helpful for admins & verification)
router.get('/feeds', async (req, res) => {
    try {
        const siteUrl = getSiteBaseUrl();
        const [cats] = await pool.query('SELECT id, name, slug, type FROM categories ORDER BY type, name');
        return res.json({
            all_feed: `${siteUrl}/api/public/rss.xml`,
            categories: cats.map((cat) => ({
                id: cat.id,
                name: cat.name,
                type: cat.type || 'general',
                slug: slugify(cat.slug || cat.name),
                feed_url: `${siteUrl}/api/public/rss/category/${slugify(cat.slug || cat.name)}.xml`
            }))
        });
    } catch (err) {
        return res.status(500).json({ message: err.message });
    }
});

// Mount under both direct and /category/:slug.xml paths
router.get('/', sendAllFeed);
router.get('/rss.xml', sendAllFeed);
router.get('/category/:slug', sendCategoryFeed);

module.exports = {
    router,
    sendAllFeed,
    sendCategoryFeed,
    slugify
};
