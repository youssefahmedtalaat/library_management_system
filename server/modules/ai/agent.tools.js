import { query } from '../../config/db.js';
import { listBooks, getBookById } from '../catalog/catalog.service.js';
import {
  placeReservation,
  cancelReservation,
  listReservations
} from '../circulation/circulation.service.js';
import {
  getMemberLoans,
  getMemberReservations,
  getMemberFines
} from '../members/members.service.js';

/* ═══════════════════════════════════════════════════════════
   Tool declarations exposed to Gemini
   ═══════════════════════════════════════════════════════════ */

export const toolDeclarations = [
  {
    name: 'search_catalog',
    description: 'Search the live library catalog for books by title, author, ISBN, description keywords, or category. Returns availability, shelf location and ratings. Use this before recommending anything.',
    parameters: {
      type: 'OBJECT',
      properties: {
        query: { type: 'STRING', description: 'Free-text search keywords, e.g. "artificial intelligence" or "روايات تاريخية".' },
        category: { type: 'STRING', description: 'Exact category name to filter by, if known.' },
        availability: { type: 'STRING', enum: ['any', 'available', 'borrowed'], description: 'Filter by shelf availability.' },
        limit: { type: 'INTEGER', description: 'Maximum number of results (1-8, default 6).' }
      }
    }
  },
  {
    name: 'get_book',
    description: 'Get full details (including physical copies and shelf locations) for one book, by id or title.',
    parameters: {
      type: 'OBJECT',
      properties: {
        book_id: { type: 'INTEGER', description: 'Catalog id of the book.' },
        title: { type: 'STRING', description: 'Book title (or distinctive part of it).' }
      }
    }
  },
  {
    name: 'get_policies',
    description: 'Read the library circulation policies: loan duration, max loans, renewals, daily fine, hold window, etc.',
    parameters: {
      type: 'OBJECT',
      properties: {
        topic: {
          type: 'STRING',
          enum: ['all', 'renewal', 'fines', 'loans', 'holds'],
          description: 'Which policy topic the user asked about.'
        }
      }
    }
  },
  {
    name: 'get_my_account',
    description: "Get the signed-in member's active loans (with due dates), pending hold queue positions, and unpaid fines.",
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'get_cart',
    description: 'List the books currently in the member borrowing cart.',
    parameters: { type: 'OBJECT', properties: {} }
  },
  {
    name: 'add_to_cart',
    description: 'Add one book to the borrowing cart. Resolve it by book id or title. Use after a catalog search when the user asks to add a book.',
    parameters: {
      type: 'OBJECT',
      properties: {
        book_id: { type: 'INTEGER', description: 'Catalog id of the book to add.' },
        title: { type: 'STRING', description: 'Book title if the id is unknown.' }
      }
    }
  },
  {
    name: 'remove_from_cart',
    description: 'Remove a book from the borrowing cart, or empty the whole cart.',
    parameters: {
      type: 'OBJECT',
      properties: {
        book_id: { type: 'INTEGER', description: 'Catalog id of the book to remove.' },
        title: { type: 'STRING', description: 'Book title if the id is unknown.' },
        all: { type: 'BOOLEAN', description: 'Set true to empty the entire cart.' }
      }
    }
  },
  {
    name: 'place_hold',
    description: 'Place a pickup hold for one book, or for every book in the cart. Available copies are reserved for pickup; unavailable books join the wait queue. Requires a signed-in member.',
    parameters: {
      type: 'OBJECT',
      properties: {
        book_id: { type: 'INTEGER', description: 'Book id to reserve.' },
        title: { type: 'STRING', description: 'Book title to reserve.' },
        all_from_cart: { type: 'BOOLEAN', description: 'Set true to reserve every book in the cart.' }
      }
    }
  },
  {
    name: 'cancel_hold',
    description: "Cancel one of the signed-in member's pending reservations, by reservation id or book title.",
    parameters: {
      type: 'OBJECT',
      properties: {
        reservation_id: { type: 'INTEGER', description: 'Reservation id to cancel.' },
        title: { type: 'STRING', description: 'Book title whose pending hold should be cancelled.' }
      }
    }
  },
  {
    name: 'navigate',
    description: 'Navigate the website for the user. Use for "open my loans", "take me to the cart", "show the catalog", etc.',
    parameters: {
      type: 'OBJECT',
      properties: {
        page: {
          type: 'STRING',
          enum: ['catalog', 'cart', 'my_loans', 'login', 'librarian', 'admin'],
          description: 'Destination page.'
        }
      },
      required: ['page']
    }
  },
  {
    name: 'open_book',
    description: "Open a book's details modal for the user, by id or title.",
    parameters: {
      type: 'OBJECT',
      properties: {
        book_id: { type: 'INTEGER', description: 'Book id to open.' },
        title: { type: 'STRING', description: 'Book title to open.' }
      }
    }
  }
];

