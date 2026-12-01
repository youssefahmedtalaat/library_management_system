USE library_lms_db;

-- 1. Circulation & System Policies
INSERT INTO policies (policy_key, policy_value, description) VALUES
  ('max_borrow_limit', '3', 'Maximum books a member can borrow at once'),
  ('default_loan_days', '14', 'Standard loan duration in days'),
  ('max_renewals', '2', 'Maximum allowable renewals per loan'),
  ('fine_per_day', '5.00', 'Daily fine rate in Egyptian Pounds (EGP) for overdue items'),
  ('reservation_expiry_hours', '48', 'Hours reserved item is held once made available'),
  ('allow_self_renewal', 'true', 'Allow members to renew loans online'),
  ('enable_ai_librarian', 'true', 'Enable AI Discovery Assistant')
ON DUPLICATE KEY UPDATE policy_value = VALUES(policy_value);

-- 2. Initial Users (passwords hashed with bcrypt: admin123, librarian123, member123)
INSERT INTO users (id, full_name, email, password_hash, role, status) VALUES
  (1, 'د. هشام القاسمي', 'admin@library.sa', '$2a$10$81piwWmFU3sOX8bcB/6Aj.FuX4Wlw7tVT8ST84RTLbl5B5rAA1c9e', 'admin', 'active'),
  (2, 'سليمان العبدلي', 'sulaiman@library.sa', '$2a$10$.17Yf2jLeyoDIIfCGKUEYeUDiy1uzZQbdsL9.dfdec16BN/KbnZly', 'librarian', 'active'),
  (3, 'مها الشريف', 'maha@library.sa', '$2a$10$.17Yf2jLeyoDIIfCGKUEYeUDiy1uzZQbdsL9.dfdec16BN/KbnZly', 'librarian', 'active'),
  (4, 'أحمد محمود التميمي', 'ahmed@library.sa', '$2a$10$GIYWcN/sz1.RtlKp3bb5K.Tm6EPYRIdmDHFuIhVmUNe4iGf9gBSOy', 'member', 'active'),
  (5, 'سارة خالد المنصور', 'sara@library.sa', '$2a$10$GIYWcN/sz1.RtlKp3bb5K.Tm6EPYRIdmDHFuIhVmUNe4iGf9gBSOy', 'member', 'active'),
  (6, 'عمر ياسين الكردي', 'omar@library.sa', '$2a$10$GIYWcN/sz1.RtlKp3bb5K.Tm6EPYRIdmDHFuIhVmUNe4iGf9gBSOy', 'member', 'active'),
  (7, 'فاطمة ناصر الزهراني', 'fatimah@library.sa', '$2a$10$GIYWcN/sz1.RtlKp3bb5K.Tm6EPYRIdmDHFuIhVmUNe4iGf9gBSOy', 'member', 'suspended')
ON DUPLICATE KEY UPDATE full_name = VALUES(full_name);

-- 3. Member Profiles
INSERT INTO members (id, user_id, member_code, phone, membership_status, max_allowed_loans) VALUES
  (1, 4, 'MEM-2026-0042', '+966 50 123 4567', 'active', 3),
  (2, 5, 'MEM-2026-0089', '+966 55 987 6543', 'active', 3),
  (3, 6, 'MEM-2026-0115', '+966 54 321 0000', 'active', 3),
  (4, 7, 'MEM-2026-0158', '+966 56 444 3322', 'suspended', 3)
ON DUPLICATE KEY UPDATE member_code = VALUES(member_code);

-- 4. Categories / Catalogs (6 curated library catalogs with icons & slugs)
INSERT INTO categories (id, name, name_en, slug, description, description_en, icon, sort_order, is_visible) VALUES
  (1, 'تاريخ وفلسفة', 'History & Philosophy', 'history-philosophy', 'كتب التاريخ، الفلسفة، وحركات النهضة والعمران', 'World history, philosophy, sociology, and civilization studies', 'Compass', 1, 1),
  (2, 'ذكاء اصطناعي وتكنولوجيا', 'AI & Technology', 'ai-technology', 'علوم الحاسب، النظم الموزعة، وهندسة البرمجيات', 'Computer science, artificial intelligence, and software engineering', 'Cpu', 2, 1),
  (3, 'روايات وأدب', 'Fiction & Literature', 'fiction-literature', 'الأدب العربي والعالمي والروايات الخالدة', 'Acclaimed Arabic and world literary fiction and timeless novels', 'BookOpen', 3, 1),
  (4, 'غموض وبوليسي', 'Mystery & Crime', 'mystery-crime', 'روايات التحقيق والجرائم والذكاء الاستنتاجي', 'Classic detective fiction, locked-room puzzles, and thrillers', 'Search', 4, 1),
  (5, 'إدارة وتطوير الذات', 'Self-Development', 'self-development', 'الإنتاجية، العادات الإيجابية، وعلم النفس العملي', 'Behavioral science, habits, leadership, and personal mastery', 'Lightbulb', 5, 1),
  (6, 'علوم ومراجع أكاديمية', 'Academic & Science', 'academic-science', 'المراجع الجامعية والأبحاث العلمية الرصينة', 'Foundational university textbooks, algorithms, and research references', 'GraduationCap', 6, 1)
ON DUPLICATE KEY UPDATE
  name_en = COALESCE(categories.name_en, VALUES(name_en)),
  slug = COALESCE(categories.slug, VALUES(slug)),
  description_en = COALESCE(categories.description_en, VALUES(description_en)),
  icon = VALUES(icon),
  sort_order = VALUES(sort_order);

-- 5. Authors (Bilingual)
INSERT INTO authors (id, name, name_en) VALUES
  (1, 'عبد الرحمن بن خلدون', 'Ibn Khaldun'),
  (2, 'ستيوارت راسل وبيتر نورفيغ', 'Stuart Russell & Peter Norvig'),
  (3, 'رضوى عاشور', 'Radwa Ashour'),
  (4, 'روبرت مارتن (Uncle Bob)', 'Robert C. Martin'),
  (5, 'غاستون ليرو', 'Gaston Leroux'),
  (6, 'جيمس كلير', 'James Clear'),
  (7, 'غسان كنفاني', 'Ghassan Kanafani'),
  (8, 'توماس كورمن وتشارلز ليسرسون', 'Thomas H. Cormen & Charles E. Leiserson')
