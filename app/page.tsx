"use client"
import {useEffect,useRef,useState, type FormEvent} from 'react'
import {mount} from './stage'
import {GarageMark,QuickStrip,Workshop} from './workshop'
const slides=[
 [["Dirty car?","Good."],"","arrival"],
 [["Scroll.","It gets","clean."],"Hand washed, down to the last speck of road grime.","washing"],
 [["We find","every swirl."],"Under our lights, nothing hides.","paint"],
 [["Water rolls","right off."],"A ceramic coating makes water bead and roll away.","ceramic"],
 [["Engine &","Performance"],"","engine"],
 [["Pick it up.","Look twice."],"Tell us about your car for a tailored quote.","finish"]
] as const
const services=[
 ["Wash & clay","A hand wash, clay bar and rinse.","wash"],
 ["Paint correction","Machine polishing to remove swirls.","detail"],
 ["Ceramic coating","Polish, then a protective coating.","coating"],
 ["The full detail","Inside, outside and protection.","sunset"]
]
const conditions=['Like new','A few swirls','Rough']
const questions=[
 ["Which service should I choose?","Choose wash & clay for everyday grime, paint correction for fine swirls, or ceramic coating for a polished finish with added protection."],
 ["What does clay do?","After washing, we use detailing clay to lift stubborn particles that leave the paint feeling rough."],
 ["Will polishing remove every scratch?","Polishing can remove shallow swirl marks. A deep scratch that catches your fingernail may need a paint repair."],
 ["How do I look after a ceramic coating?","Use a gentle car shampoo and clean wash mitt. Dry with a soft microfibre towel and avoid abrasive brushes."],
 ["Does a quote reserve a slot?","You can suggest a drop-off day with your request. Your appointment is confirmed once you’ve agreed a time and price with the studio."]
]
function Modal({faq,onClose,onQuote}:{faq:boolean;onClose:()=>void;onQuote:()=>void}){
 const ref=useRef<HTMLDialogElement>(null),head=useRef<HTMLHeadingElement>(null)
 const [step,set]=useState(0),[choice,choose]=useState(-1),[vehicle,car]=useState(""),[condition,setCondition]=useState(1)
 const [name,who]=useState(""),[phone,num]=useState(""),[day,pick]=useState("Flexible"),[notes,note]=useState("")
 const [busy,wait]=useState(false),[error,fail]=useState(""),[id]=useState(()=>crypto.randomUUID())
 const image=services[choice]??["Get a quote","Tell us about your car for a tailored quote.","wash"]
 useEffect(()=>{
   const d=ref.current!,root=document.documentElement,pos=window.scrollY
   root.style.overflow='hidden';d.showModal()
   return ()=>{d.close();root.style.overflow='';window.scrollTo(0,pos)}
 },[])
 useEffect(()=>{if(step)head.current?.focus({preventScroll:true});if(ref.current)ref.current.scrollTop=0},[step])
 const next=(s:number)=>{fail("");set(s)}
 async function send(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  if(step===1){if(!vehicle.trim()){fail("Add your car’s year, make and model.");return}next(2);return}
  if(step!==2||busy)return
  if(!name.trim()||phone.replace(/\D/g,"").length<7||!/^[+\d ().-]+$/.test(phone)){fail("Enter your name and a valid mobile number.");return}
  wait(true);fail("")
  try{
   const data={reference:id,service:image[0],vehicle,condition:conditions[condition],name,phone,preferredDay:day,notes}
   const res=await fetch("/api/quotes",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)})
   const result=await res.json() as {reference?:string;error?:string}
   if(res.ok&&result.reference===id)next(3)
   else fail(result.error||"Please check your details and try again.")
  }catch{fail("We couldn’t save your request. Please try again.")}
  finally{wait(false)}
 }
 return <dialog ref={ref} aria-label={faq?"Frequently asked questions":"Get a quote"} onCancel={onClose} onClick={e=>{if(e.target===ref.current)onClose()}}>
  <div className="shell">
   <button className="close" aria-label="Close" onClick={onClose}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M4 4L16 16M4 16L16 4"/></svg></button>
   {faq?<div className="faq"><h2>Frequently asked questions</h2>{questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}<button className="pill" onClick={onQuote}>Get a quote</button></div>:<>
    <aside><img key={image[2]} className={image[2]} alt="" src={'/media/'+image[2]+'.webp'}/><div><h2>{image[0]}</h2><p>{image[1]}</p></div></aside>
    <div className="panel">
     {step===3?<div className="done">
       <svg width="60" height="60" viewBox="0 0 60 60" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="30" cy="30" r="27"/><path d="M18 30l8 8 16-17"/></svg>
       <h2 tabIndex={-1} ref={head}>Thanks, {name.trim().split(/\s/)[0]}.</h2><p>Your quote request for the {vehicle} has been received.</p>
       <small>Reference {id.slice(0,8).toUpperCase()}</small><button className="pill" onClick={onClose}>Done</button>
     </div>:<>
       <h2>Get a quote</h2>
       <div className="steps">{['Service','Your car','Contact'].map((v,i)=><button type="button" key={v} disabled={i>step||busy} aria-current={step===i?'step':undefined} onClick={()=>next(i)}>{v}</button>)}</div>
       <form onSubmit={send} key={step}>
         <h3 ref={head} tabIndex={-1}>{["What does it need?","Tell us about the car.","How can we reach you?"][step]}</h3>
         {step===0&&<div className="services">{services.map(([name,desc,key],i)=><button type="button" key={key} className={choice===i?"picked":""} onClick={()=>{choose(i);next(1)}}><img src={'/media/'+key+'.webp'} alt=""/><span><b>{name}</b><small>{desc}</small></span></button>)}</div>}
         {step===1&&<>
           <label>Year, make and model<input name="car" required maxLength={100} placeholder="e.g. 2024 Rolls-Royce Spectre" value={vehicle} onChange={e=>car(e.target.value)}/></label>
           <div className="condition">How does the paint look?
             <input aria-label="Paint condition" aria-valuetext={conditions[condition]} value={condition} onChange={e=>setCondition(Number(e.target.value))} type="range" min="0" max="2" step="1"/>
             <div>{conditions.map((v,i)=><button type="button" aria-pressed={condition===i} key={v} onClick={()=>setCondition(i)}>{v}</button>)}</div>
           </div>
         </>}
         {step===2&&<>
           <div className="contact"><label>Name<input name="name" autoComplete="name" required maxLength={70} value={name} onChange={e=>who(e.target.value)}/></label>
           <label>Mobile<input type="tel" name="phone" autoComplete="tel" required maxLength={26} value={phone} onChange={e=>num(e.target.value)}/></label></div>
           <fieldset><legend>Best day to drop it off</legend><div className="days">{["Mon","Tue","Wed","Thu","Fri","Sat"].map(v=><button type="button" key={v} aria-pressed={day===v} onClick={()=>pick(day===v?'Flexible':v)}>{v}</button>)}</div></fieldset>
           <details className="extras"><summary>Anything else we should know? <small>Optional</small></summary><textarea aria-label="Notes" maxLength={500} placeholder="Tell us about any marks or areas to check." value={notes} onChange={e=>note(e.target.value)} /></details>
         </>}
         {error&&<p role="alert">{error}</p>}
         {step>0&&<div className="actions"><button type="button" disabled={busy} onClick={()=>next(step-1)}>Back</button><button type="submit" className="pill" disabled={busy}>{step===1?"Next":busy?"Sending…":"Send quote request"}</button></div>}
       </form>
     </>}
    </div>
   </>}
  </div>
 </dialog>
}

