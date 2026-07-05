import React from 'react'
import { Sun, Moon } from 'lucide-react'

/**
 * ThemeToggle renders a button that changes between light and dark modes.
 * It uses Lucide Sun and Moon icons with responsive hover styling.
 */
export default function ThemeToggle({ theme = 'light', toggleTheme }) {
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="relative p-2.5 rounded-xl border border-border-primary bg-background-secondary text-text-secondary hover:text-text-primary hover:border-border-secondary shadow-soft-sm hover:bg-background-tertiary focus:outline-none focus:ring-1 focus:ring-accent-primary transition-all duration-200"
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle theme color scheme"
    >
      <div className="relative w-5 h-5">
        {/* Sun Icon (Visible when dark mode is enabled) */}
        <Sun
          className={`absolute inset-0 h-5 w-5 text-accent-warning transform transition-all duration-300 ${
            isDark ? 'scale-100 rotate-0 opacity-100' : 'scale-0 -rotate-90 opacity-0'
          }`}
        />
        {/* Moon Icon (Visible when light mode is enabled) */}
        <Moon
          className={`absolute inset-0 h-5 w-5 text-accent-primary transform transition-all duration-300 ${
            isDark ? 'scale-0 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100'
          }`}
        />
      </div>
    </button>
  )
}
