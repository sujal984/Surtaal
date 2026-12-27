"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutGrid,
  Scan,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  X,
  Play,
  GraduationCap,
  PanelsTopLeft,
  Square,
  AudioLines,
} from "lucide-react";
import * as audio from "../engine/audio";
import { catalog, components, notes, type Spec } from "../instruments/registry";
import Library from "./InstrumentLibrary";
import Stage from "./Stage";
import InstrumentSettings from "./InstrumentSettings";
import Takes from "./Takes";
import Practice, { practiceModes, type PracticeHash } from "./Practice";
import AmbientRosettes from "./AmbientRosettes";
import { defaults, read, type Settings, type Update } from "./settings";
import css from "./studio.module.scss";
import dynamic from "next/dynamic";
const Tandav = dynamic(() => import("./along/Tandav"), {
  ssr: false,
  loading: () => <div className="along">Opening Shiv Tandav…</div>,
});
const Along = dynamic(() => import("./along/Along"), {
  ssr: false,
  loading: () => <div className="along">Opening library…</div>,
});
function halt() {
  audio.stop();
  window.dispatchEvent(new Event("halt"));
}
function Options({ s, p, update }: { s: Spec; p: Settings; update: Update }) {
  const [message, setMessage] = useState(""),
    [oct, setOct] = useState(4),
    [fret, setFret] = useState(0),
    [layer, setLayer] = useState("normal1");
  const keys = s.zones.map((z, i) => p.maps[s.id]?.[i] || z.key);
  return (
    <>
      <label>
        Studio volume · {p.volume}%{" "}
        <input
          aria-label="Studio volume"
          type="range"
          value={p.volume}
          onChange={(e) => update({ volume: +e.target.value, mute: false })}
        />
      </label>
      <InstrumentSettings {...{ s, p, update }} />
      {(
        [
          ["mirror", "Left-handed view"],
          ["still", "Reduced motion"],
          ["announce", "Announce last stroke"],
          ["visual", "Visual test only"],
        ] as const
      ).map(([key, name]) => (
        <label key={key}>
          {name}
          <input
            type="checkbox"
            checked={p[key]}
            onChange={() => update({ [key]: !p[key] })}
          />
        </label>
      ))}
      <label>
        Strike strength
        <select
          value={p.accent}
          onChange={(e) => update({ accent: +e.target.value })}
        >
          <option value=".6">Soft</option>
          <option value="1">Normal</option>
          <option value="1.45">Accent</option>
        </select>
      </label>
      <label>
        Movable Sa
        <select value={p.sa} onChange={(e) => update({ sa: +e.target.value })}>
          <option value="-1">Off</option>
          {notes.slice(0, 12).map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Pair strokes within {p.window} ms
        <input
          type="range"
          min="10"
          max="90"
          value={p.window}
          onChange={(e) => update({ window: +e.target.value })}
        />
      </label>
      <label>
        Bend ±{p.bend} semitones
        <input
          type="range"
          min="1"
          max="5"
          value={p.bend}
          onChange={(e) => update({ bend: +e.target.value })}
        />
      </label>
      <h3>{s.name} shortcuts</h3>
      <p>
        Number keys and the numeric keypad also trigger pads. Focus a key and
        press its replacement. Shift accents a stroke. Esc stops playback.
      </p>
      {message && <p role="status">{message}</p>}
      {s.zones.map((z, i) => (
        <label key={i}>
          {z.name}
          <input
            aria-label={"Shortcut " + z.name}
            readOnly
            value={keys[i]}
            size={2}
            onKeyDown={(e) => {
              if (e.key === "Tab" || e.key === "Escape") return;
              e.preventDefault();
              const key = e.key.toUpperCase();
              if (
                !/^[A-Z0-9;]$/.test(key) ||
                keys.includes(key) ||
                "ZXMV".includes(key)
              ) {
                setMessage(
                  "Choose an unused letter, number or semicolon. Z, X, M and V are reserved.",
                );
                return;
              }
              keys[i] = key;
              update({ maps: { ...p.maps, [s.id]: keys } });
              setMessage("");
            }}
          />
        </label>
      ))}
      <details>
        <summary>Local samples</summary>
        {s.id === "tabla" && (
          <label>
            Dynamic and take
            <select value={layer} onChange={(e) => setLayer(e.target.value)}>
              {["normal", "soft", "accent"].flatMap((d) =>
                [1, 2].map((n) => (
                  <option key={d + n} value={d + n}>
                    {d} · {n}
                  </option>
                )),
              )}
            </select>
          </label>
        )}
        <p>
          Use isolated recordings you have permission to play. Each assignment
          lasts for this tab session. Up to 6 MB and 15 seconds per file, 64 MB
          decoded in total. Other slots use the bundled samples or instrument
          model.
        </p>
        {s.kind === "frets" ? (
          <label>
            Fret
            <input
              type="number"
              min="0"
              max="13"
              value={fret}
              onChange={(e) =>
                setFret(Math.min(13, Math.max(0, +e.target.value)))
              }
            />
          </label>
        ) : (
          s.kind !== "drum" && (
            <label>
              Starting octave
              <select value={oct} onChange={(e) => setOct(+e.target.value)}>
                {(s.kind === "keys" ? [0, 1, 2, 3, 4, 5, 6, 7] : [3, 4, 5]).map(
                  (n) => (
                    <option key={n}>{n}</option>
                  ),
                )}
              </select>
            </label>
          )
        )}
        {s.zones.map((z, i) => {
          const midi =
            s.kind === "drum"
              ? 0
              : s.kind === "frets"
                ? (s.id === "bass"
                    ? [28, 33, 38, 43]
                    : [40, 45, 50, 55, 59, 64])[i] + fret
                : 12 * (oct + 1) + (i > 12 ? (i === 13 ? 19 : 24) : i);
          const key =
            s.id + "-" + i + "-" + midi + (s.id === "tabla" ? "-" + layer : "");
          return (
            components(s.id, i).length === 1 && (
              <label key={key}>
                {z.name} · {audio.samples.has(key) ? "Assigned" : "Missing"}
                <input
                  type="file"
                  accept="audio/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      try {
                        await audio.assign(key, file);
                        setMessage("Assigned " + file.name);
                      } catch {
                        setMessage(
                          "Cannot decode file or sample limit reached.",
                        );
                      }
                  }}
                />
              </label>
            )
          );
        })}
        <p>{message}</p>
      </details>
      <button onClick={() => update(defaults)}>Reset settings</button>
    </>
  );
}
export default function Studio({ id }: { id: string }) {
  const router = useRouter(),
    [p, setP] = useState(defaults),
    [panel, setPanel] = useState(""),
    [practice, setPractice] = useState(false),
    [tab, setTab] = useState<PracticeHash>("#tunes"),
    [focusMode, setFocusMode] = useState(false),
    [other, setOther] = useState(""),
    [which, setWhich] = useState(0),
    [split, setSplit] = useState(false),
    [choices, setChoices] = useState([0, 2, 4, 5]),
    [full, setFull] = useState(false),
    [error, setError] = useState(false);
  function changeFocus(active: boolean) {
    setFocusMode(active);
    try {
      sessionStorage.setItem("surtaal-focus", String(active));
    } catch {}
  }
  const [tandav, setTandav] = useState(false),
    [tonic, tune] = useState(2);
  const [along, setAlong] = useState(false),
    [player, setPlayer] = useState(id),
    [guide, cue] = useState<[number?, number?, number?]>([]);
  const hint = useCallback(
    (i?: number, j?: number, midi?: number) =>
      cue((old) =>
        old[0] === i && old[1] === j && old[2] === midi ? old : [i, j, midi],
      ),
    [],
  );
  useEffect(() => {
    function go() {
      setTandav(location.hash === "#tandav");
      if (
        location.hash === "#practice" ||
        Object.hasOwn(practiceModes, location.hash)
      ) {
        halt();
        setOther("");
        setWhich(0);
        setSplit(false);
        setAlong(false);
        setTab(
          location.hash === "#practice"
            ? "#tunes"
            : (location.hash as PracticeHash),
        );
        setPractice(true);
        return;
      }
      if (["#train", "#lights", "#bell", "#tandav"].includes(location.hash)) {
        halt();
        setWhich(0);
        setOther("");
        setSplit(false);
        setPractice(false);
        setAlong(true);
      }
    }
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const a = catalog.find((s) => s.id === player)!,
    b = catalog.find((s) => s.id === other),
    current = which && b ? b : a;
  const update: Update = (next) =>
    setP((old) => {
      const data = { ...old, ...next };
      try {
        localStorage.setItem("surtaal-v1", JSON.stringify(data));
      } catch {}
      return data;
    });
  useEffect(() => {
    const data = read();
    try {
      setFocusMode(sessionStorage.getItem("surtaal-focus") === "true");
    } catch {}
    update({
      ...data,
      recent: [id, ...data.recent.filter((n) => n !== id)].slice(0, 5),
    });
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        halt();
        if (!dialog.current?.open) changeFocus(false);
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.metaKey &&
        !e.repeat &&
        !dialog.current?.open &&
        !document.activeElement?.matches(
          "input,select,textarea,[contenteditable=true]",
        )
      ) {
        e.preventDefault();
        document
          .querySelector<HTMLButtonElement>(
            'header button[aria-label="Instruments"]',
          )
          ?.click();
      }
    }
    function screen() {
      setFull(!!document.fullscreenElement);
    }
    function deactivate() {
      halt();
      audio.deactivate();
    }
    window.addEventListener("blur", deactivate);
    window.addEventListener("pagehide", deactivate);
    document.addEventListener("freeze", deactivate);
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", deactivate);
    document.addEventListener("fullscreenchange", screen);
    return () => {
      window.removeEventListener("blur", deactivate);
      window.removeEventListener("pagehide", deactivate);
      document.removeEventListener("freeze", deactivate);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", deactivate);
      document.removeEventListener("fullscreenchange", screen);
      audio.stop();
    };
  }, [id]);
  useEffect(() => {
    audio.volume(p.mute ? 0 : p.volume / 100);
  }, [p.volume, p.mute]);
  function open(name: string) {
    if (!along || name !== "Instruments") halt();
    setPanel(name);
    dialog.current?.showModal();
  }
  function close() {
    dialog.current?.close();
    setPanel("");
    document.querySelectorAll("section")[which]?.focus({ preventScroll: true });
  }
  function choose(n: string, index = which) {
    if (!along) halt();
    close();
    if (along && index === 0) {
      if (n === other) setOther("");
      setPlayer(n);
      return;
    }
    if (index === 1) {
      setOther(n === player ? "" : n);
      setWhich(n === player ? 0 : 1);
      setSplit(false);
    } else if (n !== id) router.push("/play/" + n + (practice ? tab : ""));
  }
  function duo(n: string) {
    halt();
    setOther(n);
    setSplit(false);
    setWhich(0);
    setPractice(false);
  }
  return (
    <main
      className={css.app}
      data-focus-mode={focusMode}
      data-duo={!!b}
      data-still={p.still}
      data-practice={practice}
    >
      <header>
        <div>
          <div className={css.brand}>
            <svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true">
              <image href="/icon.svg" width="64" height="64" />
            </svg>
            Surtaal
          </div>
          <button
            className={css.libraryButton}
            aria-label="Instruments"
            title="Instruments (/)"
            aria-keyshortcuts="/"
            onClick={() => open("Instruments")}
          >
            <LayoutGrid /> <span>Instruments</span>
            <kbd aria-hidden="true">/</kbd>
          </button>
        </div>
        <nav>
          {["Play", "Practice", "Play Along", "Duo"].map((n, i) => (
            <button
              key={n}
              aria-pressed={(along ? 2 : b ? 3 : practice ? 1 : 0) === i}
              data-on={(along ? 2 : b ? 3 : practice ? 1 : 0) === i}
              onClick={() => {
                duo(
                  i === 3
                    ? b?.id || (player === "piano" ? "tabla" : "piano")
                    : "",
                );
                setPractice(i === 1);
                setAlong(i === 2);
                setTandav(false);
                const hash = i === 1 ? tab : "";
                if (player !== id && i !== 2)
                  router.push("/play/" + player + hash);
                else if (location.hash !== hash)
                  history.replaceState(
                    history.state,
                    "",
                    location.pathname + location.search + hash,
                  );
                document
                  .querySelector("section")
                  ?.focus({ preventScroll: true });
              }}
            >
              {i === 0 ? (
                <Play fill="currentColor" />
              ) : i === 1 ? (
                <GraduationCap />
              ) : i === 2 ? (
                <AudioLines />
              ) : (
                <PanelsTopLeft />
              )}
              {n}
            </button>
          ))}
        </nav>
        <div>
          <button
            aria-label="Mute"
            aria-pressed={p.mute || !p.volume}
            onClick={() =>
              update(
                !p.volume ? { volume: 75, mute: false } : { mute: !p.mute },
              )
            }
          >
            {p.mute || !p.volume ? <VolumeX /> : <Volume2 />}
          </button>
          <input
            aria-label="Volume"
            type="range"
            value={p.volume}
            onChange={(e) => update({ volume: +e.target.value, mute: false })}
          />
          <button
            aria-label="Focus mode"
            title={focusMode ? "Exit focus mode" : "Focus mode"}
            aria-pressed={focusMode}
            data-on={focusMode}
            onClick={() => {
              changeFocus(!focusMode);
              document
                .querySelectorAll("section")
                [which]?.focus({ preventScroll: true });
              window.scrollTo({ top: 0 });
            }}
          >
            {focusMode ? <X /> : <Scan />}
          </button>
          <button aria-label="Stop" title="Stop all · Esc" onClick={halt}>
            <Square size={17} fill="currentColor" />
          </button>
          <button
            aria-label="Fullscreen"
            onClick={() => {
              if (full) document.exitFullscreen();
              else document.documentElement.requestFullscreen?.();
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </header>
      <Takes
        hidden={along || practice}
        instrument={b ? a.name + " + " + b.name : a.name}
        settings={p}
      />
      {along && tandav && (
        <Tandav
          root={tonic}
          tune={tune}
          s={a}
          p={p}
          hint={hint}
          choose={() => open("Instruments")}
          exit={() => {
            halt();
            setTandav(false);
            history.replaceState(history.state, "", location.pathname);
          }}
        />
      )}
      {along && !tandav && (
        <>
          <Along s={a} p={p} hint={hint} />
          <div className="along-duo">
            <button
              onClick={() =>
                duo(other ? "" : player === "piano" ? "tabla" : "piano")
              }
            >
              {other ? "Single stage" : "+ Duo"}
            </button>
          </div>
        </>
      )}
      {practice && (
        <Practice
          key={a.id}
          s={a}
          p={p}
          hint={hint}
          tab={tab}
          onTab={(next) => {
            setTab(next);
            history.replaceState(
              history.state,
              "",
              location.pathname + location.search + next,
            );
          }}
        />
      )}
      {b && (
        <div className={css.options}>
          Duo · {split ? "Split keys" : "Select a stage to focus"}
          {player === "tabla" && b.zones.length >= 4 && (
            <>
              <button
                data-on={split}
                onClick={() => {
                  halt();
                  setSplit(!split);
                  document
                    .querySelector("section")
                    ?.focus({ preventScroll: true });
                  setChoices([0, 1, 2, 3]);
                }}
              >
                Split
              </button>
              {split &&
                choices.map((c, i) => (
                  <label key={i}>
                    {"JKL;"[i]}
                    <select
                      value={c}
                      onChange={(e) =>
                        setChoices(
                          choices.map((v, j) =>
                            i === j ? +e.target.value : v,
                          ),
                        )
                      }
                    >
                      {b.zones.map((z, j) => (
                        <option
                          key={j}
                          value={j}
                          disabled={choices.includes(j)}
                        >
                          {z.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
            </>
          )}
        </div>
      )}
      <article>
        <AmbientRosettes />
        {(b ? [a, b] : [a]).map((s, i) => (
          <Stage
            practice={practice}
            tonic={tandav ? tonic : undefined}
            key={s.id}
            guide={i === 0 ? guide[0] : undefined}
            guideMidi={i === 0 ? guide[2] : undefined}
            upcoming={i === 0 ? guide[1] : undefined}
            {...{ s, p, update, open }}
            error={() => setError(true)}
            focus={split || which === i}
            split={split ? (i ? choices : [0, 1, 2, 3]) : undefined}
            select={() => setWhich(i)}
            duo={!!b}
            next={(d) => {
              let j = catalog.indexOf(s);
              do {
                j = (j + d + catalog.length) % catalog.length;
              } while (catalog[j] === (i ? a : b));
              choose(catalog[j].id, i);
            }}
          />
        ))}
      </article>
      <footer>
        <small role="status">
          {error ? (
            <button
              onClick={() =>
                audio
                  .context()
                  .resume()
                  .then(() => setError(false))
                  .catch(() => setError(true))
              }
            >
              Interrupted · Retry
            </button>
          ) : p.visual ? (
            "Visual test"
          ) : p.mute || !p.volume ? (
            "Muted"
          ) : audio.samples.size ? (
            "Local samples + synth"
          ) : player === "damru" ? (
            "Ready · Damru preview"
          ) : (
            "Ready · " + current.name
          )}
        </small>
        <button onClick={() => open("Settings")}>
          Strength ·{" "}
          {p.accent === 1 ? "Normal" : p.accent > 1 ? "Accent" : "Soft"}
        </button>
      </footer>
      <dialog
        ref={dialog}
        className={panel === "Instruments" ? css.picker : undefined}
        aria-label={panel}
        onCancel={() => setPanel("")}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <div>
          <h2>
            {panel}
            <button aria-label="Close" onClick={close}>
              <X />
            </button>
          </h2>
          {panel === "Instruments" ? (
            <Library {...{ p, update, choose }} s={current} />
          ) : (
            panel && <Options {...{ p, update }} s={current} />
          )}
        </div>
      </dialog>
    </main>
  );
}
