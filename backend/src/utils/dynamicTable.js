const { pool } = require('../config/database');

const GROUP_1050_TITLES = [
    'manufacturing software advisor consultation',
    'hr software advisor consultation',
    'crm software advisor consultation',
    'supply chain & logistics software consultation',
    'lms software advisor consultation',
    'project management software consultation',
    'accounting software advisor consultation',
    'medical & practice management software consultation'
];

const GROUP_1050_SLUGS = [
    'manufacturing-appointment',
    'hr-appointment',
    'crm-appointment',
    'supply-chain-appointment',
    'lms-appointment',
    'project-management-appointment',
    'accounting-appointment',
    'medical-appointment'
];

const GROUP_1010_TITLES = [
    'hris software comparison 2026: dayforce vs. ukg pro vs. workday',
    'hr management software pricing guide 2026: costs, plans & buying insights',
    'hris software comparison: adp workforce now vs. bamboohr vs. workday hcm vs. rippling',
    'hris software guide: top features, benefits & pricing comparison',
    'top 15 lms software pricing comparison - features, costs & buyer insights',
    'top 10 lms software for employee training in 2026: free analyst report',
    'marketing automation software battlecard: hubspot vs. mailchimp vs. zoho',
    'top payroll software comparison: paylocity vs. paychex vs. paycom',
    'top 30 crm software comparison battlecard 2025',
    'top 10 hr payroll software for 2026: free analyst report',
    "top 30 recruitment software: 2026 comparison & buyer's guide"
];

const GROUP_1010_SLUGS = [
    'top-10-hr-payroll-software-2026-free-analyst-report',
    'top-30-crm-software-comparison-battlecard-2025',
    'top-30-recruitment-software-comparison-battlecard-2026'
];

const normalizeText = (val) => String(val || '').toLowerCase().replace(/[’‘`]/g, "'").trim();

/**
 * Match a content record's title/slug/code to a grouped submission table code (e.g. '1050', '1010')
 * or fall back to its own contentId.
 */
const matchGroupCodeFromMeta = (meta) => {
    if (!meta) return null;
    if (meta.submission_table_code && String(meta.submission_table_code).trim()) {
        return String(meta.submission_table_code).trim().replace(/[^a-zA-Z0-9_]/g, '');
    }

    const title = normalizeText(meta.title);
    const seoTitle = normalizeText(meta.seo_meta_title);
    const slug = normalizeText(meta.slug);

    if (
        GROUP_1050_TITLES.some(t => title.includes(t) || seoTitle.includes(t)) ||
        GROUP_1050_SLUGS.includes(slug)
    ) {
        return '1050';
    }

    if (
        GROUP_1010_TITLES.some(t => title.includes(t) || seoTitle.includes(t)) ||
        GROUP_1010_SLUGS.includes(slug)
    ) {
        return '1010';
    }

    return null;
};

/**
 * Resolve the submission table code (e.g. '1050', '1010', or String(contentId))
 */
const getSubmissionTableCode = async (contentId, contentMeta = null) => {
    const directMatch = matchGroupCodeFromMeta(contentMeta);
    if (directMatch) return directMatch;

    if (contentId !== undefined && contentId !== null && String(contentId).trim() !== '') {
        try {
            let rows;
            try {
                [rows] = await pool.query(
                    'SELECT id, title, slug, seo_meta_title, submission_table_code FROM contents WHERE id = ? LIMIT 1',
                    [contentId]
                );
            } catch (colErr) {
                // Fallback if submission_table_code column hasn't been added yet
                [rows] = await pool.query(
                    'SELECT id, title, slug, seo_meta_title FROM contents WHERE id = ? LIMIT 1',
                    [contentId]
                );
            }
            if (rows && rows[0]) {
                const dbMatch = matchGroupCodeFromMeta(rows[0]);
                if (dbMatch) return dbMatch;
            }
        } catch (err) {
            console.warn('[getSubmissionTableCode] Lookup fallback:', err.message);
        }
    }

    return String(contentId);
};

/**
 * Resolve the full MySQL table name (e.g. 'form_submissions_1050')
 */
const resolveSubmissionTableName = async (contentId, contentMeta = null) => {
    const code = await getSubmissionTableCode(contentId, contentMeta);
    return `form_submissions_${code}`;
};

/**
 * Generate MySQL column type based on field type
 */
const getMySQLType = (fieldType) => {
    const typeMap = {
        'text': 'VARCHAR(255)',
        'email': 'VARCHAR(255)',
        'number': 'DECIMAL(10,2)',
        'textarea': 'TEXT',
        'select': 'VARCHAR(255)',
        'checkbox': 'BOOLEAN',
        'date': 'DATE',
        'phone': 'VARCHAR(20)',
        'url': 'VARCHAR(500)',
        'file': 'VARCHAR(255)'
    };
    return typeMap[fieldType] || 'VARCHAR(255)';
};

/**
 * Sanitize column name to be MySQL-compatible
 */
const sanitizeColumnName = (name) => {
    return name
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, '_')
        .replace(/^([0-9])/, '_$1') // Prevent starting with number
        .substring(0, 64); // MySQL column name limit
};

/**
 * Create dynamic table for content form submissions
 */
const createDynamicTable = async (contentId, slug, customFields) => {
    try {
        if (!customFields || !Array.isArray(customFields) || customFields.length === 0) {
            console.log(`No custom fields for content ${contentId}, skipping table creation`);
            return { success: true, message: 'No custom fields to create table for' };
        }

        const tableName = `form_submissions_${contentId}`;
        
        // Check if table already exists
        const [existingTables] = await pool.query(
            `SHOW TABLES LIKE '${tableName}'`
        );
        
        if (existingTables.length > 0) {
            console.log(`Table ${tableName} already exists, updating schema if needed`);
            return await updateDynamicTable(tableName, customFields);
        }

        // Build CREATE TABLE statement
        let createSQL = `
            CREATE TABLE ${tableName} (
                id INT AUTO_INCREMENT PRIMARY KEY,
                content_id INT NULL DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                ip_address VARCHAR(45),
                user_agent TEXT
        `;

        // Add dynamic columns for each custom field
        for (const field of customFields) {
            const columnName = sanitizeColumnName(field.name || field.label);
            const columnType = getMySQLType(field.type);
            const nullable = field.required === false ? 'NULL' : 'NOT NULL';
            const defaultValue = field.required === false ? 'DEFAULT NULL' : '';
            
            createSQL += `, ${columnName} ${columnType} ${nullable} ${defaultValue}`;
        }

        createSQL += `, INDEX idx_content_id (content_id)`;
        createSQL += `) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

        await pool.query(createSQL);
        console.log(`Created dynamic table: ${tableName}`);
        
        return { success: true, tableName };
    } catch (error) {
        console.error('Error creating dynamic table:', error);
        throw error;
    }
};

