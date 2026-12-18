/**
 * Canonical cross-client bulletproof database email templates for TGS Tech Info.
 * Every template uses:
 * - Table-based layout (role="presentation") + MSO ghost tables
 * - 100% inline styles + solid bgcolor attributes
 * - Bulletproof VML + HTML table CTA buttons
 * - Crisp white pill logo bar (https://tgstechinfo.com/logo.jpg)
 * - Word-break handling for long URLs
 * - Marker attribute data-email-v2="1" for safe idempotent upgrades
 */

const {
    BRAND,
    buildEmailShell,
    emailButton,
    emailInfoBox,
    emailDetailsTable,
    emailFallbackLink,
    emailFooter,
    resolveEmailLogoUrl,
    PRODUCTION_SITE_URL
} = require('./emailLayout');

function getDefaultEmailTemplates() {
    const logoUrl = resolveEmailLogoUrl(PRODUCTION_SITE_URL);
    const siteUrl = PRODUCTION_SITE_URL;

    return [
        {
            template_type: 'registration',
            template_name: 'User Registration Welcome',
            subject: 'Welcome to TGS Tech Info - Your Account is Ready!',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Welcome to TGS Tech Info',
                preheader: 'Your TGS Tech Info account has been created and is ready to use.',
                headerTitle: 'Welcome to TGS Tech Info!',
                headerSubtitle: 'Your Account is Ready',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Your account on <strong>TGS Tech Info</strong> has been successfully created and is ready to use.</p>
                  ${emailInfoBox({
                      html: `<p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:13px;font-weight:bold;text-transform:uppercase;letter-spacing:0.6px;color:${BRAND.navy};">With Your Account You Can:</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                        <tr><td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};color:${BRAND.orange};font-weight:bold;">&bull;</td><td style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};">Create and submit articles for editorial review</td></tr>
                        <tr><td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};color:${BRAND.orange};font-weight:bold;">&bull;</td><td style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};">Track your content approval and publishing status</td></tr>
                        <tr><td valign="top" width="20" style="padding:4px 0;font-family:${BRAND.fontStack};color:${BRAND.orange};font-weight:bold;">&bull;</td><td style="padding:4px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};">Manage your author profile and preferences</td></tr>
                      </table>`,
                      bgColor: BRAND.slate50,
                      borderColor: BRAND.slate200,
                      accentColor: BRAND.orange
                  })}
                  ${emailButton({
                      href: '{{login_url}}',
                      text: 'Login to Your Account',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 240,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.6;color:${BRAND.slate600};">If you have any questions, feel free to reach out to our support team at <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};font-weight:bold;text-decoration:underline;">info@tgstechinfo.com</a>.</p>
                  <p style="margin:18px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    note: 'You received this email because you registered an account on <a href="{{site_url}}" target="_blank" style="color:#0284C7;text-decoration:underline;">tgstechinfo.com</a>.',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'case_study_download',
            template_name: 'Case Study Download Access',
            subject: 'Your Case Study Access - {{title}}',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Case Study Access Granted',
                preheader: 'Your requested case study "{{title}}" is ready to download.',
                headerTitle: 'Case Study Access Granted',
                headerSubtitle: 'TGS Tech Info Knowledge Hub',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Thank you for your interest in our case study. Your requested publication is now ready for download.</p>
                  ${emailInfoBox({
                      html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.6px;color:${BRAND.slate500};">Requested Case Study</p>
                             <p style="margin:0;font-family:${BRAND.fontStack};font-size:16px;font-weight:bold;color:${BRAND.navy};line-height:1.4;">{{title}}</p>`,
                      bgColor: BRAND.slate50,
                      borderColor: BRAND.slate200,
                      accentColor: BRAND.orange
                  })}
                  ${emailButton({
                      href: '{{download_url}}',
                      text: 'Download Case Study',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 240,
                      marginTop: 18,
                      marginBottom: 14,
                      isTemplatePlaceholder: true
                  })}
                  ${emailFallbackLink({
                      href: '{{download_url}}',
                      isTemplatePlaceholder: true
                  })}
                  ${emailInfoBox({
                      html: `<p style="margin:0 0 4px 0;font-family:${BRAND.fontStack};font-size:13px;font-weight:bold;color:#166534;">For Urgent Inquiries</p>
                             <p style="margin:0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.55;color:#14532D;"><strong>Contact:</strong> TGS Tech Info Team<br /><strong>Email:</strong> <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};text-decoration:underline;">info@tgstechinfo.com</a></p>`,
                      bgColor: '#F0FDF4',
                      borderColor: '#BBF7D0',
                      accentColor: BRAND.green,
                      marginTop: 6,
                      marginBottom: 18
                  })}
                  <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    note: 'This email was sent to deliver the case study you requested on <a href="{{site_url}}" target="_blank" style="color:#0284C7;text-decoration:underline;">tgstechinfo.com</a>.',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'newsletter_subscription',
            template_name: 'Newsletter Subscription Confirmed',
            subject: 'Welcome to TGS Tech Info Newsletter!',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Welcome to TGS Tech Info Newsletter',
                preheader: 'Thank you for subscribing to the TGS Tech Info newsletter.',
                headerTitle: 'Welcome to Our Newsletter!',
                headerSubtitle: 'Weekly Tech Intelligence',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{name}},</h2>
                  <p style="margin:0 0 18px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Thank you for subscribing to the <strong>TGS Tech Info</strong> newsletter! We&rsquo;re excited to have you as part of our community.</p>
                  ${emailInfoBox({
                      html: `<p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:12.5px;font-weight:bold;text-transform:uppercase;letter-spacing:0.6px;color:${BRAND.navy};">What You Will Receive:</p>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                        <tr><td style="padding:7px 0;border-bottom:1px solid ${BRAND.slate200};font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};"><strong>Latest Articles</strong> &ndash; Stay updated with our newest tech insights and case studies</td></tr>
                        <tr><td style="padding:7px 0;border-bottom:1px solid ${BRAND.slate200};font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};"><strong>Industry Trends</strong> &ndash; Get ahead with cutting-edge technology updates</td></tr>
                        <tr><td style="padding:7px 0;border-bottom:1px solid ${BRAND.slate200};font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};"><strong>Expert Tips</strong> &ndash; Learn from industry professionals and thought leaders</td></tr>
                        <tr><td style="padding:7px 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate900};"><strong>Exclusive Content</strong> &ndash; Access subscriber-only resources and downloads</td></tr>
                      </table>`,
                      bgColor: BRAND.slate50,
                      borderColor: BRAND.slate200,
                      accentColor: BRAND.orange
                  })}
                  <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">You&rsquo;ll receive our newsletter regularly, bringing valuable insights directly to your inbox.</p>
                  ${emailButton({
                      href: '{{site_url}}',
                      text: 'Visit Our Website',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 220,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    unsubscribeUrl: '{{unsubscribe_url}}',
                    showMarketingLinks: true,
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'password_reset',
            template_name: 'Password Reset Request',
            subject: 'Password Reset Request - TGS Tech Info',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Password Reset Request',
                preheader: 'Reset your TGS Tech Info password. This link expires in 1 hour.',
                headerTitle: 'Password Reset Request',
                headerSubtitle: 'Account Security',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">We received a request to reset the password for your TGS Tech Info account. Click the button below to proceed:</p>
                  ${emailButton({
                      href: '{{reset_url}}',
                      text: 'Reset My Password',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 230,
                      marginTop: 20,
                      marginBottom: 18,
                      isTemplatePlaceholder: true
                  })}
                  ${emailInfoBox({
                      html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.55;color:#92400E;"><strong>Important:</strong> This link expires in 1 hour.<br />If you didn&rsquo;t request a password reset, please ignore this email. Your password will remain unchanged.</p>`,
                      bgColor: '#FEF3C7',
                      borderColor: '#FDE68A',
                      accentColor: BRAND.orange,
                      marginTop: 4,
                      marginBottom: 18
                  })}
                  ${emailFallbackLink({
                      href: '{{reset_url}}',
                      label: 'Or copy and paste this link into your browser:',
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    note: 'Security email from <a href="{{site_url}}" target="_blank" style="color:#0284C7;text-decoration:underline;">tgstechinfo.com</a>.',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'content_submitted',
            template_name: 'Content Submitted for Review',
            subject: 'Your Article "{{content_title}}" Has Been Submitted for Review',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Article Submitted for Review',
                preheader: 'Your article "{{content_title}}" is pending editorial review.',
                headerTitle: 'Article Submitted for Review',
                headerSubtitle: 'Editorial Desk',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Your article has been successfully submitted for editorial review.</p>
                  ${emailDetailsTable({
                      rows: [
                          { label: 'Article Title', value: '<strong>{{content_title}}</strong>', raw: true },
                          { label: 'Category', value: '{{category}}', raw: true },
                          { label: 'Submitted On', value: '{{submitted_date}}', raw: true },
                          { label: 'Status', value: `<strong style="color:${BRAND.orangeDark};">Pending Review</strong>`, raw: true }
                      ],
                      bgColor: '#FFFBEB',
                      borderColor: '#FDE68A'
                  })}
                  <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">Our editorial team will review your article and get back to you within 2&ndash;3 business days.</p>
                  ${emailButton({
                      href: '{{dashboard_url}}',
                      text: 'View Your Dashboard',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 230,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'content_approved',
            template_name: 'Content Approved',
            subject: 'Great News! Your Article "{{content_title}}" Has Been Approved',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Article Approved',
                preheader: 'Great news! Your article "{{content_title}}" has been approved.',
                headerTitle: 'Article Approved!',
                headerSubtitle: 'Editorial Desk',
                headerBgColor: BRAND.greenDark,
                headerSubtitleColor: '#DCFCE7',
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Great news! Your article has been approved by our editorial team.</p>
                  ${emailDetailsTable({
                      rows: [
                          { label: 'Article Title', value: '<strong>{{content_title}}</strong>', raw: true },
                          { label: 'Category', value: '{{category}}', raw: true },
                          { label: 'Approved On', value: '{{approved_date}}', raw: true },
                          { label: 'Status', value: `<strong style="color:${BRAND.greenDark};">Approved</strong>`, raw: true }
                      ],
                      bgColor: '#F0FDF4',
                      borderColor: '#BBF7D0'
                  })}
                  <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">Your article is now scheduled for publication. You will receive another notification once it is live.</p>
                  ${emailButton({
                      href: '{{dashboard_url}}',
                      text: 'View Your Dashboard',
                      bgColor: BRAND.green,
                      borderColor: BRAND.greenDark,
                      width: 230,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'content_rejected',
            template_name: 'Content Rejected',
            subject: 'Update on Your Article "{{content_title}}" - Changes Requested',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Changes Requested',
                preheader: 'Our editorial team requested changes on "{{content_title}}".',
                headerTitle: 'Changes Requested',
                headerSubtitle: 'Editorial Review Update',
                headerBgColor: BRAND.redDark,
                headerSubtitleColor: '#FEE2E2',
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Our editorial team has reviewed your article and requested some changes before publication.</p>
                  ${emailDetailsTable({
                      rows: [
                          { label: 'Article Title', value: '<strong>{{content_title}}</strong>', raw: true },
                          { label: 'Category', value: '{{category}}', raw: true },
                          { label: 'Reviewed On', value: '{{reviewed_date}}', raw: true },
                          { label: 'Status', value: `<strong style="color:${BRAND.redDark};">Changes Requested</strong>`, raw: true }
                      ],
                      bgColor: '#FEF2F2',
                      borderColor: '#FECACA'
                  })}
                  ${emailInfoBox({
                      html: `<p style="margin:0 0 6px 0;font-family:${BRAND.fontStack};font-size:12px;font-weight:bold;text-transform:uppercase;color:${BRAND.slate500};">Editorial Feedback</p>
                             <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate900};">{{feedback}}</p>`,
                      bgColor: BRAND.slate50,
                      borderColor: BRAND.slate200,
                      accentColor: BRAND.red
                  })}
                  <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">Please make the requested changes and resubmit your article for review.</p>
                  ${emailButton({
                      href: '{{dashboard_url}}',
                      text: 'View & Edit Your Article',
                      bgColor: BRAND.red,
                      borderColor: BRAND.redDark,
                      width: 240,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Regards,<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    isTemplatePlaceholder: true
                })
            })
        },
        {
            template_type: 'content_published',
            template_name: 'Content Published',
            subject: 'Your Article "{{content_title}}" is Now Live!',
            include_logo: true,
            html_body: buildEmailShell({
                title: 'Your Article is Now Live',
                preheader: 'Congratulations! "{{content_title}}" is now published on TGS Tech Info.',
                headerTitle: 'Your Article is Now Live!',
                headerSubtitle: 'Published on TGS Tech Info',
                headerBgColor: BRAND.navy,
                logoUrl,
                siteUrl: '{{site_url}}',
                isTemplatePlaceholder: true,
                bodyHtml: `
                  <h2 style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:19px;font-weight:bold;color:${BRAND.slate900};">Hi {{first_name}},</h2>
                  <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:15px;line-height:1.6;color:${BRAND.slate700};">Exciting news! Your article has been published and is now live on <strong>TGS Tech Info</strong>.</p>
                  ${emailDetailsTable({
                      rows: [
                          { label: 'Article Title', value: '<strong>{{content_title}}</strong>', raw: true },
                          { label: 'Category', value: '{{category}}', raw: true },
                          { label: 'Published On', value: '{{published_date}}', raw: true },
                          { label: 'Status', value: `<strong style="color:${BRAND.blue};">Published</strong>`, raw: true }
                      ],
                      bgColor: '#F0F9FF',
                      borderColor: '#BAE6FD'
                  })}
                  <p style="margin:0 0 10px 0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate600};">Thank you for your valuable contribution to our community. Your article is now available for readers worldwide.</p>
                  ${emailButton({
                      href: '{{article_url}}',
                      text: 'Read Your Article',
                      bgColor: BRAND.orange,
                      borderColor: BRAND.orangeDark,
                      width: 220,
                      isTemplatePlaceholder: true
                  })}
                  <p style="margin:8px 0 0 0;font-family:${BRAND.fontStack};font-size:14px;color:${BRAND.slate700};">Share it with your network!<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`,
                footerHtml: emailFooter({
                    siteUrl: '{{site_url}}',
                    year: '{{year}}',
                    isTemplatePlaceholder: true
                })
            })
        }
    ];
}

module.exports = { getDefaultEmailTemplates };
