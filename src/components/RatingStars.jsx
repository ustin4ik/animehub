import './RatingStars.css'

function RatingStars({ value = 0, onChange, disabled = false, label, allowToggle = false }) {
  const stars = [1, 2, 3, 4, 5]

  return (
    <div className="rating-stars">
      {label ? <span className="rating-stars-label">{label}</span> : null}
      <div className="rating-stars-row" role="group" aria-label={label || 'Оценка'}>
        {stars.map((star) => (
          <button
            key={star}
            type="button"
            className={`rating-star${star <= value ? ' is-active' : ''}`}
            onClick={() => {
              if (!disabled && onChange) {
                if (allowToggle && star === value) {
                  onChange(0)
                } else {
                  onChange(star)
                }
              }
            }}
            disabled={disabled}
            aria-label={`Оценка ${star} из 5`}
            aria-pressed={star <= value}
          >
            ★
          </button>
        ))}
      </div>
    </div>
  )
}

export default RatingStars
