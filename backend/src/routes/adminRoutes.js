const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const contentController = require('../controllers/contentController');
const notificationController = require('../controllers/notificationController');
const Category = require('../models/Category');
const { authenticate } = require('../middleware/auth');
const { hasPermission, hasAnyPermission } = require('../middleware/permissions');
const { upload, uploadWithPdf, uploadZip } = require('../middleware/upload');

// All admin routes require authentication
router.use(authenticate);

// Global admin navbar search
router.get('/global-search', hasAnyPermission(['content.publish', 'content.read', 'user.read', 'analytics.read']), adminController.globalSearch);

// Notifications
router.get('/notifications', hasPermission('settings.read'), notificationController.getNotifications);
router.put('/notifications/:id/read', hasPermission('settings.update'), notificationController.markAsRead);
router.get('/admin/notifications', hasPermission('settings.read'), notificationController.getAdminNotifications);
router.put('/admin/notifications/:id/read', hasPermission('settings.update'), notificationController.markAdminAsRead);

const fileLandingController = require('../controllers/fileLandingController');

// Landing page zip upload & management
router.post('/landing-pages/upload-zip',
    hasPermission('content.publish'),
    uploadZip.single('zip_file'),
    fileLandingController.uploadZipLandingPage
);
router.post('/landing-pages/sync',
    hasPermission('content.publish'),
    fileLandingController.syncAdminLandingPages
);
router.get('/landing-pages',
    hasPermission('content.read'),
    fileLandingController.getAdminLandingPagesList
);

// Content management
router.get('/content/all', hasPermission('content.publish'), adminController.getAllContent);
router.get('/content/pending', hasPermission('content.publish'), adminController.getPendingContent);
router.put('/content/:id/review', hasPermission('content.publish'), adminController.reviewContent);
router.post('/content/:id/edit-request', hasPermission('content.publish'), adminController.sendEditRequest);
router.get('/content/:id', hasPermission('content.publish'), adminController.getContentDetails);

// Admin content creation and submission
router.post('/content',
    uploadWithPdf.fields([{ name: 'banner_image', maxCount: 1 }, { name: 'pdf_file', maxCount: 1 }, { name: 'video_file', maxCount: 1 }]),
    contentController.createContent
);
router.post('/content/:id/submit', hasPermission('content.publish'), contentController.submitForReview);
router.put('/content/:id',
    hasPermission('content.update'),
    uploadWithPdf.fields([{ name: 'banner_image', maxCount: 1 }, { name: 'pdf_file', maxCount: 1 }, { name: 'video_file', maxCount: 1 }]),
    contentController.updateContent
);
router.put('/content/:id/webhook', hasPermission('content.update'), contentController.updateWebhookSettings);

// User management
router.get('/users', hasPermission('user.read'), adminController.getAllUsers);
router.post('/users', hasPermission('user.create'), adminController.createUser);
router.put('/users/:id', hasPermission('user.update'), adminController.updateUser);
router.put('/users/:id/password', hasPermission('user.update'), adminController.changeUserPassword);
router.put('/users/:id/status', hasPermission('user.update'), adminController.updateUserStatus);
router.delete('/users/:id', hasPermission('user.delete'), adminController.deleteUser);
router.get('/users/:id/content', hasPermission('user.read'), adminController.getUserContent);

// Dashboard stats — requires analytics.read permission
router.get('/stats', hasPermission('analytics.read'), adminController.getDashboardStats);
router.get('/recent-activity', hasPermission('analytics.read'), adminController.getRecentActivity);
router.get('/content-by-status', hasPermission('analytics.read'), adminController.getContentByStatus);

// Dashboard real-data analytics endpoints
router.get('/dashboard/kpis', hasPermission('analytics.read'), adminController.getDashboardKPIs);
router.get('/dashboard/traffic', hasPermission('analytics.read'), adminController.getTrafficAnalytics);
router.get('/dashboard/categories', hasPermission('analytics.read'), adminController.getCategoryAnalytics);
router.get('/dashboard/leads', hasPermission('analytics.read'), adminController.getLeadAnalytics);
router.get('/dashboard/subscribers', hasPermission('analytics.read'), adminController.getSubscriberAnalytics);
router.get('/dashboard/portfolio', hasPermission('analytics.read'), adminController.getContentPortfolio);

