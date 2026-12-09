-- ============================================================
-- 旧版 cloudflare-d1-init.sql 数据库迁移
-- ============================================================
-- 适用旧结构：
--   users(password_hash, salt, role, ...)
--   user_settings 多列结构
--   play_records/favorites/search_history/skip_configs 使用 username
--
-- 执行前必须备份 D1：
--   npx wrangler d1 export <数据库名> --remote --output backup-before-migration.sql
-- 然后在确认备份可用的前提下执行：
--   npx wrangler d1 execute <数据库名> --remote --file=./scripts/d1-migrate-legacy-cloudflare.sql
--
-- 重要：旧密码不会迁移。所有旧用户会被设置为不可验证的哈希，
-- 站长需要在迁移后通过 /api/admin/user 的 changePassword 操作重置密码。
-- 本脚本只针对上述旧结构执行一次；不要在新结构上重复运行。
-- ============================================================

PRAGMA defer_foreign_keys = ON;

BEGIN TRANSACTION;

ALTER TABLE users RENAME TO _legacy_users;
ALTER TABLE user_settings RENAME TO _legacy_user_settings;
ALTER TABLE play_records RENAME TO _legacy_play_records;
ALTER TABLE favorites RENAME TO _legacy_favorites;
ALTER TABLE search_history RENAME TO _legacy_search_history;
ALTER TABLE skip_configs RENAME TO _legacy_skip_configs;

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  settings TEXT NOT NULL,
  updated_time INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE TABLE play_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  title TEXT,
  source_name TEXT,
  cover TEXT,
  year TEXT,
  index_episode INTEGER DEFAULT 0,
  total_episodes INTEGER DEFAULT 0,
  play_time REAL DEFAULT 0,
  total_time REAL DEFAULT 0,
  save_time INTEGER NOT NULL DEFAULT 0,
  search_title TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
  UNIQUE (username, key)
);

CREATE TABLE favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  title TEXT,
  source_name TEXT,
  cover TEXT,
  year TEXT,
  total_episodes INTEGER DEFAULT 0,
  save_time INTEGER NOT NULL DEFAULT 0,
  search_title TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
  UNIQUE (username, key)
);

CREATE TABLE search_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  keyword TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE
);

CREATE TABLE skip_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  key TEXT NOT NULL,
  source TEXT,
  video_id TEXT,
  title TEXT,
  segments TEXT NOT NULL DEFAULT '[]',
  updated_time INTEGER NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (username) REFERENCES users(username) ON DELETE CASCADE,
  UNIQUE (username, key)
);

CREATE TABLE IF NOT EXISTS admin_configs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key TEXT UNIQUE NOT NULL,
  config_value TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 旧密码哈希算法与当前 PBKDF2 格式不兼容。该格式会被识别为哈希，
-- 但 verifyPassword 必定失败，因此不会退化成明文密码比较。
INSERT INTO users (id, username, password, created_at, updated_at)
SELECT
  id,
  username,
  'pbkdf2$0$invalid$invalid',
  COALESCE(created_at, CURRENT_TIMESTAMP),
  COALESCE(last_login, created_at, CURRENT_TIMESTAMP)
FROM _legacy_users;