export default function Page(){
 const ref=useRef<HTMLElement>(null),jump=useRef<(p:number)=>void>(()=>{})
 const [menu,toggle]=useState(false),[popup,open]=useState('')
 const show=(v:string)=>{toggle(false);open(v)}
 const quote=()=>show('quote')
 const go=(p:number)=>{toggle(false);jump.current(p)}
 useEffect(()=>{
  const root=ref.current!,r=mount(root)
  jump.current=r.to
  function key(e:KeyboardEvent){
   if(e.key==='Escape')toggle(false)
  }
  window.addEventListener('keydown',key)
  return ()=>{r.dispose();window.removeEventListener('keydown',key)}
 },[])
 return <>
  <main>
   <section ref={ref} className="reel" id="film" aria-label="Scroll through the detailing process">
   <div className="stage-shell">
   <div className="screen">
    <div className="poster" aria-hidden="true"/>
    <canvas className="film" role="img" aria-label="Scroll to see the lights come on, the wash, the paint correction and the water beading on a black Rolls-Royce Spectre."/>
    <div className="film-interface"><div className="progress" aria-hidden="true"><div/></div>
    {slides.map(([lines,note,pos],i)=><section key={pos} className={'copy '+pos} aria-hidden={i!==0}>
      <h1>{lines.map((l,j)=>{const k=j===lines.length-1?l.lastIndexOf(' ')+1:l.length;return <span key={l} className="line"><span className="rise">{l.slice(0,k)}<em>{l.slice(k)}</em></span></span>})}</h1>
      {note&&<p>{note}</p>}
      {pos==='finish'&&<button className="pill" onClick={quote}>Get a quote</button>}
    </section>)}
    <div className="cue" aria-hidden="true"><span><i/></span>Scroll to begin</div>
    {menu&&<button className="shield" aria-label="Close menu" onClick={()=>toggle(false)}/>}
    <nav aria-label="Detailing">
      <button className="brand" aria-label="Gangus Garage home" onClick={()=>go(0)}>
       <GarageMark/>
      </button>
      <div className={'links '+(menu?'expanded':'')}>{['Wash','Paint correction','Ceramic'].map((t,i)=><button className="chapter" key={t} onClick={()=>go([102,218,276][i])}>{t}</button>)}<a className="work-nav-link" href="#work" onClick={()=>toggle(false)}>The work</a><button onClick={()=>show('faq')}>FAQ</button></div>
      <button className="pill" onClick={quote}>Get a quote</button>
      <button className="menu" aria-label="Menu" aria-expanded={menu} onClick={()=>toggle(!menu)}><span/><span/></button>
    </nav></div>
   </div>
   <QuickStrip placement="mobile"/>
   </div>
   </section>
   <Workshop quote={quote}/>
  </main>
  {popup&&<Modal key={popup} faq={popup==='faq'} onClose={()=>show('')} onQuote={quote}/>}
 </>
}
