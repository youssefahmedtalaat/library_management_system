import * as catalogService from './catalog.service.js';
import { successResponse, errorResponse } from '../../utils/response.js';

export async function getBooks(req, res, next) {
  try {
    const { q, category, availability, page, limit, includeHidden } = req.query;
    const isStaff = req.user?.role === 'admin' || req.user?.role === 'librarian';
    const result = await catalogService.listBooks({
      q,
      category,
      availability,
      page,
      limit,
      includeHidden: isStaff && includeHidden === 'true'
    });
    return successResponse(res, result.books, 200, { pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getBook(req, res, next) {
  try {
    const { id } = req.params;
    const isStaff = req.user?.role === 'admin' || req.user?.role === 'librarian';
    const book = await catalogService.getBookById(id, { includeHidden: isStaff });
    return successResponse(res, book);
  } catch (err) {
    next(err);
  }
}

export async function createBook(req, res, next) {
  try {
    const { isbn, title, title_en, author, author_en, category, category_id, category_ids } = req.body || {};
    const hasTitle = (title && String(title).trim()) || (title_en && String(title_en).trim());
    const hasAuthor = (author && String(author).trim()) || (author_en && String(author_en).trim());
    const hasCategory = category || category_id || (Array.isArray(category_ids) && category_ids.length > 0);
    if (!isbn || !hasTitle || !hasAuthor || !hasCategory) {
      return errorResponse(res, 'ISBN, title, author, and category are required', 'VALIDATION_ERROR', 400);
    }
    const result = await catalogService.createBook(req.body, req.user?.id);
    return successResponse(res, result, 201, { message: 'Book created successfully' });
  } catch (err) {
    next(err);
  }
}

export async function updateBook(req, res, next) {
  try {
    const { id } = req.params;
    const result = await catalogService.updateBook(id, req.body || {}, req.user?.id);
    return successResponse(res, result, 200, { message: 'Book updated successfully' });
  } catch (err) {
    next(err);
  }
}

export async function deleteBook(req, res, next) {
  try {
    const { id } = req.params;
    const result = await catalogService.archiveBook(id, req.user?.id);
    return successResponse(res, result, 200, { message: 'Book archived successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getCategories(req, res, next) {
  try {
    const isStaff = req.user?.role === 'admin' || req.user?.role === 'librarian';
    const includeHidden = isStaff && req.query.includeHidden === 'true';
    const categories = await catalogService.getAllCategories({ includeHidden });
    return successResponse(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function getAuthors(_req, res, next) {
  try {
    const authors = await catalogService.getAllAuthors();
    return successResponse(res, authors);
  } catch (err) {
    next(err);
  }
}

export async function submitRating(req, res, next) {
  try {
    const { id } = req.params;
    const { rating, review } = req.body || {};

    if (rating === undefined || rating === null) {
      return errorResponse(res, 'Rating is required', 'VALIDATION_ERROR', 400);
    }

    const ratingVal = Number(rating);
    if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return errorResponse(res, 'Rating must be an integer between 1 and 5', 'VALIDATION_ERROR', 400);
    }

    const result = await catalogService.rateBook(
      id,
      req.user.id,
      ratingVal,
      review || null,
      req.user.full_name,
      req.user.role
    );

    return successResponse(res, result, 200, {
      message: result.status === 'pending'
        ? 'Rating submitted and awaiting moderation'
        : 'Rating submitted successfully'
    });
  } catch (err) {
    next(err);
  }
}

export async function getRatings(req, res, next) {
  try {
    const { id } = req.params;
    const currentUserId = req.user?.id || null;
    const result = await catalogService.getBookRatings(id, currentUserId);
    return successResponse(res, result);
  } catch (err) {
    next(err);
  }
}
