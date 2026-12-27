import { useEffect, useRef, useState } from "react";
import { pitchNames, inScale, type Sound } from "../engine/parameters";
import { label } from "../instruments/registry";
type Props = {
  guideMidi?: number;
  baseOct: number;
  sound: Sound;
  oct: number;
  keys: string[];
  guide?: number;
  ghost: number[];
  upcoming?: number;
  wrongMidi?: number | null;
  wrongPos?: number | null;
  hitMidi?: number | null;
  hitPos?: number | null;
  held: number[];
  play: (k: string, n: number, pressure: number) => void;
  release: (k: string) => void;
  mirror: boolean;
};
export function noteName(midi: number) {
  return pitchNames[midi % 12] + (Math.floor(midi / 12) - 1);
}
export default function Keybed({
  guideMidi,
  baseOct,
  sound: c,
  oct,
  keys,
  guide,
  ghost,
  upcoming,
  wrongMidi,
  wrongPos,
  hitMidi,
  hitPos,
  held,
  play,
  release,
  mirror,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [scroll, move] = useState(0),
    [max, limit] = useState(0);
  useEffect(() => {
    const el = container.current!;
    const update = () => {
      limit(el.scrollWidth - el.clientWidth);
      move(el.scrollLeft);
    };
    const observer = new ResizeObserver(() => {
      update();
      const key = el.querySelector<HTMLElement>("[data-center=true]");
      if (key)
        el.scrollLeft =
          key.offsetLeft + key.offsetWidth / 2 - el.clientWidth / 2;
    });
    observer.observe(el);
    observer.observe(el.firstElementChild!);
    el.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, []);
  const pointers = useRef(new Map<number, number>());
  const dual = c.method === "Dual row" && oct < 7,
    grid = c.method === "Chord pads",
    start = (oct + 1) * 12;
  const full = c.method === "Classic" && c.span === 8;
  const width = full ? 25 : 40;
  useEffect(() => {
    const el = container.current!;
    const key = el.querySelector<HTMLElement>(
      '[data-midi="' + Math.max(21, start + 6) + '"]',
    );
    if (key && !grid)
      el.scrollLeft = key.offsetLeft + key.offsetWidth / 2 - el.clientWidth / 2;
  }, [start, baseOct, c.span, c.method, mirror, grid]);
  useEffect(() => {
    const el = container.current!;
    const key = el.querySelector<HTMLElement>(
      "[data-cue=true], [data-on=true]",
    );
    if (!key || grid || pointers.current.size) return;
    if (
      key.offsetLeft < el.scrollLeft ||
      key.offsetLeft + key.offsetWidth > el.scrollLeft + el.clientWidth
    )
      el.scrollLeft = key.offsetLeft - el.clientWidth / 2;
  }, [guide, guideMidi, held, grid]);
  function press(e: React.PointerEvent<HTMLDivElement>) {
    const key = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest<HTMLButtonElement>("button[data-midi]");
    if (!key || !e.currentTarget.contains(key)) return;
    const midi = Number(key.dataset.midi),
      id = e.pointerId;
    if (pointers.current.get(id) === midi) return;
    if (pointers.current.has(id)) release("p" + id);
    pointers.current.set(id, midi);
    const box = key.getBoundingClientRect();
    play("p" + id, midi, (e.clientY - box.top) / box.height);
  }
  function end(e: React.PointerEvent) {
    if (pointers.current.delete(e.pointerId)) release("p" + e.pointerId);
  }
  function row(base: number, span: number) {
    const notes = Array.from(
      { length: 12 * span + 1 },
      (_, i) => i + base,
    ).filter((n) => n >= 21 && n <= 108);
    const white = notes.filter((n) => !pitchNames[n % 12].includes("♯")).length;
    let slot = 0;
    const suffix: Record<string, string> = {
      Major: "",
      Minor: "m",
      "7th": "7",
      Sus4: "sus4",
    };
    return (
      <div
        key={base}
        className={grid ? "chord-pads" : "key-row"}
        style={{ minWidth: grid ? undefined : Math.max(280, white * width) }}
      >
        {notes.map((n) => {
          const black = pitchNames[n % 12].includes("♯"),
            size = ((black ? 0.61 : 1) * 100) / white;
          const x = ((slot - (black ? 0.305 : 0)) * 100) / white;
          if (!black) slot++;
          const pos = n - start;
          const name = noteName(n);
          const text = grid
            ? pitchNames[n % 12] + suffix[c.chord]
            : c.labels === "Sargam"
              ? label(n % 12, oct, c.tonic).split(" · ")[1]
              : c.labels === "Shortcuts"
                ? (keys[pos] ?? "")
                : c.labels === "Western"
                  ? name
                  : "";
          return (
            <button
              key={n}
              aria-label={"Play " + name}
              data-midi={n}
              data-black={black}
              data-center={n === Math.max(21, start + 6)}
              data-middle={n === 60}
              data-on={held.includes(n)}
              data-cue={
                (guideMidi === undefined ? guide === pos : guideMidi === n) ||
                ghost.includes(pos)
              }
              data-next={upcoming === pos}
              data-wrong={
                wrongMidi !== undefined && wrongMidi !== null
                  ? wrongMidi === n
                  : wrongPos === pos
              }
              data-hit={
                hitMidi !== undefined && hitMidi !== null
                  ? hitMidi === n
                  : hitPos === pos
              }
              data-guide={c.mode.startsWith("Scale") && inScale(n, c)}
              style={
                grid
                  ? undefined
                  : {
                      left: (mirror ? 100 - x - size : x) + "%",
                      width: size + "%",
                    }
              }
              onClick={(e) => {
                if (!e.detail) {
                  play("assist" + n, n, 0.5);
                  setTimeout(() => release("assist" + n), 300);
                }
              }}
            >
              {text}
              {!grid &&
                c.labels !== "Off" &&
                c.labels !== "Shortcuts" &&
                keys[pos] && <small>{keys[pos]}</small>}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <>
      <div
        ref={container}
        className="key-viewport"
        data-scroll={max > 0}
        data-grid={grid}
      >
        <div
          className="key-bed"
          data-dual={dual}
          data-full={full}
          style={{
            minWidth: grid
              ? undefined
              : Math.max(
                  280,
                  (7 * (dual ? 1 : Math.min(8 - baseOct, c.span)) +
                    1 -
                    (baseOct === 0 ? 5 : 0)) *
                    width,
                ),
          }}
          onPointerDown={(e) => {
            if (e.button === 0) {
              e.currentTarget.setPointerCapture(e.pointerId);
              press(e);
            }
          }}
          onPointerMove={(e) => {
            if (pointers.current.has(e.pointerId)) press(e);
          }}
          onLostPointerCapture={end}
          onPointerUp={end}
          onPointerCancel={end}
        >
          {dual && start + 12 <= 108 && row(start + 12, 1)}
          {row((baseOct + 1) * 12, dual || grid ? 1 : c.span)}
        </div>
      </div>
      {max > 0 && (
        <input
          type="range"
          aria-label="Scroll keyboard"
          className="scroll-keys"
          min="0"
          max={max}
          value={scroll}
          onChange={(e) => {
            container.current!.scrollLeft = +e.target.value;
          }}
        />
      )}
    </>
  );
}