/**
 * Update existing dynamic table schema if fields changed
 */
const updateDynamicTable = async (tableName, customFields) => {
    try {
        // Check if table already exists
        const [existingTables] = await pool.query(
            `SHOW TABLES LIKE '${tableName}'`
        );
        
        if (existingTables.length === 0) {
            console.log(`Table ${tableName} does not exist, creating it`);
            const contentId = tableName.replace('form_submissions_', '');
            return await createDynamicTable(contentId, null, customFields);
        }

        // Get existing columns
        const [columns] = await pool.query(`SHOW COLUMNS FROM ${tableName}`);
        const existingColumns = columns.map(col => col.Field);
        
        // Standard columns that should always exist
        const standardColumns = ['id', 'content_id', 'created_at', 'updated_at', 'ip_address', 'user_agent'];
        
        // Add new columns
        for (const field of customFields) {
            const columnName = sanitizeColumnName(field.name || field.label);
            
            if (!existingColumns.includes(columnName)) {
                const columnType = getMySQLType(field.type);
                const nullable = field.required === false ? 'NULL' : 'NOT NULL';
                const defaultValue = field.required === false ? 'DEFAULT NULL' : '';
                
                const alterSQL = `
                    ALTER TABLE ${tableName} 
                    ADD COLUMN ${columnName} ${columnType} ${nullable} ${defaultValue}
                `;
                await pool.query(alterSQL);
                console.log(`Added column ${columnName} to ${tableName}`);
            }
        }
        
        return { success: true, tableName, message: 'Table schema updated' };
    } catch (error) {
        console.error('Error updating dynamic table:', error);
        throw error;
    }
};

/**
 * Insert form submission into dynamic table
 */
