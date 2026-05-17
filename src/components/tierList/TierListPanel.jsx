import { useCallback, useEffect, useState } from 'react'
import { resolveMediaUrl } from '../../config/env'
import {
  addToTierList,
  getMyTierList,
  getUserTierList,
  removeFromTierList,
  reorderTierEntries,
  updateTierEntry,
} from '../../api/tierListApi'
import './TierListPanel.css'

const TIER_LEVELS = ['S', 'A', 'B', 'C', 'D', 'E', 'F']

const TIER_LABELS = {
  S: 'S — шедевр',
  A: 'A — отлично',
  B: 'B — хорошо',
  C: 'C — нормально',
  D: 'D — слабовато',
  E: 'E — плохо',
  F: 'F — не советую',
}

function emptyTiers() {
  const tiers = {}
  TIER_LEVELS.forEach((tier) => {
    tiers[tier] = []
  })
  return tiers
}

function TierListPanel({ mode = 'edit', userId = null }) {
  const [tierList, setTierList] = useState(null)
  const [availableAnime, setAvailableAnime] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [dragAnimeId, setDragAnimeId] = useState(null)

  const isEditable = mode === 'edit'

  const loadTierList = useCallback(async () => {
    setIsLoading(true)
    setError('')

    try {
      const data =
        mode === 'edit' ? await getMyTierList() : await getUserTierList(userId)

      setTierList({
        ...data,
        tiers: { ...emptyTiers(), ...(data.tiers || {}) },
      })
      setAvailableAnime(data.availableAnime || [])
    } catch (loadError) {
      setTierList(null)
      setError(loadError.message || 'Не удалось загрузить тир-лист')
    } finally {
      setIsLoading(false)
    }
  }, [mode, userId])

  useEffect(() => {
    loadTierList()
  }, [loadTierList])

  async function runMutation(action) {
    setIsSaving(true)
    setError('')

    try {
      const updated = await action()
      setTierList({
        ...updated,
        tiers: { ...emptyTiers(), ...(updated.tiers || {}) },
      })
      setAvailableAnime(updated.availableAnime || [])
    } catch (mutationError) {
      setError(mutationError.message || 'Не удалось сохранить')
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDropOnTier(targetTier) {
    if (!isEditable || !dragAnimeId) {
      return
    }

    const animeId = Number(dragAnimeId)
    const currentTier = TIER_LEVELS.find((tier) =>
      (tierList.tiers[tier] || []).some((item) => item.animeId === animeId),
    )

    if (currentTier === targetTier) {
      return
    }

    if (currentTier) {
      await runMutation(() => updateTierEntry(animeId, targetTier))
      return
    }

    await runMutation(() => addToTierList(animeId, targetTier))
  }

  async function handleReorder(tier, animeIds) {
    if (!isEditable) {
      return
    }
    await runMutation(() => reorderTierEntries(tier, animeIds))
  }

  async function handleRemove(animeId) {
    if (!isEditable) {
      return
    }
    await runMutation(() => removeFromTierList(animeId))
  }

  function handleDragStart(animeId) {
    setDragAnimeId(String(animeId))
  }

  function handleDragEnd() {
    setDragAnimeId(null)
  }

  function handleDropReorder(tier, dropAnimeId) {
    if (!dragAnimeId || !isEditable) {
      return
    }

    const draggedId = Number(dragAnimeId)
    const targetId = Number(dropAnimeId)

    if (!draggedId || draggedId === targetId) {
      return
    }

    const tierItems = [...(tierList.tiers[tier] || [])]
    const ids = tierItems.map((item) => item.animeId)
    const fromIndex = ids.indexOf(draggedId)
    const toIndex = ids.indexOf(targetId)

    if (fromIndex < 0 || toIndex < 0) {
      return
    }

    ids.splice(fromIndex, 1)
    ids.splice(toIndex, 0, draggedId)
    handleReorder(tier, ids)
  }

  if (isLoading) {
    return <p className="profile-hint tier-list-status">Загрузка тир-листа…</p>
  }

  if (error && !tierList) {
    return <p className="profile-hint tier-list-status tier-list-status-error">{error}</p>
  }

  if (!tierList) {
    return null
  }

  return (
    <div className="tier-list-panel">
      <div className="tier-list-panel-head">
        <h4 className="profile-section-subtitle">{tierList.name}</h4>
        {isEditable && isSaving ? (
          <p className="profile-hint tier-list-saving-hint">Сохранение…</p>
        ) : null}
      </div>

      {error ? <p className="tier-list-alert tier-list-alert-error">{error}</p> : null}

      {isEditable && availableAnime.length > 0 ? (
        <div className="tier-list-pool">
          <p className="tier-list-pool-title">Полностью просмотрено — перетащите в тир</p>
          <div className="tier-list-pool-items">
            {availableAnime.map((anime) => (
              <button
                key={anime.id}
                type="button"
                className="tier-list-chip"
                draggable
                onDragStart={() => handleDragStart(anime.id)}
                onDragEnd={handleDragEnd}
                title={anime.title}
              >
                {anime.posterUrl ? (
                  <img src={resolveMediaUrl(anime.posterUrl)} alt="" />
                ) : (
                  <span className="tier-list-chip-fallback">{anime.title.slice(0, 1)}</span>
                )}
                <span>{anime.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {isEditable && availableAnime.length === 0 ? (
        <p className="profile-hint">
          Добавляйте только аниме, где просмотрены все серии (от 70% длительности каждой).
        </p>
      ) : null}

      <div className="tier-list-board">
        {TIER_LEVELS.map((tier) => {
          const items = tierList.tiers[tier] || []

          return (
            <div
              className={`tier-list-row tier-list-row-${tier.toLowerCase()}`}
              key={tier}
              onDragOver={(event) => {
                if (isEditable) {
                  event.preventDefault()
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                handleDropOnTier(tier)
              }}
            >
              <div className="tier-list-row-label" title={TIER_LABELS[tier]}>
                {tier}
              </div>
              <div className="tier-list-row-items">
                {items.length === 0 ? (
                  <span className="tier-list-row-empty">
                    {isEditable ? 'Перетащите сюда' : '—'}
                  </span>
                ) : (
                  items.map((item) => {
                    const title = item.anime?.title || item.title || 'Аниме'
                    const poster = item.anime?.posterUrl || item.posterUrl

                    return (
                      <div
                        key={item.animeId}
                        className="tier-list-item"
                        draggable={isEditable}
                        onDragStart={() => handleDragStart(item.animeId)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(event) => {
                          if (isEditable) {
                            event.preventDefault()
                          }
                        }}
                        onDrop={(event) => {
                          event.preventDefault()
                          event.stopPropagation()
                          handleDropReorder(tier, item.animeId)
                        }}
                      >
                        <a href={`/catalog/${item.animeId}`} className="tier-list-item-link">
                          {poster ? (
                            <img src={resolveMediaUrl(poster)} alt="" />
                          ) : (
                            <span className="tier-list-chip-fallback">{title.slice(0, 1)}</span>
                          )}
                          <span>{title}</span>
                        </a>
                        {isEditable ? (
                          <button
                            type="button"
                            className="tier-list-item-remove"
                            aria-label={`Убрать ${title}`}
                            onClick={() => handleRemove(item.animeId)}
                            disabled={isSaving}
                          >
                            ×
                          </button>
                        ) : null}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default TierListPanel