/* ═══════════════════════════════════════════════════════════
   Normalisation helpers
   ═══════════════════════════════════════════════════════════ */

export function normalizeBook(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    isbn: row.isbn || '',
    title: row.title || '',
    author: row.author_name || row.author || '',
    category: row.category_name || row.category || '',
    cover: row.cover_url || row.cover || '',
    year: row.publication_year || row.year || '',
    description: row.description ? String(row.description) : '',
    available: Number(row.available_copies ?? row.available ?? 0),
    total: Number(row.total_copies ?? row.total ?? 0),
    shelf: row.shelf_location || row.shelf || 'General Stacks',
    rating: Number(row.rating || 0)
  };
}

function bookSummary(book) {
  return {
    id: book.id,
    isbn: book.isbn,
    title: book.title,
    author: book.author,
    category: book.category,
    available: book.available,
    total: book.total,
    shelf: book.shelf,
    rating: book.rating
  };
}

function cartSummary(cart) {
  return (cart || []).map(bookSummary);
}

function normalizeTitle(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim();
}

function sameTitle(a, b) {
  return normalizeTitle(a) === normalizeTitle(b);
}

function findIn(list, { book_id, title }) {
  const id = parseInt(book_id, 10);
  if (Number.isInteger(id)) {
    const byId = (list || []).find((book) => Number(book.id) === id);
    if (byId) return byId;
  }
  if (title) {
    const needle = normalizeTitle(title);
    return (list || []).find((book) => {
      const candidate = normalizeTitle(book.title);
      return candidate.includes(needle) || needle.includes(candidate);
    });
  }
  return null;
}

async function resolveBook(ctx, args = {}) {
  const id = parseInt(args.book_id ?? args.bookId, 10);

  if (Number.isInteger(id) && id > 0) {
    try {
      return normalizeBook(await getBookById(id));
    } catch {
      return null;
    }
  }

  const local = findIn(ctx.cart, args) || findIn(ctx.lastResults, args);
  if (local) return local;

  if (!args.title && ctx.lastResults?.length === 1) {
    return ctx.lastResults[0];
  }

  if (args.title) {
    const result = await listBooks({ q: args.title, limit: 4 });
    if (result.books.length > 0) return normalizeBook(result.books[0]);
  }

  return null;
}

/* ═══════════════════════════════════════════════════════════
   Policy formatting
   ═══════════════════════════════════════════════════════════ */

export async function getPoliciesMap() {
  const rows = await query('SELECT policy_key, policy_value FROM policies');
  const policies = {};
  for (const row of rows) policies[row.policy_key] = row.policy_value;
  return policies;
}