const insertIntoDynamicTable = async (contentId, formData) => {
    try {
        const tableName = `form_submissions_${contentId}`;
        
        // Check if table exists
        const [existingTables] = await pool.query(
            `SHOW TABLES LIKE '${tableName}'`
        );
        
        if (existingTables.length === 0) {
            console.log(`Table ${tableName} does not exist, auto-creating...`);
            const autoFields = Object.keys(formData)
                .filter(k => !['id', 'content_id', 'created_at', 'updated_at', 'ip_address', 'user_agent'].includes(k))
                .map(k => ({ name: k, label: k, type: 'text', required: false }));
            await createDynamicTable(contentId, null, autoFields);
        }
        
        // Get table columns
        const [columns] = await pool.query(`SHOW COLUMNS FROM ${tableName}`);
        const columnNames = columns.map(col => col.Field);
        
        // Filter form data — auto-add columns that don't exist yet (VARCHAR 500 NULL)
        const filteredData = {};
        const systemColumns = ['id', 'content_id', 'created_at', 'updated_at'];
        
        for (const [key, value] of Object.entries(formData)) {
            const sanitizedKey = sanitizeColumnName(key);
            if (systemColumns.includes(sanitizedKey)) continue;
            if (sanitizedKey === '') continue;
            
            // If column doesn't exist yet, create it dynamically
            if (!columnNames.includes(sanitizedKey)) {
                try {
                    await pool.query(
                        `ALTER TABLE ${tableName} ADD COLUMN ${sanitizedKey} VARCHAR(500) NULL DEFAULT NULL`
                    );
                    columnNames.push(sanitizedKey); // keep local list in sync
                    console.log(`Auto-added column ${sanitizedKey} to ${tableName}`);
                } catch (alterErr) {
                    console.warn(`Could not add column ${sanitizedKey}:`, alterErr.message);
                    continue; // skip this field if we can't add the column
                }
            }
            
            // Handle boolean/optin conversions
            if (sanitizedKey === 'optin') {
                filteredData[sanitizedKey] = (value === 'on' || value === true || value === '1' || value === 1 || value === 'true') ? 1 : 0;
            } else {
                filteredData[sanitizedKey] = value !== undefined && value !== null ? String(value) : null;
            }
        }
        
        // Build INSERT query with exact IST submission timestamp
        const { getNowInIST } = require('./dateHelper');
        const currentIstTime = getNowInIST();

        const insertColumns = [...Object.keys(filteredData)];
        const insertVals = [...Object.values(filteredData)];

        if (columnNames.includes('created_at')) {
            insertColumns.push('created_at');
            insertVals.push(currentIstTime);
        }

        const numContentId = Number(contentId);
        const validContentId = (!isNaN(numContentId) && numContentId > 0) ? numContentId : null;
        insertColumns.push('content_id');
        insertVals.push(validContentId);

        const placeholders = insertColumns.map(() => '?').join(', ');
        const insertSQL = `
            INSERT INTO ${tableName} (${insertColumns.join(', ')})
            VALUES (${placeholders})
        `;
        
        const [result] = await pool.query(insertSQL, insertVals);
        console.log(`Inserted form submission into ${tableName} with ID ${result.insertId} at ${currentIstTime} (IST)`);
        
        return { success: true, insertId: result.insertId, tableName };
    } catch (error) {
        console.error('Error inserting into dynamic table:', error);
        throw error;
    }
};

/**
 * Get submissions from dynamic table
 */
const getDynamicTableSubmissions = async (contentId, { limit = 50, offset = 0 } = {}) => {
    try {
        const tableName = `form_submissions_${contentId}`;
        
        // Check if table exists
        const [existingTables] = await pool.query(
            `SHOW TABLES LIKE '${tableName}'`
        );
        
        if (existingTables.length === 0) {
            return { rows: [], total: 0 };
        }
        
        // Get total count
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) as total FROM ${tableName}`
        );
        
        // Get rows
        const [rows] = await pool.query(
            `SELECT * FROM ${tableName} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
            [parseInt(limit), parseInt(offset)]
        );
        
        return { rows, total };
    } catch (error) {
        console.error('Error getting dynamic table submissions:', error);
        throw error;
    }
};

/**
 * Drop dynamic table (for content deletion)
 */
const dropDynamicTable = async (contentId) => {
    try {
        const tableName = `form_submissions_${contentId}`;
        
        const [existingTables] = await pool.query(
            `SHOW TABLES LIKE '${tableName}'`
        );
        
        if (existingTables.length > 0) {
            await pool.query(`DROP TABLE ${tableName}`);
            console.log(`Dropped table: ${tableName}`);
        }
        
        return { success: true };
    } catch (error) {
        console.error('Error dropping dynamic table:', error);
        throw error;
    }
};

module.exports = {
    createDynamicTable,
    updateDynamicTable,
    insertIntoDynamicTable,
    getDynamicTableSubmissions,
    dropDynamicTable,
    getMySQLType,
    sanitizeColumnName,
    getSubmissionTableCode,
    resolveSubmissionTableName,
    matchGroupCodeFromMeta
};