INSERT INTO user_settings (id, username, settings, updated_time, created_at, updated_at)
SELECT
  id,
  username,
  json_object(
    'filter_adult_content', json(CASE WHEN COALESCE(filter_adult_content, 1) <> 0 THEN 'true' ELSE 'false' END),
    'can_disable_filter', json(CASE WHEN COALESCE(can_disable_filter, 1) <> 0 THEN 'true' ELSE 'false' END),
    'managed_by_admin', json(CASE WHEN COALESCE(managed_by_admin, 0) <> 0 THEN 'true' ELSE 'false' END),
    'last_filter_change', last_filter_change,
    'theme', 'auto',
    'language', 'zh-CN',
    'auto_play', json('false'),
    'video_quality', 'auto'
  ),
  COALESCE(CAST(strftime('%s', updated_at) AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  COALESCE(created_at, CURRENT_TIMESTAMP),
  COALESCE(updated_at, CURRENT_TIMESTAMP)
FROM _legacy_user_settings;

INSERT INTO play_records (
  id, username, key, title, source_name, cover, year,
  index_episode, total_episodes, play_time, total_time, save_time,
  search_title, created_at, updated_at
)
SELECT
  id,
  username,
  'legacy+' || video_id,
  video_title,
  'legacy',
  video_cover,
  NULL,
  COALESCE(episode_index, 0),
  0,
  COALESCE(current_time, 0),
  COALESCE(duration, 0),
  COALESCE(CAST(strftime('%s', last_watched) AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  NULL,
  COALESCE(created_at, CURRENT_TIMESTAMP),
  COALESCE(updated_at, CURRENT_TIMESTAMP)
FROM _legacy_play_records;

INSERT INTO favorites (
  id, username, key, title, source_name, cover, year,
  total_episodes, save_time, search_title, created_at, updated_at
)
SELECT
  id,
  username,
  'legacy+' || video_id,
  video_title,
  'legacy',
  video_cover,
  year,
  0,
  COALESCE(CAST(strftime('%s', added_at) AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  NULL,
  COALESCE(added_at, CURRENT_TIMESTAMP),
  COALESCE(added_at, CURRENT_TIMESTAMP)
FROM _legacy_favorites;

INSERT INTO search_history (id, username, keyword, created_at)
SELECT
  id,
  username,
  keyword,
  COALESCE(search_time, CURRENT_TIMESTAMP)
FROM _legacy_search_history;

INSERT INTO skip_configs (
  id, username, key, source, video_id, title, segments,
  updated_time, created_at, updated_at
)
SELECT
  id,
  username,
  'legacy+' || video_id,
  'legacy',
  video_id,
  NULL,
  json_object(
    'start', COALESCE(skip_start, 0),
    'end', COALESCE(skip_end, 0),
    'type', 'opening',
    'title', '旧版跳过区间',
    'autoSkip', json('true'),
    'autoNextEpisode', json('false')
  ),
  COALESCE(CAST(strftime('%s', updated_at) AS INTEGER) * 1000, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  COALESCE(created_at, CURRENT_TIMESTAMP),
  COALESCE(updated_at, CURRENT_TIMESTAMP)
FROM _legacy_skip_configs;

DROP TABLE _legacy_user_settings;
DROP TABLE _legacy_play_records;
DROP TABLE _legacy_favorites;
DROP TABLE _legacy_search_history;
DROP TABLE _legacy_skip_configs;
DROP TABLE _legacy_users;

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_user_settings_username ON user_settings(username);
CREATE INDEX IF NOT EXISTS idx_play_records_username ON play_records(username);
CREATE INDEX IF NOT EXISTS idx_play_records_save_time ON play_records(save_time);
CREATE INDEX IF NOT EXISTS idx_favorites_username ON favorites(username);
CREATE INDEX IF NOT EXISTS idx_favorites_save_time ON favorites(save_time);
CREATE INDEX IF NOT EXISTS idx_search_history_username ON search_history(username);
CREATE INDEX IF NOT EXISTS idx_search_history_created_at ON search_history(created_at);
CREATE INDEX IF NOT EXISTS idx_skip_configs_username ON skip_configs(username);

CREATE TRIGGER IF NOT EXISTS update_user_settings_timestamp
AFTER UPDATE ON user_settings
FOR EACH ROW
BEGIN
  UPDATE user_settings SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_play_records_timestamp
AFTER UPDATE ON play_records
FOR EACH ROW
BEGIN
  UPDATE play_records SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_favorites_timestamp
AFTER UPDATE ON favorites
FOR EACH ROW
BEGIN
  UPDATE favorites SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_skip_configs_timestamp
AFTER UPDATE ON skip_configs
FOR EACH ROW
BEGIN
  UPDATE skip_configs SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

CREATE TRIGGER IF NOT EXISTS update_admin_configs_timestamp
AFTER UPDATE ON admin_configs
FOR EACH ROW
BEGIN
  UPDATE admin_configs SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

INSERT OR IGNORE INTO admin_configs (config_key, config_value, description) VALUES
  ('site_name', 'KatelyaTV', '站点名称'),
  ('site_description', '高性能影视播放平台', '站点描述'),
  ('enable_register', 'true', '是否允许用户注册'),
  ('max_users', '100', '最大用户数量'),
  ('cache_ttl', '3600', '缓存时间（秒）');

COMMIT;

PRAGMA defer_foreign_keys = OFF;