export function formatPolicies(policies, locale = 'ar', topic = 'all') {
  const ar = locale === 'ar';
  const loanDays = policies.default_loan_days || 14;
  const maxLoans = policies.max_borrow_limit || policies.max_active_loans || 3;
  const maxRenewals = policies.max_renewals || 2;
  const fine = policies.fine_per_day || 5;
  const holdHours = policies.reservation_expiry_hours || policies.hold_hours || 48;

  const blocks = {
    loans: ar
      ? `مدة الإعارة ${loanDays} يوماً، وبحد أقصى ${maxLoans} كتب مستعارة في الوقت نفسه. يجب أن تكون العضوية نشطة ولا توجد غرامات غير مسددة.`
      : `Loans run for ${loanDays} days, with up to ${maxLoans} active loans per member. Your membership must be active with no unpaid fines.`,
    renewal: ar
      ? `يمكن تجديد الإعارة حتى ${maxRenewals} مرات، كل تجديد ${loanDays} يوماً إضافياً، بشرط ألا تكون النسخة متأخرة أو محجوزة من عضو آخر.`
      : `Loans can be renewed up to ${maxRenewals} times for ${loanDays} extra days each, provided the item is not overdue and nobody else has a pending hold.`,
    fines: ar
      ? `غرامة التأخير ${fine} ج.م عن كل يوم بعد تاريخ الاستحقاق. الغرامات غير المسددة تمنع إعارة كتب جديدة حتى تتم التسوية.`
      : `The overdue fine is ${fine} EGP per day past the due date. Unpaid fines block new loans until settled.`,
    holds: ar
      ? `عند حجز نسخة متاحة تُحجز لك للاستلام خلال ${holdHours} ساعة. وإذا كانت كل النسخ معارة تنضم لقائمة الانتظار ويُبلَّغ أول عضو عند توفر نسخة.`
      : `When you hold an available copy it is kept for pickup for ${holdHours} hours. If every copy is checked out you join the wait queue and the first member is notified when a copy is returned.`
  };

  if (topic && blocks[topic]) return blocks[topic];

  if (ar) {
    return `${blocks.loans}\n${blocks.renewal}\n${blocks.fines}\n${blocks.holds}`;
  }
  return `${blocks.loans}\n${blocks.renewal}\n${blocks.fines}\n${blocks.holds}`;
}

/* ═══════════════════════════════════════════════════════════
   Tool execution
   ═══════════════════════════════════════════════════════════ */

const PAGE_PATHS = {
  catalog: '/',
  my_loans: '/my-loans',
  login: '/login',
  librarian: '/librarian',
  admin: '/admin'
};

function pushAction(ctx, action) {
  if (!ctx.actions.some((existing) => JSON.stringify(existing) === JSON.stringify(action))) {
    ctx.actions.push(action);
  }
}

function registerResults(ctx, books) {
  ctx.lastResults = books;
  for (const book of books) {
    if (!ctx.matchedBooks.some((existing) => Number(existing.id) === Number(book.id))) {
      ctx.matchedBooks.push(book);
    }
  }
}

const QUERY_SYNONYMS = [
  // Known titles and English aliases for the seeded Arabic catalog.
  [/\b(clean code)\b/gi, ' الكود النظيف '],
  [/\b(atomic habits)\b/gi, ' العادات الذرية '],
  [/\b(the muqaddimah|muqaddimah|ibn khaldun)\b/gi, ' ابن خلدون '],
  [/\b(granada trilogy|granada)\b/gi, ' غرناطة '],
  [/\b(the yellow room|yellow room)\b/gi, ' الغرفة الصفراء '],
  [/\b(men in the sun)\b/gi, ' رجال في الشمس '],
  [/\b(introduction to algorithms)\b/gi, ' الخوارزميات '],
  [/\b(artificial intelligence|machine learning|deep learning|\bai\b|\bml\b)\b/gi, ' ذكاء اصطناعي '],
  [/\b(computer science|programming|coding|software engineering|clean code)\b/gi, ' برمجة '],
  [/\b(algorithms?|data structures?)\b/gi, ' خوارزميات '],
  [/\b(history|historical)\b/gi, ' تاريخ '],
  [/\b(philosophy|philosophical)\b/gi, ' فلسفة '],
  [/\b(mystery|crime|detective|thriller)\b/gi, ' غموض '],
  [/\b(novels?|fiction|literature)\b/gi, ' روايات '],
  [/\b(self help|habits?|productivity)\b/gi, ' عادات '],
  [/\b(arabic|arab)\b/gi, ' العربية '],
  [/\b(technology|tech)\b/gi, ' تكنولوجيا ']
];

