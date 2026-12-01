import {
  executeTool,
  getPoliciesMap,
  formatPolicies
} from './agent.tools.js';

/* ═══════════════════════════════════════════════════════════
   Bilingual copy
   ═══════════════════════════════════════════════════════════ */

const COPY = {
  ar: {
    greeting: 'مرحباً! أنا أمين المكتبة الذكي. أستطيع البحث في الفهرس، إضافة الكتب إلى سلة الاستعارة، حجزها، وعرض إعاراتك وغراماتك. ماذا تحتاج؟',
    thanks: 'على الرحب والسعة! هل تحتاج مساعدة أخرى في البحث أو سلة الاستعارة؟',
    help: 'أستطيع مساعدتك في:\n• البحث عن كتاب أو مؤلف في الفهرس\n• إضافة الكتب إلى سلة الاستعارة\n• حجز الكتب للاستلام أو الانضمام لقائمة الانتظار\n• عرض إعاراتك ومواعيد الاستحقاق وغراماتك\n• شرح سياسات الإعارة والتجديد',
    noResults: 'لم أجد كتباً مطابقة في الفهرس. جرّب كلمات أخرى مثل «ذكاء اصطناعي» أو «روايات تاريخية».',
    searchIntro: 'وجدت {n} عنواناً مطابقاً في الفهرس:',
    searchHint: 'يمكنك قول «أضف الأول إلى السلة» أو «احجز الأول» أو فتح أي عنوان للتفاصيل.',
    added: 'أضفت «{title}» إلى سلة الاستعارة. السلة الآن تحتوي على {n} كتاب.',
    alreadyInCart: '«{title}» موجود بالفعل في سلة الاستعارة.',
    bookNotFound: 'لم أتبيّن أي كتاب. اذكر العنوان أو ابحث أولاً ثم قل «أضف الأول».',
    cartEmpty: 'سلة الاستعارة فارغة. ابحث عن كتاب وأضفه أولاً.',
    cartList: 'سلة الاستعارة تحتوي على {n} كتاب:',
    cartLine: '• «{title}» — {availability}',
    availableNow: '{n} نسخ متاحة على {shelf}',
    waitlist: 'كل النسخ معارة (قائمة انتظار)',
    removed: 'أزلت «{title}» من سلة الاستعارة.',
    removedAll: 'أفرغت سلة الاستعارة بالكامل.',
    cleared: 'سلة الاستعارة فارغة بالفعل.',
    needAuth: 'هذه العملية تحتاج تسجيل الدخول بعضوية نشطة. سجّل الدخول ثم أعد المحاولة، وسأحتفظ بسلتك.',
    holdWhich: 'أي كتاب تريد حجزه؟ اذكر «الأول» أو العنوان، أو قل «احجز كل السلة».',
    holdPickup: 'تم حجز نسخة من «{title}» للاستلام خلال {hours} ساعة.',
    holdQueue: 'كل نسخ «{title}» معارة حالياً، وانضممت لقائمة الانتظار في المرتبة #{position}.',
    holdAlready: 'لديك حجز نشط بالفعل على «{title}».',
    holdFailed: 'تعذر حجز «{title}»: {message}',
    holdSummary: 'تم تنفيذ {ok} من {total} حجوزات.',
    holdNone: 'لم أتمكن من تنفيذ أي حجز. تحقق من تسجيل الدخول وحالة العضوية.',
    cancelled: 'ألغيت حجز «{title}».',
    cancelWhich: 'لديك أكثر من حجز نشط. أي حجز تريد إلغاءه؟ اذكر العنوان:',
    cancelNotFound: 'لم أجد حجزاً نشطاً مطابقاً. يمكنك عرض حجوزاتك من صفحة إعاراتي.',
    accountIntro: 'ملخص حسابك ({code}):',
    accountLoans: 'الإعارات النشطة ({n}):',
    loanLine: '• «{title}» — مستحق خلال {days} يوم ({due})',
    loanOverdue: '• «{title}» — متأخر ({due})',
    accountHolds: 'الحجوزات النشطة ({n}):',
    holdLine: '• «{title}» — المرتبة #{position}',
    holdReady: '• «{title}» — جاهز للاستلام',
    accountFines: 'غرامات غير مسددة: {amount} {currency}.',
    accountClean: 'لا توجد غرامات غير مسددة. حسابك سليم.',
    policyIntro: 'إليك السياسة المطلوبة:',
    navigate: 'سأنقلك الآن إلى {page}.',
    openCart: 'سأفتح لك سلة الاستعارة الآن.',
    openBook: 'سأفتح تفاصيل «{title}».',
    cancelledAction: 'تم إلغاء الحجز.',
    unknown: 'لم أفهم طلبك تماماً. أستطيع البحث عن الكتب، إضافتها للسلة، حجزها، أو عرض حسابك. جرّب: «ابحث عن كتب الذكاء الاصطناعي».',
    pageCatalog: 'فهرس الكتب',
    pageMyLoans: 'صفحة إعاراتي',
    pageLogin: 'صفحة تسجيل الدخول',
    pageLibrarian: 'لوحة أمين المكتبة',
    pageAdmin: 'لوحة الإدارة'
  },
  en: {
    greeting: 'Hello! I am the AI librarian. I can search the catalog, add books to your borrowing cart, place holds, and check your loans and fines. What do you need?',
    thanks: "You're welcome! Anything else I can help with in the catalog or your borrowing cart?",
    help: 'I can help you:\n• Search the catalog by title or author\n• Add books to your borrowing cart\n• Place pickup holds or join wait queues\n• Check your loans, due dates, and fines\n• Explain loan and renewal policies',
    noResults: 'I found no matching books. Try other keywords such as "artificial intelligence" or "historical novels".',
    searchIntro: 'I found {n} matching titles in the catalog:',
    searchHint: 'Say "add the first one to the cart", "hold the first one", or open any title for details.',
    added: 'Added "{title}" to your borrowing cart. The cart now has {n} book(s).',
    alreadyInCart: '"{title}" is already in your borrowing cart.',
    bookNotFound: 'I could not identify a book. Name a title, or search first and then say "add the first one".',
    cartEmpty: 'Your borrowing cart is empty. Search for a book and add it first.',
    cartList: 'Your borrowing cart has {n} book(s):',
    cartLine: '• "{title}" — {availability}',
    availableNow: '{n} copies available at {shelf}',
    waitlist: 'all copies checked out (wait queue)',
    removed: 'Removed "{title}" from your borrowing cart.',
    removedAll: 'Emptied your borrowing cart.',
    cleared: 'Your borrowing cart is already empty.',
    needAuth: 'This action needs a signed-in active membership. Sign in and try again — I will keep your cart.',
    holdWhich: 'Which book should I hold? Say "the first one", name the title, or say "hold the whole cart".',
    holdPickup: 'Reserved a copy of "{title}" for pickup within {hours} hours.',
    holdQueue: 'All copies of "{title}" are checked out, so you joined the wait queue at position #{position}.',
    holdAlready: 'You already have an active hold on "{title}".',
    holdFailed: 'Could not reserve "{title}": {message}',
    holdSummary: 'Placed {ok} of {total} holds.',
    holdNone: 'I could not place any hold. Please check your sign-in and membership status.',
    cancelled: 'Cancelled your hold on "{title}".',
    cancelWhich: 'You have more than one active hold. Which one should I cancel? Name the title:',
    cancelNotFound: 'I found no matching active hold. You can review your holds on the My Loans page.',
    accountIntro: 'Your account summary ({code}):',
    accountLoans: 'Active loans ({n}):',
    loanLine: '• "{title}" — due in {days} day(s) ({due})',
    loanOverdue: '• "{title}" — overdue ({due})',
    accountHolds: 'Active holds ({n}):',
    holdLine: '• "{title}" — queue position #{position}',
    holdReady: '• "{title}" — ready for pickup',
    accountFines: 'Unpaid fines: {amount} {currency}.',
    accountClean: 'No unpaid fines. Your account is in good standing.',
    policyIntro: 'Here is the policy you asked about:',
    navigate: 'Taking you to {page} now.',
    openCart: 'Opening your borrowing cart now.',
    openBook: 'Opening the details for "{title}".',
    cancelledAction: 'The hold was cancelled.',
    unknown: 'I did not quite understand. I can search for books, add them to the cart, place holds, or check your account. Try: "search for artificial intelligence books".',
    pageCatalog: 'the catalog',
    pageMyLoans: 'My Loans',
    pageLogin: 'the sign-in page',
    pageLibrarian: 'the librarian dashboard',
    pageAdmin: 'the admin dashboard'
  }
};

