'use client'

import { useState, useRef, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Send, ArrowLeft, User, Camera, Volume2, VolumeX } from 'lucide-react'
import { cleanResponseText } from '@/lib/textCleaner'
import { getPersonaById } from '@/lib/personas'
import ThemeToggle from '@/components/ThemeToggle'
import { useVoice } from '@/lib/hooks/useVoice'
import { speak, stopSpeaking } from '@/lib/tts/speak'
import { Menu } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const personaId = params.id as string
  const persona = getPersonaById(personaId)

  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [userAvatar, setUserAvatar] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Voice toggle hook
  const { voiceEnabled, toggleVoice } = useVoice()

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      stopSpeaking()
    }
  }, [])

  // Redirect if persona not found
  useEffect(() => {
    if (!persona) {
      router.push('/')
    }
  }, [persona, router])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping])

  // Load user avatar from localStorage
  useEffect(() => {
    const savedAvatar = localStorage.getItem('userAvatar')
    if (savedAvatar) {
      setUserAvatar(savedAvatar)
    }
  }, [])

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const result = reader.result as string
        setUserAvatar(result)
        localStorage.setItem('userAvatar', result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Simulate typing delay based on message length (fallback when voice is off)
  const calculateTypingDelay = (text: string): number => {
    const baseDelay = 3000 // 3 seconds base
    const charDelay = 20 // 20ms per character
    const maxDelay = 8000 // Max 8 seconds
    const calculated = baseDelay + (text.length * charDelay)
    return Math.min(calculated, maxDelay)
  }

  // Type text character by character with natural pacing (fallback when voice is off)
  const typeText = async (fullText: string, onUpdate: (text: string) => void) => {
    const cleanedText = cleanResponseText(fullText)
    const words = cleanedText.split(' ')
    let currentText = ''

    for (let i = 0; i < words.length; i++) {
      const word = words[i]
      const isLastWord = i === words.length - 1
      
      // Type word character by character
      for (let j = 0; j < word.length; j++) {
        currentText += word[j]
        onUpdate(currentText)
        await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 40)) // 30-70ms per char
      }

      // Add space after word (except last)
      if (!isLastWord) {
        currentText += ' '
        onUpdate(currentText)
        await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100)) // 50-150ms pause between words
      }
    }
  }

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading || !persona) return

    // Stop any currently playing audio
    stopSpeaking()

    const userMessage: Message = { role: 'user', content }
    const newMessages = [...messages, userMessage]
    setMessages(newMessages)
    setInput('')
    setIsLoading(true)
    setIsTyping(true)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: newMessages,
          personaId: persona.id,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMsg = errorData.error || `HTTP ${response.status}: ${response.statusText}`
        const details = errorData.details || ''
        throw new Error(`${errorMsg}${details ? ` - ${details}` : ''}`)
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('No response body')
      }

      const decoder = new TextDecoder()
      let fullResponse = ''
      let buffer = ''

      // Collect full response first
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            if (data === '[DONE]') {
              break
            }
            if (data) {
              try {
                const parsed = JSON.parse(data)
                if (parsed.content) {
                  fullResponse += parsed.content
                }
              } catch (e) {
                console.warn('Failed to parse SSE data:', data, e)
              }
            }
          }
        }
      }

      const assistantMessageIndex = newMessages.length
      const cleanedText = cleanResponseText(fullResponse)
      
      // Show text instantly
      setMessages([...newMessages, { role: 'assistant', content: cleanedText }])
      setIsTyping(false)

      // Speak the message if voice is enabled
      if (voiceEnabled && cleanedText.trim()) {
        // Speak asynchronously without blocking UI
        speak(cleanedText).catch((error) => {
          console.error('TTS error:', error)
          // Don't show error to user, just log it
        })
      }

    } catch (error) {
      console.error('Error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      setMessages([...newMessages, {
        role: 'assistant',
        content: `Sorry, I encountered an error: ${errorMessage}. Please check your API key and try again.`,
      }])
    } finally {
      setIsLoading(false)
      setIsTyping(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  if (!persona) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Persona not found
          </h1>
          <Link
            href="/"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            Go back home
          </Link>
        </div>
      </div>
    )
  }

  const avatarImage = persona.avatarImage || `https://ui-avatars.com/api/?name=${persona.name}&size=128&background=random`

  return (
    <div className="min-h-screen flex flex-col bg-[#e5e5ea] dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 dark:text-white">
            Chat with {persona.name}
          </h1>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleVoice}
              className={`p-2 rounded-lg transition-colors ${
                voiceEnabled
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
              title={voiceEnabled ? 'Voice On' : 'Voice Off'}
            >
              {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Disclaimer */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800 px-4 py-2">
        <div className="max-w-4xl mx-auto">
          <p className="text-xs text-amber-900 dark:text-amber-200">
            ⚠️ {persona.disclaimer}
          </p>
        </div>
      </div>


      <div className="flex-1 overflow-y-auto px-2 sm:px-4 py-4">
        <div className="max-w-4xl mx-auto space-y-1">
          {messages.length === 0 && (
            <div className="text-center py-12 space-y-4">
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                Start a conversation with {persona.name}
              </p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden border border-gray-200 dark:border-gray-700">
                  <img
                    src={avatarImage}
                    alt={persona.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                      const parent = e.currentTarget.parentElement
                      if (parent) {
                        parent.className = 'w-8 h-8 rounded-full flex-shrink-0 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center'
                        parent.innerHTML = `<span class="text-white text-xs font-semibold">${persona.avatarLetter}</span>`
                      }
                    }}
                  />
                </div>
              )}
              
              <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[75%] sm:max-w-[65%]`}>
                {msg.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{persona.name}</span>
                  </div>
                )}
                {msg.role === 'user' && (
                  <div className="mb-1 px-1">
                    <span className="text-xs italic text-gray-600 dark:text-gray-400">You</span>
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-2.5 ${
                    msg.role === 'user'
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-sm'
                  }`}
                  style={{
                    borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                  }}
                >
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.4]">
                    {msg.content}
                  </p>
                </div>
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full flex-shrink-0 bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700 flex items-center justify-center overflow-hidden">
                  {userAvatar ? (
                    <img
                      src={userAvatar}
                      alt="You"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-5 h-5 text-white" />
                  )}
                </div>
              )}
            </div>
          ))}

          {/* Only show typing indicator when waiting for response, not when text is being revealed */}
          {isTyping && isLoading && messages.length > 0 && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex items-end gap-2 justify-start">
              <div className="w-8 h-8 rounded-full flex-shrink-0 overflow-hidden border border-gray-200 dark:border-gray-700">
                <img
                  src={avatarImage}
                  alt={persona.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                    const parent = e.currentTarget.parentElement
                    if (parent) {
                      parent.className = 'w-8 h-8 rounded-full flex-shrink-0 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center'
                      parent.innerHTML = `<span class="text-white text-xs font-semibold">${persona.avatarLetter}</span>`
                    }
                  }}
                />
              </div>
              <div className="flex flex-col items-start">
                <div className="mb-1 px-1">
                  <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{persona.name}</span>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 shadow-sm" style={{ borderRadius: '18px 18px 18px 4px' }}>
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-2 sm:px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            title="Upload profile picture"
          >
            <Camera className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />
          <form onSubmit={handleSubmit} className="flex-1 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message"
              className="flex-1 px-4 py-2.5 bg-gray-100 dark:bg-gray-700 rounded-full focus:outline-none focus:ring-2 focus:ring-[#007AFF] focus:bg-white dark:focus:bg-gray-600 text-[15px] transition-colors text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="p-2.5 bg-[#007AFF] text-white rounded-full hover:bg-[#0051D5] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
