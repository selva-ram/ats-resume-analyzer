import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { MessageSquare, Check } from 'lucide-react'

// Import components
import ThemeToggle from './components/ThemeToggle'
import UploadSection from './components/UploadSection'
import ScoreRing from './components/ScoreRing'
import KeywordChips from './components/KeywordChips'
import WeakBulletCard from './components/WeakBulletCard'
import LoadingState from './components/LoadingState'

// Base URL for our FastAPI backend
const API_BASE_URL = 'http://127.0.0.1:8000'

export default function App() {
  // ---------------------------------------------------------
  // 1. Theme state & logic
  // ---------------------------------------------------------
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return 'light'
  })

  useEffect(() => {
    const root = window.document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light')
  }

  // ---------------------------------------------------------
  // 2. Application states
  // ---------------------------------------------------------
  // Screen views: 'input' | 'results' | 'success'
  const [screen, setScreen] = useState('input')
  const [error, setError] = useState(null)

  // Input screen state
  const [file, setFile] = useState(null)
  const [jobDescription, setJobDescription] = useState('')

  // Results screen state (parsed from /analyze response)
  const [originalResumeText, setOriginalResumeText] = useState('')
  const [matchScore, setMatchScore] = useState(0)
  const [matchedKeywords, setMatchedKeywords] = useState([])
  const [missingKeywords, setMissingKeywords] = useState([])
  const [weakBullets, setWeakBullets] = useState([]) // Array of { id, original, issue, suggestion, isAccepted, currentSuggestion }
  const [summaryFeedback, setSummaryFeedback] = useState('')

  // Loading states
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)

  // ---------------------------------------------------------
  // 3. API Handlers
  // ---------------------------------------------------------

  // POST /analyze
  const handleAnalyze = async () => {
    if (!file || !jobDescription.trim()) return

    setIsAnalyzing(true)
    setError(null)

    const formData = new FormData()
    formData.append('resume', file)
    formData.append('job_description', jobDescription)

    try {
      const response = await axios.post(`${API_BASE_URL}/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })

      const data = response.data
      setOriginalResumeText(data.resume_text)
      setMatchScore(data.match_score || 0)
      setMatchedKeywords(data.matched_keywords || [])
      setMissingKeywords(data.missing_keywords || [])
      setSummaryFeedback(data.summary_feedback || '')

      // Map incoming weak bullets to add local interactive UI states
      const mappedBullets = (data.weak_bullets || []).map((bullet, idx) => ({
        id: idx,
        original: bullet.original,
        issue: bullet.issue,
        suggestion: bullet.suggestion,
        isAccepted: false,
        currentSuggestion: bullet.suggestion
      }))
      setWeakBullets(mappedBullets)

      // Transition to Results screen
      setScreen('results')
    } catch (err) {
      console.error('Error during analysis:', err)
      const detail = err.response?.data?.detail || 'Failed to connect to the backend server. Make sure it is running on port 8000.'
      setError(detail)
    } finally {
      setIsAnalyzing(false)
    }
  }

  // POST /generate-resume
  const handleGenerateTailoredResume = async () => {
    setIsGenerating(true)
    setError(null)

    const acceptedChanges = weakBullets
      .filter(b => b.isAccepted)
      .map(b => ({
        original: b.original,
        new: b.currentSuggestion
      }))

    try {
      const response = await axios.post(`${API_BASE_URL}/generate-resume`, {
        original_resume_text: originalResumeText,
        accepted_changes: acceptedChanges,
        job_description: jobDescription
      }, {
        responseType: 'blob' // Essential to parse PDF file binary output
      })

      // Trigger automatic browser download of the PDF blob
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.setAttribute('download', 'tailored_resume.pdf')
      document.body.appendChild(link)
      link.click()

      // Clean up DOM and URL object
      link.parentNode.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)

      // Transition to Success screen
      setScreen('success')
    } catch (err) {
      console.error('Error generating resume PDF:', err)

      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text()
        try {
          const parsed = JSON.parse(text)
          setError(parsed.detail || 'Failed to generate tailored resume PDF.')
        } catch {
          setError('Failed to generate tailored resume PDF.')
        }
      } else {
        const detail = err.response?.data?.detail || 'Failed to connect to the backend server. Make sure it is running on port 8000.'
        setError(detail)
      }
    } finally {
      setIsGenerating(false)
    }
  }

  // Restart / Reset all state back to input screen
  const handleStartOver = () => {
    setFile(null)
    setJobDescription('')
    setOriginalResumeText('')
    setMatchScore(0)
    setMatchedKeywords([])
    setMissingKeywords([])
    setWeakBullets([])
    setSummaryFeedback('')
    setError(null)
    setScreen('input')
  }



  // ---------------------------------------------------------
  // 4. Interactive handlers for weak bullet cards
  // ---------------------------------------------------------
  const handleAcceptToggle = (id) => {
    setWeakBullets(prev =>
      prev.map(bullet =>
        bullet.id === id ? { ...bullet, isAccepted: !bullet.isAccepted } : bullet
      )
    )
  }

  const handleSuggestionChange = (id, newText) => {
    setWeakBullets(prev =>
      prev.map(bullet =>
        bullet.id === id ? { ...bullet, currentSuggestion: newText } : bullet
      )
    )
  }

  // Generate confetti burst parameters for the success screen
  const confettiParticles = Array.from({ length: 24 }).map((_, idx) => {
    const angle = (idx / 24) * 360
    const distance = 80 + Math.random() * 100
    const tx = `${Math.cos((angle * Math.PI) / 180) * distance}px`
    const ty = `${Math.sin((angle * Math.PI) / 180) * distance - 20}px`
    const rot = `${90 + Math.random() * 270}deg`
    const dur = `${0.6 + Math.random() * 0.5}s`
    const delay = `${Math.random() * 0.15}s`

    const colors = [
      'bg-accent-primary',
      'bg-accent-success',
      'bg-accent-warning',
      'bg-accent-error',
      'bg-purple-400',
      'bg-pink-400'
    ]
    const color = colors[Math.floor(Math.random() * colors.length)]

    return { id: idx, tx, ty, rot, dur, delay, color }
  })

  return (
    <div className="relative min-h-screen bg-background-primary text-text-primary transition-colors duration-200 overflow-x-hidden flex flex-col justify-between">
      {/* Global subtle top gradient */}
      <div className="absolute top-0 left-0 w-full h-[300px] bg-gradient-to-b from-accent-primary/5 to-transparent pointer-events-none z-0" />

      {/* Background dot pattern */}
      <div className="absolute inset-0 bg-dot-pattern pointer-events-none opacity-[0.25] dark:opacity-[0.06] z-0" />

      <div className="relative z-10 flex-1 flex flex-col">
        {/* Header */}
        <header className="w-full bg-background-primary/80 backdrop-blur-md border-b border-border-primary sticky top-0 z-40">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={handleStartOver}>
              {/* SVG Logo */}
              <svg
                className="h-6 w-6 text-accent-primary shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <polyline points="14 2 14 8 20 8" />
                <path d="m9 15 2 2 4-4" className="stroke-accent-success stroke-[3]" />
              </svg>
              <span className="font-bold tracking-tight text-lg bg-gradient-to-r from-text-primary to-text-secondary bg-clip-text text-transparent">
                ATS Optimizer
              </span>
            </div>

            <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
          </div>
        </header>

        <main className="max-w-4xl mx-auto w-full px-4 py-12 flex-1 flex flex-col justify-center">
          {/* Global Error Banner */}
          {error && (
            <div className="mb-6 p-4 bg-accent-error/10 border border-accent-error/20 text-accent-error rounded-xl flex items-start justify-between animate-scale-up-fade">
              <div className="flex gap-2">
                <span className="font-semibold">Error:</span>
                <p className="text-sm font-medium">{error}</p>
              </div>
              <button onClick={() => setError(null)} className="text-accent-error hover:opacity-85 font-semibold text-sm ml-4 shrink-0">
                Dismiss
              </button>
            </div>
          )}

          {/* Screen transitions */}
          <div key={screen} className="animate-fade-in-up">

            {/* STATE 1: Input Screen */}
            {screen === 'input' && (
              <div>
                {isAnalyzing ? (
                  <LoadingState message="Evaluating your resume against the job description..." />
                ) : (
                  <UploadSection
                    file={file}
                    setFile={setFile}
                    jobDescription={jobDescription}
                    setJobDescription={setJobDescription}
                    onAnalyze={handleAnalyze}
                    isAnalyzing={isAnalyzing}
                  />
                )}
              </div>
            )}

            {/* STATE 2: Results Screen */}
            {screen === 'results' && (
              <div>
                {isGenerating ? (
                  <LoadingState message="Generating your tailored, ATS-optimized resume PDF..." />
                ) : (
                  <div className="space-y-8">
                    <div className="flex justify-between items-center pb-2 border-b border-border-primary">
                      <h2 className="text-2xl font-bold tracking-tight text-text-primary">Analysis Results</h2>
                      <button
                        onClick={handleStartOver}
                        className="text-xs font-semibold text-text-secondary hover:text-accent-primary hover:underline transition-colors"
                      >
                        Start Over
                      </button>
                    </div>

                    {/* Score Ring */}
                    <ScoreRing score={matchScore} />

                    {/* Summary Feedback */}
                    {summaryFeedback && (
                      <div className="p-5 sm:p-6 bg-background-secondary rounded-2xl border border-border-primary border-l-4 border-l-accent-primary shadow-soft-md space-y-3">
                        <div className="flex items-center gap-2">
                          <MessageSquare className="h-5 w-5 text-accent-primary shrink-0" />
                          <h3 className="text-sm font-bold uppercase tracking-wider text-text-secondary">Summary Feedback</h3>
                        </div>
                        <p className="text-text-primary leading-relaxed text-sm">{summaryFeedback}</p>
                      </div>
                    )}

                    {/* Keyword Chips */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <KeywordChips title="Matched Keywords" keywords={matchedKeywords} type="matched" />
                      <KeywordChips title="Missing Keywords" keywords={missingKeywords} type="missing" />
                    </div>

                    {/* Weak Bullet Points */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-text-secondary">Weak Bullet Points</h3>
                      {weakBullets.length === 0 ? (
                        <p className="text-xs text-text-muted italic bg-background-secondary border border-border-primary rounded-xl p-4 text-center">
                          No weak bullet points identified — your bullet points look strong!
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {weakBullets.map(bullet => (
                            <WeakBulletCard
                              key={bullet.id}
                              bullet={bullet}
                              onAcceptToggle={() => handleAcceptToggle(bullet.id)}
                              isAccepted={bullet.isAccepted}
                              currentSuggestion={bullet.currentSuggestion}
                              onSuggestionChange={(e) => handleSuggestionChange(bullet.id, e.target.value)}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-6 border-t border-border-primary flex justify-center">
                      <button
                        onClick={handleGenerateTailoredResume}
                        className="w-full px-8 h-11 bg-accent-primary hover:bg-accent-hover text-white font-semibold rounded-xl shadow-soft-md hover:shadow-soft-lg active:scale-[0.97] transition-all duration-200"
                      >
                        Generate Tailored Resume PDF
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STATE 3: Success Screen */}
            {screen === 'success' && (
              <div className="relative text-center py-12 space-y-6 max-w-md mx-auto">
                {/* Confetti burst */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible z-0">
                  {confettiParticles.map((particle) => (
                    <div
                      key={particle.id}
                      className={`confetti-particle animate-confetti ${particle.color}`}
                      style={{
                        '--tx': particle.tx,
                        '--ty': particle.ty,
                        '--rot': particle.rot,
                        '--dur': particle.dur,
                        '--delay': particle.delay,
                      }}
                    />
                  ))}
                </div>

                <div className="relative z-10 flex items-center justify-center">
                  {/* Soft background glow halo */}
                  <div className="absolute w-44 h-44 bg-accent-success/15 rounded-full blur-3xl pointer-events-none -z-10 animate-pulse" />
                  
                  <div className="w-20 h-20 bg-accent-success/10 text-accent-success rounded-full flex items-center justify-center mx-auto text-4xl shadow-soft-lg border border-accent-success/20 animate-scale-up-fade">
                    ✓
                  </div>
                </div>
                <h2 className="relative z-10 text-3xl font-extrabold tracking-tight text-text-primary">Tailored Resume Ready!</h2>
                <p className="relative z-10 text-text-secondary text-sm leading-relaxed max-w-xs mx-auto">
                  Your ATS-optimized PDF has been generated and downloaded. Open it up and review it!
                </p>
                
                {/* Visual trust checkmarks callouts */}
                <div className="relative z-10 flex flex-wrap justify-center gap-3 pt-2">
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background-secondary rounded-xl border border-border-primary text-xs font-semibold text-text-secondary shadow-soft-sm">
                    <Check className="h-4 w-4 text-accent-success stroke-[3]" />
                    Keywords optimized
                  </span>
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background-secondary rounded-xl border border-border-primary text-xs font-semibold text-text-secondary shadow-soft-sm">
                    <Check className="h-4 w-4 text-accent-success stroke-[3]" />
                    Bullets rewritten
                  </span>
                  <span className="flex items-center gap-1.5 px-3 py-1.5 bg-background-secondary rounded-xl border border-border-primary text-xs font-semibold text-text-secondary shadow-soft-sm">
                    <Check className="h-4 w-4 text-accent-success stroke-[3]" />
                    ATS-safe PDF format
                  </span>
                </div>

                <button
                  onClick={handleStartOver}
                  className="relative z-10 px-6 py-3 bg-accent-primary hover:bg-accent-hover text-white font-semibold rounded-xl shadow-soft-md hover:shadow-[0_0_15px_rgb(var(--accent-primary)/0.35)] hover:shadow-soft-lg active:scale-[0.97] transition-all duration-200"
                >
                  Tailor Another Resume
                </button>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="w-full py-6 border-t border-border-primary bg-background-primary/50 text-center relative z-10">
        <p className="text-[11px] text-text-muted">
          ATS Resume Optimizer &copy; {new Date().getFullYear()} &bull; Built with FastAPI & Groq Llama 3
        </p>
      </footer>

    </div>
  )
}
