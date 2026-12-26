import { useEffect, useRef, useState } from "react";
import { Check, Heart, Play, Search, Square } from "lucide-react";
import { catalog, type Spec } from "../instruments/registry";
import { Art } from "../instruments/Art";
import { prepare } from "../engine/bank";
import { colors, values } from "../engine/parameters";
import * as audio from "../engine/audio";
import type { Settings, Update } from "./settings";
import css from "./studio.module.scss";

const filters = [
  "All",
  ...new Set(catalog.map((a) => a.family)),
  "Favorites",
  "Recent",
];
const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const aliases: Record<string, string> = {
  damru: "damaru",
  bansuri: "bamboo flute",
  kit: "drums",
  piano: "keyboard",
  harmonium: "reed organ",
  electric: "electric guitar",
  manjira: "cymbals",
};
const owner = "instrument-preview";
export default function InstrumentLibrary({
  s,
  p,
  choose,
  update,
}: {
  s: Spec;
  p: Settings;
  choose: (id: string) => void;
  update: Update;
}) {
  const [query, search] = useState(""),
    [family, filter] = useState("All"),
    [cursor, point] = useState(-1);
  const [preview, mark] = useState(""),
    [message, notify] = useState("");
  const generation = useRef(0),
    timer = useRef<number | undefined>(undefined);
  const grid = useRef<HTMLDivElement>(null);
  const words = normalize(query).split(/\s+/);
  const list = catalog.filter((a) => {
    const text = normalize(
      [a.name, a.id, a.family, aliases[a.id] ?? "", ...colors[a.id]].join(" "),
    );
    return (
      words.every((word) => text.includes(word)) &&
      (family === "All" ||
        family === a.family ||
        (family === "Favorites"
          ? p.favorites
          : family === "Recent"
            ? p.recent
            : []
        ).includes(a.id))
    );
  });
  const term = normalize(query);
  function rank(a: Spec) {
    const name = normalize(a.name);
    if (a.id === term || name === term) return 3;
    if (name.startsWith(term)) return 2;
    if (name.includes(term)) return 1;
    return 0;
  }
  if (family === "Recent")
    list.sort((a, b) => p.recent.indexOf(a.id) - p.recent.indexOf(b.id));
  if (term) list.sort((a, b) => rank(b) - rank(a));
  function stop() {
    generation.current++;
    clearTimeout(timer.current);
    audio.stopOwner(owner);
    mark("");
    notify("");
  }
  useEffect(() => {
    window.addEventListener("halt", stop);
    return () => {
      window.removeEventListener("halt", stop);
      stop();
    };
  }, []);
  async function hear(spec: Spec) {
    stop();
    if (preview === spec.id) return;
    if (p.mute || !p.volume || p.visual) {
      notify("Turn on sound to preview instruments.");
      return;
    }
    const ticket = generation.current;
    mark(spec.id);
    try {
      const ctx = audio.context();
      audio.volume(p.volume / 100);
      await Promise.all([
        ctx.resume(),
        prepare(spec.id, audio.context),
        spec.id === "damru" ? audio.loadDamru() : undefined,
      ]);
      if (ticket !== generation.current) return;
      const i = spec.id === "tabla" ? 7 : spec.kind === "frets" ? 2 : 0;
      audio.play(
        spec,
        i,
        owner,
        ctx.currentTime,
        4,
        0,
        0.84,
        false,
        1,
        values(spec.id, p.sounds[spec.id]),
      );
      audio.releaseAt(owner, ctx.currentTime + 0.75);
      timer.current = window.setTimeout(stop, 1150);
    } catch {
      if (ticket === generation.current) {
        stop();
        notify("Preview unavailable. Try again.");
      }
    }
  }
  function reset() {
    stop();
    point(-1);
    if (grid.current) grid.current.scrollTop = 0;
  }
  return (
    <>
      <div className={css.libraryTools}>
        <label>
          <Search size={18} />
          <input
            autoFocus={
              typeof window !== "undefined" &&
              !window.matchMedia("(pointer: coarse)").matches
            }
            type="search"
            aria-label="Find an instrument"
            placeholder="Find an instrument"
            value={query}
            onChange={(e) => {
              reset();
              search(e.target.value);
            }}
            onKeyDown={(e) => {
              if (!list.length || e.nativeEvent.isComposing) return;
              if (e.key === "Enter") {
                choose((list[cursor] ?? list[0]).id);
                return;
              }
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const n =
                e.key === "ArrowDown"
                  ? (cursor + 1) % list.length
                  : cursor < 0
                    ? list.length - 1
                    : (cursor + list.length - 1) % list.length;
              point(n);
              grid.current?.children[n]?.scrollIntoView({ block: "nearest" });
            }}
          />
        </label>
        <nav aria-label="Instrument filters">
          {filters.map((n) => (
            <button
              key={n}
              aria-pressed={n === family}
              data-on={n === family}
              onClick={() => {
                reset();
                filter(n);
              }}
            >
              {n}
            </button>
          ))}
        </nav>
        <div className={css.searchStatus} role="status">
          <span>
            {list.length} {list.length === 1 ? "instrument" : "instruments"}
          </span>
          <span>
            {message ||
              (preview
                ? "Previewing " + catalog.find((a) => a.id === preview)?.name
                : "Press ▶ to hear a sound")}
          </span>
        </div>
      </div>
      <div className={css.library} ref={grid}>
        {list.map((a, index) => {
          const fav = p.favorites.includes(a.id),
            active = s.id === a.id;
          return (
            <div
              key={a.id}
              data-active={active}
              data-cursor={cursor === index}
              data-preview={preview === a.id}
            >
              <button
                aria-label={a.name}
                aria-current={active ? "true" : undefined}
                onClick={() => choose(a.id)}
              >
                <svg viewBox="0 -8 1000 520" aria-hidden="true">
                  <Art s={a} />
                </svg>
                <span>{a.name}</span>
                <small>{colors[a.id][p.sounds[a.id]?.voice ?? 0]}</small>
              </button>
              {active && <Check aria-label="Current instrument" size={16} />}
              <button
                aria-pressed={fav}
                aria-label={"Favorite " + a.name}
                onClick={() => {
                  point(-1);
                  update({
                    favorites: fav
                      ? p.favorites.filter((v) => v !== a.id)
                      : [...p.favorites, a.id],
                  });
                }}
              >
                <Heart size={16} fill={fav ? "currentColor" : "none"} />
              </button>
              <button
                aria-label={"Preview " + a.name}
                aria-pressed={preview === a.id}
                onClick={() => void hear(a)}
              >
                {preview === a.id ? (
                  <Square size={12} fill="currentColor" />
                ) : (
                  <Play size={13} fill="currentColor" />
                )}
              </button>
            </div>
          );
        })}
        {!list.length && (
          <div className={css.emptyLibrary}>
            <strong>
              {family === "Favorites" && !p.favorites.length
                ? "No favorites yet"
                : "No matching instruments"}
            </strong>
            <p>
              {family === "Favorites" && !p.favorites.length
                ? "Use the heart on an instrument to keep it here."
                : "Try a different name or filter."}
            </p>
            <button
              onClick={() => {
                reset();
                search("");
                filter("All");
              }}
            >
              Show all instruments
            </button>
          </div>
        )}
      </div>
    </>
  );
}