function expandQuery(query) {
  let expanded = String(query || '');
  for (const [pattern, arabic] of QUERY_SYNONYMS) {
    expanded = expanded.replace(pattern, ` ${arabic} `);
  }
  return expanded.replace(/\s+/g, ' ').trim();
}

async function searchCatalog(ctx, args) {
  const limit = Math.min(Math.max(parseInt(args.limit, 10) || 6, 1), 8);
  const availability = ['available', 'borrowed'].includes(args.availability)
    ? args.availability
    : undefined;
  const query = expandQuery(args.query);

  let result = await listBooks({
    q: query,
    category: args.category,
    availability,
    limit
  });

  let books = result.books.map(normalizeBook);

  // Resilient fallback: retry with progressively shorter keyword sets.
  if (books.length === 0 && query) {
    const words = query.split(/\s+/).filter((word) => word.length > 2).slice(0, 4);
    for (let size = Math.min(2, words.length); size >= 1 && books.length === 0; size -= 1) {
      result = await listBooks({ q: words.slice(0, size).join(' '), category: args.category, availability, limit });
      books = result.books.map(normalizeBook);
    }
  }

  // Category-only fallback (e.g. "AI books" where the title is Arabic).
  if (books.length === 0 && args.category) {
    result = await listBooks({ category: args.category, availability, limit });
    books = result.books.map(normalizeBook);
  }

  registerResults(ctx, books);

  return {
    ok: true,
    count: books.length,
    books: books.map(bookSummary),
    last_results: books.map(bookSummary)
  };
}

async function addToCart(ctx, args) {
  const resolved = await resolveBook(ctx, args);
  if (!resolved) {
    return {
      ok: false,
      code: 'BOOK_NOT_FOUND',
      message: 'No matching book was found.',
      candidates: (ctx.lastResults || []).slice(0, 5).map(bookSummary)
    };
  }

  // Verify client-supplied last results still point at a real catalog record.
  let book = resolved;
  try {
    book = normalizeBook(await getBookById(resolved.id));
  } catch {
    return { ok: false, code: 'BOOK_NOT_FOUND', message: 'That book is not in the catalog.' };
  }

  const already = ctx.cart.some((item) => Number(item.id) === Number(book.id));
  if (!already) ctx.cart.push(book);

  pushAction(ctx, { type: 'cart_updated', cart: ctx.cart });

  return {
    ok: true,
    already_in_cart: already,
    book: bookSummary(book),
    cart: cartSummary(ctx.cart)
  };
}

async function removeFromCart(ctx, args) {
  if (args.all === true || args.all === 'true') {
    const removed = ctx.cart.length;
    ctx.cart = [];
    pushAction(ctx, { type: 'cart_updated', cart: ctx.cart });
    return { ok: true, removed_all: true, removed, cart: [] };
  }

  const book = await resolveBook(ctx, args);
  if (!book) {
    return {
      ok: false,
      code: 'BOOK_NOT_FOUND',
      message: 'No matching book was found in the cart.',
      cart: cartSummary(ctx.cart)
    };
  }

  const existed = ctx.cart.some((item) => Number(item.id) === Number(book.id));
  ctx.cart = ctx.cart.filter((item) => Number(item.id) !== Number(book.id));
  pushAction(ctx, { type: 'cart_updated', cart: ctx.cart });

  return {
    ok: true,
    removed: existed ? bookSummary(book) : null,
    book: bookSummary(book),
    cart: cartSummary(ctx.cart)
  };
}

function requireMember(ctx) {
  if (!ctx.user?.member_id) {
    pushAction(ctx, { type: 'requires_auth' });
    return false;
  }
  return true;
}

