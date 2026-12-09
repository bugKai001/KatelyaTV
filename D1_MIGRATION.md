# Cloudflare D1 旧数据库迁移

本文用于把 KatelyaTV 的旧版 D1 数据库升级到当前结构。

> **先备份，再迁移。** 迁移脚本会重建表结构，且不能重复执行。

## 1. 先备份 D1

远程数据库：

```bash
npx wrangler d1 export katelyatv-db --remote --output backup-before-migration.sql
```

本地数据库：

```bash
npx wrangler d1 export katelyatv-db --local --output backup-before-migration.sql
```

建议先在本地或在临时 D1 数据库中完整演练一次，并确认备份文件非空、可以用于恢复。

## 2. 判断旧结构

当前有两个旧版结构对应的迁移脚本：

| 旧结构                                                              | 迁移脚本                                   |
| ------------------------------------------------------------------- | ------------------------------------------ |
| 旧版 `cloudflare-d1-init.sql`：`users.password_hash/salt/role`      | `scripts/d1-migrate-legacy-cloudflare.sql` |
| 旧版 `scripts/d1-init.sql`：各业务表使用 `user_id`、`record_key` 等 | `scripts/d1-migrate-legacy-scripts.sql`    |

可执行下面的查询辅助判断：

```sql
SELECT name, sql
FROM sqlite_master
WHERE type = 'table'
  AND name IN ('users', 'play_records', 'favorites', 'skip_configs')
ORDER BY name;

PRAGMA table_info(users);
PRAGMA table_info(play_records);
```

判断规则：

- `users` 有 `password_hash` 和 `salt`，使用 `d1-migrate-legacy-cloudflare.sql`。
- `play_records` 有 `user_id` 和 `record_key`，使用 `d1-migrate-legacy-scripts.sql`。
- 如果表结构已经是本文末尾的当前结构，不要执行迁移脚本。

## 3. 执行迁移

远程数据库：

```bash
npx wrangler d1 execute katelyatv-db --remote \
  --file=./scripts/d1-migrate-legacy-cloudflare.sql
```

或：

```bash
npx wrangler d1 execute katelyatv-db --remote \
  --file=./scripts/d1-migrate-legacy-scripts.sql
```

本地数据库把 `--remote` 换成 `--local`。

脚本会：

1. 暂存旧表；
2. 创建当前代码使用的表结构；
3. 尽量保留用户名、设置、播放记录、收藏、搜索历史和跳过配置；
4. 删除旧表并重建索引、触发器；
5. 保留旧 `admin_configs.main_config`（仅 `scripts` 旧结构）；
6. 迁移后执行外键一致性检查所需的表结构升级。

## 4. 旧用户密码必须重置

旧密码哈希算法与当前 PBKDF2 格式不兼容，因此迁移脚本统一写入：

```text
pbkdf2$0$invalid$invalid
```

该值会被识别为密码哈希，但任何密码验证都会失败，不会退化为明文密码比较。

迁移后，所有旧用户都需要由站长通过 `POST /api/admin/user` 重置密码：

```json
{
  "action": "changePassword",
  "targetUsername": "username",
  "targetPassword": "至少 8 位的临时密码"
}
```

请求必须携带有效的站长或管理员 HttpOnly 会话 Cookie。重置成功后请通知用户登录并修改临时密码。

## 5. 迁移后验证

```sql
PRAGMA foreign_key_check;

SELECT username, password FROM users;
SELECT username, settings, updated_time FROM user_settings;
SELECT username, key, title, save_time FROM play_records;
SELECT username, key, title FROM favorites;
SELECT username, keyword, created_at FROM search_history;
SELECT username, key, segments, updated_time FROM skip_configs;
```

检查要求：

- `PRAGMA foreign_key_check` 没有输出；
- `users.password` 全部为 `pbkdf2$0$invalid$invalid`；
- `user_settings.settings` 是有效 JSON；
- 播放记录、收藏、搜索历史、跳过配置仍有数据；
- 登录页、用户设置、播放历史、收藏和跳过片头片尾功能正常。

还需在 Cloudflare Pages 中确认 D1 绑定变量名为 `DB`，并确认 `NEXT_PUBLIC_STORAGE_TYPE=d1`。

## 6. 回滚

如果迁移失败或验证不通过：

1. 停止继续写入；
2. 在 Cloudflare D1 控制台或通过 Wrangler 恢复迁移前导出的 SQL；
3. 检查恢复后的数据和密码状态；
4. 修正迁移脚本后再演练。

## 7. 当前目标结构

当前初始化脚本以这两个文件为准：

- `scripts/d1-init.sql`
- `cloudflare-d1-init.sql`

全新数据库应直接执行：

```bash
npx wrangler d1 execute katelyatv-db --remote \
  --file=./scripts/d1-init.sql
```

当前核心表为：

- `users(username, password, created_at, updated_at)`
- `user_settings(username, settings JSON, updated_time, ...)`
- `play_records(username, key, title, source_name, ..., save_time, ...)`
- `favorites(username, key, title, source_name, ..., save_time, ...)`
- `search_history(username, keyword, created_at)`
- `skip_configs(username, key, source, video_id, segments JSON, ...)`
- `admin_configs(config_key, config_value, description, ...)`
