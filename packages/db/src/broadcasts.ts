import { jstNow } from './utils.js';
export type BroadcastTargetType = 'all' | 'tag';
export type BroadcastStatus = 'draft' | 'scheduled' | 'sending' | 'sent';
export type BroadcastMessageType = 'text' | 'image' | 'flex' | 'carousel' | 'multi';

export interface Broadcast {
  id: string;
  title: string;
  message_type: BroadcastMessageType;
  message_content: string;
  target_type: BroadcastTargetType;
  target_tag_id: string | null;
  /** JSON-serialized SegmentCondition for multi-tag AND/OR filtering */
  target_conditions: string | null;
  status: BroadcastStatus;
  scheduled_at: string | null;
  sent_at: string | null;
  total_count: number;
  success_count: number;
  created_at: string;
}

export async function getBroadcasts(db: D1Database): Promise<Broadcast[]> {
  const result = await db
    .prepare(`SELECT * FROM broadcasts ORDER BY created_at DESC`)
    .all<Broadcast>();
  return result.results;
}

export async function getBroadcastById(
  db: D1Database,
  id: string,
): Promise<Broadcast | null> {
  return db
    .prepare(`SELECT * FROM broadcasts WHERE id = ?`)
    .bind(id)
    .first<Broadcast>();
}

export interface CreateBroadcastInput {
  title: string;
  messageType: BroadcastMessageType;
  messageContent: string;
  targetType: BroadcastTargetType;
  targetTagId?: string | null;
  /** JSON-serialized SegmentCondition for multi-tag AND/OR filtering */
  targetConditions?: string | null;
  scheduledAt?: string | null;
}

export async function createBroadcast(
  db: D1Database,
  input: CreateBroadcastInput,
): Promise<Broadcast> {
  const id = crypto.randomUUID();
  const now = jstNow();

  const initialStatus: BroadcastStatus = input.scheduledAt ? 'scheduled' : 'draft';

  await db
    .prepare(
      `INSERT INTO broadcasts
         (id, title, message_type, message_content, target_type, target_tag_id, target_conditions, status, scheduled_at, sent_at, total_count, success_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, 0, ?)`,
    )
    .bind(
      id,
      input.title,
      input.messageType,
      input.messageContent,
      input.targetType,
      input.targetTagId ?? null,
      input.targetConditions ?? null,
      initialStatus,
      input.scheduledAt ?? null,
      now,
    )
    .run();

  return (await getBroadcastById(db, id))!;
}

export type UpdateBroadcastInput = Partial<
  Pick<
    Broadcast,
    | 'title'
    | 'message_type'
    | 'message_content'
    | 'target_type'
    | 'target_tag_id'
    | 'status'
    | 'scheduled_at'
  >
>;

export async function updateBroadcast(
  db: D1Database,
  id: string,
  updates: UpdateBroadcastInput,
): Promise<Broadcast | null> {
  const fields: string[] = [];
  const values: unknown[] = [];

  if (updates.title !== undefined) {
    fields.push('title = ?');
    values.push(updates.title);
  }
  if (updates.message_type !== undefined) {
    fields.push('message_type = ?');
    values.push(updates.message_type);
  }
  if (updates.message_content !== undefined) {
    fields.push('message_content = ?');
    values.push(updates.message_content);
  }
  if (updates.target_type !== undefined) {
    fields.push('target_type = ?');
    values.push(updates.target_type);
  }
  if (updates.target_tag_id !== undefined) {
    fields.push('target_tag_id = ?');
    values.push(updates.target_tag_id);
  }
  if (updates.status !== undefined) {
    fields.push('status = ?');
    values.push(updates.status);
  }
  if (updates.scheduled_at !== undefined) {
    fields.push('scheduled_at = ?');
    values.push(updates.scheduled_at);
  }

  if (fields.length > 0) {
    values.push(id);
    await db
      .prepare(`UPDATE broadcasts SET ${fields.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();
  }

  return getBroadcastById(db, id);
}

export async function deleteBroadcast(db: D1Database, id: string): Promise<void> {
  await db.prepare(`DELETE FROM broadcasts WHERE id = ?`).bind(id).run();
}

export interface BroadcastStatusCounts {
  totalCount?: number;
  successCount?: number;
}

/**
 * Atomically claim a broadcast for sending: updates status from 'scheduled' → 'sending'
 * only if it is still 'scheduled'. Returns true if this worker won the claim.
 * Prevents double-send when multiple Worker instances run the same cron simultaneously.
 */
export async function claimBroadcastForSending(db: D1Database, id: string): Promise<boolean> {
  const result = await db
    .prepare(`UPDATE broadcasts SET status = 'sending' WHERE id = ? AND status = 'scheduled'`)
    .bind(id)
    .run();
  return (result.meta.changes ?? 0) > 0;
}

/**
 * Fetch only scheduled broadcasts whose scheduled_at has passed, scoped to a LINE account.
 * lineAccountId=null targets the default env account (line_account_id IS NULL rows).
 */
export async function getScheduledBroadcasts(
  db: D1Database,
  lineAccountId?: string | null,
): Promise<Broadcast[]> {
  const nowMs = Date.now();
  let all;
  if (lineAccountId == null) {
    all = await db
      .prepare(
        `SELECT * FROM broadcasts
         WHERE status = 'scheduled'
           AND scheduled_at IS NOT NULL
           AND line_account_id IS NULL`,
      )
      .all<Broadcast>();
  } else {
    all = await db
      .prepare(
        `SELECT * FROM broadcasts
         WHERE status = 'scheduled'
           AND scheduled_at IS NOT NULL
           AND line_account_id = ?`,
      )
      .bind(lineAccountId)
      .all<Broadcast>();
  }
  return all.results.filter((b) => new Date(b.scheduled_at!).getTime() <= nowMs);
}

export async function updateBroadcastStatus(
  db: D1Database,
  id: string,
  status: BroadcastStatus,
  counts?: BroadcastStatusCounts,
): Promise<void> {
  const fields: string[] = ['status = ?'];
  const values: unknown[] = [status];

  if (status === 'sent') {
    fields.push('sent_at = ?');
    values.push(jstNow());
  }
  if (counts?.totalCount !== undefined) {
    fields.push('total_count = ?');
    values.push(counts.totalCount);
  }
  if (counts?.successCount !== undefined) {
    fields.push('success_count = ?');
    values.push(counts.successCount);
  }

  values.push(id);
  await db
    .prepare(`UPDATE broadcasts SET ${fields.join(', ')} WHERE id = ?`)
    .bind(...values)
    .run();
}
