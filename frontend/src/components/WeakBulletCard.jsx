import React from 'react'
import { Check, Edit3, AlertCircle } from 'lucide-react'

/**
 * WeakBulletCard displays a weak resume bullet point, its associated issue,
 * an editable textarea containing the suggested improvement, and an Accept button.
 */
export default function WeakBulletCard({
  bullet,
  onAcceptToggle,
  isAccepted,
  currentSuggestion,
  onSuggestionChange
}) {
  return (
    <div
      className={`p-5 rounded-2xl border transition-all duration-300 shadow-soft-sm ${
        isAccepted
          ? 'border-accent-success/40 bg-accent-success/5 border-l-4 border-l-accent-success'
          : 'border-border-primary bg-background-secondary hover:border-border-secondary border-l-[3px] border-l-accent-warning'
      }`}
    >
      <div className="space-y-4">
        {/* Original Bullet (Strikethrough if accepted) */}
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-1">
            Original Bullet
          </span>
          <p className={`text-sm leading-relaxed transition-all duration-300 ${
            isAccepted
              ? 'text-text-secondary line-through decoration-accent-success/70 font-normal'
              : 'text-text-primary font-medium'
          }`}>
            {bullet.original}
          </p>
        </div>

        {/* Issue Explanation */}
        <div className="flex items-start gap-2.5 p-3.5 bg-background-primary/50 rounded-xl border border-border-primary/50">
          <AlertCircle className="h-5 w-5 text-accent-warning shrink-0 mt-0.5" />
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted mb-0.5">
              Issue Detected
            </span>
            <p className="text-xs text-text-secondary italic leading-relaxed">
              {bullet.issue}
            </p>
          </div>
        </div>

        {/* Suggestion Textarea (Editable) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 block text-[10px] font-bold uppercase tracking-wider text-text-muted">
              <Edit3 className="h-3 w-3 text-text-muted" />
              <span>Suggested Tailoring (Editable)</span>
            </span>
          </div>
          <textarea
            rows={2}
            value={currentSuggestion}
            onChange={onSuggestionChange}
            className={`w-full p-3 text-xs rounded-xl border bg-background-primary placeholder:text-text-muted shadow-soft-sm focus:outline-none focus:ring-1 transition-all duration-300 resize-y leading-relaxed ${
              isAccepted
                ? 'border-accent-success/40 focus:ring-accent-success focus:border-accent-success'
                : 'border-border-primary focus:ring-accent-primary focus:border-accent-primary'
            }`}
            placeholder="Edit suggestion text..."
          />
        </div>

        {/* Accept/Toggle button (Touch target is 44px on mobile) */}
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onAcceptToggle}
            className={`flex items-center justify-center gap-2 h-11 px-5 text-xs font-semibold rounded-xl border active:scale-[0.97] transition-all duration-300 ${
              isAccepted
                ? 'bg-accent-success text-white border-transparent hover:bg-accent-success/90 shadow-soft-sm'
                : 'border-accent-success text-accent-success bg-transparent hover:bg-accent-success hover:text-white'
            }`}
          >
            {isAccepted ? (
              <div className="flex items-center gap-1.5 scale-105 transition-transform duration-200">
                <Check className="h-4 w-4 stroke-[3] animate-scale-up-fade" />
                <span>Accepted</span>
              </div>
            ) : (
              <span>Accept Change</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

