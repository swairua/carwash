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

INSERT IGNORE INTO tenants (id, name, slug, active_module) VALUES (1, 'Default Car Wash', 'default', 'carwash');
INSERT IGNORE INTO tenants (id, name, slug, active_module) VALUES (2, 'Carpet Care Yard', 'carpet-care', 'carpet');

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
