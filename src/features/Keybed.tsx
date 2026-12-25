import {useEffect,useRef,useState} from "react"
import {pitchNames,inScale,type Sound} from "../engine/parameters"
import {label} from "../instruments/registry"
type Props={sound:Sound,oct:number,keys:string[],guide?:number,ghost:number[],upcoming?:number,held:number[],play:(k:string,n:number,pressure:number)=>void,release:(k:string)=>void,mirror:boolean}
export function noteName(midi:number){return pitchNames[midi%12]+(Math.floor(midi/12)-1)}
export default function Keybed({sound:c,oct,keys,guide,ghost,upcoming,held,play,release,mirror}:Props){
 const container=useRef<HTMLDivElement>(null)
const [scroll,move]=useState(0),[max,limit]=useState(0)
useEffect(()=>{
 const el=container.current!
 const update=()=>{limit(el.scrollWidth-el.clientWidth);move(el.scrollLeft)}
 const observer=new ResizeObserver(update)
 observer.observe(el);observer.observe(el.firstElementChild!)
 el.addEventListener("scroll",update)
 return ()=>{observer.disconnect();el.removeEventListener("scroll",update)}
},[])
const pointers=useRef(new Map<number,number>())
 const dual=c.method==="Dual row"&&oct<7,grid=c.method==="Chord pads",start=(oct+1)*12
 function press(e:React.PointerEvent<HTMLDivElement>){
 const key=document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLButtonElement>("button[data-midi]")
 if(!key||!e.currentTarget.contains(key))return
 const midi=Number(key.dataset.midi),id=e.pointerId
 if(pointers.current.get(id)===midi)return
 if(pointers.current.has(id))release("p"+id)
 pointers.current.set(id,midi)
 const box=key.getBoundingClientRect()
 play("p"+id,midi,(e.clientY-box.top)/box.height)
 }
 function end(e:React.PointerEvent){if(pointers.current.delete(e.pointerId))release("p"+e.pointerId)}
 function row(base:number,span:number){
 const notes=Array.from({length:12*span+1},(_,i)=>i+base).filter(n=>n>=21&&n<=108)
 const white=notes.filter(n=>!pitchNames[n%12].includes("♯")).length
 let slot=0
 const suffix:Record<string,string>={Major:"",Minor:"m","7th":"7",Sus4:"sus4"}
 return <div key={base} className={grid?"chord-pads":"key-row"} style={{minWidth:grid?undefined:Math.max(280,white*40)}}>
 {notes.map(n=>{
 const black=pitchNames[n%12].includes('♯'),size=(black?.61:1)*100/white
 const x=(slot-(black?.305:0))*100/white
 if(!black)slot++
 const pos=n-start
 const name=noteName(n)
 const text=grid?pitchNames[n%12]+suffix[c.chord]:c.labels==="Sargam"?label(n%12,oct,c.tonic).split(" · ")[1]:c.labels==="Shortcuts"?(keys[pos]??""):c.labels==="Western"?name:""
 return <button key={n} aria-label={"Play "+name} data-midi={n} data-black={black} data-on={held.includes(n)} data-cue={guide===pos||ghost.includes(pos)} data-next={upcoming===pos} data-guide={c.mode.startsWith("Scale")&&inScale(n,c)} style={grid?undefined:{left:(mirror?100-x-size:x)+"%",width:size+"%"}} onClick={e=>{if(!e.detail){play("assist"+n,n,.5);setTimeout(()=>release("assist"+n),300)}}}>{text}</button>
 })}
 </div>}
 return <><div ref={container} className="key-viewport" data-scroll={max>0} data-grid={grid}><div className="key-bed" data-dual={dual} style={{minWidth:grid?undefined:Math.max(280,(7*(dual?1:Math.min(8-oct,c.span))+1)*40)}} onPointerDown={e=>{if(e.button===0){e.currentTarget.setPointerCapture(e.pointerId);press(e)}}} onPointerMove={e=>{if(pointers.current.has(e.pointerId))press(e)}} onLostPointerCapture={end} onPointerUp={end} onPointerCancel={end}>
 {dual&&start+12<=108&&row(start+12,1)}{row(start,dual||grid?1:c.span)}</div></div>
{max>0&&<input type="range" aria-label="Scroll keyboard" className="scroll-keys" min="0" max={max} value={scroll} onChange={e=>{container.current!.scrollLeft=+e.target.value}}/>}</>
}
