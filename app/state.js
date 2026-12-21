import {useState,useRef,useEffect} from 'react'
export const empty=()=>({done:Array.from({length:6},(_,i)=>'00.'+(i<3?'1':'2')+'.'+(i%3+1)),notes:{},marked:[],decisions:{},flags:{},extra:[],results:{}})
const code=/^[a-zA-Z0-9._/-]{1,90}$/
export const maxBookmarks=500
export class BackupError extends Error {}
function checkLimits(data){
 if(data.done?.length>1200)throw new BackupError('This would exceed 1,200 completed tasks. No changes were made.')
 if(data.marked?.length>maxBookmarks)throw new BackupError('This would exceed 500 bookmarks. Remove some before importing.')
 if(data.extra?.length>300)throw new BackupError('This would exceed 300 personal tasks. No changes were made.')
 if(data.extra?.some(t=>typeof t?.t!=='string'||!t.t.trim()||t.t.length>500))
   throw new BackupError('Personal task titles must contain 1 to 500 characters.')
 if(Object.values(data.decisions||{}).some(v=>typeof v!=='string'||v.length>500))
   throw new BackupError('A file setting is invalid or exceeds 500 characters.')
 if(Object.values(data.notes||{}).some(v=>typeof v!=='string'||v.length>24000))
   throw new BackupError('A note would exceed 24,000 characters. Shorten it before importing.')
}
function clean(d){
 if(!Array.isArray(d?.done)||!d.notes||typeof d.notes!=='object')throw Error('No progress found')
 const res=empty()
 for(const prop of ['done','marked'])res[prop]=[...new Set((d[prop]||[]).filter(x=>typeof x==='string'&&code.test(x)))]
 for(const prop of ['notes','decisions','flags','results']){
   res[prop]=Object.fromEntries(Object.entries(d[prop]||{}).filter(([key,v])=>code.test(key)&&typeof v==='string'&&key!=='__proto__'&&key!=='constructor'&&v.length<=24000&&(!(prop==='flags')||['active','blocked'].includes(v))&&(prop!=='results'||['pass','fail'].includes(v))))
 }
 res.extra=(d.extra||[]).filter(i=>i&&/^x\d+$/.test(i.id)&&/^[01]\d$/.test(i.phase)&&typeof i.t==='string'&&i.t.length<=500).map(({id,phase,t})=>({id,phase,t}))
 return res
}
export function decode(raw){
 const legacy=raw.match(/<script id="initial" type="application\/json">([\s\S]+?)<\/script>/i)
 const parsed=JSON.parse(legacy?legacy[1]:raw)
 if(legacy&&parsed.done===null)throw Error('Use Save copy inside the old plan to include progress, then import that saved HTML file.')
 const data=parsed.data||parsed
 checkLimits(data)
 return clean(data)
}
export function mergeProgress(s,incoming){
 const notes={...s.notes}
 Object.entries(incoming.notes).forEach(([k,v])=>{
   if(!notes[k])notes[k]=v
   else if(!notes[k].includes(v))notes[k]+='\n\nImported note\n'+v
 })
 const done=[...new Set([...s.done,...incoming.done])]
 const flags={...incoming.flags,...s.flags}
 done.forEach(k=>delete flags[k])
 // A missing parent or trash flag on an existing item means root or restored.
 // An old snapshot must not override that deliberate state.
 const decisions={...incoming.decisions,...s.decisions}
 for(const id of Object.keys(s.decisions)){
   if(!/^(note|folder)-\d+$/.test(id))continue
   for(const prefix of ['parent-','trash-']){
     if(!(prefix+id in s.decisions))delete decisions[prefix+id]
   }
 }
 const value={done,notes,flags,decisions,marked:[...new Set([...s.marked,...incoming.marked])],
   extra:[...s.extra,...incoming.extra.filter(t=>!s.extra.some(u=>u.id===t.id))],results:{...incoming.results,...s.results}}
 checkLimits(value)
 if(JSON.stringify(value).length>590000)throw new BackupError('The merged workspace is too large. Export and shorten notes first.')
 return value
}
export function useWorkspace(offline){
 const [s,S]=useState(empty),[status,stage]=useState('Loading')
 const [start,ready]=useState(false),pending=useRef(null),ver=useRef(0),busy=useRef(false),stop=useRef(false),changed=useRef(0)
 const local='bp.brain.workspace.2'
 const save=async()=>{
   if(!pending.current||busy.current||stop.current)return
   busy.current=true
   stage('Saving')
   const value=pending.current
   try{
    if(offline){localStorage.setItem(local,JSON.stringify(value))}
    else{
     const body=JSON.stringify({data:value,revision:ver.current})
     if(body.length>600000){stage('Storage full');return}
     const res=await fetch('/api/progress',{method:'PUT',headers:{'Content-Type':'application/json','X-Brain-Request':'save'},body})
     if(res.status===413){stage('Storage full');return}
     if(res.status===409){stop.current=true;stage('Conflict');return}
     if(!res.ok)throw Error()
     ver.current=(await res.json()).revision
    }
    if(pending.current===value)pending.current=null
    stage(offline?'Local':'Saved')
   }catch(err){stage(err?.name==='QuotaExceededError'?'Storage full':'Unsaved')}
   finally{
     busy.current=false
     // An edit may have arrived while the previous request was in flight.
     if(pending.current&&pending.current!==value&&!stop.current)save()
   }
 }
 useEffect(()=>{
  let ignore=false
  async function init(){
    try{
      let val
      if(offline){
       let v=localStorage.getItem(local)||localStorage.getItem('bp-plan-20261218-v1')
       if(v)val=clean(JSON.parse(v))
      }else{
       let r=await fetch('/api/progress',{cache:'no-store'})
       if(!r.ok)throw Error()
       const x=await r.json()
       if(ignore)return
       ver.current=x.revision
       if(x.data)val=clean(x.data)
      }
      if(ignore)return
      if(val)S(val)
      stage(offline?'Local':'Saved')
    }catch{if(!ignore){stage('Unavailable');stop.current=true}}
    if(!ignore)ready(true)
  }
  init()
  const reconcile=async()=>{
    if(ignore||busy.current||stop.current||pending.current||document.hidden)return
    try{
      if(offline){
        const saved=localStorage.getItem(local)
        if(saved)S(clean(JSON.parse(saved)))
        return
      }
      const response=await fetch('/api/progress',{cache:'no-store'})
      if(!response.ok)return
      const fresh=await response.json()
      if(ignore||busy.current||pending.current||stop.current||fresh.revision<=ver.current||!fresh.data)return
      const value=clean(fresh.data)
      ver.current=fresh.revision; S(value);stage('Saved')
    }catch{}
  }
  window.addEventListener('focus',reconcile)
  const guard=e=>{if(pending.current){e.preventDefault();e.returnValue=''}}
  const hide=()=>{if(document.visibilityState==='hidden')save()}
  window.addEventListener('beforeunload',guard)
  document.addEventListener('visibilitychange',hide)
  return ()=>{ignore=true;window.removeEventListener('focus',reconcile);window.removeEventListener('beforeunload',guard);document.removeEventListener('visibilitychange',hide)}
 },[])
 function update(patch){
  if(!start)return
  const v={...s,...patch}
  S(v);pending.current=v
  if(!stop.current){stage('Saving');clearTimeout(changed.current);if(offline)save();else changed.current=setTimeout(save,400)}
 }
 return {s,update,status,start,save}
}

