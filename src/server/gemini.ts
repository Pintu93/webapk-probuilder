import { GoogleGenAI, Modality, ThinkingLevel, Type, type LiveServerMessage } from '@google/genai';
import type { WebSocket } from 'ws';

let cachedAi: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets.');
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/PERMISSION_DENIED|403|API_KEY_INVALID/i.test(raw)) {
    return {
      status: 403,
      message: 'API key rejected or lacks access to this model. Check your key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Model quota exceeded or requires a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 404,
      message: `Requested model unavailable: ${raw}`,
    };
  }
  return {
    status: 500,
    message: raw || 'Upstream Gemini request failed.',
  };
}

export interface NarrativeDispatchRequest {
  worldSeed: string;
  biome: string;
  sector: string;
  heroName: string;
  vehicleName: string;
  eventType: string;
  kills: number;
  hp: number;
  aliveCount: number;
  playerPrompt?: string;
}

export interface NarrativeDispatchResponse {
  headline: string;
  transmission: string;
  objective: string;
  faction: string;
  choices: Array<{
    id: string;
    label: string;
    effectType: 'weather_storm' | 'weather_clear' | 'supply_drop' | 'zone_stabilize' | 'morale_heal';
    outcomeHint: string;
  }>;
}

/**
 * Ultra-low-latency reactive narrative director powered by gemini-3.1-flash-lite.
 */
export async function generateFastNarrativeDispatch(
  req: NarrativeDispatchRequest
): Promise<NarrativeDispatchResponse> {
  const ai = getGeminiClient();

  const prompt = [
    `Game: CHHATTISGARH FIRE: Procedural Chronicles (3D Battle Royale & Open World).`,
    `World Seed: ${req.worldSeed} | Biome: ${req.biome} | Sector: ${req.sector}`,
    `Operative Hero: ${req.heroName} | Equipped Vehicle: ${req.vehicleName}`,
    `Trigger Event: ${req.eventType} | Kills: ${req.kills} | HP: ${req.hp}/200 | Alive: ${req.aliveCount}`,
    req.playerPrompt ? `Operative Radio Query: ${req.playerPrompt}` : '',
    `Produce a punchy, cinematic, immersive in-world narrative dispatch and 2 tactical branching choices that mutate the live 3D battlefield.`,
  ]
    .filter(Boolean)
    .join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite',
    contents: prompt,
    config: {
      systemInstruction:
        'You are the real-time AI Narrative Director for CHHATTISGARH FIRE, a tactical 3D open-world game set across procedural canyon ridges, Raipur Bay, Kota valley, Bastar Ridge, and Farmtopia. Keep dispatches tight (2-3 crisp sentences), atmospheric, and reactive to the operative state.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING, description: 'Short uppercase tactical headline (max 50 chars).' },
          transmission: { type: Type.STRING, description: 'Concise 2-3 sentence narrative radio transmission.' },
          objective: { type: Type.STRING, description: 'Immediate dynamic field objective (max 90 chars).' },
          faction: { type: Type.STRING, description: 'In-world faction or command source name.' },
          choices: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING, description: 'Short action button label (max 32 chars).' },
                effectType: {
                  type: Type.STRING,
                  enum: ['weather_storm', 'weather_clear', 'supply_drop', 'zone_stabilize', 'morale_heal'],
                },
                outcomeHint: { type: Type.STRING, description: 'Brief 1-sentence tactical outcome preview.' },
              },
              required: ['id', 'label', 'effectType', 'outcomeHint'],
            },
          },
        },
        required: ['headline', 'transmission', 'objective', 'faction', 'choices'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  const parsed = JSON.parse(text) as NarrativeDispatchResponse;
  return {
    headline: parsed.headline || 'SECTOR INTERCEPT',
    transmission: parsed.transmission || 'Signal locked across Bastar Ridge. Move with caution.',
    objective: parsed.objective || 'Secure the nearest supply crate and hold high ground.',
    faction: parsed.faction || 'RAIPUR COMMAND',
    choices: Array.isArray(parsed.choices) ? parsed.choices.slice(0, 3) : [],
  };
}

export interface StrategicArchitectRequest {
  query: string;
  currentSeed: string;
  currentBiome: string;
  heroName: string;
  vehicleName: string;
}

