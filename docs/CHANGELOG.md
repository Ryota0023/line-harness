# Changelog

## v0.2.1 (2026-03-30)

### 仕様変更・バグ修正

#### ポート変更
- Web（Next.js）のポートを **3001 → 3002** に変更
  - X投稿自動化システムが3001を使用しているため競合を回避
  - `apps/web/package.json` の `dev` スクリプトを修正
  - 起動ボタン.app（AppleScript）も3002に更新済み

#### 配信予約バグ修正（重要）
- **配信予約したブロードキャストが即時送信されてしまうバグを修正**
  - 原因: `broadcast-form.tsx` で `sendNow` フラグの確認なしに `sendSegment` を呼び出していた
  - 修正: `form.sendNow &&` ガードを追加し、予約時は送信しないよう変更

#### マルチタグ AND/OR セグメント対応（新機能）
- ブロードキャストで複数タグを選択する際に **「A かつ B（AND）」「A または B（OR）」** を明示選択できるUIを追加
- DBに `target_conditions TEXT` カラムを追加（migration `012_broadcast_conditions.sql`）
  ```sql
  ALTER TABLE broadcasts ADD COLUMN target_conditions TEXT;
  ```
- Cron（定期実行）パスでも `buildSegmentQuery` を使ってセグメント条件を正しく処理
- Cloudflare D1リモートへのマイグレーション適用済み

#### マルチアカウント配信分離の修正
- Cronで全アカウント共通のデータが配信される問題を修正
- `lineAccountId` をシナリオ配信・リマインダー配信・ブロードキャスト配信のすべてに引き渡してSQLでフィルタリング

#### ブロードキャスト二重送信の防止
- 複数のWorkerインスタンスが同じ予約ブロードキャストを同時取得する競合状態を修正
- `claimBroadcastForSending`（アトミックUPDATE）で排他制御を実装

#### その他バグ修正
- シナリオ配信ウィンドウ: 21:00 → **23:00** に拡大
- フレックスメッセージの altText（通知文言）を本文から自動抽出するよう修正
- フォロー解除済みフレンドへのリマインダーを自動キャンセルするよう修正

### Upgrade（マイグレーション適用）
```bash
wrangler d1 execute line-crm --file=packages/db/migrations/012_broadcast_conditions.sql --remote
```
※ 既にリモートD1への適用済み

---

## v0.2.0 (2026-03-25)

### Breaking Changes
- **DB Schema**: `line_account_id` column added to `friends`, `scenarios`, `broadcasts`, `reminders`, `automations`, `chats`
- **DB Schema**: `login_channel_id`, `login_channel_secret`, `liff_id` columns added to `line_accounts`
- **Timestamps**: All timestamps standardized to JST (+09:00). Existing UTC data is compatible via epoch comparison.

### Upgrade
```bash
wrangler d1 execute line-crm --file=packages/db/migrations/008_multi_account.sql --remote
```

### New Features
- **Multi-account support** — Webhook routing, cron delivery, and admin UI per LINE account
- **Account switcher UI** — Global dropdown in sidebar, all pages filter by selected account
- **Cross-provider UUID linking** — `?uid=` param in `/auth/line` for automatic identity linking across providers
- **Template variable expansion** — `{{name}}`, `{{uid}}`, `{{auth_url:CHANNEL_ID}}` in scenario messages
- **Delivery window** — 9:00-23:00 JST enforcement, per-user preferred hour via "配信時間はN時"
- **replyMessage for welcome** — First step (delay=0) uses free replyMessage instead of pushMessage
- **Bot profile in admin** — Account cards show LINE profile picture, display name, basic ID
- **Account stats** — Per-account friend count, active scenarios, monthly message count
- **GitHub Actions CI/CD** — Auto-deploy Worker on push to main
- **OAuth direct redirect** — `/auth/line` redirects to LINE Login OAuth directly (no LIFF needed)
- **Friend-add redirect** — After OAuth callback, auto-redirect to `line.me/R/ti/p/{basicId}`

### Bug Fixes
- JST timestamp standardization (was UTC, causing wrong delivery times)
- Auth unification (affiliates page + login fallback URL)
- Calendar slot time calculation (was offset by 9 hours)
- ID token verification using correct login channel for multi-account

## v0.1.0 (2026-03-22)

### Initial Release
- Step delivery (scenarios with delay_minutes timing)
- Broadcasts (scheduled, segmented, batch sending)
- Tag-based segmentation
- Rich menu management
- Forms & LIFF
- Tracked links
- Reminders
- Lead scoring
- IF-THEN automation engine
- Webhooks (incoming/outgoing) + notifications
- Operator chat + auto-reply
- Conversion tracking + affiliate system
- Multi-account tables (line_accounts)
- TypeScript SDK (41 tests)
- OpenAPI/Swagger docs
- Admin panel (Next.js 15)
