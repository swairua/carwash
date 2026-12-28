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
