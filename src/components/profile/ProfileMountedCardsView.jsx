import { resolveMediaUrl } from '../../config/env'
import { getCardPixelSize, isCardMountedOnProfile, normalizeCardScale } from '../../utils/profileCards'

function ProfileMountedCardsView({ cards }) {
  const mountedCards = (Array.isArray(cards) ? cards : []).filter(isCardMountedOnProfile)

  if (mountedCards.length === 0) {
    return null
  }

  return (
    <div className="profile-cards-layer" aria-hidden="true">
      {mountedCards.map((card) => {
        const cardScale = normalizeCardScale(card.profileScale)
        const cardSize = getCardPixelSize(cardScale)
        const imageSrc = card.imageUrl ? resolveMediaUrl(card.imageUrl) : null

        return (
          <div
            key={card.id}
            className="mounted-profile-card mounted-profile-card--readonly"
            style={{
              width: `${cardSize.width}px`,
              height: `${cardSize.height}px`,
              transform: `translate(${card.profileX || 0}px, ${card.profileY || 0}px) rotate(${card.profileRotation || 0}deg)`,
              zIndex: card.profileZ || 1,
            }}
            title={card.title}
          >
            {imageSrc ? (
              <img src={imageSrc} alt="" className="mounted-profile-card-image" />
            ) : (
              <strong>{card.title}</strong>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default ProfileMountedCardsView
