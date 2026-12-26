import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  SlidersHorizontal,
  Check,
  Download,
  Pause,
  Pencil,
  Play,
  Repeat,
  Square,
  Trash2,
  X,
} from "lucide-react";
import * as engine from "../engine/audio";
import type { Settings } from "./settings";
import {
  capture,
  download,
  listTakes,
  removeTake,
  saveTake,
  type Take,
} from "./takeStore";
import "./takes.scss";
import TakeMixer from "./TakeMixer";
import { waveform } from "./mixAudio";

function clock(seconds: number) {
  return (
    Math.floor(seconds / 60) +
    ":" +
    String(Math.floor(seconds % 60)).padStart(2, "0")
  );
}

function Playback({ take, p }: { take: Take; p: Settings }) {
  const [buffer, setBuffer] = useState<AudioBuffer>();
  const [error, fail] = useState(false);
  const [position, seek] = useState(0),
    [playing, play] = useState(false),
    [loop, repeat] = useState(false),
    [speed, rate] = useState(1);
  const [peaks, draw] = useState<number[]>([]);
  const offset = useRef(0);
  const [seekVersion, restart] = useState(0);
  useEffect(() => {
    let active = true;
    take.blob
      .arrayBuffer()
      .then((bytes) => engine.context().decodeAudioData(bytes))
      .then((audio) => {
        if (!active) return;
        draw(waveform(audio));
        setBuffer(audio);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [take.blob]);
  useEffect(() => {
    if (!buffer || !playing) return;
    const ctx = engine.context(),
      source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = speed;
    source.connect(engine.output());
    const start = ctx.currentTime,
      from = offset.current;
    source.start(start, from);
    function update() {
      const elapsed = from + (ctx.currentTime - start) * speed;
      offset.current = loop
        ? elapsed % buffer!.duration
        : Math.min(elapsed, buffer!.duration);
      seek(offset.current);
    }
    const timer = setInterval(update, 50);
    function pause() {
      update();
      play(false);
    }
    window.addEventListener("halt", pause);
    source.onended = () => {
      offset.current = 0;
      seek(0);
      play(false);
    };
    return () => {
      clearInterval(timer);
      source.onended = null;
      source.stop();
      source.disconnect();
      window.removeEventListener("halt", pause);
    };
  }, [buffer, playing, loop, speed, seekVersion]);
  if (error)
    return <span>Preview unavailable. Download the audio to keep it.</span>;
  if (!buffer) return <span>Preparing audio…</span>;
  return (
    <div className="take-playback">
      <button
        className="listen"
        aria-label={playing ? "Pause take" : "Play take"}
        onClick={() => {
          if (!playing) {
            void engine
              .context()
              .resume()
              .catch(() => {
                play(false);
                fail(true);
              });
            engine.volume(p.mute ? 0 : p.volume / 100);
            if (offset.current >= buffer.duration) offset.current = 0;
          }
          play(!playing);
        }}
      >
        {playing ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
      </button>
      <div className="take-wave">
        {peaks.map((n, i) => (
          <i
            key={i}
            data-past={i / 100 < position / buffer.duration}
            style={{ height: Math.max(3, Math.sqrt(n) * 32) }}
          />
        ))}
        <input
          type="range"
          aria-label="Take position"
          value={position}
          max={buffer.duration}
          step=".01"
          onChange={(e) => {
            restart((n) => n + 1);
            offset.current = +e.target.value;
            seek(offset.current);
          }}
        />
      </div>
      <span>
        {clock(position)} / {clock(buffer.duration)}
      </span>
      <button
        aria-label="Loop take"
        aria-pressed={loop}
        data-on={loop}
        onClick={() => repeat(!loop)}
      >
        <Repeat size={16} />
      </button>
      <select
        aria-label="Take speed"
        value={speed}
        onChange={(e) => rate(+e.target.value)}
      >
        {[0.5, 0.75, 1, 1.25, 1.5, 2].map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Takes({
  hidden,
  instrument,
  settings,
}: {
  hidden: boolean;
  instrument: string;
  settings: Settings;
}) {
  const [items, setItems] = useState<Take[]>([]),
    [selected, select] = useState<number>();
  const [mix, mixing] = useState(false);
  const [open, show] = useState(false),
    [edit, editing] = useState(false),
    [confirm, ask] = useState(false);
  const [state, setState] = useState<"idle" | "recording" | "saving">("idle");
  const [meter, display] = useState({ seconds: 0, peak: 0 });
  const [message, notice] = useState("");
  const live = useRef<ReturnType<typeof capture> | null>(null);
  const current = items.find((t) => t.id === selected) ?? items[0];
  function choose(id?: number) {
    select(id);
    editing(false);
    ask(false);
  }
  function stop() {
    if (!live.current) return;
    setState("saving");
    live.current.stop();
    live.current = null;
  }
  useEffect(() => {
    let active = true;
    listTakes()
      .then((saved) => {
        if (active)
          setItems((old) => [
            ...old,
            ...saved.reverse().filter((t) => !old.some((a) => a.id === t.id)),
          ]);
      })
      .catch(() => {
        if (active)
          notice("Storage unavailable. Download takes before leaving.");
      });
    window.addEventListener("halt", stop);
    return () => {
      active = false;
      window.removeEventListener("halt", stop);
      stop();
    };
  }, []);
  useEffect(() => {
    if (state !== "recording") return;
    function warn(e: BeforeUnloadEvent) {
      if (live.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    const timer = setInterval(() => {
      const data = live.current?.read();
      if (!data) return;
      display(data);
      if (data.seconds >= 300) stop();
    }, 80);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [state]);
  async function store(take: Take) {
    setItems((old) =>
      [take, ...old.filter((t) => t.id !== take.id)].sort(
        (a, b) => b.id - a.id,
      ),
    );
    choose(take.id);
    show(true);
    try {
      await saveTake(take);
      notice("");
    } catch {
      notice(
        "Couldn’t save on this device. Download this take before leaving.",
      );
    }
  }
  function record() {
    if (live.current) {
      stop();
      return;
    }
    if (settings.visual || settings.mute || !settings.volume) {
      notice("Enable sound and turn up the volume to record.");
      return;
    }
    try {
      const ctx = engine.context();
      engine.volume(settings.volume / 100);
      void ctx.resume().catch(() => {
        stop();
        notice("Couldn’t start audio.");
      });
      live.current = capture(instrument, (take) => {
        live.current = null;
        if (take) void store(take);
        else notice("No audio captured. Try a longer take.");
        setState("idle");
      });
      mixing(false);
      show(false);
      notice("");
      display({ seconds: 0, peak: 0 });
      setState("recording");
      document
        .querySelector<HTMLElement>("section[data-focus=true]")
        ?.focus({ preventScroll: true });
    } catch {
      notice("Recording isn’t available in this browser.");
    }
  }
  if (hidden) return null;
  return (
    <div data-takes="">
      <div className="take-bar">
        <button
          className="record"
          disabled={state === "saving"}
          onClick={record}
          title="Capture up to five minutes of studio audio without a microphone"
        >
          {state === "recording" ? (
            <>
              <Square size={12} fill="currentColor" />
              Finish take
            </>
          ) : (
            <>
              <i />
              {state === "saving" ? "Saving…" : "Record"}
            </>
          )}
        </button>
        {state === "recording" ? (
          <>
            <span role="timer">{clock(meter.seconds)} / 5:00</span>
            <div className="take-meter">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} data-lit={i < Math.sqrt(meter.peak) * 18} />
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              aria-expanded={open}
              onClick={() => {
                mixing(false);
                show(!open);
                choose(selected);
              }}
            >
              <AudioLines size={17} />
              My takes <span>{items.length}</span>
            </button>
            {current && (
              <button
                aria-expanded={mix}
                onClick={() => {
                  show(false);
                  choose(selected);
                  mixing(!mix);
                }}
              >
                <SlidersHorizontal size={16} />
                Mixer
              </button>
            )}
          </>
        )}
        {message && <small role="status">{message}</small>}
      </div>
      {mix && current && (
        <TakeMixer items={items} selected={current.id} p={settings} />
      )}
      {open && (
        <div className="take-tray">
          {!current ? (
            <p>
              Record up to five minutes of studio audio per take. Your takes
              stay in this browser. No microphone needed.
            </p>
          ) : (
            <>
              <div className="take-actions">
                {edit ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const title = String(
                        new FormData(e.currentTarget).get("title"),
                      ).trim();
                      if (title) void store({ ...current, title });
                    }}
                  >
                    <input
                      autoFocus
                      aria-label="Take name"
                      name="title"
                      required
                      pattern=".*\S.*"
                      maxLength={60}
                      defaultValue={current.title}
                    />
                    <button aria-label="Save name">
                      <Check size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel rename"
                      onClick={() => editing(false)}
                    >
                      <X size={16} />
                    </button>
                  </form>
                ) : confirm ? (
                  <>
                    Delete this take?
                    <button
                      onClick={() => {
                        void removeTake(current.id)
                          .then(() => {
                            setItems((old) =>
                              old.filter((t) => t.id !== current.id),
                            );
                            choose();
                          })
                          .catch(() => notice("Couldn’t delete this take."));
                      }}
                    >
                      Delete
                    </button>
                    <button onClick={() => ask(false)}>Keep</button>
                  </>
                ) : (
                  <>
                    <select
                      aria-label="Saved takes"
                      value={current.id}
                      onChange={(e) => choose(+e.target.value)}
                    >
                      {items.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} · {new Date(t.id).toLocaleDateString()} ·{" "}
                          {clock(t.duration)}
                        </option>
                      ))}
                    </select>
                    <button
                      aria-label="Rename take"
                      title="Rename"
                      onClick={() => editing(true)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      aria-label="Download take"
                      title="Download audio"
                      onClick={() => download(current)}
                    >
                      <Download size={17} />
                    </button>
                    <button
                      aria-label="Delete take"
                      title="Delete"
                      onClick={() => ask(true)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
              <Playback key={current.id} take={current} p={settings} />
              <small>
                {current.instrument} · {new Date(current.id).toLocaleString()} ·
                Local takes · Download to keep a copy
              </small>
            </>
          )}
        </div>
      )}
    </div>
  );
}
