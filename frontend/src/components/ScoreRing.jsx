import React, { useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react'

/**
 * ScoreRing component renders an SVG circular progress ring indicating the ATS match score.
 * It animates the stroke-dashoffset on mount and changes colors dynamically based on the score threshold.
 */
export default function ScoreRing({ score = 0 }) {
  const [animatedScore, setAnimatedScore] = useState(0)

  // Trigger loading animation on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(score)
    }, 150)
    return () => clearTimeout(timer)
  }, [score])

  const radius = 60
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference

  // Determine colors based on ATS score thresholds
  let strokeColorClass = 'text-accent-error' // < 50
  let badgeColorClass = 'bg-accent-error/10 text-accent-error border-accent-error/20'
  let labelText = 'Needs Improvement'
  let StatusIcon = XCircle
  let glowClass = 'drop-shadow-[0_0_6px_rgba(239,68,68,0.4)]'
  let radialBg = 'rgba(239, 68, 68, 0.05)'

  if (score >= 50 && score <= 75) {
    strokeColorClass = 'text-accent-warning' // 50 - 75
    badgeColorClass = 'bg-accent-warning/10 text-accent-warning border-accent-warning/20'
    labelText = 'Good Match'
    StatusIcon = AlertTriangle
    glowClass = 'drop-shadow-[0_0_6px_rgba(245,158,11,0.4)]'
    radialBg = 'rgba(245, 158, 11, 0.05)'
  } else if (score > 75) {
    strokeColorClass = 'text-accent-success' // > 75
    badgeColorClass = 'bg-accent-success/10 text-accent-success border-accent-success/20'
    labelText = 'Excellent Match'
    StatusIcon = CheckCircle2
    glowClass = 'drop-shadow-[0_0_6px_rgba(16,185,129,0.4)]'
    radialBg = 'rgba(16, 185, 129, 0.05)'
  }

  return (
    <div 
      style={{ background: `radial-gradient(circle at center, ${radialBg} 0%, transparent 70%), rgb(var(--bg-secondary))` }}
      className="p-5 sm:p-8 rounded-2xl border border-border-primary shadow-soft-md flex flex-col items-center justify-center space-y-4 animate-scale-up-fade"
    >
      <div className="relative flex items-center justify-center w-40 h-40">
        {/* Background Track Circle */}
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="80"
            cy="80"
            r={radius}
            className="text-background-tertiary stroke-current"
            strokeWidth="10"
            fill="transparent"
          />
          {/* Animated Foreground Score Progress Circle */}
          <circle
            cx="80"
            cy="80"
            r={radius}
            className={`${strokeColorClass} filter ${glowClass} stroke-current transition-all duration-1000 ease-out`}
            strokeWidth="10"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>

        {/* Center Text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-6xl font-black tracking-tight text-text-primary">
            {score}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mt-0.5">
            Out of 100
          </span>
        </div>
      </div>

      {/* Threshold Badge & Text */}
      <div className="text-center space-y-2">
        <span className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-bold border shadow-soft-sm ${badgeColorClass}`}>
          <StatusIcon className="h-4 w-4" />
          {labelText}
        </span>
        <p className="text-xs text-text-muted mt-1 px-4">
          ATS suitability based on keyword density and experience alignment.
        </p>
      </div>
    </div>
  )
}

