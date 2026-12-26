import {z} from "zod"
export const presets=['Grand Piano','Upright','Felt','Electric Piano','Bright Pop','Synth Piano','Piano + Strings']
export const colors:Record<string,string[]>={
 piano:presets, electricpiano:['Electric Piano','Bright Pop','Synth Piano'], harmonium:['Single reed','Double reed','Octave coupler'],organ:['Chapel','Bright pipes','Rotary'], pad:['Warm','Glass','Air'],
 tabla:['Concert','Damped','Bright'],damru:['Wood','Deep','Tight'],dholak:['Open','Muted','Festival'],mridangam:['Concert','Damped','Bright'],dhol:['Festival','Deep','Tight'],cajon:['Snare','Wood','Deep'],kit:['Studio','Room','Damped'],manjira:['Brass','Muted','Bright'],bongos:['Open','Muted','Tight'],congas:['Open','Muted','Deep'],tambourine:['Bright','Muted','Room'],shaker:['Wood','Soft','Metal'],
 guitar:['Finger','Pick','Palm mute'],electric:['Clean','Drive','Chorus'],bass:['Finger','Pick','Slap'],sitar:['Jawari','Soft','Bright'],tanpura:['Sa Pa Sa','Sa Ma Sa'],violin:['Legato','Staccato','Vibrato'],bansuri:['Bamboo','Breathy','Pure'],flute:['Concert','Breathy','Pure'],shehnai:['Reed','Soft','Bright'],
 harp:['Concert','Muted','Bright'],santoor:['Shimmer','Muted','Bright'],xylophone:['Medium','Soft','Hard'],marimba:['Rosewood','Soft','Hard'],kalimba:['Tines','Soft','Hard']}
export const defaultsForSound={voice:0,transpose:0,reference:440,tone:65,decay:100,room:'Off',delay:0,chorus:0,soft:false,blend:35,velocity:'Fixed',mode:'Single note',chord:'Major',direction:'Up',bpm:100,meter:4,method:'Classic',span:1,labels:'Western',scale:'Major',tonic:0,hold:false,damper:60,roll:false,speed:5,expression:40,split:'Bass',capo:0,strum:28,tuning:0,drone:false}
export type Sound=typeof defaultsForSound
const range=(a=0,b=100)=>z.number().int().min(a).max(b)
export const soundSchema=z.object({
voice:range(0,6),transpose:range(-12,12),reference:z.union([z.literal(432),z.literal(440)]),tone:range(),decay:range(25,220),room:z.enum(["Off","Room","Hall","Plate"]),delay:range(),chorus:range(),soft:z.boolean(),blend:range(),
velocity:z.enum(["Fixed","Touch height","MIDI"]),mode:z.enum(["Single note","Smart chord","Arpeggiator","Scale guide","Scale lock","Split"]),chord:z.enum(["Major","Minor","7th","Sus4"]),direction:z.enum(["Up","Down","Up-down","Random"]),bpm:range(40,200),meter:range(2,8),method:z.enum(["Classic","Dual row","Chord pads"]),span:z.union([range(1,4),z.literal(8)]),labels:z.enum(["Western","Sargam","Shortcuts","Off"]),scale:z.enum(["Major","Minor","Pentatonic","Bhairav","Yaman"]),tonic:range(0,11),hold:z.boolean(),damper:range(),roll:z.boolean(),speed:range(2,12),expression:range(),split:z.enum(["Bass","Pad"]),capo:range(0,12),strum:range(0,90),tuning:range(-50,50),drone:z.boolean()
})
export function values(id:string,saved?:Partial<Sound>):Sound{return {...defaultsForSound,span:["piano","electricpiano","organ","pad","harmonium"].includes(id)?3:1,roll:['damru','shaker','tambourine'].includes(id),...saved}}
export const triads:Record<string,number[]>={Major:[0,4,7],Minor:[0,3,7],'7th':[0,4,7,10],Sus4:[0,5,7]}
export const scales:Record<string,number[]>={Major:[0,2,4,5,7,9,11],Minor:[0,2,3,5,7,8,10],Pentatonic:[0,2,4,7,9],Bhairav:[0,1,4,5,7,8,11],Yaman:[0,2,4,6,7,9,11]}
export const pitchNames='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
export function inScale(n:number,c:Sound){return scales[c.scale].includes((n+12-c.tonic)%12)}
export function guitarVoicing(root:number,quality:string){
const open:Record<string,string>={'C Major':'x32010','G Major':'320003','D Major':'xx0232','A Major':'x02220','E Major':'022100','A Minor':'x02210','D Minor':'xx0231','E Minor':'022000','G 7th':'320001','C 7th':'x32310','A 7th':'x02020','E 7th':'020100','D 7th':'xx0212','D Sus4':'xx0233','A Sus4':'x02230'}
const key=pitchNames[root]+' '+quality
if(open[key])return [...open[key]].map(x=>x==='x'?-1:+x)
const fret=(root-4+12)%12
const shape:Record<string,number[]>={Major:[0,2,2,1,0,0],Minor:[0,2,2,0,0,0],'7th':[0,2,0,1,0,0],Sus4:[0,2,2,2,0,0]}
return shape[quality].map(n=>n+fret)}
export function keyboardKey(e:KeyboardEvent){
const code=e.code||e.key.toUpperCase()
return code.replace(/^(Key|Digit|Numpad)(?=[A-Z0-9]$)/,'').replace('Semicolon',';').replace('NumpadEnter','Enter')
}
export function keyIndex(code:string,keys:string[],pitched:boolean){
const direct=keys.indexOf(code)
if(direct>=0||!/^\d$/.test(code))return direct
const slot=(Number(code)+9)%10
return (pitched?[0,2,4,5,7,9,11,12,1,3][slot]:slot)<keys.length?(pitched?[0,2,4,5,7,9,11,12,1,3][slot]:slot):-1
}
