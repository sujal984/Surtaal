import { useState, useRef, useEffect, useId } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  History,
  Eye,
  EyeOff,
  Keyboard,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import {
  type Spec,
  type Point,
  anchor,
  components,
  hit,
  pair,
  label,
} from "../instruments/registry";
import {useMidi,useClick,useDrone} from "./usePerformance"
import Keybed,{noteName} from './Keybed'
import {keyboardKey,keyIndex,guitarVoicing,triads,inScale,values,pitchNames,colors} from '../engine/parameters'
import {prepare} from '../engine/bank'
import { Art, Shape } from "../instruments/Art";
import * as audio from "../engine/audio";
import type { Settings, Update } from "./settings";
import css from "./studio.module.scss";
import dynamic from "next/dynamic";
const Viewer = dynamic(() => import("../instruments/Viewer"), {
  ssr: false,
  loading: () => <span>Preparing 3D…</span>,
});
type Props = {
  guideMidi?:number;practice:boolean;tonic?:number;guide?: number;
  upcoming?: number;
  s: Spec;
  p: Settings;
  update: Update;
  focus: boolean;
  select: () => void;
  duo: boolean;
  split?: number[];
  open: (panel: string) => void;
  next: (i: number) => void;
  error: () => void;
};
function cancelTimers(map:Map<string,Contact>,delayed:Set<number>){
map.forEach(c=>clearTimeout(c.timer));delayed.forEach(n=>clearTimeout(n));delayed.clear()
}
function choosePitch(order:number[]){return order[Math.floor(Math.random()*order.length)]}
function onset() {
  return performance.now();
}
type Mark = { n: number; i: number; pt: Point };
type Contact = { i: number; origin: Point; owner: string; pitches?:number[];timer?:number };
export default function Stage({guideMidi,practice,tonic,
  guide,
  upcoming,
  s,
  p,
  update,
  focus,
  select,
  duo,
  split,
  open,
  next,
  error,
}: Props) {
  const { id, zones, kind } = s,
    tabla = id === "tabla",
    pitched = !["drum", "frets"].includes(kind);
  const sound=values(id,p.sounds[id]),keysMode=kind==="keys",guitar=["electric","guitar"].includes(id)
  if(tonic!==undefined)sound.tonic=tonic
const [chordRoot,setChordRoot]=useState(0),[shape,setShape]=useState("Major"),[selectedChord,setSelectedChord]=useState(false),[playingPitches,pressed]=useState<number[]>([])
  const [clicks,click]=useState(false),[drone,setDrone]=useState(false)
  const strumTimers=useRef(new Set<number>())
  const beat=useClick(clicks,sound.bpm,sound.meter,p.visual)
useDrone(drone&&!p.visual,sound.tonic,id==="tanpura"&&sound.voice===1,p.sounds.tanpura)

  const svg = useRef<SVGSVGElement>(null),
    root = useRef<HTMLElement>(null),
    uid = useId().replaceAll(":", "");
  const contacts = useRef(new Map<string, Contact>()),
    serial = useRef(0),
    prior = useRef({ i: -1, t: 0 });
  const [marks, draw] = useState<Mark[]>([]),
    [held, hold] = useState<number[]>([]),
    [history, log] = useState<string[]>([]),
    [selectedOctave, setOct] = useState(4),
    oct = practice && keysMode ? Math.max(1,selectedOctave) : selectedOctave,
    [zoom, setZoom] = useState(0),
    [level, setLevel] = useState(80),
    [pedal, setPedal] = useState(false),
    [tails, setTails] = useState<number[]>([]),
    [manual, setManual] = useState(false),
    [air, setAir] = useState(1),
    [pizz, setPizz] = useState(false),
    [expression, setExpression] = useState(0),
    [breath, setBreath] = useState(75),
    [offset, setOffset] = useState(0),
    [frets, setFrets] = useState(() => zones.map(() => 0)),
    [tap, setTap] = useState(true),
    [lastHead, head] = useState(0);
  useEffect(() => {
    void prepare(id,audio.context);if (id === "damru") void audio.loadDamru();
  }, [id]);
  const three = p.three,
    setThree = (three: boolean) => update({ three }),
    [ghost, setGhost] = useState<number[]>([]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function replay(e: Event) {
      const detail = (e as CustomEvent).detail;
      if (detail.id !== id) return;
      setGhost(components(id, detail.i));
      clearTimeout(timer);
      timer = setTimeout(() => setGhost([]), 250);
    }
    function cancel() {
      clearTimeout(timer);
      setGhost([]);
    }
    window.addEventListener("layer", replay);
    window.addEventListener("halt", cancel);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("layer", replay);
      window.removeEventListener("halt", cancel);
    };
  }, [id]);
    const [feedback, setFeedback] = useState<{
      type: "wrong" | "correct";
      i: number;
      pitch?: number;
    } | null>(null);
    useEffect(() => {
      let timer: number | undefined;
      function onFeedback(e: Event) {
        const detail = (e as CustomEvent).detail as {
          type: "wrong" | "correct";
          i: number;
          pitch?: number;
        };
        setFeedback(detail);
        window.clearTimeout(timer);
        timer = window.setTimeout(
          () => setFeedback(null),
          detail.type === "wrong" ? 560 : 320,
        );
      }
      function onHalt() {
        window.clearTimeout(timer);
        setFeedback(null);
      }
      window.addEventListener("practice-feedback", onFeedback);
      window.addEventListener("halt", onHalt);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("practice-feedback", onFeedback);
        window.removeEventListener("halt", onHalt);
      };
    }, []);
    useEffect(() => {
      if (!practice) return;
      function onTuneConfig(e: Event) {
        const detail = (e as CustomEvent).detail as {
          octave?: number;
          span?: number;
          tonic?: number;
          scale?: typeof sound.scale;
          labels?: typeof sound.labels;
        };
        if (detail.octave !== undefined && pitched) {
          setOct(
            Math.max(
              keysMode ? 1 : 3,
              Math.min(keysMode ? 7 : 5, detail.octave),
            ),
          );
        }
        if (keysMode && (detail.span || detail.tonic !== undefined || detail.scale || detail.labels)) {
          const patch: Partial<typeof sound> = {};
          if (detail.span !== undefined) patch.span = detail.span;
          if (detail.tonic !== undefined) patch.tonic = detail.tonic;
          if (detail.scale !== undefined) patch.scale = detail.scale;
          if (detail.labels !== undefined) patch.labels = detail.labels;
          update({
            sounds: {
              ...p.sounds,
              [id]: { ...values(id, p.sounds[id]), ...patch },
            },
          });
        }
      }
      window.addEventListener("tune-config", onTuneConfig);
      return () => window.removeEventListener("tune-config", onTuneConfig);
    }, [practice, pitched, keysMode, id, p.sounds, update, sound]);
    const classic=keysMode&&!three&&sound.method==="Classic"
  const baseOct=classic?Math.max(0,Math.min(8-sound.span,oct-Math.floor((sound.span-1)/2))):oct
  function keySettings(change:Partial<typeof sound>){
    clear()
    update({sounds:{...p.sounds,[id]:{...values(id,p.sounds[id]),...change}}})
    refocus()
  }
  const fav = p.favorites.includes(id);
  const names = zones.map((z, i) =>
    pitched && i <= 12 ? label(i, oct, p.sa) : z.name,
  );
  const keys = zones.map((z, i) =>
    split
      ? split.includes(i)
        ? (tabla ? "ASDF" : "JKL;")[split.indexOf(i)]
        : ""
      : p.maps[id]?.[i] || z.key,
  );
  const active = [...held, ...marks.map((m) => m.i)];
  function sync() {
    pressed([...contacts.current.values()].flatMap(c=>c.pitches??[]))
    hold(
      [...contacts.current.values()].flatMap((c) => [
        c.i,
        ...components(id, c.i),
      ]),
    );
  }
  function clear() {
    cancelTimers(contacts.current,strumTimers.current);contacts.current.clear();pressed([]);click(false);setDrone(false);
    audio.stop(id);
    draw([]);
    hold([]);
    setPedal(false);
    setTails([]);
    setExpression(0);
    prior.current.i = -1;
  }
  function finish(k: string) {
    const c = contacts.current.get(k);
    if (!c) return;
    clearTimeout(c.timer); contacts.current.delete(k);
    window.dispatchEvent(
      new CustomEvent("performance-input", {
        detail: { phase: "end", id, owner: c.owner, i: c.i },
      }),
    );
    if ((pedal||sound.hold) && keysMode)
      setTails((old) => Array.from(new Set([...old, c.i])));
    audio.release(c.owner, (pedal||sound.hold) && keysMode);
    if ((tabla && [0, 2, 3].includes(c.i)) || id === "sitar") {
      audio.bend(c.owner, 0);
      setExpression(0);
    }
    sync();
    if (s.family==="Wind" && contacts.current.size) {
      const last = [...contacts.current.values()].at(-1)!;
      if (!p.visual)
        audio.play(
          s,
          last.i,
          last.owner,
          audio.context().currentTime,
          oct,
          0,
          ((level / 100) * breath) / 100,
          false,1,sound,
        );
    }
  }
  function begin(k: string, i: number, pt?: Point, accent = false,midi?:number,velocity=1,step=0) {
    if (
      document.hidden ||
      document.querySelector("[data-listening=true]") ||
      i < 0 ||
      contacts.current.has(k)
    )
      return;
    const t = onset(),
      owner = id + "-" + ++serial.current;
    const note=midi??(oct+1)*12+i
    if(keysMode&&(note<21||note>108||sound.mode==="Scale lock"&&!inScale(note,sound)))return
    const arp=keysMode&&sound.mode==="Arpeggiator"
    const intervals=triads[sound.chord]??[0]
    let pitches=keysMode?((arp||sound.mode==="Smart chord"||sound.method==="Chord pads")?intervals.map(j=>note+j).filter(n=>n<=108):[note]):undefined
    if(arp&&pitches){
     const order=sound.direction==="Down"?pitches.slice().reverse():sound.direction==="Up-down"?pitches.concat(pitches.slice(1,-1).reverse()):pitches
     pitches=[sound.direction==="Random"?choosePitch(order):order[step%order.length]]
    }
    const parts = components(id, i);
    if (id === "dholak") {
      if (i === 4) audio.silence(id, [lastHead, lastHead + 1]);
      else head(i < 2 ? 0 : 2);
    }
    const pos = pt ?? anchor(s, parts[0]);
    let fret = frets[i];
    if (kind === "frets" && pt && pt[0] >= 325) {
      fret = Math.min(6, Math.floor((pt[0] - 325) / 99) + 1) + offset;
      setSelectedChord(false);setFrets((old) => old.map((f, j) => (i === j ? fret : f)));
      if (!tap) return;
    }
    if(kind==="frets"&&fret<0)return
    const contact:Contact={i,owner,origin:pos,pitches}
    contacts.current.set(k,contact)
    const dynamics=(accent?1.45:p.accent)*Math.min(1.35,Math.max(.1,velocity))
    const repeating=arp||sound.roll&&!(id==="damru"&&i!==1)&&!(id==="dholak"&&i===4)&&!(id==="manjira"&&i===2)
    if(repeating&&!k.startsWith('pulse')&&!k.startsWith("assist")){
     contact.timer=window.setTimeout(()=>{
       if(contacts.current.get(k)!==contact||document.hidden||!document.hasFocus())return
       finish(k)
       begin(k,i,pt,accent,midi,velocity,step+1)
     },arp?30000/sound.bpm:1000/sound.speed)
    }
    if (
      !(id === "dholak" && i === 4) &&
      !p.visual &&
      !(
        manual &&
        ((id === "harmonium" && air <= 0) ||
          (id === "violin" && !pedal && !pizz))
      )
    ) {
      try {
        const ctx = audio.context();
        if (ctx.state !== "running")
          ctx.resume().catch(() => {
            audio.stop(id);
            error();
          });
        audio.volume(p.mute ? 0 : p.volume / 100);
        const at = ctx.currentTime;
        parts.forEach((j) =>(pitches??[undefined]).forEach(n=>
          audio.play(
            s,
            j,
            owner,
            at,
            oct,
            fret,
            ((dynamics * level) / 100) *
              (s.family==="Wind" ? breath / 100 : 1),
            pizz,
            dynamics,sound,n,
          )),
        );
      } catch {
        error();
      }
    }
    const fresh = parts.map((j) => ({
      n: ++serial.current,
      i: j,
      pt: pt ?? anchor(s, j),
    }));
    draw((old) => [...old, ...fresh].slice(-48));
    setTimeout(() => draw((old) => old.filter((m) => !fresh.includes(m))), 340);
    sync();
    const compound = tabla
      ? pair(i, prior.current.i, t - prior.current.t, p.window)
      : -1;
    prior.current = { i: compound >= 0 ? -1 : i, t };
    const action = compound >= 0 ? compound : i;
    log((old) => [
      (pitches?pitches.map(noteName).join(" "):names[action]) + (kind === "frets" ? " · " + fret : ""),
      ...old.slice(compound >= 0 ? 1 : 0, 7),
    ]);
    window.dispatchEvent(
      new CustomEvent("performance-input", {
        detail: {
          phase: "start",
          id,
          owner,
          i,
          action,
          oct,
          fret,
          pizz,
          point: [pos[0] / 1000, pos[1] / 500],
          strength: dynamics * level / 100,pitches,sound,
        },
      }),
    );
    if (focus)
      window.dispatchEvent(
        new CustomEvent("stroke", { detail: { i: action, time: t, repeat: step>0, pitch: keysMode?note:undefined, oct } }),
      );
  }
  function refocus(){root.current?.focus({preventScroll:true})}