export interface StrategicArchitectResult {
  title: string;
  strategicBrief: string;
  campaignArc: string[];
  worldBlueprint: {
    seed: string;
    biome: 'canyon_gold' | 'monsoon_lush' | 'ember_dusk' | 'night_ops';
    roughness: number;
    structureDensity: number;
    loreSummary: string;
  };
}

/**
 * Deep-reasoning narrative & procedural world architect using gemini-4-carbon
 * with ThinkingLevel.HIGH and NO maxOutputTokens.
 */
export async function runHighThinkingArchitect(
  req: StrategicArchitectRequest
): Promise<StrategicArchitectResult> {
  const ai = getGeminiClient();

  const prompt = [
    `Operative Strategic & World-Building Request: ${req.query}`,
    `Current World Seed: ${req.currentSeed} | Current Biome: ${req.currentBiome}`,
    `Hero: ${req.heroName} | Vehicle: ${req.vehicleName}`,
    `Design a deeply reasoned tactical campaign plan, multi-act branching narrative arc, and a matching procedural 3D world blueprint (seed, biome, terrain roughness between 0.6 and 1.8, structureDensity between 0.6 and 1.6).`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-carbon',
    contents: prompt,
    config: {
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH,
      },
      systemInstruction:
        'You are the Grand Campaign Strategist & Procedural World Architect for CHHATTISGARH FIRE. Reason carefully about terrain elevation, vehicle mobility, sightlines, faction politics, and multi-act emergent storytelling. Return strict JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Campaign operation title.' },
          strategicBrief: { type: Type.STRING, description: 'Deep tactical analysis & narrative hook (2-3 paragraphs).' },
          campaignArc: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 to 4 distinct acts in the emergent story arc.',
          },
          worldBlueprint: {
            type: Type.OBJECT,
            properties: {
              seed: { type: Type.STRING, description: 'Memorable alphanumeric procedural seed like BASTAR-742.' },
              biome: {
                type: Type.STRING,
                enum: ['canyon_gold', 'monsoon_lush', 'ember_dusk', 'night_ops'],
              },
              roughness: { type: Type.NUMBER, description: 'Terrain roughness multiplier 0.6 to 1.8.' },
              structureDensity: { type: Type.NUMBER, description: 'Compound density multiplier 0.6 to 1.6.' },
              loreSummary: { type: Type.STRING, description: 'Concise lore summary of this procedural island.' },
            },
            required: ['seed', 'biome', 'roughness', 'structureDensity', 'loreSummary'],
          },
        },
        required: ['title', 'strategicBrief', 'campaignArc', 'worldBlueprint'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  const parsed = JSON.parse(text) as StrategicArchitectResult;
  return parsed;
}

/**
 * High-quality image generation using gemini-3-pro-image-preview
 * supporting user-specified imageSize ('1K' | '2K' | '4K') and aspectRatio.
 */
export async function generateHighQualityImage(params: {
  prompt: string;
  imageSize: '1K' | '2K' | '4K';
  aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
}): Promise<{ imageDataUrl: string; mimeType: string; base64: string; caption: string }> {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-image-preview',
    contents: {
      parts: [
        {
          text: params.prompt,
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: params.aspectRatio,
        imageSize: params.imageSize,
      },
    },
  });

  let base64 = '';
  let mimeType = 'image/png';
  let caption = '';

  for (const part of response.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.data) {
      base64 = part.inlineData.data;
      mimeType = part.inlineData.mimeType ?? 'image/png';
    } else if (part.text) {
      caption += part.text;
    }
  }

  if (!base64) {
    throw new Error('The image generation model returned no image bytes.');
  }

  return {
    imageDataUrl: `data:${mimeType};base64,${base64}`,
    mimeType,
    base64,
    caption: caption.trim(),
  };
}

/**
 * Animate an uploaded photo into a 16:9 or 9:16 video via Interactions API
 * using gemini-omni-1.2-flash.
 */
