import { useState } from 'react'

const PHOTO_EXTS = ['jpg', 'png', 'webp']

function toPhotoSlug(name) {
  return String(name ?? '')
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function FallbackIcon({ category }) {
  if (category === 'coffee') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      </svg>
    )
  }
  if (category === 'dessert') {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8" />
        <path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1" />
        <path d="M2 21h20" />
      </svg>
    )
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M9 12h6" />
    </svg>
  )
}

export default function ProductPhoto({ name, category, variant = 'card' }) {
  const slug = toPhotoSlug(name)
  const [extIndex, setExtIndex] = useState(0)
  const [failed, setFailed] = useState(!slug)

  const boxClass =
    variant === 'thumb' ? 'product-photo-thumb' : 'product-photo-card'

  if (failed || extIndex >= PHOTO_EXTS.length) {
    return (
      <div className={`${boxClass} product-photo-fallback`} aria-hidden="true">
        <FallbackIcon category={category} />
      </div>
    )
  }

  const src = `/assets/photo/${slug}.${PHOTO_EXTS[extIndex]}`

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      className={boxClass}
      onError={() => {
        if (extIndex + 1 < PHOTO_EXTS.length) {
          setExtIndex((i) => i + 1)
        } else {
          setFailed(true)
        }
      }}
    />
  )
}