async function placeHold(ctx, args) {
  if (!requireMember(ctx)) {
    return { ok: false, code: 'AUTH_REQUIRED', message: 'The member must sign in first.' };
  }

  const wantsAll = args.all_from_cart === true || args.all_from_cart === 'true';
  let targets = [];
  if (wantsAll) {
    targets = [...ctx.cart];
  } else {
    const book = await resolveBook(ctx, args);
    if (book) targets = [book];
  }

  if (targets.length === 0) {
    return { ok: false, code: 'EMPTY_CART', message: 'There is no book to reserve.', cart: cartSummary(ctx.cart) };
  }

  const results = [];
  for (const book of targets) {
    try {
      const reservation = await placeReservation(
        { bookId: book.id, memberId: ctx.user.member_id, allowAvailable: true },
        ctx.user.id
      );
      results.push({
        ok: true,
        book: bookSummary(book),
        reservation_id: reservation.id,
        queue_position: reservation.queue_position,
        kind: reservation.kind,
        expires_at: reservation.expires_at,
        hold_hours: reservation.hold_hours
      });
      pushAction(ctx, {
        type: 'hold_placed',
        book,
        reservation: {
          id: reservation.id,
          bookId: book.id,
          queuePosition: reservation.queue_position,
          kind: reservation.kind,
          expiresAt: reservation.expires_at
        }
      });
      ctx.cart = ctx.cart.filter((item) => Number(item.id) !== Number(book.id));
    } catch (err) {
      results.push({
        ok: false,
        book: bookSummary(book),
        code: err.code || 'HOLD_FAILED',
        message: err.message
      });
    }
  }

  pushAction(ctx, { type: 'cart_updated', cart: ctx.cart });

  return {
    ok: results.some((result) => result.ok),
    results,
    placed: results.filter((result) => result.ok).length,
    cart: cartSummary(ctx.cart)
  };
}

async function cancelHold(ctx, args) {
  if (!requireMember(ctx)) {
    return { ok: false, code: 'AUTH_REQUIRED', message: 'The member must sign in first.' };
  }

  const reservations = (await listReservations({ memberId: ctx.user.member_id, status: 'pending' }))
    .filter((reservation) => reservation.member_id === ctx.user.member_id);

  let target = null;
  const id = parseInt(args.reservation_id, 10);
  if (Number.isInteger(id)) {
    target = reservations.find((reservation) => Number(reservation.id) === id);
  } else if (args.title) {
    const needle = normalizeTitle(args.title);
    target = reservations.find((reservation) =>
      normalizeTitle(reservation.book_title).includes(needle)
    );
  } else if (reservations.length === 1) {
    target = reservations[0];
  }

  if (!target) {
    if (reservations.length > 1) {
      return {
        ok: false,
        code: 'HOLD_AMBIGUOUS',
        holds: reservations.map((reservation) => ({
          id: reservation.id,
          title: reservation.book_title,
          queue_position: reservation.queue_position
        }))
      };
    }
    return { ok: false, code: 'HOLD_NOT_FOUND', holds: reservations };
  }

  await cancelReservation(target.id, ctx.user.id);
  pushAction(ctx, { type: 'hold_cancelled', reservationId: target.id, bookId: target.book_id });

  return {
    ok: true,
    cancelled: {
      reservation_id: target.id,
      book_id: target.book_id,
      title: target.book_title
    }
  };
}

