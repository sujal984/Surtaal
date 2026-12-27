import {type Sound,values,colors} from './parameters'
import {mix,resetMixer} from './mixer'
import {sample} from './bank'
import {modelVoice} from './timbre'
import type { Spec } from "../instruments/registry";
type Voice = {
  owner: string;
  id: string;
  i: number;
  g: GainNode;
  nodes: (AudioBufferSourceNode | OscillatorNode)[];
  held: boolean;
  tail: boolean;damper:number;
};
const drums: Record<string, number[][]> = {
  shaker:[[387,.18],[560,.17],[854,.18]],tambourine:[[830,.44],[950,.54],[1120,.42]],mridangam:[[93,1.08],[140,.17],[257,.75],[412,.22]],dhol:[[70,1.1],[98,.17],[208,.54],[420,.27]],congas:[[131,.62],[188,.19],[234,.55],[400,.18]],
  bongos: [
    [173, 0.43],
    [291, 0.11],
    [255, 0.39],
    [366, 0.096],
  ],
  manjira: [
    [960, 1.7],
    [1180, 1.25],
    [815, 0.095],
  ],
  tabla: [
    [102, 1.2],
    [149, 0.09],
    [0],
    [0],
    [515, 0.16],
    [340, 0.13],
    [403, 0.62],
    [290, 1.1],
    [255, 1.45],
    [200, 0.09],
  ],
  damru: [
    [238, 0.32],
    [328, 0.18],
    [385, 0.29],
  ],
  dholak: [
    [90, 0.9],
    [117, 0.12],
    [216, 0.65],
    [340, 0.19],
    [160, 0.06],
  ],
  kit: [
    [56, 0.45],
    [181, 0.32],
    [483, 0.1],
    [140, 0.45],
    [105, 0.55],
    [820, 0.085],
    [688, 0.73],
    [444, 1.8],
    [570, 2.2],
  ],
  cajon: [
    [274, 0.14],
    [87, 0.58],
    [351, 0.19],
    [155, 0.08],
  ],
};
export const samples = new Map<string, AudioBuffer>();
let ctx: AudioContext, master: GainNode, limiter: DynamicsCompressorNode;
const voices = new Set<Voice>();
export function expression(id: string, value: number) {
  voices.forEach((v) => {
    if (v.id === id)
      v.g.gain.setTargetAtTime(value * 0.18, ctx.currentTime, 0.025);
  });
}
export function silence(id: string, indices: number[]) {
  voices.forEach((v) => {
    if (v.id === id && indices.includes(v.i)) end(v);
  });
}
let pellet: AudioBuffer | undefined;
let loading: Promise<void> | undefined;
export function loadDamru() {
  if (!loading)
    loading = fetch("/damru-hit.wav")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.arrayBuffer();
      })
      .then((bytes) => context().decodeAudioData(bytes))
      .then((data) => {
        pellet = data;
      })
      .catch(() => {
        loading = undefined;
      });
  return loading;
}
export function deactivate() {
  if (ctx && ctx.state !== "closed") {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
    void ctx.suspend().catch(() => {});
  }
}
export function context() {
  if (!ctx || ctx.state === "closed") {
    ctx = new AudioContext({ latencyHint: "interactive" });
    master = ctx.createGain();
    const limit = limiter = ctx.createDynamicsCompressor();
    limit.threshold.value = -10;
    master.connect(limit).connect(ctx.destination);
  }
  return ctx;
}
export function mixOutput(){context();return limiter}
export function output(){context();return master}
let recorder: MediaStreamAudioDestinationNode | undefined;
let recordingId = "";
export function captureLive(id: string) {
  recordingId = id;
  if (typeof MediaRecorder === "undefined") return null;
  const destination = context().createMediaStreamDestination();
  const clip = new MediaRecorder(destination.stream);
  const chunks: Blob[] = [];
  clip.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  clip.start(500);
  recorder = destination;
  return () =>
    new Promise<Blob>((resolve) => {
      recorder = undefined;
      clip.onstop = () => {
        destination.stream.getTracks().forEach((t) => t.stop());
        resolve(new Blob(chunks, { type: clip.mimeType }));
      };
      clip.stop();
    });
}
export function volume(level: number) {
  if (master) master.gain.setTargetAtTime(level, ctx.currentTime, 0.01);
}
export async function assign(key: string, file: File) {
  if (file.size > 6e6) throw Error();
  const data = await context().decodeAudioData(await file.arrayBuffer());
  if (data.duration > 15 || data.numberOfChannels > 2) throw Error();
  let bytes = 0;
  samples.forEach((v, k) => {
    if (k !== key) bytes += v.length * v.numberOfChannels * 4;
  });
  if (bytes + data.length * data.numberOfChannels * 4 > 64e6) throw Error();
  samples.set(key, data);
}
function end(v: Voice,tail=.012) {
  const t = ctx.currentTime;
  v.g.gain.cancelScheduledValues(t);
  v.g.gain.setTargetAtTime(0.0001, t, tail);
  v.nodes.forEach((n) => n.stop(t + tail*5));
  voices.delete(v);
}
export function stopOwner(owner:string){
  voices.forEach(v=>{if(v.owner===owner)end(v)});
}
export function stopLayers() {
  voices.forEach((v) => {
    if (v.owner.startsWith("layer-")) end(v);
  });
}
export function stop(id?: string) {resetMixer(id);
  voices.forEach((v) => {
    if (!id || v.id === id) end(v);
  });
}
export function release(owner: string, sustain = false) {
  voices.forEach((v) => {
    if (v.owner === owner && v.held) {
      if (sustain) v.tail = true;
      else end(v,.006+v.damper*.00055);
    }
  });
}
export function releaseAt(owner:string,t:number){
 voices.forEach(v=>{
 if(v.owner!==owner||!v.held)return
 const tail=.006+v.damper*.00055
 v.g.gain.setTargetAtTime(.0001,t,tail)
 for(const node of v.nodes)node.stop(t+5*tail)
 })
}
export function pedalUp() {
  voices.forEach((v) => {
    if (v.tail) {
      v.tail = false;
      end(v, 0.008 + v.damper * 0.0007);
    }
  });
}
export function bend(owner: string, cents: number) {
  voices.forEach((v) => {
    if (v.owner === owner && (v.id !== "tabla" || v.i === 0))
      v.nodes.forEach((n) =>
        n.detune.setTargetAtTime(cents, ctx.currentTime, 0.025),
      );
  });
}
const takes = new Map<string, number>();
export function play(
  s: Spec,
  i: number,
  owner: string,
  t: number,
  oct: number,
  fret: number,
  strength: number,
  pizz: boolean,
  dynamic = 1,options?:Sound,note?:number,
) {
  const { id } = s;
  
  voices.forEach((v) => {
    if (
      v.id === id &&
      (s.family==="Wind" || (id === "manjira" && i === 2) || (id === "tabla" && i === 1 && v.i === 0) ||
        (id === "kit" && i === 5 && v.i === 6) ||
        (s.kind === "frets" && i === v.i) ||
        (id === "dholak" && (i === 4 || (i % 2 === 1 && v.i === i - 1))))
    )
      end(v);
  });
  if (voices.size >= 40)
    end([...voices].find((v) => !v.held || v.tail) ?? [...voices][0]);

 const drum=drums[id]?.[i],c=options??values(id)
 const preset=colors[id]?.[c.voice]??"Concert"
 const split=s.kind==="keys"&&c.mode==="Split"&&(note??(oct+1)*12+i)<(oct+1)*12+5
 const color=split&&c.split==="Pad"?"Warm":preset
 const model=split?c.split==="Pad"?"pad":"bass":id
 const pitched=s.kind==="frets"?(id==="bass"?[28,33,38,43]:[40,45,50,55,59,64])[i]+fret+c.capo:12*(oct+1)+(i>12?i===13?19:24:i)
 const midi=(note??pitched)+c.transpose-(split?12:0)
 const freq=(drum?.[0]??0)*2**(c.transpose/12)||c.reference*2**((midi-69)/12)
 const held=s.kind==="keys"||s.family==="Wind"||id==="tanpura"||id==="violin"&&!pizz&&color!=="Staccato"
 const natural=drum?.[1]??(pizz||color==="Staccato"?.37:id==="marimba"?2.1:id==="xylophone"?.94:id==="sitar"?4.5:3.5)
 const damping=["Damped","Palm mute","Muted"].includes(color)?.29:color==="Felt"?.57:1
 const duration=natural*c.decay/100*damping
 const g=ctx.createGain()
 const v:Voice={owner,id,i,g,nodes:[],held,tail:false,damper:c.damper}
 g.connect(mix(ctx,master,id,c))
 if(recorder&&id===recordingId&&!owner.startsWith('layer-'))g.connect(recorder)
 const slot=id+"-"+i+"-"+(drum?0:midi)
 let buffer=samples.get(slot)
 if(id==="tabla"){
 const layer=slot+"-"+(dynamic<1?"soft":dynamic>1?"accent":"normal")
 const take=takes.get(layer)===1?2:1;takes.set(layer,take)
 buffer=samples.get(layer+take)??samples.get(layer+(3-take))??samples.get(slot+"-normal1")??samples.get(slot+"-normal2")
 }
 const nativePellet=id==="damru"&&!buffer&&pellet
 if(nativePellet)buffer=nativePellet
 const bank=!buffer&&!split&&!(id==="piano"&&[3,5].includes(c.voice))&&!(id==="violin"&&(pizz||color==="Staccato"))?sample(id,drum?i:midi,dynamic>1||color==="Bright Pop"||color==="Hard",!!drum):undefined
 buffer??=bank?.buffer
 const amp=strength*(.8+c.expression*.005)*(buffer?(drum ? .65 : .48):.175)
 const slow=model==="pad"?.26:!buffer&&(s.family==="Wind"||id==="violin")?.055:color==="Felt"?.017:.001
 g.gain.setValueAtTime(.0001,t)
 g.gain.linearRampToValueAtTime(amp,t+slow)
 if(!held||model==="piano"||model==="electricpiano"||split&&model==="bass"){
 const endAt=t+Math.max(slow+.02,duration*(buffer?1.2:1))
 g.gain.setTargetAtTime(.0001,t+slow,Math.max(.02,(endAt-t)/(buffer?2.7:5)))
 }
 const tune=(c.reference/440)*2**(c.tuning/1200)
 let secondHit:AudioBufferSourceNode|undefined
 if(buffer){
 const source=ctx.createBufferSource()
 source.buffer=buffer
 const colorPitch= color==="Deep"?.84:color==="Tight"?1.17:1
 source.playbackRate.value=tune*(nativePellet?i===2?1.16:.91:1)*(drum?colorPitch*2**(c.transpose/12):bank?2**((midi-bank.key)/12):1)
 if(bank&&!split&&["violin","organ","flute"].includes(id)&&buffer.duration>1.1){
 source.loop=true;source.loopStart=.38;source.loopEnd=Math.min(2.1,buffer.duration*.72)}
 if(nativePellet){
 const pan=ctx.createStereoPanner()
 pan.pan.value=i===2?.55:-.55
 source.connect(pan).connect(g)
 }else source.connect(g)
 v.nodes.push(source)
 if(nativePellet&&i===1){
 const b=ctx.createBufferSource(),pan=ctx.createStereoPanner()
 b.buffer=buffer;b.playbackRate.value=source.playbackRate.value*1.16/.91;pan.pan.value=.55
 b.connect(pan).connect(g)
 secondHit=b;v.nodes.push(b)}
 if(color==="Vibrato"||color==="Rotary"){
const lfo=ctx.createOscillator(),depth=ctx.createGain()
lfo.frequency.value=color==="Rotary"?6.6:5.6;depth.gain.value=c.expression*.35
lfo.connect(depth).connect(source.detune);v.nodes.push(lfo)}
if(color==="Bright Pop"||color==="Upright"||color==="Rotary"||id==="santoor"){
 const alt=ctx.createBufferSource(),blend=ctx.createGain()
 alt.buffer=buffer;alt.playbackRate.value=source.playbackRate.value*1.006;blend.gain.value=.29
 alt.connect(blend).connect(g);v.nodes.push(alt)}
 if(color==="Piano + Strings"){
 const pad=ctx.createGain()
 pad.gain.value=(c.blend/100)*.31
 pad.connect(g);modelVoice(ctx,pad,v.nodes,t,freq,6,"pad",i,"Warm",c,false,true)}
 }else modelVoice(ctx,g,v.nodes,t,freq*tune*440/c.reference*(drum?c.reference/440:1),duration,model,i,color,c,!!drum,held)
 if(!v.nodes.length){g.disconnect();return}
 voices.add(v)
 v.nodes[0].onended=()=>{voices.delete(v);g.disconnect();for(const n of v.nodes.slice(1))n.stop()}
 for(const node of v.nodes){
 node.start(t+(node===secondHit?Math.min(.1,.5/c.speed):0))
 if(!held)node.stop(t+Math.max(.12,duration*1.4))
 else if(model==="piano"||model==="electricpiano")node.stop(t+Math.max(4,duration*2))
 }
}