// Landing page submissions & Webinar Registrations
router.get('/submissions', hasPermission('content.publish'), adminController.getSubmissions);
router.get('/submissions/:id', hasPermission('content.publish'), adminController.getSubmissionById);
router.get('/submission-tables', hasPermission('content.publish'), adminController.getSubmissionTables);
router.get('/submission-tables/:contentId', hasPermission('content.publish'), adminController.getSubmissionTableDetails);
router.get('/webinar-registrations', hasPermission('content.publish'), adminController.getWebinarRegistrations);
router.get('/contact-submissions', hasAnyPermission(['content.publish', 'user.read']), adminController.getContactSubmissions);
router.put('/contact-submissions/:id/status', hasAnyPermission(['content.publish', 'user.update']), adminController.updateContactSubmissionStatus);
router.delete('/contact-submissions/:id', hasAnyPermission(['content.publish', 'user.delete']), adminController.deleteContactSubmission);
router.get('/case-study-submissions', hasAnyPermission(['content.publish', 'user.read']), adminController.getCaseStudySubmissions);
router.delete('/case-study-submissions/:id', hasAnyPermission(['content.publish', 'user.delete']), adminController.deleteCaseStudySubmission);

// Data requests (DSAR + Do Not Sell)
router.get('/data-requests', hasPermission('user.read'), adminController.getDataRequests);
router.put('/data-requests/:id/status', hasPermission('user.update'), adminController.updateDataRequestStatus);

// Newsletter subscriber management
const newsletterController = require('../controllers/newsletterController');
router.get('/newsletter', hasAnyPermission(['user.read', 'content.publish']), newsletterController.getSubscribers);
router.get('/newsletter/notification-settings', hasAnyPermission(['user.read', 'content.publish']), newsletterController.getNotificationSettings);
router.put('/newsletter/notification-settings', hasAnyPermission(['user.update', 'content.publish']), newsletterController.updateNotificationSettings);
router.get('/newsletter/queue-stats', hasAnyPermission(['user.read', 'content.publish']), newsletterController.getQueueStats);
router.get('/newsletter/:id/details', hasAnyPermission(['user.read', 'content.publish']), newsletterController.getSubscriberDetails);
router.put('/newsletter/:email/subscribe', hasAnyPermission(['user.update', 'content.publish']), newsletterController.resubscribe);
router.delete('/newsletter/:email', hasAnyPermission(['user.delete', 'content.publish']), newsletterController.removeSubscriber);


// Content editing and deletion
router.put('/content/:id/edit',
    hasPermission('content.update'),
    uploadWithPdf.fields([{ name: 'banner_image', maxCount: 1 }, { name: 'pdf_file', maxCount: 1 }, { name: 'video_file', maxCount: 1 }]),
    adminController.adminEditContent
);
router.delete('/content/:id', hasPermission('content.delete'), adminController.deleteContent);

// Toggle content visibility on site
router.put('/content/:id/visibility', hasPermission('content.update'), adminController.toggleContentVisibility);

// Category management
router.get('/categories', hasPermission('content.read'), async (req, res) => {
    try {
        const categories = await Category.findAll();
        res.json(categories);
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

router.post('/categories', hasPermission('content.create'), async (req, res) => {
    try {
        const cleanSlug = Category.sanitizeSlug(req.body.slug, req.body.name);
        if (!cleanSlug) {
            return res.status(400).json({ message: 'Valid category slug is required (lowercase letters, numbers, and hyphens only)' });
        }
        const category = await Category.create({ ...req.body, slug: cleanSlug });
        try {
            const SitemapService = require('../services/sitemapService');
            SitemapService.notifyContentChanged();
        } catch (_) {}
        res.status(201).json(category);
    } catch (error) {
        console.error('Create category error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

router.put('/categories/:id', hasPermission('content.update'), async (req, res) => {
    try {
        const cleanSlug = Category.sanitizeSlug(req.body.slug, req.body.name);
        if (!cleanSlug) {
            return res.status(400).json({ message: 'Valid category slug is required (lowercase letters, numbers, and hyphens only)' });
        }
        const category = await Category.update(req.params.id, { ...req.body, slug: cleanSlug });
        try {
            const SitemapService = require('../services/sitemapService');
            SitemapService.notifyContentChanged();
        } catch (_) {}
        res.json(category);
    } catch (error) {
        console.error('Update category error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

router.delete('/categories/:id', hasPermission('content.delete'), async (req, res) => {
    try {
        const deleted = await Category.delete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Category not found' });
        }
        try {
            const SitemapService = require('../services/sitemapService');
            SitemapService.notifyContentChanged();
        } catch (_) {}
        res.json({ message: 'Category deleted successfully' });
    } catch (error) {
        console.error('Delete category error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;