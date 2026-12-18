const { pool } = require('../src/config/database');
const { getDefaultEmailTemplates } = require('../src/utils/defaultEmailTemplates');

async function addNewEmailTemplates() {
    try {
        const targetTypes = new Set(['password_reset', 'newsletter_subscription', 'case_study_download']);
        const templates = getDefaultEmailTemplates().filter(t => targetTypes.has(t.template_type));

        for (const template of templates) {
            const [existing] = await pool.query(
                'SELECT id FROM email_templates WHERE template_type = ?',
                [template.template_type]
            );

            if (existing.length > 0) {
                await pool.query(
                    `UPDATE email_templates
                     SET template_name = ?, subject = ?, html_body = ?, is_active = true, include_logo = true, updated_at = CURRENT_TIMESTAMP
                     WHERE template_type = ?`,
                    [template.template_name, template.subject, template.html_body, template.template_type]
                );
                console.log(`✅ Updated template: ${template.template_type}`);
            } else {
                await pool.query(
                    `INSERT INTO email_templates (template_type, template_name, subject, html_body, is_active, include_logo)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [template.template_type, template.template_name, template.subject, template.html_body, true, true]
                );
                console.log(`✅ Inserted template: ${template.template_type}`);
            }
        }

        console.log('✅ All new bulletproof v2 email templates added successfully');
    } catch (error) {
        console.error('❌ Error adding new email templates:', error);
        throw error;
    }
}

addNewEmailTemplates()
    .then(() => {
        console.log('Migration completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration failed:', error);
        process.exit(1);
    });
