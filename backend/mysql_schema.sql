-- GiftGuard AI - Production MySQL 8.0+ Schema
-- Mirrors the local SQLite schema in backend/db.py 1:1

CREATE DATABASE IF NOT EXISTS giftguard_ai
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE giftguard_ai;

CREATE TABLE organisers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  cognito_sub VARCHAR(128) NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_organisers_email (email)
) ENGINE=InnoDB;

CREATE TABLE events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  organiser_id BIGINT UNSIGNED NOT NULL,
  event_code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  organisation VARCHAR(150) NOT NULL,
  event_date DATE NOT NULL,
  exchange_deadline DATE NOT NULL,
  min_budget INT UNSIGNED NOT NULL,
  max_budget INT UNSIGNED NOT NULL,
  description TEXT,
  wishes_locked TINYINT(1) NOT NULL DEFAULT 0,
  matching_completed TINYINT(1) NOT NULL DEFAULT 0,
  matched_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_organiser FOREIGN KEY (organiser_id) REFERENCES organisers(id) ON DELETE CASCADE,
  CONSTRAINT chk_budget_range CHECK (max_budget >= min_budget),
  INDEX idx_events_code (event_code),
  INDEX idx_events_organiser (organiser_id)
) ENGINE=InnoDB;

CREATE TABLE participants (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  org_id VARCHAR(64) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  anonymous_name VARCHAR(80) NOT NULL,
  avatar_emoji VARCHAR(16) NOT NULL DEFAULT '🎁',
  avatar_color VARCHAR(16) NOT NULL DEFAULT '#164233',
  budget INT UNSIGNED NULL,
  preferences VARCHAR(500) DEFAULT '',
  registration_status VARCHAR(32) NOT NULL DEFAULT 'Registered',
  exchange_status ENUM('Pending', 'Buying', 'Wrapped', 'Exchanged') NOT NULL DEFAULT 'Pending',
  reveal_opened TINYINT(1) NOT NULL DEFAULT 0,
  cognito_sub VARCHAR(128) NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_participants_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  UNIQUE KEY uq_event_org_id (event_id, org_id),
  UNIQUE KEY uq_event_phone (event_id, phone),
  UNIQUE KEY uq_event_alias (event_id, anonymous_name),
  INDEX idx_participants_event (event_id)
) ENGINE=InnoDB;

CREATE TABLE wishes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  participant_id BIGINT UNSIGNED NOT NULL UNIQUE,
  event_id BIGINT UNSIGNED NOT NULL,
  description VARCHAR(1000) NOT NULL,
  category VARCHAR(64) NOT NULL DEFAULT 'General',
  image_filename VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wishes_participant FOREIGN KEY (participant_id) REFERENCES participants(id) ON DELETE CASCADE,
  CONSTRAINT fk_wishes_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id BIGINT UNSIGNED NOT NULL,
  giver_id BIGINT UNSIGNED NOT NULL UNIQUE,
  receiver_id BIGINT UNSIGNED NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assignments_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_giver FOREIGN KEY (giver_id) REFERENCES participants(id) ON DELETE CASCADE,
  CONSTRAINT fk_assignments_receiver FOREIGN KEY (receiver_id) REFERENCES participants(id) ON DELETE CASCADE,
  CONSTRAINT chk_no_self_match CHECK (giver_id <> receiver_id),
  INDEX idx_assignments_event (event_id)
) ENGINE=InnoDB;

CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  role ENUM('organiser', 'participant') NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  event_id BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  INDEX idx_sessions_expiry (expires_at)
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_id BIGINT UNSIGNED NULL,
  actor_role VARCHAR(32) NOT NULL,
  actor_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  details VARCHAR(500) DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_event (event_id)
) ENGINE=InnoDB;
