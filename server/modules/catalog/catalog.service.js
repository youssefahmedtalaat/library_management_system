import { query, withTransaction } from '../../config/db.js';
import { recordAuditLog } from '../../middlewares/audit.js';
import { invalidateStorefrontCache } from '../storefront/storefront.cache.js';

export async function listBooks({ q, category, availability, page = 1, limit = 24, includeHidden = false }) {
  const safeLimit = Math.min(200, Math.max(1, parseInt(limit, 10) || 24));
  const offset = (Math.max(1, parseInt(page, 10) || 1) - 1) * safeLimit;
  const conditions = includeHidden ? ["b.status != 'archived'"] : ["b.status = 'active'", 'b.is_visible = 1'];
  const params = [];

  if (!includeHidden) {
    conditions.push(`(
      NOT EXISTS (SELECT 1 FROM book_categories bcx WHERE bcx.book_id = b.id)
      OR EXISTS (
        SELECT 1 FROM book_categories bcy
        JOIN categories cy ON bcy.category_id = cy.id
        WHERE bcy.book_id = b.id AND cy.is_visible = 1
      )
    )`);
  }

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    conditions.push(
      '(b.title LIKE ? OR b.title_en LIKE ? OR b.isbn LIKE ? OR a.name LIKE ? OR a.name_en LIKE ? OR b.description LIKE ? OR b.description_en LIKE ?)'
    );
    params.push(term, term, term, term, term, term, term);
  }

  if (category && category !== 'all') {
    conditions.push(`EXISTS (
      SELECT 1 FROM book_categories bcf
      JOIN categories cf ON bcf.category_id = cf.id
      WHERE bcf.book_id = b.id
        AND (${includeHidden ? '1=1' : 'cf.is_visible = 1'})
        AND (cf.slug = ? OR cf.name = ? OR cf.name_en = ? OR CAST(cf.id AS CHAR) = ?)
    )`);
    params.push(category, category, category, String(category));
  }

  const whereClause = conditions.join(' AND ');

  const sql = `
    SELECT
      b.id, b.isbn, b.title, b.title_en, b.publication_year,
      b.language, b.language_en, b.description, b.description_en,
      b.cover_url, b.rating, COALESCE(b.ratings_count, 0) AS ratings_count,
      b.status, b.is_visible,
      GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS author_name,
      GROUP_CONCAT(DISTINCT COALESCE(NULLIF(a.name_en, ''), a.name) SEPARATOR ', ') AS author_name_en,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN ${includeHidden ? '1=1' : 'c.is_visible = 1'} THEN c.name END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_name,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN ${includeHidden ? '1=1' : 'c.is_visible = 1'} THEN COALESCE(NULLIF(c.name_en, ''), c.name) END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_name_en,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT CASE WHEN ${includeHidden ? '1=1' : 'c.is_visible = 1'} THEN c.slug END ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_slug,
      GROUP_CONCAT(DISTINCT c.id SEPARATOR ',') AS category_ids,
      COALESCE(copies_agg.total_copies, 0) AS total_copies,
      COALESCE(copies_agg.available_copies, 0) AS available_copies,
      COALESCE(copies_agg.reserved_copies, 0) AS reserved_copies,
      COALESCE(copies_agg.shelf_location, 'General Stacks') AS shelf_location,
      COALESCE(copies_agg.shelf_location_en, 'General Stacks') AS shelf_location_en
    FROM books b
    LEFT JOIN book_authors ba ON b.id = ba.book_id
    LEFT JOIN authors a ON ba.author_id = a.id
    LEFT JOIN book_categories bc ON b.id = bc.book_id
    LEFT JOIN categories c ON bc.category_id = c.id
    LEFT JOIN (
      SELECT
        book_id,
        COUNT(id) AS total_copies,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_copies,
        SUM(CASE WHEN status = 'reserved' THEN 1 ELSE 0 END) AS reserved_copies,
        MIN(shelf_location) AS shelf_location,
        MIN(shelf_location_en) AS shelf_location_en
      FROM book_copies
      GROUP BY book_id
    ) copies_agg ON b.id = copies_agg.book_id
    WHERE ${whereClause}
    GROUP BY b.id
    ${
      availability === 'available'
        ? 'HAVING available_copies > 0'
        : availability === 'borrowed'
          ? 'HAVING available_copies = 0'
          : ''
    }
    ORDER BY b.id ASC
    LIMIT ? OFFSET ?
  `;

  const countSql = `
    SELECT COUNT(DISTINCT b.id) AS total
    FROM books b
    LEFT JOIN book_authors ba ON b.id = ba.book_id
    LEFT JOIN authors a ON ba.author_id = a.id
    LEFT JOIN book_categories bc ON b.id = bc.book_id
    LEFT JOIN categories c ON bc.category_id = c.id
    LEFT JOIN (
      SELECT
        book_id,
        SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available_copies
      FROM book_copies
      GROUP BY book_id
    ) copies_agg ON b.id = copies_agg.book_id
    WHERE ${whereClause}
    ${
      availability === 'available'
        ? 'AND COALESCE(copies_agg.available_copies, 0) > 0'
        : availability === 'borrowed'
          ? 'AND COALESCE(copies_agg.available_copies, 0) = 0'
          : ''
    }
  `;

  const rows = await query(sql, [...params, safeLimit, offset]);
  const countResult = await query(countSql, params);
  const total = Number(countResult[0]?.total || 0);

  return {
    books: rows.map((r) => ({
      ...r,
      is_visible: Boolean(r.is_visible),
      total_copies: Number(r.total_copies),
      available_copies: Number(r.available_copies),
      reserved_copies: Number(r.reserved_copies || 0),
      rating: Number(r.rating),
      ratings_count: Number(r.ratings_count || 0),
      category_ids: r.category_ids
        ? String(r.category_ids).split(',').map((id) => parseInt(id, 10)).filter(Boolean)
        : []
    })),
    pagination: {
      total,
      page: parseInt(page, 10) || 1,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit)
    }
  };
}

