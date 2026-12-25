import { useState, useEffect, useRef, type RefObject } from "react";
import { inspect } from "./projects";
export function Stems({
  source,
  mute,
  duration,
}: {
  source: RefObject<HTMLAudioElement | null>;
  mute: boolean;
  duration: number;
}) {
  const [files, set] = useState<File[]>([]),
    [message, say] = useState("");
  return (
    <details>
      <summary>Play the Part · {files.length} isolated stems</summary>
      <p>
        Add aligned, isolated audio files that you have permission to play. The
        main mix has its own Backing control.
      </p>
      <label className="file">
        Add stem
        <input
          type="file"
          accept="audio/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              if (
                Math.abs((await inspect(f)) - duration) > 0.3 ||
                files.length >= 6
              )
                throw Error();
              set((v) => [...v, f]);
              say("");
            } catch {
              say("Use up to six stems with the same length as your backing.");
            }
          }}
        />
      </label>
      {message}
      {files.map((file, i) => (
        <Part
          key={file.name + i}
          {...{ file, source, mute }}
          remove={() => set(files.filter((_, j) => j !== i))}
        />
      ))}
    </details>
  );
}
function Part({
  file,
  source,
  mute,
  remove,
}: {
  file: File;
  source: RefObject<HTMLAudioElement | null>;
  mute: boolean;
  remove: () => void;
}) {
  const el = useRef<HTMLAudioElement>(null),
    [silent, set] = useState(false),
    [error, fail] = useState(false);
  useEffect(() => {
    const master = source.current!,
      part = el.current!,
      url = URL.createObjectURL(file);
    part.src = url;
    const sync = () => {
      part.playbackRate = master.playbackRate;
      if (Math.abs(part.currentTime - master.currentTime) > 0.055)
        part.currentTime = master.currentTime;
    };
    const play = () => {
      sync();
      void part.play().catch(() => fail(true));
    };
    const pause = () => part.pause();
    master.addEventListener("play", play);
    master.addEventListener("pause", pause);
    master.addEventListener("seeking", sync);
    master.addEventListener("ratechange", sync);
    const timer = setInterval(() => {
      if (!master.paused) sync();
    }, 300);
    if (!master.paused) play();
    return () => {
      clearInterval(timer);
      part.pause();
      URL.revokeObjectURL(url);
      master.removeEventListener("play", play);
      master.removeEventListener("pause", pause);
      master.removeEventListener("seeking", sync);
      master.removeEventListener("ratechange", sync);
    };
  }, [source, file]);
  return (
    <div>
      <audio muted={mute || silent} ref={el} />
      {file.name}
      <button data-on={silent} onClick={() => set(!silent)}>
        Mute part
      </button>
      <button onClick={remove}>Remove</button>
      {error && " Playback interrupted"}
    </div>
  );
}
