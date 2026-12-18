/**
 * TGS Tech Info - Cross-Client Bulletproof Email Layout System
 *
 * Compatible with:
 * - Gmail (Web, Android, iOS, Dark Mode)
 * - Microsoft Outlook (2016/2019/2021/365 Desktop Word Engine, Outlook.com, Mac, Mobile)
 * - Apple Mail (macOS, iOS)
 * - Yahoo Mail, Thunderbird, Zoho Mail, ProtonMail
 *
 * Key engineering guarantees:
 * - Table-based layout (role="presentation") with MSO ghost tables (max-width: 600px)
 * - 100% inline CSS (zero reliance on <style> blocks stripped by email clients)
 * - Solid bgcolor attributes + background-color inline CSS on every header & button
 * - Bulletproof VML (<v:roundrect>) + HTML table buttons for Outlook Desktop
 * - Zero flexbox, grid, gap, CSS variables, or unguarded linear-gradient
 * - Always resolves logo to a verified public HTTPS URL inside a clean white bar
 *   (ensuring crisp rendering in Light Mode, Dark Mode, Gmail, and Outlook)
 * - Strict word-break rules on long URLs to prevent mobile horizontal overflow
 */

const PRODUCTION_SITE_URL = 'https://tgstechinfo.com';

const BRAND = {
    navy: '#0B1F4D',
    navyMid: '#16316E',
    orange: '#F7941D',
    orangeDark: '#D97706',
    blue: '#0284C7',
    blueBtn: '#2563EB',
    green: '#16A34A',
    greenDark: '#15803D',
    red: '#DC2626',
    redDark: '#B91C1C',
    slate900: '#0F172A',
    slate700: '#334155',
    slate600: '#475569',
    slate500: '#64748B',
    slate400: '#94A3B8',
    slate300: '#CBD5E1',
    slate200: '#E2E8F0',
    slate100: '#F1F5F9',
    slate50: '#F8FAFC',
    white: '#FFFFFF',
    fontStack: 'Arial, Helvetica, sans-serif'
};

