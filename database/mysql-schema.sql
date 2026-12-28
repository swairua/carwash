-- =========================================================
-- CarWash Demo - MySQL schema (complete)
-- =========================================================
-- Matches the app data model:
-- - users (login/roles)
-- - vehicles / wash records
-- - cashflow_transactions (income/expense)
-- - image_reports
-- - daily_closings (expected vs actual cash)
-- - sync_state (optional backend sync metadata)
--
-- Notes:
-- - Store password_hash values as bcrypt/argon2 hashes (not plain text).
-- - image_data is LONGTEXT for demo parity; production should store file URLs/paths.

CREATE DATABASE IF NOT EXISTS carwash
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE carwash;

-- ---------------------------------------------------------
-- Users (app login / roles)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username        VARCHAR(50)     NOT NULL,
  password_hash   VARCHAR(255)    NOT NULL,
  role            ENUM('super_admin','admin','cashier','home_owner','user') NOT NULL DEFAULT 'cashier',
  is_active       TINYINT(1)      NOT NULL DEFAULT 1,
  created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_username (username),
  KEY idx_users_role (role),
  KEY idx_users_active (is_active)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Vehicles / wash records
-- (one row per recorded wash/vehicle entry, matching current app)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
  id                CHAR(36)        NOT NULL, -- UUID (matches app-generated id)
  owner_username    VARCHAR(50)     NULL,     -- who recorded it (optional FK to users.username)
  plate_number      VARCHAR(20)     NOT NULL,
  model             VARCHAR(100)    NOT NULL,
  color             VARCHAR(50)     NULL,
  service_type      VARCHAR(50)     NOT NULL DEFAULT 'Normal Wash',
  last_wash_date    DATE            NOT NULL,
  payment_amount    DECIMAL(10,2)   NOT NULL DEFAULT 0.00, -- Ksh
  payment_method    ENUM('Cash','M-Pesa','Bank') NOT NULL DEFAULT 'Cash',
  payment_reference VARCHAR(100)    NULL,
  image_data        LONGTEXT        NULL,     -- base64/data URL (or migrate to file path/URL)
  transaction_id    CHAR(36)        NULL,     -- links to cashflow_transactions.id
  notes             TEXT            NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_vehicles_plate (plate_number),
  KEY idx_vehicles_last_wash_date (last_wash_date),
  KEY idx_vehicles_owner (owner_username),
  KEY idx_vehicles_transaction (transaction_id),
  KEY idx_vehicles_plate_date (plate_number, last_wash_date),
  CONSTRAINT fk_vehicles_owner
    FOREIGN KEY (owner_username) REFERENCES users(username)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Cash-flow transactions (income/expense)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS cashflow_transactions (
  id                CHAR(36)        NOT NULL, -- UUID
  tx_date           DATE            NOT NULL,
  tx_type           ENUM('income','expense') NOT NULL,
  amount            DECIMAL(10,2)   NOT NULL, -- stored as positive amount
  category          VARCHAR(50)     NOT NULL,
  description       VARCHAR(255)    NULL,
  payment_method    ENUM('Cash','M-Pesa','Bank') NOT NULL DEFAULT 'Cash',
  payment_reference VARCHAR(100)    NULL,
  vehicle_id        CHAR(36)        NULL,     -- optional link to vehicles.id
  created_by        VARCHAR(50)     NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cashflow_date (tx_date),
  KEY idx_cashflow_type (tx_type),
  KEY idx_cashflow_category (category),
  KEY idx_cashflow_date_type (tx_date, tx_type),
  KEY idx_cashflow_vehicle (vehicle_id),
  KEY idx_cashflow_created_by (created_by),
  CONSTRAINT fk_cashflow_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_cashflow_created_by
    FOREIGN KEY (created_by) REFERENCES users(username)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_cashflow_amount_positive CHECK (amount >= 0)
) ENGINE=InnoDB;

-- Add FK from vehicles.transaction_id after cashflow_transactions exists (idempotent)
SET @fk_exists = (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'vehicles' AND CONSTRAINT_NAME = 'fk_vehicles_transaction');
SET @fk_sql = IF(@fk_exists = 0,
  'ALTER TABLE vehicles ADD CONSTRAINT fk_vehicles_transaction FOREIGN KEY (transaction_id) REFERENCES cashflow_transactions(id) ON UPDATE CASCADE ON DELETE SET NULL',
  'SELECT 1');
PREPARE fk_stmt FROM @fk_sql;
EXECUTE fk_stmt;
DEALLOCATE PREPARE fk_stmt;

