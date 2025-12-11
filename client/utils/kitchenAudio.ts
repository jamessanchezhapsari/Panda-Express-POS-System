/**
 * Kitchen Audio Notification Utility
 * Provides audio alerts for new orders and order completions using Web Audio API
 */

import { isAudioEnabled } from "./kitchenSettings";

let audioContext: AudioContext | null = null;

/**
 * Get or create the AudioContext
 * Must be called after a user gesture for the first time
 */
function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  // Resume if suspended (browsers require user gesture)
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
  return audioContext;
}

/**
 * Play a tone with the given parameters
 */
function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = "sine",
  volume: number = 0.3
): void {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

    // Envelope: quick attack, sustain, fade out
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.02);
    gainNode.gain.setValueAtTime(volume, ctx.currentTime + duration - 0.05);
    gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  } catch (e) {
    console.error("Failed to play audio:", e);
  }
}

/**
 * Play a sequence of tones
 */
function playToneSequence(
  tones: Array<{ frequency: number; duration: number; delay: number }>,
  type: OscillatorType = "sine",
  volume: number = 0.3
): void {
  try {
    const ctx = getAudioContext();

    tones.forEach(({ frequency, duration, delay }) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + delay);

      // Envelope
      gainNode.gain.setValueAtTime(0, ctx.currentTime + delay);
      gainNode.gain.linearRampToValueAtTime(
        volume,
        ctx.currentTime + delay + 0.02
      );
      gainNode.gain.setValueAtTime(
        volume,
        ctx.currentTime + delay + duration - 0.05
      );
      gainNode.gain.linearRampToValueAtTime(
        0,
        ctx.currentTime + delay + duration
      );

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start(ctx.currentTime + delay);
      oscillator.stop(ctx.currentTime + delay + duration);
    });
  } catch (e) {
    console.error("Failed to play audio sequence:", e);
  }
}

/**
 * Play new order notification sound
 * A bright, attention-grabbing double chime
 */
export function playNewOrderSound(): void {
  if (!isAudioEnabled()) return;

  // Ascending two-note chime (C5 -> E5)
  playToneSequence(
    [
      { frequency: 523.25, duration: 0.15, delay: 0 }, // C5
      { frequency: 659.25, duration: 0.2, delay: 0.15 }, // E5
    ],
    "sine",
    0.35
  );
}

/**
 * Play order completed notification sound
 * A pleasant, lower confirmation tone
 */
export function playCompletedSound(): void {
  if (!isAudioEnabled()) return;

  // Descending two-note confirmation (G4 -> C4)
  playToneSequence(
    [
      { frequency: 392.0, duration: 0.12, delay: 0 }, // G4
      { frequency: 261.63, duration: 0.18, delay: 0.12 }, // C4
    ],
    "sine",
    0.25
  );
}

/**
 * Play a test sound to verify audio is working
 * Useful for the settings UI
 */
export function playTestSound(): void {
  // Play regardless of audio enabled setting (for testing)
  playToneSequence(
    [
      { frequency: 440, duration: 0.1, delay: 0 }, // A4
      { frequency: 554.37, duration: 0.1, delay: 0.1 }, // C#5
      { frequency: 659.25, duration: 0.15, delay: 0.2 }, // E5
    ],
    "sine",
    0.3
  );
}

/**
 * Initialize audio context with a user gesture
 * Call this on first user interaction with the kitchen display
 */
export function initializeAudio(): void {
  try {
    getAudioContext();
  } catch (e) {
    console.error("Failed to initialize audio context:", e);
  }
}
