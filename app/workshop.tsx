"use client"

import {useEffect,useRef,useState, type KeyboardEvent, type ReactNode} from 'react'

type Build={title:string; detail:string; kind:'Cars'|'Motorcycles'|'Wheels'; photos:number[]}
const builds:Build[]=[
 {title:'BMW 840Ci',detail:'Pop-up headlights · Teal coupé',kind:'Cars',photos:[31068,31069,31073,31072,31070,31071]},
 {title:'BMW E30 coupé',detail:'Red bodywork · Mesh wheels',kind:'Cars',photos:[31083,31085,31084,31086,31087]},
 {title:'BMW M4',detail:'Black paint · Split-spoke wheels',kind:'Cars',photos:[31089,31091,31090,31088]},
 {title:'Mercedes-Benz SLs',detail:'Two roadsters · Deep-dish wheels',kind:'Cars',photos:[31065,31066]},
 {title:'BMW E30 Cabriolet',detail:'Open-top classic · Red paint',kind:'Cars',photos:[31079,31080]},
 {title:'BMW roadsters',detail:'E30 Cabriolet and Z3',kind:'Cars',photos:[31081,31082]},
 {title:'Alpina & 911',detail:'Two classics, side by side',kind:'Cars',photos:[31078]},
 {title:'Custom cruisers',detail:'Twin bikes · White paint and chrome',kind:'Motorcycles',photos:[31075]},
 {title:'Mercedes wheel set',detail:'Four polished deep-dish wheels',kind:'Wheels',photos:[31067]},
]
const crewPhotos=[31076,31077]
const pic=(id:number,thumbnail=false)=>'/workshop/'+id+(thumbnail?'-sm':'')+'.webp'
const two=(n:number)=>String(n).padStart(2,'0')

export function GarageMark(){
 return <><svg viewBox="0 0 52 36" fill="none" stroke="currentColor" strokeWidth="4" aria-hidden="true"><g transform="skewX(-11)"><path d="M25 11V8L21 4H12L7 9V27L12 32H20L25 27V18H17"/><path d="M48 11V8L44 4H35L30 9V27L35 32H43L48 27V18H40"/></g></svg><span>Gangus <b>Garage</b></span></>
}

function useTrack(count:number){
 const ref=useRef<HTMLDivElement>(null)
 const [index,select]=useState(0),[canNext,nextState]=useState(true)
 function onScroll(){
  const el=ref.current
  if(!el)return
  let nearest=0,best=Infinity
  const children=Array.from(el.children) as HTMLElement[]
  children.forEach((card,i)=>{const d=Math.abs(card.offsetLeft-el.scrollLeft);if(d<best){nearest=i;best=d}})
  select(nearest);nextState(el.scrollLeft<el.scrollWidth-el.clientWidth-3)
 }
 function move(i:number,instant=false){
  const el=ref.current
  const card=el?.children[Math.max(0,Math.min(count-1,i))] as HTMLElement|undefined
  if(!el||!card)return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollTo({left:card.offsetLeft,behavior:instant||reduced?'instant':'smooth'})
 }
 function key(e:KeyboardEvent){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
  const steps:Record<string,number>={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:count-1}
  if(!(e.key in steps))return
  e.preventDefault();move(steps[e.key])
 }
 useEffect(()=>{
  const el=ref.current
  if(!el)return
  move(0,true);onScroll()
  const observer=new ResizeObserver(onScroll);observer.observe(el)
  return ()=>observer.disconnect()
 },[count])
 return {ref,index,canNext,onScroll,move,key}
}

