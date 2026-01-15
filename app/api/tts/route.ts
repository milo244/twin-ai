import { NextRequest } from 'next/server'

export const runtime = 'nodejs' // Force Node.js runtime, not Edge

export async function POST(req: NextRequest) {
  try {
    // Check API key
    const apiKey = process.env.ELEVENLABS_API_KEY
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'ELEVENLABS_API_KEY not configured' }),
        { 
          status: 500, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    const body = await req.json()
    const { text, voiceId } = body

    // Validate text
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Text is required and must be non-empty' }),
        { 
          status: 400, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // Validate length
    if (text.length > 2000) {
      return new Response(
        JSON.stringify({ error: 'Text must be 2000 characters or less' }),
        { 
          status: 400, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // Use provided voiceId or default
    const targetVoiceId = voiceId || 'EXAVITQu4vr4xnSDxMaL'
    const modelId = 'eleven_turbo_v2'

    // Call ElevenLabs API
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${targetVoiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          'Accept': 'audio/mpeg',
        },
        body: JSON.stringify({
          text: text.trim(),
          model_id: modelId,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.75,
            style: 0.0,
            use_speaker_boost: true,
          },
        }),
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('ElevenLabs API error:', response.status, errorText)
      return new Response(
        JSON.stringify({ 
          error: 'ElevenLabs API error',
          status: response.status,
          details: process.env.NODE_ENV === 'development' ? errorText : undefined
        }),
        { 
          status: response.status || 500, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // Get audio data
    const audioBuffer = await response.arrayBuffer()

    // Return audio with proper headers
    return new Response(audioBuffer, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('TTS API error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
      }),
      { 
        status: 500, 
        headers: { 'Content-Type': 'application/json' } 
      }
    )
  }
}
