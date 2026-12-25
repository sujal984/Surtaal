type Entry={id:string,key:number,file:string,layer:number}
type Loaded=Entry&{buffer:AudioBuffer}
const pending=new Map<string,Promise<void>>(),bank=new Map<string,Loaded[]>()
let list:Promise<Entry[]>|undefined
const aliases:Record<string,string>={santoor:"harp"}
export function prepare(id:string,context:()=>AudioContext){
 const name=aliases[id]??id
 if(!list)list=fetch("/samples/index.json").then(r=>r.json()).then((items:Entry[])=>[...items,...[0,1,4,5,6,7,8,9].map(key=>({id:'tabla',key,file:'tabla-'+key+'.wav',layer:0}))])
 if(!pending.has(name)){
 const job=list.then(async items=>{
 const pack:Loaded[]=[]
 bank.set(name,pack)
 const queue=items.filter(i=>i.id===name).sort((a,b)=>Math.abs(a.key-60)-Math.abs(b.key-60))
 async function worker(){
 while(queue.length){
 const item=queue.shift()!
 try{const r=await fetch('/samples/'+encodeURIComponent(item.file));if(!r.ok)continue
 const buffer=await context().decodeAudioData(await r.arrayBuffer())
 pack.push({...item,buffer})}catch{}}
 }
 await Promise.all(Array.from({length:4},worker))
 let bytes=0
 for(const entries of bank.values())for(const e of entries)bytes+=e.buffer.length*e.buffer.numberOfChannels*4
 if(bytes>96000000)for(const [k,entries] of bank){if(k===name)continue
 for(const e of entries)bytes-=e.buffer.length*e.buffer.numberOfChannels*4
 bank.delete(k);pending.delete(k);if(bytes<=72000000)break}
 }).catch(()=>{pending.delete(name);list=undefined})
 pending.set(name,job)
 }
 return pending.get(name)!
}
export function sample(id:string,key:number,hard:boolean,drum:boolean){
const pack=bank.get(aliases[id]??id)
let best:Loaded|undefined,score=Infinity
for(const item of pack??[]){
const gap=Math.abs(item.key-key)
if(gap>(drum?0:8))continue
const cost=gap+(item.layer&&item.layer!==(hard?3:2)?1:0)
if(cost<score){score=cost;best=item}}
return best
}
export function pianoSamples(){
 return Object.fromEntries((bank.get("piano")??[]).filter(e=>e.layer===2).map(e=>[e.key,e.buffer]))
}
export function count(id:string){return bank.get(aliases[id]??id)?.length??0}
