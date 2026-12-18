const { sendEmail, escapeHtml, getPublicUrl } = require('../config/email');
const {
    BRAND,
    buildEmailShell,
    emailButton,
    emailInfoBox,
    emailDetailsTable,
    emailBadge,
    emailFallbackLink,
    resolveEmailLogoUrl,
    resolveSiteUrl
} = require('../utils/emailLayout');

/**
 * Generate iCalendar (RFC 5545 .ics) content for an event
 */
function generateIcsCalendar({ title, description, start_date, end_date, venue_name, venue_address, online_join_url, virtual_join_url, event_mode }) {
    const formatDateToIcs = (date) => {
        const d = new Date(date);
        return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const startIcs = formatDateToIcs(start_date);
    const endIcs = end_date ? formatDateToIcs(end_date) : formatDateToIcs(new Date(new Date(start_date).getTime() + 2 * 60 * 60 * 1000));
    const nowIcs = formatDateToIcs(new Date());
    const uid = `event-${Date.now()}-${Math.random().toString(36).substring(2, 9)}@tgstechinfo.com`;
    const effectiveJoin = virtual_join_url || online_join_url || null;
    const location = (event_mode === 'online' || event_mode === 'hybrid')
        ? (effectiveJoin || 'Online Virtual Meeting')
        : `${venue_name || ''}, ${venue_address || ''}`.trim().replace(/^,\s*|,\s*$/g, '');

    const cleanSummary = (title || 'TGS Tech Info Event').replace(/\r?\n/g, ' ');
    const cleanDesc = (description || '').replace(/<[^>]*>/g, '').replace(/\r?\n/g, '\\n').slice(0, 500);

    return [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//TGS Tech Info//Event Registration//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:REQUEST',
        'BEGIN:VEVENT',
        `UID:${uid}`,
        `DTSTAMP:${nowIcs}`,
        `DTSTART:${startIcs}`,
        `DTEND:${endIcs}`,
        `SUMMARY:${cleanSummary}`,
        `DESCRIPTION:${cleanDesc}`,
        `LOCATION:${location.replace(/\r?\n/g, ' ')}`,
        'STATUS:CONFIRMED',
        'SEQUENCE:0',
        'BEGIN:VALARM',
        'TRIGGER:-PT30M',
        'ACTION:DISPLAY',
        'DESCRIPTION:Event Reminder',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR'
    ].join('\r\n');
}

/**
 * Send Event Registration Confirmation Email
 */
async function sendEventConfirmationEmail({ attendee, event }) {
    const publicUrl = resolveSiteUrl(getPublicUrl());
    const logoUrl = resolveEmailLogoUrl(publicUrl);
    const eventUrl = `${publicUrl}/events/${encodeURIComponent(event.slug || '')}`;
    const safeFirstName = escapeHtml(attendee.first_name || 'Guest');
    const safeEventTitle = escapeHtml(event.title || 'TGS Tech Info Event');
    const safeTicketCode = escapeHtml(attendee.registration_code || 'CONFIRMED');
    const safeSpeaker = event.speaker_name ? escapeHtml(event.speaker_name) : null;
    const safeSpeakerRole = event.speaker_role ? escapeHtml(event.speaker_role) : '';
    const safeSpeakerCompany = event.speaker_company ? escapeHtml(event.speaker_company) : '';

    const startDateFormatted = new Date(event.start_date).toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
    });

    const isOnline = event.event_mode === 'online' || event.event_mode === 'hybrid';
    const isOffline = event.event_mode === 'offline' || event.event_mode === 'hybrid';
    const rawJoinUrl = event.virtual_join_url || event.online_join_url || null;
    const virtualJoinUrl = rawJoinUrl
        ? (rawJoinUrl.startsWith('http') ? rawJoinUrl : `https://${rawJoinUrl}`)
        : null;

    const detailsRows = [
        { label: 'Date & Time', value: startDateFormatted },
        { label: 'Mode', value: `${event.event_mode || 'Online'} (${event.event_type || 'Event'})` }
    ];
    if (isOnline && event.online_platform) {
        detailsRows.push({ label: 'Platform', value: event.online_platform });
    }
    if (isOffline && event.venue_name) {
        detailsRows.push({
            label: 'Venue',
            value: `${event.venue_name}${event.venue_address ? `, ${event.venue_address}` : ''}`
        });
    }
    if (safeSpeaker) {
        const roleInfo = safeSpeakerRole ? ` (${safeSpeakerRole}${safeSpeakerCompany ? `, ${safeSpeakerCompany}` : ''})` : '';
        detailsRows.push({ label: 'Keynote Speaker', value: `${safeSpeaker}${roleInfo}`, raw: true });
    }

    const actionHtml = isOnline && virtualJoinUrl
        ? `${emailButton({
              href: virtualJoinUrl,
              text: 'Join Event',
              bgColor: BRAND.orange,
              borderColor: BRAND.orangeDark,
              width: 220,
              marginTop: 18,
              marginBottom: 12
          })}
          ${emailFallbackLink({ href: virtualJoinUrl, label: 'Direct Join Link:' })}`
        : emailButton({
            href: eventUrl,
            text: 'View Event Details & Agenda',
            bgColor: BRAND.orange,
            borderColor: BRAND.orangeDark,
            width: 260,
            marginTop: 18,
            marginBottom: 12
        });

    const bodyHtml = `
      ${emailBadge({
          text: 'Registration Confirmed',
          bgColor: '#DCFCE7',
          textColor: '#166534',
          borderColor: '#BBF7D0'
      })}

      <p style="margin:0 0 12px 0;font-family:${BRAND.fontStack};font-size:16px;line-height:1.5;color:${BRAND.slate900};">Hi <strong>${safeFirstName}</strong>,</p>
      <p style="margin:0 0 18px 0;font-family:${BRAND.fontStack};font-size:14.5px;line-height:1.6;color:${BRAND.slate600};">Thank you for registering for our upcoming event! Your registration is officially confirmed. Please save the details below:</p>

      ${emailInfoBox({
          html: `<p style="margin:0 0 8px 0;font-family:${BRAND.fontStack};font-size:11.5px;font-weight:bold;text-transform:uppercase;letter-spacing:0.7px;color:${BRAND.slate500};text-align:center;">Your Registration Ticket Code</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;border-collapse:collapse;">
            <tr>
              <td align="center" bgcolor="#E0F2FE" style="background-color:#E0F2FE;border:1px solid #BAE6FD;border-radius:6px;padding:8px 18px;font-family:'Courier New',Courier,monospace;font-size:20px;font-weight:bold;letter-spacing:2px;color:#0369A1;">
                ${safeTicketCode}
              </td>
            </tr>
          </table>`,
          bgColor: BRAND.slate50,
          borderColor: BRAND.slate300,
          accentColor: null,
          marginTop: 0,
          marginBottom: 16
      })}

      ${emailDetailsTable({ rows: detailsRows, marginTop: 0, marginBottom: 18 })}

      ${actionHtml}

      ${emailInfoBox({
          html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:13px;line-height:1.55;color:#3730A3;"><strong>Calendar Invite Attached:</strong> We have attached an official <strong>.ics</strong> calendar file to this email. Open it to add this event directly to Google, Apple, or Outlook Calendar with auto-reminders.</p>`,
          bgColor: '#EEF2FF',
          borderColor: '#C7D2FE',
          accentColor: '#4F46E5',
          marginTop: 10,
          marginBottom: 20
      })}

      <p style="margin:0 0 14px 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.6;color:${BRAND.slate600};">
        If you have any questions prior to the event, please reply directly to this email or reach us at <a href="mailto:info@tgstechinfo.com" style="color:${BRAND.blue};text-decoration:underline;">info@tgstechinfo.com</a>.
      </p>
      <p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;line-height:1.6;color:${BRAND.slate700};">
        Looking forward to hosting you!<br />
        <strong style="color:${BRAND.slate900};">TGS Tech Info Events Team</strong>
      </p>`;

    const emailHtml = buildEmailShell({
        title: `Confirmed: ${event.title}`,
        preheader: `Your registration for ${event.title} is confirmed [${attendee.registration_code}].`,
        headerTitle: safeEventTitle,
        headerSubtitle: 'Event Registration Confirmed',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        logoUrl,
        isTemplatePlaceholder: true,
        footerOptions: {
            siteUrl: publicUrl,
            note: `You received this email because you registered for <strong>${safeEventTitle}</strong> on <a href="${escapeHtml(publicUrl)}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`
        }
    });

    const icsContent = generateIcsCalendar(event);

    return await sendEmail(
        attendee.email,
        `Confirmed: Registration for ${event.title} [${attendee.registration_code}]`,
        emailHtml,
        {
            isTransactional: true,
            attachments: [
                {
                    filename: `${event.slug || 'event'}-invite.ics`,
                    content: icsContent,
                    contentType: 'text/calendar; charset=utf-8; method=REQUEST'
                }
            ]
        }
    );
}