ON DUPLICATE KEY UPDATE
  name_en = COALESCE(authors.name_en, VALUES(name_en));

-- 6. Books (Bilingual)
INSERT INTO books (id, isbn, title, title_en, publication_year, language, language_en, description, description_en, cover_url, rating, status, is_visible) VALUES
  (1, '978-977-09-1234-5', 'مقدمة ابن خلدون: ديوان المبتدأ والخبر', 'The Muqaddimah: An Introduction to History', 2021, 'العربية', 'Arabic', 'المصنف التأسيسي في علم الاجتماع وفلسفة التاريخ والعمران البشري، يتناول طبائع العمران والدول وأسباب صعود وسقوط الحضارات.', 'The foundational treatise in sociology, historiography, and civilization dynamics, examining human culture and the rise and fall of empires.', '/images/books/muqaddimah.jpg', 4.90, 'active', 1),
  (2, '978-013-468-599-1', 'الذكاء الاصطناعي: مقاربة حديثة', 'Artificial Intelligence: A Modern Approach', 2023, 'العربية / الإنجليزية', 'Arabic / English', 'المرجع الجامعي الأوسع انتشاراً عالمياً لتدريس الذكاء الاصطناعي، يغطي الوكلاء الأذكياء، وتعلم الآلة، والشبكات العصبية، ومعالجة اللغات الطبيعية.', 'The leading global textbook in artificial intelligence, covering intelligent agents, machine learning, neural networks, and natural language processing.', '/images/books/ai-approach.jpg', 4.80, 'active', 1),
  (3, '978-977-14-5542-1', 'ثلاثية غرناطة', 'Granada: A Novel', 2019, 'العربية', 'Arabic', 'رواية ملحمية تتتبع سيرة أجيال عائلة أندلسية في غرناطة بعد سقوط الحكم الإسلامي، وتوثق صراع الهوية والذاكرة والحرية.', 'An acclaimed epic trilogy portraying generations of an Andalusian family in Granada, exploring identity, resilience, and cultural memory.', '/images/books/granada.jpg', 4.90, 'active', 1),
  (4, '978-013-235-088-4', 'الكود النظيف: دليل الصنعة البرمجية الرشيقة', 'Clean Code: A Handbook of Agile Software Craftsmanship', 2022, 'English', 'English', 'دليل جوهري للمهندسين والمطورين لكتابة شيفرات برمجية واضحة، قابلة للاختبار والصيانة، مع تدريبات عملية في إعادة البناء وهندسة البرمجيات.', 'A foundational handbook for software engineers detailing practical principles, patterns, and refactoring techniques to write clean, maintainable code.', '/images/books/clean-code.jpg', 4.70, 'active', 1),
  (5, '978-977-09-8877-3', 'لغز الغرفة الصفراء', 'The Mystery of the Yellow Room', 2020, 'العربية', 'Arabic', 'واحدة من أشهر قصص الغموض الكلاسيكية في تاريخ الأدب؛ جريمة تحدث داخل غرفة مغلقة بإحكام من الداخل، مثالية لمحبي الاستنتاج والغموض للمبتدئين.', 'One of the first locked-room mystery novels in literary history; an intricate puzzle centered on an impossible crime inside a sealed chamber.', '/images/books/yellow-room.jpg', 4.60, 'active', 1),
  (6, '978-995-389-102-4', 'العادات الذرية: تغييرات صغيرة لنتائج مبهرة', 'Atomic Habits: Tiny Changes, Remarkable Results', 2022, 'العربية', 'Arabic', 'إطار عملي علمي يعلمك كيف تكتسب عادات جيدة وتتخلص من السيئة عبر تحسينات صغيرة بنسبة 1% تتراكم لتحدث تحولاً كبيراً.', 'A practical guide on how tiny 1% daily improvements compound into remarkable results using proven behavioral science.', '/images/books/atomic-habits.png', 4.90, 'active', 1),
  (7, '978-977-09-9941-2', 'رجال في الشمس', 'Men in the Sun', 2018, 'العربية', 'Arabic', 'رواية قصيرة مكثفة تسرد رحلة ثلاثة رجال فلسطينيين يبحثون عن الأمل والعمل، وتعد نموذجاً فريداً للرمزية الأدبية والعمق الإنساني.', 'A powerful masterwork of modern Arabic literature following the journey of three travelers across the desert in search of hope and dignity.', '/images/books/men-in-the-sun.jpg', 4.80, 'active', 1),
  (8, '978-026-204-630-5', 'مقدمة في الخوارزميات: المرجع الشامل', 'Introduction to Algorithms', 2022, 'English', 'English', 'المرجع الأكاديمي القياسي عالمياً في تصميم وتحليل الخوارزميات، وهياكل البيانات المتقدمة، ونظريات التعقيد الحسابي، وحل المسائل البرمجية الكبرى.', 'The definitive global textbook and foundational reference on modern algorithms, data structures, dynamic programming, and computational complexity.', '/images/books/algorithms.jpg', 4.95, 'active', 1)
ON DUPLICATE KEY UPDATE
  title_en = COALESCE(books.title_en, VALUES(title_en)),
  description_en = COALESCE(books.description_en, VALUES(description_en)),
  language_en = VALUES(language_en);

-- Book Authors
INSERT INTO book_authors (book_id, author_id) VALUES
  (1, 1), (2, 2), (3, 3), (4, 4), (5, 5), (6, 6), (7, 7), (8, 8)
ON DUPLICATE KEY UPDATE author_id = VALUES(author_id);

-- Book Categories (every one of the 6 categories has curated books)
INSERT INTO book_categories (book_id, category_id) VALUES
  (1, 1), (1, 6),
  (2, 2), (2, 6),
  (3, 3), (3, 1),
  (4, 2),
  (5, 4),
  (6, 5),
  (7, 3),
  (8, 2), (8, 6)
ON DUPLICATE KEY UPDATE category_id = VALUES(category_id);

