import { useState } from "react";
import { catalog } from "../../instruments/registry";
import { schema, blank, inspect, storage, type Project } from "./projects";
export function Picture({ p, n = p.step }: { p: Project; n?: number }) {
  const scene = p.chapters[Math.min(n, p.chapters.length - 1)]?.scene;
  const alt = p.choice === 1,
    light = alt ? "#ff7791" : "#ffc45b",
    end = n >= p.chapters.length;
  return (
    <svg
      viewBox="0 0 420 156"
      aria-label={p.title + " illustration"}
      role="img"
    >
      <rect
        width="420"
        height="156"
        fill={
          scene === "station"
            ? n === 1
              ? "#344959"
              : "#b9dace"
            : scene === "river"
              ? "#163a50"
              : "#90bdb0"
        }
      />
      <circle cx={alt ? 72 : 338} cy="35" r="22" fill="#ffdf9c" />
      <path d="M0 83L90 22L220 92L322 32L420 82V156H0" fill="#416f69" />
      <path d="M0 43Q85 25 169 94T420 70V156H0" fill="#204d42" />
      {scene === "station" ? (
        <>
          <path d="M0 135H420M0 146H420" stroke="#edc388" strokeWidth="5" />
          <g transform={"translate(" + (end ? 120 : n * 34) + " 0)"}>
            <rect x="12" y="69" width="226" height="57" rx="8" fill="#c65836" />
            <rect x="9" y="65" width="231" height="8" rx="4" fill="#edca8a" />
            {[26, 72, 118, 164].map((x) => (
              <g key={x}>
                <rect
                  x={x}
                  y="78"
                  width="35"
                  height="25"
                  rx="3"
                  fill="#fff1c6"
                />
                <circle cx={x + 16} cy="126" r="10" fill="#15202c" />
              </g>
            ))}
          </g>
          <path d="M378 135V53" stroke="#291f1b" strokeWidth="7" />
          <circle cx="378" cy="52" r="10" fill={end ? "#6dffae" : "#ee7051"} />
          {n > 0 &&
            Array.from({ length: 24 }, (_, i) => (
              <path
                key={i}
                d={`M${(i * 137) % 420} ${(i * 53) % 105}l-5 12`}
                stroke="#effefe"
                strokeWidth="2"
              />
            ))}
          {n > 0 && (
            <path
              d="M83 27Q43 92 83 92Q123 92 83 27"
              fill="#8fe4ff"
              opacity=".88"
            />
          )}
        </>
      ) : scene === "river" ? (
        <>
          <rect y="99" width="420" height="57" fill="#226172" />
          {Array.from({ length: end ? 13 : n + 1 }, (_, i) => (
            <g
              key={i}
              transform={`translate(${(i * 93 + 66 + n * 21) % 401} ${((i * 41) % 68) + 20})`}
            >
              <rect
                width="26"
                height="32"
                rx="10"
                fill={n ? light : "#c78156"}
              />
              <path
                d="M5 1H21M5 32H21M13 32v10"
                stroke="#462831"
                strokeWidth="3"
              />
              <circle cx="13" cy="16" r="8" fill={n ? "#fff5bc" : "#edbc89"} />
              <path d="M-8 58H28M1 63H18" stroke={light} strokeWidth="2" />
            </g>
          ))}
        </>
      ) : (
        <>
          <path
            d={alt ? "M365 156L199 70L274 156" : "M25 156L198 70L121 156"}
            fill="#d5a35d"
          />
          {[15, 65, 125, 290, 356, 407].map((x, i) => (
            <g key={x}>
              <path
                d={`M${x} 123V${(i % 2) * 15}`}
                stroke="#513427"
                strokeWidth="11"
              />
              <circle
                cx={x}
                cy={(i % 2) * 23}
                r="50"
                fill={i % 2 ? "#155040" : "#286756"}
              />
            </g>
          ))}
          {n > 0 &&
            [0, 1, 2, 3].map((i) => (
              <ellipse
                key={i}
                cx={alt ? 320 - i * 28 : 66 + i * 29}
                cy={144 - i * 16}
                rx="7"
                ry="4"
                fill="#52341d"
              />
            ))}
          {n > 1 && (
            <path
              d="M102 94Q207 126 310 94"
              fill="none"
              stroke="#c78940"
              strokeDasharray="13 3"
              strokeWidth="23"
            />
          )}
          {end && (
            <path
              d="M180 78Q190 73 190 52A21 21 0 0 1 232 52Q232 73 244 78Z"
              fill={light}
            />
          )}
        </>
      )}
    </svg>
  );
}
export function Editor({
  initial,
  save,
  cancel,
}: {
  initial?: Project;
  save: (p: Project) => void;
  cancel: () => void;
}) {
  const [p, set] = useState<Project>(() =>
    initial
      ? structuredClone(initial)
      : { ...blank("New story"), chapters: [] },
  );
  const [step, go] = useState(0),
    [error, msg] = useState(""),
    [id, select] = useState("tabla");
  const c = p.chapters[step];
  function patch(delta: Partial<typeof c>) {
    set({
      ...p,
      chapters: p.chapters.map((v, i) => (step === i ? { ...v, ...delta } : v)),
    });
  }
  return (
    <div className="editor">
      <label>
        Title
        <input
          value={p.title}
          onChange={(e) => set({ ...p, title: e.target.value })}
        />
      </label>
      {p.choices.map((v, i) => (
        <label key={i}>
          Choice {i + 1}
          <input
            value={v}
            onChange={(e) => {
              const choices: [string, string] = [...p.choices];
              choices[i] = e.target.value;
              set({ ...p, choices });
            }}
          />
        </label>
      ))}
      <label>
        Difficulty
        <select
          value={p.difficulty}
          onChange={(e) =>
            set({ ...p, difficulty: e.target.value as Project["difficulty"] })
          }
        >
          {["Easy", "Medium", "Advanced"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Ending
        <input
          value={p.ending}
          onChange={(e) => set({ ...p, ending: e.target.value })}
        />
      </label>
      {p.chapters.map((v, i) => (
        <button key={i} data-on={step === i} onClick={() => go(i)}>
          {i + 1}
        </button>
      ))}
      <button
        onClick={() => {
          go(p.chapters.length);
          set({
            ...p,
            chapters: [
              ...p.chapters,
              {
                name: "Chapter " + (p.chapters.length + 1),
                caption: "",
                reaction: "",
                targets: [{ id, i: 0 }],
                scene: "station",
              },
            ],
          });
        }}
      >
        + Chapter
      </button>
      {c && (
        <>
          <Picture p={p} n={step} />
          {(["name", "caption", "reaction"] as const).map((k) => (
            <label key={k}>
              {k}
              <input
                value={c[k]}
                onChange={(e) => patch({ [k]: e.target.value })}
              />
            </label>
          ))}
          <select
            aria-label="Scene"
            value={c.scene}
            onChange={(e) => patch({ scene: e.target.value as typeof c.scene })}
          >
            {["station", "river", "forest"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <select
            aria-label="Arrangement"
            value={id}
            onChange={(e) => select(e.target.value)}
          >
            {catalog.map((v) => (
              <option value={v.id} key={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Target"
            value={c.targets.find((v) => v.id === id)?.i ?? -1}
            onChange={(e) =>
              patch({
                targets: [
                  ...c.targets.filter((t) => t.id !== id),
                  { id, i: +e.target.value },
                ],
              })
            }
          >
            <option value="-1" disabled>
              Choose action
            </option>
            {catalog
              .find((v) => v.id === id)
              ?.zones.map((z, i) => (
                <option key={i} value={i}>
                  {z.name}
                </option>
              ))}
          </select>
          <label>
            Local narration
            <input
              type="file"
              accept="audio/*"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f)
                  try {
                    await inspect(f);
                    const key = p.key + "-" + step;
                    await storage(key, f, "files");
                    patch({ narration: key });
                  } catch {
                    msg("Cannot save narration");
                  }
              }}
            />
          </label>
          <button
            onClick={() => {
              set({ ...p, chapters: p.chapters.filter((_, j) => j !== step) });
              go(0);
            }}
          >
            Remove chapter
          </button>
        </>
      )}
      <p>{error}</p>
      <button onClick={cancel}>Cancel</button>
      <button
        data-on
        onClick={() => {
          const parsed = schema.safeParse({ ...p, step, progress: [] });
          if (parsed.success) save(parsed.data);
          else
            msg(
              "Complete the story, both choices and each chapter before saving.",
            );
        }}
      >
        Save and preview
      </button>
    </div>
  );
}
