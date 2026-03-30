'use client'

import { useState } from 'react'

export type MessageBlock =
  | { type: 'text'; content: string }
  | { type: 'image'; content: string }
  | { type: 'carousel'; content: string } // Flex carousel JSON

export interface CarouselSlide {
  imageUrl: string
  title: string
  body: string
  buttonLabel: string
  buttonUrl: string
}

const TAG_CATEGORIES_FLAT = ['男性', '女性', '10代', '20代', '30代', '40代', '50代', '60代以上']

// カルーセルスライドからFlex JSONを生成
export function buildCarouselFlex(slides: CarouselSlide[]): string {
  const bubbles = slides.map((s) => ({
    type: 'bubble',
    hero: s.imageUrl ? {
      type: 'image',
      url: s.imageUrl,
      size: 'full',
      aspectRatio: '20:13',
      aspectMode: 'cover',
    } : undefined,
    body: {
      type: 'box',
      layout: 'vertical',
      contents: [
        s.title ? { type: 'text', text: s.title, weight: 'bold', size: 'md', wrap: true } : null,
        s.body ? { type: 'text', text: s.body, size: 'sm', color: '#666666', wrap: true, margin: 'sm' } : null,
      ].filter(Boolean),
    },
    footer: s.buttonLabel && s.buttonUrl ? {
      type: 'box',
      layout: 'vertical',
      contents: [{
        type: 'button',
        style: 'primary',
        color: '#06C755',
        action: { type: 'uri', label: s.buttonLabel, uri: s.buttonUrl },
      }],
    } : undefined,
  }))
  return JSON.stringify({ type: 'carousel', contents: bubbles })
}

function TextBlock({ block, onChange }: { block: { type: 'text'; content: string }; onChange: (b: MessageBlock) => void }) {
  return (
    <textarea
      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-y"
      rows={4}
      placeholder="テキストメッセージを入力..."
      value={block.content}
      onChange={(e) => onChange({ type: 'text', content: e.target.value })}
    />
  )
}

function ImageBlock({ block, onChange }: { block: { type: 'image'; content: string }; onChange: (b: MessageBlock) => void }) {
  let parsed: { originalContentUrl?: string; previewImageUrl?: string } = {}
  try { parsed = JSON.parse(block.content) } catch { /* ok */ }

  const update = (orig: string, prev: string) =>
    onChange({ type: 'image', content: JSON.stringify({ originalContentUrl: orig, previewImageUrl: prev || orig }) })

  return (
    <div className="space-y-2">
      <div>
        <label className="text-xs text-gray-500 mb-1 block">画像URL</label>
        <input
          type="url"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="https://example.com/image.jpg"
          value={parsed.originalContentUrl ?? ''}
          onChange={(e) => update(e.target.value, parsed.previewImageUrl ?? '')}
        />
      </div>
      <div>
        <label className="text-xs text-gray-500 mb-1 block">プレビュー画像URL（省略可）</label>
        <input
          type="url"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          placeholder="空欄で元画像と同じ"
          value={parsed.previewImageUrl ?? ''}
          onChange={(e) => update(parsed.originalContentUrl ?? '', e.target.value)}
        />
      </div>
      {parsed.originalContentUrl && (
        <img src={parsed.originalContentUrl} alt="preview" className="h-24 rounded-lg object-cover border border-gray-200" />
      )}
    </div>
  )
}