const shortcuts=[
 {title:'Cars we’ve worked on',label:'The work',target:'#work',image:31068},
 {title:'The people in the garage',label:'The crew',target:'#crew',image:31076},
 {title:'Meet the owner',label:'The owner',target:'#owner',image:31074},
]
export function QuickStrip({placement}:{placement:'mobile'|'desktop'}){
 const t=useTrack(shortcuts.length)
 return <aside className={'quick-strip quick-'+placement} aria-label="Explore the garage">
  <div className="quick-track" ref={t.ref} onScroll={t.onScroll} onKeyDown={t.key} tabIndex={0}>
   {shortcuts.map(x=><a key={x.target} href={x.target} style={{'--preview':`url(${pic(x.image,true)})`} as React.CSSProperties}><span><small>{x.label}</small><strong>{x.title}</strong></span></a>)}
  </div>
  <div className="quick-dots" aria-label="Choose a banner">{shortcuts.map((x,i)=><button key={x.target} onClick={()=>t.move(i)} aria-label={'Show '+x.label.toLowerCase()} aria-pressed={t.index===i}><i/></button>)}</div>
 </aside>
}

function Ribbon({words,tone='coal'}:{words:string[];tone?:'coal'|'warm'}){
 const [paused,pause]=useState(false)
 return <div className={'work-ribbon '+tone+(paused?' paused':'')}>
  <div className="ribbon-mask"><div className="ribbon-track">
   {[0,1].map(i=><div key={i} className="ribbon-set" aria-hidden={i===1}>{words.map(word=><span key={word}>{word}<i aria-hidden="true"/></span>)}</div>)}
  </div></div>
  <button className="glass-control ribbon-control" aria-label={paused?'Play sliding banner':'Pause sliding banner'} onClick={()=>pause(!paused)}>{paused?'Play':'Pause'}</button>
 </div>
}

type Album={title:string;photos:number[]}
function PhotoDialog({album,close}:{album:Album;close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const [index,select]=useState(0)
 const step=(delta:number)=>select(n=>(n+delta+album.photos.length)%album.photos.length)
 const origin=useRef<number|null>(null)
 useEffect(()=>{
  const dialog=ref.current!, previous=document.activeElement as HTMLElement|null
  const root=document.documentElement, overflow=root.style.overflow
  root.style.overflow='hidden';dialog.showModal()
  return ()=>{dialog.close();root.style.overflow=overflow;previous?.focus({preventScroll:true})}
 },[])
 return <dialog ref={ref} className="work-lightbox" aria-label={album.title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}} onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();step(1)}if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}}}>
  <div className="lightbox-inner">
   <div className="lightbox-head"><h2>{album.title}</h2><button className="glass-control" onClick={close}>Close</button></div>
   <div className="lightbox-image" onTouchStart={e=>origin.current=e.touches[0]?.clientX??null} onTouchEnd={e=>{const x=origin.current;origin.current=null;if(x===null||album.photos.length<2)return;const d=(e.changedTouches[0]?.clientX??x)-x;if(Math.abs(d)>45)step(d<0?1:-1)}}>
    <img key={album.photos[index]} src={pic(album.photos[index])} alt={album.title+', photo '+(index+1)} draggable={false}/>
   </div>
   {album.photos.length>1&&<div className="album-controls"><button className="glass-control" onClick={()=>step(-1)}>Previous</button><span aria-live="polite">{two(index+1)} / {two(album.photos.length)}</span><button className="glass-control" onClick={()=>step(1)}>Next</button></div>}
  </div>
 </dialog>
}

function Track({count,label,children}:{count:number;label:string;children:ReactNode}){
 const t=useTrack(count)
 return <>
  <div className="job-track" ref={t.ref} onScroll={t.onScroll} onKeyDown={t.key} tabIndex={0} role="region" aria-label={label}>{children}</div>
  <div className="rail-controls">
   <span aria-live="polite">{two(t.index+1)} / {two(count)}</span>
   <div><button className="glass-control" onClick={()=>t.move(t.index-1)} disabled={t.index===0}>Previous</button><button className="glass-control" onClick={()=>t.move(t.index+1)} disabled={!t.canNext}>Next</button></div>
  </div>
 </>
}

