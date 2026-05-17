import { useState } from 'react'

function AdminCollapsibleSection({
  title,
  sectionId,
  defaultOpen = false,
  isOpen: controlledOpen,
  onOpenChange,
  children,
}) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : internalOpen

  function setOpen(nextOpen) {
    if (isControlled) {
      if (onOpenChange) {
        onOpenChange(nextOpen)
      }
      return
    }
    setInternalOpen(nextOpen)
  }

  function handleToggle() {
    setOpen(!isOpen)
  }

  const bodyId = sectionId || `admin-section-${title.replace(/\s+/g, '-')}`

  return (
    <section className={`admin-collapsible${isOpen ? ' is-open' : ''}`}>
      <button
        type="button"
        className="admin-collapsible-trigger"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-controls={bodyId}
      >
        <span className="admin-collapsible-title">{title}</span>
        <span className="admin-collapsible-chevron" aria-hidden="true">
          {isOpen ? '▾' : '▸'}
        </span>
      </button>
      <div id={bodyId} className="admin-collapsible-body" hidden={!isOpen}>
        {children}
      </div>
    </section>
  )
}

export default AdminCollapsibleSection