export async function getBookById(id, { includeHidden = false } = {}) {
  const books = await query(
    `SELECT
      b.id, b.isbn, b.title, b.title_en, b.publication_year,
      b.language, b.language_en, b.description, b.description_en,
      b.cover_url, b.rating, COALESCE(b.ratings_count, 0) AS ratings_count,
      b.status, b.is_visible,
      GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS author_name,
      GROUP_CONCAT(DISTINCT COALESCE(NULLIF(a.name_en, ''), a.name) SEPARATOR ', ') AS author_name_en,
      GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') AS category_name,
      GROUP_CONCAT(DISTINCT COALESCE(NULLIF(c.name_en, ''), c.name) SEPARATOR ', ') AS category_name_en,
      SUBSTRING_INDEX(GROUP_CONCAT(DISTINCT c.slug ORDER BY c.sort_order ASC SEPARATOR '||'), '||', 1) AS category_slug,
      GROUP_CONCAT(DISTINCT c.id SEPARATOR ',') AS category_ids
     FROM books b
     LEFT JOIN book_authors ba ON b.id = ba.book_id
     LEFT JOIN authors a ON ba.author_id = a.id
     LEFT JOIN book_categories bc ON b.id = bc.book_id
     LEFT JOIN categories c ON bc.category_id = c.id
     WHERE b.id = ? ${includeHidden ? '' : "AND b.status = 'active' AND b.is_visible = 1"}
     GROUP BY b.id`,
    [id]
  );

  if (books.length === 0) {
    const error = new Error('Book not found');
    error.status = 404;
    error.code = 'BOOK_NOT_FOUND';
    throw error;
  }

  const book = books[0];

  const copies = await query(
    `SELECT id, barcode, status, shelf_location, shelf_location_en, condition_note
     FROM book_copies
     WHERE book_id = ?
     ORDER BY barcode ASC`,
    [id]
  );

  const availableCopies = copies.filter((c) => c.status === 'available').length;
  const reservedCopies = copies.filter((c) => c.status === 'reserved').length;

  return {
    ...book,
    is_visible: Boolean(book.is_visible),
    rating: Number(book.rating),
    ratings_count: Number(book.ratings_count || 0),
    total_copies: copies.length,
    available_copies: availableCopies,
    reserved_copies: reservedCopies,
    shelf_location: copies[0]?.shelf_location || 'General Stacks',
    shelf_location_en: copies[0]?.shelf_location_en || copies[0]?.shelf_location || 'General Stacks',
    category_ids: book.category_ids
      ? String(book.category_ids).split(',').map((cid) => parseInt(cid, 10)).filter(Boolean)
      : [],
    copies
  };
}

