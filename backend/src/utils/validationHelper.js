/**
 * Validation & Formatting Helper
 */
const dns = require('dns').promises;

// Public DNS fallback resolver (bypasses split-horizon/internal AD DNS such as office LAN zones)
const publicDnsResolver = new dns.Resolver();
publicDnsResolver.setServers(['8.8.8.8', '1.1.1.1', '9.9.9.9']);

function withTimeout(promise, ms = 3000) {
    return Promise.race([
        promise,
        new Promise((_, reject) =>
            setTimeout(() => reject(Object.assign(new Error('DNS timeout'), { code: 'ETIMEOUT' })), ms)
        )
    ]);
}

async function resolveMxWithFallback(domain) {
    // 1. Try system DNS first
    let systemErr = null;
    try {
        const mxRecords = await withTimeout(dns.resolveMx(domain), 2500);
        if (Array.isArray(mxRecords) && mxRecords.length > 0) {
            return { found: true, records: mxRecords, source: 'system' };
        }
    } catch (err) {
        systemErr = err;
    }

    // 2. Fallback to public DNS (handles split-horizon/internal AD DNS like tarajglobal.com
    //    returning ENODATA locally while valid MX records exist publicly on Hostinger/Google/M365)
    try {
        const publicMxRecords = await withTimeout(publicDnsResolver.resolveMx(domain), 3500);
        if (Array.isArray(publicMxRecords) && publicMxRecords.length > 0) {
            return { found: true, records: publicMxRecords, source: 'public' };
        }
        return { found: false, definitive: true, code: 'ENODATA' };
    } catch (pubErr) {
        const errToCheck = pubErr || systemErr;
        if (errToCheck && (errToCheck.code === 'ENOTFOUND' || errToCheck.code === 'ENODATA')) {
            return { found: false, definitive: true, code: errToCheck.code };
        }
        // Transient network / firewall / SERVFAIL / timeout -> fail open instead of blocking real users
        return { found: false, definitive: false, code: errToCheck?.code || 'UNKNOWN', error: errToCheck?.message };
    }
}

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
    'mailinator.com', '10minutemail.com', 'tempmail.com', 'guerrillamail.com',
    'throwawaymail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com',
    'yopmail.com', 'trashmail.com', 'fakeinbox.com', 'maildrop.cc', 'temp-mail.org',
    'test.com', 'example.com', 'fake.com', 'invalid.com', 'localhost', 'example.org', 'example.net'
]);

const TYPO_DOMAIN_SUGGESTIONS = {
    'gmal.com': 'gmail.com',
    'gmial.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'hotnail.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com'
};

// List of free / personal consumer and disposable email domains
const FREE_EMAIL_DOMAINS = new Set([
    // Google
    'gmail.com', 'googlemail.com',
    // Yahoo
    'yahoo.com', 'ymail.com', 'rocketmail.com', 'yahoo.co.in', 'yahoo.co.uk',
    'yahoo.ca', 'yahoo.com.au', 'yahoo.fr', 'yahoo.de', 'yahoo.es', 'yahoo.it',
    // Microsoft
    'hotmail.com', 'hotmail.co.uk', 'hotmail.fr', 'hotmail.es', 'hotmail.it',
    'outlook.com', 'outlook.in', 'live.com', 'live.co.uk', 'live.fr', 'msn.com',
    // Apple
    'icloud.com', 'me.com', 'mac.com',
    // AOL
    'aol.com', 'aim.com',
    // Zoho personal
    'zoho.com', 'zohomail.com',
    // Privacy / Encrypted
    'protonmail.com', 'proton.me', 'pm.me', 'tutanota.com', 'tuta.io', 'tuta.com',
    // Webmail & Others
    'mail.com', 'email.com', 'usa.com', 'post.com',
    'gmx.com', 'gmx.net', 'gmx.de',
    'yandex.com', 'yandex.ru', 'ya.ru',
    'rediffmail.com', 'rediff.com',
    'inbox.com',
    'fastmail.com', 'fastmail.fm',
    'mail.ru', 'bk.ru', 'inbox.ru', 'list.ru',
    'lycos.com',
    // Disposable / Temporary
    'mailinator.com', '10minutemail.com', 'tempmail.com', 'guerrillamail.com',
    'throwawaymail.com', 'sharklasers.com', 'getnada.com', 'dispostable.com',
    'yopmail.com', 'trashmail.com'
]);

/**
 * Validates whether an email address is a professional/work email
 * (i.e., not from a free/disposable consumer email provider).
 * @param {string} email 
 * @returns {{ valid: boolean, error?: string, domain?: string }}
 */
