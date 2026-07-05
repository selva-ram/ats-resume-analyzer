import React, { useState, useRef } from 'react'
import { Upload, FileText, X, Loader2, Sparkles } from 'lucide-react'

/**
 * UploadSection component handles:
 * 1. Resume file upload (drag & drop or file selection) for PDF & DOCX formats.
 * 2. Target job description input in a textarea.
 * 3. Local file type validation.
 * 4. Submission to trigger the resume analysis.
 */
export default function UploadSection({
  file,
  setFile,
  jobDescription,
  setJobDescription,
  onAnalyze,
  isAnalyzing
}) {
  const [isDragging, setIsDragging] = useState(false)
  const [fileError, setFileError] = useState('')
  const fileInputRef = useRef(null)

  // -------------------------------------------------------------
  // File validation and handling
  // -------------------------------------------------------------
  const validateAndSetFile = (selectedFile) => {
    setFileError('')
    if (!selectedFile) return

    const allowedExtensions = ['pdf', 'docx']
    const fileExtension = selectedFile.name.split('.').pop().toLowerCase()

    if (!allowedExtensions.includes(fileExtension)) {
      setFileError('Invalid file type. Please upload a PDF (.pdf) or Word document (.docx).')
      setFile(null)
      return
    }

    setFile(selectedFile)
  }

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndSetFile(e.target.files[0])
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndSetFile(e.dataTransfer.files[0])
    }
  }

  const handleRemoveFile = (e) => {
    e.stopPropagation() // Prevent triggering the click event of the dropzone
    setFile(null)
    setFileError('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleZoneClick = () => {
    if (!file && fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  // Button is enabled only when we have a valid file AND a non-empty job description
  const isSubmitDisabled = !file || !jobDescription.trim() || isAnalyzing

  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      {/* Hero Section */}
      <div className="text-center space-y-4 mb-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-accent-primary/10 text-accent-primary border border-accent-primary/20">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI-Powered • Free to Use</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-text-primary to-text-secondary bg-clip-text text-transparent">
          Land More Interviews
        </h1>
        <p className="text-text-secondary text-sm sm:text-base max-w-md mx-auto leading-relaxed">
          Upload your resume, paste a job description, and get an ATS match score with a tailored PDF in seconds.
        </p>
        <div className="flex justify-center items-center gap-4 text-xs font-semibold text-text-secondary pt-1">
          <span className="flex items-center gap-1">⚡ Instant Analysis</span>
          <span className="text-text-muted opacity-50">•</span>
          <span className="flex items-center gap-1">🎯 ATS Optimized</span>
          <span className="text-text-muted opacity-50">•</span>
          <span className="flex items-center gap-1">📄 PDF Export</span>
        </div>
      </div>

      <div className="p-4 sm:p-6 bg-background-secondary rounded-2xl border border-border-primary shadow-soft-md space-y-6">
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileInputChange}
          accept=".pdf,.docx"
          className="hidden"
        />

        {/* Drag and Drop Zone */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
            Resume File
          </label>
          <div className={`group/upload relative rounded-xl overflow-hidden p-[1px] transition-all duration-300 bg-transparent ${!file ? 'hover:bg-gradient-to-r hover:from-accent-primary hover:to-accent-hover' : ''}`}>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleZoneClick}
              className={`relative flex flex-col items-center justify-center p-6 sm:p-8 rounded-[11px] border-2 border-dashed transition-all duration-200 cursor-pointer ${
                file
                  ? 'border-border-secondary bg-background-primary cursor-default'
                  : isDragging
                  ? 'border-accent-primary bg-accent-primary/5'
                  : 'border-border-primary bg-background-secondary group-hover/upload:bg-background-primary group-hover/upload:border-transparent'
              }`}
            >
              {file ? (
                <div className="flex items-center justify-between w-full p-2 bg-background-secondary rounded-lg border border-border-primary">
                  <div className="flex items-center gap-3 truncate">
                    <FileText className="h-5 w-5 text-accent-primary shrink-0" />
                    <span className="text-sm font-medium text-text-primary truncate">{file.name}</span>
                    <span className="text-xs text-text-muted shrink-0">
                      ({(file.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="p-1 text-text-secondary hover:text-text-primary hover:bg-background-tertiary rounded-md transition-all duration-150"
                    aria-label="Remove file"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-3 pointer-events-none">
                  <div className="mx-auto w-10 h-10 bg-background-tertiary rounded-xl border border-border-primary flex items-center justify-center text-text-secondary shadow-soft-sm">
                    <Upload className="h-5 w-5 text-text-secondary" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-text-primary">
                      Drag & drop your resume here, or <span className="text-accent-primary font-semibold">click to browse</span>
                    </p>
                    <p className="text-xs text-text-muted">
                      Supports PDF and DOCX formats (Max 5MB)
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Local Inline Error Message */}
          {fileError && (
            <p className="text-xs text-accent-error font-medium mt-2">
              {fileError}
            </p>
          )}
        </div>

        {/* Job Description Textarea */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label htmlFor="job-description" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary">
              Job Description
            </label>
            <span className="text-xs text-text-muted">
              {jobDescription.trim().length > 0 ? `${jobDescription.trim().split(/\s+/).filter(Boolean).length} words` : '0 words'}
            </span>
          </div>
          <textarea
            id="job-description"
            rows={8}
            placeholder="Paste the job description here to analyze candidate-job keyword matching..."
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            disabled={isAnalyzing}
            className="w-full p-4 rounded-xl border border-border-primary bg-background-primary text-text-primary placeholder:text-text-muted shadow-soft-sm focus:outline-none focus:ring-1 focus:ring-accent-primary focus:border-accent-primary resize-y text-sm transition-all duration-200"
          />
        </div>

        {/* Submission Action Button */}
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isSubmitDisabled}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-accent-primary hover:bg-accent-hover disabled:bg-accent-primary/50 text-white font-semibold rounded-xl shadow-soft-md disabled:shadow-none hover:shadow-[0_0_20px_rgb(var(--accent-primary)/0.35)] disabled:hover:shadow-none hover:shadow-soft-lg disabled:cursor-not-allowed transition-all duration-200"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Analyzing Resume...</span>
            </>
          ) : (
            <span>Analyze Resume</span>
          )}
        </button>
      </div>
    </div>
  )
}
