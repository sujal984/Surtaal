import "./rosettes.scss";
import { useEffect, useRef, useState, type CSSProperties } from "react";

const SYMBOLS = ["♪", "♫", "♩", "♬"];
const COLORS = ["#c98512", "#107568", "#d9a021", "#1d8d7c"];
const MAX_NOTES = 18;

type FloatingNote = {
  id: number;
  side: "left" | "right";
  symbol: string;
  color: string;
  x: string;
  y: string;
  dx: string;
  dy: string;
  size: string;
  rot: string;
};

export default function AmbientRosettes() {
  const [playing, setPlaying] = useState(false);
  const [pulse, setPulse] = useState(false);
  const [notes, setNotes] = useState<FloatingNote[]>([]);
  const idleTimer = useRef<number | undefined>(undefined);
  const pulseTimer = useRef<number | undefined>(undefined);
  const noteTimers = useRef<Set<number>>(new Set());
  const nextId = useRef(0);

  useEffect(() => {
    const timers = noteTimers.current;
    function spawnNote(side: "left" | "right") {
      const id = ++nextId.current;
      const spreadX = 2 + Math.random() * 6;
      const startY = 30 + Math.random() * 34;
      const driftX = (side === "left" ? 1 : -1) * (45 + Math.random() * 90);
      const driftY = -(100 + Math.random() * 110);
      const note: FloatingNote = {
        id,
        side,
        symbol: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        x: `${spreadX.toFixed(1)}%`,
        y: `${startY.toFixed(1)}%`,
        dx: `${driftX.toFixed(0)}px`,
        dy: `${driftY.toFixed(0)}px`,
        size: `${Math.round(19 + Math.random() * 14)}px`,
        rot: `${Math.round((Math.random() - 0.5) * 44)}deg`,
      };
      setNotes((prev) => [...prev.slice(-(MAX_NOTES - 1)), note]);
      const t = window.setTimeout(() => {
        timers.delete(t);
        setNotes((prev) => prev.filter((item) => item.id !== id));
      }, 1950);
      timers.add(t);
    }

    function onStroke() {
      setPlaying(true);
      setPulse(true);
      window.clearTimeout(pulseTimer.current);
      pulseTimer.current = window.setTimeout(() => setPulse(false), 190);
      window.clearTimeout(idleTimer.current);
      idleTimer.current = window.setTimeout(() => setPlaying(false), 1800);

      // Produce glowing music notes from both left and right rosettes
      spawnNote("left");
      spawnNote("right");
    }

    function onHalt() {
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(pulseTimer.current);
      setPlaying(false);
      setPulse(false);
    }

    window.addEventListener("stroke", onStroke);
    window.addEventListener("halt", onHalt);
    return () => {
      window.removeEventListener("stroke", onStroke);
      window.removeEventListener("halt", onHalt);
      window.clearTimeout(idleTimer.current);
      window.clearTimeout(pulseTimer.current);
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  return (
    <>
      <div
        className="ambient-rosette left"
        data-playing={playing}
        data-pulse={pulse}
        aria-hidden="true"
      >
        <span className="rosette-glow" />
        <span className="rosette-disc" />
      </div>
      <div
        className="ambient-rosette right"
        data-playing={playing}
        data-pulse={pulse}
        aria-hidden="true"
      >
        <span className="rosette-glow" />
        <span className="rosette-disc" />
      </div>
      <div className="ambient-notes" aria-hidden="true">
        {notes.map((n) => (
          <span
            key={n.id}
            className="ambient-note"
            data-side={n.side}
            style={
              {
                "--x": n.x,
                "--y": n.y,
                "--dx": n.dx,
                "--dy": n.dy,
                "--size": n.size,
                "--rot": n.rot,
                "--color": n.color,
              } as CSSProperties
            }
          >
            {n.symbol}
          </span>
        ))}
      </div>
    </>
  );
}
