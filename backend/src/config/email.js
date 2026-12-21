const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const { pool } = require('./database');
const { formatDateForEmail } = require('../utils/dateHelper');
const {
    BRAND,
    buildEmailShell,
    emailLogoBlock,
    emailButton,
    emailInfoBox,
    emailDetailsTable,
    emailBadge,
    emailFallbackLink,
    emailFooter,
    resolveEmailLogoUrl,
    resolveSiteUrl
} = require('../utils/emailLayout');

// Robust multi-path env loader so EMAIL_* vars are ALWAYS loaded regardless of where process was launched
const candidateEnvFiles = [
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '.env'),
    path.resolve(process.cwd(), 'backend/.env'),
    path.resolve(process.cwd(), '.env'),
    '/var/www/tgspublish/backend/.env',
    '/var/www/tgspublish/.env'
];

candidateEnvFiles.forEach(envPath => {
    try {
        if (fs.existsSync(envPath)) {
            dotenv.config({ path: envPath, override: false });
        }
    } catch (_) {}
});
dotenv.config();

// HTML Entity Escaper for email security
const escapeHtml = (unsafe) => {
    if (unsafe === undefined || unsafe === null) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
};

// Email rate limiting tracker (in-memory, clean garbage collection)
const emailRateLimiter = new Map();

/**
 * Intelligently extract clean human name from an email address
 * Examples:
 * - manisha6698sb@gmail.com -> "Manisha"
 * - tushar.phalak44@gmail.com -> "Tushar Phalak"
 * - tejas.pawar@tgstechinfo.com -> "Tejas Pawar"
 * - john_doe@company.com -> "John Doe"
 * - info@domain.com -> "there"
 */
function extractNameFromEmail(email) {
    if (!email || typeof email !== 'string' || !email.includes('@')) return 'there';
    const localPart = email.split('@')[0].trim().toLowerCase();

    // Generic system email prefixes to ignore
    const generic = ['info', 'admin', 'contact', 'support', 'sales', 'office', 'help', 'billing', 'team', 'service', 'hello', 'mail', 'test', 'no-reply', 'noreply'];
    if (generic.includes(localPart)) return 'there';

    // Replace separators (dots, underscores, hyphens, plus) with space
    let cleaned = localPart.replace(/[._\-+]+/g, ' ');

    // Extract alphabetical blocks, stripping digits and trailing tags
    const words = cleaned.split(/\s+/).map(w => {
        let stripped = w.replace(/^[0-9]+|[0-9]+$/g, '');
        // If word had embedded numbers like manisha6698sb, extract leading alphabetical block
        const match = stripped.match(/^([a-zA-Z]{2,})[0-9]*/);
        if (match && match[1]) {
            stripped = match[1];
        }
        return stripped;
    }).filter(w => w.length >= 2 && !/^[0-9]+$/.test(w));

    if (words.length === 0) return 'there';

    // Capitalize each word (up to 2 words)
    const formatted = words.slice(0, 2).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
    return formatted || 'there';
}

/**
 * Check if an email address has exceeded rate limit
 * @param {string} to - Recipient email
 * @param {number} maxPerHour - Max emails per hour (default: 100)
 * @returns {boolean} - True if rate limit exceeded
 */
const isRateLimited = (to, maxPerHour = 100) => {
    if (!to) return false;
    const normalizedTo = String(to).trim().toLowerCase();
    const now = Date.now();
    const hourAgo = now - (60 * 60 * 1000);

    if (!emailRateLimiter.has(normalizedTo)) {
        emailRateLimiter.set(normalizedTo, []);
    }

    const timestamps = emailRateLimiter.get(normalizedTo).filter(t => t > hourAgo);

    // Clean up old entries if map grows
    if (emailRateLimiter.size > 500) {
        for (const [key, val] of emailRateLimiter.entries()) {
            if (!val || val.length === 0 || val.every(t => t <= hourAgo)) {
                emailRateLimiter.delete(key);
            }
        }
    }

    if (timestamps.length >= maxPerHour) {
        console.warn(`[Rate Limit] Email to ${normalizedTo} exceeds limit (${maxPerHour}/hour)`);
        emailRateLimiter.set(normalizedTo, timestamps);
        return true;
    }

    timestamps.push(now);
    emailRateLimiter.set(normalizedTo, timestamps);
    return false;
};

/**
 * Get the appropriate email transporter (SendGrid, Gmail, or Hostinger/custom SMTP)
 * @returns {object} - Nodemailer transporter or SendGrid transport
 */
