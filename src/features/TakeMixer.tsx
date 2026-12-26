import { useEffect, useRef, useState } from "react";
import { Pause, Play, Plus, X, Download, RotateCcw } from "lucide-react";
import * as engine from "../engine/audio";
import type { Settings } from "./settings";
import type { Take } from "./takeStore";
import {
  channel,
  firstAttack,
  readDraft,
  draftKey,
  schedule,
  gain,
  renderWav,
  waveform,
  type Channel,
} from "./mixAudio";
import "./takeMixer.scss";

type Clip = { audio: AudioBuffer; peaks: number[]; attack: number | null };
function stamp(n: number) {
  return (
    Math.floor(n / 60) +
    ":" +
    String(Math.floor(n % 60)).padStart(2, "0") +
    "." +
    (Math.floor(n * 10) % 10)
  );
}
export default function TakeMixer({
  items,
  selected,
  p,
}: {
  items: Take[];
  selected?: number;
  p: Settings;
}) {
  const [channels, set] = useState(() => readDraft(items, selected));
  const [clips, load] = useState<Record<number, Clip>>({});
  const [problem, report] = useState(""),
    [temporary, warn] = useState(false);
  const [undo, remember] = useState<number[]>();
  const [position, seek] = useState(0),
    [playing, play] = useState(false),
    [busy, render] = useState(false);
  const session = useRef<ReturnType<typeof schedule>>([]);
  const solo = channels.some((c) => c.solo);
  const available = items.filter((t) => !channels.some((c) => c.id === t.id));
  const tracks = channels.flatMap((c) =>
    clips[c.id] ? [{ ...c, audio: clips[c.id].audio }] : [],
  );
  const length = Math.max(0, ...tracks.map((t) => t.audio.duration + t.offset));
  const ready =
    tracks.length === channels.length &&
    tracks.some((c) => gain(c, solo) > 0 && c.audio.duration + c.offset > 0);
  const missing = channels.find((c) => !clips[c.id]);
  const take = items.find((t) => t.id === missing?.id);
  useEffect(() => {
    if (!take) return;
    let active = true;
    take.blob
      .arrayBuffer()
      .then((bytes) => engine.context().decodeAudioData(bytes))
      .then((audio) => {
        if (active)
          load((old) => ({
            ...old,
            [take.id]: {
              audio,
              peaks: waveform(audio),
              attack: firstAttack(audio),
            },
          }));
      })
      .catch(() => {
        if (active)
          report(
            "Couldn’t decode " +
              take.title +
              ". Remove this track to continue.",
          );
      });
    return () => {
      active = false;
    };
  }, [take]);
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(channels));
      warn(false);
    } catch {
      warn(true);
    }
  }, [channels]);
  function change(next: Channel[]) {
    remember(undefined);
    set(next);
  }
  function align() {
    const attacks = channels.map((c) => clips[c.id]?.attack);
    if (attacks.some((t) => t == null)) {
      report(
        "Couldn’t find a clear start in every track. Adjust offsets manually.",
      );
      return;
    }
    const times = attacks as number[];
    const target = Math.max(0.015, Math.max(...times) - 30);
    if (target - Math.min(...times) > 30) {
      report("Starts are too far apart for the 30-second offset range.");
      return;
    }
    report("");
    seek(0);
    if (undo) {
      change(channels.map((c, i) => ({ ...c, offset: undo[i] })));
      return;
    }
    remember(channels.map((c) => c.offset));
    set(
      channels.map((c, i) => ({
        ...c,
        offset: Math.round((target - times[i]) * 1000) / 1000,
      })),
    );
  }
  function update(id: number, patch: Partial<Channel>) {
    const next = channels.map((c) => (c.id === id ? { ...c, ...patch } : c));
    if (patch.offset !== undefined) remember(undefined);
    set(next);
    const isolated = next.some((c) => c.solo);
    for (const node of session.current) {
      const c = next.find((c) => c.id === node.id);
      if (c)
        node.volume.gain.setTargetAtTime(
          gain(c, isolated),
          engine.context().currentTime,
          0.01,
        );
    }
  }
  function remove(id: number) {
    report("");
    seek(0);
    change(channels.filter((c) => c.id !== id));
    load((old) => {
      const copy = { ...old };
      delete copy[id];
      return copy;
    });
  }
  function stop() {
    for (const { source, volume } of session.current) {
      source.onended = null;
      source.disconnect();
      volume.disconnect();
      try {
        source.stop();
      } catch {
        /* This track ended before the seek position. */
      }
    }
    session.current = [];
  }
  useEffect(() => {
    function pause() {
      stop();
      play(false);
    }
    window.addEventListener("halt", pause);
    return () => {
      window.removeEventListener("halt", pause);
      stop();
    };
  }, []);
  const start = useRef(0);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const now = Math.max(0, engine.context().currentTime - start.current);
      if (now >= length) {
        stop();
        play(false);
        seek(0);
      } else seek(now);
    }, 40);
    return () => clearInterval(timer);
  }, [playing, length]);
  function begin(at: number) {
    stop();
    const ctx = engine.context();
    void ctx.resume().catch(() => {
      stop();
      play(false);
      report("Couldn’t start playback.");
    });
    engine.volume(p.mute ? 0 : p.volume / 100);
    const when = ctx.currentTime + 0.025;
    const from = at >= length ? 0 : at;
    session.current = schedule(ctx, engine.output(), tracks, when, from);
    start.current = when - from;
    seek(from);
    play(true);
  }
  async function exportMix() {
    render(true);
    report("");
    try {
      const data = await renderWav(tracks);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(data);
      link.download = "Surtaal mix.wav";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      report("Couldn’t render the mix. Try fewer or shorter takes.");
    } finally {
      render(false);
    }
  }
  return (
    <div className="mix-desk">
      <div className="mix-controls">
        <button
          className="mix-play"
          aria-label={playing ? "Pause mix" : "Play mix"}
          disabled={!playing && !ready}
          onClick={() => {
            if (playing) {
              stop();
              play(false);
            } else begin(position);
          }}
        >
          {playing ? (
            <Pause size={15} />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
          {playing ? "Pause" : "Play mix"}
        </button>
        <button
          aria-label="Rewind mix"
          disabled={!length}
          onClick={() => (playing ? begin(0) : seek(0))}
        >
          <RotateCcw size={16} />
        </button>
        <span>
          {stamp(position)} / {stamp(length)}
        </span>
        <button
          className="mix-save"
          disabled={!ready || busy}
          onClick={exportMix}
        >
          <Download size={15} />
          {busy ? "Rendering…" : "Export WAV"}
        </button>
      </div>
      {!!channels.length && (
        <input
          type="range"
          aria-label="Mix position"
          min={0}
          max={length}
          step=".01"
          value={position}
          disabled={!length}
          onChange={(e) =>
            playing ? begin(+e.target.value) : seek(+e.target.value)
          }
        />
      )}
      {channels.map((c, i) => {
        const clip = clips[c.id],
          duration = clip?.audio.duration ?? 0;
        const title = items.find((t) => t.id === c.id)?.title;
        const n = i + 1;
        return (
          <div className="mix-track" key={c.id} data-quiet={!gain(c, solo)}>
            <div className="mix-channel">
              <strong title={title}>
                {n} · {title}
              </strong>
              <button
                aria-label={"Mute track " + n}
                aria-pressed={c.muted}
                title="Mute"
                onClick={() => update(c.id, { muted: !c.muted })}
              >
                M
              </button>
              <button
                aria-label={"Solo track " + n}
                aria-pressed={c.solo}
                title="Solo"
                onClick={() => update(c.id, { solo: !c.solo })}
              >
                S
              </button>
              <input
                aria-label={"Volume track " + n}
                type="range"
                min="0"
                max="100"
                value={c.level}
                onChange={(e) => update(c.id, { level: +e.target.value })}
              />
              <span>{c.level}%</span>
              <label>
                Offset{" "}
                <input
                  key={c.offset}
                  disabled={playing || !clip}
                  aria-label={"Offset seconds track " + n}
                  type="number"
                  step=".001"
                  min={Math.max(
                    -30,
                    Math.ceil((-duration + 0.001) * 1000) / 1000,
                  )}
                  max="30"
                  defaultValue={c.offset}
                  onBlur={(e) => {
                    const el = e.currentTarget;
                    const offset = Math.max(
                      +el.min,
                      Math.min(+el.max, Number(el.value) || 0),
                    );
                    el.value = String(offset);
                    if (offset !== c.offset) {
                      seek(0);
                      update(c.id, { offset });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />{" "}
                s
              </label>
              <button
                title="Remove from mix"
                disabled={playing}
                aria-label={"Remove track " + n}
                onClick={() => remove(c.id)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="mix-timeline">
              {clip && length > 0 ? (
                <div
                  style={{
                    left: (c.offset / length) * 100 + "%",
                    width: (duration / length) * 100 + "%",
                  }}
                >
                  {clip.peaks.map((peak, j) => (
                    <i
                      key={j}
                      style={{ height: Math.max(2, Math.sqrt(peak) * 30) }}
                    />
                  ))}
                </div>
              ) : (
                <small>Preparing track…</small>
              )}
              <b
                style={{ left: (length ? (position / length) * 100 : 0) + "%" }}
              />
            </div>
          </div>
        );
      })}
      <div className="mix-bottom">
        {channels.length < 4 && available.length > 0 ? (
          <label>
            <Plus size={15} />
            <select
              disabled={playing}
              aria-label="Add take to mix"
              value=""
              onChange={(e) => {
                change([...channels, channel(+e.target.value)]);
                seek(0);
              }}
            >
              <option value="" disabled>
                Add take · {channels.length}/4
              </option>
              {available.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} · {stamp(t.duration)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span>
            {channels.length === 4
              ? "4 of 4 tracks"
              : "Record another take to add a layer."}
          </span>
        )}
        {channels.length > 1 && (
          <button
            className="align"
            disabled={playing || tracks.length !== channels.length}
            onClick={align}
          >
            {undo ? "Undo alignment" : "Align starts"}
          </button>
        )}
        <small>
          {temporary
            ? "Draft couldn’t be saved."
            : "Draft saved on this device."}{" "}
          {playing
            ? "Pause to edit timing."
            : "Negative offsets trim the start. Positive offsets add a delay."}
        </small>
      </div>
      {problem && <p role="alert">{problem}</p>}
    </div>
  );
}
