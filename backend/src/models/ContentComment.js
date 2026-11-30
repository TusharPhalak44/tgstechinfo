const { pool } = require('../config/database');
const { getNowInIST } = require('../utils/dateHelper');

let tableEnsured = false;

const ensureTable = async () => {
    if (tableEnsured) return;
    await pool.query(`
        CREATE TABLE IF NOT EXISTS content_comments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            content_id INT NOT NULL,
            parent_id INT NULL DEFAULT NULL,
            user_id INT NULL DEFAULT NULL,
            author_name VARCHAR(120) NOT NULL,
            author_email VARCHAR(190) NOT NULL,
            comment_text TEXT NOT NULL,
            status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'approved',
            ip_address VARCHAR(45) NULL,
            created_at DATETIME NOT NULL,
            INDEX idx_content_status (content_id, status, created_at),
            INDEX idx_parent_id (parent_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    tableEnsured = true;
};

class ContentComment {
    static async findApprovedByContentId(contentId) {
        await ensureTable();
        const [rows] = await pool.query(
            `SELECT id, content_id, parent_id, user_id, author_name, comment_text, created_at
             FROM content_comments
             WHERE content_id = ? AND status = 'approved'
             ORDER BY created_at DESC, id DESC`,
            [contentId]
        );
        return rows;
    }

    static async create({ content_id, parent_id = null, user_id = null, author_name, author_email, comment_text, ip_address = null }) {
        await ensureTable();
        const nowIst = getNowInIST();
        const [result] = await pool.query(
            `INSERT INTO content_comments
                (content_id, parent_id, user_id, author_name, author_email, comment_text, status, ip_address, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'approved', ?, ?)`,
            [content_id, parent_id, user_id, author_name, author_email, comment_text, ip_address, nowIst]
        );
        const [rows] = await pool.query(
            `SELECT id, content_id, parent_id, user_id, author_name, comment_text, created_at
             FROM content_comments
             WHERE id = ?`,
            [result.insertId]
        );
        return rows[0];
    }
}

module.exports = ContentComment;
