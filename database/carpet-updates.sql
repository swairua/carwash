-- =========================================================
-- Carpet Module Update: per-sqm pricing, selectable type/make,
-- editable owner details, in-app notification fallback.
-- Idempotent.
-- =========================================================
USE carwash;

ALTER TABLE carpet_settings ADD COLUMN IF NOT EXISTS fee_per_sqm DECIMAL(10,2) NOT NULL DEFAULT 120.00 AFTER fee_per_km;

ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS carpet_make VARCHAR(100) NULL AFTER carpet_type;
ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS length_m DECIMAL(10,2) NULL AFTER carpet_size;
ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS width_m DECIMAL(10,2) NULL AFTER length_m;
ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS area_sqm DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER width_m;
ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS std_cleaning_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER cleaning_fee;

CREATE TABLE IF NOT EXISTS carpet_options (
  id    TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  kind  ENUM('type','make') NOT NULL,
  label VARCHAR(100) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_carpet_option (kind, label)
) ENGINE=InnoDB;

INSERT IGNORE INTO carpet_options (kind, label) VALUES
  ('type','Area Rug'), ('type','Persian Rug'), ('type','Carpet'),
  ('type','Runner'), ('type','Floor Mat'), ('type','Upholstery'),
  ('make','Handmade'), ('make','Machine-made'), ('make','Wool'),
  ('make','Synthetic'), ('make','Cotton'), ('make','Silk');

CREATE TABLE IF NOT EXISTS carpet_inapp_notifications (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_id         CHAR(36) NOT NULL,
  owner_username VARCHAR(50) NOT NULL,
  event          VARCHAR(50) NOT NULL,
  title          VARCHAR(150) NOT NULL,
  message        TEXT NOT NULL,
  fallback_for   VARCHAR(30) NULL,   -- e.g. 'sms' when legacy SMS failed/missed
  is_read        TINYINT(1) NOT NULL DEFAULT 0,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inapp_owner (owner_username, is_read),
  KEY idx_inapp_job (job_id),
  KEY idx_inapp_created (created_at)
) ENGINE=InnoDB;
