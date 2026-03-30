import { Hono } from 'hono';
import type { Env } from '../index.js';

const images = new Hono<Env>();

// POST /api/images/upload - 画像をKVに保存してURLを返す
images.post('/api/images/upload', async (c) => {
  try {
    const formData = await c.req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return c.json({ success: false, error: 'ファイルが見つかりません' }, 400);
    }

    // サイズ制限: 5MB
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ success: false, error: '画像サイズは5MB以内にしてください' }, 400);
    }

    // 許可するMIMEタイプ
    const allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return c.json({ success: false, error: 'JPG / PNG / GIF / WebP のみ対応しています' }, 400);
    }

    const id = crypto.randomUUID();
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    // KVにバイナリ保存（メタデータにcontent-typeを記録）
    await c.env.IMAGES.put(`img:${id}`, bytes, {
      metadata: { contentType: file.type, originalName: file.name },
      expirationTtl: 60 * 60 * 24 * 365, // 1年
    });

    const workerUrl = c.env.WORKER_URL || '';
    const imageUrl = `${workerUrl}/api/images/${id}`;

    return c.json({ success: true, data: { id, url: imageUrl } });
  } catch (err) {
    console.error('Image upload error:', err);
    return c.json({ success: false, error: 'アップロードに失敗しました' }, 500);
  }
});

// GET /api/images/:id - KVから画像を配信
images.get('/api/images/:id', async (c) => {
  try {
    const id = c.req.param('id');
    const { value, metadata } = await c.env.IMAGES.getWithMetadata<{ contentType: string }>(
      `img:${id}`,
      { type: 'arrayBuffer' }
    );

    if (!value) {
      return c.json({ error: 'Not found' }, 404);
    }

    const contentType = (metadata as { contentType?: string } | null)?.contentType || 'image/jpeg';

    return new Response(value as ArrayBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err) {
    console.error('Image serve error:', err);
    return c.json({ error: 'Internal error' }, 500);
  }
});

export { images };
