import { useState } from "react";
import { catalog } from "../../instruments/registry";
import {
  stories,
  schema,
  uid,
  blank,
  inspect,
  storage,
  type Project,
} from "./projects";
import { Editor, Picture } from "./Story";
export function Library({
  items,
  choose,
  save,
  queue,
  change,
  files,
  last,
  auto,
  toggle,
}: {
  items: Project[];
  choose: (p: Project) => void;
  save: (p: Project) => void;
  queue: string[];
  change: (a: string[]) => void;
  files: Map<string, File>;
  last?: Project;
  auto: boolean;
  toggle: () => void;
}) {
  const [tab, setTab] = useState("Stories"),
    [q, search] = useState(""),
    [fav, favorites] = useState(false),
    [guide, guided] = useState(false),
    [difficulty, level] = useState(""),
    [short, limit] = useState(false),
    [id, filter] = useState(""),
    [retain, keep] = useState(false),
    [error, message] = useState(""),
    [edit, editor] = useState<Project | true>();
  async function importFiles(list: File[]) {
    message("Checking files…");
    try {
      for (const f of list) {
        let p: Project;
        if (f.name.toLowerCase().endsWith(".json")) {
          if (f.size > 15e6) throw Error("Project too large");
          const result = schema.safeParse(JSON.parse(await f.text()));
          if (!result.success)
            throw Error(
              "Invalid project, times or actions. Existing projects are unchanged.",
            );
          p = {
            ...result.data,
            key: uid(),
            chapters: result.data.chapters.map((c) => ({
              ...c,
              narration: undefined,
            })),
          };
        } else {
          const d = await inspect(f);
          p = {
            ...blank(f.name.slice(0, 250)),
            duration: d,
            source: f.name + ":" + f.size,
          };
          files.set(p.key, f);
          if (retain) await storage(p.key, f, "files");
        }
        save(p);
        setTab(p.source ? "Music" : "My Projects");
      }
      message("");
    } catch (e) {
      message(e instanceof Error ? e.message : "Import failed");
    }
  }
  if (edit)
    return (
      <Editor
        initial={edit === true ? undefined : edit}
        save={(p) => {
          save(p);
          choose(p);
        }}
        cancel={() => editor(undefined)}
      />
    );
  const filtered = items.filter(
    (p) =>
      p.title.toLowerCase().includes(q.toLowerCase()) &&
      (!fav || p.favorite) &&
      (!short || (p.source ? p.duration <= 180 : p.chapters.length <= 3)) &&
      (!difficulty || p.difficulty === difficulty) &&
      (!guide ||
        (p.source
          ? p.guide.some((c) => !id || c.id === id)
          : p.chapters.every((c) =>
              c.targets.some((t) => !id || t.id === id),
            ))) &&
      (!id ||
        !!p.source ||
        p.chapters.some((c) => c.targets.some((t) => t.id === id))) &&
      (tab === "Music"
        ? p.source
        : tab === "Stories"
          ? !p.source
          : p.tracks.length || p.step || !stories.some((t) => t.key === p.key)),
  );
  return (
    <div
      className="shelf"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void importFiles([...e.dataTransfer.files]);
      }}
    >
      <div className="row">
        {["Stories", "Music", "My Projects"].map((t) => (
          <button key={t} data-on={t === tab} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
        {last && (
          <button onClick={() => choose(last)}>Continue · {last.title}</button>
        )}
      </div>
      <div className="row">
        <label className="file">
          Import Audio
          <input
            multiple
            type="file"
            accept="audio/*"
            onChange={(e) => void importFiles([...(e.target.files ?? [])])}
          />
        </label>
        <label className="file">
          Import JSON
          <input
            type="file"
            accept=".json"
            onChange={(e) => void importFiles([...(e.target.files ?? [])])}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={retain}
            onChange={() => keep(!retain)}
          />{" "}
          Keep audio on device
        </label>
        <button onClick={() => editor(true)}>+ New story</button>
        <input
          type="search"
          placeholder="Search library"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <details>
          <summary>Filters</summary>
          <select
            aria-label="Instrument"
            value={id}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">Any instrument</option>
            {catalog.map((s) => (
              <option value={s.id} key={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => level(e.target.value)}
          >
            <option value="">All levels</option>
            {["Easy", "Medium", "Advanced"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <button data-on={guide} onClick={() => guided(!guide)}>
            Guided
          </button>
          <button data-on={fav} onClick={() => favorites(!fav)}>
            Favorites
          </button>
          <button data-on={short} onClick={() => limit(!short)}>
            ≤3 min or chapters
          </button>
        </details>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="books">
        {filtered.map((p) => (
          <div key={p.key}>
            <button onClick={() => choose(p)}>
              {!p.source && <Picture p={p} n={0} />}
              <b>{p.title}</b>
              <small>
                {p.source
                  ? Math.ceil(p.duration) +
                    "s · Listen / Free Jam" +
                    (p.guide.length ? " / Follow" : "")
                  : p.chapters.length + " chapters · Guided / Open"}
              </small>
              <small>
                {p.difficulty} ·{" "}
                {p.source || p.chapters[0].targets.length === catalog.length
                  ? "All instruments"
                  : p.chapters[0].targets.map((t) => t.id).join(", ")}
              </small>
            </button>
            <button
              onClick={() => save({ ...p, favorite: !p.favorite })}
              aria-label={"Favorite " + p.title}
            >
              {p.favorite ? "★" : "☆"}
            </button>
            <button onClick={() => change([...queue, p.key])}>+ Queue</button>
            {!p.source && (
              <button
                onClick={() =>
                  editor({
                    ...p,
                    key: uid(),
                    title: p.title + " · Edit",
                    tracks: [],
                    progress: [],
                    duration: 0,
                  })
                }
              >
                Edit copy
              </button>
            )}
          </div>
        ))}
      </div>
      {!filtered.length && (
        <p>
          {tab === "Music"
            ? "Drop an audio file here or choose Import Audio."
            : "No matching projects."}
        </p>
      )}
      {queue.length > 0 && (
        <details>
          <summary>Queue · {queue.length}</summary>
          <label>
            <input type="checkbox" checked={auto} onChange={toggle} />{" "}
            Auto-advance
          </label>
          {queue.map((k, i) => (
            <div key={i}>
              {items.find((p) => p.key === k)?.title}
              <button
                disabled={!i}
                onClick={() => {
                  const a = [...queue];
                  a.splice(i, 1);
                  a.splice(i - 1, 0, k);
                  change(a);
                }}
              >
                Move up
              </button>
              <button onClick={() => change(queue.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