-- 7. Physical Book Copies
INSERT INTO book_copies (id, book_id, barcode, status, shelf_location, shelf_location_en) VALUES
  (101, 1, 'BC-101-01', 'available', 'جناح التاريخ - رف H-04', 'History Wing · Shelf H-04'),
  (102, 1, 'BC-101-02', 'available', 'جناح التاريخ - رف H-04', 'History Wing · Shelf H-04'),
  (103, 1, 'BC-101-03', 'borrowed',  'جناح التاريخ - رف H-04', 'History Wing · Shelf H-04'),
  (104, 1, 'BC-101-04', 'reserved',  'مكتب الحجوزات', 'Holds Pickup Desk'),
  (201, 2, 'BC-202-01', 'available', 'جناح التقنية - رف CS-12', 'Tech Wing · Shelf CS-12'),
  (202, 2, 'BC-202-02', 'available', 'جناح التقنية - رف CS-12', 'Tech Wing · Shelf CS-12'),
  (203, 2, 'BC-202-03', 'available', 'جناح التقنية - رف CS-12', 'Tech Wing · Shelf CS-12'),
  (204, 2, 'BC-202-04', 'borrowed',  'جناح التقنية - رف CS-12', 'Tech Wing · Shelf CS-12'),
  (205, 2, 'BC-202-05', 'borrowed',  'جناح التقنية - رف CS-12', 'Tech Wing · Shelf CS-12'),
  (301, 3, 'BC-303-01', 'borrowed',  'جناح الروايات - رف NOV-07', 'Fiction Wing · Shelf NOV-07'),
  (302, 3, 'BC-303-02', 'borrowed',  'جناح الروايات - رف NOV-07', 'Fiction Wing · Shelf NOV-07'),
  (303, 3, 'BC-303-03', 'reserved',  'مكتب الحجوزات', 'Holds Pickup Desk'),
  (401, 4, 'BC-404-01', 'available', 'جناح التقنية - رف CS-05', 'Tech Wing · Shelf CS-05'),
  (402, 4, 'BC-404-02', 'borrowed',  'جناح التقنية - رف CS-05', 'Tech Wing · Shelf CS-05'),
  (403, 4, 'BC-404-03', 'borrowed',  'جناح التقنية - رف CS-05', 'Tech Wing · Shelf CS-05'),
  (404, 4, 'BC-404-04', 'maintenance', 'ورشة التجليد والصيانة', 'Binding & Repair Workshop'),
  (501, 5, 'BC-505-01', 'available', 'جناح الغموض - رف MYS-02', 'Mystery Wing · Shelf MYS-02'),
  (502, 5, 'BC-505-02', 'available', 'جناح الغموض - رف MYS-02', 'Mystery Wing · Shelf MYS-02'),
  (503, 5, 'BC-505-03', 'borrowed',  'جناح الغموض - رف MYS-02', 'Mystery Wing · Shelf MYS-02'),
  (601, 6, 'BC-606-01', 'available', 'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (602, 6, 'BC-606-02', 'available', 'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (603, 6, 'BC-606-03', 'available', 'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (604, 6, 'BC-606-04', 'available', 'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (605, 6, 'BC-606-05', 'borrowed',  'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (606, 6, 'BC-606-06', 'borrowed',  'جناح تطوير الذات - رف DEV-11', 'Self-Dev Wing · Shelf DEV-11'),
  (701, 7, 'BC-707-01', 'available', 'جناح الروايات - رف NOV-03', 'Fiction Wing · Shelf NOV-03'),
  (702, 7, 'BC-707-02', 'available', 'جناح الروايات - رف NOV-03', 'Fiction Wing · Shelf NOV-03'),
  (703, 7, 'BC-707-03', 'available', 'جناح الروايات - رف NOV-03', 'Fiction Wing · Shelf NOV-03'),
  (704, 7, 'BC-707-04', 'borrowed',  'جناح الروايات - رف NOV-03', 'Fiction Wing · Shelf NOV-03'),
  (801, 8, 'BC-808-01', 'available', 'جناح التقنية - رف CS-18', 'Tech Wing · Shelf CS-18'),
  (802, 8, 'BC-808-02', 'borrowed',  'جناح التقنية - رف CS-18', 'Tech Wing · Shelf CS-18'),
  (803, 8, 'BC-808-03', 'borrowed',  'جناح التقنية - رف CS-18', 'Tech Wing · Shelf CS-18')
ON DUPLICATE KEY UPDATE
  shelf_location_en = VALUES(shelf_location_en);

-- 8. Loans
INSERT INTO loans (id, copy_id, member_id, issued_by, issued_at, due_at, renewal_count, status) VALUES
  (1, 103, 1, 2, '2026-10-18 10:00:00', '2026-11-01 10:00:00', 0, 'active'),
  (2, 402, 1, 2, '2026-10-07 11:30:00', '2026-11-04 11:30:00', 1, 'active'),
  (3, 301, 2, 2, '2026-10-07 14:00:00', '2026-10-21 14:00:00', 0, 'overdue'),
  (4, 204, 3, 2, '2026-10-20 16:15:00', '2026-11-03 16:15:00', 0, 'active'),
  (5, 803, 4, 2, '2026-10-01 09:00:00', '2026-10-15 09:00:00', 0, 'overdue')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 9. Reservations
INSERT INTO reservations (id, book_id, member_id, queue_position, status, placed_at, expires_at) VALUES
  (1, 3, 1, 1, 'pending', '2026-10-24 16:00:00', '2026-11-07 16:00:00'),
  (2, 1, 2, 1, 'pending', '2026-10-25 11:30:00', '2026-11-08 11:30:00')
ON DUPLICATE KEY UPDATE status = VALUES(status);

-- 10. Fines
INSERT INTO fines (id, loan_id, amount, currency, status, assessed_at) VALUES
  (1, 3, 15.00, 'EGP', 'unpaid', '2026-10-24 00:00:00'),
  (2, 5, 45.00, 'EGP', 'unpaid', '2026-10-10 00:00:00')
ON DUPLICATE KEY UPDATE amount = VALUES(amount);

-- 11. Audit Logs
INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details, created_at) VALUES
  (1, 2, 'إصدار إعارة', 'Loan', '1', '{"barcode": "BC-101-03", "member_code": "MEM-2026-0042"}', '2026-10-18 10:00:00'),
  (2, 2, 'تجديد إعارة', 'Loan', '2', '{"renewal_count": 1, "new_due_at": "2026-11-04"}', '2026-10-21 11:30:00'),
  (3, 1, 'تحديث سياسات التداول', 'Policy', 'max_borrow_limit', '{"old": 5, "new": 3}', '2026-10-22 11:00:00')
ON DUPLICATE KEY UPDATE action = VALUES(action);

-- 12. Initial Book Ratings & Reviews (approved)
INSERT INTO book_ratings (book_id, user_id, rating, review, status, created_at) VALUES
  (1, 4, 5, 'مرجع تأسيسي عظيم لا غنى عنه لأي باحث في فلسفة التاريخ وعلم الاجتماع.', 'approved', '2026-10-15 14:00:00'),
  (1, 5, 5, 'تحفة فكرية رائدة، أسلوب ابن خلدون سابق لعصره بقرون.', 'approved', '2026-10-20 11:20:00'),
  (2, 4, 5, 'المرجع الأشمل والأكثر تنظيماً في مفاهيم الذكاء الاصطناعي وخوارزميات البحث.', 'approved', '2026-10-18 16:30:00'),
  (2, 6, 5, 'The best textbook on modern AI and intelligent agents.', 'approved', '2026-10-22 09:15:00'),
  (3, 5, 5, 'رواية مؤثرة جداً تبكيك وتبهرك في آن واحد، قلم رضوى عاشور عبقري.', 'approved', '2026-10-19 18:40:00'),
  (4, 4, 5, 'كتاب غير مساري المهني كمطور برمجيات تماماً، قواعد ضرورية لكل مبرمج.', 'approved', '2026-10-12 10:10:00'),
  (4, 6, 4, 'Practical and timeless principles for software craft.', 'approved', '2026-10-21 15:00:00'),
  (5, 5, 5, 'حبكة الجريمة المغلقة من أروع ما قرأت في أدب الغموض الكلاسيكي.', 'approved', '2026-10-23 20:00:00'),
  (6, 4, 5, 'كتاب عملي غير عاداتي اليومية نحو الأفضل، أفكار الـ 1% مؤثرة ومجربة.', 'approved', '2026-10-17 13:00:00'),
  (7, 5, 5, 'رمزية عالية وإنسانية عميقة تسبر أغوار اللجوء والبحث عن الكرامة.', 'approved', '2026-10-24 17:30:00'),
  (8, 4, 5, 'The definitive reference for algorithms, data structures, and computational complexity.', 'approved', '2026-10-14 12:00:00')
ON DUPLICATE KEY UPDATE rating = VALUES(rating), review = VALUES(review);

UPDATE books b
SET ratings_count = (SELECT COUNT(id) FROM book_ratings WHERE book_id = b.id AND status = 'approved');

-- ============================================================================
-- 13. Storefront & Homepage Default Seed Data (Library Domain)
-- ============================================================================

INSERT INTO homepage_sections (section_key, label_en, label_ar, enabled, sort_order) VALUES
  ('hero',         'Hero Banner & Stats',          'الواجهة الرئيسية والإحصاءات', 1, 1),
  ('categories',   'Catalog Categories Row',       'صف تصنيفات الفهرس',          1, 2),
  ('showcase',     'Visual Library Showcase',      'معرض صور المكتبة',           1, 3),
  ('new_arrivals', 'New Arrivals Grid',            'أحدث الإصدارات المضافة',     1, 4),
  ('promo_banner', 'Seasonal Reading Banner',      'بانر القراءة الموسمي',       1, 5),
  ('reimagined',   'Your Library, Reimagined',     'مكتبتك برؤية متجددة',        1, 6),
  ('faq',          'Frequently Asked Questions',   'الأسئلة الشائعة',            1, 7),
  ('reviews',      'Member Testimonials',          'آراء وتجارب الأعضاء',        1, 8),
  ('news',         'Reading Lists & Library News', 'قوائم القراءة وأخبار المكتبة', 1, 9)
ON DUPLICATE KEY UPDATE label_en = VALUES(label_en), label_ar = VALUES(label_ar);

INSERT INTO hero_content (
  id, badge_en, badge_ar, headline_en, headline_ar, subheadline_en, subheadline_ar,
  primary_cta_label_en, primary_cta_label_ar, primary_cta_link,
  secondary_cta_label_en, secondary_cta_label_ar, secondary_cta_link,
  email_placeholder_en, email_placeholder_ar, helper_text_en, helper_text_ar,
  hero_image_url, hero_image_alt_en, hero_image_alt_ar
) VALUES (
  1,
  'Trusted Community Library',
  'مكتبة مجتمعية موثوقة',
  'Expand Your Mind With Timeless Knowledge',
  'وسّع آفاقك المعرفية مع روائع الكتب',
  'Explore curated collections, acclaimed literature, and academic references with instant copy tracking, smart reservations, and AI-guided discovery.',
  'استكشف مجموعات منتقاة من أمهات الكتب والروايات والمراجع الأكاديمية مع تتبع لحظي للنسخ وحجز فوري واكتشاف ذكي.',
  'Browse Books',
  'تصفح الكتب',
  '/catalog',
  'Join the Library',
  'انضم للمكتبة',
  '/login',
  'Enter your email for weekly arrivals...',
  'أدخل بريدك الإلكتروني ليصلك جديد الكتب...',
  '* Get curated reading lists, new arrival alerts, and community book club invites.',
  '* احصل على قوائم قراءة مختارة وتنبيهات بأحدث الإصدارات وفعاليات القراءة.',
  '/images/storefront/hero-library.jpg',
  'Sunlit modern community library reading hall with hardcover books',
  'قاعة قراءة حديثة مشمسة تضم مجموعات مختارة من الكتب'
) ON DUPLICATE KEY UPDATE id = id;

INSERT INTO site_settings (setting_key, value_en, value_ar, value_json) VALUES
  ('brand_name', 'Smart Library', 'المكتبة الذكية', NULL),
  ('brand_tagline', 'Community & Research Library', 'مكتبة المعرفة والبحث العلمي', NULL),
  ('site_title', 'Smart Library — Modern Community & Research LMS', 'المكتبة الذكية — نظام إدارة المكتبة الحديث', NULL),
  ('site_description', 'Discover, reserve, and borrow curated print and digital books with real-time copy availability.', 'اكتشف واحجز واستعر أفضل الكتب والمراجع مع متابعة لحظية لتوفر النسخ.', NULL),
  ('logo_url', '', '', NULL),
  ('logo_alt', 'Smart Library Logo', 'شعار المكتبة الذكية', NULL),
  ('favicon_url', '/favicon.svg', '/favicon.svg', NULL),

  -- New Arrivals Config
  ('new_arrivals_heading', 'Our New Arrivals', 'أحدث الكتب المضافة', NULL),
  ('new_arrivals_sub', 'Freshly cataloged titles ready to borrow or reserve today', 'عناوين وصلت حديثاً إلى أرفف المكتبة متاحة للاستعارة أو الحجز', NULL),
  ('new_arrivals_mode', 'latest', 'latest', '{"limit": 8, "bookIds": [1,2,3,4,5,6,7,8]}'),

  -- Promo Banner
  ('promo_headline', 'Annual Summer Reading Challenge', 'تحدي القراءة الصيفي السنوي', NULL),
  ('promo_subtext', 'Read 5 curated books this season and unlock extended borrowing privileges & priority holds.', 'اقرأ 5 كتب مختارة هذا الموسم واحصل على مزايا استعارة إضافية وأولوية في الحجز.', NULL),
  ('promo_cta_label', 'Explore Challenge', 'استكشف التحدي', NULL),
  ('promo_cta_link', '/catalog', '/catalog', NULL),
  ('promo_image_url', '/images/storefront/promo-summer.jpg', '/images/storefront/promo-summer.jpg', NULL),
  ('promo_image_alt', 'Reader enjoying a hardcover book outdoors during the summer reading challenge', 'قارئ يستمتع بقراءة كتاب في الهواء الطلق ضمن تحدي القراءة الصيفي', NULL),

  -- Your Library, Reimagined
  ('reimagined_heading', 'Your Library, Reimagined', 'مكتبتك، برؤية عصرية متجددة', NULL),
  ('reimagined_intro', 'From live shelf-level barcode tracking to tranquil reading rooms and AI-assisted discovery, every detail is designed around curious readers and researchers.', 'من التتبع اللحظي للنسخ على الأرفف إلى قاعات المطالعة الهادئة والمساعد الذكي، صُممت كل تجربة لخدمة القراء والباحثين بسلاسة.', NULL),
  ('reimagined_image_url', '/images/storefront/reimagined-main.jpg', '/images/storefront/reimagined-main.jpg', NULL),
  ('reimagined_image_alt', 'Reader immersed in a book inside the modern Smart Library', 'قارئ مندمج مع كتاب داخل قاعة المكتبة الحديثة', NULL),

  -- FAQ Section
  ('faq_heading', 'Frequently Asked Questions', 'الأسئلة الأكثر شيوعاً', NULL),
  ('faq_cta_label', 'Contact Support', 'تواصل مع الدعم', NULL),
  ('faq_cta_link', '/contact', '/contact', NULL),

  -- Reviews Section
  ('reviews_heading', 'What Our Members Say', 'ماذا يقول أعضاء المكتبة', NULL),
  ('reviews_intro', 'Real reflections from students, researchers, and lifelong readers who visit our shelves and reading halls every week.', 'انطباعات حقيقية من الباحثين والطلاب وعشاق القراءة الذين يرتادون قاعاتنا وأرففنا كل أسبوع.', NULL),

  -- News Section
  ('news_heading', 'Reading Lists & Library News', 'قوائم القراءة وأخبار المكتبة', NULL),
  ('news_sub', 'Curated seasonal bibliographies, author talks, and archival highlights', 'قوائم قراءة منتقاة ولقاءات أدبية وأحدث مستجدات المكتبة', NULL),

  -- About Page
  ('about_headline', 'A Living Sanctuary for Books, Research & Community', 'منارة حية للكتب والبحث العلمي والمجتمع', NULL),
  ('about_body', 'Founded to bridge classic scholarship with modern digital convenience, Smart Library houses thousands of carefully curated volumes across literature, history, science, and technology. Every physical copy is tracked in real time so members spend less time searching shelves and more time reading.', 'تأسست المكتبة الذكية لتجمع بين أصالة المعرفة الورقية وسهولة التقنيات الحديثة، حيث تضم آلاف العناوين المختارة بعناية في الأدب والتاريخ والعلوم والتقنية، مع تتبع فوري لكل نسخة مادية لخدمة القراء والباحثين.', NULL),

  -- Contact & Footer Info
  ('contact_phone', '+966 11 234 5678', '+966 11 234 5678', NULL),
  ('contact_email', 'hello@smartlibrary.sa', 'hello@smartlibrary.sa', NULL),
  ('contact_address', 'Knowledge Hall, King Fahd Cultural District, Riyadh', 'قاعة المعرفة، الحي الثقافي، الرياض', NULL),
  ('contact_hours', 'Sun - Thu · 8:00 AM - 9:00 PM | Sat · 10:00 AM - 6:00 PM', 'الأحد - الخميس · 8:00 ص - 9:00 م | السبت · 10:00 ص - 6:00 م', NULL),
  ('social_links', '', '', '{"twitter":"https://x.com","instagram":"https://instagram.com","linkedin":"https://linkedin.com"}'),
  ('info_terms_label', 'Terms & Conditions', 'الشروط والأحكام', NULL),
  ('info_terms_url', '/terms', '/terms', NULL),
  ('info_privacy_label', 'Privacy & Lending Policy', 'سياسة الخصوصية والإعارة', NULL),
  ('info_privacy_url', '/privacy', '/privacy', NULL),
  ('terms_content', 'Membership & Lending Terms\n\n1. Active members may borrow up to the configured maximum number of books simultaneously for the standard loan period.\n2. Borrowed copies may be renewed online unless reserved by another reader in the hold queue.\n3. Overdue items accrue a transparent daily fine as configured in the Library Circulation Policy.\n4. Members are responsible for preserving the physical condition of borrowed volumes.', 'شروط العضوية والإعارة\n\n1. يحق للعضو النشط استعارة العدد المسموح به من الكتب خلال مدة الإعارة المعتمدة.\n2. يمكن تجديد الإعارة إلكترونياً ما لم يكن الكتاب محجوزاً لعضو آخر في قائمة الانتظار.\n3. تُحتسب غرامة تأخير يومية شفافة وفق سياسة التداول المعتمدة في المكتبة.\n4. يلتزم العضو بالمحافظة على سلامة النسخ المادية المستعارة وإرجاعها في موعدها.', NULL),
  ('privacy_content', 'Privacy & Reader Data Protection\n\n1. Smart Library collects only the minimum profile and circulation records needed to manage memberships, loans, and hold queues.\n2. Reading history and AI Librarian conversations are confidential and never shared with third parties.\n3. Newsletter subscribers may opt out at any time.', 'سياسة الخصوصية وحماية بيانات القراء\n\n1. تحتفظ المكتبة الذكية فقط بالبيانات الأساسية اللازمة لإدارة العضوية والإعارات وطوابير الحجز.\n2. سجل القراءة ومحادثات المساعد الذكي سرية تماماً ولا تتم مشاركتها مع أي طرف ثالث.\n3. يمكن للمشتركين في النشرة البريدية إلغاء الاشتراك في أي وقت.', NULL),
  ('copyright_text', '© 2026 Smart Library & Cultural Archive. All rights reserved.', '© 2026 المكتبة الذكية والأرشيف الثقافي. جميع الحقوق محفوظة.', NULL),

  -- Footer Subscribe Panel
  ('footer_sub_headline', 'Subscribe for New Arrivals', 'اشترك ليصلك جديد الإصدارات', NULL),
  ('footer_sub_text', 'Join our weekly reader dispatch for newly acquired titles, author salons, and curated reading guides — zero spam.', 'انضم إلى نشرتنا الأسبوعية لتصلك أحدث الكتب المضافة، ولقاءات المؤلفين، وأدلة القراءة المنتقاة.', NULL),
  ('footer_sub_placeholder', 'Your email address...', 'عنوان بريدك الإلكتروني...', NULL),
  ('footer_sub_button', 'Subscribe', 'اشترك الآن', NULL),
  ('footer_sub_image_url', '/images/storefront/footer-subscribe.jpg', '/images/storefront/footer-subscribe.jpg', NULL),
  ('footer_sub_image_alt', 'Atmospheric dark bookshelves in the Smart Library archive', 'أرفف كتب كلاسيكية بإضاءة دافئة في أرشيف المكتبة', NULL)
ON DUPLICATE KEY UPDATE setting_key = setting_key;

INSERT INTO nav_items (id, label_en, label_ar, path, sort_order, is_visible) VALUES
  (1, 'Home',    'الرئيسية', '/',        1, 1),
  (2, 'About',   'عن المكتبة', '/about',   2, 1),
  (3, 'Catalog', 'الفهرس',   '/catalog', 3, 1),
  (4, 'News',    'الأخبار',  '/news',    4, 1),
  (5, 'Contact', 'تواصل معنا', '/contact', 5, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO media_assets (id, slot_group, slot_position, title_en, title_ar, alt_en, alt_ar, image_url, link_url, sort_order, is_visible) VALUES
  (1, 'showcase', 'left_slider',  'Quiet Literary Reading Lounges', 'ركن المطالعة الأدبية الهادئة', 'Reader holding a linen hardcover novel in warm natural light', 'قارئ يحمل رواية مجلدة في إضاءة طبيعية دافئة', '/images/storefront/mosaic-1.jpg', '/catalog?category=fiction-literature', 1, 1),
  (2, 'showcase', 'left_slider',  'Architectural Study Halls',      'قاعات الدراسة والبحث المعمارية', 'Modern sunlit library reading hall with floor-to-ceiling shelves', 'قاعة قراءة حديثة مشمسة بأرفف ممتدة', '/images/storefront/mosaic-4.jpg', '/about', 2, 1),
  (3, 'showcase', 'right_top',    'Curated Hardcover Editions',     'طبعات محققة ومجلدات مختارة', 'Minimalist birch book stacks next to a brushed reading lamp', 'مجلدات مختارة بجانب مصباح قراءة عصري', '/images/storefront/mosaic-2.jpg', '/catalog?category=history-philosophy', 3, 1),
  (4, 'showcase', 'right_bottom', 'Research & Rare Manuscripts',    'المصادر العلمية والمخطوطات', 'Hands turning pages of an open hardcover book on an oak desk', 'يدان تقلبان صفحات كتاب مفتوح على طاولة خشبية', '/images/storefront/mosaic-3.jpg', '/catalog?category=academic-science', 4, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO counters (id, placement, label_en, label_ar, manual_value, prefix, suffix, live_source, sort_order, is_visible) VALUES
  (1, 'hero',       'Available Books & Volumes', 'كتاب ومجلد معرفي',       10,   '', 'K+', 'none',             1, 1),
  (2, 'hero',       'Active Community Members',  'عضو وباحث نشط',          5,    '', 'K+', 'none',             2, 1),
  (3, 'reimagined', 'Curated Print Copies',      'نسخة مادية مفهرسة',      32,   '', '+',  'copies_total',     1, 1),
  (4, 'reimagined', 'Registered Readers',        'قارئ وعضو مسجل',         3,    '', 'K+', 'none',             2, 1),
  (5, 'reimagined', 'New Titles Added Monthly',  'عنوان جديد شهرياً',      120,  '', '+',  'none',             3, 1),
  (6, 'reimagined', 'Partner Academic Presses',  'دار نشر وأكاديمية شريكة', 50,   '', '+',  'none',             4, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO reimagined_tabs (id, icon, title_en, title_ar, subtitle_en, subtitle_ar, image_url, image_alt_en, image_alt_ar, sort_order, is_visible) VALUES
  (1, 'BookOpen',      'Digital Catalog',  'الفهرس الرقمي الحي',   'Instant ISBN & shelf lookup',       'بحث لحظي بالرقم المعياري والرف',   '/images/storefront/reimagined-main.jpg', 'Digital catalog and serene reading space', 'الفهرس الرقمي وقاعة القراءة', 1, 1),
  (2, 'ArrowRightLeft','Borrow & Return',  'الاستعارة والإرجاع',   'Seamless barcode circulation',      'تداول سلس وسريع بالباركود',        '/images/storefront/hero-library.jpg',    'Modern library circulation and reading table', 'طاولة القراءة والتداول الحديثة', 2, 1),
  (3, 'BookmarkCheck', 'Smart Holds',      'الحجوزات الذكية',      'Fair priority pickup queues',       'طوابير انتظار عادلة ومنظمة',       '/images/storefront/mosaic-2.jpg',        'Reserved hardcover editions ready for pickup', 'نسخ محجوزة جاهزة للاستلام', 3, 1),
  (4, 'Sparkles',      'Reading Rooms',    'قاعات المطالعة',       'Calm spaces & AI book concierge',   'مساحات هادئة ومساعد قراءة ذكي',    '/images/storefront/mosaic-4.jpg',        'Sunlit quiet reading room with wooden shelves', 'قاعة مطالعة هادئة ومشمسة', 4, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO faqs (id, question_en, question_ar, answer_en, answer_ar, sort_order, is_visible) VALUES
  (1, 'How long can I borrow a book, and can I renew my loan online?',
      'كم تبلغ مدة استعارة الكتاب، وهل يمكنني التجديد إلكترونياً؟',
      'Standard loans run for 14 days. You can renew any active loan up to 2 times directly from your My Loans dashboard, provided no other member is waiting in the reservation queue.',
      'مدة الإعارة القياسية هي 14 يوماً، ويمكنك تجديد الاستعارة إلكترونياً حتى مرتين من صفحة "إعاراتي وحجوزاتي" طالما لم يكن الكتاب مطلوباً في قائمة حجز لعضو آخر.',
      1, 1),
  (2, 'How do book reservations and pickup holds work?',
      'كيف يعمل نظام حجز الكتب وقوائم الانتظار؟',
      'If a copy is available, placing a hold reserves that exact physical copy at the Circulation Desk for 48 hours. If all copies are currently borrowed, you join a transparent FIFO queue and are notified as soon as a copy returns.',
      'إذا كانت هناك نسخة متاحة، يحجزها النظام باسمك في مكتب التداول لمدة 48 ساعة للاستلام. أما إذا كانت جميع النسخ معارة، فتنضم تلقائياً إلى طابور انتظار عادل ويصلك إشعار فور عودة أول نسخة.',
      2, 1),
  (3, 'How do I become a registered library member?',
      'كيف أحصل على عضوية في المكتبة الذكية؟',
      'Click "Join the Library" or "Sign In" at the top of the page to create your free instant member account and receive your unique Member ID (MEM-XXXX) right away.',
      'اضغط على زر "انضم للمكتبة" أو "تسجيل الدخول" في أعلى الصفحة لإنشاء حساب عضوية فوري مجاني والحصول على رقم العضوية الخاص بك مباشرة.',
      3, 1),
  (4, 'Are there late fees for overdue books?',
      'هل توجد رسوم تأخير عند تجاوز موعد إرجاع الكتاب؟',
      'To keep copies circulating fairly for everyone, overdue loans accrue a modest fee of 5 EGP per overdue day. Returning on or before your due date is completely free.',
      'ضماناً لإتاحة الكتب لجميع القراء بعدالة، تُحتسب غرامة رمزية قدرها 5 جنيهات عن كل يوم تأخير بعد تاريخ الاستحقاق، بينما الإعارة والإرجاع في الموعد مجانيان تماماً.',
      4, 1),
  (5, 'Can the AI Librarian check live shelf locations for me?',
      'هل يستطيع المساعد الذكي معرفة توفر الكتب ومواقعها على الأرفف؟',
      'Yes! Open the AI Assistant from the navigation bar, describe the topic or mood you want to read, and it will recommend titles from our live catalog along with exact wing and shelf codes.',
      'نعم بالتأكيد! افتح المساعد الذكي من شريط التنقل، وصف الموضوع الذي تبحث عنه، وسيرشح لك الكتب المتاحة فعلياً مع رقم الجناح والرف بدقة.',
      5, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO reviews (id, user_id, member_name_en, member_name_ar, member_role_en, member_role_ar, avatar_url, rating, quote_en, quote_ar, status, is_featured, sort_order) VALUES
  (1, 4, 'Ahmed Al-Tamimi', 'أحمد محمود التميمي', 'Graduate Researcher', 'باحث دراسات عليا', '', 5,
   'Instant hold queues and exact shelf codes saved me hours of archival searching. Easily the most welcoming and well-organized library I have ever joined.',
   'طوابير الحجز الفورية وأرقام الأرفف الدقيقة وفرت عليّ ساعات طويلة من البحث. تجربة مكتبية راقية ومنظمة تفوق التوقعات.',
   'approved', 1, 1),
  (2, 5, 'Sara Al-Mansoor', 'سارة خالد المنصور', 'Literature Club Lead', 'منسقة نادي القراءة', '', 5,
   'The staff is wonderfully attentive, the reading rooms are peaceful, and our monthly book club always finds both Arabic classics and modern translations ready.',
   'فريق المكتبة متعاون للغاية، وقاعات المطالعة هادئة ومُلهمة، ودائماً نجد روائع الأدب العربي والعالمي متوفرة لنادي القراءة الشهري.',
   'approved', 0, 2),
  (3, 6, 'Omar Al-Kurdi', 'عمر ياسين الكردي', 'Software Architect', 'مهندس برمجيات', '', 5,
   'Having Clean Code, CLRS Algorithms, and Russell & Norvig AI editions in pristine hardcover — with one-click online renewal — is an absolute gem.',
   'توفر أهم مراجع هندسة البرمجيات والخوارزميات والذكاء الاصطناعي بنسخ أصلية ممتازة مع إمكانية التجديد بضغطة زر ميزة لا تقدر بثمن.',
   'approved', 0, 3),
  (4, NULL, 'Layla Al-Harbi', 'ليلى الحربي', 'History Student', 'طالبة تاريخ', '', 4,
   'Submitted my reading note after borrowing The Muqaddimah — love how easy the catalog filters are to use on mobile!',
   'استعرت مقدمة ابن خلدون الأسبوع الماضي، وأعجبتني جداً سهولة تصفح الفهرس والبحث عبر الهاتف.',
   'pending', 0, 4)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO news_posts (id, slug, title_en, title_ar, excerpt_en, excerpt_ar, body_en, body_ar, image_url, image_alt_en, image_alt_ar, link_url, published_at, sort_order, is_visible) VALUES
  (1, 'essential-arabic-novels-2026',
      'Essential Historical & Literary Novels to Read This Year',
      'أهم الروايات التاريخية والأدبية المرشحة للقراءة هذا العام',
      'From Radwa Ashour’s Granada trilogy to Ghassan Kanafani’s timeless novellas, explore works that shaped modern memory.',
      'من ثلاثية غرناطة لرضوى عاشور إلى أعمال غسان كنفاني الخالدة، جولة في أبرز الروايات التي شكلت الذاكرة الأدبية.',
      'Our curators have assembled a reading trail across Andalusia, the Levant, and North Africa. Every title on this list is available in the Fiction & Literature wing with multiple circulating copies.',
      'أعدّ أمناء المكتبة مساراً قرائياً يربط بين الأندلس والمشرق والمغرب العربي. جميع العناوين المذكورة متاحة للاستعارة الفورية في جناح الروايات والأدب.',
      '/images/storefront/news-1.jpg',
      'Curated literary novels with reading glasses on linen table',
      'مجموعة روايات أدبية مختارة مع نظارة قراءة',
      '/news?post=essential-arabic-novels-2026', '2026-11-18', 1, 1),
  (2, 'guide-to-ai-and-algorithms-references',
      'How to Choose the Right AI & Computer Science Reference',
      'كيف تختار المرجع الأنسب في الذكاء الاصطناعي والخوارزميات؟',
      'Compare foundational textbooks in algorithms, clean software architecture, and modern intelligent agents before your next semester.',
      'مقارنة عملية بين أمهات المراجع في الخوارزميات وهندسة البرمجيات النظيفة والوكلاء الأذكياء لمساعدة الطلاب والمهندسين.',
      'Whether you are preparing for research or refining production engineering craft, pairing Russell & Norvig with CLRS and Clean Code builds a rock-solid foundation.',
      'سواء كنت تستعد لبحث أكاديمي أو تطور مهاراتك الهندسية، فإن الجمع بين مراجع الخوارزميات الأساسية وهندسة الكود النظيف يمنحك قاعدة علمية متينة.',
      '/images/storefront/news-2.jpg',
      'Research study desk with open computer science reference books',
      'مكتب بحث علمي يضم مراجع مفتوحة في علوم الحاسب',
      '/news?post=guide-to-ai-and-algorithms-references', '2026-11-10', 2, 1),
  (3, 'building-lasting-reading-habits',
      'Quiet Rituals: Building a Sustainable Daily Reading Habit',
      'طقوس القراءة الهادئة: كيف تبني عادة قراءة يومية مستدامة؟',
      'Practical lessons inspired by behavioral science and our community reading salons to help you finish 20+ books a year.',
      'خطوات عملية مستلهمة من علوم السلوك ولقاءات القراء في مكتبتنا لمساعدتك على إتمام أكثر من 20 كتاباً سنوياً بمتعة وتركيز.',
      'Twenty uninterrupted minutes each morning compounds faster than occasional weekend marathons. Reserve your next volume online so it is always waiting on your desk.',
      'عشرون دقيقة هادئة كل صباح تصنع فارقاً تراكمياً يفوق القراءة المتقطعة. احجز كتابك القادم مسبقاً ليكون بانتظارك دائماً.',
      '/images/storefront/news-3.jpg',
      'Sunlit cozy reading corner by a window with stacked books',
      'ركن قراءة مشمس وهادئ بجوار النافذة',
      '/news?post=building-lasting-reading-habits', '2026-11-02', 3, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO footer_groups (id, title_en, title_ar, sort_order, is_visible) VALUES
  (1, 'Library',        'المكتبة والفهرس', 1, 1),
  (2, 'About & Community', 'عن المكتبة والمجتمع', 2, 1),
  (3, 'Member Support', 'خدمة الأعضاء',    3, 1)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO footer_links (id, group_id, label_en, label_ar, url, sort_order, is_visible) VALUES
  (1,  1, 'All Books & Catalog',     'جميع الكتب والفهرس',       '/catalog',                             1, 1),
  (2,  1, 'AI & Technology',         'الذكاء الاصطناعي والتقنية','/catalog?category=ai-technology',      2, 1),
  (3,  1, 'Fiction & Literature',    'الروايات والأدب',          '/catalog?category=fiction-literature', 3, 1),
  (4,  1, 'History & Philosophy',    'التاريخ والفلسفة',         '/catalog?category=history-philosophy', 4, 1),
  (5,  1, 'Saved Books',             'الكتب المحفوظة',           '/saved',                               5, 1),
  (6,  2, 'About Smart Library',     'نبذة عن المكتبة',          '/about',                               1, 1),
  (7,  2, 'Reading Lists & News',    'قوائم القراءة والأخبار',   '/news',                                2, 1),
  (8,  2, 'Join the Library',        'انضم لعضوية المكتبة',      '/login',                               3, 1),
  (9,  2, 'Contact & Opening Hours', 'التواصل وساعات العمل',     '/contact',                             4, 1),
  (10, 3, 'My Loans & Holds',        'إعاراتي وحجوزاتي',         '/my-loans',                            1, 1),
  (11, 3, 'Borrowing & Late Policy', 'سياسة الإعارة والتأخير',   '/privacy',                             2, 1),
  (12, 3, 'Terms & Conditions',      'الشروط والأحكام',          '/terms',                               3, 1),
  (13, 3, 'Help & FAQ',              'المساعدة والأسئلة الشائعة','/contact#faq',                         4, 1)
ON DUPLICATE KEY UPDATE id = id;