export function CarouselBlock({ block, onChange }: { block: { type: 'carousel'; content: string }; onChange: (b: MessageBlock) => void }) {
  const parseSlides = (): CarouselSlide[] => {
    try {
      const flex = JSON.parse(block.content)
      return (flex.contents ?? []).map((b: Record<string, unknown>) => {
        const hero = b.hero as Record<string, unknown> | undefined
        const body = b.body as { contents?: Array<{ text?: string }> } | undefined
        const footer = b.footer as { contents?: Array<{ action?: { label?: string; uri?: string } }> } | undefined
        return {
          imageUrl: (hero?.url as string) ?? '',
          title: body?.contents?.[0]?.text ?? '',
          body: body?.contents?.[1]?.text ?? '',
          buttonLabel: footer?.contents?.[0]?.action?.label ?? '',
          buttonUrl: footer?.contents?.[0]?.action?.uri ?? '',
        }
      })
    } catch {
      return [{ imageUrl: '', title: '', body: '', buttonLabel: '詳細はこちら', buttonUrl: '' }]
    }
  }

  const [slides, setSlides] = useState<CarouselSlide[]>(parseSlides())

  const updateSlide = (i: number, updated: CarouselSlide) => {
    const next = slides.map((s, idx) => (idx === i ? updated : s))
    setSlides(next)
    onChange({ type: 'carousel', content: buildCarouselFlex(next) })
  }

  const addSlide = () => {
    const next = [...slides, { imageUrl: '', title: '', body: '', buttonLabel: '詳細はこちら', buttonUrl: '' }]
    setSlides(next)
    onChange({ type: 'carousel', content: buildCarouselFlex(next) })
  }

  const removeSlide = (i: number) => {
    const next = slides.filter((_, idx) => idx !== i)
    setSlides(next)
    onChange({ type: 'carousel', content: buildCarouselFlex(next) })
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-2">
        {slides.map((slide, i) => (
          <div key={i} className="min-w-[220px] border border-gray-200 rounded-lg bg-white p-3 space-y-2 flex-shrink-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-gray-500">スライド {i + 1}</span>
              {slides.length > 1 && (
                <button onClick={() => removeSlide(i)} className="text-xs text-red-400 hover:text-red-600">削除</button>
              )}
            </div>
            <input
              type="url"
              className="w-full border border-gray-200 rounded px-2 py-1 text-xs"
              placeholder="画像URL"
              value={slide.imageUrl}
              onChange={(e) => updateSlide(i, { ...slide, imageUrl: e.target.value })}
            />
            {slide.imageUrl && (
              <img src={slide.imageUrl} alt="slide" className="w-full h-20 object-cover rounded" />
            )}
            <input
              type="text"
              className="w-full border border-gray-200 rounded px-2 py-1 text-xs"
              placeholder="タイトル"
              value={slide.title}
              onChange={(e) => updateSlide(i, { ...slide, title: e.target.value })}
            />
            <textarea
              className="w-full border border-gray-200 rounded px-2 py-1 text-xs resize-none"
              rows={2}
              placeholder="説明文"
              value={slide.body}
              onChange={(e) => updateSlide(i, { ...slide, body: e.target.value })}
            />
            <input
              type="text"
              className="w-full border border-gray-200 rounded px-2 py-1 text-xs"
              placeholder="ボタンラベル"
              value={slide.buttonLabel}
              onChange={(e) => updateSlide(i, { ...slide, buttonLabel: e.target.value })}
            />
            <input
              type="url"
              className="w-full border border-gray-200 rounded px-2 py-1 text-xs"
              placeholder="ボタンリンクURL"
              value={slide.buttonUrl}
              onChange={(e) => updateSlide(i, { ...slide, buttonUrl: e.target.value })}
            />
          </div>
        ))}
        {slides.length < 10 && (
          <button
            onClick={addSlide}
            className="min-w-[80px] h-[180px] flex-shrink-0 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 hover:border-green-400 hover:text-green-500 transition-colors flex flex-col items-center justify-center gap-1"
          >
            <span className="text-2xl">+</span>
            <span className="text-xs">追加</span>
          </button>
        )}
      </div>
      <p className="text-xs text-gray-400">※ 最大10枚まで。LINEのカードタイプメッセージ形式で送信されます。</p>
    </div>
  )
}

const BLOCK_TYPE_LABELS: Record<string, string> = {
  text: 'テキスト',
  image: '画像',
  carousel: 'スライダー（カルーセル）',
}

const BLOCK_ICONS: Record<string, string> = {
  text: '📝',
  image: '🖼',
  carousel: '🎠',
}

interface MessageBlockBuilderProps {
  blocks: MessageBlock[]
  onChange: (blocks: MessageBlock[]) => void
}

export default function MessageBlockBuilder({ blocks, onChange }: MessageBlockBuilderProps) {
  const addBlock = (type: MessageBlock['type']) => {
    let defaultContent = ''
    if (type === 'carousel') {
      defaultContent = buildCarouselFlex([{ imageUrl: '', title: '', body: '', buttonLabel: '詳細はこちら', buttonUrl: '' }])
    }
    onChange([...blocks, { type, content: defaultContent } as MessageBlock])
  }

  const updateBlock = (i: number, updated: MessageBlock) => {
    onChange(blocks.map((b, idx) => (idx === i ? updated : b)))
  }

  const removeBlock = (i: number) => {
    onChange(blocks.filter((_, idx) => idx !== i))
  }

  const moveBlock = (i: number, dir: -1 | 1) => {
    const next = [...blocks]
    const target = i + dir
    if (target < 0 || target >= next.length) return
    ;[next[i], next[target]] = [next[target], next[i]]
    onChange(next)
  }

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => (
        <div key={i} className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden">
          {/* ブロックヘッダー */}
          <div className="flex items-center justify-between px-3 py-2 bg-white border-b border-gray-200">
            <span className="text-xs font-semibold text-gray-600">
              {BLOCK_ICONS[block.type]} {BLOCK_TYPE_LABELS[block.type]}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => moveBlock(i, -1)}
                disabled={i === 0}
                className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                title="上へ"
              >↑</button>
              <button
                onClick={() => moveBlock(i, 1)}
                disabled={i === blocks.length - 1}
                className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                title="下へ"
              >↓</button>
              <button
                onClick={() => removeBlock(i)}
                className="p-1 text-red-400 hover:text-red-600 ml-1"
                title="削除"
              >×</button>
            </div>
          </div>
          {/* ブロック本体 */}
          <div className="p-3">
            {block.type === 'text' && <TextBlock block={block} onChange={(b) => updateBlock(i, b)} />}
            {block.type === 'image' && <ImageBlock block={block} onChange={(b) => updateBlock(i, b)} />}
            {block.type === 'carousel' && <CarouselBlock block={block} onChange={(b) => updateBlock(i, b)} />}
          </div>
        </div>
      ))}

      {/* ブロック追加ボタン */}
      {blocks.length < 5 && (
        <div className="flex flex-wrap gap-2">
          {(['text', 'image', 'carousel'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => addBlock(type)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-dashed border-gray-300 rounded-lg text-gray-500 hover:border-green-400 hover:text-green-600 transition-colors"
            >
              <span>+</span>
              {BLOCK_ICONS[type]} {BLOCK_TYPE_LABELS[type]}を追加
            </button>
          ))}
        </div>
      )}
      {blocks.length >= 5 && (
        <p className="text-xs text-gray-400">※ LINEの仕様上、1回の配信で最大5ブロックまでです。</p>
      )}
    </div>
  )
}
