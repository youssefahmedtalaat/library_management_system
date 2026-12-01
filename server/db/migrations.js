import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Idempotent schema upgrades for existing databases.
 * Safe to run on every server boot:
 * - Creates any missing storefront tables via CREATE TABLE IF NOT EXISTS
 * - Adds new bilingual & moderation columns via guarded ALTER TABLE statements
 * - Bootstraps initial storefront seed data ONLY when storefront tables are empty
 *   so admin customizations are never overwritten on restart.
 */
const ALTER_UPGRADES = [
  // Reservations
  {
    sql: 'ALTER TABLE reservations ADD COLUMN copy_id INT NULL AFTER queue_position',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE reservations ADD INDEX idx_res_copy (copy_id)',
    alreadyApplied: ['ER_DUP_KEYNAME']
  },

  // Books bilingual + visibility
  {
    sql: 'ALTER TABLE books ADD COLUMN title_en VARCHAR(255) NULL AFTER title',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: "ALTER TABLE books ADD COLUMN language_en VARCHAR(50) NULL DEFAULT 'English' AFTER language",
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE books ADD COLUMN description_en TEXT NULL AFTER description',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE books ADD COLUMN is_visible TINYINT(1) NOT NULL DEFAULT 1 AFTER status',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE books ADD INDEX idx_books_visible (is_visible)',
    alreadyApplied: ['ER_DUP_KEYNAME']
  },

  // Authors bilingual
  {
    sql: 'ALTER TABLE authors ADD COLUMN name_en VARCHAR(150) NULL AFTER name',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },

  // Categories bilingual + icon/image/slug/order/visibility
  {
    sql: 'ALTER TABLE categories ADD COLUMN name_en VARCHAR(100) NULL AFTER name',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD COLUMN slug VARCHAR(120) NULL UNIQUE AFTER name_en',
    alreadyApplied: ['ER_DUP_FIELDNAME', 'ER_DUP_KEYNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD COLUMN description_en VARCHAR(255) NULL AFTER description',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: "ALTER TABLE categories ADD COLUMN icon VARCHAR(60) NOT NULL DEFAULT 'BookOpen' AFTER description_en",
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD COLUMN image_url VARCHAR(500) NULL AFTER icon',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD COLUMN sort_order INT NOT NULL DEFAULT 0 AFTER image_url',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD COLUMN is_visible TINYINT(1) NOT NULL DEFAULT 1 AFTER sort_order',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE categories ADD INDEX idx_categories_order (sort_order, is_visible)',
    alreadyApplied: ['ER_DUP_KEYNAME']
  },

  // Book copies English shelf
  {
    sql: "ALTER TABLE book_copies ADD COLUMN shelf_location_en VARCHAR(100) NULL DEFAULT 'General Stacks' AFTER shelf_location",
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },

  // Book ratings moderation status (existing pre-moderation rows default to approved via backfill)
  {
    sql: "ALTER TABLE book_ratings ADD COLUMN status ENUM('pending', 'approved', 'hidden') NOT NULL DEFAULT 'approved' AFTER review",
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE book_ratings ADD INDEX idx_ratings_status (status)',
    alreadyApplied: ['ER_DUP_KEYNAME']
  }
];

const CREATE_STOREFRONT_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(100) PRIMARY KEY,
  value_en TEXT NULL,
  value_ar TEXT NULL,
  value_json JSON NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS homepage_sections (
  section_key VARCHAR(50) PRIMARY KEY,
  label_en VARCHAR(120) NOT NULL,
  label_ar VARCHAR(120) NOT NULL,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_hp_sections_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(191) NOT NULL UNIQUE,
  source VARCHAR(40) NOT NULL DEFAULT 'hero',
  locale VARCHAR(10) NOT NULL DEFAULT 'en',
  subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_newsletter_date (subscribed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

export async function ensureSchemaUpgrades() {
  // 1. Ensure all storefront tables exist
  try {
    await query(CREATE_STOREFRONT_TABLES_SQL);
  } catch (err) {
    console.warn(`⚠️  Storefront table creation warning: ${err.message}`);
  }

  // 2. Apply column/index upgrades idempotently
  for (const upgrade of ALTER_UPGRADES) {
    try {
      await query(upgrade.sql);
      console.log(`✅ Schema upgrade applied: ${upgrade.sql}`);
    } catch (err) {
      if (!upgrade.alreadyApplied.includes(err.code)) {
        console.warn(`⚠️  Schema upgrade skipped (${err.code || 'UNKNOWN'}): ${upgrade.sql}`);
      }
    }
  }

  // 3. Bootstrap storefront seeds + bilingual backfills once if site_settings or hero_content is empty
  try {
    const heroRows = await query('SELECT COUNT(id) AS cnt FROM hero_content');
    const settingRows = await query('SELECT COUNT(setting_key) AS cnt FROM site_settings');
    if (Number(heroRows[0]?.cnt || 0) === 0 || Number(settingRows[0]?.cnt || 0) === 0) {
      console.log('🌱 Bootstrapping initial storefront CMS content & bilingual catalog fields...');
      const seedsPath = path.join(__dirname, 'seeds.sql');
      const seedsSql = fs.readFileSync(seedsPath, 'utf8');
      await query(seedsSql);
      console.log('✅ Initial storefront CMS data seeded.');
    }
  } catch (err) {
    console.warn(`⚠️  Storefront seed bootstrap warning: ${err.message}`);
  }
}
