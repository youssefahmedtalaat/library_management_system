import { Router } from 'express';
import * as catalogController from './catalog.controller.js';
import * as storefrontController from '../storefront/storefront.controller.js';
import { authenticateToken, optionalAuthenticate, requireRole } from '../../middlewares/auth.js';
import { singleImageUpload } from '../../middlewares/upload.js';

const router = Router();

router.get('/', optionalAuthenticate, catalogController.getBooks);
router.get('/categories', optionalAuthenticate, catalogController.getCategories);
router.get('/authors', catalogController.getAuthors);

// Staff/Admin cover upload helper
router.post(
  '/upload-cover',
  authenticateToken,
  requireRole('librarian', 'admin'),
  singleImageUpload,
  storefrontController.handleUpload
);

// Ratings endpoints
router.get('/:id/ratings', optionalAuthenticate, catalogController.getRatings);
router.post('/:id/ratings', authenticateToken, catalogController.submitRating);

router.get('/:id', optionalAuthenticate, catalogController.getBook);

// Staff/Admin only routes for catalog modification
router.post('/', authenticateToken, requireRole('librarian', 'admin'), catalogController.createBook);
router.put('/:id', authenticateToken, requireRole('librarian', 'admin'), catalogController.updateBook);
router.delete('/:id', authenticateToken, requireRole('admin'), catalogController.deleteBook);

export default router;