export function Workshop({quote}:{quote:()=>void}){
 const [filter,choose]=useState<'All work'|Build['kind']>('All work')
 const [album,view]=useState<Album|null>(null)
 const list=filter==='All work'?builds:builds.filter(x=>x.kind===filter)
 return <div className="workshop">
  <QuickStrip placement="desktop"/>
  <section id="work" className="work-chapter" aria-labelledby="work-title">
   <header className="work-heading"><div><p className="work-kicker">Gangus Garage / The work</p><h2 id="work-title">Out of the garage.</h2></div><p>Real jobs, photographed as they left the workshop. Swipe through the builds or open any car for more angles.</p></header>
   <div className="work-filters" aria-label="Filter the work">{(['All work','Cars','Motorcycles','Wheels'] as const).map(x=><button key={x} className="glass-control" aria-pressed={x===filter} onClick={()=>choose(x)}>{x}</button>)}</div>
   <Track key={filter} count={list.length} label="Completed jobs carousel">{list.map(x=><button key={x.title} className="job-card" onClick={()=>view(x)} aria-label={'View '+x.title+' photos'}>
     <div className="job-image"><img src={pic(x.photos[0],true)} srcSet={pic(x.photos[0],true)+' 640w, '+pic(x.photos[0])+' 1480w'} sizes="(max-width:760px) 85vw, 42vw" alt="" loading="lazy" decoding="async"/><span className="job-count">{x.photos.length===1?'1 photo':x.photos.length+' photos'}</span></div>
     <div className="job-caption"><div><strong>{x.title}</strong><small>{x.detail}</small></div><span className="job-open">View</span></div>
   </button>)}</Track>
  </section>
  <Ribbon words={['Modern builds','Old-school metal','Two wheels','Details that hold up']}/>
  <section id="crew" className="work-chapter crew-chapter" aria-labelledby="crew-title">
   <header className="work-heading"><div><p className="work-kicker">Gangus Garage / The people</p><h2 id="crew-title">Meet the crew.</h2></div><p>The people behind the work. Two frames from the Gangus Garage crew shoot.</p></header>
   <Track count={crewPhotos.length} label="Crew photographs carousel">{crewPhotos.map((id,i)=><button className="job-card crew-card" key={id} onClick={()=>view({title:'The Gangus Garage crew',photos:[id,...crewPhotos.filter(x=>x!==id)]})} aria-label={'Open crew portrait '+(i+1)}>
     <div className="job-image"><img src={pic(id)} alt="" loading="lazy" decoding="async"/></div><div className="job-caption"><div><strong>The Gangus crew</strong><small>{i?'The square portrait':'The full line-up'}</small></div><span className="job-open">View</span></div>
   </button>)}</Track>
  </section>
  <Ribbon words={['Gangus Garage','The people behind the work','Meet the owner']} tone="warm"/>
  <section id="owner" className="owner-chapter" aria-labelledby="owner-title">
   <div className="owner-portrait"><img src={pic(31074)} alt="The owner of Gangus Garage, arms folded in front of a ring light" loading="lazy" decoding="async"/></div>
   <div className="owner-copy"><div className="brand workshop-brand"><GarageMark/></div><p className="work-kicker">Behind Gangus Garage</p><h2 id="owner-title">Meet the owner.</h2><p>Got a car or bike you want to bring in? Tell us what you’re working with and what you want done.</p><button className="pill" onClick={quote}>Get a quote</button></div>
  </section>
  <Ribbon words={['Gangus Garage','Detailing','Paint correction','Ceramic protection']}/>
  <footer className="workshop-footer"><a className="brand workshop-brand" href="#film" aria-label="Gangus Garage, back to film"><GarageMark/></a><div><a href="#work">The work</a><a href="#crew">The crew</a><a href="#owner">The owner</a></div><button className="glass-control" onClick={quote}>Get a quote</button></footer>
  {album&&<PhotoDialog album={album} close={()=>view(null)}/>}
 </div>
}
