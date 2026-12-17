import {env} from "cloudflare:workers"
declare global{ namespace Cloudflare {interface Env {DB:D1Database}}}
export async function POST(req: Request) {
  const err=(error:string,status=400)=>Response.json({error},{status})
  if (!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("sec-fetch-site")==="cross-site") return err("Please send the form from the studio page.",403)
  if (Number(req.headers.get("content-length"))>8192) return err("Please shorten your message.")
  const data=await req.json().catch(()=>null) as Record<string,unknown>|null
  if(!data || typeof data!=="object") return err("Please check the form.")
  const value=(k:string)=>{const v=data[k];return typeof v==='string'?v.trim():""}
  const [reference,service,vehicle,condition,name,phone,preferredDay,notes]=["reference","service","vehicle","condition","name","phone","preferredDay","notes"].map(value)
  if(!/^[a-f0-9-]{36}$/i.test(reference)||!['Wash & clay','Paint correction','Ceramic coating','The full detail'].includes(service)||!['Like new','A few swirls','Rough'].includes(condition)||!['Mon','Tue','Wed','Thu','Fri','Sat','Flexible'].includes(preferredDay)) return err("Please check your selections.")
  if(!vehicle || vehicle.length>100 || !name || name.length>70 || !/^[+\d ().-]{7,26}$/.test(phone)||phone.replace(/\D/g,"").length<7 || notes.length>500) return err("Please check your car and contact details.")
  try {
    await env.DB.prepare("INSERT INTO quotes (reference,service,vehicle,condition,name,phone,preferred_day,notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(reference) DO NOTHING").bind(reference,service,vehicle,condition,name,phone,preferredDay,notes).run()
    return Response.json({reference},{status:201})
  }catch{return err("We couldn’t save your request. Please try again.",503)}
}
