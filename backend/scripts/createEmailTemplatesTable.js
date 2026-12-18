const { pool } = require('../src/config/database');
const { getDefaultEmailTemplates } = require('../src/utils/defaultEmailTemplates');

async function createEmailTemplatesTable() {
    try {
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS email_templates (
                id INT AUTO_INCREMENT PRIMARY KEY,
                template_type VARCHAR(100) NOT NULL,
                template_name VARCHAR(255) NOT NULL,
                subject VARCHAR(500) NOT NULL,
                html_body MEDIUMTEXT NOT NULL,
                is_active BOOLEAN DEFAULT TRUE,
                include_logo BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_template_type (template_type),
                INDEX idx_is_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `;

        await pool.query(createTableQuery);
        console.log('✅ Email templates table created successfully');

        const templates = getDefaultEmailTemplates();
        for (const template of templates) {
            await pool.query(
                `INSERT INTO email_templates (template_type, template_name, subject, html_body, is_active, include_logo)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [template.template_type, template.template_name, template.subject, template.html_body, true, template.include_logo ? 1 : 0]
            );
        }
        console.log('✅ Default bulletproof v2 email templates inserted successfully');
    } catch (error) {
        console.error('❌ Error creating email templates table:', error);
        throw error;
    }
}

createEmailTemplatesTable()
    .then(() => {
        console.log('Migration completed successfully');
        process.exit(0);
    })
    .catch((error) => {
        console.error('Migration failed:', error);
        process.exit(1);
    });
