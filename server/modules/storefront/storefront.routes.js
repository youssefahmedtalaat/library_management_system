import { Router } from 'express';
import * as storefrontController from './storefront.controller.js';
import { optionalAuthenticate } from '../../middlewares/auth.js';

const router = Router();

// Public aggregated storefront homepage payload (cached per language)
router.get('/home', storefrontController.getHome);

// Public news & reading lists
router.get('/news', storefrontController.getPublicNews);

// Newsletter subscribe (Hero & Footer)
router.post(
  '/newsletter',
  storefrontController.publicWriteLimiter(10, 60 * 1000),
  storefrontController.postNewsletter
);

// Public / Member testimonial submission (arrives as 'pending')
router.post(
  '/reviews',
  optionalAuthenticate,
  storefrontController.publicWriteLimiter(5, 60 * 1000),
  storefrontController.postPublicReview
);

export default router;