function chord(n:number,type:string){
 const next=guitarVoicing(n,type)
 setChordRoot(n);setShape(type);setSelectedChord(true)
 setFrets(next);setOffset(Math.max(0,Math.max(...next)-6));refocus()
}
function strum(reverse=false){
 refocus()
 const timers=strumTimers.current
 timers.forEach(n=>clearTimeout(n));timers.clear()
 zones.forEach((_,j)=>{
 const i=reverse?zones.length-1-j:j
 if(frets[i]<0)return
 const timer=window.setTimeout(()=>{timers.delete(timer);if(document.hasFocus()&&!document.hidden)pulse(i)},sound.strum*j)
 timers.add(timer)
 })
}
function startClock(){
 refocus()
 const ctx=audio.context();void ctx.resume().catch(error)
 audio.volume(p.mute?0:p.volume/100)
}
function pulse(i: number) {
    const k = "pulse" + serial.current;
    begin(k, i);
    setTimeout(() => finish(k), 180);
  }
  function local(e: React.PointerEvent): Point {
    const point = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse(),
    );
    return [point.x, point.y];
  }
  function express(v: number, owner?: string) {
    const amt = Math.max(-p.bend, Math.min(p.bend, v));
    setExpression(amt);
    contacts.current.forEach((c) => {
      if (!owner || c.owner === owner) {
        audio.bend(c.owner, amt * 100);
        window.dispatchEvent(
          new CustomEvent("performance-input", {
            detail: {
              phase: "bend",
              id,
              owner: c.owner,
              i: c.i,
              cents: amt * 100,
            },
          }),
        );
      }
    });
  }
  function move(e: React.PointerEvent) {
    const k = String(e.pointerId),
      c = contacts.current.get(k);
    if (!c) return;
    if (e.currentTarget !== svg.current) return;
    const pt = local(e),
      i = hit(s, ...pt);
    if ((tabla && [0, 2, 3].includes(c.i)) || (id === "sitar" && c.i < 13)) {
      const dx = pt[0] - c.origin[0];
      express(Math.abs(dx) < 4 ? 0 : (dx / 100) * p.bend, c.owner);
      return;
    }
    if (i < 0 || (kind === "drum" && id !== "damru")) return;
    if (i === c.i) {
      if (
        id !== "bass" ||
        Math.floor((pt[0] - 325) / 99) === Math.floor((c.origin[0] - 325) / 99)
      )
        return;
      finish(k);
      begin(k, i, pt);
      return;
    }
    finish(k);
    if (kind === "frets" || kind === "bars" || id === "damru") {
      const step = Math.sign(i - c.i);
      for (let j = c.i + step; j !== i; j += step) {
        begin(k, j, kind === "frets" ? [pt[0], zones[j].y] : undefined);
        finish(k);
      }
    }
    begin(k, i, pt);
  }
  function down(e: React.PointerEvent, i?: number) {
    if (e.button !== 0) return;
    select();
    root.current?.focus({ preventScroll: true });
    const pt = i === undefined ? local(e) : undefined;
    const index = i ?? hit(s, ...pt!);
    if (
      index < 0 ||
      (pt && ((zoom === 1 && pt[0] > 530) || (zoom === 2 && pt[0] < 529)))
    )
      return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect=e.currentTarget.getBoundingClientRect()
begin(String(e.pointerId),index,pt,e.shiftKey,undefined,sound.velocity==="Touch height"?.4+(e.clientY-rect.top)/rect.height:1);
  }
  function up(e: React.PointerEvent) {
    finish(String(e.pointerId));
  }
  function bow(v: boolean) {
    pedalChange(v);
    if (v && id === "violin" && manual && !pizz && !p.visual) {
      const ctx = audio.context();
      ctx.resume().catch(() => {
        audio.stop(id);
        error();
      });
      contacts.current.forEach((c) =>
        audio.play(
          s,
          c.i,
          c.owner,
          ctx.currentTime,
          oct,
          0,
          level / 100,
          false,1,sound,
        ),
      );
    }
  }
  function shift(n: number) {
    clear();
    setOct(Math.max(keysMode&&(practice||classic&&sound.span>1)?1:keysMode?0:3, Math.min(keysMode?7:5, oct + n)));
  }
  function pedalChange(v: boolean) {
    setPedal(v);
    if (!v) {
      audio.pedalUp();
      setTails([]);
      if (id === "violin" && manual) audio.stop(id);
    }
    if (v && id === "harmonium") setAir(1);
  }
  useEffect(() => {
    if (id !== "harmonium" || !manual) return;
    const timer = setInterval(() => setAir((a) => Math.max(0, a - 0.025)), 100);
    return () => clearInterval(timer);
  }, [id, manual]);
  useEffect(() => {
    if (id === "harmonium" && manual) {
      if (!air) audio.stop(id);
      else if (air < 0.25) audio.expression(id, air * 4);
    }
  }, [air, id, manual]);
  useEffect(() => {
    if (focus) root.current?.focus({ preventScroll: true });
  }, [focus]);
  useEffect(() => {
    const fingers = contacts.current,delayed=strumTimers.current;
    const halt = () => {
      cancelTimers(fingers,delayed);fingers.clear();pressed([]);click(false);setDrone(false);
      draw([]);
      hold([]);
      setPedal(false);
      setTails([]);
      setExpression(0);
      prior.current.i = -1;
    };
    window.addEventListener("halt", halt);
    return () => {
      cancelTimers(fingers,delayed);window.removeEventListener("halt", halt);
      audio.stop(id);
    };
  }, [id]);
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (
        !focus ||
        document.hidden ||
        !document.hasFocus() ||
        !root.current?.isConnected ||
        e.repeat ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.isComposing ||
        document.querySelector("dialog[open]")
      )
        return;
      const target = document.activeElement;
      const playingFromControl = target?.closest("aside,.tandav") && /^Key[A-Z]$/.test(e.code);
      if (
        (target?.matches("input,select,textarea,[contenteditable=true]") && !playingFromControl) ||
        (target?.tagName === "BUTTON" && ["Space", "Enter"].includes(e.code))
      )
        return;
      if (
        target !== root.current && !playingFromControl &&
        !(
          target?.tagName === "BUTTON" &&
          (target.closest(".along") || target.closest("aside") || target.closest("[data-takes]")) &&
          !target.closest(".shelf")
        ) &&
        !(target?.tagName === "BUTTON" && root.current?.contains(target)) &&
        !(split && target?.tagName === "SECTION")
      )
        return;
      const key=keyboardKey(e)
      const i = key === "Space" && tabla ? 2 : split?keys.indexOf(key):keyIndex(key,keys,pitched)
      if (i >= 0) begin(e.code||key, i, undefined, e.shiftKey);
      else if (split) return;
      else if (key === "Space" && (keysMode||id==="violin"))
        bow(true);
      else if (pitched && ["Z", "X"].includes(key)) shift(key === "Z" ? -1 : 1);
      else if (id === "violin" && key === "V") setPizz(!pizz);
      else if (kind === "frets" && key === "M") clear();
      else if(guitar&&key==="Enter")strum(e.shiftKey);
      else if (key === "ArrowLeft" || key === "ArrowRight") {
        const d = key === "ArrowLeft" ? -1 : 1;
        if (kind === "frets") {
          setSelectedChord(false);const next = frets.map((n) => n<0?n:Math.min(13, Math.max(0, n + d)));
          setFrets(next);
          setOffset(Math.max(0,Math.max(...next)-6));
        } else if (id === "bansuri")
          setBreath(Math.max(0, Math.min(100, breath + 5 * d)));
        else if (contacts.current.size && (tabla || id === "sitar"))
          express(d * p.bend);
        else return;
      } else return;
      e.preventDefault();
    }
    function keyup(e: KeyboardEvent) {
      if (document.hidden || !document.hasFocus()) return;
      const k=keyboardKey(e)
      finish(e.code||k);
      if (k === "Space" && pedal) pedalChange(false);
      if (k.startsWith("Arrow") && (tabla || id === "sitar")) express(0);
    }
    window.addEventListener("keydown", keydown);
    window.addEventListener("keyup", keyup);
    return () => {
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
    };
  });
  const midiInput=useMidi(focus&&!split,(k,n,v)=>begin(k,n%12,undefined,false,n,sound.velocity==="Fixed"?1:v),finish,pedalChange)
  const groups = tabla
    ? [
        [0, 1],
        [2, 3],
        [4, 5, 6, 7, 8, 9],
      ]
    : [zones.map((_, i) => i)];
  const pad = (i: number) => (
    <button
      key={i}
      data-on={
        active.includes(i) || (marks.length > 0 && history[0] === names[i])
      }
      data-wrong={feedback?.type === "wrong" && feedback.i === i}
      data-hit={feedback?.type === "correct" && feedback.i === i}
      data-tail={tails.includes(i)}
      aria-label={s.name + " " + names[i] + " " + keys[i]}
      onPointerDown={(e) => down(e, i)}
      onPointerMove={(e) => {
        const c = contacts.current.get(String(e.pointerId));
        if (tabla && c && [0, 2, 3].includes(i))
          express(
            ((e.clientX -
              e.currentTarget.getBoundingClientRect().left -
              e.currentTarget.clientWidth / 2) /
              32) *
              p.bend,
          );
      }}
      onLostPointerCapture={up}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={(e) => {
        if (!e.detail) pulse(i);
      }}
    >
      {p.keys && keys[i] && <kbd>{keys[i]}</kbd>}
      {names[i]}{kind==="frets"?" · "+(frets[i]<0?"×":frets[i]):""}
    </button>
  );
  return (
    <section
      ref={root}
      tabIndex={0}
      aria-label={s.name + " stage"}
      className={css.stage}
      data-focus={focus} data-oct={oct}
      onFocus={select}
    >
      <div className={css.titleRow}>
<button aria-label="Previous instrument" onClick={()=>next(-1)}><ChevronLeft/></button>
<div className={css.title}>
        <button
          onClick={() => {
            select();
            open("Instruments");
          }}
        >
          {s.name}
          <ChevronDown size={18} />
        </button>
        <button
          className={css.viewSwitch}
          aria-label="3D view"
          data-on={three}
          onClick={() => {
            clear();
            setThree(!three);
            root.current?.focus({ preventScroll: true });
          }}
        >
          {three ? "2D" : "3D"}
        </button>
        <button
          aria-label="Favorite"
          onClick={() =>
            update({
              favorites: fav
                ? p.favorites.filter((a) => a !== id)
                : [...p.favorites, id],
            })
          }
        >
          <Heart fill={fav ? "currentColor" : "none"} size={21} />
        </button>
      </div>
      <button aria-label="Next instrument" onClick={()=>next(1)}><ChevronRight/></button>
</div>
<div className={css.hint} aria-live={p.announce ? "polite" : "off"}>
        {guide !== undefined ? (
          <strong>
            {guideMidi===undefined?names[guide]:noteName(guideMidi)}{guideMidi===undefined||guideMidi===(oct+1)*12+guide?" · "+keys[guide]:""}
          </strong>
        ) : history.length ? (
          <strong>{history[0]}</strong>
        ) : tabla ? (
          <>
            Tap a drum or press <kbd>{keys[0]}</kbd> or{" "}
            <kbd>{keys[6] || keys[2]}</kbd>
          </>
        ) : manual && id === "violin" ? (
          "Hold Bow or Space while fingering a note"
        ) : manual && id === "harmonium" ? (
          "Press Space or Pump to refill the bellows"
        ) : (
          s.hint
        )}
      </div>
      {guitar&&<div className="guitar-chords">
<select aria-label="Chord root" value={chordRoot} onChange={e=>chord(+e.target.value,shape)}>{pitchNames.map((n,i)=><option key={n} value={i}>{n}</option>)}</select>
<select aria-label="Chord type" value={shape} onChange={e=>chord(chordRoot,e.target.value)}>{Object.keys(triads).map(n=><option key={n}>{n}</option>)}</select>
<button data-on={selectedChord} onClick={()=>chord(chordRoot,shape)}>{selectedChord?"Selected":"Set chord"}</button>
<output aria-label="Frets from low E">{frets.map(f=>f<0?"×":f).join(" ")}</output>
<button title="Enter" onClick={()=>strum()}>↓ Strum</button>
<button title="Shift + Enter" onClick={()=>strum(true)}>↑ Strum</button>
</div>}
{(
        <div className={css.options}>
<button className="sound-preset" aria-label="Instrument sound" onClick={()=>{select();open("Settings")}}><SlidersHorizontal size={15}/>{colors[id][sound.voice]}</button>
{(id==="tanpura"||id==="harmonium")&&<button data-on={drone} onClick={()=>{startClock();setDrone(!drone)}}>Drone · {pitchNames[sound.tonic]}</button>}
{keysMode&&<button data-on={midiInput.connected} onClick={()=>{clear();startClock();void midiInput.connect()}}>{midiInput.message}</button>}
{!practice&&<button data-on={clicks} aria-label="Metronome" onClick={()=>{startClock();click(!clicks)}}>{clicks?beat+"/"+sound.meter+" · ":""}{sound.bpm} BPM</button>}
          {duo && (
            <label>
              Level
              <input
                type="range"
                value={level}
                onChange={(e) => setLevel(+e.target.value)}
              />
            </label>
          )}
          {pitched && (
            <>
              {classic&&<select aria-label="Keyboard range" value={sound.span} onChange={e=>keySettings({span:Number(e.target.value)})}>
                {[1,2,3,4,8].map(n=><option key={n} value={n}>{n===8?"88 keys":n+" octave"+(n===1?"":"s")}</option>)}
              </select>}
              {keysMode&&!three&&<select aria-label="Show on keys" value={sound.labels} onChange={e=>keySettings({labels:e.target.value as typeof sound.labels})}>
                {["Western","Sargam","Shortcuts","Off"].map(n=><option key={n} value={n}>{n==="Western"?"Note names":n==="Off"?"No labels":n}</option>)}
              </select>}
              <button aria-label="Lower octave" disabled={oct <= (keysMode&&(practice||classic&&sound.span>1)?1:keysMode?0:3)} onClick={() => shift(-1)}>
                −
              </button>
              {keysMode&&baseOct===0?"A0":"C"+baseOct} – C{Math.min(8,baseOct+(keysMode&&!three?sound.method==="Dual row"?2:sound.method==="Classic"?sound.span:1:1))}
              {classic&&sound.span>1&&<small> · {keys[0]} = C{oct}</small>}
              <button aria-label="Higher octave" disabled={oct === (keysMode?7:5)} onClick={() => shift(1)}>
                +
              </button>
            </>
          )}
          {(keysMode||id==="violin") && (
            <>
              {(id==="harmonium"||id==="violin") && (
                <button
                  data-on={manual}
                  onClick={() => {
                    clear();
                    setManual(!manual);
                    setAir(1);
                  }}
                >
                  {manual ? "Manual" : "Assisted"}
                </button>
              )}
              {(manual || keysMode&&id!=="harmonium") && (
                <button
                  data-on={pedal}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    bow(true);
                  }}
                  onLostPointerCapture={() => pedalChange(false)}
                  onClick={(e) => {
                    if (!e.detail) bow(!pedal);
                  }}
                >
                  {keysMode && id!=="harmonium"
                    ? "Sustain"
                    : id === "violin"
                      ? "Bow"
                      : "Pump " + Math.round(air * 100) + "%"}
                </button>
              )}
            </>
          )}
          {id === "violin" && (
            <button data-on={pizz} onClick={() => setPizz(!pizz)}>
              Pizzicato
            </button>
          )}
          {s.family==="Wind" && (
            <label>
              Breath
              <input
                type="range"
                value={breath}
                onChange={(e) => {
                  setBreath(+e.target.value);
                  audio.expression(id, +e.target.value / 100);
                }}
              />
            </label>
          )}
          {kind === "frets" && (
            <>
              <button onClick={() => setOffset(offset ? 0 : 6)}>
                Frets {offset + 1}–{offset + 6}
              </button>
              <button data-on={tap} onClick={() => setTap(!tap)}>
                Tap to play
              </button>
              <button onClick={() => {setSelectedChord(false);setOffset(0);setFrets(zones.map(() => 0));refocus()}}>
                Open strings
              </button>
              
              <button onClick={clear}>Mute</button>
            </>
          )}
        </div>
      )}
      <div className={css.scene}>
{keysMode&&!three&&<Keybed guideMidi={guideMidi} baseOct={baseOct} sound={sound} oct={oct} keys={keys} guide={guide} ghost={ghost} upcoming={upcoming} wrongMidi={feedback?.type==="wrong"?feedback.pitch:null} wrongPos={feedback?.type==="wrong"&&feedback.pitch===undefined?feedback.i:null} hitMidi={feedback?.type==="correct"?feedback.pitch:null} hitPos={feedback?.type==="correct"&&feedback.pitch===undefined?feedback.i:null} held={playingPitches} play={(k,n,y)=>{select();refocus();begin(k,n===12*(oct+2)?12:n%12,undefined,false,n,sound.velocity==="Touch height"?.4+y:1)}} release={finish} mirror={p.mirror}/>}
        {three && (
          <Viewer
            s={s}
            active={[...ghost, ...active]}
            guide={guide}
            still={p.still}
            mirror={p.mirror}
            strike={marks.at(-1)?.n ?? 0} impactDelay={Math.min(100,500/sound.speed)}
            onExit={() => setThree(false)}
            onBend={(k, x) =>
              express(x * p.bend, contacts.current.get(k)?.owner)
            }
            onPlay={(k, i, pt) => {
              select();
              root.current?.focus({ preventScroll: true });
              begin(k, i, pt);
            }}
            onEnd={finish}
          />
        )}

        <button aria-label="Previous instrument" onClick={() => next(-1)}>
          <ChevronLeft />
        </button>
        <svg
          ref={svg}
          preserveAspectRatio="xMidYMid meet"
          aria-label={s.name}
          viewBox={
            zoom === 1
              ? "20 -10 516 520"
              : zoom === 2
                ? "529 -10 430 520"
                : "0 -10 1000 520"
          }
          style={{
            display: three||keysMode ? "none" : undefined,
            transform: p.mirror ? "scaleX(-1)" : undefined,
          }}
          onPointerDown={(e) => down(e)}
          onPointerMove={move}
          onPointerUp={up}
          onLostPointerCapture={up}
          onPointerCancel={up}
        >
          <defs>
            <clipPath id={uid + "zoom"}>
              <rect
                x={zoom === 2 ? 529 : 0}
                y="-10"
                width={zoom === 1 ? 530 : 1000}
                height="520"
              />
            </clipPath>
          </defs>
          <g clipPath={"url(#" + uid + "zoom)"}>
            <Art
              s={s}
              active={active}
              areas={p.areas}
              frets={frets}
              offset={offset}
              air={air}
              strike={marks.at(-1)?.n ?? 0} impactDelay={Math.min(100,500/sound.speed)}
            />
            {[
              ...(guide !== undefined ? components(id, guide) : []),
              ...ghost,
              ...(upcoming !== undefined ? components(id, upcoming) : []),
            ].map((index, j) => {
              const [x, y] = anchor(s, index);
              const replay = ghost.includes(index),
                later =
                  upcoming !== undefined &&
                  components(id, upcoming).includes(index);
              return (
                <g
                  key={"cue" + j}
                  pointerEvents="none"
                  transform={"translate(" + x + " " + y + ")"}
                >
                  <circle
                    r={later ? 22 : 30}
                    strokeWidth="9"
                    stroke="#302319"
                    fill="none"
                    opacity=".6"
                  />
                  <circle
                    r={later ? 22 : 30}
                    strokeWidth="6"
                    strokeDasharray={later ? "9 8" : replay ? "2 6" : undefined}
                    fill={replay ? "#ffffff79" : "#fcd66436"}
                    stroke={replay ? "#91f1e2" : "#fff3aa"}
                  />
                  {!later && !replay && (
                    <text
                      textAnchor="middle"
                      transform={p.mirror ? "scale(-1 1)" : undefined}
                      y="10"
                      fontSize="30"
                      fontWeight="700"
                      stroke="#35210e"
                      strokeWidth="5"
                      paintOrder="stroke"
                      fill="white"
                    >
                      {keys[guide ?? index]}
                    </text>
                  )}
                </g>
              );
            })}
            {marks.map(({ i, n, pt: [x, y] }) => (
              <g key={n} pointerEvents="none">
                <clipPath id={uid + n}>
                  {id === "kit" && i === 0 && (
                    <rect x="464" y="440" width="72" height="56" />
                  )}
                  <Shape z={tabla ? zones[i < 2 ? 0 : 6] : zones[i]} />
                </clipPath>
                <g clipPath={"url(#" + uid + n + ")"}>
                  <circle
                    className={css.ripple}
                    cx={x}
                    cy={y}
                    r="34"
                    fill="#ffe5a250"
                    stroke="#fff0a8"
                    strokeWidth="5"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="10"
                    fill="white"
                    stroke="#066458"
                    strokeWidth="4"
                  />
                </g>
              </g>
            ))}
          </g>
        </svg>
        <button aria-label="Next instrument" onClick={() => next(1)}>
          <ChevronRight />
        </button>
        {(expression !== 0 ||
          (tabla && held.includes(0)) ||
          (id === "sitar" && held.length > 0)) && (
          <label className={css.bend}>
            Bend {expression.toFixed(1)}
            <input
              type="range"
              min={-p.bend}
              max={p.bend}
              step=".05"
              value={expression}
              onChange={(e) => express(+e.target.value)}
              onPointerUp={() => express(0)}
            />
          </label>
        )}
      </div>
      {tabla && !three && (
        <div className={css.zoom}>
          {["Both", "Bayan", "Dayan"].map((name, i) => (
            <button
              key={name}
              data-on={zoom === i}
              onClick={() => {
                clear();
                setZoom(i);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      <div className={css.deck} data-tabla={tabla}>
        {groups.map((list, j) => (
          <div key={j}>
            {tabla && <h3>{["Bayan", "Together", "Dayan"][j]}</h3>}
            <div>{list.map(pad)}</div>
          </div>
        ))}
      </div>
      <div className={css.bottom}>
        <button
          aria-label="Toggle history"
          onClick={() => update({ history: !p.history })}
        >
          <History /> <span>History</span>
        </button>
        {p.history && (
          <div>
            {history.length ? (
              history
                .slice(0, 5)
                .reverse()
                .map((h, i) => <b key={i}>{h}</b>)
            ) : (
              <small>No strokes yet</small>
            )}
            {history.length > 0 && (
              <button aria-label="Clear history" onClick={() => log([])}>
                <RotateCcw />
              </button>
            )}
          </div>
        )}
        <button
          data-on={p.areas}
          aria-label="Show playable areas"
          onClick={() => update({ areas: !p.areas })}
        >
          {p.areas ? <EyeOff /> : <Eye />} Zones
        </button>
        <button
          data-on={p.keys}
          aria-label="Key labels"
          onClick={() => update({ keys: !p.keys })}
        >
          <Keyboard /> <span>Keys</span>
        </button>
        <button
          aria-label="Settings"
          onClick={() => {
            select();
            open("Settings");
          }}
        >
          <SlidersHorizontal /> <span>Settings</span>
        </button>
      </div>
    </section>
  );
}