/**
 * Send Automated Event Reminder Email (24h or 1h before)
 */
async function sendEventReminderEmail({ attendee, event, timingLabel = 'Starting Soon' }) {
    const publicUrl = resolveSiteUrl(getPublicUrl());
    const logoUrl = resolveEmailLogoUrl(publicUrl);
    const eventUrl = `${publicUrl}/events/${encodeURIComponent(event.slug || '')}`;
    const safeFirstName = escapeHtml(attendee.first_name || 'Guest');
    const safeEventTitle = escapeHtml(event.title || 'TGS Tech Info Event');
    const safeTiming = escapeHtml(timingLabel);
    const safeTicketCode = escapeHtml(attendee.registration_code || '');
    const rawJoinUrl = event.virtual_join_url || event.online_join_url || null;
    const virtualJoinUrl = rawJoinUrl
        ? (rawJoinUrl.startsWith('http') ? rawJoinUrl : `https://${rawJoinUrl}`)
        : null;

    const startDateFormatted = new Date(event.start_date).toLocaleString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'short'
    });

    const isOnline = event.event_mode === 'online' || event.event_mode === 'hybrid';

    const actionHtml = isOnline && virtualJoinUrl
        ? `${emailButton({
              href: virtualJoinUrl,
              text: 'Join Event Now',
              bgColor: BRAND.orange,
              borderColor: BRAND.orangeDark,
              width: 220,
              marginTop: 18,
              marginBottom: 12
          })}
          ${emailFallbackLink({ href: virtualJoinUrl, label: 'Direct Join Link:' })}`
        : emailButton({
            href: eventUrl,
            text: 'View Event Details & Venue',
            bgColor: BRAND.orange,
            borderColor: BRAND.orangeDark,
            width: 250,
            marginTop: 18,
            marginBottom: 12
        });

    const bodyHtml = `
      ${emailInfoBox({
          html: `<p style="margin:0;font-family:${BRAND.fontStack};font-size:14px;font-weight:bold;color:#92400E;">Reminder: <strong>${safeEventTitle}</strong> is scheduled for ${escapeHtml(startDateFormatted)}.</p>`,
          bgColor: '#FEF3C7',
          borderColor: '#F59E0B',
          accentColor: '#D97706',
          marginTop: 0,
          marginBottom: 20
      })}

      <p style="margin:0 0 12px 0;font-family:${BRAND.fontStack};font-size:15px;color:${BRAND.slate900};">Hi <strong>${safeFirstName}</strong>,</p>
      <p style="margin:0 0 16px 0;font-family:${BRAND.fontStack};font-size:14.5px;line-height:1.6;color:${BRAND.slate600};">This is a quick reminder that your registered session is right around the corner! Get ready with your questions and notes.</p>

      ${safeTicketCode ? emailDetailsTable({
          rows: [
              { label: 'Ticket Code', value: `<strong style="font-family:'Courier New',Courier,monospace;color:#0369A1;">${safeTicketCode}</strong>`, raw: true },
              { label: 'Starts', value: startDateFormatted }
          ]
      }) : ''}

      ${actionHtml}

      <p style="margin:12px 0 0 0;font-family:${BRAND.fontStack};font-size:13.5px;line-height:1.6;color:${BRAND.slate500};">See you at the event!<br /><strong style="color:${BRAND.slate900};">TGS Tech Info Team</strong></p>`;

    const emailHtml = buildEmailShell({
        title: `Event Reminder: ${timingLabel}`,
        preheader: `Reminder: ${event.title} is starting soon.`,
        headerTitle: `Event Reminder: ${safeTiming}`,
        headerSubtitle: 'TGS Tech Info Events',
        headerBgColor: BRAND.navy,
        bodyHtml,
        siteUrl: publicUrl,
        logoUrl,
        isTemplatePlaceholder: true,
        footerOptions: {
            siteUrl: publicUrl,
            note: `Event reminder for your registration on <a href="${escapeHtml(publicUrl)}" target="_blank" style="color:${BRAND.blue};text-decoration:underline;">tgstechinfo.com</a>.`
        }
    });

    return await sendEmail(
        attendee.email,
        `Reminder [${timingLabel}]: ${event.title}`,
        emailHtml,
        { isTransactional: true }
    );
}

module.exports = {
    generateIcsCalendar,
    sendEventConfirmationEmail,
    sendEventReminderEmail
};
