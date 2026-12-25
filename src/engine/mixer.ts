import {type Sound,colors} from "./parameters"
type Bus={input:GainNode,dispose:()=>void,signature:string}
const buses=new Map<string,Bus>()
export function mix(ctx:AudioContext,master:GainNode,id:string,c:Sound){
const signature=JSON.stringify([c.room,c.delay,c.chorus,c.voice,c.tone,c.soft,c.bpm])
const prev=buses.get(id)
if(prev?.signature===signature)return prev.input
prev?.dispose()
const input=ctx.createGain(),filter=ctx.createBiquadFilter(),voice=colors[id]?.[c.voice]
filter.type="lowpass"
filter.frequency.value=Math.min(19600,(c.soft||voice==="Felt"?0.3:voice==="Bright Pop"||voice==="Bright"?1.6:1)*(550+18400*(c.tone/100)**2))
input.connect(filter)
const output=ctx.createGain(),mods:OscillatorNode[]=[]
if(voice==="Drive"){
 const drive=ctx.createWaveShaper();drive.curve=Float32Array.from({length:512},(_,i)=>Math.tanh((i/255.5-1)*5)*.52);filter.connect(drive).connect(output)
}else filter.connect(output)
output.gain.value=c.soft?.48:1
output.connect(master)
const cleanup:AudioNode[]=[input,output,filter]
function send(seconds:number,amount:number,feedback:number,mod=false){
 const delay=ctx.createDelay(2),wet=ctx.createGain(),back=ctx.createGain()
 delay.delayTime.value=seconds;wet.gain.value=amount;back.gain.value=feedback
 output.connect(delay).connect(wet).connect(master)
 if(feedback)delay.connect(back).connect(delay)
 if(mod){const lfo=ctx.createOscillator(),depth=ctx.createGain();depth.gain.value=.003;lfo.frequency.value=.85;lfo.connect(depth).connect(delay.delayTime);lfo.start();mods.push(lfo)}
 cleanup.push(delay,wet,back)
}
if(c.room!=="Off"||voice==="Room"){
const gap=c.room==="Hall"?.078:c.room==="Plate"?.043:.027
for(const r of [1,1.43,1.8,2.12])send(gap*r,.085,c.room==="Hall"?.64:.42)}
if(c.delay)send(30/c.bpm,c.delay*.005,.34)
if(c.chorus||voice==="Chorus")send(.018,c.chorus*.005||.34,0,true)
const bus={input,signature,dispose:()=>{mods.forEach(m=>m.stop());cleanup.forEach(n=>n.disconnect())}}
buses.set(id,bus)
return input
}
export function resetMixer(id?:string){for(const [key,bus] of buses){if(!id||key===id){bus.dispose();buses.delete(key)}}}
