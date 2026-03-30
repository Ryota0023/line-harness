-- Migration 012: Store multi-tag segment conditions on broadcasts
-- Enables scheduled delivery with AND/OR tag filtering
-- Run: wrangler d1 execute line-crm --file=packages/db/migrations/012_broadcast_conditions.sql --remote

ALTER TABLE broadcasts ADD COLUMN target_conditions TEXT;
