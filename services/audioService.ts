
import { GoogleGenAI, Modality } from "@google/genai";
import { generateVoiceNarration } from "./geminiService";
import { AudioStatus } from "../types";

// Helper functions for base64 and PCM decoding as per guidelines
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

class VoiceNarrator {
  private context: AudioContext | null = null;
  private currentBuffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private status: AudioStatus = AudioStatus.IDLE;
  private startTime: number = 0;
  private resumeOffset: number = 0;
  private listeners: ((status: AudioStatus) => void)[] = [];

  constructor() {
    this.context = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  }

  addListener(cb: (status: AudioStatus) => void) {
    this.listeners.push(cb);
  }

  removeListener(cb: (status: AudioStatus) => void) {
    this.listeners = this.listeners.filter(l => l !== cb);
  }

  // Deprecated: kept for compatibility during migration if needed, but we will update consumers
  setCallback(cb: (status: AudioStatus) => void) {
    this.addListener(cb);
  }

  private updateStatus(newStatus: AudioStatus) {
    this.status = newStatus;
    this.listeners.forEach(cb => cb(newStatus));
  }

  async play(text: string, skipConversion: boolean = false) {
    // Stop any existing playback first
    if (this.source) {
      this.source.stop();
      this.source = null;
    }
    this.currentBuffer = null;
    this.resumeOffset = 0;
    
    this.updateStatus(AudioStatus.LOADING);

    try {
      let narrationText = text;
      if (!skipConversion && text.length > 50) {
        narrationText = await generateVoiceNarration(text);
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: narrationText }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio || !this.context) {
        this.updateStatus(AudioStatus.IDLE);
        return;
      }

      this.currentBuffer = await decodeAudioData(
        decode(base64Audio),
        this.context,
        24000,
        1
      );

      this.startFrom(0);
    } catch (error) {
      console.error("Narration failed:", error);
      this.updateStatus(AudioStatus.IDLE);
    }
  }

  private startFrom(offset: number) {
    if (!this.context || !this.currentBuffer) return;

    this.source = this.context.createBufferSource();
    this.source.buffer = this.currentBuffer;
    this.source.connect(this.context.destination);
    
    this.source.onended = () => {
      // Only set to IDLE if we are the current source and it wasn't manually stopped/paused
      if (this.status === AudioStatus.PLAYING) {
        this.updateStatus(AudioStatus.IDLE);
      }
    };

    this.startTime = this.context.currentTime;
    this.resumeOffset = offset;
    this.source.start(0, offset);
    this.updateStatus(AudioStatus.PLAYING);
  }

  pause() {
    if (this.status === AudioStatus.PLAYING && this.source && this.context) {
      this.resumeOffset += this.context.currentTime - this.startTime;
      this.source.stop();
      this.source = null;
      this.updateStatus(AudioStatus.PAUSED);
    }
  }

  resume() {
    if (this.status === AudioStatus.PAUSED && this.currentBuffer) {
      this.startFrom(this.resumeOffset);
    }
  }

  stop() {
    if (this.source) {
      this.source.stop();
      this.source = null;
    }
    this.currentBuffer = null;
    this.resumeOffset = 0;
    this.updateStatus(AudioStatus.IDLE);
  }

  getStatus() {
    return this.status;
  }
}

export const narrator = new VoiceNarrator();

// Keep the simple export for backwards compatibility where state isn't needed
export async function playAudio(text: string, skipNarrationConversion: boolean = false) {
  return narrator.play(text, skipNarrationConversion);
}
