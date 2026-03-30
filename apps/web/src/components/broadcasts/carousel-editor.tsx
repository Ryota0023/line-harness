'use client'

import { useState, useRef } from 'react'
import { buildCarouselFlex } from './message-block-builder'
import type { CarouselSlide } from './message-block-builder'

const WORKER_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8787'

function getApiKey(): string {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('lh_api_key')
    if (stored) return stored
  }
  return process.env.NEXT_PUBLIC_API_KEY ?? ''
}

// ============================================================
// 画像アップロードエリア
// ============================================================
function ImageUploader({
  value,
  onChange,
}: {
  value: string
  onChange: (url: string) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const uploadFile = async (file: File) => {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch(`${WORKER_URL}/api/images/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${getApiKey()}` },
        body: formData,
      })
      const json = await res.json<{ success: boolean; data?: { url: string }; error?: string }>()
      if (json.success && json.data?.url) {
        onChange(json.data.url)
      } else {
        alert(json.error ?? 'アップロードに失敗しました')
      }
    } catch {
      alert('アップロードに失敗しました')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) uploadFile(file)
  }

  return (
    <div className="space-y-2">
      {/* ドラッグ＆ドロップエリア */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onClick={() => inputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center h-36 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
          dragOver
            ? 'border-green-400 bg-green-50'
            : value
            ? 'border-gray-200 bg-gray-50'
            : 'border-gray-300 bg-white hover:border-green-400 hover:bg-green-50'
        }`}
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-gray-400">アップロード中...</p>
          </div>
        ) : value ? (
          <img
            src={value}
            alt="slide"
            className="w-full h-full object-cover rounded-xl"
          />
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-gray-400">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <p className="text-xs font-medium">クリックまたはドラッグで画像をアップロード</p>
            <p className="text-xs">JPG / PNG / GIF / WebP ・ 最大5MB</p>
          </div>
        )}

        {/* 変更ボタン（画像がある時） */}
        {value && !uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/30 rounded-xl transition-colors group">
            <span className="text-xs text-white font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 py-1 rounded">
              画像を変更
            </span>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) uploadFile(file)
          e.target.value = ''
        }}
      />

      {/* URLで直接指定も可能 */}
      <div className="flex gap-1.5 items-center">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-gray-400">またはURLで指定</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>
      <input
        type="url"
        className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
        placeholder="https://example.com/image.jpg"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

// ============================================================
// LINEスタイルカルーセルプレビュー
// ============================================================
function CarouselPreview({ slides }: { slides: CarouselSlide[] }) {
  const [activeIdx, setActiveIdx] = useState(0)

  if (slides.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-100 rounded-2xl text-gray-400 text-xs">
        スライドを追加するとプレビューが表示されます
      </div>
    )
  }

  const slide = slides[activeIdx] ?? slides[0]

  return (
    <div className="space-y-3">
      {/* スマホフレーム */}
      <div className="mx-auto w-[220px]">
        {/* LINEチャット背景 */}
        <div className="bg-[#8FBDD8] rounded-2xl p-3 shadow-md">
          {/* バブル */}
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm w-full">
            {/* 画像エリア */}
            <div className="w-full h-32 bg-gray-200 overflow-hidden">
              {slide.imageUrl ? (
                <img src={slide.imageUrl} alt={slide.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
            </div>

            {/* テキストエリア */}
            <div className="p-3 space-y-1">
              {slide.title && (
                <p className="text-xs font-bold text-gray-900 leading-snug">{slide.title}</p>
              )}
              {slide.body && (
                <p className="text-[10px] text-gray-500 leading-relaxed">{slide.body}</p>
              )}
            </div>

            {/* ボタン */}
            {slide.buttonLabel && (
              <div className="px-3 pb-3">
                <div
                  className="w-full py-2 text-center text-xs font-semibold text-white rounded-lg"
                  style={{ backgroundColor: '#06C755' }}
                >
                  {slide.buttonLabel}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* スライドインジケーター */}
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setActiveIdx(i)}
              className={`transition-all rounded-full ${
                i === activeIdx ? 'w-4 h-2 bg-green-500' : 'w-2 h-2 bg-gray-300 hover:bg-gray-400'
              }`}
            />
          ))}
        </div>
      )}

      <p className="text-center text-xs text-gray-400">
        {slides.length > 1 ? `${activeIdx + 1} / ${slides.length} スライド` : ''}
      </p>
    </div>
  )
}

// ============================================================
// メインのカルーセルエディタ
// ============================================================
interface CarouselEditorProps {
  value: string        // buildCarouselFlex() で生成したJSON
  onChange: (json: string) => void
}

function parseSlides(json: string): CarouselSlide[] {
  try {
    const flex = JSON.parse(json)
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

export default function CarouselEditor({ value, onChange }: CarouselEditorProps) {
  const [slides, setSlides] = useState<CarouselSlide[]>(() => parseSlides(value))
  const [activeSlide, setActiveSlide] = useState(0)

  const updateSlides = (next: CarouselSlide[]) => {
    setSlides(next)
    onChange(buildCarouselFlex(next))
  }

  const updateSlide = (i: number, updated: CarouselSlide) => {
    updateSlides(slides.map((s, idx) => (idx === i ? updated : s)))
  }

  const addSlide = () => {
    if (slides.length >= 10) return
    const next = [...slides, { imageUrl: '', title: '', body: '', buttonLabel: '詳細はこちら', buttonUrl: '' }]
    updateSlides(next)
    setActiveSlide(next.length - 1)
  }

  const removeSlide = (i: number) => {
    if (slides.length <= 1) return
    const next = slides.filter((_, idx) => idx !== i)
    updateSlides(next)
    setActiveSlide(Math.min(activeSlide, next.length - 1))
  }

  const moveSlide = (i: number, dir: -1 | 1) => {
    const target = i + dir
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    ;[next[i], next[target]] = [next[target], next[i]]
    updateSlides(next)
    setActiveSlide(target)
  }

  const slide = slides[activeSlide] ?? slides[0]

  return (
    <div className="flex gap-6 items-start">

      {/* 左：スライド一覧 ＋ エディタ */}
      <div className="flex-1 space-y-4 min-w-0">

        {/* スライドタブ */}
        <div className="flex items-center gap-2 flex-wrap">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveSlide(i)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                i === activeSlide
                  ? 'bg-green-50 border-green-500 text-green-700'
                  : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {s.imageUrl ? (
                <img src={s.imageUrl} alt="" className="w-4 h-4 rounded object-cover" />
              ) : (
                <span className="w-4 h-4 rounded bg-gray-200 flex-shrink-0" />
              )}
              スライド {i + 1}
            </button>
          ))}
          {slides.length < 10 && (
            <button
              type="button"
              onClick={addSlide}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-dashed border-gray-300 text-gray-500 rounded-lg hover:border-green-400 hover:text-green-600 transition-colors"
            >
              <span className="text-base leading-none">+</span> スライド追加
            </button>
          )}
        </div>

        {/* アクティブスライドのエディタ */}
        <div className="border border-gray-200 rounded-xl bg-white overflow-hidden">
          {/* スライドヘッダー */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-200">
            <span className="text-xs font-semibold text-gray-700">スライド {activeSlide + 1} を編集</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => moveSlide(activeSlide, -1)}
                disabled={activeSlide === 0}
                className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs"
                title="左へ移動"
              >←</button>
              <button
                type="button"
                onClick={() => moveSlide(activeSlide, 1)}
                disabled={activeSlide === slides.length - 1}
                className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs"
                title="右へ移動"
              >→</button>
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSlide(activeSlide)}
                  className="ml-1 p-1 text-red-400 hover:text-red-600 text-xs"
                  title="このスライドを削除"
                >削除</button>
              )}
            </div>
          </div>

          <div className="p-4 space-y-4">
            {/* 画像アップロード */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">画像</label>
              <ImageUploader
                value={slide.imageUrl}
                onChange={(url) => updateSlide(activeSlide, { ...slide, imageUrl: url })}
              />
            </div>

            {/* タイトル */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">タイトル</label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="例: 腰痛改善コース"
                value={slide.title}
                onChange={(e) => updateSlide(activeSlide, { ...slide, title: e.target.value })}
              />
            </div>

            {/* 説明文 */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">説明文</label>
              <textarea
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                rows={2}
                placeholder="例: 慢性腰痛でお悩みの方へ。丁寧なカウンセリングから始めます。"
                value={slide.body}
                onChange={(e) => updateSlide(activeSlide, { ...slide, body: e.target.value })}
              />
            </div>

            {/* ボタン */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">ボタンラベル</label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="詳細はこちら"
                  value={slide.buttonLabel}
                  onChange={(e) => updateSlide(activeSlide, { ...slide, buttonLabel: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">ボタンリンクURL</label>
                <input
                  type="url"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="https://example.com"
                  value={slide.buttonUrl}
                  onChange={(e) => updateSlide(activeSlide, { ...slide, buttonUrl: e.target.value })}
                />
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-gray-400">※ 最大10枚まで。LINEのカードタイプメッセージ形式で送信されます。</p>
      </div>

      {/* 右：プレビュー */}
      <div className="w-[260px] flex-shrink-0 space-y-3">
        <p className="text-xs font-semibold text-gray-600 text-center">📱 プレビュー</p>
        <CarouselPreview slides={slides} />
      </div>

    </div>
  )
}
