/**
 * Upgrade all email_templates rows in MySQL to cross-client bulletproof v2 HTML.
 * Safe & idempotent: updates existing templates by template_type or inserts if missing.
 */
const { pool } = require('../src/config/database');
const { getDefaultEmailTemplates } = require('../src/utils/defaultEmailTemplates');

async function upgradeAllEmailTemplates() {
    const templates = getDefaultEmailTemplates();

    for (const tpl of templates) {
        const [existing] = await pool.query(
            'SELECT id FROM email_templates WHERE template_type = ? ORDER BY id DESC LIMIT 1',
            [tpl.template_type]
        );

        if (existing.length > 0) {
            await pool.query(
                `UPDATE email_templates
                 SET template_name = ?, subject = ?, html_body = ?, include_logo = ?, is_active = 1, updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?`,
                [tpl.template_name, tpl.subject, tpl.html_body, tpl.include_logo ? 1 : 0, existing[0].id]
            );
            console.log(`✅ Upgraded template [${tpl.template_type}] (ID: ${existing[0].id})`);
        } else {
            await pool.query(
                `INSERT INTO email_templates (template_type, template_name, subject, html_body, is_active, include_logo)
                 VALUES (?, ?, ?, ?, 1, ?)`,
                [tpl.template_type, tpl.template_name, tpl.subject, tpl.html_body, tpl.include_logo ? 1 : 0]
            );
            console.log(`✅ Inserted missing template [${tpl.template_type}]`);
        }
    }

    const [rows] = await pool.query(
        `SELECT id, template_type, is_active, include_logo,
                (html_body LIKE '%data-email-v2="1"%') AS is_v2,
                LENGTH(html_body) AS bytes
         FROM email_templates ORDER BY id ASC`
    );
    console.table(rows);
}

upgradeAllEmailTemplates()
    .then(() => {
        console.log('🎉 All email templates upgraded to cross-client v2 layout.');
        process.exit(0);
    })
    .catch((err) => {
        console.error('❌ Upgrade failed:', err);
        process.exit(1);
    });
