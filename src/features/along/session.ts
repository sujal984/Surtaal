import {Context,Part,Sampler,GrainPlayer,Player} from "tone"
import * as audio from "../../engine/audio"
import {pianoSamples} from "../../engine/bank"
import {values,type Sound} from "../../engine/parameters"
import type {Spec} from "../../instruments/registry"

type Note={at:number,midi:number,sargam:string,duration:number,velocity:number}
type Hit={at:number,stroke:"low"|"bright"|"skin",velocity:number}
export type Section={verseNumber:number,title:string,start:number,end:number,bpm:number,lines:{text:string,latin:string}[],melodyNotes:Note[],percussionPattern:Hit[]}
type Cue={time:number,note?:Note,hit?:Hit}
export type Mode="mix"|"solo"|"both"
export type Session={stop:()=>void,position:()=>number}
type Options={sections:Section[],offset:number,end:number,speed:number,root:number,mode:Mode,visual:boolean,track?:AudioBuffer,
current:()=>{s:Spec,sound?:Sound},highlight:(i:number,label:string)=>void}

let shared:Context|undefined
function instrumentPad(s:Spec,hit:Hit){
 const pads:Record<string,number[]>={tabla:[0,6,7],kit:[0,5,1],cajon:[1,0,2],damru:[0,2,1],manjira:[0,1,1],tambourine:[0,2,1],shaker:[0,1,2]}
 return (pads[s.id]??[0,3,2])[hit.stroke==="low"?0:hit.stroke==="bright"?1:2]
}
function stringIndex(s:Spec,n:number){
 const strings=s.id==="bass"?[28,33,38,43]:[40,45,50,55,59,64]
 return Math.max(0,strings.findLastIndex(m=>m<=n))
}

// Only events extracted from the recording enter this transport. All offsets are in source seconds.
export function startSession({sections,offset,end,speed,root,mode,visual,track,current,highlight}:Options):Session{
 const ac=audio.context()
 const context=shared??=new Context({context:ac,lookAhead:.055,updateInterval:.018})
 const transport=context.transport
 let alive=true,serial=0,sampler:Sampler|undefined
 const events:Cue[]=[]
 for(const v of sections){
 for(const note of v.melodyNotes){
 const at=v.start+note.at
 if(at>=offset&&at<end)events.push({time:(at-offset)/speed,note})}
 for(const hit of v.percussionPattern){
 const at=v.start+hit.at
 if(at>=offset&&at<end)events.push({time:(at-offset)/speed,hit})}
 }
 const shift=root-2
 const part=new Part<Cue>({context,events,callback:(time,event)=>{
 if(!alive)return
 const {s,sound}=current()
 const {note,hit}=event
 if(s.kind==="drum"?!hit:!note)return
 const midi=note?note.midi+shift-(s.id==="bass"?24:0):0
 const i=hit?instrumentPad(s,hit):s.kind==="frets"?stringIndex(s,midi):midi%12
 const label=note?.sargam??s.zones[i].name
 context.draw.schedule(()=>{if(alive&&current().s.id===s.id)highlight(i,label)},time)
 if(visual||mode==="mix")return
 const strength=Math.sqrt((note??hit)!.velocity)*(mode==="both"?.6:1)
 const owner="layer-tandav-"+(++serial)
 if(note&&s.id==="piano"&&!sound&&!audio.samples.size){
 if(!sampler){
 const urls=pianoSamples()
 if(Object.keys(urls).length)sampler=new Sampler({context,urls,release:.12}).connect(audio.output())
 }
 if(sampler?.loaded){sampler.triggerAttackRelease(440*2**((midi-69)/12),note.duration/speed,time,strength*.56);return}
 }
 audio.play(s,i,owner,time,4,0,strength,false,strength,values(s.id,sound),note?midi:undefined)
 if(note)audio.releaseAt(owner,time+note.duration/speed)
 }}).start(0)
 const when=context.now()+.04
 const backing=track&&!visual&&mode!=="solo"?(speed===1&&!shift?new Player({context,url:track}):new GrainPlayer({context,url:track,grainSize:.105,overlap:.045,playbackRate:speed,detune:shift*100})):undefined
 if(backing){
 backing.volume.value=mode==="both"?-6:-2
 backing.connect(audio.output())
 backing.start(when,offset*(backing instanceof GrainPlayer?1/speed:1),(end-offset)/speed)
 }
 transport.start(when)
 return {position:()=>Math.min(end,offset+Math.max(0,ac.currentTime-when)*speed),stop:()=>{
 if(!alive)return
 alive=false;transport.stop(ac.currentTime);part.dispose();backing?.dispose();sampler?.dispose();audio.stopLayers()
 }}
}
