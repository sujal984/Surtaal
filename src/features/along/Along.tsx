import { useState, useEffect, useMemo } from "react";
import type { Settings } from "../settings";
import type { Spec } from "../../instruments/registry";
import { schema, stories, storage, type Project } from "./projects";
import { Library } from "./Library";
import "./along.scss";
import Player from "./Player";
const files = new Map<string, File>();
export default function Along({
  s,
  p,
  hint,
}: {
  s: Spec;
  p: Settings;
  hint: (i?: number, j?: number) => void;
}) {
  const [items, setItems] = useState(stories),
    [selected, select] = useState<Project>(),
    [queue, change] = useState<string[]>([]),
    [auto, toggle] = useState(false),
    [error, fail] = useState(""),
    [last, remember] = useState("");
  const [index, setIndex] = useState(-1);
  useEffect(() => {
    const change = () => {
      const story = items.find((v) => v.key === location.hash.slice(1));
      if (story && stories.some((s) => s.key === story.key)) {
        select(story);
        setIndex(-1);
      }
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [items]);
  useEffect(() => {
    let mounted = true;
    const key = location.hash.slice(1);
    const deepLink = stories.find((v) => v.key === key);
    storage<Project[]>("")
      .then((rows) => {
        if (!mounted) return;
        const saved = rows
          .map((v) => schema.safeParse(v))
          .flatMap((r) => (r.success ? [r.data] : []));
        const list = [
          ...stories.map((s) => saved.find((v) => s.key === v.key) ?? s),
          ...saved.filter((v) => !stories.some((s) => s.key === v.key)),
        ];
        setItems(list);
        if (deepLink) select(list.find((p) => p.key === key));
        remember(localStorage.getItem("surtaal-last") ?? "");
      })
      .catch(() => {
        if (mounted) {
          fail("Device storage unavailable. Changes last until you leave.");
          if (deepLink) select(deepLink);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);
  function save(project: Project) {
    setItems((items) =>
      items.some((t) => t.key === project.key)
        ? items.map((t) => (t.key === project.key ? project : t))
        : [...items, project],
    );
    void storage(project.key, project).catch(() =>
      fail("Save failed. Export JSON before leaving."),
    );
  }
  function choose(p?: Project, i = -1) {
    select(p);
    setIndex(i);
    if (p) {
      remember(p.key);
      try {
        localStorage.setItem("surtaal-last", p.key);
      } catch {}
    }
    const hash = p && stories.some((s) => s.key === p.key) ? "#" + p.key : "";
    history.replaceState(history.state, "", location.pathname + hash);
    document.querySelector("section")?.focus({ preventScroll: true });
  }
  const order = useMemo(
    () => (queue.length ? queue : items.map((p) => p.key)),
    [queue, items],
  );
  function next(d: number) {
    const start = index >= 0 ? index : order.indexOf(selected?.key ?? "");
    const n = start + d;
    if (n >= 0 && n < order.length)
      choose(
        items.find((p) => p.key === order[n]),
        n,
      );
    else choose();
  }
  return (
    <div className="along">
      {error && <p role="alert">{error}</p>}
      {!selected&&<button className="hymn-link" onClick={()=>{location.hash="tandav"}}>Shiv Tandav Stotram <span>15 verses + Phalashruti →</span></button>}
{selected ? (
        <Player
          key={selected.key + index}
          initial={selected}
          autoplay={auto && index >= 0}
          {...{ s, p, files, save, hint, next, auto }}
          exit={() => choose()}
        />
      ) : (
        <Library
          {...{ items, choose, save, queue, change, files, auto }}
          toggle={() => toggle(!auto)}
          last={items.find((v) => v.key === last)}
        />
      )}
    </div>
  );
}
