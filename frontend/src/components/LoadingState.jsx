import React from 'react'
import { Loader2 } from 'lucide-react'

/**
 * LoadingState displays a centered, full-height or content-height loader card
 * with a spinning logo and custom status text.
 */
export default function LoadingState({ message = 'Loading, please wait...' }) {
  return (
    <div className="flex flex-col items-center justify-center p-16 bg-background-secondary rounded-2xl border border-border-primary shadow-soft-md space-y-4 max-w-2xl mx-auto animate-pulse">
      {/* Spinning Outer Ring */}
      <div className="relative flex items-center justify-center w-14 h-14 bg-background-primary border border-border-primary rounded-2xl shadow-soft-sm">
        <Loader2 className="h-6 w-6 text-accent-primary animate-spin" />
      </div>

      {/* Loading message */}
      <div className="text-center space-y-1.5">
        <p className="text-sm font-semibold text-text-primary">
          Processing...
        </p>
        <p className="text-xs text-text-secondary max-w-xs mx-auto">
          {message}
        </p>
      </div>
    </div>
  )
}