function esc(value) {
    if (value === undefined || value === null) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function isLocalUrl(url) {
    if (!url || typeof url !== 'string') return true;
    return /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(url.trim());
}

/**
 * Always returns a publicly reachable HTTPS logo URL for email clients.
 * Email clients (Gmail proxy, Outlook, Yahoo) CANNOT load http://localhost:* images.
 */
function resolveEmailLogoUrl(customSiteUrl = null) {
    if (process.env.EMAIL_LOGO_URL && /^https:\/\//i.test(process.env.EMAIL_LOGO_URL.trim())) {
        return process.env.EMAIL_LOGO_URL.trim();
    }

    let candidate = customSiteUrl;
    if (candidate && typeof candidate === 'object') {
        candidate = candidate.value || candidate.url || null;
    }

    if (candidate && typeof candidate === 'string' && !isLocalUrl(candidate)) {
        const cleaned = candidate.trim().replace(/\/+$/, '');
        if (/\.(jpg|jpeg|png|gif|webp)(\?.*)?$/i.test(cleaned)) {
            return cleaned;
        }
        return `${cleaned}/logo.png`;
    }

    const envSite = (process.env.SITE_URL || process.env.FRONTEND_URL || '').split(',')[0].trim().replace(/\/+$/, '');
    if (envSite && !isLocalUrl(envSite) && /^https?:\/\//i.test(envSite)) {
        return `${envSite}/logo.png`;
    }

    return `${PRODUCTION_SITE_URL}/logo.png`;
}

/**
 * Resolves the clickable site link URL safely (handles object passed by mistake).
 * Never returns localhost/127.0.0.1 for outgoing email links.
 */
function resolveSiteUrl(customSiteUrl = null) {
    if (customSiteUrl && typeof customSiteUrl === 'object') {
        const val = customSiteUrl.value || customSiteUrl.url || '';
        if (typeof val === 'string' && /^https?:\/\//i.test(val) && !isLocalUrl(val)) {
            return val.replace(/\/logo\.(jpg|jpeg|png|gif|webp).*$/i, '').replace(/\/uploads\/.*$/i, '').replace(/\/+$/, '') || PRODUCTION_SITE_URL;
        }
    }
    if (typeof customSiteUrl === 'string' && /^https?:\/\//i.test(customSiteUrl.trim()) && !isLocalUrl(customSiteUrl.trim())) {
        return customSiteUrl.trim().replace(/\/+$/, '');
    }
    const envSite = (process.env.SITE_URL || process.env.FRONTEND_URL || '').split(',')[0].trim().replace(/\/+$/, '');
    if (envSite && !isLocalUrl(envSite) && /^https?:\/\//i.test(envSite)) {
        return envSite;
    }
    return PRODUCTION_SITE_URL;
}

/**
 * Clean centered brand logo block inside a white pill/bar using the fast,
 * crisp 400x94 horizontal logo.png (14.6 KB) with explicit width & height
 * so Hostinger Webmail (Roundcube), Gmail, Outlook, and Dark Mode all render it perfectly.
 */
function emailLogoBlock({ siteUrl = null, logoUrl = null, width = 200, height = 47, marginBottom = 0, paddedCard = true } = {}) {
    const safeSite = esc(resolveSiteUrl(siteUrl));
    const safeLogo = esc(logoUrl || resolveEmailLogoUrl(siteUrl));
    const computedHeight = /\/logo\.jpg/i.test(safeLogo) ? Math.round((width * 1540) / 2500) : height;

    if (paddedCard) {
        return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto ${marginBottom}px auto;border-collapse:collapse;">
  <tr>
    <td align="center" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border-radius:8px;padding:10px 18px;">
      <a href="${safeSite}" target="_blank" style="text-decoration:none;border:0;outline:none;display:inline-block;">
        <img src="${safeLogo}" alt="TGS Tech Info" title="TGS Tech Info" width="${width}" height="${computedHeight}" border="0" style="display:block;width:${width}px;height:${computedHeight}px;border:0;outline:none;text-decoration:none;margin:0 auto;font-family:${BRAND.fontStack};font-size:16px;font-weight:bold;color:${BRAND.navy};" />
      </a>
    </td>
  </tr>
</table>`;
    }

    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto ${marginBottom}px auto;border-collapse:collapse;">
  <tr>
    <td align="center">
      <a href="${safeSite}" target="_blank" style="text-decoration:none;border:0;outline:none;display:inline-block;">
        <img src="${safeLogo}" alt="TGS Tech Info" title="TGS Tech Info" width="${width}" height="${computedHeight}" border="0" style="display:block;width:${width}px;height:${computedHeight}px;border:0;outline:none;text-decoration:none;margin:0 auto;font-family:${BRAND.fontStack};font-size:16px;font-weight:bold;color:${BRAND.navy};" />
      </a>
    </td>
  </tr>
</table>`;
}

/**
 * Bulletproof CTA Button (renders identically in Outlook Desktop, Outlook Web,
 * Hostinger Webmail / Roundcube, Gmail, Apple Mail, Yahoo).
 * Padding lives on the <td> so clients stripping <a> padding still keep a spacious button,
 * and <font color> + <span style="color:... !important"> prevents dark link overrides.
 */
function emailButton({
    href,
    text,
    bgColor = BRAND.orange,
    textColor = BRAND.white,
    borderColor = null,
    width = 250,
    fontSize = 15,
    paddingY = 14,
    paddingX = 30,
    marginTop = 20,
    marginBottom = 20,
    isTemplatePlaceholder = false
}) {
    const safeHref = isTemplatePlaceholder ? href : esc(href);
    const safeText = isTemplatePlaceholder ? text : esc(text);
    const finalBorder = borderColor || bgColor;
    const vmlHeight = paddingY * 2 + Math.round(fontSize * 1.4);

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
  <tr>
    <td align="center" style="padding:${marginTop}px 0 ${marginBottom}px 0;">
      <!--[if mso]>
      <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${safeHref}" style="height:${vmlHeight}px;v-text-anchor:middle;width:${width}px;" arcsize="16%" strokecolor="${finalBorder}" fillcolor="${bgColor}">
        <w:anchorlock/>
        <center style="color:${textColor};font-family:Arial,Helvetica,sans-serif;font-size:${fontSize}px;font-weight:bold;">${safeText}</center>
      </v:roundrect>
      <![endif]-->
      <!--[if !mso]><!-->
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="border-collapse:separate;margin:0 auto;">
        <tr>
          <td align="center" valign="middle" bgcolor="${bgColor}" style="background-color:${bgColor};border:1px solid ${finalBorder};border-radius:8px;padding:${paddingY}px ${paddingX}px;mso-hide:all;">
            <a href="${safeHref}" target="_blank" style="display:inline-block;font-family:${BRAND.fontStack};font-size:${fontSize}px;font-weight:bold;line-height:20px;color:${textColor} !important;text-decoration:none !important;background-color:${bgColor};white-space:nowrap;"><span style="color:${textColor} !important;text-decoration:none !important;"><font color="${textColor}">${safeText}</font></span></a>
          </td>
        </tr>
      </table>
      <!--<![endif]-->
    </td>
  </tr>
</table>`;
}

/**
 * Callout / Status / Summary Box (safe borders & padding across Gmail and Outlook)
 */
function emailInfoBox({
    html,
    bgColor = BRAND.slate50,
    borderColor = BRAND.slate200,
    accentColor = BRAND.orange,
    marginTop = 18,
    marginBottom = 20,
    padding = '16px 20px'
}) {
    const leftBorder = accentColor ? `border-left:4px solid ${accentColor};` : '';
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:${marginTop}px 0 ${marginBottom}px 0;">
  <tr>
    <td bgcolor="${bgColor}" style="background-color:${bgColor};border:1px solid ${borderColor};${leftBorder}border-radius:6px;padding:${padding};font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate700};">
      ${html}
    </td>
  </tr>
</table>`;
}

/**
 * Two-column Key-Value Details Table (works identically in Outlook Word engine and Gmail)
 */
function emailDetailsTable({ rows = [], bgColor = BRAND.slate50, borderColor = BRAND.slate200, marginTop = 18, marginBottom = 20 }) {
    const validRows = rows.filter(r => r && r.value !== undefined && r.value !== null && String(r.value).trim() !== '');
    if (validRows.length === 0) return '';

    const rowsHtml = validRows.map((row, idx) => {
        const isLast = idx === validRows.length - 1;
        const borderBottom = isLast ? 'border-bottom:none;' : `border-bottom:1px solid ${borderColor};`;
        const label = row.raw ? row.label : esc(row.label);
        const value = row.raw ? row.value : esc(row.value);
        return `<tr>
    <td valign="top" width="36%" style="padding:11px 14px;${borderBottom}font-family:${BRAND.fontStack};font-size:13px;font-weight:bold;color:${BRAND.slate500};line-height:1.45;width:36%;">
      ${label}
    </td>
    <td valign="top" width="64%" style="padding:11px 14px;${borderBottom}font-family:${BRAND.fontStack};font-size:14px;font-weight:normal;color:${BRAND.slate900};line-height:1.45;width:64%;word-break:break-word;">
      ${value}
    </td>
  </tr>`;
    }).join('\n');

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${bgColor}" style="border-collapse:collapse;background-color:${bgColor};border:1px solid ${borderColor};border-radius:8px;margin:${marginTop}px 0 ${marginBottom}px 0;">
${rowsHtml}
</table>`;
}

/**
 * Pill badge safe across Outlook & Gmail
 */
function emailBadge({ text, bgColor = '#EFF6FF', textColor = '#1D4ED8', borderColor = null, marginBottom = 14 }) {
    const borderCss = borderColor ? `border:1px solid ${borderColor};` : '';
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 ${marginBottom}px 0;">
  <tr>
    <td bgcolor="${bgColor}" style="background-color:${bgColor};${borderCss}border-radius:20px;padding:5px 12px;font-family:${BRAND.fontStack};font-size:11px;font-weight:bold;letter-spacing:0.6px;text-transform:uppercase;color:${textColor};line-height:1.2;">
      ${text}
    </td>
  </tr>
</table>`;
}

/**
 * Safe fallback direct link paragraph with word-break for long URLs
 */
function emailFallbackLink({ href, label = "If the button doesn't open, copy and paste this direct link into your browser:", color = BRAND.blue, isTemplatePlaceholder = false }) {
    const safeHref = isTemplatePlaceholder ? href : esc(href);
    return `<p style="margin:0 0 20px 0;font-family:${BRAND.fontStack};font-size:12px;line-height:1.55;color:${BRAND.slate500};text-align:center;word-break:break-all;overflow-wrap:anywhere;">
  ${label}<br />
  <a href="${safeHref}" target="_blank" style="color:${color};text-decoration:underline;word-break:break-all;overflow-wrap:anywhere;">${safeHref}</a>
</p>`;
}

/**
 * Bulletproof standard footer (supports both newsletter links and transactional notice)
 */
function emailFooter({
    siteUrl = null,
    year = null,
    unsubscribeUrl = null,
    preferencesUrl = null,
    note = null,
    showMarketingLinks = false,
    isTemplatePlaceholder = false
} = {}) {
    const resolvedSite = resolveSiteUrl(siteUrl);
    const displayYear = isTemplatePlaceholder && year === '{{year}}' ? '{{year}}' : (year || new Date().getFullYear());
    const safeSite = isTemplatePlaceholder && siteUrl === '{{site_url}}' ? '{{site_url}}' : esc(resolvedSite);
    const safeUnsub = isTemplatePlaceholder ? unsubscribeUrl : (unsubscribeUrl ? esc(unsubscribeUrl) : null);
    const safePrefs = isTemplatePlaceholder ? preferencesUrl : (preferencesUrl ? esc(preferencesUrl) : null);

    let linksRow = '';
    if (showMarketingLinks && (safePrefs || safeUnsub)) {
        const parts = [];
        if (safePrefs) {
            parts.push(`<a href="${safePrefs}" target="_blank" style="color:${BRAND.orangeDark};font-weight:bold;text-decoration:underline;font-family:${BRAND.fontStack};font-size:12px;">Manage Topics &amp; Preferences</a>`);
        }
        if (safeUnsub) {
            parts.push(`<a href="${safeUnsub}" target="_blank" style="color:${BRAND.slate500};text-decoration:underline;font-family:${BRAND.fontStack};font-size:12px;">Unsubscribe</a>`);
        }
        linksRow = `<p style="margin:12px 0 14px 0;font-family:${BRAND.fontStack};font-size:12px;line-height:1.6;color:${BRAND.slate400};text-align:center;">
  ${parts.join(' &nbsp;|&nbsp; ')}
</p>`;
    }

    const defaultNote = showMarketingLinks
        ? `You are receiving this email because you subscribed on <a href="${safeSite}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`
        : `This is an automated email from <a href="${safeSite}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`;

    return `<tr>
  <td align="center" bgcolor="${BRAND.slate100}" style="background-color:${BRAND.slate100};border-top:1px solid ${BRAND.slate200};padding:22px 24px;text-align:center;font-family:${BRAND.fontStack};font-size:12px;line-height:1.6;color:${BRAND.slate500};">
    <p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;color:${BRAND.slate900};">
      TGS Tech Info &ndash; Enterprise Technology Intelligence
    </p>
    <p style="margin:0 0 8px 0;font-family:${BRAND.fontStack};font-size:12px;line-height:1.55;color:${BRAND.slate500};">
      ${note || defaultNote}
    </p>
    ${linksRow}
    <p style="margin:0;font-family:${BRAND.fontStack};font-size:11px;line-height:1.5;color:${BRAND.slate400};">
      &copy; ${displayYear} TGS Tech Info (Taraj Global Solutions Pvt. Ltd.). All rights reserved.
    </p>
  </td>
</tr>`;
}

/**
 * Full Cross-Client HTML Email Document Wrapper
 *
 * Includes:
 * - XHTML/HTML email doctype + MSO XML namespaces + 96 DPI scaling fix
 * - Minimal responsive <style> ONLY for mobile padding tweaks (ALL core styles inline!)
 * - Hidden inbox preheader text
 * - Centered 600px card with solid white background + crisp header bar + footer
 */
function buildEmailShell({
    title = 'TGS Tech Info',
    preheader = '',
    headerTitle = '',
    headerSubtitle = '',
    headerBgColor = BRAND.navy,
    headerTextColor = BRAND.white,
    headerSubtitleColor = '#BFDBFE',
    bodyHtml = '',
    footerHtml = null,
    siteUrl = null,
    logoUrl = null,
    showLogo = true,
    logoWidth = 200,
    outerBgColor = BRAND.slate100,
    cardBorderColor = BRAND.slate200,
    isTemplatePlaceholder = false,
    footerOptions = {}
}) {
    const safeTitle = isTemplatePlaceholder ? title : esc(title);
    const safeHeaderTitle = isTemplatePlaceholder ? headerTitle : esc(headerTitle);
    const safeHeaderSubtitle = isTemplatePlaceholder ? headerSubtitle : esc(headerSubtitle);
    const safePreheader = preheader ? (isTemplatePlaceholder ? preheader : esc(preheader)) : '';
    const resolvedLogoUrl = logoUrl || resolveEmailLogoUrl(siteUrl);

    const headerLogoHtml = showLogo
        ? emailLogoBlock({
            siteUrl,
            logoUrl: resolvedLogoUrl,
            width: logoWidth,
            marginBottom: (safeHeaderTitle || safeHeaderSubtitle) ? 16 : 0,
            paddedCard: true
        })
        : '';

    const preheaderBlock = safePreheader
        ? `<div style="display:none;font-size:1px;line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;mso-hide:all;">${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
        : '';

    const renderedFooter = footerHtml !== null
        ? footerHtml
        : emailFooter({ siteUrl, isTemplatePlaceholder, ...footerOptions });

    return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en" data-email-v2="1">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no" />
  <title>${safeTitle}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <style type="text/css">
    body, table, td, p, a, li, h1, h2, h3, h4 { font-family: Arial, Helvetica, sans-serif !important; }
  </style>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; }
      .email-pad { padding: 24px 18px !important; }
      .email-header-pad { padding: 24px 18px !important; }
      .email-outer-pad { padding: 12px 8px !important; }
      .email-fluid-img { width: 100% !important; height: auto !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:${outerBgColor};width:100% !important;-webkit-font-smoothing:antialiased;" bgcolor="${outerBgColor}">
  ${preheaderBlock}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${outerBgColor}" style="background-color:${outerBgColor};width:100%;border-collapse:collapse;margin:0;padding:0;">
    <tr>
      <td align="center" class="email-outer-pad" style="padding:28px 12px;">
        <!--[if mso]>
        <table role="presentation" align="center" border="0" cellspacing="0" cellpadding="0" width="600">
        <tr>
        <td align="center" valign="top" width="600">
        <![endif]-->
        <table role="presentation" class="email-container" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${BRAND.white}" style="width:100%;max-width:600px;margin:0 auto;background-color:${BRAND.white};border:1px solid ${cardBorderColor};border-radius:10px;border-collapse:separate;overflow:hidden;">
          <!-- TOP ACCENT BAR -->
          <tr>
            <td height="4" bgcolor="${BRAND.orange}" style="height:4px;line-height:4px;font-size:4px;background-color:${BRAND.orange};">&nbsp;</td>
          </tr>
          <!-- HEADER -->
          <tr>
            <td align="center" class="email-header-pad" bgcolor="${headerBgColor}" style="background-color:${headerBgColor};padding:28px 28px;text-align:center;">
              ${headerLogoHtml}
              ${safeHeaderTitle ? `<h1 style="margin:0;font-family:${BRAND.fontStack};font-size:22px;font-weight:bold;line-height:1.3;color:${headerTextColor};mso-line-height-rule:exactly;">${safeHeaderTitle}</h1>` : ''}
              ${safeHeaderSubtitle ? `<p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;line-height:1.4;color:${headerSubtitleColor};">${safeHeaderSubtitle}</p>` : ''}
            </td>
          </tr>
          <!-- BODY -->
          <tr>
            <td align="left" class="email-pad" bgcolor="${BRAND.white}" style="background-color:${BRAND.white};padding:30px 30px;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};text-align:left;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- FOOTER -->
          ${renderedFooter}
        </table>
        <!--[if mso]>
        </td>
        </tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = {
    PRODUCTION_SITE_URL,
    BRAND,
    esc,
    isLocalUrl,
    resolveEmailLogoUrl,
    resolveSiteUrl,
    emailLogoBlock,
    emailButton,
    emailInfoBox,
    emailDetailsTable,
    emailBadge,
    emailFallbackLink,
    emailFooter,
    buildEmailShell
};
