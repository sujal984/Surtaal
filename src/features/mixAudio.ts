import type { Take } from "./takeStore";

export type Channel = {
  id: number;
  level: number;
  offset: number;
  muted: boolean;
  solo: boolean;
};
export type Track = Channel & { audio: AudioBuffer };
export const channel = (id: number): Channel => ({
  id,
  level: 75,
  offset: 0,
  muted: false,
  solo: false,
});
export const draftKey = "surtaal-mix-v1";

export function readDraft(takes: Take[], selected?: number): Channel[] {
  try {
    const saved = JSON.parse(localStorage.getItem(draftKey) ?? "null");
    if (Array.isArray(saved)) {
      const seen = new Set<number>();
      return saved
        .filter((c) => {
          if (
            !c ||
            seen.has(c.id) ||
            !takes.some((t) => t.id === c.id) ||
            !Number.isFinite(c.level) ||
            c.level < 0 ||
            c.level > 100 ||
            !Number.isFinite(c.offset) ||
            Math.abs(c.offset) > 30 ||
            typeof c.solo !== "boolean" ||
            typeof c.muted !== "boolean"
          )
            return false;
          seen.add(c.id);
          return true;
        })
        .slice(0, 4);
    }
  } catch {}
  return selected ? [channel(selected)] : [];
}
export function gain(c: Channel, solo: boolean) {
  return c.muted || (solo && !c.solo) ? 0 : c.level / 100;
}

export function waveform(audio: AudioBuffer) {
  const data = audio.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / 100));
  const peaks = Array.from({ length: 100 }, (_, i) => {
    let peak = 0;
    for (
      let j = i * step;
      j < (i + 1) * step;
      j += Math.max(1, Math.floor(step / 800))
    )
      peak = Math.max(peak, Math.abs(data[j] || 0));
    return peak;
  });
  const max = Math.max(0.001, ...peaks);
  return peaks.map((v) => v / max);
}

// Estimate the first audible attack relative to each take's peak.
// Retain a short lead-in so the transient is not clipped.
export function firstAttack(audio: AudioBuffer) {
  const samples = Array.from({ length: audio.numberOfChannels }, (_, i) =>
    audio.getChannelData(i),
  );
  let peak = 0;
  for (const data of samples) {
    for (let i = 0; i < data.length; i += 4)
      peak = Math.max(peak, Math.abs(data[i]));
  }
  const threshold = Math.max(0.001, peak * 0.03);
  for (let i = 0; i < audio.length; i++) {
    for (const data of samples)
      if (Math.abs(data[i]) >= threshold) return i / audio.sampleRate;
  }
  return null;
}

// The same source positions are used for playback, seeking and offline rendering.
export function schedule(
  ctx: BaseAudioContext,
  output: AudioNode,
  tracks: Track[],
  when: number,
  position: number,
) {
  const solo = tracks.some((c) => c.solo);
  return tracks.map((c) => {
    const source = ctx.createBufferSource(),
      volume = ctx.createGain();
    source.buffer = c.audio;
    volume.gain.value = gain(c, solo);
    source.connect(volume).connect(output);
    const elapsed = position - c.offset;
    if (elapsed < c.audio.duration)
      source.start(when + Math.max(0, -elapsed), Math.max(0, elapsed));
    return { source, volume, id: c.id };
  });
}

export async function renderWav(tracks: Track[]) {
  const solo = tracks.some((c) => c.solo);
  const audible = tracks.filter((c) => gain(c, solo) > 0);
  const seconds = Math.max(...audible.map((c) => c.audio.duration + c.offset));
  if (!(seconds > 0)) throw Error("No audible tracks");
  const rate = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.connect(ctx.destination);
  schedule(ctx, limiter, audible, 0, 0);
  const buffer = await ctx.startRendering();
  const bytes = buffer.length * 4;
  const header = new DataView(new ArrayBuffer(44));
  function text(offset: number, value: string) {
    for (let i = 0; i < value.length; i++)
      header.setUint8(offset + i, value.charCodeAt(i));
  }
  text(0, "RIFF");
  header.setUint32(4, 36 + bytes, true);
  text(8, "WAVEfmt ");
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 2, true);
  header.setUint32(24, rate, true);
  header.setUint32(28, rate * 4, true);
  header.setUint16(32, 4, true);
  header.setUint16(34, 16, true);
  text(36, "data");
  header.setUint32(40, bytes, true);
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1);
  const pcm = new DataView(new ArrayBuffer(bytes));
  const sample = (n: number) =>
    Math.round(Math.max(-1, Math.min(1, n)) * 32767);
  for (let i = 0; i < buffer.length; i++) {
    pcm.setInt16(i * 4, sample(left[i]), true);
    pcm.setInt16(i * 4 + 2, sample(right[i]), true);
  }
  return new Blob([header, pcm], { type: "audio/wav" });
}