function message(locale, key, vars = {}) {
  const table = COPY[locale] || COPY.ar;
  let text = table[key] || COPY.ar[key] || key;
  for (const [name, value] of Object.entries(vars)) {
    text = text.split(`{${name}}`).join(String(value));
  }
  return text;
}

/* ═══════════════════════════════════════════════════════════
   Text analysis helpers
   ═══════════════════════════════════════════════════════════ */

const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

function normalize(input) {
  return String(input || '')
    .toLowerCase()
    .replace(AR_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(text, words) {
  return words.some((word) => {
    const needle = String(word || '').trim();
    if (!needle) return false;

    // Short Latin tokens ("hi", "ai", "add") need word boundaries so they do
    // not match inside "history", "said", or "address".
    if (/^[a-z]{1,4}$/.test(needle)) {
      return new RegExp(`(^|\\s)${needle}(\\s|$)`).test(text);
    }
    return text.includes(needle);
  });
}

const WORDS = {
  cart: ['سله', 'السله', 'سلة', 'عربه تسوق', 'cart', 'basket'],
  add: ['اضف', 'ضيف', 'ضع ', 'اضافه', 'add ', 'put ', 'append'],
  remove: ['احذف', 'ازل', 'شيل', 'اخرج', 'remove', 'delete', 'take out'],
  clear: ['افرغ', 'فرغ السله', 'امسح السله', 'تفريغ السله', 'empty cart', 'clear cart', 'clear the cart'],
  show: ['اعرض', 'اظهر', 'شوف', 'ماذا في', 'ما في', 'show', 'list', 'view', 'what is in', 'what s in'],
  hold: ['احجز', 'حجز', 'استعير', 'استعاره', 'hold', 'reserve', 'checkout', 'borrow', 'place a hold'],
  cancel: ['الغي', 'الغاء', 'الغيت', 'الغت', 'الغ ', 'cancel'],
  account: ['اعاراتي', 'حجوزاتي', 'غراماتي', 'استحقاق', 'حسابي', 'my loans', 'my holds', 'my fines', 'my account', 'due date', 'due dates'],
  policy: ['سياسه', 'سياسة', 'تجديد', 'اجدد', 'جدد', 'غرامه', 'مده الاعاره', 'كم يوم', 'شروط', 'policy', 'renew', 'renewing', 'fine', 'rules', 'how long', 'loan period', 'hold period'],
  navigate: ['افتح', 'اذهب', 'انتقل', 'خذني', 'open ', 'go to', 'take me', 'navigate'],
  greeting: ['مرحبا', 'اهلا', 'السلام عليكم', 'صباح الخير', 'مساء الخير', 'hi', 'hello', 'hey', 'good morning', 'good evening'],
  help: ['مساعده', 'ساعدني', 'help', 'what can you do', 'ماذا تستطيع', 'شو بتعرف'],
  thanks: ['شكرا', 'شكراً', 'مشكور', 'thanks', 'thank you', 'thx']
};

const CATEGORY_HINTS = [
  { words: ['ذكاء', 'اصطناعي', 'تكنولوجيا', 'حاسب', 'برمجه', 'خوارزميات', 'ai', 'artificial', 'technology', 'programming', 'computer', 'algorithms'], category: 'ذكاء اصطناعي وتكنولوجيا' },
  { words: ['غموض', 'بوليسي', 'جريمه', 'تحقيق', 'mystery', 'crime', 'detective'], category: 'غموض وبوليسي' },
  // Novels before history so "historical novels" resolves to fiction.
  { words: ['روايه', 'روايات', 'ادب', 'novel', 'literature', 'fiction'], category: 'روايات وأدب' },
  { words: ['تاريخ', 'فلسفه', 'حضاره', 'history', 'philosophy'], category: 'تاريخ وفلسفة' },
  { words: ['تطوير الذات', 'عادات', 'انتاجيه', 'self help', 'habits', 'productivity'], category: 'إدارة وتطوير الذات' }
];

function detectCategory(normalized) {
  for (const hint of CATEGORY_HINTS) {
    if (hint.words.some((word) => normalized.includes(word))) return hint.category;
  }
  return '';
}

const SEARCH_STOPWORDS = new Set([
  'ابحث', 'ابحثي', 'بحث', 'عن', 'لي', 'لى', 'من', 'على', 'المكتبه', 'المكتبة',
  'هل', 'لديكم', 'يوجد', 'عندكم', 'اريد', 'أريد', 'احتاج', 'أحتاج', 'ممكن', 'اعرض',
  'اقترح', 'رشح', 'كتاب', 'كتب', 'شيئا', 'شيء', 'الكتاب', 'هذا', 'هذه',
  'متاح', 'متاحه', 'متاحة', 'متوفر', 'الان', 'الآن', 'الرف', 'رف',
  'احجز', 'احجزلي', 'حجز', 'استعير', 'استعاره', 'hold', 'reserve', 'checkout', 'reservation',
  'search', 'find', 'show', 'me', 'i', 'want', 'need', 'a', 'an', 'the', 'book',
  'books', 'about', 'please', 'looking', 'for', 'do', 'you', 'have', 'recommend',
  'suggest', 'available', 'now', 'on', 'shelf', 'some', 'any',
  'مرحبا', 'اهلا', 'السلام', 'عليكم', 'hi', 'hello', 'hey', 'help', 'ساعدني', 'مساعده'
].map((word) => normalize(word)));

const ADD_STOPWORDS = new Set([
  'اضف', 'ضيف', 'ضع', 'اضافه', 'اضفها', 'add', 'put', 'append',
  'سله', 'السله', 'عربه', 'تسوق', 'cart', 'basket', 'bag',
  'كتاب', 'كتب', 'book', 'books', 'هذا', 'هذه', 'the', 'a', 'an',
  'الى', 'إلى', 'على', 'to', 'into', 'please', 'my', 'لي', 'لى',
  'اريد', 'أريد', 'ابحث', 'ارغب', 'want', 'need', 'i', 'search'
].map((word) => normalize(word)));

const REMOVE_STOPWORDS = new Set([
  'احذف', 'ازل', 'شيل', 'اخرج', 'remove', 'delete', 'take', 'out',
  'سله', 'السله', 'عربه', 'تسوق', 'cart', 'basket', 'bag',
  'كتاب', 'كتب', 'book', 'books', 'من', 'from', 'the', 'a', 'an',
  'please', 'my', 'لي', 'لى'
].map((word) => normalize(word)));

function cleanToken(token) {
  return String(token || '')
    .replace(/[،؟!.,;:()"'«»{}]/g, '')
    .trim();
}

/** Preserve the user's original Arabic spelling (ة، أ، …) while removing intent filler. */
function extractSearchQuery(raw) {
  const tokens = String(raw || '')
    .split(/\s+/)
    .map(cleanToken)
    .filter(Boolean);

  const kept = tokens.filter((token) => !SEARCH_STOPWORDS.has(normalize(token)));
  const query = kept.join(' ').trim();
  return query || raw.trim();
}

function pickIndex(normalized) {
  if (/(^|\s)(اول|الاول|first|1)(\s|$)/.test(normalized)) return 0;
  if (/(^|\s)(ثاني|الثاني|second|2)(\s|$)/.test(normalized)) return 1;
  if (/(^|\s)(ثالث|الثالث|third|3)(\s|$)/.test(normalized)) return 2;
  if (/(^|\s)(رابع|الرابع|fourth|4)(\s|$)/.test(normalized)) return 3;
  if (/(اخير|الاخير|last)(\s|$)/.test(normalized)) return -1;

  const numeric = normalized.match(/(?:^|\s)(\d{1,2})(?:\s|$)/);
  if (numeric) return Math.max(0, parseInt(numeric[1], 10) - 1);

  return null;
}

function availabilityLine(locale, book) {
  return book.available > 0
    ? message(locale, 'availableNow', { n: book.available, shelf: book.shelf })
    : message(locale, 'waitlist');
}

function suggestionsFor(locale, ctx) {
  if (ctx.cart.length > 0) {
    return locale === 'ar'
      ? ['احجز كل السلة', 'اعرض السلة', 'أفرغ السلة', 'ما هي سياسة الاستعارة؟']
      : ['Hold the whole cart', 'Show my cart', 'Empty the cart', 'What is the loan policy?'];
  }
  if (ctx.lastResults?.length > 0) {
    return locale === 'ar'
      ? ['أضف الأول إلى السلة', 'احجز الأول', 'اعرض الأول', 'ابحث عن شيء آخر']
      : ['Add the first one to the cart', 'Hold the first one', 'Show the first book', 'Search for something else'];
  }
  return locale === 'ar'
    ? ['ابحث عن كتب الذكاء الاصطناعي', 'اعرض سلة الاستعارة', 'إعاراتي وحجوزاتي', 'ما هي سياسة التجديد؟']
    : ['Search for AI books', 'Show my borrowing cart', 'My loans and holds', 'What is the renewal policy?'];
}

function listBooksText(locale, books) {
  return books
    .slice(0, 4)
    .map((book, index) => `${index + 1}. «${book.title}» — ${book.author || '—'} — ${availabilityLine(locale, book)}`)
    .join('\n');
}

/* ═══════════════════════════════════════════════════════════
   Local deterministic agent
   ═══════════════════════════════════════════════════════════ */

export async function runLocalAgent({ message: userMessage, locale = 'ar', ctx }) {
  const raw = String(userMessage || '').trim();
  const text = normalize(raw);
  const isCart = hasAny(text, WORDS.cart);
  const isAdd = hasAny(text, WORDS.add);
  const isShow = hasAny(text, WORDS.show);
  const isRemove = hasAny(text, WORDS.remove);
  const isClear = hasAny(text, WORDS.clear);
  const isHold = hasAny(text, WORDS.hold);
  const isCancel = hasAny(text, WORDS.cancel);
  const isAccount = hasAny(text, WORDS.account);
  const isPolicy = hasAny(text, WORDS.policy);
  const isNav = hasAny(text, WORDS.navigate);
  const isGreeting = hasAny(text, WORDS.greeting);
  const isHelp = hasAny(text, WORDS.help);

  // 1. Clear cart
  if (isClear || (isCart && isRemove && hasAny(text, ['كل', 'الكل', 'all', 'everything']))) {
    if (ctx.cart.length === 0) {
      return { reply: message(locale, 'cleared'), suggestions: suggestionsFor(locale, ctx) };
    }
    const result = await executeTool('remove_from_cart', { all: true }, ctx);
    const reply = result.removed > 0
      ? message(locale, 'removedAll')
      : message(locale, 'cleared');
    return { reply, suggestions: suggestionsFor(locale, ctx) };
  }

  // 2. Show cart
  if (isCart && (isShow || isHelp || text === 'السله' || text === 'cart' || text === 'basket') && !isAdd) {
    if (ctx.cart.length === 0) {
      return { reply: message(locale, 'cartEmpty'), suggestions: suggestionsFor(locale, ctx) };
    }
    const lines = ctx.cart
      .map((book) => message(locale, 'cartLine', { title: book.title, availability: availabilityLine(locale, book) }))
      .join('\n');
    return {
      reply: `${message(locale, 'cartList', { n: ctx.cart.length })}\n${lines}`,
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 3. Policies (checked before hold so "hold policy" is not treated as a hold;
  //    account phrases such as "my fines" keep their account intent).
  if (isPolicy && !isAccount) {
    const policies = await getPoliciesMap();
    let topic = 'all';
    if (hasAny(text, ['تجديد', 'renew'])) topic = 'renewal';
    else if (hasAny(text, ['غرامه', 'تاخير', 'fine', 'overdue'])) topic = 'fines';
    else if (hasAny(text, ['حجز', 'hold', 'استلام', 'pickup'])) topic = 'holds';
    else if (hasAny(text, ['اعاره', 'loan', 'مده', 'how long'])) topic = 'loans';

    return {
      reply: `${message(locale, 'policyIntro')}\n${formatPolicies(policies, locale, topic)}`,
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 4. Cancel a hold
  if (isCancel && (isHold || isCart || hasAny(text, ['حجوزات', 'hold', 'reservation']))) {
    if (!ctx.user?.member_id) {
      await executeTool('place_hold', {}, ctx); // ensures the requires_auth action
      return { reply: message(locale, 'needAuth'), suggestions: suggestionsFor(locale, ctx) };
    }
    // Extract the book title from "cancel the hold on <title>" style requests.
    let remainder = text;
    for (const phrase of ['من فضلك', 'لو سمحت', 'please', 'رجاء']) {
      remainder = remainder.split(phrase).join(' ');
    }
    for (const word of WORDS.cancel) {
      remainder = remainder.split(word).join(' ');
    }

    const stopWords = new Set([
      'حجز', 'الحجز', 'حجوزات', 'حجوزاتي', 'hold', 'holds', 'reservation',
      'my', 'on', 'the', 'a', 'an', 'ال', 'please'
    ]);
    const title = remainder
      .split(/\s+/)
      .filter((word) => word && !stopWords.has(word))
      .join(' ')
      .trim();

    const result = await executeTool('cancel_hold', title.length > 1 ? { title } : {}, ctx);

    if (!result.ok) {
      if (result.code === 'HOLD_AMBIGUOUS') {
        const lines = result.holds
          .map((hold) => `• «${hold.title}» — #${hold.queue_position}`)
          .join('\n');
        return {
          reply: `${message(locale, 'cancelWhich')}\n${lines}`,
          suggestions: suggestionsFor(locale, ctx)
        };
      }
      return { reply: message(locale, 'cancelNotFound'), suggestions: suggestionsFor(locale, ctx) };
    }
    return {
      reply: message(locale, 'cancelled', { title: result.cancelled.title }),
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 4. Place a hold / checkout
  if (isHold) {
    if (!ctx.user?.member_id) {
      await executeTool('place_hold', {}, ctx);
      return { reply: message(locale, 'needAuth'), suggestions: suggestionsFor(locale, ctx) };
    }

    const wantsAll = hasAny(text, ['كل السله', 'السله كلها', 'كل الحجوزات', 'whole cart', 'all from cart', 'everything', 'كل الكتب']);

    if (wantsAll && ctx.cart.length === 0) {
      return { reply: message(locale, 'cartEmpty'), suggestions: suggestionsFor(locale, ctx) };
    }

    let target = null;

    if (!wantsAll) {
      const index = pickIndex(text);
      if (index !== null) {
        const source = isCart && ctx.cart.length > 0
          ? ctx.cart
          : ctx.lastResults?.length > 0
            ? ctx.lastResults
            : ctx.cart;
        if (source.length > 0) {
          target = index === -1 ? source[source.length - 1] : source[index];
        }
      }
      if (!target && ctx.cart.length === 1) target = ctx.cart[0];
      if (!target && ctx.lastResults?.length === 1) target = ctx.lastResults[0];
      if (!target && !isCart) {
        const query = extractSearchQuery(raw);
        if (query && !['احجز', 'حجز', 'hold', 'reserve', 'reserve a book'].includes(query)) {
          const search = await executeTool('search_catalog', { query, limit: 3 }, ctx);
          if (search.books?.length === 1) target = ctx.lastResults[0];
        }
      }
    }

    if (!wantsAll && !target) {
      if (ctx.cart.length > 1) {
        return {
          reply: message(locale, 'holdWhich'),
          suggestions: suggestionsFor(locale, ctx),
          matchedBooks: ctx.cart
        };
      }
      if (ctx.lastResults.length > 1) {
        return {
          reply: message(locale, 'holdWhich'),
          suggestions: suggestionsFor(locale, ctx),
          matchedBooks: ctx.lastResults
        };
      }
      return {
        reply: message(locale, 'cartEmpty'),
        suggestions: suggestionsFor(locale, ctx)
      };
    }

    const result = await executeTool(
      'place_hold',
      wantsAll ? { all_from_cart: true } : { book_id: target?.id },
      ctx
    );

    if (!result.ok && result.code === 'AUTH_REQUIRED') {
      return { reply: message(locale, 'needAuth'), suggestions: suggestionsFor(locale, ctx) };
    }
    if (!result.ok && (!result.results || result.results.length === 0)) {
      return { reply: message(locale, 'bookNotFound'), suggestions: suggestionsFor(locale, ctx), matchedBooks: ctx.lastResults };
    }

    const lines = [];
    for (const item of result.results || []) {
      if (item.ok) {
        lines.push(
          item.kind === 'pickup'
            ? message(locale, 'holdPickup', { title: item.book.title, hours: item.hold_hours || 48 })
            : message(locale, 'holdQueue', { title: item.book.title, position: item.queue_position })
        );
      } else if (item.code === 'DUPLICATE_RESERVATION') {
        lines.push(message(locale, 'holdAlready', { title: item.book.title }));
      } else {
        lines.push(message(locale, 'holdFailed', { title: item.book.title, message: item.message }));
      }
    }

    if (lines.length === 0) lines.push(message(locale, 'holdNone'));

    return {
      reply: lines.join('\n'),
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 5. Add to cart (a bare cart mention only counts when no other action verb is present)
  if (isAdd || (isCart && !isShow && !isHold && !isNav && !isRemove && !isClear && !isCancel && !isAccount && !isPolicy && !isHelp && !isGreeting)) {
    const index = pickIndex(text);
    let book = null;

    if (index !== null && ctx.lastResults?.length > 0) {
      book = index === -1 ? ctx.lastResults[ctx.lastResults.length - 1] : ctx.lastResults[index];
    }

    if (!book) {
      // Whatever remains after removing add/cart filler is the requested title.
      const remainder = raw
        .split(/\s+/)
        .map(cleanToken)
        .filter((token) => token && !ADD_STOPWORDS.has(normalize(token)))
        .join(' ')
        .trim();

      if (remainder.length > 1) {
        book = ctx.lastResults?.find((item) => {
          if (!item.title) return false;
          const normalizedTitle = normalize(item.title);
          const normalizedQuery = normalize(remainder);
          return normalizedTitle.includes(normalizedQuery) || normalizedQuery.includes(normalizedTitle);
        });
        if (!book) {
          const search = await executeTool('search_catalog', { query: remainder, limit: 3 }, ctx);
          if (search.books?.length > 0) book = ctx.lastResults[0];
        }
      }
    }

    if (!book && ctx.cart.length === 0 && ctx.lastResults?.length === 1) {
      book = ctx.lastResults[0];
    }

    if (!book) {
      return {
        reply: message(locale, 'bookNotFound'),
        suggestions: suggestionsFor(locale, ctx),
        matchedBooks: ctx.lastResults
      };
    }

    const result = await executeTool('add_to_cart', { book_id: book.id }, ctx);
    if (!result.ok) {
      return { reply: message(locale, 'bookNotFound'), suggestions: suggestionsFor(locale, ctx) };
    }

    return {
      reply: result.already_in_cart
        ? message(locale, 'alreadyInCart', { title: book.title })
        : message(locale, 'added', { title: book.title, n: ctx.cart.length }),
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 6. Remove from cart
  if (isRemove && isCart) {
    if (ctx.cart.length === 0) {
      return { reply: message(locale, 'cartEmpty'), suggestions: suggestionsFor(locale, ctx) };
    }

    let target = null;
    const index = pickIndex(text);
    if (index !== null) {
      target = index === -1 ? ctx.cart[ctx.cart.length - 1] : ctx.cart[index];
    }
    if (!target) {
      const remainder = raw
        .split(/\s+/)
        .map(cleanToken)
        .filter((token) => token && !REMOVE_STOPWORDS.has(normalize(token)))
        .join(' ')
        .trim();

      if (remainder.length > 1) {
        const normalizedQuery = normalize(remainder);
        target = ctx.cart.find((item) => {
          const normalizedTitle = normalize(item.title);
          return normalizedTitle.includes(normalizedQuery) || normalizedQuery.includes(normalizedTitle);
        });
      }
    }
    if (!target && ctx.cart.length === 1) target = ctx.cart[0];

    if (!target) {
      return { reply: message(locale, 'bookNotFound'), suggestions: suggestionsFor(locale, ctx) };
    }

    await executeTool('remove_from_cart', { book_id: target.id }, ctx);
    return {
      reply: message(locale, 'removed', { title: target.title }),
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 7. Navigation
  if (isNav) {
    if (isCart) {
      await executeTool('navigate', { page: 'cart' }, ctx);
      return { reply: message(locale, 'openCart'), suggestions: suggestionsFor(locale, ctx) };
    }
    if (hasAny(text, ['اعاراتي', 'حجوزاتي', 'my loans', 'my holds'])) {
      await executeTool('navigate', { page: 'my_loans' }, ctx);
      return { reply: message(locale, 'navigate', { page: message(locale, 'pageMyLoans') }), suggestions: suggestionsFor(locale, ctx) };
    }
    if (hasAny(text, ['تسجيل الدخول', 'login', 'sign in'])) {
      await executeTool('navigate', { page: 'login' }, ctx);
      return { reply: message(locale, 'navigate', { page: message(locale, 'pageLogin') }), suggestions: suggestionsFor(locale, ctx) };
    }
    if (hasAny(text, ['لوحه امين', 'librarian'])) {
      await executeTool('navigate', { page: 'librarian' }, ctx);
      return { reply: message(locale, 'navigate', { page: message(locale, 'pageLibrarian') }), suggestions: suggestionsFor(locale, ctx) };
    }
    if (hasAny(text, ['لوحه الاداره', 'admin'])) {
      await executeTool('navigate', { page: 'admin' }, ctx);
      return { reply: message(locale, 'navigate', { page: message(locale, 'pageAdmin') }), suggestions: suggestionsFor(locale, ctx) };
    }
    if (hasAny(text, ['الفهرس', 'الكتب', 'catalog', 'books'])) {
      await executeTool('navigate', { page: 'catalog' }, ctx);
      return { reply: message(locale, 'navigate', { page: message(locale, 'pageCatalog') }), suggestions: suggestionsFor(locale, ctx) };
    }
  }

  // Open a specific catalog result ("show the first one", "open book details")
  if ((isNav || isShow) && ctx.lastResults?.length > 0) {
    const index = pickIndex(text);
    const wantsDetails = hasAny(text, ['تفاصيل', 'details', 'الكتاب', 'the book']);
    if (index !== null || wantsDetails) {
      const target = index === null
        ? ctx.lastResults[0]
        : index === -1
          ? ctx.lastResults[ctx.lastResults.length - 1]
          : ctx.lastResults[index];
      if (target) {
        await executeTool('open_book', { book_id: target.id }, ctx);
        return { reply: message(locale, 'openBook', { title: target.title }), suggestions: suggestionsFor(locale, ctx) };
      }
    }
  }

  // 8. Personal account
  if (isAccount) {
    if (!ctx.user?.member_id) {
      await executeTool('get_my_account', {}, ctx);
      return { reply: message(locale, 'needAuth'), suggestions: suggestionsFor(locale, ctx) };
    }

    const account = await executeTool('get_my_account', {}, ctx);
    if (!account.ok) {
      return { reply: message(locale, 'needAuth'), suggestions: suggestionsFor(locale, ctx) };
    }

    const lines = [message(locale, 'accountIntro', { code: account.member_code })];

    if (account.active_loans.length > 0) {
      lines.push(message(locale, 'accountLoans', { n: account.active_loans.length }));
      for (const loan of account.active_loans) {
        lines.push(
          Number(loan.days_left) < 0
            ? message(locale, 'loanOverdue', { title: loan.title, due: String(loan.due_at).slice(0, 10) })
            : message(locale, 'loanLine', {
                title: loan.title,
                days: loan.days_left,
                due: String(loan.due_at).slice(0, 10)
              })
        );
      }
    }

    if (account.pending_holds.length > 0) {
      lines.push(message(locale, 'accountHolds', { n: account.pending_holds.length }));
      for (const hold of account.pending_holds) {
        lines.push(hold.ready
          ? message(locale, 'holdReady', { title: hold.title })
          : message(locale, 'holdLine', { title: hold.title, position: hold.queue_position }));
      }
    }

    if (account.unpaid_fines_total > 0) {
      lines.push(message(locale, 'accountFines', {
        amount: account.unpaid_fines_total.toFixed(2),
        currency: account.unpaid_fines[0]?.currency || 'EGP'
      }));
    } else {
      lines.push(message(locale, 'accountClean'));
    }

    return { reply: lines.join('\n'), suggestions: suggestionsFor(locale, ctx) };
  }

  // 9. Greetings / help (only when they are not attached to a real request)
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (hasAny(text, WORDS.thanks) && wordCount <= 4) {
    return { reply: message(locale, 'thanks'), suggestions: suggestionsFor(locale, ctx) };
  }
  if (isHelp && wordCount <= 4 && !isAccount && !isPolicy && !isCart) {
    return { reply: message(locale, 'help'), suggestions: suggestionsFor(locale, ctx) };
  }
  if (isGreeting && wordCount <= 2 && !isAccount && !isPolicy) {
    return { reply: message(locale, 'greeting'), suggestions: suggestionsFor(locale, ctx) };
  }

  // 11. Catalog search (default for any substantive query)
  if (text.split(/\s+/).length >= 1 && !isHold && !isAdd) {
    const category = detectCategory(text);
    const query = extractSearchQuery(raw);
    const availability = hasAny(text, ['متاح', 'available', 'on shelf']) ? 'available' : 'any';
    const result = await executeTool('search_catalog', { query, category, availability, limit: 6 }, ctx);

    if (!result.books || result.books.length === 0) {
      return {
        reply: message(locale, 'noResults'),
        suggestions: suggestionsFor(locale, ctx)
      };
    }

    return {
      reply: `${message(locale, 'searchIntro', { n: result.books.length })}\n${listBooksText(locale, ctx.lastResults)}\n${message(locale, 'searchHint')}`,
      suggestions: suggestionsFor(locale, ctx)
    };
  }

  // 12. Fallback
  return { reply: message(locale, 'unknown'), suggestions: suggestionsFor(locale, ctx) };
}
