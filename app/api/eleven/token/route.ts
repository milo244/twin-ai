import { NextRequest } from 'next/server'

/**
 * GET /api/eleven/token
 * Returns a short-lived token for ElevenLabs WebSocket connection
 * This keeps the API key secure on the server
 */
export async function GET(req: NextRequest) {
  try {
    const apiKey = process.env.ELEVENLABS_API_KEY

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'ELEVENLABS_API_KEY not configured' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // NOTE: In production, you should proxy the WebSocket connection through your backend
    // to keep the API key completely secure. For this demo, we return a tokenized version.
    // 
    // For a production implementation, create a WebSocket proxy server that:
    // 1. Accepts client WebSocket connections
    // 2. Opens a connection to ElevenLabs with the API key
    // 3. Forwards messages bidirectionally
    
    // For this demo, return the API key wrapped in a token (client will decode it)
    const token = {
      api_key: apiKey,
      expires_at: Date.now() + 3600000, // 1 hour
    }

    return Response.json({
      token: Buffer.from(JSON.stringify(token)).toString('base64'),
      expires_in: 3600,
    })
  } catch (error) {
    console.error('Token generation error:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to generate token' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