async function getMyAccount(ctx) {
  if (!requireMember(ctx)) {
    return { ok: false, code: 'AUTH_REQUIRED', message: 'The member must sign in first.' };
  }

  const [loans, reservations, fines] = await Promise.all([
    getMemberLoans(ctx.user.member_id, 'active'),
    getMemberReservations(ctx.user.member_id),
    getMemberFines(ctx.user.member_id)
  ]);

  const pendingHolds = reservations.filter((reservation) => reservation.status === 'pending');
  const unpaidFines = fines.filter((fine) => fine.status === 'unpaid');
  const totalFines = unpaidFines.reduce((sum, fine) => sum + Number(fine.amount || 0), 0);

  return {
    ok: true,
    member_code: ctx.user.member_code,
    member_name: ctx.user.full_name,
    active_loans: loans.map((loan) => ({
      id: loan.id,
      title: loan.book_title,
      due_at: loan.due_at,
      days_left: Number(loan.days_left),
      renewal_count: loan.renewal_count,
      status: loan.status
    })),
    pending_holds: pendingHolds.map((reservation) => ({
      id: reservation.id,
      title: reservation.book_title,
      queue_position: reservation.queue_position,
      ready: Boolean(reservation.copy_id),
      placed_at: reservation.placed_at,
      expires_at: reservation.expires_at
    })),
    unpaid_fines: unpaidFines.map((fine) => ({
      id: fine.id,
      title: fine.book_title,
      amount: Number(fine.amount),
      currency: fine.currency,
      assessed_at: fine.assessed_at
    })),
    unpaid_fines_total: totalFines
  };
}

async function navigate(ctx, args) {
  const page = args.page || 'catalog';
  if (page === 'cart') {
    pushAction(ctx, { type: 'open_cart' });
    return { ok: true, page, action: 'open_cart' };
  }

  const path = PAGE_PATHS[page];
  if (!path) return { ok: false, code: 'INVALID_PAGE', allowed: Object.keys(PAGE_PATHS) };

  pushAction(ctx, { type: 'navigate', path });
  return { ok: true, page, path };
}

/* ═══════════════════════════════════════════════════════════
   Dispatcher
   ═══════════════════════════════════════════════════════════ */

export async function executeTool(name, args = {}, ctx) {
  switch (name) {
    case 'search_catalog':
      return searchCatalog(ctx, args);

    case 'get_book': {
      const book = await resolveBook(ctx, args);
      if (!book) return { ok: false, code: 'BOOK_NOT_FOUND' };
      registerResults(ctx, [book]);
      try {
        const details = await getBookById(book.id);
        return {
          ok: true,
          book: {
            ...bookSummary(book),
            description: book.description,
            copies: (details.copies || []).map((copy) => ({
              barcode: copy.barcode,
              status: copy.status,
              shelf_location: copy.shelf_location
            }))
          }
        };
      } catch {
        return { ok: true, book: bookSummary(book) };
      }
    }

    case 'get_policies': {
      const policies = await getPoliciesMap();
      const topic = ['renewal', 'fines', 'loans', 'holds'].includes(args.topic) ? args.topic : 'all';
      return { ok: true, policies, summary: formatPolicies(policies, ctx.locale, topic) };
    }

    case 'get_my_account':
      return getMyAccount(ctx);

    case 'get_cart':
      return { ok: true, cart: cartSummary(ctx.cart), count: ctx.cart.length };

    case 'add_to_cart':
      return addToCart(ctx, args);

    case 'remove_from_cart':
      return removeFromCart(ctx, args);

    case 'place_hold':
      return placeHold(ctx, args);

    case 'cancel_hold':
      return cancelHold(ctx, args);

    case 'navigate':
      return navigate(ctx, args);

    case 'open_book': {
      const resolved = await resolveBook(ctx, args);
      if (!resolved) return { ok: false, code: 'BOOK_NOT_FOUND' };
      let book = resolved;
      try {
        book = normalizeBook(await getBookById(resolved.id));
      } catch {
        return { ok: false, code: 'BOOK_NOT_FOUND' };
      }
      registerResults(ctx, [book]);
      pushAction(ctx, { type: 'open_book', book });
      return { ok: true, book: bookSummary(book) };
    }

    default:
      return { ok: false, code: 'UNKNOWN_TOOL', message: `Unknown tool: ${name}` };
  }
}

export { bookSummary, cartSummary, sameTitle, normalizeTitle };