function validateProfessionalEmail(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, error: 'Email address is required.' };
    }

    const trimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
        return { valid: false, error: 'Please enter a valid email address.' };
    }

    const parts = trimmed.split('@');
    if (parts.length !== 2) {
        return { valid: false, error: 'Invalid email format.' };
    }

    const domain = parts[1];

    if (FREE_EMAIL_DOMAINS.has(domain)) {
        return {
            valid: false,
            domain,
            error: `Please enter your business or work email address (e.g. name@company.com). Free email providers like ${domain} are not accepted.`
        };
    }

    return { valid: true, domain };
}

/**
 * Sanitizes and formats a country dial code (e.g. "91" -> "+91", "+1" -> "+1")
 * @param {string} countryCode 
 * @returns {string}
 */
function sanitizeCountryCode(countryCode) {
    if (!countryCode || typeof countryCode !== 'string') return '';
    const clean = countryCode.trim().replace(/[^\d+]/g, '');
    if (!clean) return '';
    return clean.startsWith('+') ? clean : `+${clean}`;
}

/**
 * Combines country code and phone number into a single formatted string
 * e.g. "+91" and "9876543210" -> "+91 9876543210"
 * @param {string} countryCode 
 * @param {string} contact 
 * @returns {string}
 */
function formatFullContact(countryCode, contact) {
    const rawContact = (contact || '').trim();
    if (!rawContact) return '';

    // If contact already starts with '+', keep as-is
    if (rawContact.startsWith('+')) {
        return rawContact;
    }

    const cleanCode = sanitizeCountryCode(countryCode);
    if (cleanCode) {
        // Strip out if user typed dial code without plus e.g. "91 9876..."
        return `${cleanCode} ${rawContact}`;
    }

    return rawContact;
}

/**
 * Strict email validation for user registration:
 * Checks syntax, blocks disposable/fake/typo domains, and verifies DNS MX records.
 * @param {string} email
 * @returns {Promise<{ valid: boolean, error?: string, domain?: string }>}
 */
async function verifyDeliverableEmail(email) {
    if (!email || typeof email !== 'string') {
        return { valid: false, error: 'Email address is required.' };
    }

    const trimmed = email.trim().toLowerCase();
    const strictEmailRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
    if (!strictEmailRegex.test(trimmed) || trimmed.includes('..')) {
        return { valid: false, error: 'Please enter a valid email address.' };
    }

    const [localPart, domain] = trimmed.split('@');
    if (!localPart || !domain || localPart.startsWith('.') || localPart.endsWith('.')) {
        return { valid: false, error: 'Please enter a valid email address.' };
    }

    const tld = domain.split('.').pop();
    if (!tld || tld.length < 2 || /^\d+$/.test(tld)) {
        return { valid: false, error: 'Please enter a valid email domain.' };
    }

    if (TYPO_DOMAIN_SUGGESTIONS[domain]) {
        return {
            valid: false,
            domain,
            error: `Invalid email domain "${domain}". Did you mean "${TYPO_DOMAIN_SUGGESTIONS[domain]}"?`
        };
    }

    if (DISPOSABLE_OR_FAKE_DOMAINS.has(domain)) {
        return {
            valid: false,
            domain,
            error: 'Temporary, disposable, or test email addresses are not allowed. Please use a real email address.'
        };
    }

    const mxCheck = await resolveMxWithFallback(domain);
    if (!mxCheck.found) {
        if (mxCheck.definitive) {
            return {
                valid: false,
                domain,
                error: `The email domain "${domain}" does not exist or cannot receive emails. Please check your email address.`
            };
        }
        // On transient network/DNS timeout or resolver restriction, fall back to syntax + domain checks
        console.warn(`[verifyDeliverableEmail] DNS check skipped for ${domain}:`, mxCheck.code || mxCheck.error);
    }

    return { valid: true, domain };
}

/**
 * Strict company/business email validation:
 * 1. Checks strict email format & valid TLD
 * 2. Blocks free/personal/disposable email domains (gmail, yahoo, outlook, etc.)
 * 3. Verifies DNS MX records for the company domain
 * @param {string} email
 * @returns {Promise<{ valid: boolean, error?: string, domain?: string }>}
 */
async function verifyCompanyEmail(email) {
    const deliverable = await verifyDeliverableEmail(email);
    if (!deliverable.valid) {
        return deliverable;
    }

    const domain = deliverable.domain;
    if (FREE_EMAIL_DOMAINS.has(domain)) {
        return {
            valid: false,
            domain,
            error: `Please enter a valid company/work email address (e.g. name@company.com). Personal email providers like ${domain} are not allowed.`
        };
    }

    return { valid: true, domain };
}

module.exports = {
    FREE_EMAIL_DOMAINS,
    DISPOSABLE_OR_FAKE_DOMAINS,
    validateProfessionalEmail,
    verifyDeliverableEmail,
    verifyCompanyEmail,
    sanitizeCountryCode,
    formatFullContact
};
