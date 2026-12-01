import { Router } from 'express';
import * as storefrontController from '../storefront/storefront.controller.js';

const router = Router();

// Full admin bundle (all raw bilingual entities + live counts)
router.get('/', storefrontController.getAdminBundle);

// Site settings & Homepage section order/visibility
router.put('/settings', storefrontController.putSiteSettings);
router.put('/sections', storefrontController.putHomepageSections);
router.put('/hero', storefrontController.putHero);
router.post('/reorder', storefrontController.postReorder);

// Navbar items
router.post('/nav-items', storefrontController.postNavItem);
router.put('/nav-items/:id', storefrontController.putNavItem);
router.delete('/nav-items/:id', storefrontController.removeNavItem);

// Media assets (Showcase mosaic)
router.post('/media', storefrontController.postMediaAsset);
router.put('/media/:id', storefrontController.putMediaAsset);
router.delete('/media/:id', storefrontController.removeMediaAsset);

// Counters / statistics
router.post('/counters', storefrontController.postCounter);
router.put('/counters/:id', storefrontController.putCounter);
router.delete('/counters/:id', storefrontController.removeCounter);

// "Library Reimagined" tabs
router.post('/tabs', storefrontController.postReimaginedTab);
router.put('/tabs/:id', storefrontController.putReimaginedTab);
router.delete('/tabs/:id', storefrontController.removeReimaginedTab);

// FAQs
router.post('/faqs', storefrontController.postFaq);
router.put('/faqs/:id', storefrontController.putFaq);
router.delete('/faqs/:id', storefrontController.removeFaq);

// Testimonials / Reviews moderation
router.post('/reviews', storefrontController.postReview);
router.put('/reviews/:id', storefrontController.putReview);
router.delete('/reviews/:id', storefrontController.removeReview);

// Per-book reader ratings moderation
router.put('/book-ratings/:id', storefrontController.putBookRating);
router.delete('/book-ratings/:id', storefrontController.removeBookRating);

// Categories / Catalogs CRUD (with book-reassignment protection)
router.post('/categories', storefrontController.postCategory);
router.put('/categories/:id', storefrontController.putCategory);
router.delete('/categories/:id', storefrontController.removeCategory);

// News & Reading Lists
router.post('/news', storefrontController.postNewsPost);
router.put('/news/:id', storefrontController.putNewsPost);
router.delete('/news/:id', storefrontController.removeNewsPost);

// Footer link groups & links
router.post('/footer-groups', storefrontController.postFooterGroup);
router.put('/footer-groups/:id', storefrontController.putFooterGroup);
router.delete('/footer-groups/:id', storefrontController.removeFooterGroup);
router.post('/footer-links', storefrontController.postFooterLink);
router.put('/footer-links/:id', storefrontController.putFooterLink);
router.delete('/footer-links/:id', storefrontController.removeFooterLink);

export default router;
