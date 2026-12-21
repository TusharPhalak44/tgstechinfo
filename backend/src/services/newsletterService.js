const crypto = require('crypto');
const { pool } = require('../config/database');
const { getNowInIST } = require('../utils/dateHelper');
const { getFrontendUrl } = require('../utils/urlHelper');
const { extractNameFromEmail } = require('../config/email');
const {
    renderGeneralWelcomeEmail,
    renderTopicWelcomeEmail,
    renderContentSpecificWelcomeEmail
} = require('./welcomeEmailTemplates');

/**
 * Format topic or category slug into clean readable title
 * e.g. "artificial-intelligence" -> "Artificial Intelligence", "saas" -> "SaaS"
 */
function formatTopicName(value) {
    if (!value || value === 'all' || value === 'general') return 'Newsletter';
    const words = String(value).replace(/[-_]+/g, ' ').trim().split(/\s+/);
    return words.map(w => {
        const upper = w.toUpperCase();
        if (['AI', 'ML', 'IT', 'IOT', 'HR', 'BFSI', 'SAAS', 'B2B', 'CRM', 'ERP', 'API', 'UI', 'UX', 'SEO', 'FINTECH'].includes(upper)) {
            return upper;
        }
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    }).join(' ');
}

class NewsletterService {
    /**
     * Centralized Subscriber Handler for All Website Touchpoints
     * Strict duplicate prevention:
     * - General newsletter: once subscribed (homepage, footer, insight, resources), duplicate attempts show "already subscribed"
     * - Technology & Industry topics: allows subscribing to DIFFERENT topics, but blocks duplicate subscriptions to the SAME topic
     */
    static async subscribe({
        email,
        name = null,
        source = 'homepage',
        source_page_url = null,
        source_page_title = null,
        interest_type = 'general',
        interest_value = 'all',
        content_id = null,
        content_type = null,
        ip_address = null,
        user_agent = null
    }) {
        if (!email || typeof email !== 'string' || !email.includes('@')) {
            throw new Error('A valid email address is required.');
        }

        const normalizedEmail = email.trim().toLowerCase();
        const extractedName = extractNameFromEmail(normalizedEmail);
        const greetingName = (typeof name === 'string' && name.trim()) 
            ? name.trim() 
            : (extractedName || 'there');

        const frontendUrl = getFrontendUrl();
        const currentIstTime = getNowInIST();

        // 1. Normalize requested interest
        const hasSpecificTopic = Boolean(
            interest_value && 
            String(interest_value).trim() && 
            String(interest_value).trim().toLowerCase() !== 'all' && 
            String(interest_value).trim().toLowerCase() !== 'general'
        );

        const normalizedInterestType = ['technology', 'industry'].includes(interest_type)
            ? interest_type
            : (hasSpecificTopic ? 'technology' : 'general');
            
        const normalizedInterestValue = hasSpecificTopic
            ? String(interest_value).trim().toLowerCase()
            : 'all';

        // 2. Check if subscriber already exists in newsletter_subscribers
        const [existing] = await pool.query(
            'SELECT * FROM newsletter_subscribers WHERE email = ?',
            [normalizedEmail]
        );

        let subscriber = null;
        let isNewSubscriber = false;
        let wasReactivated = false;

        if (existing.length > 0) {
            subscriber = existing[0];
            const token = subscriber.unsubscribe_token || crypto.randomBytes(32).toString('hex');

            if (!subscriber.is_active) {
                // Reactivate previously unsubscribed user
                await pool.query(
                    `UPDATE newsletter_subscribers 
                     SET is_active = 1, unsubscribed_at = NULL, unsubscribe_reason = NULL, 
                         name = COALESCE(?, name), unsubscribe_token = ?, last_active_source = ? 
                     WHERE id = ?`,
                    [greetingName !== 'there' ? greetingName : null, token, source, subscriber.id]
                );
                wasReactivated = true;
                subscriber.is_active = 1;
            } else if (greetingName && greetingName !== 'there' && !subscriber.name) {
                await pool.query(
                    'UPDATE newsletter_subscribers SET name = ?, last_active_source = ? WHERE id = ?',
                    [greetingName, source, subscriber.id]
                );
            }
            subscriber.unsubscribe_token = token;
        }

        // 3. Strict Duplicate Check for Active Subscribers (when not reactivating)
        if (subscriber && subscriber.is_active && !wasReactivated) {
            // Case A: General Newsletter subscription attempt (only when interest is explicitly general/all)
            if (!hasSpecificTopic && (normalizedInterestType === 'general' || normalizedInterestValue === 'all')) {
                const [genInterests] = await pool.query(
                    `SELECT id FROM newsletter_subscription_interests 
                     WHERE subscriber_id = ? AND interest_type = 'general' AND interest_value = 'all' AND is_active = 1`,
                    [subscriber.id]
                );

                if (genInterests.length > 0 || subscriber.preferences_general_alerts) {
                    // Log touchpoint activity even if already subscribed
                    await pool.query(
                        `INSERT INTO newsletter_subscription_activities 
                         (subscriber_id, subscription_source, source_page_url, source_page_title, interest_type, interest_value, content_id, content_type, ip_address, user_agent, created_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            subscriber.id,
                            source,
                            source_page_url ? String(source_page_url).slice(0, 1000) : null,
                            source_page_title ? String(source_page_title).slice(0, 500) : null,
                            'general',
                            'all',
                            content_id ? parseInt(content_id, 10) : null,
                            content_type ? String(content_type).slice(0, 50) : null,
                            ip_address || null,
                            user_agent || null,
                            currentIstTime
                        ]
                    ).catch(() => {});

                    return {
                        success: false,
                        alreadySubscribed: true,
                        interest_type: 'general',
                        interest_value: 'all',
                        message: 'This email address is already subscribed to our newsletter.'
                    };
                }
            }

            // Case B: Category / Technology / Industry Specific Subscription attempt
            if (hasSpecificTopic) {
                const [topicInterests] = await pool.query(
                    `SELECT id FROM newsletter_subscription_interests 
                     WHERE subscriber_id = ? AND LOWER(interest_value) = ? AND is_active = 1`,
                    [subscriber.id, normalizedInterestValue]
                );

                if (topicInterests.length > 0) {
                    const formattedTopic = formatTopicName(normalizedInterestValue);

                    // Log touchpoint activity
                    await pool.query(
                        `INSERT INTO newsletter_subscription_activities 
                         (subscriber_id, subscription_source, source_page_url, source_page_title, interest_type, interest_value, content_id, content_type, ip_address, user_agent, created_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            subscriber.id,
                            source,
                            source_page_url ? String(source_page_url).slice(0, 1000) : null,
                            source_page_title ? String(source_page_title).slice(0, 500) : null,
                            normalizedInterestType,
                            normalizedInterestValue,
                            content_id ? parseInt(content_id, 10) : null,
                            content_type ? String(content_type).slice(0, 50) : null,
                            ip_address || null,
                            user_agent || null,
                            currentIstTime
                        ]
                    ).catch(() => {});

                    return {
                        success: false,
                        alreadySubscribed: true,
                        interest_type: normalizedInterestType,
                        interest_value: normalizedInterestValue,
                        topic_name: formattedTopic,
                        message: `This email is already subscribed to ${formattedTopic} updates.`
                    };
                }
            }
        }

        // 4. Create New Subscriber record if not existing
        if (!subscriber) {
            const unsubscribeToken = crypto.randomBytes(32).toString('hex');
            const [insertResult] = await pool.query(
                `INSERT INTO newsletter_subscribers 
                 (email, name, unsubscribe_token, is_active, last_active_source, created_at) 
                 VALUES (?, ?, ?, 1, ?, ?)`,
                [
                    normalizedEmail,
                    greetingName !== 'there' ? greetingName : null,
                    unsubscribeToken,
                    source,
                    currentIstTime
                ]
            );
            subscriber = {
                id: insertResult.insertId,
                email: normalizedEmail,
                name: greetingName,
                unsubscribe_token: unsubscribeToken,
                is_active: 1
            };
            isNewSubscriber = true;
        }

        // Ensure subscriber alert preferences are enabled
        await pool.query(
            `UPDATE newsletter_subscribers 
             SET is_active = 1, preferences_instant_alerts = 1, preferences_technology_alerts = 1, preferences_industry_alerts = 1, preferences_general_alerts = 1 
             WHERE id = ?`,
            [subscriber.id]
        ).catch(() => {});

        // 5. Register Topic / Category / General Interest in newsletter_subscription_interests
        await pool.query(
            `INSERT INTO newsletter_subscription_interests 
             (subscriber_id, interest_type, interest_value, is_active) 
             VALUES (?, ?, ?, 1)
             ON DUPLICATE KEY UPDATE is_active = 1, updated_at = CURRENT_TIMESTAMP`,
            [subscriber.id, normalizedInterestType, normalizedInterestValue]
        );

        // If user subscribed from a general source, ensure 'general' / 'all' interest is recorded
        if (normalizedInterestType === 'general' || ['homepage', 'footer', 'general_form'].includes(source)) {
            await pool.query(
                `INSERT INTO newsletter_subscription_interests 
                 (subscriber_id, interest_type, interest_value, is_active) 
                 VALUES (?, 'general', 'all', 1)
                 ON DUPLICATE KEY UPDATE is_active = 1`,
                [subscriber.id]
            );
        }

        // 6. Record Activity History in newsletter_subscription_activities (Preserves multi-page touchpoint history)
        await pool.query(
            `INSERT INTO newsletter_subscription_activities 
             (subscriber_id, subscription_source, source_page_url, source_page_title, interest_type, interest_value, content_id, content_type, ip_address, user_agent, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                subscriber.id,
                source,
                source_page_url ? String(source_page_url).slice(0, 1000) : null,
                source_page_title ? String(source_page_title).slice(0, 500) : null,
                normalizedInterestType,
                normalizedInterestValue,
                content_id ? parseInt(content_id, 10) : null,
                content_type ? String(content_type).slice(0, 50) : null,
                ip_address || null,
                user_agent || null,
                currentIstTime
            ]
        );

        // 7. Generate & Enqueue Appropriate Dynamic Welcome Email
        const unsubscribeUrl = `${frontendUrl}/unsubscribe?token=${subscriber.unsubscribe_token}&email=${encodeURIComponent(normalizedEmail)}`;
        const preferencesUrl = `${frontendUrl}/subscriber-preferences?token=${subscriber.unsubscribe_token}&email=${encodeURIComponent(normalizedEmail)}`;

        let welcomeEmailHtml = '';
        let welcomeSubject = '';
        let jobType = 'welcome_general';

        if (source === 'content_detail' && source_page_title) {
            // Template 3: Content-Specific Welcome Email
            welcomeSubject = `Thanks for Subscribing! More ${source_page_title.slice(0, 40)} Insights Coming Your Way`;
            welcomeEmailHtml = renderContentSpecificWelcomeEmail({
                name: greetingName,
                contentTitle: source_page_title,
                contentType: content_type || 'Article',
                categoryName: normalizedInterestValue !== 'all' ? normalizedInterestValue.replace(/-/g, ' ').toUpperCase() : 'Enterprise Tech',
                frontendUrl,
                unsubscribeUrl,
                preferencesUrl,
                subscriberId: subscriber.id
            });
            jobType = 'welcome_content';
        } else if (normalizedInterestType === 'technology' || normalizedInterestType === 'industry') {
            // Template 2: Technology / Industry Welcome Email
            const formattedTopic = formatTopicName(normalizedInterestValue);
            welcomeSubject = `Your Weekly ${formattedTopic} Insights Start Here`;
            welcomeEmailHtml = renderTopicWelcomeEmail({
                name: greetingName,
                topicType: normalizedInterestType,
                topicName: formattedTopic,
                frontendUrl,
                unsubscribeUrl,
                preferencesUrl,
                subscriberId: subscriber.id
            });
            jobType = 'welcome_topic';
        } else {
            // Template 1: General Welcome Email
            welcomeSubject = `Welcome to TGS Tech Info | Your Weekly Tech Intelligence Starts Here`;
            welcomeEmailHtml = renderGeneralWelcomeEmail({
                name: greetingName,
                frontendUrl,
                unsubscribeUrl,
                preferencesUrl,
                subscriberId: subscriber.id
            });
            jobType = 'welcome_general';
        }

        // 6b. Sync to Benchmark Email (Marketing / Subscription Lists)
        let benchmarkSynced = false;
        let benchmarkPrimarySynced = false;
        const siteBaseUrl = String(process.env.SITE_URL || frontendUrl || 'https://tgstechinfo.com').replace(/\/+$/, '');
        const resolvedTopicPath = normalizedInterestType === 'industry'
            ? `/industry/${encodeURIComponent(normalizedInterestValue)}`
            : (normalizedInterestType === 'technology' ? `/category/${encodeURIComponent(normalizedInterestValue)}` : '');
        const resolvedTargetUrl = (source === 'content_detail' && reqUrlFallback(source_page_url, siteBaseUrl))
            || (resolvedTopicPath ? `${siteBaseUrl}${resolvedTopicPath}` : siteBaseUrl);

        function reqUrlFallback(candidate, base) {
            if (!candidate || typeof candidate !== 'string') return '';
            const trimmed = candidate.trim();
            if (/^https?:\/\//i.test(trimmed)) return trimmed;
            if (trimmed.startsWith('/')) return `${base}${trimmed}`;
            return '';
        }

        // Resolve parent category for content_detail subscriptions so the subscriber also joins
        // that category's Benchmark list (for daily category RSS alerts & cross-category welcomes).
        let parentCategorySlug = normalizedInterestValue !== 'all' ? normalizedInterestValue : '';
        let parentCategoryName = '';
        let parentCategoryType = normalizedInterestType === 'industry' ? 'industry' : 'technology';

        if (source === 'content_detail' && content_id) {
            try {
                const [catRows] = await pool.query(
                    `SELECT cat.slug, cat.name, cat.type
                     FROM contents c
                     LEFT JOIN categories cat ON c.category_id = cat.id
                     WHERE c.id = ? LIMIT 1`,
                    [content_id]
                );
                if (catRows && catRows[0] && (catRows[0].slug || catRows[0].name)) {
                    parentCategorySlug = catRows[0].slug || catRows[0].name;
                    parentCategoryName = catRows[0].name || catRows[0].slug;
                    parentCategoryType = catRows[0].type || 'technology';
                }
            } catch (catErr) {
                console.warn('[NewsletterService] Parent category lookup warning:', catErr.message);
            }
        }

        try {
            const BenchmarkService = require('./benchmarkService');
            if (BenchmarkService.isConfigured()) {
                const syncRes = await BenchmarkService.syncSubscriber({
                    email: normalizedEmail,
                    name: greetingName,
                    interestType: normalizedInterestType,
                    interestValue: normalizedInterestValue,
                    source,
                    contentTitle: source_page_title || '',
                    contentType: content_type || '',
                    targetUrl: resolvedTargetUrl,
                    parentCategorySlug,
                    parentCategoryName,
                    parentCategoryType
                });
                if (syncRes && syncRes.success) {
                    benchmarkSynced = true;
                    benchmarkPrimarySynced = Boolean(syncRes.primarySynced);
                    console.log(`[NewsletterService] ✅ Synced ${normalizedEmail} to Benchmark List #${syncRes.listId}` +
                        (syncRes.parentCategorySync?.success ? ` (+ parent category "${syncRes.parentCategorySync.category}" List #${syncRes.parentCategorySync.listId})` : ''));
                }
            }
        } catch (bmErr) {
            console.warn('[NewsletterService] Benchmark sync warning (non-fatal):', bmErr.message);
        }

        // 7b. Welcome Email Dispatch Logic:
        // - General Newsletter: Benchmark List #24359602 when BENCHMARK_WELCOME_AUTOMATION_ACTIVE=true
        // - Category / Topic Welcome: Benchmark per-category (or fallback) list when BENCHMARK_CATEGORY_EMAIL_ACTIVE=true & synced
        // - Content-Specific Welcome: Benchmark Content list when BENCHMARK_CONTENT_EMAIL_ACTIVE=true & primary list synced
        const isBenchmarkWelcomeActive = String(process.env.BENCHMARK_WELCOME_AUTOMATION_ACTIVE || '').toLowerCase() === 'true';
        const isBenchmarkCategoryActive = String(process.env.BENCHMARK_CATEGORY_EMAIL_ACTIVE || '').toLowerCase() === 'true';
        const isBenchmarkContentActive = String(process.env.BENCHMARK_CONTENT_EMAIL_ACTIVE || '').toLowerCase() === 'true';

        const skipHostingerWelcome =
            (jobType === 'welcome_general' && isBenchmarkWelcomeActive) ||
            (jobType === 'welcome_topic' && isBenchmarkCategoryActive && benchmarkPrimarySynced) ||
            (jobType === 'welcome_content' && isBenchmarkContentActive && benchmarkPrimarySynced);

        if (skipHostingerWelcome) {
            console.log(`[NewsletterService] ✅ ${jobType} handled by Benchmark Automation for ${normalizedEmail}. Hostinger welcome queue skipped.`);
        } else {
            // Enqueue Category-Specific or Content-Specific Welcome Email
            await pool.query(
                `INSERT INTO newsletter_email_queue 
                 (subscriber_id, recipient_email, recipient_name, subject, html_content, job_type, status, created_at) 
                 VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
                [
                    subscriber.id,
                    normalizedEmail,
                    greetingName,
                    welcomeSubject,
                    welcomeEmailHtml,
                    jobType,
                    currentIstTime
                ]
            );

            // Trigger immediate background dispatch
            const { processEmailQueue } = require('./emailQueueWorker');
            setImmediate(() => {
                processEmailQueue().catch(err => console.warn('[NewsletterService] Queue trigger note:', err.message));
            });
            console.log(`[NewsletterService] 🚀 Specific ${jobType} email queued for ${normalizedEmail} (Subject: "${welcomeSubject}")`);
        }

        const formattedTopic = formatTopicName(normalizedInterestValue);

        // Send admin notification to info@tgstechinfo.com for new/reactivated/new-topic subscriptions (non-blocking)
        setImmediate(() => {
            const { sendAdminLeadAlert, escapeHtml } = require('../config/email');
            const subTypeLabel = normalizedInterestType === 'general'
                ? 'General Newsletter'
                : `${formattedTopic} (${normalizedInterestType})`;
            const safeSubEmail = escapeHtml(normalizedEmail);
            sendAdminLeadAlert({
                badge: wasReactivated ? 'Newsletter Reactivated' : 'New Newsletter Subscriber',
                subject: `[TGS Lead] Newsletter (${subTypeLabel}): ${normalizedEmail}`,
                headerTitle: wasReactivated ? 'Newsletter Subscription Reactivated' : 'New Newsletter Subscription',
                headerSubtitle: 'Admin Subscriber Alert',
                intro: 'A visitor just subscribed to the newsletter on <strong>TGS Tech Info</strong>.',
                rows: [
                    { label: 'Email', value: `<a href="mailto:${safeSubEmail}" style="color:#0284C7;text-decoration:underline;">${safeSubEmail}</a>`, raw: true },
                    { label: 'Name', value: greetingName && greetingName !== 'there' ? greetingName : 'Not provided' },
                    { label: 'Subscription Type', value: subTypeLabel },
                    { label: 'Source', value: source },
                    { label: 'Page Title', value: source_page_title || '' },
                    { label: 'Page URL', value: source_page_url || '' },
                    { label: 'Content Type', value: content_type || '' },
                    { label: 'Subscribed At (IST)', value: currentIstTime }
                ],
                adminUrl: `${frontendUrl.includes('localhost') ? 'https://tgstechinfo.com' : frontendUrl}/admin`,
                buttonText: 'View Subscribers'
            }).catch(err => console.warn('[NewsletterService] Admin alert warning:', err.message));
        });

        let successMessage = '';
        if (wasReactivated) {
            successMessage = 'Welcome back! Your newsletter subscription has been reactivated.';
        } else if (normalizedInterestType === 'technology' || normalizedInterestType === 'industry') {
            successMessage = `Successfully subscribed to ${formattedTopic} updates! We have sent a confirmation email to your inbox.`;
        } else {
            successMessage = 'Thank you for subscribing to our newsletter! We have sent a welcome briefing to your email.';
        }

        return {
            success: true,
            alreadySubscribed: false,
            isNewSubscriber,
            wasReactivated,
            newTopicAdded: !isNewSubscriber && !wasReactivated,
            interest_type: normalizedInterestType,
            interest_value: normalizedInterestValue,
            topic_name: formattedTopic,
            message: successMessage
        };
    }

    /**
     * Retrieve Preferences & Active Interests by Token or Email
     */
    static async getPreferences(tokenOrEmail) {
        if (!tokenOrEmail) return null;
        const normalized = String(tokenOrEmail).trim().toLowerCase();

        const [subs] = await pool.query(
            'SELECT * FROM newsletter_subscribers WHERE unsubscribe_token = ? OR LOWER(email) = ? LIMIT 1',
            [normalized, normalized]
        );

        if (subs.length === 0) return null;
        const sub = subs[0];

        // Fetch registered interests
        const [interests] = await pool.query(
            `SELECT interest_type, interest_value, is_active, created_at 
             FROM newsletter_subscription_interests 
             WHERE subscriber_id = ?`,
            [sub.id]
        );

        // Fetch available taxonomy from categories table for easy selection in preferences UI
        const [categories] = await pool.query(
            `SELECT id, name, slug, type FROM categories ORDER BY name ASC`
        );

        const technologies = categories.filter(c => c.type === 'technology');
        const industries = categories.filter(c => c.type === 'industry');

        return {
            subscriber: {
                id: sub.id,
                email: sub.email,
                name: sub.name,
                is_active: sub.is_active,
                preferences_instant_alerts: Boolean(sub.preferences_instant_alerts),
                preferences_weekly_digest: Boolean(sub.preferences_weekly_digest),
                preferences_general_alerts: Boolean(sub.preferences_general_alerts),
                preferences_technology_alerts: Boolean(sub.preferences_technology_alerts),
                preferences_industry_alerts: Boolean(sub.preferences_industry_alerts),
                created_at: sub.created_at
            },
            interests,
            availableTopics: {
                technologies,
                industries
            }
        };
    }

    /**
     * Update Subscriber Preferences and Topics
     */
    static async updatePreferences(tokenOrEmail, preferencesData = {}, selectedTopics = []) {
        if (!tokenOrEmail) throw new Error('Verification token or email is required.');
        const normalized = String(tokenOrEmail).trim().toLowerCase();

        const [subs] = await pool.query(
            'SELECT id FROM newsletter_subscribers WHERE unsubscribe_token = ? OR LOWER(email) = ? LIMIT 1',
            [normalized, normalized]
        );

        if (subs.length === 0) throw new Error('Subscriber not found.');
        const subscriberId = subs[0].id;

        // 1. Update preference flags
        const updateFields = [];
        const updateVals = [];

        if (preferencesData.preferences_instant_alerts !== undefined) {
            updateFields.push('preferences_instant_alerts = ?');
            updateVals.push(preferencesData.preferences_instant_alerts ? 1 : 0);
        }
        if (preferencesData.preferences_weekly_digest !== undefined) {
            updateFields.push('preferences_weekly_digest = ?');
            updateVals.push(preferencesData.preferences_weekly_digest ? 1 : 0);
        }
        if (preferencesData.preferences_general_alerts !== undefined) {
            updateFields.push('preferences_general_alerts = ?');
            updateVals.push(preferencesData.preferences_general_alerts ? 1 : 0);
        }
        if (preferencesData.preferences_technology_alerts !== undefined) {
            updateFields.push('preferences_technology_alerts = ?');
            updateVals.push(preferencesData.preferences_technology_alerts ? 1 : 0);
        }
        if (preferencesData.preferences_industry_alerts !== undefined) {
            updateFields.push('preferences_industry_alerts = ?');
            updateVals.push(preferencesData.preferences_industry_alerts ? 1 : 0);
        }

        if (updateFields.length > 0) {
            updateVals.push(subscriberId);
            await pool.query(
                `UPDATE newsletter_subscribers SET ${updateFields.join(', ')} WHERE id = ?`,
                updateVals
            );
        }

        // 2. Update selected topics if passed
        if (Array.isArray(selectedTopics)) {
            // First deactivate existing topic-based interests (preserve general if not passed)
            await pool.query(
                `UPDATE newsletter_subscription_interests 
                 SET is_active = 0 
                 WHERE subscriber_id = ? AND interest_type IN ('technology', 'industry')`,
                [subscriberId]
            );

            // Re-activate or insert newly selected topics
            for (const topic of selectedTopics) {
                if (topic.type && topic.value) {
                    await pool.query(
                        `INSERT INTO newsletter_subscription_interests 
                         (subscriber_id, interest_type, interest_value, is_active) 
                         VALUES (?, ?, ?, 1)
                         ON DUPLICATE KEY UPDATE is_active = 1`,
                        [subscriberId, topic.type, topic.value.toLowerCase().trim()]
                    );
                }
            }
        }

        return { success: true, message: 'Preferences updated successfully.' };
    }
}

module.exports = NewsletterService;

