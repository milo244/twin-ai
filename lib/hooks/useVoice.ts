'use client'

import { useState, useEffect } from 'react'

const STORAGE_KEY = 'twinai.voiceEnabled'

/**
 * Hook for managing voice toggle state
 * Persists to localStorage
 */
export function useVoice() {
  const [voiceEnabled, setVoiceEnabled] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved !== null) {
        setVoiceEnabled(saved === 'true')
      }
    } catch (error) {
      console.error('Error loading voice preference:', error)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Save to localStorage when changed
  const toggleVoice = () => {
    const newValue = !voiceEnabled
    setVoiceEnabled(newValue)
    try {
      localStorage.setItem(STORAGE_KEY, String(newValue))
    } catch (error) {
      console.error('Error saving voice preference:', error)
    }
  }

  return {
    voiceEnabled,
    toggleVoice,
    isLoading,
  }
}
