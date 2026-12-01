-- ============================================================================
-- Smart Library Management System (LMS) - MySQL Database Schema
-- Engine: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ============================================================================

CREATE DATABASE IF NOT EXISTS library_lms_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE library_lms_db;

-- 1. Users table (Identities for members, librarians, and admins)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('member', 'librarian', 'admin') NOT NULL DEFAULT 'member',
  status ENUM('active', 'suspended', 'pending') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Members profile table (Member details, borrow eligibility, code)
CREATE TABLE IF NOT EXISTS members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  member_code VARCHAR(50) NOT NULL UNIQUE,
  phone VARCHAR(50) NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  membership_status ENUM('active', 'expired', 'suspended') NOT NULL DEFAULT 'active',
  max_allowed_loans INT NOT NULL DEFAULT 5,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_members_code (member_code),
  INDEX idx_members_status (membership_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Books bibliographic master records (bilingual + storefront visibility)
CREATE TABLE IF NOT EXISTS books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  title_en VARCHAR(255) NULL,
  publisher_id INT NULL,
  publication_year INT NULL,
  language VARCHAR(30) NOT NULL DEFAULT 'English',
  language_en VARCHAR(50) NULL DEFAULT 'English',
  description TEXT NULL,
  description_en TEXT NULL,
  cover_url TEXT NULL,
  pages INT NULL,
  edition VARCHAR(50) NULL,
  rating DECIMAL(3,2) DEFAULT 4.50,
  ratings_count INT NOT NULL DEFAULT 0,
  status ENUM('active', 'archived') NOT NULL DEFAULT 'active',
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_books_isbn (isbn),
  INDEX idx_books_title (title),
  INDEX idx_books_lang (language),
  INDEX idx_books_status (status),
  INDEX idx_books_visible (is_visible)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Authors table (bilingual)
CREATE TABLE IF NOT EXISTS authors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  name_en VARCHAR(150) NULL,
  bio TEXT NULL,
  INDEX idx_authors_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Book Authors (many-to-many relationship)
CREATE TABLE IF NOT EXISTS book_authors (
  book_id INT NOT NULL,
  author_id INT NOT NULL,
  PRIMARY KEY (book_id, author_id),
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE,
  INDEX idx_ba_author (author_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Categories / Catalogs table (bilingual, icons/images, ordering, visibility)
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  name_en VARCHAR(100) NULL,
  slug VARCHAR(120) NULL UNIQUE,
  description VARCHAR(255) NULL,
  description_en VARCHAR(255) NULL,
  icon VARCHAR(60) NOT NULL DEFAULT 'BookOpen',
  image_url VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_categories_name (name),
  INDEX idx_categories_order (sort_order, is_visible)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Book Categories (many-to-many relationship)
CREATE TABLE IF NOT EXISTS book_categories (
  book_id INT NOT NULL,
  category_id INT NOT NULL,
  PRIMARY KEY (book_id, category_id),
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  INDEX idx_bc_category (category_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Book Copies (Physical trackable instances with barcodes)
CREATE TABLE IF NOT EXISTS book_copies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  barcode VARCHAR(64) NOT NULL UNIQUE,
  status ENUM('available', 'borrowed', 'reserved', 'maintenance') NOT NULL DEFAULT 'available',
  shelf_location VARCHAR(100) NOT NULL DEFAULT 'General Stacks',
  shelf_location_en VARCHAR(100) NULL DEFAULT 'General Stacks',
  condition_note VARCHAR(150) NULL DEFAULT 'Good',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE RESTRICT,
  INDEX idx_copies_barcode (barcode),
  INDEX idx_copies_book (book_id),
  INDEX idx_copies_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Loans (Active and past circulation history)
CREATE TABLE IF NOT EXISTS loans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  copy_id INT NOT NULL,
  member_id INT NOT NULL,
  issued_by INT NOT NULL,
  issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  due_at TIMESTAMP NOT NULL,
  returned_at TIMESTAMP NULL,
  renewal_count INT NOT NULL DEFAULT 0,
  status ENUM('active', 'returned', 'overdue') NOT NULL DEFAULT 'active',
  FOREIGN KEY (copy_id) REFERENCES book_copies(id) ON DELETE RESTRICT,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE RESTRICT,
  FOREIGN KEY (issued_by) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_loans_copy (copy_id),
  INDEX idx_loans_member_status (member_id, status),
  INDEX idx_loans_due (due_at),
  INDEX idx_loans_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Reservations queue on title level
CREATE TABLE IF NOT EXISTS reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  member_id INT NOT NULL,
  copy_id INT NULL,
  queue_position INT NOT NULL DEFAULT 1,
  status ENUM('pending', 'fulfilled', 'cancelled', 'expired') NOT NULL DEFAULT 'pending',
  placed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE CASCADE,
  INDEX idx_res_book_queue (book_id, queue_position),
  INDEX idx_res_member (member_id),
  INDEX idx_res_status (status),
  INDEX idx_res_copy (copy_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Fines on overdue loans or damages
CREATE TABLE IF NOT EXISTS fines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  loan_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(10) NOT NULL DEFAULT 'EGP',
  status ENUM('unpaid', 'paid', 'waived') NOT NULL DEFAULT 'unpaid',
  assessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  settled_at TIMESTAMP NULL,
  settled_by INT NULL,
  FOREIGN KEY (loan_id) REFERENCES loans(id) ON DELETE RESTRICT,
  FOREIGN KEY (settled_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_fines_loan (loan_id),
  INDEX idx_fines_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(50) NOT NULL,
  details JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_actor_created (actor_user_id, created_at),
  INDEX idx_audit_action (action),
  INDEX idx_audit_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. AI Usage Events
CREATE TABLE IF NOT EXISTS ai_usage_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  request_id VARCHAR(100) NOT NULL,
  outcome ENUM('success', 'fallback', 'error') NOT NULL DEFAULT 'success',
  model VARCHAR(100) NOT NULL,
  latency_ms INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_ai_user (user_id),
  INDEX idx_ai_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. System Circulation Policies
CREATE TABLE IF NOT EXISTS policies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  policy_key VARCHAR(100) NOT NULL UNIQUE,
  policy_value VARCHAR(255) NOT NULL,
  description VARCHAR(255) NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Book Ratings & Reader Reviews (with moderation status)
CREATE TABLE IF NOT EXISTS book_ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  user_id INT NOT NULL,
  rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review TEXT NULL,
  status ENUM('pending', 'approved', 'hidden') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uk_book_user_rating (book_id, user_id),
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ratings_book (book_id),
  INDEX idx_ratings_user (user_id),
  INDEX idx_ratings_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- Dynamic Public Storefront & Homepage CMS Tables
-- ============================================================================

-- 16. Site Settings (Key/Value bilingual & JSON settings for brand, contact, banners, legal)
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  value_en TEXT NULL,
  value_ar TEXT NULL,
  value_json JSON NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Homepage Sections (Visibility toggles and ordering)
CREATE TABLE IF NOT EXISTS homepage_sections (
  section_key VARCHAR(50) PRIMARY KEY,
  label_en VARCHAR(120) NOT NULL,
  label_ar VARCHAR(120) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_hp_sections_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Hero Content (Single active hero block, bilingual)
CREATE TABLE IF NOT EXISTS hero_content (
  id INT PRIMARY KEY DEFAULT 1,
  badge_en VARCHAR(150) NOT NULL DEFAULT '',
  badge_ar VARCHAR(150) NOT NULL DEFAULT '',
  headline_en VARCHAR(300) NOT NULL DEFAULT '',
  headline_ar VARCHAR(300) NOT NULL DEFAULT '',
  subheadline_en TEXT NULL,
  subheadline_ar TEXT NULL,
  primary_cta_label_en VARCHAR(100) NOT NULL DEFAULT '',
  primary_cta_label_ar VARCHAR(100) NOT NULL DEFAULT '',
  primary_cta_link VARCHAR(255) NOT NULL DEFAULT '/catalog',
  secondary_cta_label_en VARCHAR(100) NOT NULL DEFAULT '',
  secondary_cta_label_ar VARCHAR(100) NOT NULL DEFAULT '',
  secondary_cta_link VARCHAR(255) NOT NULL DEFAULT '/login',
  email_placeholder_en VARCHAR(180) NOT NULL DEFAULT '',
  email_placeholder_ar VARCHAR(180) NOT NULL DEFAULT '',
  helper_text_en VARCHAR(255) NOT NULL DEFAULT '',
  helper_text_ar VARCHAR(255) NOT NULL DEFAULT '',
  hero_image_url VARCHAR(500) NULL,
  hero_image_alt_en VARCHAR(255) NOT NULL DEFAULT '',
  hero_image_alt_ar VARCHAR(255) NOT NULL DEFAULT '',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. Navbar Menu Items
CREATE TABLE IF NOT EXISTS nav_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  label_en VARCHAR(100) NOT NULL,
  label_ar VARCHAR(100) NOT NULL,
  path VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_nav_order (sort_order, is_visible)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Media Assets (Showcase mosaic slider & stacked slots)
CREATE TABLE IF NOT EXISTS media_assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slot_group VARCHAR(50) NOT NULL DEFAULT 'showcase',
  slot_position VARCHAR(30) NOT NULL DEFAULT 'left_slider',
  title_en VARCHAR(200) NULL,
  title_ar VARCHAR(200) NULL,
  alt_en VARCHAR(255) NOT NULL DEFAULT '',
  alt_ar VARCHAR(255) NOT NULL DEFAULT '',
  image_url VARCHAR(500) NOT NULL,
  link_url VARCHAR(500) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_media_group_order (slot_group, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Counters / Statistics (Hero stats card & Reimagined 4-counter strip)
CREATE TABLE IF NOT EXISTS counters (
  id INT AUTO_INCREMENT PRIMARY KEY,
  placement ENUM('hero', 'reimagined') NOT NULL DEFAULT 'reimagined',
  label_en VARCHAR(120) NOT NULL,
  label_ar VARCHAR(120) NOT NULL,
  manual_value DECIMAL(12,1) NOT NULL DEFAULT 0,
  prefix VARCHAR(20) NOT NULL DEFAULT '',
  suffix VARCHAR(20) NOT NULL DEFAULT '+',
  live_source ENUM('none', 'books_total', 'copies_total', 'copies_available', 'members_active', 'loans_total', 'categories_total') NOT NULL DEFAULT 'none',
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_counters_placement (placement, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. "Your Library, Reimagined" Feature Tabs
CREATE TABLE IF NOT EXISTS reimagined_tabs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  icon VARCHAR(60) NOT NULL DEFAULT 'BookOpen',
  title_en VARCHAR(120) NOT NULL,
  title_ar VARCHAR(120) NOT NULL,
  subtitle_en VARCHAR(200) NOT NULL,
  subtitle_ar VARCHAR(200) NOT NULL,
  image_url VARCHAR(500) NULL,
  image_alt_en VARCHAR(255) NULL,
  image_alt_ar VARCHAR(255) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_reimagined_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. Frequently Asked Questions (FAQ)
CREATE TABLE IF NOT EXISTS faqs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_en VARCHAR(300) NOT NULL,
  question_ar VARCHAR(300) NOT NULL,
  answer_en TEXT NOT NULL,
  answer_ar TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_faqs_order (sort_order, is_visible)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. Storefront Testimonials / Member Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  member_name_en VARCHAR(150) NOT NULL,
  member_name_ar VARCHAR(150) NOT NULL,
  member_role_en VARCHAR(100) NULL,
  member_role_ar VARCHAR(100) NULL,
  avatar_url VARCHAR(500) NULL,
  rating TINYINT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote_en TEXT NOT NULL,
  quote_ar TEXT NOT NULL,
  status ENUM('pending', 'approved', 'hidden') NOT NULL DEFAULT 'pending',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_reviews_status_feat (status, is_featured, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. Reading Lists & Library News Posts
CREATE TABLE IF NOT EXISTS news_posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  title_en VARCHAR(255) NOT NULL,
  title_ar VARCHAR(255) NOT NULL,
  excerpt_en TEXT NOT NULL,
  excerpt_ar TEXT NOT NULL,
  body_en TEXT NULL,
  body_ar TEXT NULL,
  image_url VARCHAR(500) NULL,
  image_alt_en VARCHAR(255) NULL,
  image_alt_ar VARCHAR(255) NULL,
  link_url VARCHAR(500) NULL,
  published_at DATE NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_news_visible_order (is_visible, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. Dynamic Footer Link Groups & Links
CREATE TABLE IF NOT EXISTS footer_groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title_en VARCHAR(120) NOT NULL,
  title_ar VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_fg_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS footer_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  label_en VARCHAR(150) NOT NULL,
  label_ar VARCHAR(150) NOT NULL,
  url VARCHAR(500) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_visible TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (group_id) REFERENCES footer_groups(id) ON DELETE CASCADE,
  INDEX idx_fl_group_order (group_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. Newsletter Subscribers
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  source VARCHAR(40) NOT NULL DEFAULT 'hero',
  locale VARCHAR(10) NOT NULL DEFAULT 'en',
  subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_newsletter_date (subscribed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
