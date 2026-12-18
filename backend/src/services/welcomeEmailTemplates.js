/**
 * TGS Tech Info - Newsletter & Notification Email Templates
 * Bulletproof cross-client HTML templates (Gmail, Outlook Desktop/Web, Apple Mail, Yahoo, Mobile):
 * 1. General Welcome Email
 * 2. Topic / Category / Technology / Industry Welcome Email
 * 3. Content-Specific Welcome Email
 * 4. Automated New Content Publication Alert Email
 */

const {
    BRAND,
    esc,
    buildEmailShell,
    emailButton,
    emailInfoBox,
    emailBadge,
    emailFooter,
    resolveEmailLogoUrl,
    resolveSiteUrl
} = require('../utils/emailLayout');

function slugifyCampaign(value, fallback = 'general') {
    const cleaned = String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .substring(0, 45);
    return cleaned || fallback;
}

/**
 * TEMPLATE 1: General Welcome Email
 * Used for Homepage, Footer, and All Content Listing Pages
 */
function renderGeneralWelcomeEmail({ name, frontendUrl, unsubscribeUrl, preferencesUrl, subscriberId }) {
    const siteUrl = resolveSiteUrl(frontendUrl);
    const logoUrl = resolveEmailLogoUrl(frontendUrl);
    const sidParam = subscriberId ? `&sid=${encodeURIComponent(subscriberId)}` : '';
    const safeName = esc(name || 'Tech Leader');
    const ctaUrl = `${siteUrl}?utm_source=email&utm_medium=newsletter&utm_campaign=welcome_subscriber${sidParam}`;

    const bodyHtml = `
      <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:20px;font-weight:bold;line-height:1.35;color:${BRAND.navy};">
        Welcome to the TGS Tech Intelligence Community!
      </h2>
      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate900};">
        Dear <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 20px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.65;color:${BRAND.slate600};">
        Thank you for subscribing to <strong>TGS Tech Info</strong>. You&rsquo;ve joined over 100,000+ technology executives, software leaders, and IT decision-makers who rely on our editorial desk to cut through the digital noise.
      </p>

      ${emailInfoBox({
          html: `<p style="margin:0 0 12px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;letter-spacing:0.8px;text-transform:uppercase;color:${BRAND.navy};">What You Will Receive in Your Inbox:</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td valign="top" width="24" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.5;color:${BRAND.slate900};"><strong>Technology News &amp; Developments</strong> &ndash; Real-time industry moves and enterprise updates.</td>
            </tr>
            <tr>
              <td valign="top" width="24" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.5;color:${BRAND.slate900};"><strong>Whitepapers &amp; Research Reports</strong> &ndash; Data-backed technical research and architectural guides.</td>
            </tr>
            <tr>
              <td valign="top" width="24" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.5;color:${BRAND.slate900};"><strong>Executive Interviews</strong> &ndash; Conversations with C-Suite leaders, founders, and architects.</td>
            </tr>
            <tr>
              <td valign="top" width="24" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.5;color:${BRAND.slate900};"><strong>Real-World Case Studies</strong> &ndash; Proven digital transformation frameworks and enterprise ROI breakdowns.</td>
            </tr>
            <tr>
              <td valign="top" width="24" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:5px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.5;color:${BRAND.slate900};"><strong>Webinars &amp; Tech Events</strong> &ndash; Priority access to upcoming expert roundtable webinars.</td>
            </tr>
          </table>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}

      <p style="margin:0 0 8px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">
        As a general subscriber, you&rsquo;ll receive our <strong>Weekly Tech Intelligence</strong> digest every week, plus automated notifications whenever high-impact new research is published across any of our 50+ technology verticals.
      </p>

      ${emailButton({
          href: ctaUrl,
          text: 'Explore Our Latest Publications',
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 270,
          marginTop: 22,
          marginBottom: 18
      })}

      <p style="margin:0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.55;color:${BRAND.slate500};text-align:center;">
        Want to focus on specific technologies like AI, Cloud, or Cybersecurity?<br />
        <a href="${esc(preferencesUrl)}" target="_blank" style="color:${BRAND.blue};font-weight:bold;text-decoration:underline;">Customize your topic preferences</a>.
      </p>`;

    return buildEmailShell({
        title: 'Welcome to TGS Tech Info',
        preheader: 'Your Weekly Tech Intelligence dispatch from TGS Tech Info starts here.',
        headerTitle: 'Welcome to TGS Tech Info',
        headerSubtitle: 'Weekly Tech Intelligence Starts Here',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl,
        logoUrl,
        footerHtml: emailFooter({
            siteUrl,
            unsubscribeUrl,
            preferencesUrl,
            showMarketingLinks: true
        })
    });
}

/**
 * TEMPLATE 2: Technology / Industry / Category Welcome Email
 * Used for Technology-specific and Industry-specific subscription pages
 */
function renderTopicWelcomeEmail({ name, topicType, topicName, frontendUrl, unsubscribeUrl, preferencesUrl, subscriberId }) {
    const siteUrl = resolveSiteUrl(frontendUrl);
    const logoUrl = resolveEmailLogoUrl(frontendUrl);
    const sidParam = subscriberId ? `&sid=${encodeURIComponent(subscriberId)}` : '';
    const safeName = esc(name || 'Tech Leader');
    const rawTopic = topicName || 'Enterprise Technology';
    const safeTopic = esc(rawTopic);
    const typeLabel = topicType === 'industry' ? 'Industry Vertical' : 'Technology Domain';
    const ctaUrl = `${siteUrl}?utm_source=email&utm_medium=newsletter&utm_campaign=topic_welcome_${slugifyCampaign(rawTopic)}${sidParam}`;

    const bodyHtml = `
      ${emailBadge({
          text: `Subscribed to: ${safeTopic} (${typeLabel})`,
          bgColor: '#EFF6FF',
          textColor: '#1D4ED8',
          borderColor: '#BFDBFE'
      })}

      <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:20px;font-weight:bold;line-height:1.35;color:${BRAND.navy};">
        Your Specialized ${safeTopic} Intelligence Updates Start Here
      </h2>
      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate900};">
        Dear <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 20px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.65;color:${BRAND.slate600};">
        You are now subscribed to our specialized <strong>${safeTopic}</strong> intelligence channel. Whenever our editorial desk publishes research, architectural whitepapers, case studies, or news focused on ${safeTopic}, you will be among the first to receive it.
      </p>

      ${emailInfoBox({
          html: `<p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:13px;font-weight:bold;color:${BRAND.navy};">What This Dedicated Subscription Includes:</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
            <tr>
              <td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:${BRAND.slate900};"><strong>Instant New Content Alerts:</strong> Direct notification whenever fresh ${safeTopic} content is published.</td>
            </tr>
            <tr>
              <td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:${BRAND.slate900};"><strong>Curated Weekly Intelligence:</strong> High-impact digests featuring top-rated developments in this space.</td>
            </tr>
            <tr>
              <td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
              <td valign="top" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:${BRAND.slate900};"><strong>Zero Irrelevant Clutter:</strong> Content tailored specifically to your chosen topic interest.</td>
            </tr>
          </table>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}

      ${emailButton({
          href: ctaUrl,
          text: `Explore ${safeTopic} Hub`,
          bgColor: BRAND.navy,
          borderColor: BRAND.navyMid,
          width: 250,
          marginTop: 22,
          marginBottom: 18,
          isTemplatePlaceholder: true
      })}

      <p style="margin:0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.55;color:${BRAND.slate500};text-align:center;">
        Want to add more topics (e.g., Cloud, AI, Security)?<br />
        <a href="${esc(preferencesUrl)}" target="_blank" style="color:${BRAND.blue};font-weight:bold;text-decoration:underline;">Update your topic preferences</a>.
      </p>`;

    return buildEmailShell({
        title: `Your ${rawTopic} Intelligence Updates`,
        preheader: `You are now subscribed to ${rawTopic} updates on TGS Tech Info.`,
        headerTitle: `${safeTopic} Intelligence`,
        headerSubtitle: `${typeLabel} Desk`,
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl,
        logoUrl,
        isTemplatePlaceholder: true,
        footerHtml: emailFooter({
            siteUrl,
            unsubscribeUrl,
            preferencesUrl,
            showMarketingLinks: true
        })
    });
}

/**
 * TEMPLATE 3: Content-Specific Welcome Email
 * Used when visitor subscribes from an Individual Content Detail Page
 */
function renderContentSpecificWelcomeEmail({ name, contentTitle, contentType, categoryName, frontendUrl, unsubscribeUrl, preferencesUrl, subscriberId }) {
    const siteUrl = resolveSiteUrl(frontendUrl);
    const logoUrl = resolveEmailLogoUrl(frontendUrl);
    const sidParam = subscriberId ? `&sid=${encodeURIComponent(subscriberId)}` : '';
    const safeName = esc(name || 'Tech Leader');
    const safeTitle = esc(contentTitle || 'Technology Deep-Dive');
    const safeType = esc(contentType || 'Article');
    const rawCategory = categoryName || 'Enterprise Technology';
    const safeCategory = esc(rawCategory);
    const ctaUrl = `${siteUrl}?utm_source=email&utm_medium=newsletter&utm_campaign=content_subscriber_${slugifyCampaign(rawCategory)}${sidParam}`;

    const bodyHtml = `
      ${emailBadge({
          text: `Subscribed via: ${safeType}`,
          bgColor: '#FEF3C7',
          textColor: '#92400E',
          borderColor: '#FDE68A'
      })}

      <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:20px;font-weight:bold;line-height:1.35;color:${BRAND.navy};">
        Thanks for Subscribing! More ${safeCategory} Insights Coming Your Way
      </h2>
      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate900};">
        Dear <strong>${safeName}</strong>,
      </p>
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.65;color:${BRAND.slate600};">
        Thank you for reading our publication:
      </p>

      ${emailInfoBox({
          html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:15px;font-weight:bold;color:${BRAND.navy};line-height:1.45;">&ldquo;${safeTitle}&rdquo;</p>
                 <p style="margin:6px 0 0 0;font-family:${BRAND.fontStack};font-size:12.5px;color:${BRAND.slate500};">Topic: <strong>${safeCategory}</strong> &bull; Format: <strong>${safeType}</strong></p>`,
          bgColor: BRAND.slate100,
          borderColor: BRAND.slate200,
          accentColor: BRAND.orange
      })}

      <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.65;color:${BRAND.slate600};">
        We have registered your topic interest in <strong>${safeCategory}</strong>. You will now receive:
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px 0;">
        <tr>
          <td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
          <td valign="top" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:${BRAND.slate900};">Automated alerts when fresh <strong>${safeCategory}</strong> research or case studies are published.</td>
        </tr>
        <tr>
          <td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.orange};font-weight:bold;">&bull;</td>
          <td valign="top" style="padding:4px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:${BRAND.slate900};">Curated weekly tech briefings summarizing key architectural decisions and market shifts.</td>
        </tr>
      </table>

      ${emailButton({
          href: ctaUrl,
          text: `Explore More ${safeCategory} Research`,
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 280,
          marginTop: 18,
          marginBottom: 18,
          isTemplatePlaceholder: true
      })}

      <p style="margin:0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.55;color:${BRAND.slate500};text-align:center;">
        You can manage which topics you receive alerts for at any time:<br />
        <a href="${esc(preferencesUrl)}" target="_blank" style="color:${BRAND.blue};font-weight:bold;text-decoration:underline;">Manage Preferences</a>.
      </p>`;

    return buildEmailShell({
        title: `Thanks for Subscribing - ${rawCategory} Insights`,
        preheader: `You are now receiving ${rawCategory} insights from TGS Tech Info.`,
        headerTitle: `${safeCategory} Insights`,
        headerSubtitle: 'Content Subscription Confirmed',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl,
        logoUrl,
        isTemplatePlaceholder: true,
        footerHtml: emailFooter({
            siteUrl,
            unsubscribeUrl,
            preferencesUrl,
            showMarketingLinks: true
        })
    });
}

/**
 * TEMPLATE 4: Automated New Content Publishing Notification
 * Sent to matching subscribers when an authorized author publishes content
 */
function renderContentNotificationEmail({
    subscriberName,
    content,
    matchedReason,
    frontendUrl,
    unsubscribeUrl,
    preferencesUrl
}) {
    const siteUrl = resolveSiteUrl(frontendUrl);
    const logoUrl = resolveEmailLogoUrl(frontendUrl);
    const safeTitle = esc(content.title);
    const safeDescription = esc(content.short_description || 'A new technical publication has just been released on TGS Tech Info. Read the complete breakdown.');
    const safeType = esc(content.content_type_name || 'Publication');
    const safeCategory = esc(content.category_name || 'Enterprise Technology');
    const safeReason = esc(matchedReason || 'your subscribed technology intelligence');

    const rawType = (content.content_type_slug || content.content_type_name || 'article').toLowerCase().trim();
    const typeMap = {
        article: 'article',
        articles: 'article',
        blog: 'blog',
        blogs: 'blog',
        news: 'news',
        interview: 'interview',
        interviews: 'interview',
        webinar: 'webinar',
        webinars: 'webinar',
        ebook: 'ebook',
        ebooks: 'ebook',
        whitepaper: 'whitepaper',
        whitepapers: 'whitepaper',
        report: 'report',
        reports: 'report',
        'case-study': 'case-study',
        'case-studies': 'case-study'
    };
    const typeSlug = typeMap[rawType] || 'article';
    const slug = encodeURIComponent(content.slug || '');
    const catSlug = encodeURIComponent(content.category_slug || 'general');

    let contentUrl = `${siteUrl}/${typeSlug}/${catSlug}/${slug}`;
    if (typeSlug === 'event' || typeSlug === 'events' || content.content_type_id === 5) {
        contentUrl = `${siteUrl}/events/${slug}`;
    }
    const cleanCampaignSlug = slugifyCampaign(content.slug || 'content_alert', 'content_alert');
    contentUrl += `?utm_source=email&utm_medium=newsletter_alert&utm_campaign=${cleanCampaignSlug}`;
    const safeContentUrl = esc(contentUrl);

    let bannerHtml = '';
    if (content.banner_image) {
        const isExternal = content.banner_image.startsWith('http://') || content.banner_image.startsWith('https://');
        const imgSrc = isExternal ? content.banner_image : 'cid:content_banner_img';
        bannerHtml = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 20px 0;">
  <tr>
    <td align="center" bgcolor="${BRAND.slate50}" style="background-color:${BRAND.slate50};border:1px solid ${BRAND.slate200};border-radius:8px;overflow:hidden;padding:0;">
      <a href="${safeContentUrl}" target="_blank" style="display:block;text-decoration:none;">
        <img src="${esc(imgSrc)}" alt="${safeTitle}" width="538" border="0" class="email-fluid-img" style="display:block;width:100%;max-width:538px;height:auto;border:0;outline:none;margin:0 auto;border-radius:8px;" />
      </a>
    </td>
  </tr>
</table>`;
    }

    const bodyHtml = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 16px 0;">
        <tr>
          <td align="left" valign="middle" style="padding:0;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
              <tr>
                <td bgcolor="${BRAND.orange}" style="background-color:${BRAND.orange};border-radius:4px;padding:4px 10px;font-family:${BRAND.fontStack};font-size:11px;font-weight:bold;letter-spacing:0.8px;text-transform:uppercase;color:${BRAND.white};">
                  ${safeType}
                </td>
              </tr>
            </table>
          </td>
          <td align="right" valign="middle" style="padding:0;font-family:${BRAND.fontStack};font-size:12px;color:${BRAND.slate500};text-align:right;">
            Topic: <strong style="color:${BRAND.slate900};">${safeCategory}</strong>
          </td>
        </tr>
      </table>

      <h2 style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:21px;font-weight:bold;line-height:1.35;color:${BRAND.navy};">
        <a href="${safeContentUrl}" target="_blank" style="color:${BRAND.navy};text-decoration:none;">${safeTitle}</a>
      </h2>

      ${bannerHtml}

      <p style="margin:0 0 20px 0;font-family:${BRAND.fontStack};font-size:14.5px;line-height:1.65;color:${BRAND.slate600};">
        ${safeDescription}
      </p>

      ${emailInfoBox({
          html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:12.5px;line-height:1.5;color:${BRAND.slate500};"><em>You received this instant notification because of <strong style="color:${BRAND.slate700};">${safeReason}</strong>.</em></p>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate300,
          accentColor: null,
          padding: '12px 16px',
          marginTop: 0,
          marginBottom: 20
      })}

      ${emailButton({
          href: contentUrl,
          text: `Read Full ${content.content_type_name || 'Publication'}`,
          bgColor: BRAND.orange,
          borderColor: BRAND.orangeDark,
          width: 240,
          marginTop: 8,
          marginBottom: 8
      })}`;

    return buildEmailShell({
        title: `${content.title} - TGS Tech Info`,
        preheader: content.short_description || `New ${content.content_type_name || 'publication'} on TGS Tech Info: ${content.title}`,
        headerTitle: 'New Content Alert',
        headerSubtitle: `${safeCategory}`,
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl,
        logoUrl,
        footerHtml: emailFooter({
            siteUrl,
            unsubscribeUrl,
            preferencesUrl,
            showMarketingLinks: true
        })
    });
}

module.exports = {
    renderGeneralWelcomeEmail,
    renderTopicWelcomeEmail,
    renderContentSpecificWelcomeEmail,
    renderContentNotificationEmail
};
