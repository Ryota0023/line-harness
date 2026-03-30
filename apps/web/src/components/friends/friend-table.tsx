'use client'

import { useState } from 'react'
import type { Tag } from '@line-crm/shared'
import type { FriendWithTags } from '@/lib/api'
import { api } from '@/lib/api'
import TagBadge from './tag-badge'

interface FriendTableProps {
  friends: FriendWithTags[]
  allTags: Tag[]
  onRefresh: () => void
}

// タグカテゴリ定義
const TAG_CATEGORIES = [
  { label: '性別', names: ['男性', '女性'] },
  { label: '年代', names: ['10代', '20代', '30代', '40代', '50代', '60代以上'] },
  { label: '症状', names: ['腰痛', '肩こり', '膝痛', '頚部痛', '姿勢', '体づくり', '食育', 'アロマ', 'スキンケア'] },
  { label: 'ステータス', names: ['VIP', '会員'] },
]

function TagCheckboxPanel({
  availableTags,
  selectedIds,
  onChange,
}: {
  availableTags: Tag[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}) {
  const toggle = (id: string) => {
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id]
    )
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      {TAG_CATEGORIES.map((cat) => {
        const catTags = cat.names
          .map((name) => availableTags.find((t) => t.name === name))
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
      {/* その他（カテゴリ未定義のタグ） */}
      {(() => {
        const categorizedNames = TAG_CATEGORIES.flatMap((c) => c.names)
        const otherTags = availableTags.filter((t) => !categorizedNames.includes(t.name))
        if (otherTags.length === 0) return null
        return (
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
        )
      })()}
    </div>
  )
}

export default function FriendTable({ friends, allTags, onRefresh }: FriendTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [addingTagForFriend, setAddingTagForFriend] = useState<string | null>(null)
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id)
    setAddingTagForFriend(null)
    setSelectedTagIds([])
    setError('')
  }

  const handleAddTags = async (friendId: string) => {
    if (selectedTagIds.length === 0) return
    setLoading(true)
    setError('')
    try {
      await Promise.all(selectedTagIds.map((tagId) => api.friends.addTag(friendId, tagId)))
      setAddingTagForFriend(null)
      setSelectedTagIds([])
      onRefresh()
    } catch {
      setError('タグの追加に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const handleRemoveTag = async (friendId: string, tagId: string) => {
    setLoading(true)
    setError('')
    try {
      await api.friends.removeTag(friendId, tagId)
      onRefresh()
    } catch {
      setError('タグの削除に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
  }

  if (friends.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <p className="text-gray-500">友だちが見つかりません</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      {error && (
        <div className="px-4 py-3 bg-red-50 border-b border-red-100 text-red-700 text-sm">
          {error}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                アイコン / 表示名
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                ステータス
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                タグ / 流入
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                登録日
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {friends.map((friend) => {
              const isExpanded = expandedId === friend.id
              const isAddingTag = addingTagForFriend === friend.id
              const availableTags = allTags.filter(
                (t) => !friend.tags.some((ft) => ft.id === t.id)
              )

              return (
                <>
                  <tr
                    key={friend.id}
                    className="hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => toggleExpand(friend.id)}
                  >
                    {/* Avatar + Name */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {friend.pictureUrl ? (
                          <img
                            src={friend.pictureUrl}
                            alt={friend.displayName}
                            className="w-9 h-9 rounded-full object-cover bg-gray-100"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-sm font-medium">
                            {friend.displayName?.charAt(0) ?? '?'}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium text-gray-900">{friend.displayName}</p>
                          {friend.statusMessage && (
                            <p className="text-xs text-gray-400 truncate max-w-[160px]">{friend.statusMessage}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Following status */}
                    <td className="px-4 py-3">
                      {friend.isFollowing ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          フォロー中
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                          ブロック/退会
                        </span>
                      )}
                    </td>

                    {/* Tags + Ref */}
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(friend as unknown as { refCode?: string }).refCode && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            {(friend as unknown as { refCode: string }).refCode}
                          </span>
                        )}
                        {friend.tags.length > 0 ? (
                          friend.tags.map((tag) => <TagBadge key={tag.id} tag={tag} />)
                        ) : !((friend as unknown as { refCode?: string }).refCode) ? (
                          <span className="text-xs text-gray-400">なし</span>
                        ) : null}
                      </div>
                    </td>

                    {/* Registered date */}
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {formatDate(friend.createdAt)}
                    </td>

                    {/* Expand indicator */}
                    <td className="px-4 py-3 text-right">
                      <svg
                        className={`w-4 h-4 text-gray-400 transition-transform inline-block ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none" stroke="currentColor" viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </td>
                  </tr>

                  {/* Expanded detail row */}
                  {isExpanded && (
                    <tr key={`${friend.id}-detail`} className="bg-gray-50">
                      <td colSpan={5} className="px-6 py-4">
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-gray-500 mb-1">LINE ユーザーID</p>
                            <p className="text-xs text-gray-600 font-mono">{friend.lineUserId}</p>
                          </div>

                          {/* Tag management */}
                          <div>
                            <p className="text-xs font-semibold text-gray-500 mb-2">タグ管理</p>
                            <div className="flex flex-wrap gap-1.5 mb-2">
                              {friend.tags.map((tag) => (
                                <TagBadge
                                  key={tag.id}
                                  tag={tag}
                                  onRemove={() => handleRemoveTag(friend.id, tag.id)}
                                />
                              ))}
                            </div>

                            {isAddingTag ? (
                              <div onClick={(e) => e.stopPropagation()}>
                                <TagCheckboxPanel
                                  availableTags={availableTags}
                                  selectedIds={selectedTagIds}
                                  onChange={setSelectedTagIds}
                                />
                                <div className="flex items-center gap-2 mt-2">
                                  <button
                                    onClick={() => handleAddTags(friend.id)}
                                    disabled={selectedTagIds.length === 0 || loading}
                                    className="px-3 py-1.5 text-xs font-medium rounded-md text-white disabled:opacity-50 transition-opacity"
                                    style={{ backgroundColor: '#06C755' }}
                                  >
                                    {selectedTagIds.length > 0 ? `${selectedTagIds.length}件追加` : '追加'}
                                  </button>
                                  <button
                                    onClick={() => { setAddingTagForFriend(null); setSelectedTagIds([]) }}
                                    className="px-3 py-1.5 text-xs font-medium rounded-md text-gray-600 bg-gray-200 hover:bg-gray-300 transition-colors"
                                  >
                                    キャンセル
                                  </button>
                                </div>
                              </div>
                            ) : (
                              availableTags.length > 0 && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); setAddingTagForFriend(friend.id) }}
                                  className="text-xs font-medium text-green-600 hover:text-green-700 flex items-center gap-1 transition-colors"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                  </svg>
                                  タグを追加
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
