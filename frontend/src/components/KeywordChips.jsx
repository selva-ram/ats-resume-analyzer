import React from 'react'

/**
 * KeywordChips renders a list of matched or missing keywords in structured pill badges.
 * Type:
 * - 'matched': Green badge palette.
 * - 'missing': Red/Orange badge palette.
 */
export default function KeywordChips({ title, keywords = [], type = 'matched' }) {
  const isMatched = type === 'matched'
  
  // Define chip classes depending on matching type
  const chipClass = isMatched
    ? 'bg-accent-success/10 text-accent-success border-accent-success/20 hover:bg-accent-success/15 hover:shadow-[0_0_8px_rgba(16,185,129,0.3)]'
    : 'bg-accent-error/10 text-accent-error border-accent-error/20 hover:bg-accent-error/15 hover:shadow-[0_0_8px_rgba(239,68,68,0.3)]'

  return (
    <div className="p-4 sm:p-6 bg-background-secondary rounded-2xl border border-border-primary shadow-soft-md space-y-4">
      {/* Title & Count Badge */}
      <div className="flex items-center justify-between pb-3 border-b border-border-primary">
        <h3 className="font-semibold text-text-primary text-sm tracking-tight">
          {title}
        </h3>
        <span className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold border shadow-soft-sm ${
          isMatched
            ? 'bg-accent-success/10 text-accent-success border-accent-success/20'
            : 'bg-accent-error/10 text-accent-error border-accent-error/20'
        }`}>
          {keywords.length}
        </span>
      </div>

      {/* Keywords Badges */}
      {keywords.length === 0 ? (
        <p className="text-xs text-text-muted italic py-2">
          No keywords identified.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2 pt-1">
          {keywords.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border transition-all duration-150 cursor-default ${chipClass}`}
            >
              {word}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
