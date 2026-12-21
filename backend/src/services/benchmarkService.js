const https = require('https');
const { URL } = require('url');

/**
 * Benchmark Email Service
 * Handles syncing contacts to Benchmark Email Contact Lists for:
 * 1. General Newsletter Subscription
 * 2. Content Category-wise Subscription
 * 3. Particular Content Updates Subscription
 *
 * Benchmark's web Automations / Autoresponders then automatically
 * trigger and shoot the respective welcome / marketing emails.
 */
class BenchmarkService {
    /**
     * Check if Benchmark API is configured
     */
    static isConfigured() {
        const apiKey = (process.env.BENCHMARK_API_KEY || '').trim();
        return Boolean(apiKey && !apiKey.includes('placeholder') && apiKey.length > 5);
    }

    /**
     * Get API base URL
     */
    static getBaseUrl() {
        return (process.env.BENCHMARK_API_BASE_URL || 'https://clientapi.benchmarkemail.com').replace(/\/+$/, '');
    }

    /**
     * Get API Key / AuthToken
     */
    static getApiKey() {
        return (process.env.BENCHMARK_API_KEY || '').trim();
    }

    /**
     * Low-level HTTPS helper for Benchmark Email REST API v3
     */
    static async makeRequest(endpoint, method = 'GET', data = null) {
        if (!this.isConfigured()) {
            throw new Error('Benchmark API key is not configured in environment variables.');
        }

        const baseUrl = this.getBaseUrl();
        const fullUrl = new URL(endpoint.startsWith('/') ? endpoint : `/${endpoint}`, baseUrl);
        const apiKey = this.getApiKey();

        return new Promise((resolve, reject) => {
            const payload = data ? JSON.stringify(data) : null;
            const headers = {
                'AuthToken': apiKey,
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            };

            if (payload) {
                headers['Content-Length'] = Buffer.byteLength(payload);
            }

            const req = https.request(fullUrl, {
                method,
                headers,
                timeout: 10000
            }, (res) => {
                let responseBody = '';
                res.on('data', (chunk) => { responseBody += chunk; });
                res.on('end', () => {
                    let parsed = null;
                    try {
                        parsed = responseBody ? JSON.parse(responseBody) : {};
                    } catch (_) {
                        parsed = { raw: responseBody };
                    }

                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve({ success: true, statusCode: res.statusCode, data: parsed });
                    } else {
                        const errorMsg = parsed?.detail || parsed?.title || parsed?.message || `HTTP ${res.statusCode}`;
                        resolve({ success: false, statusCode: res.statusCode, error: errorMsg, details: parsed });
                    }
                });
            });

            req.on('timeout', () => {
                req.destroy();
                reject(new Error('Benchmark API request timed out after 10000ms'));
            });

            req.on('error', (err) => {
                reject(err);
            });

            if (payload) {
                req.write(payload);
            }
            req.end();
        });
    }

    /**
     * Retrieve all Contact Lists from Benchmark
     * Useful for checking connection and verifying List IDs
     */
    static async getContactLists() {
        try {
            console.log('[BenchmarkService] Fetching contact lists...');
            const result = await this.makeRequest('/Contact/', 'GET');
            return result;
        } catch (err) {
            console.error('[BenchmarkService] getContactLists error:', err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Add or update a contact in a specific Benchmark List
     * @param {Object} params
     * @param {string|number} params.listId - Benchmark List ID
     * @param {string} params.email - Recipient email
     * @param {string} [params.firstName] - First name
     * @param {string} [params.lastName] - Last name
     * @param {Object} [params.customFields] - Optional extra fields
     */
    static async addContactToList({ listId, email, firstName = '', lastName = '', customFields = {} }) {
        if (!listId) {
            return { success: false, error: 'Benchmark List ID is required.' };
        }
        if (!email || !email.includes('@')) {
            return { success: false, error: 'Valid email address is required.' };
        }

        const cleanEmail = email.trim().toLowerCase();
        const payload = {
            Data: {
                Email: cleanEmail,
                FirstName: (firstName || '').trim(),
                LastName: (lastName || '').trim(),
                EmailPerm: '1',
                ...customFields
            }
        };

        try {
            console.log(`[BenchmarkService] Syncing contact ${cleanEmail} to List #${listId}...`);
            const endpoint = `/Contact/${listId}/ContactDetails`;
            const result = await this.makeRequest(endpoint, 'POST', payload);

            const isStatusSuccess = String(result?.data?.Response?.Status) === '1';
            const hasErrors = result?.data?.Response?.Errors && result.data.Response.Errors.length > 0;

            if (result.success && isStatusSuccess && !hasErrors) {
                console.log(`[BenchmarkService] ✅ Contact ${cleanEmail} successfully synced to List #${listId} (ContactID: ${result.data?.Response?.Data?.ID})`);
                return { success: true, contactId: result.data?.Response?.Data?.ID, details: result.data };
            } else {
                const errMsg = result?.data?.Response?.Errors?.[0]?.Message || result.error || 'Failed to sync contact';
                console.warn(`[BenchmarkService] ⚠️ Sync contact warning for ${cleanEmail} on List #${listId}:`, errMsg);
                return { success: false, error: errMsg, details: result.data };
            }
        } catch (err) {
            console.error(`[BenchmarkService] Failed to sync contact ${cleanEmail} to List #${listId}:`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Normalize a category slug/name into a clean env-key suffix.
     * Example: "cloud-computing" -> "CLOUD_COMPUTING", "HRTech" -> "HRTECH"
     */
    static normalizeCategoryEnvSuffix(slugOrName = '') {
        return String(slugOrName || '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]+/g, '_')
            .replace(/^_+|_+$/g, '');
    }

    /**
     * Resolve a dedicated per-category Benchmark List ID.
     * Checks:
     * 1. BENCHMARK_LIST_ID_CAT_<SLUG> (e.g. BENCHMARK_LIST_ID_CAT_FINTECH)
     * 2. BENCHMARK_CATEGORY_LIST_IDS JSON map (optional, keyed by slugified category)
     * 3. Fallback BENCHMARK_LIST_ID_CATEGORY
     */
    static resolveCategoryListId(slugOrName = '') {
        const suffix = this.normalizeCategoryEnvSuffix(slugOrName);
        if (suffix) {
            const direct = (process.env[`BENCHMARK_LIST_ID_CAT_${suffix}`] || '').trim();
            if (direct) return direct;
        }

        const rawJson = (process.env.BENCHMARK_CATEGORY_LIST_IDS || '').trim();
        if (rawJson && suffix) {
            try {
                const map = JSON.parse(rawJson);
                const slugKey = String(slugOrName || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
                const mapped = map[slugKey] || map[String(slugOrName || '').toLowerCase().trim()] || map[suffix];
                if (mapped) return String(mapped).trim();
            } catch (_) {}
        }

        return (process.env.BENCHMARK_LIST_ID_CATEGORY || '').trim() || null;
    }

    /**
     * Determine destination List ID based on subscription type.
     * - General Newsletter -> BENCHMARK_LIST_ID_GENERAL (#24359602)
     * - Category / Topic   -> per-category list ID (BENCHMARK_LIST_ID_CAT_<SLUG>) or BENCHMARK_LIST_ID_CATEGORY
     * - Content Detail     -> BENCHMARK_LIST_ID_CONTENT
     */
    static resolveListId({ interestType, interestValue, source }) {
        const generalListId = (process.env.BENCHMARK_LIST_ID_GENERAL || process.env.BENCHMARK_LIST_ID || '').trim();
        const contentListId = (process.env.BENCHMARK_LIST_ID_CONTENT || '').trim();

        if (interestType === 'content' || source === 'content_detail') {
            return contentListId || null;
        }

        if (interestType === 'technology' || interestType === 'industry' || interestType === 'category' || interestType === 'tag') {
            return this.resolveCategoryListId(interestValue);
        }

        return generalListId;
    }

    /**
     * High-level sync helper for website subscriptions
     * Safely pushes the subscriber to Benchmark without crashing the caller.
     * For content_detail subscriptions, also syncs to the article's parent category list
     * (if configured) so the subscriber receives daily category RSS alerts and separate
     * welcomes when subscribing to articles in different categories.
     *
     * Field mapping (verified against TGS Benchmark starter CSV imports):
     * - Field18 (Notes)   = Topic Name (Category) or Content Title (Content)
     * - Field21 (Extra 3) = Topic Type (e.g. Technology Track) or Content Type (e.g. Blog)
     * - Field22 (Extra 4) = Topic Hub URL or Content Page URL
     */
    static async syncSubscriber({
        email,
        name,
        interestType = 'general',
        interestValue = 'all',
        source = 'homepage',
        contentTitle = '',
        contentType = '',
        targetUrl = '',
        parentCategorySlug = '',
        parentCategoryName = '',
        parentCategoryType = ''
    }) {
        if (!this.isConfigured()) {
            console.log('[BenchmarkService] Benchmark sync skipped: API key not configured.');
            return { success: false, skipped: true, reason: 'not_configured' };
        }

        // Parse Name into First and Last Name
        let firstName = '';
        let lastName = '';
        if (name && typeof name === 'string') {
            const parts = name.trim().split(/\s+/);
            firstName = parts[0] || '';
            lastName = parts.slice(1).join(' ') || '';
        }

        const siteBase = String(process.env.SITE_URL || 'https://tgstechinfo.com').replace(/\/+$/, '');
        const resolvedUrl = String(targetUrl || siteBase).trim();

        const targetListId = this.resolveListId({ interestType, interestValue, source });

        // Prepare Category / Content dynamic name for Benchmark Field18 ("Notes")
        let topicDisplay = 'Enterprise Technology';
        if (contentTitle && contentTitle.trim()) {
            topicDisplay = contentTitle.trim();
        } else if (interestValue && interestValue !== 'all' && interestValue !== 'general') {
            topicDisplay = interestValue.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        }

        // Prepare Field21 ("Extra 3") = Topic Type or Content Type
        let typeDisplay = 'Newsletter';
        if (source === 'content_detail' || interestType === 'content') {
            typeDisplay = String(contentType || 'Article').trim();
        } else if (interestType === 'industry') {
            typeDisplay = 'Industry Vertical';
        } else if (interestType === 'technology' || interestType === 'category' || interestType === 'tag') {
            typeDisplay = 'Technology Track';
        }

        const customFields = {
            Field18: topicDisplay,
            Field21: typeDisplay,
            Field22: resolvedUrl
        };

        let primaryRes = { success: false, skipped: true, reason: 'no_list_id_defined' };
        if (targetListId) {
            primaryRes = await this.addContactToList({
                listId: targetListId,
                email,
                firstName,
                lastName,
                customFields
            });
        } else {
            console.warn(`[BenchmarkService] Benchmark primary sync skipped: No target List ID for type="${interestType}", value="${interestValue}", source="${source}".`);
        }

        // Secondary sync: for article/content subscriptions, also add subscriber to the parent Category list
        // so they receive daily category RSS alerts and separate category welcomes across different categories.
        let parentCategorySync = null;
        if ((source === 'content_detail' || interestType === 'content') && (parentCategorySlug || parentCategoryName)) {
            const parentKey = parentCategorySlug || parentCategoryName;
            const parentListId = this.resolveCategoryListId(parentKey);
            if (parentListId && parentListId !== targetListId) {
                const parentDisplay = (parentCategoryName || parentKey)
                    .replace(/[-_]+/g, ' ')
                    .replace(/\b\w/g, c => c.toUpperCase());
                const parentTypeLabel = parentCategoryType === 'industry' ? 'Industry Vertical' : 'Technology Track';
                const cleanParentSlug = String(parentCategorySlug || parentCategoryName)
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '');
                const parentHubUrl = parentCategoryType === 'industry'
                    ? `${siteBase}/industry/${cleanParentSlug}`
                    : `${siteBase}/category/${cleanParentSlug}`;

                parentCategorySync = await this.addContactToList({
                    listId: parentListId,
                    email,
                    firstName,
                    lastName,
                    customFields: {
                        Field18: parentDisplay,
                        Field21: parentTypeLabel,
                        Field22: parentHubUrl
                    }
                });
                parentCategorySync.listId = parentListId;
                parentCategorySync.category = parentDisplay;
            }
        }

        const anySuccess = Boolean(primaryRes.success || (parentCategorySync && parentCategorySync.success));
        return {
            ...primaryRes,
            success: anySuccess,
            primarySynced: Boolean(primaryRes.success),
            parentCategorySync,
            listId: targetListId || (parentCategorySync && parentCategorySync.listId) || null,
            topicDisplay,
            typeDisplay,
            targetUrl: resolvedUrl
        };
    }

    /**
     * Create a Benchmark Broadcast Email Campaign draft for a newly published content item.
     * Broadcast campaigns send to EVERY subscriber on the list every time (unlike Automation Lite
     * SIGNUP triggers which only fire once per email per list).
     * Note: Benchmark REST API v3 creates the campaign draft; final send/schedule may require
     * dashboard confirmation depending on account anti-spam/compliance permissions.
     */
    static async createContentAlertCampaign({
        subject,
        campaignName = '',
        htmlContent = '',
        listId = '',
        fromName = 'TGS Tech Info',
        fromEmail = '',
        replyEmail = ''
    }) {
        if (!this.isConfigured()) {
            return { success: false, skipped: true, reason: 'not_configured' };
        }

        const targetListId = String(
            listId ||
            process.env.BENCHMARK_LIST_ID_CONTENT_ALERTS ||
            process.env.BENCHMARK_LIST_ID_GENERAL ||
            ''
        ).trim();

        if (!targetListId) {
            return { success: false, skipped: true, reason: 'no_content_alert_list_id' };
        }

        const senderEmail = String(fromEmail || process.env.EMAIL_FROM || 'info@tgstechinfo.com').trim();
        const safeName = String(campaignName || subject || `TGS Alert ${new Date().toISOString().slice(0, 10)}`).trim().slice(0, 95);

        const payload = {
            Detail: {
                Name: safeName,
                Subject: String(subject || safeName).trim().slice(0, 150),
                FromName: String(fromName || 'TGS Tech Info').trim(),
                FromEmail: senderEmail,
                ReplyEmail: String(replyEmail || senderEmail).trim(),
                EmailType: 'HTML',
                TemplateCode: htmlContent,
                ContactLists: [{ ID: targetListId, IsSegment: '0' }]
            }
        };

        try {
            console.log(`[BenchmarkService] Creating Broadcast Campaign "${safeName}" for List #${targetListId}...`);
            const result = await this.makeRequest('/Emails/', 'POST', payload);
            const emailId = result?.data?.Response?.Data?.ID || result?.data?.Response?.Data?.id;
            const isStatusSuccess = String(result?.data?.Response?.Status) === '1';

            if (result.success && (isStatusSuccess || emailId)) {
                console.log(`[BenchmarkService] ✅ Created Benchmark Campaign draft #${emailId || 'unknown'} for List #${targetListId}.`);
                return { success: true, emailId, listId: targetListId, details: result.data };
            }

            const errMsg = result?.data?.Response?.Errors?.[0]?.Message || result.error || 'Failed to create campaign';
            console.warn('[BenchmarkService] ⚠️ Create campaign warning:', errMsg);
            return { success: false, error: errMsg, details: result.data };
        } catch (err) {
            console.error('[BenchmarkService] createContentAlertCampaign error:', err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * High-level sync helper for newly registered website users
     */
    static async syncRegisteredUser({ email, firstName, lastName, company, jobTitle, country }) {
        if (!this.isConfigured()) {
            console.log('[BenchmarkService] Benchmark registration sync skipped: API key not configured.');
            return { success: false, skipped: true, reason: 'not_configured' };
        }

        const targetListId = (process.env.BENCHMARK_LIST_ID_GENERAL || process.env.BENCHMARK_LIST_ID || '').trim();
        if (!targetListId) {
            console.warn('[BenchmarkService] Benchmark registration sync skipped: No target List ID defined in environment.');
            return { success: false, skipped: true, reason: 'no_list_id_defined' };
        }

        const customFields = {};
        if (company) customFields.Field1 = company;
        if (jobTitle) customFields.Field2 = jobTitle;
        if (country) customFields.Country = country;

        const syncResult = await this.addContactToList({
            listId: targetListId,
            email,
            firstName: firstName || '',
            lastName: lastName || '',
            customFields
        });

        return {
            ...syncResult,
            listId: targetListId
        };
    }

    /**
     * Find an existing contact inside a specific Benchmark list by email
     */
    static async findContactInList(listId, email) {
        if (!listId || !email) return null;
        const cleanEmail = email.trim().toLowerCase();
        try {
            const endpoint = `/Contact/${listId}/ContactDetails?Search=${encodeURIComponent(cleanEmail)}&PageSize=10`;
            const result = await this.makeRequest(endpoint, 'GET');
            const rows = result?.data?.Response?.Data;
            if (Array.isArray(rows)) {
                const exact = rows.find(c => String(c.Email || '').trim().toLowerCase() === cleanEmail);
                if (exact && (exact.ID || exact.id)) {
                    return { id: exact.ID || exact.id, contact: exact };
                }
            }
            return null;
        } catch (err) {
            console.warn(`[BenchmarkService] findContactInList warning (${cleanEmail}):`, err.message);
            return null;
        }
    }

    /**
     * Delete a contact from a specific Benchmark list (used before re-adding to re-trigger automations)
     */
    static async deleteContactFromList(listId, contactId) {
        if (!listId || !contactId) return { success: false, error: 'listId and contactId required' };
        try {
            const endpoint = `/Contact/${listId}/ContactDetails/${contactId}`;
            const result = await this.makeRequest(endpoint, 'DELETE');
            const isStatusSuccess = String(result?.data?.Response?.Status) === '1' || result.statusCode === 200 || result.statusCode === 204;
            if (result.success && isStatusSuccess) {
                console.log(`[BenchmarkService] 🗑️ Removed contact #${contactId} from List #${listId} for fresh re-add.`);
                return { success: true };
            }
            const errMsg = result?.data?.Response?.Errors?.[0]?.Message || result.error || 'Failed to delete contact';
            console.warn(`[BenchmarkService] ⚠️ Delete contact #${contactId} warning:`, errMsg);
            return { success: false, error: errMsg };
        } catch (err) {
            console.warn(`[BenchmarkService] deleteContactFromList error (#${contactId}):`, err.message);
            return { success: false, error: err.message };
        }
    }

    /**
     * Resolve destination Benchmark List ID for a gated resource download.
     * Routes each resource type to its own dedicated list so the same email
     * can receive 1 eBook + 1 Whitepaper + 1 Case Study from Benchmark Automation Lite.
     * Falls back to BENCHMARK_LIST_ID_RESOURCES if a type-specific list ID is unset.
     */
    static resolveResourceListId(resourceType = '') {
        const normalized = String(resourceType || '').trim().toLowerCase().replace(/[-_]+/g, ' ');
        const fallbackListId = (process.env.BENCHMARK_LIST_ID_RESOURCES || '').trim();

        if (normalized.includes('ebook') || normalized.includes('e book')) {
            return (process.env.BENCHMARK_LIST_ID_EBOOK || '').trim() || fallbackListId;
        }
        if (normalized.includes('whitepaper') || normalized.includes('white paper')) {
            return (process.env.BENCHMARK_LIST_ID_WHITEPAPER || '').trim() || fallbackListId;
        }
        if (normalized.includes('case study') || normalized.includes('casestudy')) {
            return (process.env.BENCHMARK_LIST_ID_CASE_STUDY || '').trim() || fallbackListId;
        }

        return fallbackListId;
    }

    /**
     * Sync an eBook / Whitepaper / Case Study lead to its dedicated Benchmark list.
     * Supports Delete + Re-Add on the trigger list so Benchmark can attempt to re-fire
     * the Automation email on repeat requests (note: Benchmark Automation Lite SIGNUP
     * triggers may still only send once per email per list).
     *
     * Environment variables (all optional except API key & list ID):
     * - BENCHMARK_LIST_ID_EBOOK              (dedicated eBook trigger list ID)
     * - BENCHMARK_LIST_ID_WHITEPAPER         (dedicated Whitepaper trigger list ID)
     * - BENCHMARK_LIST_ID_CASE_STUDY         (dedicated Case Study trigger list ID)
     * - BENCHMARK_LIST_ID_RESOURCES          (fallback trigger list ID)
     * - BENCHMARK_LIST_ID_RESOURCES_ARCHIVE  (optional master archive list, never deleted from)
     * - BENCHMARK_FIELD_RESOURCE_TITLE       (default: Field18 - Notes)
     * - BENCHMARK_FIELD_PDF_URL              (default: Field21 - Extra 3)
     * - BENCHMARK_FIELD_RESOURCE_TYPE        (default: Field22 - Extra 4)
     */
    static async syncResourceLead({
        email,
        name = '',
        resourceType = 'Resource',
        title = '',
        downloadUrl = '',
        company = '',
        jobTitle = '',
        phone = '',
        forceReAdd = true
    }) {
        if (!this.isConfigured()) {
            console.log('[BenchmarkService] Resource lead sync skipped: API key not configured.');
            return { success: false, skipped: true, reason: 'not_configured' };
        }

        const triggerListId = this.resolveResourceListId(resourceType);
        if (!triggerListId) {
            console.warn(`[BenchmarkService] Resource lead sync skipped: No Benchmark list ID configured for "${resourceType}".`);
            return { success: false, skipped: true, reason: 'no_resource_list_id' };
        }

        if (!email || !email.includes('@')) {
            return { success: false, skipped: true, reason: 'invalid_email' };
        }

        const cleanEmail = email.trim().toLowerCase();
        let firstName = '';
        let lastName = '';
        if (name && typeof name === 'string') {
            const parts = name.trim().split(/\s+/);
            firstName = parts[0] || '';
            lastName = parts.slice(1).join(' ') || '';
        }

        const titleField = (process.env.BENCHMARK_FIELD_RESOURCE_TITLE || 'Field18').trim();
        const urlField = (process.env.BENCHMARK_FIELD_PDF_URL || 'Field21').trim();
        const typeField = (process.env.BENCHMARK_FIELD_RESOURCE_TYPE || 'Field22').trim();

        const customFields = {};
        if (company) customFields.Field9 = String(company).trim();
        if (jobTitle) customFields.Field10 = String(jobTitle).trim();
        if (phone) customFields.Field6 = String(phone).trim();
        customFields[titleField] = String(title || 'Requested Resource').trim();
        customFields[urlField] = String(downloadUrl || '').trim();
        customFields[typeField] = String(resourceType || 'Resource').trim();

        // 1. Optional: keep permanent record in archive list (never deleted)
        const archiveListId = (process.env.BENCHMARK_LIST_ID_RESOURCES_ARCHIVE || '').trim();
        if (archiveListId && archiveListId !== triggerListId) {
            this.addContactToList({
                listId: archiveListId,
                email: cleanEmail,
                firstName,
                lastName,
                customFields
            }).catch(err => console.warn('[BenchmarkService] Archive list sync warning:', err.message));
        }

        // 2. Delete + Re-Add on trigger list so repeat downloads re-fire Benchmark Automation
        let reAdded = false;
        if (forceReAdd) {
            const existing = await this.findContactInList(triggerListId, cleanEmail);
            if (existing && existing.id) {
                const delRes = await this.deleteContactFromList(triggerListId, existing.id);
                if (delRes.success) {
                    reAdded = true;
                    // Brief pause so Benchmark registers removal before re-adding
                    await new Promise(resolve => setTimeout(resolve, 600));
                }
            }
        }

        // 3. Add contact with fresh dynamic PDF title/URL/type fields
        const addRes = await this.addContactToList({
            listId: triggerListId,
            email: cleanEmail,
            firstName,
            lastName,
            customFields
        });

        return {
            ...addRes,
            listId: triggerListId,
            reAdded,
            resourceType,
            mappedFields: { titleField, urlField, typeField }
        };
    }

    /**
     * Sync a Contact Us inquiry to the dedicated Benchmark Contact Us list.
     * Field mapping (verified against TGS Benchmark starter CSV imports):
     * - Field18 (Notes)   = Inquiry Subject
     * - Field21 (Extra 3) = Inquiry Category
     * - Field22 (Extra 4) = Company (or 'N/A')
     * - Field9  (Company Name) = Company
     *
     * Environment variables:
     * - BENCHMARK_LIST_ID_CONTACT         (dedicated Contact Us list ID)
     * - BENCHMARK_CONTACT_EMAIL_ACTIVE    (set to true once Automation is active)
     */
    static async syncContactLead({
        email,
        name = '',
        company = '',
        category = 'general',
        subject = '',
        forceReAdd = true
    }) {
        if (!this.isConfigured()) {
            console.log('[BenchmarkService] Contact lead sync skipped: API key not configured.');
            return { success: false, skipped: true, reason: 'not_configured' };
        }

        const triggerListId = (process.env.BENCHMARK_LIST_ID_CONTACT || '').trim();
        if (!triggerListId) {
            console.warn('[BenchmarkService] Contact lead sync skipped: BENCHMARK_LIST_ID_CONTACT not configured.');
            return { success: false, skipped: true, reason: 'no_contact_list_id' };
        }

        if (!email || !email.includes('@')) {
            return { success: false, skipped: true, reason: 'invalid_email' };
        }

        const cleanEmail = email.trim().toLowerCase();
        let firstName = '';
        let lastName = '';
        if (name && typeof name === 'string') {
            const parts = name.trim().split(/\s+/);
            firstName = parts[0] || '';
            lastName = parts.slice(1).join(' ') || '';
        }

        const companyDisplay = String(company || '').trim() || 'N/A';
        const categoryDisplay = String(category || 'general').trim().replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        const subjectDisplay = String(subject || 'Website Inquiry').trim();

        const customFields = {
            Field18: subjectDisplay,
            Field21: categoryDisplay,
            Field22: companyDisplay
        };
        if (companyDisplay !== 'N/A') {
            customFields.Field9 = companyDisplay;
        }

        let reAdded = false;
        if (forceReAdd) {
            const existing = await this.findContactInList(triggerListId, cleanEmail);
            if (existing && existing.id) {
                const delRes = await this.deleteContactFromList(triggerListId, existing.id);
                if (delRes.success) {
                    reAdded = true;
                    await new Promise(resolve => setTimeout(resolve, 600));
                }
            }
        }

        const addRes = await this.addContactToList({
            listId: triggerListId,
            email: cleanEmail,
            firstName,
            lastName,
            customFields
        });

        return {
            ...addRes,
            listId: triggerListId,
            reAdded
        };
    }
}

module.exports = BenchmarkService;
