import {env} from "cloudflare:workers"
import {getChatGPTUser} from "../../chatgpt-auth"
import {z} from "zod"

export const dynamic="force-dynamic"
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}})
const name=z.string().max(90).regex(/^[a-zA-Z0-9._/-]+$/)
const payload=z.object({
  revision:z.number().int().nonnegative(),
  data:z.object({
    done:z.array(name).max(1200),
    notes:z.record(name,z.string().max(24000)),
    marked:z.array(name).max(500),
    decisions:z.record(name,z.string().max(500)),
    extra:z.array(z.object({id:name,phase:z.string().regex(/^\d\d$/),t:z.string().min(1).max(500)})).max(300),
    flags:z.record(name,z.enum(["blocked","active"])),
    results:z.record(name,z.enum(["pass","fail"])),
  }).strict()
})
export async function GET(){
  const user=await getChatGPTUser()
  if(!user||!env.DB)return json({error:"Sign-in required"},401)
  const row=await env.DB.prepare("SELECT snapshot, revision, changed FROM workspaces WHERE owner=?").bind(user.userId).first<{snapshot:string,revision:number,changed:number}>()
  return json(row?{data:JSON.parse(row.snapshot),revision:row.revision,changed:row.changed}:{data:null,revision:0})
}
export async function PUT(req:Request){
  const user=await getChatGPTUser()
  if(!user||!env.DB)return json({error:"Sign-in required"},401)
  if(req.headers.get('Sec-Fetch-Site')==='cross-site'||req.headers.get("X-Brain-Request")!=="save"||!req.headers.get('content-type')?.includes("application/json"))return json({error:"Request rejected"},403)
  const raw=await req.text()
  if(raw.length>600000)return json({error:"Size limit reached"},413)
  let body:unknown
  try{body=JSON.parse(raw)}catch{return json({error:"Invalid request"},400)}
  const input=payload.safeParse(body)
  if(!input.success)return json({error:"Invalid workspace"},400)
  const {data,revision}=input.data
  const changed=Date.now(), snapshot=JSON.stringify(data)
  const result=revision===0
   ?await env.DB.prepare("INSERT OR IGNORE INTO workspaces(owner,revision,snapshot,changed) VALUES(?,1,?,?)").bind(user.userId,snapshot,changed).run()
   :await env.DB.prepare("UPDATE workspaces SET snapshot=?, revision=revision+1, changed=? WHERE owner=? AND revision=?").bind(snapshot,changed,user.userId,revision).run()
  if(result.meta.changes!==1)return json({error:"A newer version exists"},409)
  return json({revision:revision+1,changed})
}
