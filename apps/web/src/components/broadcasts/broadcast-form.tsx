'use client'

import { useState } from 'react'
import type { Tag } from '@line-crm/shared'
import { api, type ApiBroadcast } from '@/lib/api'
import MessageBlockBuilder from './message-block-builder'
import type { MessageBlock } from './message-block-builder'
import TemplateSidebar from './template-sidebar'

interface BroadcastFormProps {
  tags: Tag[]
  onSuccess: () => void
  onCancel: () => void
}

// タグカテゴリ定義
const TAG_CATEGORIES = [
  { label: '性別', names: ['男性', '女性'] },
  { label: '年代', names: ['10代', '20代', '30代', '40代', '50代', '60代以上'] },
  { label: '症状', names: ['腰痛', '肩こり', '膝痛', '頚部痛', '姿勢', '体づくり', '食育', 'アロマ', 'スキンケア'] },
  { label: 'ステータス', names: ['VIP', '会員'] },
]

function TagSegmentPanel({
  allTags,
  selectedIds,
  operator,
  onChangeIds,
  onChangeOperator,
}: {
  allTags: Tag[]
  selectedIds: string[]
  operator: 'AND' | 'OR'
  onChangeIds: (ids: string[]) => void
  onChangeOperator: (op: 'AND' | 'OR') => void
}) {
  const toggle = (id: string) => {
    onChangeIds(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    )
  }

  const categorizedNames = TAG_CATEGORIES.flatMap((c) => c.names)
  const otherTags = allTags.filter((t) => !categorizedNames.includes(t.name))

  return (
    <div className="space-y-3">
      {/* AND / OR トグル */}
      {selectedIds.length >= 2 && (
        <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg space-y-2">
          <p className="text-xs font-medium text-blue-700">複数タグの絞り込み条件を選択してください</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeOperator('AND')}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
                operator === 'AND'
                  ? 'bg-green-600 text-white border-green-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
            >
              A かつ B（すべてのタグに該当）
            </button>
            <button
              type="button"
              onClick={() => onChangeOperator('OR')}
              className={`flex-1 px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
                operator === 'OR'
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
              }`}
            >
              A または B（いずれかのタグに該当）
            </button>
          </div>
          <p className="text-xs text-blue-500">
            {operator === 'AND'
              ? '選択したすべてのタグを持つ友だちに送信します'
              : '選択したいずれかのタグを持つ友だちに送信します'}
          </p>
        </div>
      )}

      {/* 選択中タグの表示 */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5 p-2 bg-green-50 rounded-lg border border-green-100">
          <span className="text-xs text-green-600 font-medium w-full mb-1">
            選択中 {selectedIds.length}件
            {selectedIds.length >= 2 && (
              <span className="ml-2 font-bold">
                {operator === 'AND' ? '（AND：すべてに該当）' : '（OR：いずれかに該当）'}
              </span>
            )}
          </span>
          {selectedIds.map((id) => {
            const tag = allTags.find((t) => t.id === id)
            if (!tag) return null
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-300"
              >
                {tag.name}
                <button onClick={() => toggle(id)} className="hover:text-red-500">×</button>
              </span>
            )
          })}
        </div>
      )}

      {/* カテゴリ別チェックボックス */}
      <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
        {TAG_CATEGORIES.map((cat) => {
          const catTags = cat.names
            .map((name) => allTags.find((t) => t.name === name))
            .filter(Boolean) as Tag[]
          if (catTags.length === 0) return null
          return (
            <div key={cat.label} className="border-b border-gray-100 last:border-b-0">
              <div className="px-3 py-1.5 bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {cat.label}
              </div>
              <div className="px-3 py-2 flex flex-wrap gap-2">
                {catTags.map((tag) => {
                  const checked = selectedIds.includes(tag.id)
                  return (
                    <label
                      key={tag.id}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer border transition-colors ${
                        checked
                          ? 'bg-green-100 border-green-400 text-green-700'
                          : 'bg-gray-100 border-gray-200 text-gray-600 hover:border-gray-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="w-3 h-3 accent-green-500"
                        checked={checked}
                        onChange={() => toggle(tag.id)}
                      />
                      {tag.name}
                    </label>
                  )
                })}
              </div>
            </div>
          )
        })}
        {otherTags.length > 0 && (
          <div className="border-b border-gray-100 last:border-b-0">
            <div className="px-3 py-1.5 bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              その他
            </div>
            <div className="px-3 py-2 flex flex-wrap gap-2">
              {otherTags.map((tag) => {
                const checked = selectedIds.includes(tag.id)
                return (
                  <label
                    key={tag.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer border transition-colors ${
                      checked
                        ? 'bg-green-100 border-green-400 text-green-700'
                        : 'bg-gray-100 border-gray-200 text-gray-600 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="w-3 h-3 accent-green-500"
                      checked={checked}
                      onChange={() => toggle(tag.id)}
                    />
                    {tag.name}
                  </label>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

interface FormState {
  title: string
  targetType: 'all' | 'tag'
  targetTagIds: string[]
  tagOperator: 'AND' | 'OR'
  scheduledAt: string
  sendNow: boolean
}

export default function BroadcastForm({ tags, onSuccess, onCancel }: BroadcastFormProps) {
  const [form, setForm] = useState<FormState>({
    title: '',
    targetType: 'all',
    targetTagIds: [],
    tagOperator: 'OR',
    scheduledAt: '',
    sendNow: true,
  })
  const [blocks, setBlocks] = useState<MessageBlock[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // テンプレートサイドバーからブロックを挿入
  const handleInsert = (newBlocks: MessageBlock[]) => {
    setBlocks((prev) => {
      const combined = [...prev, ...newBlocks]
      return combined.slice(0, 5) // LINE上限5ブロック
    })
  }

  const handleSave = async () => {
    if (!form.title.trim()) { setError('配信タイトルを入力してください'); return }
    if (blocks.length === 0) { setError('メッセージブロックを1つ以上追加してください'); return }
    if (form.targetType === 'tag' && form.targetTagIds.length === 0) {
      setError('タグを1つ以上選択してください'); return
    }
    if (!form.sendNow && !form.scheduledAt) {
      setError('予約配信の場合は配信日時を指定してください'); return
    }

    // ブロック数に応じてmessageType/messageContentを決定
    let messageType: string
    let messageContent: string

    if (blocks.length === 1) {
      const b = blocks[0]
      messageType = b.type === 'carousel' ? 'flex' : b.type
      messageContent = b.content
    } else {
      messageType = 'multi'
      messageContent = JSON.stringify(blocks)
    }

    setSaving(true)
    setError('')
    try {
      // 複数タグ選択時は AND/OR 条件を target_conditions に保存
      const targetConditions = form.targetType === 'tag' && form.targetTagIds.length > 1
        ? JSON.stringify({
            operator: form.tagOperator,
            rules: form.targetTagIds.map((id) => ({ type: 'tag_exists', value: id })),
          })
        : null

      const res = await api.broadcasts.create({
        title: form.title,
        messageType: messageType as ApiBroadcast['messageType'],
        messageContent,
        targetType: form.targetType,
        targetTagId: form.targetType === 'tag' && form.targetTagIds.length === 1
          ? form.targetTagIds[0]
          : null,
        targetConditions,
        status: 'draft',
        scheduledAt: form.sendNow || !form.scheduledAt
          ? null
          : form.scheduledAt + ':00.000+09:00',
      })

      if (!res.success) { setError(res.error); return }

      // タグ絞り込み配信かつ即時送信の場合のみ send-segment を実行
      // 予約配信の場合は cron が scheduled_at のタイミングで配信するため呼ばない
      if (form.sendNow && form.targetType === 'tag' && form.targetTagIds.length > 0) {
        const conditions = {
          operator: form.tagOperator,
          rules: form.targetTagIds.map((id) => ({ type: 'tag_exists', value: id })),
        }
        await api.broadcasts.sendSegment(res.data.id, conditions)
      }

      onSuccess()
    } catch {
      setError('作成に失敗しました')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <h2 className="text-sm font-semibold text-gray-800 mb-5">新規配信を作成</h2>

      {/* メインレイアウト：左サイドバー ＋ 右コンテンツ */}
      <div className="flex gap-5 items-start">

        {/* 左：テンプレートサイドバー */}
        <TemplateSidebar
          currentBlocks={blocks}
          onInsert={handleInsert}
        />

        {/* 右：フォームコンテンツ */}
        <div className="flex-1 space-y-5 min-w-0">

          {/* 配信タイトル */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              配信タイトル <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="例: 3月のキャンペーン告知"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          {/* メッセージブロックビルダー */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">
              メッセージ内容 <span className="text-red-500">*</span>
              <span className="ml-2 text-gray-400 font-normal">最大5ブロック｜左のテンプレートから挿入可能</span>
            </label>
            <MessageBlockBuilder
              blocks={blocks}
              onChange={setBlocks}
            />
          </div>

          {/* 配信対象 */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">配信対象</label>
            <div className="flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, targetType: 'all', targetTagIds: [] })}
                className={`px-3 py-1.5 min-h-[44px] text-xs font-medium rounded-md border transition-colors ${
                  form.targetType === 'all'
                    ? 'border-green-500 text-green-700 bg-green-50'
                    : 'border-gray-300 text-gray-600 bg-white hover:border-gray-400'
                }`}
              >
                全員
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, targetType: 'tag' })}
                className={`px-3 py-1.5 min-h-[44px] text-xs font-medium rounded-md border transition-colors ${
                  form.targetType === 'tag'
                    ? 'border-green-500 text-green-700 bg-green-50'
                    : 'border-gray-300 text-gray-600 bg-white hover:border-gray-400'
                }`}
              >
                タグで絞り込み
              </button>
            </div>
            {form.targetType === 'tag' && (
              <TagSegmentPanel
                allTags={tags}
                selectedIds={form.targetTagIds}
                operator={form.tagOperator}
                onChangeIds={(ids) => setForm({ ...form, targetTagIds: ids })}
                onChangeOperator={(op) => setForm({ ...form, tagOperator: op })}
              />
            )}
          </div>

          {/* 配信タイミング */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-2">配信タイミング</label>
            <div className="flex flex-wrap gap-2 mb-2">
              <button
                type="button"
                onClick={() => setForm({ ...form, sendNow: true, scheduledAt: '' })}
                className={`px-3 py-1.5 min-h-[44px] text-xs font-medium rounded-md border transition-colors ${
                  form.sendNow
                    ? 'border-green-500 text-green-700 bg-green-50'
                    : 'border-gray-300 text-gray-600 bg-white hover:border-gray-400'
                }`}
              >
                下書きとして保存
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, sendNow: false })}
                className={`px-3 py-1.5 min-h-[44px] text-xs font-medium rounded-md border transition-colors ${
                  !form.sendNow
                    ? 'border-green-500 text-green-700 bg-green-50'
                    : 'border-gray-300 text-gray-600 bg-white hover:border-gray-400'
                }`}
              >
                予約配信
              </button>
            </div>
            {!form.sendNow && (
              <input
                type="datetime-local"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              />
            )}
          </div>

          {/* エラー */}
          {error && <p className="text-xs text-red-600">{error}</p>}

          {/* アクションボタン */}
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 min-h-[44px] text-sm font-medium text-white rounded-lg disabled:opacity-50 transition-opacity"
              style={{ backgroundColor: '#06C755' }}
            >
              {saving ? '作成中...' : '作成'}
            </button>
            <button
              onClick={onCancel}
              disabled={saving}
              className="px-4 py-2 min-h-[44px] text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              キャンセル
            </button>
          </div>

        </div>
      </div>
    </div>
  )
}
