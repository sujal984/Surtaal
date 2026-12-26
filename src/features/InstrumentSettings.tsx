import {useEffect,useState} from 'react'
import {colors,triads,scales,pitchNames,type Sound,values} from '../engine/parameters'
import {count,prepare} from '../engine/bank'
import {context} from '../engine/audio'
import type {Spec} from '../instruments/registry'
import type {Settings,Update} from './settings'
export default function InstrumentSettings({s,p,update}:{s:Spec,p:Settings,update:Update}){
const {id,kind}=s,c=values(id,p.sounds[id])
const [total,set]=useState(0)
useEffect(()=>{let active=true;void prepare(id,context).then(()=>{if(active)set(count(id))});return()=>{active=false}},[id])
function patch(x:Partial<Sound>){update({sounds:{...p.sounds,[id]:{...c,...x}}})}
const select=(label:string,k:keyof Sound,choices:readonly string[],indexed=false)=><label>{label}<select aria-label={label} value={String(c[k])} onChange={e=>patch({[k]:indexed||typeof c[k]==="number"?Number(e.target.value):e.target.value})}>{choices.map((v,i)=><option value={indexed?i:v} key={v}>{k==="span"&&v==="8"?"Full · 88 keys":v}</option>)}</select></label>
const check=(label:string,k:keyof Sound)=><label>{label}<input type="checkbox" checked={!!c[k]} onChange={()=>patch({[k]:!c[k]})}/></label>
const slider=(label:string,k:keyof Sound,min=0,max=100,suffix="%")=><label>{label} · {c[k]}{suffix}<input type="range" aria-label={label} min={min} max={max} value={Number(c[k])} onChange={e=>patch({[k]:+e.target.value})}/></label>
return <div className="sound-options"><h3>{s.name} sound</h3><small>{total?id==="tabla"?"8 generated tabla strikes":total+" recorded samples available":id==="damru"?"Generated pellet impact":"Modeled instrument"} · Saved on this device</small>
{select("Voice","voice",colors[id],true)}
{colors[id][c.voice]==="Piano + Strings"&&slider("String blend","blend")}
{id==="tanpura"&&select("Drone root","tonic",pitchNames,true)}{kind==="keys"&&<>
{select("Playing method","mode",["Single note","Smart chord","Arpeggiator","Scale guide","Scale lock","Split"])}
{select("Keyboard view","method",["Classic","Dual row","Chord pads"])}
{select("Octaves","span",["1","2","3","4","8"])}
{select("Key labels","labels",["Western","Sargam","Shortcuts","Off"])}
{select("Root","tonic",pitchNames,true)}
{select("Scale","scale",Object.keys(scales))}
{select("Chord","chord",Object.keys(triads))}
{select("Arpeggio direction","direction",["Up","Down","Up-down","Random"])}
{select("Split left hand","split",["Bass","Pad"])}
{check("Auto sustain","hold")}
{slider("Damper release","damper")}
{check("Soft pedal","soft")}
</>}
{kind==="frets"&&<>{slider("Capo","capo",0,12," frets")}{id!=="bass"&&slider("Strum spacing","strum",0,90," ms")}</>}
{(kind==="drum"||kind==="bars"||kind==="frets"||id==="sitar")&&<>{check("Repeat while held","roll")}{slider("Repeat speed","speed",2,12," / sec")}</>}
{slider(id==="violin"?"Vibrato":id==="sitar"?"Jawari":s.family==="Wind"?"Breath texture":kind==="drum"?"Attack":"Expression","expression")}
{slider("Brightness","tone")}
{slider("Resonance","decay",25,220)}
{select("Velocity","velocity",["Fixed","Touch height","MIDI"])}
{slider("Transpose","transpose",-12,12," st")}
{slider("Fine tune","tuning",-50,50," cents")}
{select("Reference Hz","reference",["440","432"])}
{select("Reverb","room",["Off","Room","Hall","Plate"])}
{slider("Delay","delay")}{slider("Chorus","chorus")}
{slider("Tempo","bpm",40,200," BPM")}{select("Beats per bar","meter",["2","3","4","6","8"])}
<button onClick={()=>patch(values(id))}>Reset {s.name} sound</button>
<h3>Studio settings</h3></div>
}