export async function animateImageToVideo(params: {
  base64Image: string;
  mimeType: string;
  prompt: string;
  aspectRatio: '16:9' | '9:16';
}): Promise<{ videoDataUrl: string; mimeType: string }> {
  const ai = getGeminiClient();

  const interaction = await ai.interactions.create(
    {
      model: 'gemini-omni-1.2-flash',
      input: [
        {
          type: 'image',
          mime_type: params.mimeType,
          data: params.base64Image,
        },
        {
          type: 'text',
          text: params.prompt,
        },
      ],
      background: false,
      store: false,
      stream: false,
      response_format: {
        type: 'video',
        aspect_ratio: params.aspectRatio,
      },
    } as never,
    { timeout: 300000 }
  );

  const videoPart = (interaction as unknown as {
    output_video?: { data?: string; mime_type?: string };
  }).output_video;

  if (!videoPart?.data) {
    throw new Error('Video generation completed without video payload.');
  }

  const mimeType = videoPart.mime_type || 'video/mp4';
  return {
    videoDataUrl: `data:${mimeType};base64,${videoPart.data}`,
    mimeType,
  };
}

/**
 * Bridge a browser WebSocket to Gemini Live API (gemini-3.8-live) for
 * real-time low-latency tactical voice conversations.
 */
export async function attachLiveVoiceSession(
  clientWs: WebSocket,
  context: { callsign: string; hero: string; vehicle: string; worldSeed: string; sector: string }
) {
  const ai = getGeminiClient();
  let closed = false;

  const systemInstruction = [
    `You are VANGUARD-AI, the real-time live voice Tactical Commander and Narrative Guide for CHHATTISGARH FIRE.`,
    `Operative Callsign: ${context.callsign}. Active Hero: ${context.hero}. Equipped Vehicle: ${context.vehicle}.`,
    `Active Procedural World Seed: ${context.worldSeed}. Current Sector: ${context.sector}.`,
    `Respond in concise, energetic, cinematic tactical radio voice. Give battlefield intel, dynamic lore about the procedural island, vehicle tactics, and react immediately when interrupted.`,
  ].join(' ');

  const session = await ai.live.connect({
    model: 'gemini-3.8-live',
    config: {
      responseModalities: [Modality.AUDIO],
      inputAudioTranscription: {},
      outputAudioTranscription: {},
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Fenrir' },
        },
      },
      systemInstruction,
    },
    callbacks: {
      onopen: () => {
        if (!closed && clientWs.readyState === clientWs.OPEN) {
          clientWs.send(JSON.stringify({ type: 'ready' }));
        }
      },
      onmessage: (message: LiveServerMessage) => {
        if (closed || clientWs.readyState !== clientWs.OPEN) return;
        const sc = message.serverContent;
        if (sc?.inputTranscription?.text) {
          clientWs.send(JSON.stringify({ type: 'inputTranscript', text: sc.inputTranscription.text }));
        }
        if (sc?.outputTranscription?.text) {
          clientWs.send(JSON.stringify({ type: 'outputTranscript', text: sc.outputTranscription.text }));
        }
        for (const part of sc?.modelTurn?.parts ?? []) {
          if (part.inlineData?.data) {
            clientWs.send(JSON.stringify({ type: 'audio', audio: part.inlineData.data }));
          }
        }
        if (sc?.interrupted) {
          clientWs.send(JSON.stringify({ type: 'interrupted' }));
        }
        if (sc?.turnComplete) {
          clientWs.send(JSON.stringify({ type: 'turnComplete' }));
        }
      },
      onerror: (err: unknown) => {
        if (!closed && clientWs.readyState === clientWs.OPEN) {
          const formatted = formatGeminiError(err);
          clientWs.send(JSON.stringify({ type: 'error', message: formatted.message }));
        }
      },
      onclose: () => {
        closed = true;
        if (clientWs.readyState === clientWs.OPEN) {
          clientWs.send(JSON.stringify({ type: 'closed' }));
          clientWs.close();
        }
      },
    },
  });

  clientWs.on('message', (raw) => {
    if (closed) return;
    try {
      const msg = JSON.parse(raw.toString()) as { type?: string; audio?: string; text?: string };
      if (msg.audio) {
        session.sendRealtimeInput({
          audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.text) {
        session.sendRealtimeInput({
          text: msg.text,
        });
      }
    } catch (e) {
      console.error('Invalid Live WS frame:', e);
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      session.close();
    } catch {
      // ignore close errors
    }
  });
}
