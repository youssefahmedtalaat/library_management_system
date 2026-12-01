import { query } from '../config/db.js';

/**
 * Idempotent schema upgrades for databases created before a column/index
 * was introduced. Every statement is safe to run on every boot: duplicate
 * column/index errors are treated as "already applied".
 */
const UPGRADES = [
  {
    sql: 'ALTER TABLE reservations ADD COLUMN copy_id INT NULL AFTER queue_position',
    alreadyApplied: ['ER_DUP_FIELDNAME']
  },
  {
    sql: 'ALTER TABLE reservations ADD INDEX idx_res_copy (copy_id)',
    alreadyApplied: ['ER_DUP_KEYNAME']
  }
];

export async function ensureSchemaUpgrades() {
  for (const upgrade of UPGRADES) {
    try {
      await query(upgrade.sql);
      console.log(`✅ Schema upgrade applied: ${upgrade.sql}`);
    } catch (err) {
      if (!upgrade.alreadyApplied.includes(err.code)) {
        // A failed upgrade must not stop the whole API; log it loudly instead.
        console.warn(`⚠️  Schema upgrade skipped (${err.code || 'UNKNOWN'}): ${upgrade.sql}`);
      }
    }
  }
}
