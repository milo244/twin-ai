/**
 * Client-side TTS helper using ElevenLabs via server proxy
 * Prevents overlapping audio playback
 */

let currentAudio: HTMLAudioElement | null = null
let currentAudioUrl: string | null = null

/**
 * Speak text using ElevenLabs TTS
 * @param text - Text to speak (max 2000 chars)
 * @param voiceId - Optional voice ID (defaults to EXAVITQu4vr4xnSDxMaL)
 * @returns Promise that resolves when audio starts playing
 */
export async function speak(text: string, voiceId?: string): Promise<void> {
  try {
    // Stop any currently playing audio
    stopSpeaking()

    // Validate input
    if (!text || text.trim().length === 0) {
      console.warn('Empty text provided to speak()')
      return
    }

    if (text.length > 2000) {
      console.warn('Text too long, truncating to 2000 characters')
      text = text.substring(0, 2000)
    }

    // Call server endpoint
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: text.trim(),
        voiceId,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || `TTS request failed: ${response.status}`)
    }

    // Get audio blob
    const blob = await response.blob()
    const audioUrl = URL.createObjectURL(blob)

    // Create and play audio
    const audio = new Audio(audioUrl)
    currentAudio = audio
    currentAudioUrl = audioUrl

    // Cleanup on end
    audio.addEventListener('ended', () => {
      cleanup()
    })

    // Cleanup on error
    audio.addEventListener('error', (e) => {
      console.error('Audio playback error:', e)
      cleanup()
    })

    // Play audio
    await audio.play()
  } catch (error) {
    console.error('Error in speak():', error)
    cleanup()
    throw error
  }
}

/**
 * Stop any currently playing audio
 */
export function stopSpeaking(): void {
  if (currentAudio) {
    currentAudio.pause()
    currentAudio.currentTime = 0
    currentAudio = null
  }
  cleanup()
}

/**
 * Cleanup audio resources
 */
function cleanup(): void {
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl)
    currentAudioUrl = null
  }
  currentAudio = null
}
