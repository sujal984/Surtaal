import {useEffect,useState,useEffectEvent} from "react"
import * as audio from "../engine/audio"
import {catalog} from "../instruments/registry"
import type {Sound} from "../engine/parameters"
import {prepare,sample} from "../engine/bank"

export function useMidi(active:boolean,start:(id:string,n:number,v:number)=>void,end:(id:string)=>void,pedal:(down:boolean)=>void){
 const [access,setAccess]=useState<MIDIAccess|null>(null),[message,setMessage]=useState("MIDI")
 const receive=useEffectEvent((event:MIDIMessageEvent)=>{
  const [op,n,v]=event.data??[]
  if(!op)return
  const k="midi/"+(event.target as MIDIInput).id+"/"+(op&15)+"/"+n
  if((op>>4)===8||((op>>4)===9&&!v)){end(k);return}
  if(!active||document.hidden||!document.hasFocus()||document.querySelector("dialog[open]"))return
  if((op>>4)===9&&n>=21&&n<=108){end(k);start(k,n,v/127)}
  if((op>>4)===11&&n===64)pedal(v>=64)
 })
 useEffect(()=>{
 if(!access)return
 const ports=new Set<MIDIInput>()
 function play(e:MIDIMessageEvent){receive(e)}
 function refresh(){
 for(const port of ports)port.removeEventListener("midimessage",play)
 ports.clear()
 access?.inputs.forEach(port=>{if(port.state==="connected"){port.addEventListener("midimessage",play);ports.add(port)}})
 setMessage(ports.size?"MIDI · "+ports.size:"MIDI · waiting")
 }
 refresh()
 access.addEventListener("statechange",refresh)
 return ()=>{for(const port of ports)port.removeEventListener("midimessage",play)
 access.removeEventListener("statechange",refresh)}
 },[access])
 async function connect(){
 if(access){setAccess(null);setMessage("MIDI");return}
 if(!navigator.requestMIDIAccess){setMessage(isSecureContext?"MIDI unavailable":"MIDI needs HTTPS");return}
 try{setAccess(await navigator.requestMIDIAccess())}catch{setMessage("MIDI blocked")}
 }
 return {message,connect,connected:!!access}
}
export function useClick(on:boolean,bpm:number,meter:number,visual:boolean){
 const [beat,tick]=useState(0)
 useEffect(()=>{
 if(!on)return
 const ctx=audio.context(),sources=new Set<AudioBufferSourceNode>(),timers=new Set<number>()
 let i=0,next=ctx.currentTime+.015
 if(!visual)void prepare("tabla",audio.context)
 function schedule(){
 if(next<ctx.currentTime-.1)next=ctx.currentTime+.01
 while(next<ctx.currentTime+.08){
 const n=i++%meter,buffer=sample("tabla",9,false,true)?.buffer
 if(buffer&&!visual){
 const source=ctx.createBufferSource(),gain=ctx.createGain()
 source.buffer=buffer;source.playbackRate.value=n===0?1.7:1.22
 gain.gain.value=n===0?.42:.23
 source.connect(gain).connect(audio.output())
 sources.add(source);source.onended=()=>sources.delete(source);source.start(next,0,.1)
 }
 const timer=window.setTimeout(()=>{tick(n+1);timers.delete(timer)},Math.max(0,next-ctx.currentTime)*1000)
 timers.add(timer);next+=60/bpm
 }
 }
 schedule()
 const handle=setInterval(schedule,30)
 return ()=>{clearInterval(handle);for(const source of sources)source.stop();for(const t of timers)clearTimeout(t)}
 },[on,bpm,meter,visual])
 return beat
}

export function useDrone(on:boolean,tonic:number,ma:boolean,settings?:Sound){
 useEffect(()=>{
 if(!on)return
 const spec=catalog.find(s=>s.id==="tanpura")!,owner="drone-"+crypto.getRandomValues(new Uint32Array(1))[0]
 const now=audio.context().currentTime
 for(const n of [0,ma?5:7,12])audio.play(spec,n,owner,now,3,0,.25,false,1,settings,48+tonic+n)
 return ()=>audio.release(owner)
 },[on,tonic,ma,settings])
}