-- ---------------------------------------------------------
-- Image reports
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS image_reports (
  id            CHAR(36)     NOT NULL, -- UUID
  vehicle_id    CHAR(36)     NULL,
  note          TEXT         NULL,
  image_data    LONGTEXT     NULL,     -- base64/data URL (or migrate to file path/URL)
  captured_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_reports_vehicle (vehicle_id),
  KEY idx_reports_captured_at (captured_at),
  CONSTRAINT fk_reports_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Daily closing sheet (expected vs actual cash)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS daily_closings (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  closing_date      DATE            NOT NULL,
  opening_cash      DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
  actual_cash       DECIMAL(10,2)   NULL,
  expected_cash     DECIMAL(10,2)   NULL,
  difference_cash   DECIMAL(10,2)   NULL,
  notes             TEXT            NULL,
  closed_by         VARCHAR(50)     NULL,
  created_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_daily_closings_date (closing_date),
  KEY idx_daily_closings_closed_by (closed_by),
  CONSTRAINT fk_daily_closings_closed_by
    FOREIGN KEY (closed_by) REFERENCES users(username)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Sync/audit metadata (optional, useful for backend sync)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS sync_state (
  id             TINYINT UNSIGNED NOT NULL DEFAULT 1,
  source_name    VARCHAR(50)      NOT NULL DEFAULT 'carwash-demo',
  last_synced_at DATETIME         NULL,
  updated_at     DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

INSERT INTO sync_state (id, source_name) VALUES (1, 'carwash-demo')
ON DUPLICATE KEY UPDATE source_name = VALUES(source_name);

-- ---------------------------------------------------------
-- API auth tokens (for PHP API / backend mode)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS api_tokens (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  token_hash  CHAR(64)        NOT NULL, -- sha256 hash of token
  expires_at  DATETIME        NOT NULL,
  created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at DATETIME       NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_api_tokens_hash (token_hash),
  KEY idx_api_tokens_user (user_id),
  KEY idx_api_tokens_expires (expires_at),
  CONSTRAINT fk_api_tokens_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Seed users (REPLACE password_hash values with real bcrypt/argon2 hashes)
-- ---------------------------------------------------------
INSERT INTO users (username, password_hash, role)
VALUES
  ('admin',   '$2y$10$REPLACE_WITH_BCRYPT_HASH_FOR_1234', 'super_admin'),
  ('cashier', '$2y$10$REPLACE_WITH_BCRYPT_HASH_FOR_1000', 'cashier')
ON DUPLICATE KEY UPDATE role = VALUES(role);


-- ---------------------------------------------------------
-- Audit log (security / access-control trace)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username    VARCHAR(50) NULL,
  role        VARCHAR(30) NULL,
  action      VARCHAR(100) NOT NULL,
  details     TEXT NULL,
  ip_address  VARCHAR(64) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_user (username),
  KEY idx_audit_action (action),
  KEY idx_audit_created (created_at)
) ENGINE=InnoDB;
-- =========================================================
-- Carpet Cleaning Module + Module Switch (idempotent migration)
-- =========================================================
USE carwash;

ALTER TABLE users MODIFY role ENUM('super_admin','admin','cashier','home_owner','user') NOT NULL DEFAULT 'cashier';

CREATE TABLE IF NOT EXISTS app_settings (
  id             TINYINT UNSIGNED NOT NULL DEFAULT 1,
  active_module  ENUM('carwash','carpet','both') NOT NULL DEFAULT 'carwash',
  updated_by     VARCHAR(50) NULL,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;
INSERT INTO app_settings (id, active_module) VALUES (1, 'both')
  ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS carpet_settings (
  id              TINYINT UNSIGNED NOT NULL DEFAULT 1,
  wash_name       VARCHAR(120) NOT NULL DEFAULT 'CarWash Yard',
  wash_address    TEXT NULL,
  wash_lat        DECIMAL(10,7) NULL,
  wash_lng        DECIMAL(10,7) NULL,
  fee_per_km      DECIMAL(10,2) NOT NULL DEFAULT 50.00,
  base_fee        DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  min_fee         DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  max_radius_km   DECIMAL(10,2) NOT NULL DEFAULT 100.00,
  email_enabled   TINYINT(1) NOT NULL DEFAULT 1,
  sms_enabled     TINYINT(1) NOT NULL DEFAULT 1,
  whatsapp_enabled TINYINT(1) NOT NULL DEFAULT 1,
  dry_run         TINYINT(1) NOT NULL DEFAULT 1,
  updated_by      VARCHAR(50) NULL,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB;
INSERT INTO carpet_settings (id) VALUES (1) ON DUPLICATE KEY UPDATE id = id;

CREATE TABLE IF NOT EXISTS carpet_jobs (
  id                CHAR(36) NOT NULL,
  owner_username    VARCHAR(50) NOT NULL,
  owner_name        VARCHAR(100) NULL,
  owner_phone       VARCHAR(30) NULL,
  owner_email       VARCHAR(120) NULL,
  carpet_type       VARCHAR(100) NOT NULL DEFAULT 'Area Rug',
  carpet_size       VARCHAR(50) NULL,
  notes             TEXT NULL,
  image_data        LONGTEXT NULL,
  delivery_method   ENUM('pickup','dropoff') NOT NULL DEFAULT 'dropoff',
  pickup_address    TEXT NULL,
  pickup_lat        DECIMAL(10,7) NULL,
  pickup_lng        DECIMAL(10,7) NULL,
  distance_km       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  pickup_fee        DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  cleaning_fee      DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  total_fee         DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  payment_method    ENUM('Cash','M-Pesa','Bank') NOT NULL DEFAULT 'Cash',
  payment_reference VARCHAR(100) NULL,
  status            ENUM('requested','picked_up','ready','completed','cancelled') NOT NULL DEFAULT 'requested',
  assigned_to       VARCHAR(50) NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_carpet_owner (owner_username),
  KEY idx_carpet_status (status),
  KEY idx_carpet_created (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS carpet_notifications (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  job_id            CHAR(36) NOT NULL,
  event             VARCHAR(50) NOT NULL,
  channel           ENUM('email','sms','whatsapp') NOT NULL,
  recipient         VARCHAR(150) NULL,
  message           TEXT NULL,
  status            ENUM('sent','simulated','failed') NOT NULL DEFAULT 'simulated',
  provider_response TEXT NULL,
  created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cnotify_job (job_id),
  KEY idx_cnotify_created (created_at)
) ENGINE=InnoDB;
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
-- =========================================================
-- Multi-tenant migration: separate Car Wash & Carpet modules
-- Idempotent (MariaDB 10.4+)
-- =========================================================
USE carwash;

CREATE TABLE IF NOT EXISTS tenants (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name           VARCHAR(120) NOT NULL,
  slug           VARCHAR(60)  NOT NULL,
  active_module  ENUM('carwash','carpet','both') NOT NULL DEFAULT 'carwash',
  status         ENUM('active','suspended') NOT NULL DEFAULT 'active',
  created_by     VARCHAR(50) NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tenants_slug (slug)
) ENGINE=InnoDB;

INSERT IGNORE INTO tenants (id, name, slug, active_module) VALUES (1, 'Default Yard', 'default', 'both');

-- tenant_id columns on all tables
ALTER TABLE users ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER username;
ALTER TABLE api_tokens ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER user_id;
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE cashflow_transactions ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE image_reports ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE daily_closings ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE audit_log ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE carpet_settings ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE carpet_jobs ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE carpet_notifications ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE carpet_inapp_notifications ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;
ALTER TABLE carpet_options ADD COLUMN IF NOT EXISTS tenant_id INT UNSIGNED NOT NULL DEFAULT 1 AFTER id;

-- carpet_settings: one row per tenant
ALTER TABLE carpet_settings DROP PRIMARY KEY, ADD PRIMARY KEY (tenant_id);
INSERT IGNORE INTO carpet_settings (tenant_id) VALUES (1);

-- carpet_options: scoped per tenant
ALTER TABLE carpet_options DROP INDEX uq_carpet_option, ADD UNIQUE KEY uq_carpet_option_tenant (tenant_id, kind, label);
INSERT IGNORE INTO carpet_options (tenant_id, kind, label) VALUES
  (1,'type','Area Rug'), (1,'type','Persian Rug'), (1,'type','Carpet'),
  (1,'type','Runner'), (1,'type','Floor Mat'), (1,'type','Upholstery'),
  (1,'make','Handmade'), (1,'make','Machine-made'), (1,'make','Wool'),
  (1,'make','Synthetic'), (1,'make','Cotton'), (1,'make','Silk');

-- indexes for tenant scoping
CREATE INDEX IF NOT EXISTS idx_users_tenant ON users (tenant_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_tenant ON vehicles (tenant_id);
CREATE INDEX IF NOT EXISTS idx_tx_tenant ON cashflow_transactions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_reports_tenant ON image_reports (tenant_id);
CREATE INDEX IF NOT EXISTS idx_carpet_jobs_tenant ON carpet_jobs (tenant_id);
CREATE INDEX IF NOT EXISTS idx_cnotify_tenant ON carpet_notifications (tenant_id);
CREATE INDEX IF NOT EXISTS idx_inapp_tenant ON carpet_inapp_notifications (tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_log (tenant_id);
