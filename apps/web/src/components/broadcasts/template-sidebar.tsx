'use client'

import { useState, useEffect } from 'react'
import { api } from '@/lib/api'
import type { MessageBlock } from './message-block-builder'
import { buildCarouselFlex } from './message-block-builder'

interface Template {
  id: string
  name: string
  content: string // JSON: MessageBlock[]
  createdAt: string
}

interface TemplateSidebarProps {
  currentBlocks: MessageBlock[]
  onInsert: (blocks: MessageBlock[]) => void
}

// ショートコードのサンプル定義
const SHORTCODES: { code: string; label: string; blocks: MessageBlock[] }[] = [
  {
    code: '[挨拶]',
    label: '挨拶文',
    blocks: [{ type: 'text', content: 'いつも整体院永華-EIKA-をご利用いただきありがとうございます。' }],
  },
  {
    code: '[予約案内]',
    label: '予約案内',
    blocks: [{ type: 'text', content: 'ご予約はこちらからどうぞ。\nhttps://example.com/reserve' }],
  },
  {
    code: '[キャンペーン]',
    label: 'キャンペーン',
    blocks: [
      { type: 'text', content: '🎉 期間限定キャンペーンのお知らせ 🎉\n\n今月中にご来院いただくと、次回施術料金が10%OFFになります！\n\nぜひこの機会にご利用ください。' },
    ],
  },
  {
    code: '[リマインダー]',
    label: 'ご来院リマインダー',
    blocks: [{ type: 'text', content: '明日のご予約のリマインドです。\nお時間になりましたらお越しください。\nご不明な点はお気軽にご連絡ください。' }],
  },
  {
    code: '[カルーセル見本]',
    label: 'カルーセル見本',
    blocks: [{
      type: 'carousel',
      content: buildCarouselFlex([
        { imageUrl: 'https://placehold.co/600x400?text=施術1', title: '腰痛改善コース', body: '慢性腰痛でお悩みの方へ。丁寧なカウンセリングから始めます。', buttonLabel: '詳細はこちら', buttonUrl: 'https://example.com' },
        { imageUrl: 'https://placehold.co/600x400?text=施術2', title: '肩こり改善コース', body: 'デスクワークによる肩こり・首こりを根本から改善します。', buttonLabel: '詳細はこちら', buttonUrl: 'https://example.com' },
      ]),
    }],
  },
]

const STORAGE_KEY = 'lh_broadcast_templates'

function loadTemplates(): Template[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
  } catch {
    return []
  }
}

function saveTemplates(templates: Template[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates))
}

export default function TemplateSidebar({ currentBlocks, onInsert }: TemplateSidebarProps) {
  const [templates, setTemplates] = useState<Template[]>([])
  const [saveName, setSaveName] = useState('')
  const [showSaveForm, setShowSaveForm] = useState(false)
  const [tab, setTab] = useState<'shortcode' | 'saved'>('shortcode')

  useEffect(() => {
    setTemplates(loadTemplates())
  }, [])

  const handleSave = () => {
    if (!saveName.trim() || currentBlocks.length === 0) return
    const newTemplate: Template = {
      id: crypto.randomUUID(),
      name: saveName.trim(),
      content: JSON.stringify(currentBlocks),
      createdAt: new Date().toISOString(),
    }
    const next = [newTemplate, ...templates]
    setTemplates(next)
    saveTemplates(next)
    setSaveName('')
    setShowSaveForm(false)
  }

  const handleDelete = (id: string) => {
    const next = templates.filter((t) => t.id !== id)
    setTemplates(next)
    saveTemplates(next)
  }

  const handleInsertTemplate = (template: Template) => {
    try {
      const blocks = JSON.parse(template.content) as MessageBlock[]
      onInsert(blocks)
    } catch { /* ok */ }
  }

  return (
    <div className="w-64 flex-shrink-0 border border-gray-200 rounded-lg bg-white h-fit sticky top-4">
      <div className="px-3 py-3 border-b border-gray-100">
        <p className="text-xs font-bold text-gray-700">配信テンプレート</p>
        <p className="text-xs text-gray-400 mt-0.5">クリックで現在の配信に挿入</p>
      </div>

      {/* タブ */}
      <div className="flex border-b border-gray-100">
        <button
          onClick={() => setTab('shortcode')}
          className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === 'shortcode' ? 'text-green-600 border-b-2 border-green-500' : 'text-gray-500 hover:text-gray-700'}`}
        >
          ショートコード
        </button>
        <button
          onClick={() => setTab('saved')}
          className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === 'saved' ? 'text-green-600 border-b-2 border-green-500' : 'text-gray-500 hover:text-gray-700'}`}
        >
          保存済み ({templates.length})
        </button>
      </div>

      <div className="p-3 space-y-2 max-h-[500px] overflow-y-auto">
        {tab === 'shortcode' && (
          <>
            {SHORTCODES.map((sc) => (
              <button
                key={sc.code}
                onClick={() => onInsert(sc.blocks)}
                className="w-full text-left px-2.5 py-2 rounded-lg border border-gray-200 hover:border-green-400 hover:bg-green-50 transition-colors group"
              >
                <p className="text-xs font-semibold text-gray-700 group-hover:text-green-700">{sc.label}</p>
                <p className="text-xs text-gray-400 font-mono mt-0.5">{sc.code}</p>
              </button>
            ))}
          </>
        )}

        {tab === 'saved' && (
          <>
            {templates.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">保存済みテンプレートなし</p>
            ) : (
              templates.map((t) => (
                <div key={t.id} className="border border-gray-200 rounded-lg px-2.5 py-2 hover:border-green-300 transition-colors">
                  <div className="flex items-start justify-between">
                    <button
                      onClick={() => handleInsertTemplate(t)}
                      className="text-left flex-1"
                    >
                      <p className="text-xs font-semibold text-gray-700 hover:text-green-700">{t.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {(() => { try { return `${(JSON.parse(t.content) as MessageBlock[]).length}ブロック` } catch { return '' } })()}
                      </p>
                    </button>
                    <button
                      onClick={() => handleDelete(t.id)}
                      className="text-xs text-red-400 hover:text-red-600 ml-1 flex-shrink-0"
                    >×</button>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>

      {/* 現在の配信を保存 */}
      <div className="p-3 border-t border-gray-100">
        {showSaveForm ? (
          <div className="space-y-2">
            <input
              type="text"
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="テンプレート名"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              autoFocus
            />
            <div className="flex gap-1.5">
              <button
                onClick={handleSave}
                disabled={!saveName.trim() || currentBlocks.length === 0}
                className="flex-1 py-1.5 text-xs font-medium text-white rounded disabled:opacity-40"
                style={{ backgroundColor: '#06C755' }}
              >
                保存
              </button>
              <button
                onClick={() => { setShowSaveForm(false); setSaveName('') }}
                className="flex-1 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
              >
                キャンセル
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowSaveForm(true)}
            disabled={currentBlocks.length === 0}
            className="w-full py-2 text-xs font-medium text-gray-600 border border-dashed border-gray-300 rounded-lg hover:border-green-400 hover:text-green-600 transition-colors disabled:opacity-40"
          >
            現在の配信を保存
          </button>
        )}
      </div>
    </div>
  )
}
