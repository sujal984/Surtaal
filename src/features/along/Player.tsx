import { Stems } from "./Stems";
import { useEffect, useRef, useState } from "react";
import { components, type Spec } from "../../instruments/registry";
import * as engine from "../../engine/audio";
import {
  spec,
  download,
  inspect,
  storage,
  type Project,
  type NoteEvent,
  type Track,
} from "./projects";
import { Picture } from "./Story";
import type { Settings } from "../settings";
type Props = {
  initial: Project;
  s: Spec;
  p: Settings;
  files: Map<string, File>;
  save: (project: Project) => void;
  exit: () => void;
  next: (d: number) => void;
  auto: boolean;
  autoplay: boolean;
  hint: (i?: number, j?: number) => void;
};
export default function Player({
  initial,
  s,
  p,
  files,
  save,
  exit,
  next,
  auto,
  autoplay,
  hint,
}: Props) {
  const [project, set] = useState(initial),
    [mode, modeTo] = useState(initial.source ? "Free Jam" : "Guided"),
    [position, show] = useState(0),
    [running, run] = useState(false),
    [armed, arm] = useState(false),
    [status, say] = useState(""),
    [ready, loaded] = useState(false),
    [mark, drop] = useState(false),
    [loop, range] = useState<[number, number]>([0, 0]),
    [back, mix] = useState(0.7),
    [speed, rate] = useState(1),
    [count, countIn] = useState(false),
    [volume, narrate] = useState(0.85),
    [draft, edit] = useState(initial.guide),
    [showArt, art] = useState(true);
  const capture = useRef<ReturnType<typeof engine.captureLive>>(null),
    [clip, setClip] = useState<Blob>();
  const shouldStart = useRef(autoplay);
  const recordingStage = useRef(s.id);
  const audio = useRef<HTMLAudioElement>(null),
    narration = useRef<HTMLAudioElement>(null);
  const time = useRef({
    offset: 0,
    base: 0,
    live: false,
    record: false,
    previous: -0.001,
    waiting: false,
    cue: 0,
    timer: 0,
    paused: false,
    replay: false,
    matched: false,
    blocking: 0,
    entry: 0,
  });
  const take = useRef<NoteEvent[]>([]),
    sceneEvents = useRef<Project["progress"]>([]),
    latest = useRef(project),
    callbacks = useRef({
      tick: () => {},
      input: (e: Event) => {
        void e;
      },
      halt: () => {},
    });
  const story = !project.source,
    chapter = project.chapters[project.step],
    target = chapter?.targets.find((t) => t.id === s.id)?.i,
    follow = ["Wait", "Continuous"].includes(mode),
    cues = project.guide
      .filter((m) => m.id === s.id)
      .sort((a, b) => a.at - b.at);
  const [cursor, point] = useState(0);
  const current = cues[cursor];
  function clock() {
    const c = time.current;
    return story
      ? c.offset + (c.live ? (performance.now() - c.base) / 1000 : 0)
      : (audio.current?.currentTime ?? 0);
  }
  function commit(data: Partial<Project>) {
    const next = { ...latest.current, ...data };
    latest.current = next;
    set(next);
    save(next);
  }
  function attach(file: File) {
    const el = audio.current!;
    if (el.src) URL.revokeObjectURL(el.src);
    files.set(initial.key, file);
    el.src = URL.createObjectURL(file);
    el.volume = back;
    el.preservesPitch = true;
    el.playbackRate = speed;
  }
  useEffect(() => {
    let live = true;
    const el = audio.current!;
    if (initial.source)
      void (async () => {
        const f =
          files.get(initial.key) ??
          (await storage<File>(initial.key, undefined, "files"));
        if (live && f) {
          files.set(initial.key, f);
          el.src = URL.createObjectURL(f);
          el.volume = 0.7;
        }
      })().catch(() => say("Select your source again"));
    const timer = window.setInterval(() => callbacks.current.tick(), 16);
    const input = (e: Event) => callbacks.current.input(e),
      halt = () => callbacks.current.halt();
    window.addEventListener("performance-input", input);
    window.addEventListener("halt", halt);
    return () => {
      live = false;
      clearInterval(timer);
      window.removeEventListener("performance-input", input);
      window.removeEventListener("halt", halt);
      halt();
      el.pause();
      if (el.src) URL.revokeObjectURL(el.src);
      hint();
    };
  }, [initial.key, initial.source, files, hint]);
  useEffect(() => {
    const el = narration.current!;
    let live = true;
    if (chapter?.narration)
      storage<File>(chapter.narration, undefined, "files").then((f) => {
        if (f && live && !document.hidden) {
          el.src = URL.createObjectURL(f);
          el.play().catch(() => say("Press Narrate to hear this chapter"));
        }
      });
    return () => {
      live = false;
      el.pause();
      if (el.src) {
        URL.revokeObjectURL(el.src);
        el.removeAttribute("src");
      }
    };
  }, [chapter?.narration]);
  useEffect(() => {
    if (audio.current) audio.current.volume = p.mute ? 0 : back;
    if (narration.current) narration.current.volume = p.mute ? 0 : volume;
  }, [back, volume, p.mute, ready]);
  useEffect(() => {
    hint(
      story
        ? mode === "Guided"
          ? target
          : undefined
        : follow
          ? current?.i
          : undefined,
      follow ? cues[cursor + 1]?.i : undefined,
    );
  }, [story, mode, target, hint, follow, current?.i, cursor, cues]);
  function seek(at: number) {
    if (time.current.record) pause();
    const c = time.current;
    engine.stop();
    c.previous = at - 0.0001;
    c.offset = at;
    c.base = performance.now();
    c.waiting = false;
    if (!story && ready) audio.current!.currentTime = at;
    c.cue = cues.filter((m) => m.at < at - 0.001).length;
    point(c.cue);
    show(at);
  }
  function pause(final = true) {
    const c = time.current;
    clearInterval(c.timer);
    c.timer = 0;
    const at = clock();
    c.offset = at;
    c.live = false;
    run(false);
    show(at);
    if (c.replay) set(latest.current);
    audio.current?.pause();
    narration.current?.pause();
    engine.stopLayers();
    if (final) c.replay = false;
    if (c.record && final) {
      if (capture.current) {
        void capture.current().then(setClip);
        capture.current = null;
      }
      c.record = false;
      arm(false);
      const tracks = [...latest.current.tracks];
      if (take.current.length) {
        tracks.push({
          name: spec(take.current[0].id).name + " " + (tracks.length + 1),
          events: [...take.current],
          mute: false,
          solo: false,
          level: 0.8,
        });
        const duration = story
          ? Math.max(latest.current.duration, at, take.current.at(-1)!.at)
          : latest.current.duration;
        commit({
          tracks,
          duration,
          progress:
            story && sceneEvents.current.length
              ? sceneEvents.current
              : latest.current.progress,
        });
        say("Take saved on this device");
      }
      take.current = [];
      sceneEvents.current = [];
    }
  }
  function play(record = false, replay = false) {
    if (document.hidden) return;
    const c = time.current;
    if (c.live || c.timer) return;
    if (record && project.tracks.length >= 40) {
      say("Track limit reached. Export or undo a take.");
      return;
    }
    if (!story && !ready) {
      say("Choose the matching audio file first");
      return;
    }
    if (
      (clock() >= project.duration - 0.015 && (!story || replay)) ||
      replay ||
      (record && project.tracks.length > 0)
    )
      seek(0);
    c.replay = replay;
    if (!p.visual) {
      try {
        engine
          .context()
          .resume()
          .catch(() => {
            pause();
            say("Audio interrupted");
          });
        engine.volume(p.mute ? 0 : p.volume / 100);
      } catch {
        say("Audio unavailable");
        return;
      }
    }
    function go() {
      if (document.hidden) return;
      c.base = performance.now();
      c.live = true;
      c.paused = false;
      c.record = record;
      recordingStage.current = s.id;
      c.entry = 0;
      arm(record);
      run(true);
      say(record ? "Recording" : "Playing");
      if (record && !p.visual) {
        try {
          capture.current = engine.captureLive(s.id);
        } catch {
          capture.current = null;
        }
        if (!capture.current)
          say("Recording events · Audio export unavailable");
      }
      if (record && story)
        sceneEvents.current = [
          { at: clock(), step: project.step, choice: project.choice },
        ];
      if (!story)
        void audio.current!.play().catch(() => {
          pause();
          say("Press play again to resume");
        });
    }
    if (count && record) {
      let n = 3;
      say("3");
      c.timer = window.setInterval(() => {
        if (--n) say(String(n));
        else {
          clearInterval(c.timer);
          c.timer = 0;
          go();
        }
      }, 600);
    } else go();
    document.querySelector("section")?.focus({ preventScroll: true });
  }
  function advance(step: number, success = false) {
    const c = time.current;
    const at = clock();
    if (c.record)
      sceneEvents.current.push({ at, step, choice: project.choice });
    commit({ step });
    say(
      success ? "✓ " + chapter.reaction : step > project.step ? "Skipped" : "",
    );
    if (step === project.chapters.length) {
      if (c.record || c.live) pause();
      if (auto) next(1);
    }
  }
  function recordEvent(e: Event) {
    const data = (e as CustomEvent<NoteEvent & { action: number }>).detail,
      c = time.current;
    if (
      data.id !== (c.record ? recordingStage.current : s.id) ||
      document.hidden ||
      mode === "Listen"
    )
      return;
    const at = clock();
    if (c.record && c.live && take.current.length < 50000) {
      const previous = take.current.at(-1);
      if (
        data.phase !== "bend" ||
        previous?.phase !== "bend" ||
        previous.owner !== data.owner ||
        at - previous.at > 0.01
      )
        take.current.push({ ...data, at: Math.max(previous?.at ?? 0, at) });
    }
    if (data.id !== s.id || data.phase !== "start" || c.replay || c.paused)
      return;
    if (mark && !story) {
      edit((old) =>
        [...old, { at, id: s.id, i: data.action }].sort((a, b) => a.at - b.at),
      );
      drop(false);
      say("Cue added · Save Guide to enable Follow Along");
      return;
    }
    if (
      story &&
      mode === "Guided" &&
      chapter &&
      performance.now() >= c.blocking
    ) {
      if (data.action === target) {
        c.blocking = performance.now() + p.window;
        advance(project.step + 1, true);
      } else
        say(
          s.id === "tabla" && [2, 3].includes(target ?? -1) && data.i === 0
            ? "Add " + s.zones[target! + 4].name
            : target === undefined
              ? "Choose Open or switch instrument"
              : "Try " + s.zones[target].name + " again",
        );
    }
    if (
      !story &&
      follow &&
      current &&
      cursor === c.cue &&
      (c.live || c.waiting)
    ) {
      if (data.action !== current.i) {
        say("Try " + s.zones[current.i].name);
        return;
      }
      const delta = Math.round((at - current.at) * 1000);
      const accepted = c.waiting || Math.abs(delta) <= project.tolerance;
      say(
        c.waiting
          ? "✓ Correct"
          : (accepted ? "✓ " : "") +
              Math.abs(delta) +
              " ms " +
              (delta < 0 ? "early" : "late"),
      );
      if (accepted) {
        c.cue++;
        point(c.cue);
        if (c.waiting) {
          c.waiting = false;
          play();
        }
      }
    }
  }
  function tick() {
    const c = time.current;
    if (!c.live || document.hidden) return;
    const at = clock(),
      previous = c.previous;
    if (at < previous) return;
    if (!story && loop[1] > loop[0] && at >= loop[1]) {
      if (c.record) {
        pause();
        seek(loop[0]);
        return;
      }
      seek(loop[0]);
      return;
    }
    if (!story && follow && current && cursor === c.cue) {
      if (mode === "Wait" && at >= current.at) {
        c.waiting = true;
        pause();
        say("Your turn");
        return;
      }
      if (mode === "Continuous" && at > current.at + project.tolerance / 1000) {
        c.cue++;
        point(c.cue);
        say("Missed · " + s.zones[current.i].name);
      }
    }
    const solo = project.tracks.some((t) => t.solo);
    project.tracks.forEach((track, index) => {
      if (track.mute || (solo && !track.solo)) return;
      const events = track.events;
      let lo = 0,
        hi = events.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (events[mid].at <= previous) lo = mid + 1;
        else hi = mid;
      }
      for (let j = lo; j < events.length && events[j].at <= at; j++) {
        const e = events[j],
          owner = "layer-" + index + "-" + e.owner;
        if (e.phase === "start") {
          if (!p.visual)
            for (const i of components(e.id,e.i))for(const n of e.pitches??[undefined])
              engine.play(
                spec(e.id),
                i,
                owner,
                engine.context().currentTime,
                e.oct ?? 4,
                e.fret ?? 0,
                track.level * (e.strength ?? 1),
                !!e.pizz, (e.strength??.8)/.8,e.sound,n,
              );
          window.dispatchEvent(new CustomEvent("layer", { detail: e }));
        } else if (e.phase === "bend") engine.bend(owner, e.cents ?? 0);
        else engine.release(owner);
      }
    });
    if (story && c.replay) {
      const progress = project.progress.findLast((entry) => entry.at <= at);
      if (
        progress &&
        (progress.step !== project.step || progress.choice !== project.choice)
      )
        set({ ...project, step: progress.step, choice: progress.choice });
      if (at >= project.duration + 0.25) {
        pause();
        c.replay = false;
        set(latest.current);
        say("Replay complete");
        return;
      }
    }
    c.previous = at;
    if (Math.abs(at - position) > 0.045) show(at);
  }
  useEffect(() => {
    callbacks.current = {
      tick,
      input: recordEvent,
      halt: () => {
        pause();
        time.current.waiting = false;
        time.current.replay = false;
      },
    };
  });
  useEffect(() => {
    const c = time.current;
    c.cue = project.guide.filter(
      (m) => m.id === s.id && m.at < c.previous,
    ).length;
    point(c.cue);
    if (!project.guide.some((m) => m.id === s.id) && !story) modeTo("Free Jam");
  }, [s.id, project.guide, story]);
  useEffect(() => {
    if (ready && shouldStart.current) {
      shouldStart.current = false;
      play();
    }
  });
  function adjust(index: number, delta: Partial<Track>) {
    engine.stopLayers();
    commit({
      tracks: project.tracks.map((t, i) =>
        index === i ? { ...t, ...delta } : t,
      ),
    });
  }
  return (
    <div className="player" data-listening={mode === "Listen"}>
      <audio
        ref={audio}
        preload="auto"
        onCanPlay={() => loaded(true)}
        onError={() => say("Unsupported audio. Select another file.")}
        onEnded={() => {
          if (loop[1] > loop[0]) {
            seek(loop[0]);
            audio.current?.play().catch(() => pause());
          } else {
            pause();
            if (auto) next(1);
          }
        }}
      />
      <audio ref={narration} />
      <div className="row">
        <button
          onClick={() => {
            pause();
            exit();
          }}
        >
          Library
        </button>
        <b>{project.title}</b>
        <select
          aria-label="Playing mode"
          value={mode}
          onChange={(e) => {
            pause();
            time.current.paused = false;
            modeTo(e.target.value);
            document.querySelector("section")?.focus();
          }}
        >
          {(story
            ? ["Guided", "Open"]
            : [
                "Listen",
                "Free Jam",
                ...(cues.length ? ["Wait", "Continuous"] : []),
              ]
          ).map((n) => (
            <option key={n} value={n}>
              {n === "Wait"
                ? "Follow Along · Beginner"
                : n === "Continuous"
                  ? "Follow Along · Timed"
                  : n}
            </option>
          ))}
        </select>
        <button
          onClick={() => {
            pause();
            next(-1);
          }}
          aria-label="Previous item"
        >
          <span>Previous item</span>
        </button>
        <button
          onClick={() => {
            pause();
            next(1);
          }}
          aria-label="Next item"
        >
          <span>Next item</span>
        </button>
      </div>
      {story ? (
        <div className="chapter">
          {showArt && <Picture p={project} />}
          <div>
            <b>
              {chapter
                ? project.step +
                  1 +
                  " / " +
                  project.chapters.length +
                  " · " +
                  chapter.name
                : "The end"}
            </b>
            <p>{chapter?.caption ?? project.ending}</p>
            {project.choices.map((v, i) => (
              <button
                key={i}
                data-on={project.choice === i}
                onClick={() => {
                  if (armed)
                    sceneEvents.current.push({
                      at: clock(),
                      step: project.step,
                      choice: i,
                    });
                  commit({ choice: i });
                }}
              >
                {v}
              </button>
            ))}
            <button
              disabled={!project.step}
              onClick={() => advance(project.step - 1)}
            >
              Back
            </button>
            <button
              onClick={() => {
                pause();
                seek(0);
                advance(0);
                time.current.replay = false;
                time.current.paused = false;
              }}
            >
              Restart
            </button>
            {chapter && (
              <button onClick={() => advance(project.step + 1)}>
                {mode === "Guided" ? "Skip" : "Next"}
              </button>
            )}
            <button
              onClick={() => {
                time.current.paused = !time.current.paused;
                if (time.current.paused) pause();
                say(time.current.paused ? "Paused" : "Ready");
              }}
            >
              {status === "Paused" ? "Resume" : "Pause"}
            </button>
            <button onClick={() => art(!showArt)}>Art</button>
            {chapter?.narration && (
              <>
                <button
                  onClick={() =>
                    narration.current
                      ?.play()
                      .catch(() => say("Narration unavailable"))
                  }
                >
                  Narrate
                </button>
                <input
                  aria-label="Narration volume"
                  type="range"
                  min="0"
                  max="1"
                  step=".05"
                  value={volume}
                  onChange={(e) => narrate(+e.target.value)}
                />
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {!ready && (
            <label>
              Choose matching file
              <input
                type="file"
                accept="audio/*"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f)
                    try {
                      if (
                        f.name + ":" + f.size !== project.source ||
                        Math.abs((await inspect(f)) - project.duration) > 0.2
                      )
                        throw Error();
                      attach(f);
                    } catch {
                      say(
                        "Choose the original file to keep your takes aligned.",
                      );
                    }
                }}
              />
            </label>
          )}
          <div className="row">
            <button onClick={() => (running ? pause() : play())}>
              {running ? "Pause" : "Start"}
            </button>
            <button
              onClick={() => {
                pause();
                seek(0);
              }}
            >
              Stop track
            </button>
            <input
              aria-label="Timeline"
              type="range"
              min={0}
              max={project.duration}
              step=".01"
              value={position}
              disabled={armed}
              onChange={(e) => seek(+e.target.value)}
            />
            {position.toFixed(1)} / {project.duration.toFixed(1)}s
            <label>
              Backing
              <input
                aria-label="Backing"
                type="range"
                min="0"
                max="1"
                step=".01"
                value={back}
                onChange={(e) => mix(+e.target.value)}
              />
            </label>
            <select
              aria-label="Speed, preserve pitch"
              value={speed}
              onChange={(e) => {
                audio.current!.playbackRate = +e.target.value;
                rate(+e.target.value);
              }}
            >
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((n) => (
                <option value={n} key={n}>
                  {n}× · keep pitch
                </option>
              ))}
            </select>
            <button onClick={() => range([position, 0])}>
              A {loop[0].toFixed(1)}
            </button>
            <button
              disabled={position <= loop[0] + 0.1}
              onClick={() => range([loop[0], position])}
            >
              B {loop[1].toFixed(1)}
            </button>
            <button onClick={() => range([0, 0])}>Clear loop</button>
          </div>
          <Stems source={audio} mute={p.mute} duration={project.duration} />
          <details className="guide-editor">
            <summary>Guide editor · {draft.length} cues</summary>
            <div className="mix-controls">
              <button
                data-on={mark}
                onClick={() => {
                  drop(!mark);
                  document.querySelector("section")?.focus();
                }}
              >
                Mark with next stroke
              </button>
              <label>
                {" "}
                ±{project.tolerance} ms
                <input
                  type="range"
                  min="40"
                  max="500"
                  value={project.tolerance}
                  onChange={(e) => commit({ tolerance: +e.target.value })}
                />
              </label>
              {draft.map((v, i) => (
                <span key={i}>
                  <button onClick={() => seek(v.at)}>
                    {v.at.toFixed(2)} · {spec(v.id).zones[v.i].name}
                  </button>
                  <button onClick={() => edit(draft.filter((_, j) => j !== i))}>
                    Remove
                  </button>
                </span>
              ))}
              <button
                onClick={() => {
                  commit({ guide: [...draft] });
                  say("Guide saved");
                }}
              >
                Save Guide
              </button>
            </div>
          </details>
        </>
      )}
      <div className="row">
        {mode !== "Listen" && (
          <button
            data-on={armed}
            onClick={() => {
              if (armed) pause();
              else {
                if (running) pause();
                play(true);
              }
            }}
          >
            {armed ? "Finish take" : project.tracks.length ? "Layer" : "Record"}
          </button>
        )}
        {!armed && (
          <label>
            <input
              type="checkbox"
              checked={count}
              onChange={() => countIn(!count)}
            />{" "}
            Count-in
          </label>
        )}
        {!!project.tracks.length && (
          <button
            onClick={() => {
              if (running) pause();
              else play(false, true);
            }}
          >
            {running ? "Pause replay" : "Replay"}
          </button>
        )}
        <details className="mixer">
          <summary>Tracks · {project.tracks.length}</summary>
          <div className="mix-controls">
            {project.tracks.map((t, i) => (
              <div key={i}>
                <input
                  aria-label="Track name"
                  value={t.name}
                  onChange={(e) =>
                    adjust(i, { name: e.target.value.slice(0, 100) || "Take" })
                  }
                />
                <button
                  data-on={t.mute}
                  onClick={() => adjust(i, { mute: !t.mute })}
                >
                  Mute
                </button>
                <button
                  data-on={t.solo}
                  onClick={() => adjust(i, { solo: !t.solo })}
                >
                  Solo
                </button>
                <input
                  type="range"
                  aria-label="Track volume"
                  min="0"
                  max="1"
                  step=".05"
                  value={t.level}
                  onChange={(e) => adjust(i, { level: +e.target.value })}
                />
              </div>
            ))}
            <button
              disabled={!project.tracks.length || armed}
              onClick={() => {
                pause();
                commit({ tracks: project.tracks.slice(0, -1) });
              }}
            >
              Undo take
            </button>
            <button onClick={() => download(project)}>Export JSON</button>
            {clip && (
              <button
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(clip);
                  a.download =
                    "live-take." +
                    (clip.type.includes("mp4")
                      ? "m4a"
                      : clip.type.includes("ogg")
                        ? "ogg"
                        : "webm");
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                }}
              >
                Download last take audio
              </button>
            )}
            <button
              onClick={() =>
                download({
                  ...project,
                  source: "",
                  key: "performance",
                  chapters: [
                    {
                      name: "Performance",
                      caption: "Your isolated tracks",
                      reaction: "Finished",
                      scene: "river",
                      targets: [{ id: s.id, i: 0 }],
                    },
                  ],
                  step: 0,
                  progress: [],
                  guide: [],
                })
              }
            >
              Export isolated events
            </button>
          </div>
        </details>
        <span role="status">{status}</span>
        {!story && follow && current && (
          <span>
            Next · {s.zones[current.i].name}{" "}
            {p.maps[s.id]?.[current.i] ?? s.zones[current.i].key} at{" "}
            {current.at.toFixed(2)}s
          </span>
        )}
      </div>
    </div>
  );
}