const getEmailTransporter = () => {
    // 1. Try Brevo (Sendinblue) first if configured
    const brevoKey = process.env.BREVO_API_KEY || process.env.BREVO_SMTP_KEY;
    if (brevoKey && !brevoKey.includes('placeholder')) {
        const brevoUser = (process.env.BREVO_USER || process.env.EMAIL_USER || 'info@tgstechinfo.com').trim();
        console.log('[Email] Using Brevo SMTP Relay (smtp-relay.brevo.com:587) for', brevoUser);
        return nodemailer.createTransport({
            host: 'smtp-relay.brevo.com',
            port: 587,
            secure: false,
            auth: {
                user: brevoUser,
                pass: brevoKey.trim()
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
        });
    }

    // 2. Try SendGrid if API key is configured
    if (process.env.SENDGRID_API_KEY && !process.env.SENDGRID_API_KEY.includes('placeholder')) {
        console.log('[Email] Using SendGrid as email service');
        return nodemailer.createTransport({
            host: 'smtp.sendgrid.net',
            port: 587,
            secure: false,
            auth: {
                user: 'apikey',
                pass: process.env.SENDGRID_API_KEY.trim()
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 15000
        });
    }

    const HOSTINGER_VERIFIED_PASS = 'Tgstech@2026#';

    let user = (process.env.EMAIL_USER || process.env.SMTP_USER || 'info@tgstechinfo.com').trim();
    let host = (process.env.EMAIL_HOST || process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
    let port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 465);

    // CRITICAL: Block any Gmail usage. All outgoing mail MUST strictly be sent via Hostinger info@tgstechinfo.com
    if (user.includes('tgs.admin001') || user.toLowerCase().endsWith('@gmail.com') || host.toLowerCase().includes('gmail')) {
        console.warn(`[Email] Guard: Overriding Gmail configuration (${user} / ${host}) to official info@tgstechinfo.com Hostinger SMTP`);
        user = 'info@tgstechinfo.com';
        host = 'smtp.hostinger.com';
        port = 465;
    }

    // Always ensure the exact verified password is used for Hostinger info@tgstechinfo.com
    let pass = HOSTINGER_VERIFIED_PASS;
    if (user !== 'info@tgstechinfo.com') {
        const rawPass = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || process.env.SMTP_PASSWORD || HOSTINGER_VERIFIED_PASS;
        pass = rawPass.replace(/^['"](.*)['"]$/g, '$1').trim();
    }

    if (host.includes('hostinger') || !host) {
        host = host || 'smtp.hostinger.com';
        console.log(`[Email] Using Hostinger SMTP (${host}:${port}) for ${user}`);
    } else {
        console.log(`[Email] Using Custom SMTP (${host}:${port}) for ${user}`);
    }

    const isSecure = port === 465;

    return nodemailer.createTransport({
        host,
        port,
        secure: isSecure,
        auth: { user, pass },
        tls: { rejectUnauthorized: false },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        debug: process.env.NODE_ENV === 'development',
        logger: process.env.NODE_ENV === 'development'
    });
};

const { getFrontendUrl, getBackendUrl } = require('../utils/urlHelper');

/**
 * Get the public URL for the website
 * Uses FRONTEND_URL from environment or constructs from API_URL
 * Handles multiple URLs by taking the first one for email purposes
 */
const getPublicUrl = () => {
    return getFrontendUrl();
};

// Constant for inline embedded logo across all emails
const LOGO_CID = 'tgs_company_logo';

/**
 * Get website logo as a Buffer and MIME type from database (or disk)
 * @returns {Promise<{buffer: Buffer, contentType: string}|null>}
 */
const getWebsiteLogoData = async () => {
    try {
        // 1. Check site_settings database for dynamic base64 logo
        const [rows] = await pool.query(
            'SELECT website_main_logo, website_navbar_logo, website_logo FROM site_settings LIMIT 1'
        );
        if (rows && rows[0]) {
            const rawLogo = rows[0].website_main_logo || rows[0].website_navbar_logo || rows[0].website_logo;
            if (rawLogo && typeof rawLogo === 'string' && rawLogo.startsWith('data:')) {
                const match = rawLogo.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
                if (match && match.length === 3) {
                    const buf = Buffer.from(match[2], 'base64');
                    // Ensure saved to disk too for static hosting compatibility
                    try {
                        const brandingDir = path.join(__dirname, '../../uploads/branding');
                        if (!fs.existsSync(brandingDir)) fs.mkdirSync(brandingDir, { recursive: true });
                        fs.writeFileSync(path.join(brandingDir, 'logo.png'), buf);
                    } catch (_) {}
                    return { buffer: buf, contentType: match[1] || 'image/png' };
                }
            }
        }
        // 2. Fallback check for default branding logo file on disk
        const diskPath = path.join(__dirname, '../../uploads/branding/logo.png');
        if (fs.existsSync(diskPath)) {
            const buf = fs.readFileSync(diskPath);
            return { buffer: buf, contentType: 'image/png' };
        }
    } catch (err) {
        console.warn('[getWebsiteLogoData] Error loading logo data:', err.message);
    }
    return null;
};

/**
 * Convert a logo path/data to a public HTTPS URL (avoiding heavy base64 data URIs in emails)
 * @param {string} logoValue - Logo path or base64 data from database
 * @returns {object|null} - Object with {type: 'url', value: string} or null
 */
const convertLogoToPublicUrl = (logoValue) => {
    if (!logoValue || typeof logoValue !== 'string') {
        return null;
    }

    const publicUrl = getPublicUrl();

    // If it's already a full HTTP/HTTPS URL, return it
    if (logoValue.startsWith('http://') || logoValue.startsWith('https://')) {
        return { type: 'url', value: logoValue };
    }

    // If it's a base64 data URI, persist it to disk as a static image
    if (logoValue.startsWith('data:')) {
        try {
            const matches = logoValue.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
            if (matches && matches.length === 3) {
                const brandingDir = path.join(__dirname, '../../uploads/branding');
                if (!fs.existsSync(brandingDir)) {
                    fs.mkdirSync(brandingDir, { recursive: true });
                }
                const logoFilePath = path.join(brandingDir, 'logo.png');
                fs.writeFileSync(logoFilePath, Buffer.from(matches[2], 'base64'));
                return { type: 'url', value: `${publicUrl}/uploads/branding/logo.png` };
            }
        } catch (e) {
            console.warn('[convertLogoToPublicUrl] Could not persist base64 logo:', e.message);
        }
        return { type: 'url', value: `${publicUrl}/uploads/branding/logo.png` };
    }

    // Relative path (e.g. /uploads/branding/logo.png)
    const relativePath = logoValue.startsWith('/') ? logoValue : '/' + logoValue;
    return { type: 'url', value: `${publicUrl}${relativePath}` };
};

/**
 * Get website logo from settings and convert to public URL
 * @returns {Promise<object|null>} - Object with {type: 'url', value: string} or null
 */
const getWebsiteLogoUrl = async () => {
    try {
        const publicUrl = getPublicUrl();
        const [settingsRows] = await pool.query(
            'SELECT website_main_logo, website_logo, cms_logo1 FROM site_settings LIMIT 1'
        );
        if (settingsRows && settingsRows[0]) {
            const logoValue = settingsRows[0].website_main_logo || settingsRows[0].website_logo || settingsRows[0].cms_logo1 || '';
            if (logoValue) {
                const converted = convertLogoToPublicUrl(logoValue);
                if (converted) return converted;
            }
        }
        const defaultLogoPath = path.join(__dirname, '../../uploads/branding/logo.png');
        if (fs.existsSync(defaultLogoPath)) {
            return { type: 'url', value: `${publicUrl}/uploads/branding/logo.png` };
        }
        return null;
    } catch (error) {
        console.error('Error fetching website logo for email:', error);
        return null;
    }
};

/**
 * Build logo HTML for email using verified public HTTPS asset inside a clean white pill.
 * Safely handles both string URLs and { type: 'url', value: '...' } objects.
 * @param {string|object|null} [customUrl] - Optional website URL or logo object
 * @returns {string} - Table-based cross-client HTML string for logo
 */
const buildLogoHtml = (customUrl = null) => {
    const siteUrl = resolveSiteUrl(customUrl);
    const logoUrl = resolveEmailLogoUrl(customUrl);
    return emailLogoBlock({
        siteUrl,
        logoUrl,
        width: 200,
        height: 47,
        marginBottom: 14,
        paddedCard: true
    });
};

/**
 * Automatically appends UTM parameters to outgoing email links pointing to the website.
 * Allows live analytics to accurately track and attribute sessions to "Email Campaign".
 */
function attachUtmTrackingToEmailLinks(html, options = {}) {
    if (typeof html !== 'string') return html;

    const utmSource = options.utm_source || 'email';
    const utmMedium = options.utm_medium || (options.isTransactional ? 'email_notification' : 'newsletter');
    const subscriberId = options.subscriber_id || options.subscriberId || options.sub_id || null;

    let utmCampaign = options.utm_campaign || options.campaignName || options.campaign || options.templateType || options.job_type;
    if (!utmCampaign && options.subject) {
        utmCampaign = options.subject
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '')
            .substring(0, 50);
    }
    if (!utmCampaign) utmCampaign = 'general_email';

    return html.replace(/<a\b([^>]*?)\bhref=(["'])(.*?)\2([^>]*?)>/gi, (match, beforeHref, quote, rawHref, afterHref) => {
        const trimmed = (rawHref || '').trim();

        // 1. Skip non-http/special schemes
        if (!trimmed || /^(mailto:|tel:|#|javascript:|data:|sms:)/i.test(trimmed)) {
            return match;
        }

        // 2. Unsubscribe & Preferences links: tag with email parameters so clicks are counted in Live Analytics
        if (/unsubscribe|subscriber-preferences/i.test(trimmed)) {
            if (/utm_source=/i.test(trimmed)) return match;
            const sep = trimmed.includes('?') ? '&amp;' : '?';
            const actionType = /unsubscribe/i.test(trimmed) ? 'unsubscribe' : 'preferences';
            let tagged = `${trimmed}${sep}utm_source=email&amp;utm_medium=email_footer&amp;utm_campaign=${encodeURIComponent(actionType)}`;
            if (subscriberId && !/(\?|&amp;|&)sid=/i.test(tagged)) {
                tagged += `&amp;sid=${encodeURIComponent(subscriberId)}`;
            }
            return `<a${beforeHref}href=${quote}${tagged}${quote}${afterHref}>`;
        }

        // 3. Skip static assets / images / direct downloadable files (.jpg, .png, .pdf, .zip, etc.)
        if (/\.(jpg|jpeg|png|gif|svg|ico|webp|css|js|pdf|zip|doc|docx|xls|xlsx|ppt|pptx|csv|ics)$/i.test(trimmed.split('?')[0])) {
            return match;
        }

        // 4. Only tag internal/website links (domain matches tgstechinfo.com, localhost, or relative path)
        const isInternal = 
            trimmed.startsWith('/') ||
            trimmed.toLowerCase().includes('tgstechinfo.com') ||
            trimmed.toLowerCase().includes('localhost');

        if (!isInternal) {
            return match;
        }

        // 5. If already has utm_source, do not double-append
        if (/utm_source=/i.test(trimmed)) {
            if (subscriberId && !/(\?|&amp;|&)sid=/i.test(trimmed)) {
                const sep = trimmed.includes('?') ? '&amp;' : '?';
                const taggedWithSid = `${trimmed}${sep}sid=${encodeURIComponent(subscriberId)}`;
                return `<a${beforeHref}href=${quote}${taggedWithSid}${quote}${afterHref}>`;
            }
            return match;
        }

        // Append UTM tags cleanly (HTML-safe &amp; separator)
        const separator = trimmed.includes('?') ? '&amp;' : '?';
        let taggedHref = `${trimmed}${separator}utm_source=${encodeURIComponent(utmSource)}&amp;utm_medium=${encodeURIComponent(utmMedium)}&amp;utm_campaign=${encodeURIComponent(utmCampaign)}`;
        if (subscriberId && !/(\?|&amp;|&)sid=/i.test(taggedHref)) {
            taggedHref += `&amp;sid=${encodeURIComponent(subscriberId)}`;
        }

        return `<a${beforeHref}href=${quote}${taggedHref}${quote}${afterHref}>`;
    });
}

const sendEmail = async (to, subject, html, options = {}) => {
    // Check rate limit (allow up to 100 per hour for testing/admin)
    if (isRateLimited(to, 100)) {
        console.warn(`[sendEmail] Rate limit exceeded for ${to}`);
        return {
            success: false,
            skipped: true,
            reason: 'rate_limit_exceeded',
            message: 'Too many emails sent to this address. Please try again later.'
        };
    }

    if (!to) {
        console.warn('Email skipped: no recipient address provided.');
        return { success: false, skipped: true, reason: 'no_recipient' };
    }

    const rawFrom = options.from || process.env.EMAIL_FROM || process.env.SMTP_FROM || 'info@tgstechinfo.com';
    // Clean "Name" <email@domain.com> to extract email address for default replyTo if needed
    let fromAddress = rawFrom.includes('<') && rawFrom.includes('>')
        ? rawFrom.match(/<([^>]+)>/)?.[1] || rawFrom
        : rawFrom;

    // Strictly ensure outgoing sender address is ALWAYS info@tgstechinfo.com and NEVER personal Gmail or tgs.admin001
    if (!fromAddress || fromAddress.includes('tgs.admin001') || fromAddress.toLowerCase().endsWith('@gmail.com')) {
        fromAddress = 'info@tgstechinfo.com';
    }

    let replyTo = options.replyTo || process.env.EMAIL_REPLY_TO || fromAddress || 'info@tgstechinfo.com';
    if (!replyTo || replyTo.includes('tgs.admin001') || replyTo.toLowerCase().endsWith('@gmail.com')) {
        replyTo = 'info@tgstechinfo.com';
    }
    const organization = options.organization || process.env.EMAIL_ORGANIZATION || 'TGS Tech Info';

    const HOSTINGER_VERIFIED_PASS = 'Tgstech@2026#';

    let user = (process.env.EMAIL_USER || process.env.SMTP_USER || 'info@tgstechinfo.com').trim();
    let host = (process.env.EMAIL_HOST || process.env.SMTP_HOST || 'smtp.hostinger.com').trim();
    let port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 465);

    // Safeguard: Force Hostinger info@tgstechinfo.com if Gmail was accidentally set anywhere
    if (user.includes('tgs.admin001') || user.toLowerCase().endsWith('@gmail.com') || host.toLowerCase().includes('gmail')) {
        user = 'info@tgstechinfo.com';
        host = 'smtp.hostinger.com';
        port = 465;
    }

    let pass = HOSTINGER_VERIFIED_PASS;
    if (user !== 'info@tgstechinfo.com') {
        const rawPass = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || process.env.SMTP_PASSWORD || HOSTINGER_VERIFIED_PASS;
        pass = rawPass.replace(/^['"](.*)['"]$/g, '$1').trim();
    }

    if (!user || !pass || user.includes('placeholder') || pass.includes('placeholder')) {
        const hasBrevo = process.env.BREVO_API_KEY && !process.env.BREVO_API_KEY.includes('placeholder');
        const hasSendgrid = process.env.SENDGRID_API_KEY && !process.env.SENDGRID_API_KEY.includes('placeholder');
        if (!hasBrevo && !hasSendgrid) {
            console.warn(`[sendEmail] Email skipped: no email credentials configured. user="${user}" host="${host}"`);
            return { success: false, skipped: true, reason: 'credentials_not_configured', from: fromAddress };
        }
    }

    console.log(`[sendEmail] Dispatching to "${to}" | Subject: "${subject}" | Host: ${host}:${port} | User: ${user}`);

    const transporter = getEmailTransporter();
    const publicUrl = getPublicUrl();
    const unsubscribeUrl = `${publicUrl}/unsubscribe?email=${encodeURIComponent(to || '')}`;

    // Auto-append compliant unsubscribe footer ONLY for marketing/newsletter (not transactional)
    let finalHtml = html;
    let finalAttachments = options.attachments ? [...options.attachments] : [];

    // Automatically ensure company logo is rendered using the verified public HTTPS asset (https://tgstechinfo.com/logo.jpg)
    const shouldIncludeLogo = options.includeLogo !== false;
    if (shouldIncludeLogo && typeof finalHtml === 'string') {
        const logoUrl = resolveEmailLogoUrl(publicUrl);
        const logoHtml = buildLogoHtml(publicUrl);

        // Replace logo placeholders
        finalHtml = finalHtml
            .replace(/\{\{website_logo_html\}\}/gi, logoHtml)
            .replace(/\{\{website_logo_img\}\}/gi, `<img src="${logoUrl}" alt="TGS Tech Info" title="TGS Tech Info" width="160" border="0" style="display:block;width:160px;max-width:100%;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;border-radius:6px;" />`)
            .replace(/\{\{website_logo\}\}/gi, logoUrl)
            .replace(/\{\{logo\}\}/gi, logoUrl);

        // Normalize any old broken/localhost logo paths to verified public HTTPS logo.png
        finalHtml = finalHtml.replace(/cid:tgs_company_logo/gi, logoUrl);
        finalHtml = finalHtml.replace(/https?:\/\/[^\s"']+\/uploads\/branding\/logo\.png/gi, logoUrl);
        finalHtml = finalHtml.replace(/\/uploads\/branding\/logo\.png/gi, logoUrl);
        finalHtml = finalHtml.replace(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/logo\.(?:jpg|jpeg|png)/gi, logoUrl);

        // Check if finalHtml already includes the logo (prevents duplicate logos)
        const usesLogoUrl = finalHtml.includes(logoUrl) || /\/logo\.(jpg|jpeg|png)/i.test(finalHtml) || /data-email-v2=/i.test(finalHtml);

        // If template didn't have a logo tag, inject the logo at the top
        if (!usesLogoUrl) {
            if (finalHtml.includes('class="header"') || finalHtml.includes("class='header'")) {
                finalHtml = finalHtml.replace(/(<div[^>]*class=["']header["'][^>]*>)/i, `$1\n${logoHtml}`);
            } else if (finalHtml.includes('class="container"') || finalHtml.includes("class='container'")) {
                finalHtml = finalHtml.replace(/(<div[^>]*class=["']container["'][^>]*>)/i, `$1\n${logoHtml}`);
            } else if (finalHtml.includes('<body')) {
                finalHtml = finalHtml.replace(/(<body[^>]*>)/i, `$1\n${logoHtml}`);
            } else {
                finalHtml = `${logoHtml}${finalHtml}`;
            }
        }
    }

    if (!options.isTransactional && typeof finalHtml === 'string' && !/unsubscribe/i.test(finalHtml)) {
        const unsubscribeFooter = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:20px;background-color:#f8fafc;" bgcolor="#f8fafc">
  <tr>
    <td align="center" style="padding:18px 20px;border-top:1px solid #e2e8f0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.55;color:#64748b;text-align:center;">
      <p style="margin:0 0 6px 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#64748b;">You received this email because you subscribed to or requested content from <strong style="color:#0f172a;">${escapeHtml(organization)}</strong>.</p>
      <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#64748b;">To stop receiving these communications, <a href="${escapeHtml(unsubscribeUrl)}" target="_blank" style="color:#0284c7;text-decoration:underline;">click here to unsubscribe</a>.</p>
    </td>
  </tr>
</table>`;
        if (finalHtml.includes('</body>')) {
            finalHtml = finalHtml.replace('</body>', `${unsubscribeFooter}</body>`);
        } else {
            finalHtml += unsubscribeFooter;
        }
    }

    // Auto-attach UTM tracking to all internal website links so visits are counted as "Email Campaign" in Live Analytics
    if (typeof finalHtml === 'string') {
        finalHtml = attachUtmTrackingToEmailLinks(finalHtml, { subject, ...options });
    }

    // Generate plain text fallback by stripping HTML tags
    const textFallback = options.text || (typeof finalHtml === 'string'
        ? finalHtml.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
            .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
            .replace(/<br\s*[\/]?>/gi, '\n')
            .replace(/<\/p>/gi, '\n\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/\n\s+\n/g, '\n\n')
            .trim()
        : '');

    // Setup headers (only attach List-Unsubscribe for bulk/newsletter, not for transactional contact form)
    const mailHeaders = {
        'X-Priority': '3'
    };
    if (!options.isTransactional) {
        mailHeaders['List-Unsubscribe'] = `<${unsubscribeUrl}>, <mailto:${replyTo}?subject=Unsubscribe>`;
        mailHeaders['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
    }

    const mailOptions = {
        from: `"${organization}" <${fromAddress}>`,
        to,
        subject,
        text: textFallback,
        html: finalHtml,
        replyTo: replyTo,
        headers: mailHeaders
    };

    // Add attachments (including inline logo)
    if (finalAttachments.length > 0) {
        mailOptions.attachments = finalAttachments;
    }

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log(`[sendEmail] Email successfully sent to ${to}. MessageId: ${info.messageId || info.id}`);
        return { ...info, success: true };
    } catch (sendErr) {
        console.error(`[sendEmail] Primary send error for ${to} via ${host}:${port}:`, sendErr.message);

        // Automatic fallback: if port 465 failed on Hostinger/custom SMTP, try port 587 with STARTTLS
        if (port === 465 && !host.includes('brevo') && !host.includes('sendgrid')) {
            try {
                console.log(`[sendEmail] Attempting retry via fallback port 587 (STARTTLS) for ${to}...`);
                const fallbackTransporter = nodemailer.createTransport({
                    host,
                    port: 587,
                    secure: false,
                    requireTLS: true,
                    auth: { user, pass },
                    tls: { rejectUnauthorized: false },
                    connectionTimeout: 10000,
                    greetingTimeout: 10000,
                    socketTimeout: 15000
                });
                const fallbackInfo = await fallbackTransporter.sendMail(mailOptions);
                console.log(`[sendEmail] Fallback email successfully sent to ${to}. MessageId: ${fallbackInfo.messageId || fallbackInfo.id}`);
                return { ...fallbackInfo, success: true };
            } catch (fallbackErr) {
                console.error(`[sendEmail] Fallback port 587 also failed for ${to}:`, fallbackErr.message);
            }
        }

        // Check for Hostinger rate limit (451 hostinger_out_ratelimit) or suspension / outbound blocking (554)
        const isHostingerBlocked = sendErr.responseCode === 451 || sendErr.responseCode === 554 ||
            (sendErr.message && (
                sendErr.message.includes('451') ||
                sendErr.message.includes('554') ||
                sendErr.message.toLowerCase().includes('ratelimit') ||
                sendErr.message.includes('disabled') ||
                sendErr.message.includes('suspended')
            ));

        if (isHostingerBlocked) {
            console.warn(`[sendEmail] Hostinger SMTP rate-limited or suspended (${sendErr.responseCode || 'blocked'}). Gmail fallback is strictly disabled to guarantee emails only originate from info@tgstechinfo.com.`);
        }

        if (process.env.NODE_ENV === 'development') {
            console.log(`\n============================ EMAIL PREVIEW (${to}) ============================`);
            console.log(`Subject: ${subject}`);
            console.log(`To: ${to}`);
            console.log(`From: ${fromAddress}`);
            console.log(`=================================================================================\n`);
        }

        return {
            success: false,
            error: sendErr.message,
            responseCode: sendErr.responseCode || 500,
            skipped: true,
            reason: 'smtp_error'
        };
    }
};

// Template for content subscription email (bulletproof Gmail/Outlook layout)
const subscriptionEmailTemplate = (name, contentTitle) => {
    const publicUrl = getPublicUrl();
    const safeName = escapeHtml(name || 'there');
    const safeTitle = escapeHtml(contentTitle || 'TGS Tech Info insights');
    const unsubUrl = `${publicUrl}/unsubscribe`;

    const bodyHtml = `
      <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi ${safeName},</h2>
      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Thank you for subscribing! We have confirmed your request and registered your interest.</p>
      ${emailInfoBox({
          html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;letter-spacing:0.6px;text-transform:uppercase;color:${BRAND.slate500};">You Now Have Access To</p>
                 <p style="margin:0;font-family:${BRAND.fontStack};font-size:15px;font-weight:bold;color:${BRAND.navy};">${safeTitle}</p>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}
      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">We will share relevant technology insights, research, and updates tailored to your interests.</p>
      ${emailButton({
          href: publicUrl,
          text: 'Explore TGS Tech Info',
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 240
      })}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:16px;border-top:1px solid ${BRAND.slate200};">
        <tr>
          <td style="padding-top:16px;font-family:${BRAND.fontStack};font-size:13px;line-height:1.6;color:${BRAND.slate500};">
            For urgent queries, reach our Editorial &amp; Insights Team at
            <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};font-weight:bold;text-decoration:underline;">info@tgstechinfo.com</a>.<br /><br />
            Regards,<br />
            <strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong>
          </td>
        </tr>
      </table>`;

    return buildEmailShell({
        title: 'Subscription Confirmed - TGS Tech Info',
        preheader: `Your subscription for ${contentTitle || 'TGS Tech Info'} is confirmed.`,
        headerTitle: 'Subscription Confirmed',
        headerSubtitle: 'TGS Tech Info Insights Desk',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        footerOptions: {
            siteUrl: publicUrl,
            unsubscribeUrl: unsubUrl,
            showMarketingLinks: true
        }
    });
};

// Template for landing page / eBook / resource access grant (bulletproof Gmail/Outlook layout)
const accessGrantEmailTemplate = (name, contentTitle, downloadUrl = null, isEbook = false) => {
    const publicUrl = getPublicUrl();
    const safeName = escapeHtml(name || 'there');
    const safeTitle = escapeHtml(contentTitle || 'the requested content');
    const resourceType = isEbook ? 'eBook' : 'Resource';
    const cleanDownloadUrl = downloadUrl && typeof downloadUrl === 'string' && downloadUrl.trim()
        ? downloadUrl.trim()
        : null;

    const actionHtml = cleanDownloadUrl
        ? `${emailButton({
              href: cleanDownloadUrl,
              text: `Download ${resourceType} (PDF)`,
              bgColor: BRAND.orange,
              borderColor: BRAND.orangeDark,
              width: 260,
              marginTop: 22,
              marginBottom: 14
          })}
          ${emailFallbackLink({ href: cleanDownloadUrl })}`
        : emailInfoBox({
            html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.navy};">Access to <strong>${safeTitle}</strong> has been unlocked.</p>`,
            bgColor: '#F0F9FF',
            borderColor: '#BAE6FD',
            accentColor: BRAND.blue
        });

    const bodyHtml = `
      <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi ${safeName},</h2>
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Thank you for your interest! Your copy of <strong>${safeTitle}</strong> is ready.</p>
      ${actionHtml}
      <p style="margin:12px 0 0 0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.6;color:${BRAND.slate600};">We hope this publication provides valuable insights for your research. If you have any questions or feedback, feel free to reply or contact us at <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};text-decoration:underline;">info@tgstechinfo.com</a>.</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:22px;border-top:1px solid ${BRAND.slate200};">
        <tr>
          <td style="padding-top:16px;font-family:${BRAND.fontStack};font-size:13px;line-height:1.6;color:${BRAND.slate500};">
            <strong style="color:${BRAND.slate900};">Editorial &amp; Insights Team</strong><br />
            TGS Tech Info &ndash; <a href="${escapeHtml(publicUrl)}" target="_blank" style="color:${BRAND.blue};text-decoration:none;">tgstechinfo.com</a>
          </td>
        </tr>
      </table>`;

    return buildEmailShell({
        title: `Your ${resourceType} is Ready - TGS Tech Info`,
        preheader: `Your copy of ${contentTitle || 'the requested resource'} is ready to download.`,
        headerTitle: `Your ${resourceType} is Ready`,
        headerSubtitle: 'TGS Tech Info Knowledge Hub',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        footerOptions: {
            siteUrl: publicUrl,
            note: `This email was sent to deliver the content you requested on <a href="${escapeHtml(publicUrl)}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`
        }
    });
};

// Template for notifying admin about a new chatbot query
const chatbotQueryAdminTemplate = (email, query, submittedAt) => {
    const publicUrl = getPublicUrl();
    const safeEmail = escapeHtml(email || '');
    const safeQuery = escapeHtml(query || '').replace(/\n/g, '<br />');
    const safeSubmittedAt = escapeHtml(submittedAt || new Date().toLocaleString());

    const bodyHtml = `
      ${emailBadge({ text: 'Pending Review', bgColor: '#FEF3C7', textColor: '#92400E', borderColor: '#FDE68A' })}
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">A new chatbot query has been submitted on <strong>TGS Tech Info</strong>.</p>
      ${emailDetailsTable({
          rows: [
              { label: 'User Email', value: `<a href="mailto:${safeEmail}" style="color:${BRAND.blue};text-decoration:underline;">${safeEmail}</a>`, raw: true },
              { label: 'Submitted At', value: safeSubmittedAt },
              { label: 'Status', value: '<span style="color:#92400E;font-weight:bold;">Pending</span>', raw: true }
          ]
      })}
      ${emailInfoBox({
          html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;color:${BRAND.slate500};">User Query</p>
                 <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;font-style:italic;line-height:1.6;color:${BRAND.slate900};">&ldquo;${safeQuery}&rdquo;</p>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}
      ${emailButton({
          href: `${publicUrl}/admin`,
          text: 'Open Admin Panel',
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 220
      })}
      <p style="margin:10px 0 0 0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.6;color:${BRAND.slate500};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`;

    return buildEmailShell({
        title: 'New Chatbot Query Received',
        preheader: `New chatbot query from ${email || 'a visitor'}.`,
        headerTitle: 'New Chatbot Query Received',
        headerSubtitle: 'Admin Notification',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        footerOptions: {
            siteUrl: publicUrl,
            note: 'Automated administrative notification from the TGS Tech Info platform.'
        }
    });
};

// Template for notifying admin when a new user registers
const userRegistrationAdminTemplate = (userData, meta = {}) => {
    const publicUrl = getPublicUrl();
    const safeFirstName = escapeHtml(userData.first_name || '');
    const safeLastName = escapeHtml(userData.last_name || '');
    const fullName = `${safeFirstName} ${safeLastName}`.trim() || 'Not provided';
    const safeEmail = escapeHtml(userData.email || '');
    const safeCompany = escapeHtml(userData.company_name || 'Not provided');
    const safeJobTitle = escapeHtml(userData.job_title || 'Not provided');
    const safeCountry = escapeHtml(userData.country || 'Not provided');
    const safePhone = escapeHtml(userData.phone || 'Not provided');
    const safeIp = escapeHtml(meta.ip || 'Unknown');
    const safeDevice = escapeHtml(meta.device || 'Unknown');
    const registeredAt = escapeHtml(meta.registeredAt || new Date().toLocaleString());
    const adminUrl = meta.adminUrl || `${publicUrl}/admin/users`;

    const bodyHtml = `
      ${emailBadge({ text: 'New Signup', bgColor: '#FEF3C7', textColor: '#92400E', borderColor: '#FDE68A' })}
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">A new user has just registered an account on <strong>TGS Tech Info</strong>. Below are the registered account details:</p>
      ${emailDetailsTable({
          rows: [
              { label: 'Full Name', value: `<strong>${fullName}</strong>`, raw: true },
              { label: 'Email Address', value: `<a href="mailto:${safeEmail}" style="color:${BRAND.blue};text-decoration:underline;">${safeEmail}</a>`, raw: true },
              { label: 'Job Title', value: safeJobTitle },
              { label: 'Company', value: safeCompany },
              { label: 'Country', value: safeCountry },
              { label: 'Phone', value: safePhone },
              { label: 'Registered At', value: registeredAt },
              { label: 'Device & Browser', value: safeDevice },
              { label: 'IP Address', value: safeIp }
          ]
      })}
      ${emailButton({
          href: adminUrl,
          text: 'Manage User in Admin Panel',
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 260
      })}`;

    return buildEmailShell({
        title: 'New User Registration Alert',
        preheader: `${fullName} (${userData.email || ''}) just registered on TGS Tech Info.`,
        headerTitle: 'New User Registration Alert',
        headerSubtitle: 'Admin Platform Alert',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        footerOptions: {
            siteUrl: publicUrl,
            note: 'Automated administrative notification from the TGS Tech Info platform.'
        }
    });
};

// Template for admin response to user chatbot query
const chatbotQueryResponseTemplate = (query, adminResponse) => {
    const publicUrl = getPublicUrl();
    const safeQuery = escapeHtml(query || '').replace(/\n/g, '<br />');
    const safeAdminResponse = escapeHtml(adminResponse || '').replace(/\n/g, '<br />');

    const bodyHtml = `
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Thank you for your question through our website chatbot. Our team has reviewed your query and provided a response below.</p>
      ${emailInfoBox({
          html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;color:${BRAND.slate500};">Your Question</p>
                 <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;font-style:italic;line-height:1.6;color:${BRAND.slate900};">&ldquo;${safeQuery}&rdquo;</p>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}
      ${emailInfoBox({
          html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;color:#166534;">Our Response</p>
                 <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:#14532D;">${safeAdminResponse}</p>`,
          bgColor: '#F0FDF4',
          borderColor: '#BBF7D0',
          accentColor: BRAND.green
      })}
      <p style="margin:12px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">If you have any further questions, feel free to reply or reach out at <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};text-decoration:underline;">info@tgstechinfo.com</a>.</p>
      <p style="margin:20px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`;

    return buildEmailShell({
        title: 'Response to Your Chatbot Query',
        preheader: 'Our team has responded to your question on TGS Tech Info.',
        headerTitle: 'Response to Your Query',
        headerSubtitle: 'TGS Tech Info Support Desk',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        footerOptions: {
            siteUrl: publicUrl,
            note: `This email was sent in response to your inquiry on <a href="${escapeHtml(publicUrl)}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`
        }
    });
};

/**
 * Render a custom HTML email template stored on the content record.
 * Supports simple {{name}}, {{title}}, {{email}}, {{contact}} placeholders.
 * Falls back to the standard access-grant template when no custom template exists.
 */
const renderCaseStudyEmail = (customTemplate, vars = {}) => {
    const downloadUrl = vars.download_url || vars.downloadUrl || vars.pdf_url || vars.pdf_file || null;
    if (!customTemplate || !customTemplate.trim()) {
        return accessGrantEmailTemplate(vars.name || 'there', vars.title || 'the case study', downloadUrl, false);
    }
    return customTemplate
        .replace(/\{\{name\}\}/gi, vars.name || 'there')
        .replace(/\{\{title\}\}/gi, vars.title || '')
        .replace(/\{\{email\}\}/gi, vars.email || '')
        .replace(/\{\{contact\}\}/gi, vars.contact || '')
        .replace(/\{\{slug\}\}/gi, vars.slug || '')
        .replace(/\{\{download_url\}\}/gi, downloadUrl || '')
        .replace(/\{\{downloadUrl\}\}/gi, downloadUrl || '')
        .replace(/\{\{pdf_url\}\}/gi, downloadUrl || '')
        .replace(/\{\{pdf_file\}\}/gi, downloadUrl || '');
};

/**
 * Send templated email using database template
 * @param {string} templateType - Type of template (registration, content_submitted, etc.)
 * @param {string} to - Recipient email
 * @param {object} variables - Variables to replace in template
 */
const sendTemplatedEmail = async (templateType, to, variables = {}, options = {}) => {
    try {
        const EmailTemplate = require('../models/EmailTemplate');
        const template = await EmailTemplate.findByType(templateType);

        if (!template) {
            console.warn(`No active template found for type: ${templateType}`);
            return { skipped: true, reason: 'template_not_found' };
        }

        const publicUrl = getPublicUrl();
        const derivedName = variables.name || [variables.first_name, variables.last_name].filter(Boolean).join(' ') || variables.first_name || extractNameFromEmail(to);
        const derivedFirstName = variables.first_name || (variables.name ? variables.name.split(' ')[0] : '') || extractNameFromEmail(to).split(' ')[0];
        const derivedLastName = variables.last_name || (variables.name && variables.name.split(' ').length > 1 ? variables.name.split(' ').slice(1).join(' ') : '');
        const derivedTitle = variables.title || variables.content_title || 'Content';
        const derivedDownloadUrl = variables.download_url || variables.downloadUrl || variables.pdf_url || variables.pdf_file || publicUrl;

        // Add default variables with complete aliases and fallback URLs
        const defaultVars = {
            year: new Date().getFullYear(),
            site_url: publicUrl,
            frontend_url: publicUrl,
            login_url: `${publicUrl}/login`,
            dashboard_url: `${publicUrl}/user-dashboard`,
            unsubscribe_url: `${publicUrl}/unsubscribe?email=${encodeURIComponent(to || '')}`,
            download_url: derivedDownloadUrl,
            downloadUrl: derivedDownloadUrl,
            pdf_url: derivedDownloadUrl,
            pdf_file: derivedDownloadUrl,
            reset_url: `${publicUrl}/reset-password`,
            name: derivedName,
            first_name: derivedFirstName,
            last_name: derivedLastName,
            job_title: variables.job_title || '',
            company_name: variables.company_name || '',
            country: variables.country || '',
            title: derivedTitle,
            content_title: derivedTitle,
            category: 'General',
            submitted_date: formatDateForEmail(new Date()),
            approved_date: formatDateForEmail(new Date()),
            published_date: formatDateForEmail(new Date()),
            reviewed_date: formatDateForEmail(new Date()),
            feedback: '',
            email: to || '',
            support_email: (process.env.SUPPORT_EMAIL || 'info@tgstechinfo.com').includes('gmail.com') ? 'info@tgstechinfo.com' : (process.env.SUPPORT_EMAIL || 'info@tgstechinfo.com'),
            admin_email: (process.env.ADMIN_EMAIL || 'info@tgstechinfo.com').includes('gmail.com') ? 'info@tgstechinfo.com' : (process.env.ADMIN_EMAIL || 'info@tgstechinfo.com'),
            contact_email: (process.env.CONTACT_EMAIL || 'info@tgstechinfo.com').includes('gmail.com') ? 'info@tgstechinfo.com' : (process.env.CONTACT_EMAIL || 'info@tgstechinfo.com'),
            ...variables
        };

        // Render template with variables
        let renderedSubject = template.subject;
        let renderedHtml = template.html_body;

        Object.keys(defaultVars).forEach(key => {
            const val = defaultVars[key] !== undefined && defaultVars[key] !== null ? String(defaultVars[key]) : '';
            // Escape special regex characters in key if any
            const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'gi');
            renderedSubject = renderedSubject.replace(regex, val);
            renderedHtml = renderedHtml.replace(regex, val);
        });

        // Ensure download links pointing to direct files (e.g. .pdf) trigger browser download / open in new window
        if (derivedDownloadUrl && /\.(pdf|zip|docx?|xlsx?)$/i.test(derivedDownloadUrl.split('?')[0])) {
            const escapedUrl = derivedDownloadUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            renderedHtml = renderedHtml.replace(
                new RegExp(`<a\\s+([^>]*?)href=["']${escapedUrl}["']([^>]*?)>`, 'gi'),
                (match, before, after) => {
                    let attrs = `${before} ${after}`.trim();
                    if (!/target=/i.test(attrs)) attrs += ' rel="noopener noreferrer" target="_blank"';
                    if (!/download/i.test(attrs)) attrs += ' download';
                    return `<a href="${derivedDownloadUrl}" ${attrs}>`;
                }
            );
        }

        // Ensure company logo is ALWAYS rendered in all email templates using verified public HTTPS asset
        const logoHtml = buildLogoHtml(publicUrl);
        const logoUrl = resolveEmailLogoUrl(publicUrl);

        renderedHtml = renderedHtml
            .replace(/\{\{website_logo_html\}\}/gi, logoHtml)
            .replace(/\{\{website_logo_img\}\}/gi, `<img src="${logoUrl}" alt="TGS Tech Info" title="TGS Tech Info" width="160" border="0" style="display:block;width:160px;max-width:100%;height:auto;margin:0 auto;border:0;outline:none;text-decoration:none;border-radius:6px;" />`)
            .replace(/\{\{website_logo\}\}/gi, logoUrl)
            .replace(/\{\{logo\}\}/gi, logoUrl);

        // Also normalize any old or localhost paths to verified public HTTPS logo.png
        renderedHtml = renderedHtml.replace(/cid:tgs_company_logo/gi, logoUrl);
        renderedHtml = renderedHtml.replace(/https?:\/\/[^\s"']+\/uploads\/branding\/logo\.png/gi, logoUrl);
        renderedHtml = renderedHtml.replace(/\/uploads\/branding\/logo\.png/gi, logoUrl);
        renderedHtml = renderedHtml.replace(/https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/logo\.(?:jpg|jpeg|png)/gi, logoUrl);

        // Clean legacy placeholder contacts from database templates
        renderedHtml = renderedHtml
            .replace(/max\.brown@tgstechinfo\.com/gi, 'info@tgstechinfo.com')
            .replace(/Mark Jason/gi, 'TGS Editorial Team');

        // Ensure support email is always clearly attached when reaching out to support team is mentioned
        renderedHtml = renderedHtml.replace(
            /(feel free to reach out to our support team)(?!\s*at|\s*<a)/gi,
            '$1 at <a href="mailto:info@tgstechinfo.com" style="color: #F7941D; font-weight: bold; text-decoration: underline;">info@tgstechinfo.com</a>'
        );

        const hasLogoPlaceholder = /\{\{(website_logo_html|website_logo_img|website_logo|logo)\}\}/i.test(template.html_body);
        const alreadyHasLogo = /\/logo\.(jpg|jpeg|png)/i.test(renderedHtml) || /data-email-v2=/i.test(renderedHtml);
        if (!hasLogoPlaceholder && !alreadyHasLogo && template.include_logo !== 0) {
            if (renderedHtml.includes('class="header"') || renderedHtml.includes("class='header'")) {
                renderedHtml = renderedHtml.replace(/(<div[^>]*class=["']header["'][^>]*>)/i, `$1\n${logoHtml}`);
            } else if (renderedHtml.includes('class="container"') || renderedHtml.includes("class='container'")) {
                renderedHtml = renderedHtml.replace(/(<div[^>]*class=["']container["'][^>]*>)/i, `$1\n${logoHtml}`);
            } else {
                renderedHtml = `${logoHtml}${renderedHtml}`;
            }
            console.log('[sendTemplatedEmail] Logo prepended to header');
        }

        // Send email
        const transactionalTypes = [
            'registration',
            'password_reset',
            'content_submitted',
            'content_approved',
            'content_rejected',
            'content_published',
            'case_study_download',
            'case_study_access',
            'download',
            'content_access',
            'ebook_download',
            'webinar_registration',
            'event_registration',
            'contact_form',
            'inquiry'
        ];
        const isTransactional = options.isTransactional !== undefined
            ? Boolean(options.isTransactional)
            : transactionalTypes.includes(templateType);
        const result = await sendEmail(to, renderedSubject, renderedHtml, {
            ...options,
            isTransactional,
            includeLogo: options.includeLogo !== undefined ? options.includeLogo : template.include_logo !== 0
        });
        return result;
    } catch (error) {
        console.error('Error sending templated email:', error);
        throw error;
    }
};

/**
 * Resolve deduplicated list of admin alert recipients.
 * Always reads ADMIN_EMAILS / ADMIN_EMAIL (comma-separated) with default team recipients.
 */
const DEFAULT_ADMIN_ALERT_RECIPIENTS = [
    'info@tgstechinfo.com',
    'wasim.a@tarajglobal.com',
    'hanmant.dhotre@tarajglobal.com',
    'tushar@tarajglobal.com'
];

const getAdminAlertRecipients = () => {
    const raw = process.env.ADMIN_EMAILS || process.env.ADMIN_EMAIL || DEFAULT_ADMIN_ALERT_RECIPIENTS.join(',');
    const seen = new Set();
    const out = [];
    for (const part of String(raw).split(',')) {
        const cleaned = part.trim();
        const key = cleaned.toLowerCase();
        if (cleaned && cleaned.includes('@') && !seen.has(key)) {
            seen.add(key);
            out.push(cleaned);
        }
    }
    if (out.length === 0) {
        return [...DEFAULT_ADMIN_ALERT_RECIPIENTS];
    }
    return out;
};

/**
 * Send a standardized bulletproof admin lead/submission alert email to ADMIN_EMAILS
 * (default: info@tgstechinfo.com, wasim.a@tarajglobal.com, hanmant.dhotre@tarajglobal.com, tushar@tarajglobal.com).
 * Uses a single SMTP dispatch with comma-separated recipients to conserve Hostinger quota.
 * Non-blocking and safe: never throws to callers.
 */
const sendAdminLeadAlert = async ({
    badge = 'New Submission',
    subject = 'New Website Submission',
    headerTitle = 'New Submission Alert',
    headerSubtitle = 'Admin Lead Notification',
    intro = 'A new submission was received on <strong>TGS Tech Info</strong>. Details are below:',
    rows = [],
    message = null,
    adminUrl = null,
    buttonText = 'Open Admin Panel'
} = {}) => {
    try {
        if (String(process.env.ADMIN_FORM_ALERTS_ENABLED || 'true').toLowerCase() === 'false') {
            return { skipped: true, reason: 'admin_alerts_disabled' };
        }

        const recipients = getAdminAlertRecipients();
        if (recipients.length === 0) {
            return { skipped: true, reason: 'no_admin_recipients' };
        }

        const siteUrl = resolveSiteUrl(getPublicUrl());
        const logoUrl = resolveEmailLogoUrl(siteUrl);
        const safeAdminUrl = adminUrl ? adminUrl : `${siteUrl}/admin`;
        const validRows = (Array.isArray(rows) ? rows : []).filter(r => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '');

        const messageBox = message
            ? emailInfoBox({
                  html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;color:${BRAND.slate500};">Additional Details</p>
                         <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate900};">${escapeHtml(message).replace(/\n/g, '<br />')}</p>`,
                  bgColor: BRAND.slate50,
                  borderColor: BRAND.slate200,
                  accentColor: BRAND.blue
              })
            : '';

        const bodyHtml = `
          ${emailBadge({ text: escapeHtml(badge), bgColor: '#EFF6FF', textColor: '#1D4ED8', borderColor: '#BFDBFE' })}
          <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">${intro}</p>
          ${emailDetailsTable({ rows: validRows })}
          ${messageBox}
          ${emailButton({
              href: safeAdminUrl,
              text: buttonText,
              bgColor: BRAND.orange,
              borderColor: BRAND.orangeDark,
              width: 220,
              marginTop: 14,
              marginBottom: 8
          })}`;

        const html = buildEmailShell({
            title: subject,
            preheader: subject,
            headerTitle,
            headerSubtitle,
            headerBgColor: BRAND.navy,
            bodyHtml,
            siteUrl,
            logoUrl,
            footerOptions: {
                siteUrl,
                note: 'Automated admin alert from <a href="' + escapeHtml(siteUrl) + '" target="_blank" style="color:' + BRAND.blue + ';text-decoration:underline;">tgstechinfo.com</a>.'
            }
        });

        const toList = recipients.join(', ');
        const res = await sendEmail(toList, subject, html, { isTransactional: true });
        return { success: Boolean(res?.success), recipients, reason: res?.reason || res?.error || null };
    } catch (err) {
        console.warn('[sendAdminLeadAlert] Failed (non-fatal):', err.message);
        return { success: false, error: err.message };
    }
};

module.exports = {
    LOGO_CID,
    sendEmail,
    sendTemplatedEmail,
    getAdminAlertRecipients,
    sendAdminLeadAlert,
    extractNameFromEmail,
    getWebsiteLogoData,
    accessGrantEmailTemplate,
    subscriptionEmailTemplate,
    renderCaseStudyEmail,
    chatbotQueryAdminTemplate,
    chatbotQueryResponseTemplate,
    userRegistrationAdminTemplate,
    getWebsiteLogoUrl,
    buildLogoHtml,
    convertLogoToPublicUrl,
    getPublicUrl,
    getBackendUrl,
    attachUtmTrackingToEmailLinks,
    escapeHtml
};
