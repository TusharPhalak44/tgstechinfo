const Content = require('../models/Content');
const User = require('../models/User');
const LandingPage = require('../models/LandingPage');
const Category = require('../models/Category');
const DataRequest = require('../models/DataRequest');
const Media = require('../models/Media');
const { pool } = require('../config/database');
const { sendEmail, accessGrantEmailTemplate, sendTemplatedEmail } = require('../config/email');
const { createNotification } = require('./notificationController');
const logAudit = require('../utils/auditLogger');
const { formatDateForEmail } = require('../utils/dateHelper');
const SitemapService = require('../services/sitemapService');

const stripEmDash = (val) => {
    if (typeof val === 'string') return val.replace(/—/g, '-');
    if (val && typeof val === 'object' && !Array.isArray(val)) {
        const out = {};
        for (const k of Object.keys(val)) out[k] = stripEmDash(val[k]);
        return out;
    }
    return val;
};

// ✅ Get pending content for review
exports.getPendingContent = async (req, res) => {
    try {
        const { status, page = 1, limit } = req.query;

        const filters = {};

        // Only apply pagination if limit is provided
        if (limit) {
            const offset = (page - 1) * limit;
            filters.limit = parseInt(limit);
            filters.offset = parseInt(offset) || 0;
        }

        if (status && status !== 'all') filters.status = status;

        const { rows, total } = await Content.findAll(filters);
        res.json({ data: rows, total });
    } catch (error) {
        console.error('Get pending content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Review content - Approve, Reject, Request Changes, Publish
exports.reviewContent = async (req, res) => {
    try {
        const { id } = req.params;
        const { action, comment } = req.body;

        const content = await Content.findById(id);
        if (!content) {
            return res.status(404).json({ message: 'Content not found' });
        }

        let status;
        let responseMessage;

        // Get user and category details for email templates
        const user = content.user_id ? await User.findById(content.user_id) : null;
        const category = content.category_id ? await Category.findById(content.category_id) : null;
        const rawFrontend = process.env.SITE_URL || process.env.FRONTEND_URL || 'http://localhost:5173';
        const frontendUrl = rawFrontend.split(',')[0].trim();
        const userDashboardUrl = `${frontendUrl}/user-dashboard/my-content`;

        switch (action) {
            case 'approve':
                status = 'approved';
                responseMessage = 'Content approved successfully';
                if (user && user.email) {
                    try {
                        await sendTemplatedEmail('content_approved', user.email, {
                            first_name: user.first_name,
                            last_name: user.last_name,
                            content_title: content.title,
                            category: category?.name || 'Uncategorized',
                            approved_date: formatDateForEmail(new Date()),
                            dashboard_url: userDashboardUrl
                        });
                    } catch (e) { console.warn('Email failed:', e.message); }
                }
                try {
                    await sendTemplatedEmail('content_approved', user.email, {
                        first_name: user.first_name,
                        last_name: user.last_name,
                        content_title: content.title,
                        category: category?.name || 'Uncategorized',
                        approved_date: new Date().toLocaleDateString(),
                        dashboard_url: `${frontendUrl}/user-dashboard`
                    });
                } catch (e) { console.warn('Email failed:', e.message); }
                break;
            case 'publish':
                status = 'published';
                responseMessage = 'Content published successfully';
                if (user && user.email) {
                    try {
                        await sendTemplatedEmail('content_published', user.email, {
                            first_name: user.first_name,
                            last_name: user.last_name,
                            content_title: content.title,
                            category: category?.name || 'Uncategorized',
                            published_date: formatDateForEmail(new Date()),
                            article_url: `${frontendUrl}/article/${content.slug}`,
                            dashboard_url: userDashboardUrl
                        });
                    } catch (e) { console.warn('Email failed:', e.message); }
                }
                try {
                    await sendTemplatedEmail('content_published', user.email, {
                        first_name: user.first_name,
                        last_name: user.last_name,
                        content_title: content.title,
                        category: category?.name || 'Uncategorized',
                        published_date: new Date().toLocaleDateString(),
                        article_url: `${frontendUrl}/article/${content.slug}`,
                        dashboard_url: `${frontendUrl}/user-dashboard`
                    });
                } catch (e) { console.warn('Email failed:', e.message); }

                break;
            case 'reject':
                status = 'rejected';
                responseMessage = 'Content rejected';
                if (user && user.email) {
                    try {
                        await sendTemplatedEmail('content_rejected', user.email, {
                            first_name: user.first_name,
                            last_name: user.last_name,
                            content_title: content.title,
                            category: category?.name || 'Uncategorized',
                            reviewed_date: formatDateForEmail(new Date()),
                            feedback: comment || 'No specific reason provided',
                            dashboard_url: userDashboardUrl
                        });
                    } catch (e) { console.warn('Email failed:', e.message); }
                }

                break;
            case 'request_changes':
                status = 'changes_requested';
                responseMessage = 'Changes requested';
                if (user && user.email) {
                    try {
                        await sendTemplatedEmail('content_rejected', user.email, {
                            first_name: user.first_name,
                            last_name: user.last_name,
                            content_title: content.title,
                            category: category?.name || 'Uncategorized',
                            reviewed_date: formatDateForEmail(new Date()),
                            feedback: comment || 'Please review and make necessary changes.',
                            dashboard_url: userDashboardUrl
                        });
                    } catch (e) { console.warn('Email failed:', e.message); }
                }
                break;
            default:
                return res.status(400).json({ message: 'Invalid action' });
        }

        const updatedContent = await Content.updateStatus(id, status, comment);

        // Automated Subscriber Notification Trigger upon Publication Transition
        if (status === 'published' && content.status !== 'published') {
            try {
                const ContentNotificationService = require('../services/contentNotificationService');
                ContentNotificationService.notifySubscribersOnPublication(id).catch(err => {
                    console.error('[reviewContent] Publication notification error:', err.message);
                });
            } catch (notifErr) {
                console.error('[reviewContent] Could not trigger notification service:', notifErr.message);
            }
        }

        const notifMessages = {
            approved: `Your content "${content.title}" has been approved.`,
            published: `Your content "${content.title}" has been published.`,
            rejected: `Your content "${content.title}" has been rejected.${comment ? ' Reason: ' + comment : ''}`,
            changes_requested: `Changes requested for "${content.title}".${comment ? ' Comment: ' + comment : ''}`,
        };
        if (notifMessages[status]) {
            await createNotification(content.user_id, content.id, status, notifMessages[status]);
        }

        // Log to audit logs
        await logAudit(req, action, 'content', id, `${action} content: ${content.title}${comment ? ' - ' + comment : ''}`, 'success');

        // Automatically update sitemap whenever content status changes
        SitemapService.notifyContentChanged();

        res.json({ message: responseMessage, content: updatedContent });
    } catch (error) {
        console.error('Review content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get content details for admin review
exports.getContentDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const content = await Content.findById(id);

        if (!content) {
            return res.status(404).json({ message: 'Content not found' });
        }

        res.json(content);
    } catch (error) {
        console.error('Get content details error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get all content (with filters)
exports.getAllContent = async (req, res) => {
    try {
        const { status, user_id, category_id, content_type, content_type_id, limit = 20, offset = 0 } = req.query;
        const filters = {};

        if (status) filters.status = status;
        if (user_id) filters.user_id = user_id;
        if (category_id) filters.category_id = category_id;

        // Handle content_type (slug) by converting to content_type_id
        if (content_type && !content_type_id) {
            const ContentType = require('../models/ContentType');
            const contentType = await ContentType.findBySlug(content_type);
            if (contentType) {
                filters.content_type_id = contentType.id;
            }
        } else if (content_type_id) {
            filters.content_type_id = content_type_id;
        }

        if (limit) filters.limit = parseInt(limit);
        if (offset) filters.offset = parseInt(offset);

        const { rows, total } = await Content.findAll(filters);
        res.json({ data: rows, total });
    } catch (error) {
        console.error('Get all content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Admin create user
exports.createUser = async (req, res) => {
    try {
        const { first_name, last_name, email, job_title, company_name, country, password, role } = req.body;

        if (!first_name || !last_name || !email || !password) {
            return res.status(400).json({ message: 'first_name, last_name, email and password are required' });
        }

        const existing = await User.findByEmail(email);
        if (existing) {
            return res.status(409).json({ message: 'A user with that email already exists' });
        }

        const { hashPassword } = require('../config/auth');
        const password_hash = await hashPassword(password);

        const user = await User.create({
            first_name,
            last_name,
            email,
            job_title,
            company_name,
            country,
            password_hash,
            role: role || 'user'
        });

        delete user.password_hash;

        // Log to audit logs
        await logAudit(req, 'create', 'user', user.id, `Created user: ${user.email} with role ${user.role}`, 'success');

        res.status(201).json({ message: 'User created successfully', user });
    } catch (error) {
        console.error('Admin create user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get all users
exports.getAllUsers = async (req, res) => {
    try {
        const { limit, offset, search, role } = req.query;
        const whereClauses = [];
        const params = [];

        if (search && String(search).trim() !== '') {
            whereClauses.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ?)');
            const s = `%${String(search).trim()}%`;
            params.push(s, s, s);
        }

        if (role && String(role).trim() !== '') {
            whereClauses.push('role = ?');
            params.push(String(role).trim());
        }

        const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

        let limitSql = '';
        if (limit !== undefined && !isNaN(Number(limit))) {
            const lim = Math.max(1, parseInt(limit, 10));
            const off = offset !== undefined && !isNaN(Number(offset)) ? Math.max(0, parseInt(offset, 10)) : 0;
            limitSql = 'LIMIT ? OFFSET ?';
            params.push(lim, off);
        }

        const [rows] = await pool.query(`
            SELECT id, first_name, last_name, email, job_title, company_name, country, role, is_active, created_at
            FROM users
            ${whereSql}
            ORDER BY created_at DESC
            ${limitSql}
        `, params);

        res.json(rows);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Update user details
exports.updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        const { first_name, last_name, job_title, company_name, country, role, password, is_active } = req.body;

        // Check if user exists
        const existingUser = await User.findById(id);
        if (!existingUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        const updateData = {};
        if (first_name !== undefined) updateData.first_name = first_name;
        if (last_name !== undefined) updateData.last_name = last_name;
        if (job_title !== undefined) updateData.job_title = job_title;
        if (company_name !== undefined) updateData.company_name = company_name;
        if (country !== undefined) updateData.country = country;
        if (role !== undefined) updateData.role = role;
        if (is_active !== undefined) updateData.is_active = is_active;

        let passwordChanged = false;
        // Handle password update if admin provided a new password
        if (password !== undefined && password !== null && String(password).trim().length > 0) {
            const rawPassword = String(password).trim();
            if (rawPassword.length < 6) {
                return res.status(400).json({ message: 'Password must be at least 6 characters long' });
            }
            const { hashPassword } = require('../config/auth');
            updateData.password_hash = await hashPassword(rawPassword);
            passwordChanged = true;
        }

        const user = await User.update(id, updateData);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // If password changed, invalidate existing sessions so new credentials are required
        if (passwordChanged) {
            try {
                const UserSession = require('../models/UserSession');
                await UserSession.deactivateAllForUser(id);
            } catch (sessErr) {
                console.error('[adminController.updateUser] Error deactivating user sessions (non-fatal):', sessErr);
            }
        }

        delete user.password_hash;

        // Log to audit logs (non-fatal)
        try {
            const passwordLogMsg = passwordChanged ? ' and changed password' : '';
            await logAudit(req, 'update', 'user', id, `Updated user details${passwordLogMsg} for: ${user.email}`, 'success');
        } catch (auditErr) {
            console.error('[adminController.updateUser] Audit log error (non-fatal):', auditErr);
        }

        res.json({ message: 'User updated successfully', user, passwordChanged });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// ✅ Admin direct change / reset user password
exports.changeUserPassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { password, unlock_account = true, invalidate_sessions = true } = req.body;

        if (!password || String(password).trim().length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        const existingUser = await User.findById(id);
        if (!existingUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        const rawPassword = String(password).trim();
        const { hashPassword } = require('../config/auth');
        const password_hash = await hashPassword(rawPassword);

        // Update password and clear reset tokens & lock counters
        await User.updatePassword(id, password_hash);

        // If unlock_account is requested, make sure account is active and not locked
        if (unlock_account) {
            await pool.query(
                'UPDATE users SET is_active = 1, failed_login_attempts = 0, last_failed_login = NULL, locked_until = NULL WHERE id = ?',
                [id]
            );
        }

        // Invalidate previous sessions
        if (invalidate_sessions) {
            try {
                const UserSession = require('../models/UserSession');
                await UserSession.deactivateAllForUser(id);
            } catch (sessErr) {
                console.error('[adminController.changeUserPassword] Error deactivating sessions (non-fatal):', sessErr);
            }
        }

        // Audit log (non-fatal)
        try {
            await logAudit(req, 'change_password', 'user', id, `Admin updated password for user: ${existingUser.email}`, 'success');
        } catch (auditErr) {
            console.error('[adminController.changeUserPassword] Audit error (non-fatal):', auditErr);
        }

        const updatedUser = await User.findById(id);
        res.json({
            message: `Password updated successfully for ${existingUser.email}. The user can now log in with the new password.`,
            user: updatedUser
        });
    } catch (error) {
        console.error('Admin change user password error:', error);
        res.status(500).json({ message: error.message || 'Server error' });
    }
};

// ✅ Update user status (active/inactive)
exports.updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { is_active } = req.body;

        const user = await User.update(id, { is_active });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Log to audit logs
        await logAudit(req, 'update', 'user', id, `Updated user status to ${is_active} for user: ${user.email}`, 'success');

        res.json({ message: 'User status updated successfully', user });
    } catch (error) {
        console.error('Update user status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Delete user
exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        // Prevent deleting yourself
        if (parseInt(id) === req.user.id) {
            return res.status(400).json({ message: 'Cannot delete your own account' });
        }

        const deleted = await User.delete(id);
        if (!deleted) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Log to audit logs
        await logAudit(req, 'delete', 'user', id, `Deleted user with ID: ${id}`, 'success');

        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get user's content (for admin to see user's work)
exports.getUserContent = async (req, res) => {
    try {
        const { id } = req.params;
        const { rows } = await Content.findAll({ user_id: id });
        res.json(rows);
    } catch (error) {
        console.error('Get user content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Admin edit content directly
exports.adminEditContent = async (req, res) => {
    try {
        const { id } = req.params;
        const content = await Content.findById(id);
        if (!content) return res.status(404).json({ message: 'Content not found' });

        const fields = ['title', 'short_description', 'content', 'category_id', 'content_type_id',
            'seo_meta_title', 'seo_meta_description', 'seo_meta_keywords', 'scheduled_publish_date', 'schedule_type', 'webhook_url', 'redirect_url',
            'webhook_field_mapping', 'builder_layout', 'builder_content_elements', 'builder_page_data',
            'custom_fields', 'webinar_date', 'hosted_by', 'platform', 'webinar_type', 'join_link',
            'email_subject', 'email_template', 'case_study_headline', 'case_study_summary'];

        const updateData = {};
        fields.forEach(f => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });

        const bannerFile = req.files?.banner_image?.[0];
        if (bannerFile) {
            let existingBanner = null;
            try {
                existingBanner = await Media.findByOriginalName(bannerFile.originalname);
            } catch (mediaLookupError) {
                console.warn('Banner media lookup failed; saving as a new media record:', mediaLookupError.message);
            }
            updateData.banner_image = existingBanner?.filename || bannerFile.filename;
        }

        if (req.body.tags) {
            const tags = req.body.tags.split(',').map(t => t.trim()).filter(Boolean);
            updateData.tags = JSON.stringify(tags);
        }
        if (req.files?.pdf_file?.[0]) updateData.pdf_file = req.files.pdf_file[0].filename;
        if (req.files?.video_file?.[0]) updateData.video_file = req.files.video_file[0].filename;
        if (req.body.webinar_date !== undefined) updateData.webinar_date = req.body.webinar_date;
        if (req.body.custom_fields) updateData.custom_fields = req.body.custom_fields;
        if (req.body.webhook_field_mapping) updateData.webhook_field_mapping = req.body.webhook_field_mapping;

        // Persist the banner first so the content can never reference a missing media row.
        if (bannerFile) {
            const ext = bannerFile.filename.split('.').pop().toLowerCase();
            const fileData = bannerFile.buffer || (bannerFile.path && require('fs').existsSync(bannerFile.path) ? require('fs').readFileSync(bannerFile.path) : null);
            if (!fileData) throw new Error('Uploaded banner image data is missing');
            await Media.create({
                filename: bannerFile.filename,
                original_name: bannerFile.originalname,
                file_path: `/uploads/${bannerFile.filename}`,
                file_type: ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext) ? 'image' : 'other',
                file_size: bannerFile.size,
                mime_type: bannerFile.mimetype,
                folder: 'Images',
                uploaded_by: req.user.id,
                file_data: fileData
            });
            if (bannerFile.path && require('fs').existsSync(bannerFile.path)) {
                try { require('fs').unlinkSync(bannerFile.path); } catch (e) { }
            }
            updateData.banner_image = bannerFile.filename;
        }

        const updated = await Content.update(id, stripEmDash(updateData));

        // Automatically update sitemap whenever content is updated by admin
        SitemapService.notifyContentChanged();

        // Save PDF to media_files
        if (req.files?.pdf_file?.[0]) {
            try {
                const pdfFile = req.files.pdf_file[0];
                const Media = require('../models/Media');
                const fileData = pdfFile.buffer || (pdfFile.path && require('fs').existsSync(pdfFile.path) ? require('fs').readFileSync(pdfFile.path) : null);
                await Media.create({
                    filename: pdfFile.filename,
                    original_name: pdfFile.originalname,
                    file_path: `/uploads/${pdfFile.filename}`,
                    file_type: 'document',
                    file_size: pdfFile.size,
                    mime_type: pdfFile.mimetype,
                    folder: 'Documents',
                    uploaded_by: req.user.id,
                    file_data: fileData
                });
                if (pdfFile.path && require('fs').existsSync(pdfFile.path)) {
                    try { require('fs').unlinkSync(pdfFile.path); } catch (e) { }
                }
            } catch (e) { console.error('Media save error:', e.message); }
        }
        if (req.files?.video_file?.[0]) {
            try {
                const videoFile = req.files.video_file[0];
                const Media = require('../models/Media');
                const fileData = videoFile.buffer || (videoFile.path && require('fs').existsSync(videoFile.path) ? require('fs').readFileSync(videoFile.path) : null);
                await Media.create({
                    filename: videoFile.filename,
                    original_name: videoFile.originalname,
                    file_path: `/uploads/${videoFile.filename}`,
                    file_type: 'video',
                    file_size: videoFile.size,
                    mime_type: videoFile.mimetype,
                    folder: 'Videos',
                    uploaded_by: req.user.id,
                    file_data: fileData // Store video directly in database like images
                });
                console.log('✓ Video file added to media_files table (admin) with database storage:', videoFile.filename);

                // Clean up the uploaded file from filesystem since it's now in database
                if (videoFile.path && require('fs').existsSync(videoFile.path)) {
                    try {
                        require('fs').unlinkSync(videoFile.path);
                        console.log('✓ Cleaned up video file from filesystem (admin):', videoFile.path);
                    } catch (cleanupError) {
                        console.warn('Could not clean up video file from filesystem (admin):', cleanupError.message);
                    }
                }
            } catch (e) { console.error('Media save error:', e.message); }
        }





        res.json({ message: 'Content updated successfully', content: updated });
    } catch (error) {
        console.error('Admin edit content error:', error);
        console.error(error.stack);
        res.status(500).json({
            message: error.message || 'Server error',
            ...(process.env.NODE_ENV === 'development' && { code: error.code, sqlState: error.sqlState })
        });
    }
};

// ✅ Get all dynamic form submission tables created in the database (Admin view)
exports.getSubmissionTables = async (req, res) => {
    try {
        const { date } = req.query;
        const filterDate = date && /^\d{4}-\d{2}-\d{2}$/.test(String(date).trim()) ? String(date).trim() : null;

        const [tablesResult] = await pool.query("SHOW TABLES LIKE 'form_submissions_%'");
        if (!tablesResult || tablesResult.length === 0) {
            return res.json({ success: true, tables: [] });
        }

        const tablesInfo = [];

        for (const row of tablesResult) {
            try {
                const tableKey = Object.keys(row)[0];
                const tableName = row[tableKey];
                if (!tableName || typeof tableName !== 'string') continue;

                const contentIdStr = tableName.replace('form_submissions_', '');
                const contentId = parseInt(contentIdStr, 10);
                if (isNaN(contentId)) continue;

                let contentRows = [];
                try {
                    [contentRows] = await pool.query(
                        `SELECT c.id, c.title, c.slug, c.seo_meta_title, c.submission_table_code, c.custom_fields, c.builder_page_data, c.status, c.created_at as content_created_at,
                                u.id as user_id, CONCAT(u.first_name, ' ', COALESCE(u.last_name, '')) as author_name, u.email as author_email
                         FROM contents c
                         LEFT JOIN users u ON c.user_id = u.id
                         WHERE c.id = ?`,
                        [contentId]
                    );
                } catch (colErr) {
                    [contentRows] = await pool.query(
                        `SELECT c.id, c.title, c.slug, c.seo_meta_title, c.custom_fields, c.builder_page_data, c.status, c.created_at as content_created_at,
                                u.id as user_id, CONCAT(u.first_name, ' ', COALESCE(u.last_name, '')) as author_name, u.email as author_email
                         FROM contents c
                         LEFT JOIN users u ON c.user_id = u.id
                         WHERE c.id = ?`,
                        [contentId]
                    );
                }

                const contentInfo = contentRows[0] || null;
                const { matchGroupCodeFromMeta } = require('../utils/dynamicTable');
                const tableCode = matchGroupCodeFromMeta(contentInfo);

                let totalRecords = 0;
                let lastSubmission = null;
                let hasCreatedAt = false;
                try {
                    const [cols] = await pool.query(`SHOW COLUMNS FROM \`${tableName}\``);
                    const colNames = cols.map(c => c.Field);
                    hasCreatedAt = colNames.includes('created_at');
                    const dateCol = hasCreatedAt ? 'created_at' : (colNames.includes('submitted_at') ? 'submitted_at' : null);

                    if (filterDate) {
                        if (!dateCol) continue;
                        const [[countRes]] = await pool.query(
                            `SELECT COUNT(*) as total, MAX(\`${dateCol}\`) as last_sub FROM \`${tableName}\` WHERE DATE(\`${dateCol}\`) = ?`,
                            [filterDate]
                        );
                        totalRecords = countRes?.total || 0;
                        lastSubmission = countRes?.last_sub || null;
                        if (totalRecords === 0) continue;
                    } else {
                        const selectQuery = dateCol
                            ? `SELECT COUNT(*) as total, MAX(\`${dateCol}\`) as last_sub FROM \`${tableName}\``
                            : `SELECT COUNT(*) as total, NULL as last_sub FROM \`${tableName}\``;
                        const [[countRes]] = await pool.query(selectQuery);
                        totalRecords = countRes?.total || 0;
                        lastSubmission = countRes?.last_sub || null;
                    }
                } catch (cntErr) {
                    console.warn(`Could not count records for table ${tableName}:`, cntErr.message);
                    if (filterDate) continue;
                }

                let builderType = 'standard';
                if (contentInfo?.builder_page_data) builderType = 'drag_drop';

                tablesInfo.push({
                    table_name: tableName,
                    display_table_name: tableCode || tableName,
                    table_code: tableCode,
                    content_id: contentId,
                    content_title: contentInfo ? contentInfo.title : `Content #${contentId}`,
                    content_slug: contentInfo ? contentInfo.slug : null,
                    builder_type: builderType,
                    status: contentInfo ? contentInfo.status : 'published',
                    user_id: contentInfo ? contentInfo.user_id : null,
                    author_name: contentInfo && contentInfo.author_name ? String(contentInfo.author_name).trim() : 'System / Unknown',
                    author_email: contentInfo ? contentInfo.author_email : null,
                    total_records: totalRecords,
                    last_submission: lastSubmission,
                    content_created_at: contentInfo ? contentInfo.content_created_at : null
                });
            } catch (tableErr) {
                console.warn(`Error processing admin submission table row:`, tableErr.message);
            }
        }

        tablesInfo.sort((a, b) => (new Date(b.last_submission || 0) - new Date(a.last_submission || 0)) || (b.content_id - a.content_id));

        res.json({ success: true, tables: tablesInfo });
    } catch (error) {
        console.error('Get submission tables error:', error);
        res.status(500).json({ message: 'Server error fetching submission tables' });
    }
};

// ✅ Get data rows and schema columns for a specific submission table (Admin view)
exports.getSubmissionTableDetails = async (req, res) => {
    try {
        const { contentId } = req.params;
        const tableName = `form_submissions_${contentId}`;

        const [tableCheck] = await pool.query(`SHOW TABLES LIKE ?`, [tableName]);
        if (tableCheck.length === 0) {
            return res.status(404).json({ message: `Submission table for content #${contentId} does not exist.` });
        }

        const [columnsResult] = await pool.query(`SHOW COLUMNS FROM \`${tableName}\``);
        const columns = columnsResult.map(col => ({
            field: col.Field,
            type: col.Type,
            label: col.Field
                .replace(/_/g, ' ')
                .replace(/\b\w/g, c => c.toUpperCase())
        }));

        const [contentRows] = await pool.query(
            `SELECT c.id, c.title, c.slug, c.custom_fields, c.builder_page_data,
                    CONCAT(u.first_name, ' ', COALESCE(u.last_name, '')) as author_name, u.email as author_email
             FROM contents c
             LEFT JOIN users u ON c.user_id = u.id
             WHERE c.id = ?`,
            [contentId]
        );
        const rawContentInfo = contentRows[0] || null;
        let contentInfo = null;

        if (rawContentInfo) {
            contentInfo = {
                id: rawContentInfo.id,
                title: rawContentInfo.title,
                slug: rawContentInfo.slug,
                builder_type: rawContentInfo.builder_page_data ? 'drag_drop' : 'standard',
                author_name: rawContentInfo.author_name ? String(rawContentInfo.author_name).trim() : 'System / Unknown',
                author_email: rawContentInfo.author_email
            };
        }

        const hasId = columnsResult.some(c => c.Field === 'id');
        const orderByClause = hasId ? 'ORDER BY id DESC' : '';
        const [rows] = await pool.query(`SELECT * FROM \`${tableName}\` ${orderByClause}`);

        res.json({
            success: true,
            table_name: tableName,
            content: contentInfo,
            columns,
            rows,
            total: rows.length
        });
    } catch (error) {
        console.error('Get submission table details error:', error);
        res.status(500).json({ message: 'Server error fetching table details' });
    }
};

// ✅ Get landing page submissions
exports.getSubmissions = async (req, res) => {
    try {
        const { content_id, limit = 50, offset = 0 } = req.query;
        const { rows, total } = await LandingPage.findAll({ content_id, limit, offset });
        res.json({ data: rows, total });
    } catch (error) {
        console.error('Get submissions error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get single submission by ID (public API for sharing)
exports.getSubmissionById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query(
            `SELECT s.id, s.extra_fields, s.created_at,
                    c.title as content_title, c.slug as content_slug, c.pdf_file
             FROM landing_page_submissions s
             LEFT JOIN contents c ON s.content_id = c.id
             WHERE s.id = ?`,
            [id]
        );
        if (!rows[0]) return res.status(404).json({ message: 'Submission not found' });

        const row = rows[0];
        let extraFields = {};
        try { extraFields = row.extra_fields ? (typeof row.extra_fields === 'string' ? JSON.parse(row.extra_fields) : row.extra_fields) : {}; } catch { }

        res.json({
            id: row.id,
            submitted_at: row.created_at,
            article: {
                title: row.content_title,
                slug: row.content_slug,
                pdf_file: row.pdf_file ? `/uploads/${row.pdf_file}` : null
            },
            form_data: extraFields
        });
    } catch (error) {
        console.error('Get submission by id error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get data requests (DSAR + Do Not Sell)
exports.getDataRequests = async (req, res) => {
    try {
        const { status, request_type, limit = 50, offset = 0 } = req.query;
        const { rows, total } = await DataRequest.findAll({ status, request_type, limit, offset });
        res.json({ data: rows, total });
    } catch (error) {
        console.error('Get data requests error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Update data request status
exports.updateDataRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, admin_notes } = req.body;
        const updated = await DataRequest.updateStatus(id, status, admin_notes);
        if (!updated) return res.status(404).json({ message: 'Request not found' });
        res.json({ message: 'Status updated successfully', data: updated });
    } catch (error) {
        console.error('Update data request status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Delete content
exports.deleteContent = async (req, res) => {
    try {
        const { id } = req.params;
        const content = await Content.findById(id);
        if (!content) return res.status(404).json({ message: 'Content not found' });
        await Content.delete(id);
        // Also delete related notifications
        await pool.query('DELETE FROM notifications WHERE content_id = ?', [id]);

        // Automatically update sitemap whenever content is deleted
        SitemapService.notifyContentChanged();

        res.json({ message: 'Content deleted successfully' });
    } catch (error) {
        console.error('Delete content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get dashboard statistics
exports.getDashboardStats = async (req, res) => {
    try {
        const [[{ totalContent }]] = await pool.query('SELECT COUNT(*) as totalContent FROM contents');
        const [[{ pendingReview }]] = await pool.query("SELECT COUNT(*) as pendingReview FROM contents WHERE status = 'pending'");
        const [[{ published }]] = await pool.query("SELECT COUNT(*) as published FROM contents WHERE status = 'published'");
        const [[{ totalUsers }]] = await pool.query("SELECT COUNT(*) as totalUsers FROM users");
        const [[{ totalDrafts }]] = await pool.query("SELECT COUNT(*) as totalDrafts FROM contents WHERE status = 'draft'");
        const [[{ totalScheduled }]] = await pool.query("SELECT COUNT(*) as totalScheduled FROM contents WHERE status = 'scheduled'");
        const [[{ totalViews }]] = await pool.query('SELECT SUM(view_count) as totalViews FROM contents');
        const [[{ monthlyViews }]] = await pool.query('SELECT SUM(view_count) as monthlyViews FROM contents WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)');
        const [[{ avgTime }]] = await pool.query('SELECT COALESCE(AVG(time_spent_seconds)/60,0) as avgTime FROM page_views').catch(() => [[{ avgTime: 4.2 }]]);
        const [[{ engagedSessions }]] = await pool.query('SELECT COUNT(*) as engagedSessions FROM visitor_sessions WHERE total_pages_visited > 1').catch(() => [[{ engagedSessions: 0 }]]);
        const [[{ totalSessions }]] = await pool.query('SELECT COUNT(*) as totalSessions FROM visitor_sessions').catch(() => [[{ totalSessions: 1 }]]);
        const calculatedEngagementRate = totalSessions > 0 ? Math.round((engagedSessions / totalSessions) * 100) : 0;

        res.json({
            totalContent,
            pendingReview,
            totalPublished: published,
            totalDrafts,
            totalScheduled,
            totalUsers,
            totalViews: totalViews || 0,
            monthlyViews: monthlyViews || 0,
            avgReadTime: Math.round((avgTime || 4.2) * 10) / 10,
            engagementRate: calculatedEngagementRate || 0
        });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get recent activity
exports.getRecentActivity = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT c.id, c.title, c.status, c.updated_at,
                   ct.name as content_type
            FROM contents c
            LEFT JOIN content_types ct ON c.content_type_id = ct.id
            ORDER BY c.updated_at DESC
            LIMIT 10
        `);
        res.json(rows);
    } catch (error) {
        console.error('Get recent activity error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get content by status
exports.getContentByStatus = async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT status, COUNT(*) as count 
            FROM contents 
            GROUP BY status
        `);
        res.json(rows);
    } catch (error) {
        console.error('Get content by status error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Dashboard KPIs — full metrics for ExecutiveKPICards (supports custom start_date & end_date)
exports.getDashboardKPIs = async (req, res) => {
    try {
        const { period = '30d', start_date, end_date } = req.query;
        const isAll = (period === 'all' && !start_date && !end_date);

        const contentDateCol = "COALESCE(published_date, created_at, updated_at)";
        let contentDateCondition = "1=1";
        let contentDateParams = [];

        let dateCondition = "updated_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let dateParams = [];
        let userCondition = "created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let userParams = [30];
        let pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let pvParams = [30];
        let vsParams = [30];
        let deltaDays = 30;

        if (start_date && end_date) {
            contentDateCondition = `${contentDateCol} BETWEEN ? AND ?`;
            contentDateParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];

            dateCondition = "updated_at BETWEEN ? AND ?";
            dateParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];

            userCondition = "created_at BETWEEN ? AND ?";
            userParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];

            pvCondition = "entered_at BETWEEN ? AND ?";
            pvParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];

            vsCondition = "session_start BETWEEN ? AND ?";
            vsParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
        } else if (isAll) {
            contentDateCondition = "1=1";
            contentDateParams = [];

            dateCondition = "1=1";
            dateParams = [];

            userCondition = "1=1";
            userParams = [];

            pvCondition = "1=1";
            pvParams = [];

            vsCondition = "1=1";
            vsParams = [];
        } else if (period === 'today') {
            contentDateCondition = `${contentDateCol} >= CURDATE()`;
            contentDateParams = [];

            dateCondition = "updated_at >= CURDATE()";
            dateParams = [];

            userCondition = "created_at >= CURDATE()";
            userParams = [];

            pvCondition = "entered_at >= CURDATE()";
            pvParams = [];

            vsCondition = "session_start >= CURDATE()";
            vsParams = [];
            deltaDays = 1;
        } else if (period === 'ytd') {
            contentDateCondition = `${contentDateCol} >= MAKEDATE(YEAR(NOW()), 1)`;
            contentDateParams = [];

            dateCondition = "updated_at >= MAKEDATE(YEAR(NOW()), 1)";
            dateParams = [];

            userCondition = "created_at >= MAKEDATE(YEAR(NOW()), 1)";
            userParams = [];

            pvCondition = "entered_at >= MAKEDATE(YEAR(NOW()), 1)";
            pvParams = [];

            vsCondition = "session_start >= MAKEDATE(YEAR(NOW()), 1)";
            vsParams = [];
            deltaDays = 365;
        } else {
            const periodMap = { '7d': 7, '30d': 30, '90d': 90 };
            const days = periodMap[period] || 30;
            deltaDays = days;

            contentDateCondition = `${contentDateCol} >= DATE_SUB(NOW(), INTERVAL ? DAY)`;
            contentDateParams = [days];

            dateCondition = "updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            dateParams = [days];

            userCondition = "created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            userParams = [days];

            pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            pvParams = [days];

            vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            vsParams = [days];
        }

        // Content counts: All-time cumulative library totals to match All Content page & database
        const [[{ allTimePublished }]] = await pool.query(`SELECT COUNT(*) as allTimePublished FROM contents WHERE status='published'`);
        const [[{ totalContent }]] = await pool.query(`SELECT COUNT(*) as totalContent FROM contents`);
        const [[{ periodPublished }]] = await pool.query(
            `SELECT COUNT(*) as periodPublished FROM contents WHERE status='published' AND ${contentDateCondition}`,
            contentDateParams
        );
        const [[{ pending }]] = await pool.query(`SELECT COUNT(*) as pending FROM contents WHERE status='pending' OR status='review'`);
        const [[{ drafts }]] = await pool.query(`SELECT COUNT(*) as drafts FROM contents WHERE status='draft' OR status='changes_requested' OR status='' OR status IS NULL`);
        const [[{ scheduled }]] = await pool.query(`SELECT COUNT(*) as scheduled FROM contents WHERE status='scheduled'`);
        // Total views - all-time cumulative view count (not filtered by date to match database and publishing website)
        const [[{ totalViews }]] = await pool.query(`SELECT COALESCE(SUM(view_count),0) as totalViews FROM contents`);
        const [[{ totalUsers }]] = await pool.query(
            `SELECT COUNT(*) as totalUsers FROM users WHERE is_active=1 AND ${userCondition}`,
            userParams
        ).catch(() => [[{ totalUsers: 0 }]]);
        const [[{ totalSubs }]] = await pool.query(`SELECT COUNT(*) as totalSubs FROM newsletter_subscribers WHERE is_active=1`).catch(() => [[{ totalSubs: 0 }]]);

        // Get Business Professionals count from audience statistics
        const [[{ businessProfessionals }]] = await pool.query(
            `SELECT COALESCE(SUM(contact_count), 0) as businessProfessionals FROM audience_statistics WHERE status = 'Published'`
        ).catch(() => [[{ businessProfessionals: 0 }]]);

        const [[{ periodViews }]] = await pool.query(`SELECT COALESCE(SUM(view_count),0) as periodViews FROM contents WHERE ${dateCondition}`, dateParams);
        const [[{ avgTime }]] = await pool.query(`SELECT COALESCE(AVG(time_spent_seconds)/60,0) as avgTime FROM page_views WHERE ${pvCondition}`, pvParams).catch(() => [[{ avgTime: 4.2 }]]);
        const [[{ engagedSessions }]] = await pool.query(`SELECT COUNT(*) as engagedSessions FROM visitor_sessions WHERE total_pages_visited > 1 AND ${vsCondition}`, vsParams).catch(() => [[{ engagedSessions: 0 }]]);
        const [[{ totalSessions }]] = await pool.query(`SELECT COUNT(*) as totalSessions FROM visitor_sessions WHERE ${vsCondition}`, vsParams).catch(() => [[{ totalSessions: 1 }]]);
        const engagementRate = totalSessions > 0 ? Math.round((engagedSessions / totalSessions) * 100) : 0;

        // Dynamic views delta calculation comparing current period vs prior period
        let viewsDelta = 0;
        try {
            const [[{ curPeriodViews }]] = await pool.query(
                `SELECT COALESCE(SUM(view_count), 0) as curPeriodViews FROM contents WHERE updated_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
                [deltaDays]
            );
            const [[{ prevPeriodViews }]] = await pool.query(
                `SELECT COALESCE(SUM(view_count), 0) as prevPeriodViews FROM contents WHERE updated_at BETWEEN DATE_SUB(NOW(), INTERVAL ? DAY) AND DATE_SUB(NOW(), INTERVAL ? DAY)`,
                [deltaDays * 2, deltaDays]
            );
            if (prevPeriodViews > 0) {
                viewsDelta = Math.round(((curPeriodViews - prevPeriodViews) / prevPeriodViews) * 1000) / 10;
            } else if (curPeriodViews > 0) {
                viewsDelta = 100.0;
            } else {
                viewsDelta = 0;
            }
        } catch (e) {
            viewsDelta = 0;
        }

        const rawViews = Number(totalViews || 0);
        const viewsInK = rawViews / 1000;
        const totalViewsFormatted = rawViews >= 1000
            ? (viewsInK >= 1000
                ? `${viewsInK.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 1 })}k`
                : `${viewsInK.toFixed(1).replace(/\.0$/, '')}k`)
            : (rawViews > 0 ? `${viewsInK.toFixed(1)}k` : '0k');
        const viewsFormatted = totalViewsFormatted;

        const totalPublished = isAll ? (allTimePublished || 0) : (periodPublished || 0);

        res.json({
            totalPublished: totalPublished || 0,
            allTimePublished: allTimePublished || 0,
            periodPublished: periodPublished || 0,
            totalContent: totalContent || 0,
            period: period,
            isFiltered: !isAll,
            totalPending: pending || 0,
            totalDrafts: drafts || 0,
            totalScheduled: scheduled || 0,
            totalViews: Number(totalViews) || 0,
            totalViewsFormatted: totalViewsFormatted,
            viewsFormatted: viewsFormatted,
            totalUsers: totalUsers || 0,
            totalSubscribers: totalSubs || businessProfessionals || 0,
            avgReadTime: Math.round((avgTime || 4.2) * 10) / 10,
            engagementRate: engagementRate || 0,
            viewsDelta: viewsDelta,
        });
    } catch (error) {
        console.error('Get dashboard KPIs error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Traffic Analytics — daily sessions + regional breakdown (supports custom start_date & end_date)
exports.getTrafficAnalytics = async (req, res) => {
    try {
        const { period = '30d', start_date, end_date } = req.query;
        let vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let vsParams = [];
        let pvParams = [];

        if (start_date && end_date) {
            vsCondition = "session_start BETWEEN ? AND ?";
            pvCondition = "entered_at BETWEEN ? AND ?";
            vsParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
            pvParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
        } else {
            const periodMap = { 'today': 1, '7d': 7, '30d': 30, '90d': 90, 'ytd': 365, 'all': 730 };
            const days = periodMap[period] || 30;
            vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            vsParams = [days];
            pvParams = [days];
        }

        // Daily sessions time series
        const [dailySessions] = await pool.query(`
            SELECT DATE(session_start) as date,
                   COUNT(*) as sessions,
                   COUNT(DISTINCT ip_address) as unique_users,
                   SUM(CASE WHEN total_pages_visited=1 THEN 1 ELSE 0 END) as bounces
            FROM visitor_sessions
            WHERE ${vsCondition}
            GROUP BY DATE(session_start)
            ORDER BY date ASC
        `, vsParams).catch(() => [[]]);

        // Page views daily
        const [dailyPageViews] = await pool.query(`
            SELECT DATE(entered_at) as date, COUNT(*) as page_views
            FROM page_views
            WHERE ${pvCondition}
            GROUP BY DATE(entered_at)
            ORDER BY date ASC
        `, pvParams).catch(() => [[]]);

        // Summary stats
        const [[summary]] = await pool.query(`
            SELECT 
                COUNT(*) as totalSessions,
                COUNT(DISTINCT ip_address) as uniqueVisitors,
                COALESCE(AVG(total_session_duration),0) as avgDuration,
                SUM(CASE WHEN total_pages_visited=1 THEN 1 ELSE 0 END) as bounceCount
            FROM visitor_sessions
            WHERE ${vsCondition}
        `, vsParams).catch(() => [[{ totalSessions: 0, uniqueVisitors: 0, avgDuration: 0, bounceCount: 0 }]]);

        // Geographic / Country distribution
        const [byCountry] = await pool.query(`
            SELECT
                COALESCE(country, 'Global') as country,
                COUNT(*) as sessions,
                COUNT(DISTINCT ip_address) as unique_users,
                SUM(COALESCE(total_pages_visited, 1)) as page_views
            FROM visitor_sessions
            WHERE ${vsCondition}
            GROUP BY country
            ORDER BY sessions DESC
            LIMIT 10
        `, vsParams).catch(() => [[]]);

        const totalSessions = summary.totalSessions || 1;
        const bounceRate = Math.round((summary.bounceCount / totalSessions) * 100);

        res.json({ dailySessions, dailyPageViews, byCountry, summary: { ...summary, bounceRate } });
    } catch (error) {
        console.error('Get traffic analytics error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Category, Technology, Industry, Resource & Insights Analytics (Real Database Counts)
exports.getCategoryAnalytics = async (req, res) => {
    try {
        const { period = '30d', start_date, end_date } = req.query;

        // 1. Technology Categories Breakdown (from categories WHERE type='technology' or type IS NULL)
        const [byTechnology] = await pool.query(`
            SELECT 
                cat.id, 
                cat.name, 
                cat.slug, 
                COALESCE(cat.type, 'technology') as type,
                COUNT(c.id) as count,
                COALESCE(SUM(c.view_count), 0) as total_views,
                ROUND(COALESCE(AVG(c.view_count), 0), 1) as avg_views,
                COUNT(CASE WHEN ct.slug IN ('article', 'interview', 'news', 'ebook', 'guide', 'report') THEN 1 END) as insights_count,
                COUNT(CASE WHEN ct.slug IN ('blog', 'whitepaper', 'webinar', 'event', 'case-study') THEN 1 END) as resources_count
            FROM categories cat
            LEFT JOIN contents c ON c.category_id = cat.id AND c.status='published'
            LEFT JOIN content_types ct ON c.content_type_id = ct.id
            WHERE cat.type = 'technology' OR cat.type IS NULL OR cat.type = ''
            GROUP BY cat.id, cat.name, cat.slug, cat.type
            ORDER BY total_views DESC, count DESC
        `);

        // 2. Industry Verticals Breakdown (from categories WHERE type='industry')
        const [byIndustry] = await pool.query(`
            SELECT 
                cat.id,
                cat.name as industry,
                cat.slug,
                COUNT(c.id) as count,
                COALESCE(SUM(c.view_count), 0) as views,
                ROUND(COALESCE(AVG(c.view_count), 0), 1) as avg_views,
                COUNT(CASE WHEN ct.slug IN ('article', 'interview', 'news', 'ebook', 'guide', 'report') THEN 1 END) as insights_count,
                COUNT(CASE WHEN ct.slug IN ('blog', 'whitepaper', 'webinar', 'event', 'case-study') THEN 1 END) as resources_count
            FROM categories cat
            LEFT JOIN contents c ON c.category_id = cat.id AND c.status='published'
            LEFT JOIN content_types ct ON c.content_type_id = ct.id
            WHERE cat.type = 'industry'
            GROUP BY cat.id, cat.name, cat.slug
            ORDER BY views DESC, count DESC
        `).catch(() => [[]]);

        // 3. Navbar Resources Breakdown (Blog, Whitepaper, Webinar, Event, Case Study)
        const [byResource] = await pool.query(`
            SELECT 
                ct.name as resource_type,
                ct.slug,
                COUNT(c.id) as count,
                COALESCE(SUM(c.view_count), 0) as views,
                ROUND(COALESCE(AVG(c.view_count), 0), 1) as avg_views
            FROM content_types ct
            LEFT JOIN contents c ON c.content_type_id = ct.id AND c.status='published'
            WHERE ct.slug IN ('blog', 'whitepaper', 'webinar', 'event', 'case-study')
               OR ct.name IN ('Blog', 'Whitepaper', 'Webinar', 'Event', 'Case Study')
            GROUP BY ct.id, ct.name, ct.slug
            ORDER BY count DESC, views DESC
        `).catch(() => [[]]);

        // 4. Navbar Insights Breakdown (Article, Interview, News, eBook, Guide, Report)
        const [byInsight] = await pool.query(`
            SELECT 
                ct.name as insight_type,
                ct.slug,
                COUNT(c.id) as count,
                COALESCE(SUM(c.view_count), 0) as views,
                ROUND(COALESCE(AVG(c.view_count), 0), 1) as avg_views
            FROM content_types ct
            LEFT JOIN contents c ON c.content_type_id = ct.id AND c.status='published'
            WHERE ct.slug IN ('article', 'interview', 'news', 'ebook', 'guide', 'report')
               OR ct.name IN ('Article', 'Interview', 'News', 'eBook', 'Guide', 'Report')
            GROUP BY ct.id, ct.name, ct.slug
            ORDER BY count DESC, views DESC
        `).catch(() => [[]]);

        // 5. Trending Categories
        const [trending] = await pool.query(`
            SELECT 
                cat.name, 
                COUNT(c.id) as count,
                COALESCE(SUM(c.view_count), 0) as total_views
            FROM categories cat
            JOIN contents c ON c.category_id = cat.id
            WHERE c.status='published'
            GROUP BY cat.id, cat.name
            ORDER BY total_views DESC
            LIMIT 6
        `).catch(() => [[]]);

        res.json({
            categories: byTechnology,
            byTechnology,
            byIndustry,
            byType: byIndustry,
            byResource,
            byInsight,
            trending
        });
    } catch (error) {
        console.error('Get category analytics error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Lead Analytics — form submissions funnel & regional breakdown (supports custom start_date & end_date)
exports.getLeadAnalytics = async (req, res) => {
    try {
        const { period = '30d', start_date, end_date } = req.query;
        let subCondition = "created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
        let subParams = [];
        let vsParams = [];
        let pvParams = [];

        if (start_date && end_date) {
            subCondition = "created_at BETWEEN ? AND ?";
            vsCondition = "session_start BETWEEN ? AND ?";
            pvCondition = "entered_at BETWEEN ? AND ?";
            subParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
            vsParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
            pvParams = [`${start_date} 00:00:00`, `${end_date} 23:59:59`];
        } else {
            const periodMap = { 'today': 1, '7d': 7, '30d': 30, '90d': 90, 'ytd': 365, 'all': 36500 };
            const days = periodMap[period] || 30;
            subCondition = "created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            vsCondition = "session_start >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            pvCondition = "entered_at >= DATE_SUB(NOW(), INTERVAL ? DAY)";
            subParams = [days];
            vsParams = [days];
            pvParams = [days];
        }

        // Total submissions in period
        const [[{ totalSubmissions }]] = await pool.query(
            `SELECT COUNT(*) as totalSubmissions FROM landing_page_submissions WHERE ${subCondition}`,
            subParams
        ).catch(() => [[{ totalSubmissions: 0 }]]);

        // Submissions per content (top 5 forms)
        const [byContent] = await pool.query(`
            SELECT c.title, COUNT(s.id) as submissions
            FROM landing_page_submissions s
            JOIN contents c ON s.content_id = c.id
            WHERE s.${subCondition}
            GROUP BY c.id, c.title
            ORDER BY submissions DESC
            LIMIT 5
        `, subParams).catch(() => [[]]);

        // Daily submissions trend
        const [dailySubmissions] = await pool.query(`
            SELECT DATE(created_at) as date, COUNT(*) as submissions
            FROM landing_page_submissions
            WHERE ${subCondition}
            GROUP BY DATE(created_at)
            ORDER BY date ASC
        `, subParams).catch(() => [[]]);

        // Total visitors for funnel calculation
        const [[{ totalVisitors }]] = await pool.query(
            `SELECT COUNT(DISTINCT ip_address) as totalVisitors FROM visitor_sessions WHERE ${vsCondition}`,
            vsParams
        ).catch(() => [[{ totalVisitors: 0 }]]);

        const [[{ formPageViews }]] = await pool.query(
            `SELECT COUNT(*) as formPageViews FROM page_views WHERE page_type='landing_page' AND ${pvCondition}`,
            pvParams
        ).catch(() => [[{ formPageViews: 0 }]]);

        res.json({ totalSubmissions, totalVisitors, formPageViews, byContent, dailySubmissions });
    } catch (error) {
        console.error('Get lead analytics error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Subscriber Analytics — newsletter growth over time
exports.getSubscriberAnalytics = async (req, res) => {
    try {
        // Monthly subscriber growth (last 12 months)
        const [monthlyGrowth] = await pool.query(`
            SELECT 
                DATE_FORMAT(created_at,'%Y-%m') as month,
                COUNT(*) as new_subscribers
            FROM newsletter_subscribers
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
            GROUP BY month
            ORDER BY month ASC
        `).catch(() => [[]]);

        // Total active subscribers
        const [[{ totalActive }]] = await pool.query(
            `SELECT COUNT(*) as totalActive FROM newsletter_subscribers WHERE is_active=1`
        ).catch(() => [[{ totalActive: 0 }]]);

        // Total inactive / unsubscribed
        const [[{ totalInactive }]] = await pool.query(
            `SELECT COUNT(*) as totalInactive FROM newsletter_subscribers WHERE is_active=0`
        ).catch(() => [[{ totalInactive: 0 }]]);

        // New this month
        const [[{ newThisMonth }]] = await pool.query(
            `SELECT COUNT(*) as newThisMonth FROM newsletter_subscribers WHERE created_at >= DATE_FORMAT(NOW(),'%Y-%m-01')`
        ).catch(() => [[{ newThisMonth: 0 }]]);

        res.json({ monthlyGrowth, totalActive, totalInactive, newThisMonth });
    } catch (error) {
        console.error('Get subscriber analytics error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Content Portfolio — top articles by views + recent activity
exports.getContentPortfolio = async (req, res) => {
    try {
        const { period = '30d' } = req.query;
        const periodMap = { '7d': 7, '30d': 30, '90d': 90, 'ytd': 365, 'all': 36500 };
        const days = periodMap[period] || 30;

        // Top articles by view_count
        const [topArticles] = await pool.query(`
            SELECT 
                c.id, c.title, c.slug, c.view_count as views,
                c.status, c.created_at, c.updated_at,
                cat.name as category,
                u.first_name, u.last_name
            FROM contents c
            LEFT JOIN categories cat ON c.category_id = cat.id
            LEFT JOIN users u ON c.user_id = u.id
            WHERE c.status='published'
            ORDER BY c.view_count DESC
            LIMIT 10
        `);

        // Recent editorial activity
        const [recentActivity] = await pool.query(`
            SELECT 
                c.id, c.title, c.status, c.updated_at,
                cat.name as category,
                u.first_name, u.last_name
            FROM contents c
            LEFT JOIN categories cat ON c.category_id = cat.id
            LEFT JOIN users u ON c.user_id = u.id
            ORDER BY c.updated_at DESC
            LIMIT 8
        `);

        // Most viewed pages from page_views table
        const [topPages] = await pool.query(`
            SELECT 
                pv.page_url, pv.page_title,
                COUNT(*) as view_count,
                COUNT(DISTINCT pv.session_uuid) as unique_views,
                AVG(pv.time_spent_seconds) as avg_time,
                SUM(CASE WHEN pv.is_bounce=1 THEN 1 ELSE 0 END) as bounces
            FROM page_views pv
            WHERE pv.entered_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
            GROUP BY pv.page_url, pv.page_title
            ORDER BY view_count DESC
            LIMIT 8
        `, [days]).catch(() => [[]]);

        // Top Author Analytics & Contributors
        const [topAuthors] = await pool.query(`
            SELECT 
                u.id, u.first_name, u.last_name, u.email, u.role, u.is_active,
                COUNT(c.id) as article_count,
                COALESCE(SUM(c.view_count), 0) as total_views,
                ROUND(AVG(COALESCE(c.view_count, 0)), 1) as avg_views
            FROM users u
            LEFT JOIN contents c ON c.user_id = u.id AND c.status = 'published'
            GROUP BY u.id, u.first_name, u.last_name, u.email, u.role, u.is_active
            ORDER BY total_views DESC, article_count DESC
            LIMIT 8
        `).catch(() => [[]]);

        // User role breakdown & activity
        const [userRoleStats] = await pool.query(`
            SELECT 
                COALESCE(role, 'author') as role,
                COUNT(*) as count,
                SUM(CASE WHEN is_active=1 THEN 1 ELSE 0 END) as active_count
            FROM users
            GROUP BY role
        `).catch(() => [[]]);

        res.json({ topArticles, recentActivity, topPages, topAuthors, userRoleStats });
    } catch (error) {
        console.error('Get content portfolio error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Toggle content visibility on site
exports.toggleContentVisibility = async (req, res) => {
    try {
        const { id } = req.params;
        let { is_visible_on_site, is_visible } = req.body;

        if (is_visible_on_site === undefined && is_visible !== undefined) {
            is_visible_on_site = is_visible;
        }

        if (is_visible_on_site === undefined) {
            return res.status(400).json({ message: 'is_visible_on_site is required' });
        }

        const visibilityVal = (is_visible_on_site === 1 || is_visible_on_site === true || is_visible_on_site === '1') ? 1 : 0;

        const content = await Content.findById(id);
        if (!content) {
            return res.status(404).json({ message: 'Content not found' });
        }

        const updatedContent = await Content.update(id, { is_visible_on_site: visibilityVal });

        // Log to audit logs
        const visibilityStatus = visibilityVal === 1 ? 'visible' : 'hidden';
        await logAudit(
            req,
            'update',
            'content',
            id,
            `Changed content visibility to ${visibilityStatus}: ${content.title}`,
            'success'
        );

        // Automatically update sitemap whenever visibility is toggled
        SitemapService.notifyContentChanged();

        res.json({
            message: `Content ${visibilityStatus} on site successfully`,
            content: updatedContent
        });
    } catch (error) {
        console.error('Toggle content visibility error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Get content for a specific user ID
exports.getUserContent = async (req, res) => {
    try {
        const { id } = req.params;
        const { limit = 50, offset = 0, status } = req.query;
        const filters = { user_id: id };
        if (status && status !== 'all') filters.status = status;
        if (limit) filters.limit = parseInt(limit);
        if (offset !== undefined && offset !== null) filters.offset = parseInt(offset);

        const { rows, total } = await Content.findAll(filters);
        res.json({ data: rows, total });
    } catch (error) {
        console.error('Admin get user content error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// ✅ Send edit request to content author — delegates to editRequestController
exports.sendEditRequest = require('./editRequestController').sendEditRequest;

exports.getWebinarRegistrations = async (req, res) => {
    try {
        const { webinar_id, search } = req.query;
        let query = `
            SELECT wr.*, 
                   c.title as webinar_title, 
                   c.webinar_date, 
                   c.platform, 
                   c.hosted_by, 
                   c.join_link,
                   c.webinar_type,
                   u.first_name as author_first_name, 
                   u.last_name as author_last_name
            FROM webinar_registrations wr
            LEFT JOIN contents c ON wr.webinar_id = c.id
            LEFT JOIN users u ON c.user_id = u.id
            WHERE 1=1
        `;
        const values = [];

        if (webinar_id) {
            query += ` AND wr.webinar_id = ?`;
            values.push(webinar_id);
        }

        if (search) {
            query += ` AND (
                wr.first_name LIKE ? OR 
                wr.last_name LIKE ? OR 
                wr.email LIKE ? OR 
                wr.company_name LIKE ? OR 
                wr.job_title LIKE ? OR 
                c.title LIKE ?
            )`;
            const q = `%${search}%`;
            values.push(q, q, q, q, q, q);
        }

        query += ` ORDER BY wr.registered_at DESC`;

        const [rows] = await pool.query(query, values);
        res.json({ success: true, registrations: rows, total: rows.length });
    } catch (error) {
        console.error('[getWebinarRegistrations] Error:', error);
        res.status(500).json({ message: 'Failed to fetch webinar registrations.' });
    }
};

exports.getContactSubmissions = async (req, res) => {
    try {
        const { status, category, search } = req.query;
        let query = 'SELECT * FROM contact_submissions WHERE 1=1';
        const values = [];

        if (status && status !== 'all') {
            query += ' AND status = ?';
            values.push(status);
        }

        if (category && category !== 'all') {
            query += ' AND inquiry_category = ?';
            values.push(category);
        }

        if (search) {
            query += ' AND (full_name LIKE ? OR email LIKE ? OR company LIKE ? OR subject LIKE ? OR message LIKE ?)';
            const q = `%${search}%`;
            values.push(q, q, q, q, q);
        }

        query += ' ORDER BY created_at DESC';

        const [rows] = await pool.query(query, values);
        res.json({ success: true, submissions: rows, total: rows.length });
    } catch (error) {
        console.error('[getContactSubmissions] Error:', error);
        res.status(500).json({ message: 'Failed to fetch contact submissions.' });
    }
};

exports.updateContactSubmissionStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const [result] = await pool.query('UPDATE contact_submissions SET status = ? WHERE id = ?', [status, id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Submission not found' });
        }
        res.json({ success: true, message: 'Status updated successfully' });
    } catch (error) {
        console.error('[updateContactSubmissionStatus] Error:', error);
        res.status(500).json({ message: 'Failed to update contact submission status.' });
    }
};

exports.deleteContactSubmission = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM contact_submissions WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Submission not found' });
        }
        res.json({ success: true, message: 'Submission deleted successfully' });
    } catch (error) {
        console.error('[deleteContactSubmission] Error:', error);
        res.status(500).json({ message: 'Failed to delete contact submission.' });
    }
};


exports.getCaseStudySubmissions = async (req, res) => {
    try {
        const { search, content_id } = req.query;
        let query = `
            SELECT css.id, css.content_id, css.name, css.email, css.country_code, css.contact, 
                   css.ip_address, css.user_agent, css.created_at,
                   c.title as case_study_title, c.slug as case_study_slug,
                   c.pdf_file as case_study_pdf
            FROM case_study_submissions css
            LEFT JOIN contents c ON css.content_id = c.id
            WHERE 1=1
        `;
        const values = [];

        if (content_id) {
            query += ' AND css.content_id = ?';
            values.push(content_id);
        }

        if (search) {
            query += ' AND (css.name LIKE ? OR css.email LIKE ? OR css.contact LIKE ? OR c.title LIKE ?)';
            const q = `%${search}%`;
            values.push(q, q, q, q);
        }

        query += ' ORDER BY css.created_at DESC, css.id DESC';

        const [rows] = await pool.query(query, values);
        res.json({ success: true, submissions: rows, total: rows.length });
    } catch (error) {
        console.error('[getCaseStudySubmissions] Error:', error);
        res.status(500).json({ message: 'Failed to fetch case study submissions.' });
    }
};

exports.deleteCaseStudySubmission = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM case_study_submissions WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Submission not found' });
        }
        res.json({ success: true, message: 'Case study lead deleted successfully' });
    } catch (error) {
        console.error('[deleteCaseStudySubmission] Error:', error);
        res.status(500).json({ message: 'Failed to delete case study submission.' });
    }
};

// ✅ Global Admin Navbar Search (Publications, Leads/Submissions, Users)
exports.globalSearch = async (req, res) => {
    try {
        const rawQ = String(req.query.q || '').trim();
        if (!rawQ) {
            return res.json({ success: true, contents: [], submissions: [], users: [] });
        }

        // Extract slug if a full URL was pasted
        let effectiveQ = rawQ.replace(/^#/, '').trim();
        if (/^https?:\/\//i.test(effectiveQ) || effectiveQ.includes('/')) {
            const cleanPath = effectiveQ.split('?')[0].split('#')[0].replace(/\/+$/, '');
            const segments = cleanPath.split('/').filter(Boolean);
            if (segments.length > 0) {
                effectiveQ = segments[segments.length - 1];
            }
        }

        const qLower = effectiveQ.toLowerCase();
        const tokens = qLower
            .replace(/[^a-z0-9]+/g, ' ')
            .trim()
            .split(/\s+/)
            .filter(t => t.length >= 2 && !['and', 'or', 'the', 'for', 'of', 'in', 'to'].includes(t));

        const likePattern = `%${effectiveQ}%`;
        const { matchGroupCodeFromMeta } = require('../utils/dynamicTable');

        // 1. Search Publications / Landing Pages
        let allContentCandidates = [];
        try {
            let contentSql = `
                SELECT c.id, c.title, c.slug, c.seo_meta_title, c.status, c.submission_table_code,
                       ct.name as content_type_name, ct.slug as content_type
                FROM contents c
                LEFT JOIN content_types ct ON c.content_type_id = ct.id
                WHERE c.title LIKE ? OR c.slug LIKE ? OR c.seo_meta_title LIKE ? OR CAST(c.id AS CHAR) = ? OR c.submission_table_code = ?
            `;
            const params = [likePattern, likePattern, likePattern, effectiveQ, effectiveQ];
            if (tokens.length > 0) {
                const tokenConds = tokens.slice(0, 5).map(() => '(c.title LIKE ? OR c.slug LIKE ?)').join(' AND ');
                contentSql += ` OR (${tokenConds})`;
                tokens.slice(0, 5).forEach(t => params.push(`%${t}%`, `%${t}%`));
            }
            contentSql += ' ORDER BY c.id DESC LIMIT 25';
            [allContentCandidates] = await pool.query(contentSql, params);
        } catch (colErr) {
            let contentSql = `
                SELECT c.id, c.title, c.slug, c.seo_meta_title, c.status,
                       ct.name as content_type_name, ct.slug as content_type
                FROM contents c
                LEFT JOIN content_types ct ON c.content_type_id = ct.id
                WHERE c.title LIKE ? OR c.slug LIKE ? OR c.seo_meta_title LIKE ? OR CAST(c.id AS CHAR) = ?
            `;
            const params = [likePattern, likePattern, likePattern, effectiveQ];
            if (tokens.length > 0) {
                const tokenConds = tokens.slice(0, 5).map(() => '(c.title LIKE ? OR c.slug LIKE ?)').join(' AND ');
                contentSql += ` OR (${tokenConds})`;
                tokens.slice(0, 5).forEach(t => params.push(`%${t}%`, `%${t}%`));
            }
            contentSql += ' ORDER BY c.id DESC LIMIT 25';
            [allContentCandidates] = await pool.query(contentSql, params);
        }

        // If searching for 1010 or 1050 and few/no direct matches, also include grouped contents via title/slug fallback
        if ((effectiveQ === '1010' || effectiveQ === '1050') && allContentCandidates.length < 6) {
            const [recentContents] = await pool.query(
                `SELECT c.id, c.title, c.slug, c.seo_meta_title, c.status,
                        ct.name as content_type_name, ct.slug as content_type
                 FROM contents c
                 LEFT JOIN content_types ct ON c.content_type_id = ct.id
                 ORDER BY c.id DESC LIMIT 500`
            );
            const existingIds = new Set(allContentCandidates.map(c => c.id));
            for (const c of recentContents) {
                if (!existingIds.has(c.id) && matchGroupCodeFromMeta(c) === effectiveQ) {
                    allContentCandidates.push(c);
                    if (allContentCandidates.length >= 8) break;
                }
            }
        }

        const contents = allContentCandidates.slice(0, 6).map(c => ({
            id: c.id,
            title: c.title,
            slug: c.slug,
            status: c.status,
            content_type: c.content_type_name || c.content_type || 'Content',
            table_code: matchGroupCodeFromMeta(c)
        }));

        // 2. Search Form Submissions / Leads
        let submissions = [];
        try {
            const [subRows] = await pool.query(
                `SELECT s.id, s.content_id, s.extra_fields, s.created_at,
                        c.title as content_title, c.slug as content_slug, c.seo_meta_title
                 FROM landing_page_submissions s
                 LEFT JOIN contents c ON s.content_id = c.id
                 WHERE s.extra_fields LIKE ? OR c.title LIKE ? OR c.slug LIKE ? OR CAST(s.content_id AS CHAR) = ?
                 ORDER BY s.created_at DESC
                 LIMIT 6`,
                [likePattern, likePattern, likePattern, effectiveQ]
            );
            submissions = subRows.map(s => {
                let extra = {};
                try {
                    extra = typeof s.extra_fields === 'string' ? JSON.parse(s.extra_fields) : (s.extra_fields || {});
                } catch (_) { }
                return {
                    id: s.id,
                    content_id: s.content_id,
                    content_title: s.content_title || `Content #${s.content_id}`,
                    content_slug: s.content_slug,
                    table_code: matchGroupCodeFromMeta({ title: s.content_title, slug: s.content_slug, seo_meta_title: s.seo_meta_title }),
                    lead_email: extra.email || extra.work_email || extra.Email || null,
                    lead_name: [extra.first_name || extra.firstName, extra.last_name || extra.lastName].filter(Boolean).join(' ') || extra.name || extra.full_name || null,
                    lead_company: extra.company || extra.company_name || null,
                    created_at: s.created_at
                };
            });
        } catch (subErr) {
            console.warn('[globalSearch] submissions lookup:', subErr.message);
        }

        // 3. Search Users
        let users = [];
        try {
            const [userRows] = await pool.query(
                `SELECT id, first_name, last_name, email, role
                 FROM users
                 WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR CONCAT(first_name, ' ', COALESCE(last_name, '')) LIKE ?
                 ORDER BY id DESC
                 LIMIT 5`,
                [likePattern, likePattern, likePattern, likePattern]
            );
            users = userRows;
        } catch (userErr) {
            console.warn('[globalSearch] users lookup:', userErr.message);
        }

        res.json({
            success: true,
            query: effectiveQ,
            contents,
            submissions,
            users
        });
    } catch (error) {
        console.error('[globalSearch] Error:', error);
        res.status(500).json({ message: 'Server error performing global search' });
    }
};