export async function createBook(bookData, actorUserId) {
  const {
    isbn,
    title,
    title_en,
    author,
    author_en,
    category,
    category_id,
    category_ids,
    publication_year,
    language,
    language_en,
    description,
    description_en,
    cover_url,
    shelf_location,
    shelf_location_en,
    copies_count = 1,
    is_visible = true
  } = bookData;

  const titleAr = String(title || title_en || '').trim();
  const titleEn = String(title_en || title || '').trim();
  const authorAr = String(author || author_en || '').trim();
  const authorEn = String(author_en || author || '').trim();

  return await withTransaction(async (conn) => {
    // 1. Insert or find Author
    let authorId;
    const [existingAuthor] = await conn.query(
      'SELECT id FROM authors WHERE name = ? OR name_en = ? LIMIT 1',
      [authorAr, authorEn]
    );
    if (existingAuthor.length > 0) {
      authorId = existingAuthor[0].id;
    } else {
      const [newAuthor] = await conn.query(
        'INSERT INTO authors (name, name_en) VALUES (?, ?)',
        [authorAr, authorEn]
      );
      authorId = newAuthor.insertId;
    }

    // 2. Resolve Category IDs
    const resolvedCategoryIds = [];
    if (Array.isArray(category_ids) && category_ids.length > 0) {
      for (const cid of category_ids) {
        const parsed = parseInt(cid, 10);
        if (parsed > 0) resolvedCategoryIds.push(parsed);
      }
    } else if (category_id) {
      resolvedCategoryIds.push(parseInt(category_id, 10));
    } else if (category) {
      const [existingCat] = await conn.query(
        'SELECT id FROM categories WHERE name = ? OR name_en = ? OR slug = ? LIMIT 1',
        [String(category).trim(), String(category).trim(), String(category).trim()]
      );
      if (existingCat.length > 0) {
        resolvedCategoryIds.push(existingCat[0].id);
      } else {
        const slug = String(category).toLowerCase().trim().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-') || `cat-${Date.now()}`;
        const [newCat] = await conn.query(
          'INSERT INTO categories (name, name_en, slug) VALUES (?, ?, ?)',
          [String(category).trim(), String(category).trim(), slug]
        );
        resolvedCategoryIds.push(newCat.insertId);
      }
    }

    // 3. Insert Book
    const [bookResult] = await conn.query(
      `INSERT INTO books (
        isbn, title, title_en, publication_year, language, language_en,
        description, description_en, cover_url, status, is_visible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [
        isbn.trim(),
        titleAr,
        titleEn,
        publication_year || new Date().getFullYear(),
        language || 'العربية',
        language_en || 'Arabic',
        description || description_en || '',
        description_en || description || '',
        cover_url || '',
        is_visible === false ? 0 : 1
      ]
    );

    const bookId = bookResult.insertId;

    // 4. Link book_authors and book_categories
    await conn.query('INSERT INTO book_authors (book_id, author_id) VALUES (?, ?)', [bookId, authorId]);
    for (const cid of [...new Set(resolvedCategoryIds)]) {
      await conn.query('INSERT IGNORE INTO book_categories (book_id, category_id) VALUES (?, ?)', [bookId, cid]);
    }

    // 5. Generate Physical Copies with unique barcodes
    const numCopies = Math.max(1, parseInt(copies_count, 10) || 1);
    for (let i = 1; i <= numCopies; i++) {
      const barcode = `BC-${bookId}-${String(i).padStart(2, '0')}`;
      await conn.query(
        `INSERT INTO book_copies (book_id, barcode, status, shelf_location, shelf_location_en)
         VALUES (?, ?, 'available', ?, ?)`,
        [
          bookId,
          barcode,
          shelf_location || 'General Stacks',
          shelf_location_en || shelf_location || 'General Stacks'
        ]
      );
    }

    invalidateStorefrontCache();
    await recordAuditLog(actorUserId, 'Add new book', 'Book', bookId, { title: titleEn || titleAr, isbn, copies: numCopies });

    return { id: bookId, title: titleAr, title_en: titleEn, isbn, copies_count: numCopies };
  });
}

export async function updateBook(id, updateData, actorUserId) {
  const {
    title,
    title_en,
    author,
    author_en,
    publication_year,
    language,
    language_en,
    description,
    description_en,
    cover_url,
    is_visible,
    status,
    category_id,
    category_ids
  } = updateData;

  await withTransaction(async (conn) => {
    await conn.query(
      `UPDATE books
       SET title = COALESCE(?, title),
           title_en = COALESCE(?, title_en),
           publication_year = COALESCE(?, publication_year),
           language = COALESCE(?, language),
           language_en = COALESCE(?, language_en),
           description = COALESCE(?, description),
           description_en = COALESCE(?, description_en),
           cover_url = COALESCE(?, cover_url),
           is_visible = COALESCE(?, is_visible),
           status = COALESCE(?, status)
       WHERE id = ?`,
      [
        title !== undefined ? title : null,
        title_en !== undefined ? title_en : null,
        publication_year !== undefined ? publication_year : null,
        language !== undefined ? language : null,
        language_en !== undefined ? language_en : null,
        description !== undefined ? description : null,
        description_en !== undefined ? description_en : null,
        cover_url !== undefined ? cover_url : null,
        is_visible !== undefined ? (is_visible ? 1 : 0) : null,
        status && ['active', 'archived'].includes(status) ? status : null,
        id
      ]
    );

    if (author !== undefined || author_en !== undefined) {
      const aAr = String(author || author_en || '').trim();
      const aEn = String(author_en || author || '').trim();
      if (aAr || aEn) {
        let authorId;
        const [found] = await conn.query('SELECT id FROM authors WHERE name = ? OR name_en = ? LIMIT 1', [aAr, aEn]);
        if (found.length > 0) {
          authorId = found[0].id;
          await conn.query('UPDATE authors SET name = COALESCE(?, name), name_en = COALESCE(?, name_en) WHERE id = ?', [
            author || null,
            author_en || null,
            authorId
          ]);
        } else {
          const [ins] = await conn.query('INSERT INTO authors (name, name_en) VALUES (?, ?)', [aAr, aEn]);
          authorId = ins.insertId;
        }
        await conn.query('DELETE FROM book_authors WHERE book_id = ?', [id]);
        await conn.query('INSERT INTO book_authors (book_id, author_id) VALUES (?, ?)', [id, authorId]);
      }
    }

    const nextCatIds = Array.isArray(category_ids)
      ? category_ids.map((n) => parseInt(n, 10)).filter((n) => n > 0)
      : category_id
        ? [parseInt(category_id, 10)]
        : null;

    if (nextCatIds && nextCatIds.length > 0) {
      await conn.query('DELETE FROM book_categories WHERE book_id = ?', [id]);
      for (const cid of [...new Set(nextCatIds)]) {
        await conn.query('INSERT IGNORE INTO book_categories (book_id, category_id) VALUES (?, ?)', [id, cid]);
      }
    }
  });

  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Update book record', 'Book', id, updateData);
  return getBookById(id, { includeHidden: true });
}

export async function archiveBook(id, actorUserId) {
  await query("UPDATE books SET status = 'archived', is_visible = 0 WHERE id = ?", [id]);
  invalidateStorefrontCache();
  await recordAuditLog(actorUserId, 'Archive book', 'Book', id);
  return { id, archived: true };
}

export async function getAllCategories({ includeHidden = false } = {}) {
  const rows = await query(
    `SELECT c.id, c.name, c.name_en, c.slug, c.description, c.description_en,
            c.icon, c.image_url, c.sort_order, c.is_visible,
            COUNT(DISTINCT CASE WHEN b.status = 'active' AND b.is_visible = 1 THEN b.id END) AS book_count
     FROM categories c
     LEFT JOIN book_categories bc ON c.id = bc.category_id
     LEFT JOIN books b ON bc.book_id = b.id
     ${includeHidden ? '' : 'WHERE c.is_visible = 1'}
     GROUP BY c.id
     ORDER BY c.sort_order ASC, c.id ASC`
  );
  return rows.map((r) => ({
    ...r,
    is_visible: Boolean(r.is_visible),
    book_count: Number(r.book_count || 0)
  }));
}

export async function getAllAuthors() {
  return await query('SELECT id, name, name_en FROM authors ORDER BY name ASC');
}

/**
 * Submit or update a rating and review for a book.
 * Member-submitted reviews arrive as 'pending' for admin moderation;
 * admin submissions are approved immediately.
 */
export async function rateBook(bookId, userId, ratingVal, reviewText, actorName = 'User', actorRole = 'member') {
  const rating = parseInt(ratingVal, 10);
  if (isNaN(rating) || rating < 1 || rating > 5) {
    const err = new Error('Rating must be an integer between 1 and 5');
    err.status = 400;
    err.code = 'INVALID_RATING';
    throw err;
  }

  const modStatus = actorRole === 'admin' ? 'approved' : 'pending';

  return await withTransaction(async (conn) => {
    const [books] = await conn.query('SELECT id, title, rating, ratings_count FROM books WHERE id = ? FOR UPDATE', [bookId]);
    if (books.length === 0) {
      const err = new Error('Book not found');
      err.status = 404;
      err.code = 'BOOK_NOT_FOUND';
      throw err;
    }

    const cleanReview = reviewText && reviewText.trim() ? reviewText.trim() : null;

    await conn.query(
      `INSERT INTO book_ratings (book_id, user_id, rating, review, status, updated_at)
       VALUES (?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), review = VALUES(review), status = VALUES(status), updated_at = NOW()`,
      [bookId, userId, rating, cleanReview, modStatus]
    );

    const [aggResult] = await conn.query(
      `SELECT ROUND(AVG(rating), 2) AS avg_rating, COUNT(id) AS total_count
       FROM book_ratings
       WHERE book_id = ? AND status = 'approved'`,
      [bookId]
    );

    const newAvg = parseFloat(aggResult[0]?.avg_rating || books[0].rating || rating);
    const newCount = parseInt(aggResult[0]?.total_count || 0, 10);

    await conn.query(
      'UPDATE books SET rating = ?, ratings_count = ? WHERE id = ?',
      [newAvg, newCount, bookId]
    );

    invalidateStorefrontCache();
    await recordAuditLog(userId, 'Submit book rating', 'Book', bookId, {
      rating,
      status: modStatus,
      book_title: books[0].title,
      actor_name: actorName
    });

    return {
      bookId: parseInt(bookId, 10),
      averageRating: newAvg,
      ratingsCount: newCount,
      userRating: rating,
      review: cleanReview,
      status: modStatus
    };
  });
}

/**
 * Get aggregate breakdown and approved reviews for a book.
 */
export async function getBookRatings(bookId, currentUserId = null) {
  const reviews = await query(
    `SELECT r.id, r.rating, r.review, r.status, r.created_at, r.updated_at,
            u.id AS user_id, u.full_name AS user_name, u.role AS user_role
     FROM book_ratings r
     JOIN users u ON r.user_id = u.id
     WHERE r.book_id = ? AND r.status = 'approved'
     ORDER BY r.updated_at DESC
     LIMIT 25`,
    [bookId]
  );

  const [agg] = await query(
    `SELECT
       COUNT(id) AS total_ratings,
       ROUND(AVG(rating), 2) AS average_rating,
       SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) AS count_5,
       SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) AS count_4,
       SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) AS count_3,
       SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) AS count_2,
       SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) AS count_1
     FROM book_ratings
     WHERE book_id = ? AND status = 'approved'`,
    [bookId]
  );

  let myRating = null;
  if (currentUserId) {
    const ownRows = await query(
      'SELECT rating, review, status, updated_at FROM book_ratings WHERE book_id = ? AND user_id = ? LIMIT 1',
      [bookId, currentUserId]
    );
    if (ownRows.length > 0) {
      myRating = {
        rating: ownRows[0].rating,
        review: ownRows[0].review,
        status: ownRows[0].status,
        updatedAt: ownRows[0].updated_at
      };
    }
  }

  return {
    bookId: parseInt(bookId, 10),
    averageRating: parseFloat(agg?.average_rating || 0),
    totalRatings: parseInt(agg?.total_ratings || 0, 10),
    distribution: {
      5: parseInt(agg?.count_5 || 0, 10),
      4: parseInt(agg?.count_4 || 0, 10),
      3: parseInt(agg?.count_3 || 0, 10),
      2: parseInt(agg?.count_2 || 0, 10),
      1: parseInt(agg?.count_1 || 0, 10)
    },
    myRating,
    reviews
  };
}
