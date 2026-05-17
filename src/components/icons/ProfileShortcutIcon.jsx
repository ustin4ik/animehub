const icons = {
  cards: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="5" width="14" height="18" rx="2" />
      <path d="M8 5V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-2" />
    </svg>
  ),
  friends: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M14 20c.4-2.2 2-3.5 4.5-3.5 1.6 0 3 .6 4 1.7" />
    </svg>
  ),
  tierlist: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="14" width="5" height="7" rx="1" />
      <rect x="10" y="9" width="5" height="12" rx="1" />
      <rect x="17" y="4" width="5" height="17" rx="1" />
    </svg>
  ),
  settings: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ),
}

function ProfileShortcutIcon({ name }) {
  return icons[name] || null
}

export default ProfileShortcutIcon
