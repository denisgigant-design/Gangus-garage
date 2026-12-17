import {frames,type Source} from './frames'

const clamp=(x:number)=>Math.max(0,Math.min(1,x))
const ramp=(a:number,b:number,x:number)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
const engineStart=326, engineSwitch=388, pullStart=461, added=pullStart-engineStart
const cues=[
 [-2,-1,42,55], [55,64,126,144], [199,209,230,242],
 [244,254,299,320], [341,358,430,449], [436+added,451+added,486+added,500+added]
]
const lights=[0,5,7,10,12,14,16,19,21,26,30,32,36,44]
const end=475+added
const portraitSeconds=40.708333
const portraitCount=611
const portraitCues=[
 [-2,-1,3.8,5.2], [4.1,5.6,11.8,13.2], [14.1,15.2,17.1,18.3],
 [18.1,19.5,22.2,23.5], [23.9,25.3,29,30.5], [34.3,36,43,44]
]
const lightIndex=(n:number)=>Math.max(1,lights.findIndex(x=>x>=n))
const block=(n:number)=>String(Math.floor(n/4)*4)
type Shot={image:string,guide?:string,tile:number,preview:number,cols:number,rows:number,gCols?:number,gRows?:number}
const clipFrames={wash:90,pull:54,hood:126,ignition:108,'engine-reveal':62,'engine-return':79}
// One path through the scene, indexed by native document scroll position.
// A chapter link moves the document, never a separate animation timeline.
export function mount(root:HTMLElement){
  const el=<T extends HTMLElement>(sel:string)=>root.querySelector<T>(sel)!
  const screen=el('.screen'), stage=el('.stage-shell'), canvas=el<HTMLCanvasElement>('.film'), cue=el('.cue')
  const ctx=canvas.getContext('2d',{alpha:false})!
  const sections=Array.from(root.querySelectorAll<HTMLElement>('.copy'))
  const lines=sections.map(n=>Array.from(n.querySelectorAll<HTMLElement>('.rise')))
  const links=Array.from(root.querySelectorAll<HTMLElement>('.chapter'))
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  // Chrome's desktop-site layout on a portrait phone still uses the wide film.
  const narrowPortrait=matchMedia('(max-width:760px) and (orientation:portrait)')
  const forceWide=new URLSearchParams(location.search).get('view')==='desktop'
  const isPortrait=()=>!forceWide&&narrowPortrait.matches
  const seconds=(n:number)=>n/end*portraitSeconds
  if(forceWide)root.classList.add('wide-cut')
  let dead=false, pending=0, previous=-1, direction=1
  let dirty=true, sizeChanged=true, length=1
  const bank=frames(redraw)

  const reel=(name:string)=>'/frames/reel/'+name+'.webp'
  const still=(name:string)=>'/media/'+name+'.webp'
  const old=(name:string)=>'/frames/wide/'+name+'.webp'
  const base=(image:string)=>({image,tile:0,preview:0,cols:1,rows:1})
  const lamp=(i:number):Shot=>{
    if(i===0||i===lights.length-1)return {...base(still(i===0?'dark':'road')),guide:old('guide'),preview:i,gCols:11,gRows:12}
    return {image:old('light'+Math.floor((i-1)/4)),tile:(i-1)%4,cols:2,rows:2,guide:old('guide'),preview:i,gCols:11,gRows:12}
  }
  const supplied=(clip:keyof typeof clipFrames,k:number):Shot=>({
    image:'/frames/supplied/'+clip+'-'+block(k)+'.webp',
    guide:'/frames/supplied/'+clip+'-guide.webp',
    tile:k%4,preview:k,cols:2,rows:2,gCols:12,gRows:Math.ceil(clipFrames[clip]/12)
  })
  const closing=(k:number):Shot=>k>=555?base(still('sunset')):{
    image:reel(block(k)),guide:reel('guide460'),tile:k%4,preview:k-460,cols:2,rows:2,gCols:12,gRows:10
  }
  function shots(n:number):Array<{shot:Shot; weight:number}>{
    const f=Math.round(n)
    const single=(shot:Shot)=>[{shot,weight:1}]
    const join=(a:Shot,b:Shot,t:number)=>[{shot:a,weight:1-t},{shot:b,weight:t}].filter(layer=>layer.weight>0)
    if(isPortrait()){
      const k=Math.round(n/end*(portraitCount-1))
      return single({image:'/frames/portrait/'+block(k)+'.webp',guide:'/frames/portrait/guide.webp',
        tile:k%4,preview:Math.floor(k/8),cols:2,rows:2,gCols:8,gRows:10})
    }
    if(f<56){
      const ignition=supplied('ignition',Math.round(clamp(n/48)*107))
      return join(ignition,supplied('wash',0),ramp(48,56,n))
    }
    if(n<44){
      const i=lightIndex(n)
      return join(lamp(i-1),lamp(i),clamp((n-lights[i-1])/(lights[i]-lights[i-1])))
    }
    if(f<56)return join(lamp(lights.length-1),supplied('wash',0),ramp(48,56,n))
    if(f<146)return join(supplied('wash',f-56),supplied('pull',53),ramp(140,146,n))
    // This clip is a pullback; its reverse makes the push-in an actual camera move.
    if(f<200)return join(supplied('pull',199-f),supplied('hood',0),ramp(191,200,n))
    if(f<engineStart)return single(supplied('hood',f-200))
    if(f<engineSwitch){
      const reveal=supplied('engine-reveal',f-engineStart)
      if(f<332)return join(supplied('hood',125),reveal,ramp(326,332,n))
      return join(reveal,supplied('engine-return',Math.max(0,f-382)),ramp(382,388,n))
    }
    if(f<pullStart)return join(supplied('engine-return',f-382),supplied('pull',0),ramp(454,461,n))
    if(f<380+added)return join(supplied('pull',f-pullStart),closing(460),ramp(373+added,380+added,n))
    return single(closing(460+f-380-added))
  }
  const paths=(n:number)=>shots(n).flatMap(({shot})=>shot.guide?[shot.guide,shot.image]:[shot.image])
  function prepare(n:number){
    const future:number[]=[1,-1,4,8,-4,12,16,20,24,28,32,40,48]
    bank.focus(paths(n),future.flatMap(d=>{
      const next=Math.round(n)+d*direction
      return next>=0&&next<=end?paths(next):[]
    }))
  }
  function tile(src:Source,index:number,cols:number,rows:number,alpha:number){
    const width=src.width/cols,height=src.height/rows
    ctx.globalAlpha=clamp(alpha)
    ctx.drawImage(src,index%cols*width,Math.floor(index/cols)*height,width,height,0,0,canvas.width,canvas.height)
    ctx.globalAlpha=1
  }
  function draw(n:number){
    let painted=0
    // Resolve each independent layer from its original media or lightweight preview.
    // Normalize only available layers, avoiding a black flash after a large jump.
    for(const {shot,weight} of shots(n)){
      const full=bank.get(shot.image),small=shot.guide?bank.get(shot.guide):null
      if(!full&&!small)continue
      painted+=weight
      if(full)tile(full,shot.tile,shot.cols,shot.rows,weight/painted)
      else if(small)tile(small,shot.preview,shot.gCols!,shot.gRows!,weight/painted)
    }
    return painted>0
  }
  function labels(n:number){
    const portrait=isPortrait()
    const t=portrait?seconds(n):n
    sections.forEach((section,i)=>{
      const [a,b,c,d]=(portrait?portraitCues:cues)[i]
      const intro=ramp(a,b,t),exit=ramp(c,d,t),alpha=intro*(1-exit)
      section.style.opacity=String(alpha)
      section.style.visibility=alpha>.001?'visible':'hidden'
      section.inert=alpha<.15
      section.setAttribute('aria-hidden',String(alpha<.15))
      if(alpha>0)lines[i].forEach((line,j)=>{
        const offset=reduce.matches?0:(1-intro)*(103+j*24)-exit*(120-j*10)
        line.style.transform='translate3d(0,'+offset+'%,0)'
      })
    })
    root.style.setProperty('--p',String(n/end))
    cue.style.visibility=n<22?'visible':'hidden'
    cue.style.opacity=String(1-ramp(2,22,n))
    const at=portrait?(t<4.2?-1:t<13.7?0:t<18.1?1:t<23.5?2:-1):
      (n<56?-1:n<200?0:n<244?1:n<326?2:-1)
    links.forEach((node,i)=>node.setAttribute('aria-current',at===i?'location':'false'))
  }
  function resize(){
    const portrait=isPortrait()
    const units=portrait?80:Math.min(120,Math.max(80,Math.ceil(screen.clientWidth*window.devicePixelRatio/16)))
    const cw=units*(portrait?9:16),ch=units*(portrait?16:9)
    if(canvas.width!==cw||canvas.height!==ch){
      canvas.width=cw;canvas.height=ch
    }
    // The film ends before the ordinary gallery begins. Added editorial
    // content must never change the scrub distance or chapter positions.
    length=Math.max(1,root.offsetHeight-stage.clientHeight)
    dirty=true;sizeChanged=false
  }
  function render(){
    pending=0
    if(dead)return
    if(sizeChanged)resize()
    const n=clamp(window.scrollY/length)*end
    if(n===previous&&!dirty)return
    if(previous!==n)direction=n>previous?1:-1
    if(n!==previous||dirty){
      prepare(n)
      if(n!==previous||dirty)labels(n)
      if(draw(n))canvas.style.visibility='visible'
    }
    previous=n;dirty=false
  }
  function schedule(){if(!dead&&!pending)pending=requestAnimationFrame(render)}
  function redraw(){dirty=true;schedule()}
  function measure(){sizeChanged=true;schedule()}
  function changeCut(){canvas.style.visibility='hidden';measure()}
  const observer=new ResizeObserver(measure)
  observer.observe(screen)
  observer.observe(root)
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',measure)
  window.addEventListener('pageshow',measure)
  narrowPortrait.addEventListener('change',changeCut)
  canvas.addEventListener('contextrestored',measure)
  render()
  return {
    to(n:number){
      const chapter=({102:8.2,218:16,276:20.3} as Record<number,number>)[n]
      const p=isPortrait()&&chapter!==undefined?chapter/portraitSeconds:n/end
      window.scrollTo({top:length*clamp(p),behavior:reduce.matches?'instant':'smooth'})
    },
    dispose(){
      dead=true
      bank.dispose()
      cancelAnimationFrame(pending)
      observer.disconnect()
      window.removeEventListener('scroll',schedule)
      window.removeEventListener('resize',measure)
      window.removeEventListener('pageshow',measure)
      narrowPortrait.removeEventListener('change',changeCut)
      canvas.removeEventListener('contextrestored',measure)
    }
  }
}
