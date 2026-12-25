import type {Sound} from './parameters'
type Nodes=(OscillatorNode|AudioBufferSourceNode)[]
let noise:AudioBuffer|undefined
function excite(ctx:AudioContext,g:GainNode,nodes:Nodes,t:number,frequency:number,amount:number,length:number){
 if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}
 const n=ctx.createBufferSource(),eq=ctx.createBiquadFilter(),gain=ctx.createGain()
 n.buffer=noise;eq.type='bandpass';eq.frequency.value=frequency;eq.Q.value=.7
 gain.gain.setValueAtTime(amount,t);gain.gain.exponentialRampToValueAtTime(.0001,t+length)
 n.connect(eq).connect(gain).connect(g);nodes.push(n)
}
export function modelVoice(ctx:AudioContext,g:GainNode,nodes:Nodes,t:number,f:number,duration:number,id:string,i:number,voice:string,c:Sound,drum:boolean,held:boolean){
const shimmery=['sitar','tanpura','santoor'].includes(id),pluck=['guitar','electric','bass','harp','kalimba'].includes(id)||shimmery
const metal=(id==='kit'&&i>=5)||id==='manjira'||id==='tambourine'
const tine=voice==="Electric Piano",bamboo=["flute","bansuri"].includes(id),reed=id==="harmonium"||id==="shehnai"
const partials=metal?[1,1.421,1.87,2.43,3.57,4.88,6.13,8.08]:drum?[1,1.62,2.09,2.75,3.5,4.6]:bamboo?[1,2,3]:tine?[1,2,3.98,5.2,8.12]:id==="xylophone"?[1,3,6.2]:id==='marimba'?[1,4,9.6]:id==="organ"?[.5,1,1.5,2,3,4,6,8]:Array.from({length:pluck?14:8},(_,k)=>k+1)
 const motion=id==="violin"||voice==="Rotary"||tine||id==="pad"||id==="shehnai"
 const lfo=motion?ctx.createOscillator():null
 if(lfo)lfo.frequency.value=id==="violin"?5.6:voice==="Rotary"?6.6:tine?4.6:1.4
 const body=id==="violin"||pluck?ctx.createBiquadFilter():null
 if(body){body.type="peaking";body.frequency.value=id==="bass"?110:id==="violin"?490:210;body.gain.value=4;body.connect(g)}
 const attack=voice==="Pick"||voice==="Slap"||voice==="Hard"?1.6:voice==="Soft"||voice==="Palm mute"?.6:1
 partials.forEach((ratio,k)=>{
 if(f*ratio>=ctx.sampleRate*.48)return
 const osc=ctx.createOscillator(),level=ctx.createGain()
 const hz=f*ratio*(1+(pluck?.000035:0)*k*k)
 osc.frequency.value=hz
 if(drum){osc.frequency.setValueAtTime(hz*(metal?1.01:i===0?1.65:1.15),t);osc.frequency.exponentialRampToValueAtTime(hz,t+(i===0?.047:.014))}
 if(id==="pad"&&k<2||shimmery&&k===0||id==="electric"&&k===0||id==="shehnai"&&k===0)osc.type="triangle"
 const power=bamboo?2.8:reed?.94:metal?.73:shimmery?1:pluck?1.23:1.54
 const amp=(k?attack:1)*Math.pow(k+1,-power)*(reed&&k%2===1?.56:1)
 level.gain.setValueAtTime(amp,t)
 if(k&&(!held||id==="piano"||tine))level.gain.setTargetAtTime(.0001,t,tine?.065:duration/(3+k*1.8))
 if(lfo){const depth=ctx.createGain()
 if(tine||voice==="Rotary"){depth.gain.value=amp*c.expression*.005;lfo.connect(depth).connect(level.gain)}
 else {depth.gain.value=c.expression*(id==="violin"?.41:.19);lfo.connect(depth).connect(osc.detune)}}
 osc.connect(level).connect(body??g);nodes.push(osc)
 })
 if(lfo)nodes.push(lfo)
 if(['Double reed','Octave coupler','Bright Pop'].includes(voice)||id==='pad'||shimmery||voice==='Piano + Strings'){
 const second=ctx.createOscillator(),gain=ctx.createGain()
 second.frequency.value=f*(voice==="Octave coupler"?2:shimmery?2.008:1.004)
 second.type=shimmery?"sawtooth":"triangle"
 gain.gain.value=shimmery?c.expression*.002:voice==="Piano + Strings"?c.blend*.006:.33
 second.connect(gain).connect(g);nodes.push(second)
 }
 if(drum||pluck||bamboo||id==="piano"||id==="violin"||reed)
 excite(ctx,g,nodes,t,drum?i===0?850:3100:pluck?2050:4100,metal?1.3:drum?.72:pluck?.39*attack:bamboo?c.expression*.005:.11,drum?metal?.65:.12:bamboo?.27:.047)
}
