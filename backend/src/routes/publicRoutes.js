const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');
const notificationController = require('../controllers/notificationController');
const contentController = require('../controllers/contentController');
const { authenticate } = require('../middleware/auth');
const {
    strictLimiter,
    passwordResetLimiter,
    apiLimiter
} = require('../middleware/rateLimiter');

// Search
router.get('/search', apiLimiter, notificationController.searchContent);

// Public content routes
router.get('/content', publicController.getPublishedContent);
router.get('/content/:slug', publicController.getContentBySlug);
// Increment view count when content is clicked
router.post('/content/:id/view', apiLimiter, contentController.incrementContentView);
// Public comments on content details page
router.get('/content/:id/comments', apiLimiter, publicController.getContentComments);
router.post('/content/:id/comments', strictLimiter, publicController.addContentComment);
// Alias routes for landing pages — /lp/:slug and /landing-page/:slug resolve the same as /content/:slug
router.get('/lp/:slug', publicController.getContentBySlug);
router.get('/landing-page/:slug', publicController.getContentBySlug);
router.post('/landing-page', publicController.submitLandingPage);
router.post('/subscribe-content', strictLimiter, publicController.subscribeContent);
router.post('/newsletter', strictLimiter, publicController.subscribeNewsletter);
router.get('/categories', publicController.getCategories);
router.get('/categories-with-count', publicController.getCategoriesWithCount);
router.get('/top-categories', publicController.getTopCategoriesByViews);
router.get('/content-types', publicController.getContentTypes);
router.get('/content-type-counts', publicController.getContentTypeCounts);
router.get('/content-types-with-count', publicController.getContentTypesWithCount);

// Public stats
router.get('/stats', publicController.getPublicStats);

// Case studies
router.get('/case-studies', publicController.getCaseStudies);
router.get('/case-study/:slug', publicController.getCaseStudyBySlug);
router.post('/case-study-gate', strictLimiter, publicController.submitCaseStudyGate);

// Newsletter
router.get('/newsletter/unsubscribe', publicController.unsubscribeNewsletter);
router.post('/newsletter/unsubscribe', publicController.unsubscribeNewsletter);
router.get('/newsletter/preferences', publicController.getNewsletterPreferences);
router.post('/newsletter/preferences', publicController.updateNewsletterPreferences);

// Data requests (DSAR + Do Not Sell)
router.post('/data-request/dsar', passwordResetLimiter, publicController.submitDataRequest);
router.post('/data-request/do-not-sell', passwordResetLimiter, publicController.submitDoNotSell);

// Contact form — 10 per hour per IP
router.post('/contact', strictLimiter, publicController.submitContact);

// Dynamic form submissions (requires authentication)
router.get('/dynamic-form-submissions/:content_id', authenticate, publicController.getDynamicFormSubmissions);

// Webinar Registration
router.post('/content/:id/register-webinar', strictLimiter, publicController.registerWebinar);

// Authors Directory & Author Profile
router.get('/authors', publicController.getAuthors);
router.get('/authors/:id', publicController.getAuthorById);

router.get('/email-status', publicController.getEmailStatus);

module.exports = router;
