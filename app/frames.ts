// The small overview sheets supply an immediate frame during long flicks.
// The decoded queue is bounded independently of the compressed network cache.
export type Source=ImageBitmap | HTMLImageElement

function release(image:Source){
  if ('close' in image) image.close()
}
async function decode(blob:Blob):Promise<Source>{
  if(typeof createImageBitmap==='function'){
    try{return await createImageBitmap(blob)}catch{/* WebKit fallback below */}
  }
  const image=new Image(), url=URL.createObjectURL(blob)
  try {
    image.src=url
    await image.decode()
    return image
  }finally{URL.revokeObjectURL(url)}
}
export function frames(refresh:()=>void){
  const files=new Map<string,Blob>(), ready=new Map<string,Source>()
  const pending=new Set<string>(), converting=new Set<string>()
  const retries=new Map<string,number>(), timers=new Set<number>()
  const controller=new AbortController()
  let required:string[]=[], lookAhead:string[]=[], active:string[]=[]
  let stopped=false

  function failed(src:string){
    if(stopped)return
    const attempt=Math.abs(retries.get(src)||0)+1
    retries.set(src,attempt)
    if(attempt>2)return
    const timer=window.setTimeout(()=>{
      timers.delete(timer)
      if(!stopped){ retries.set(src,-attempt);pump() }
    },attempt*800)
    timers.add(timer)
  }
  function pump(){
    if(stopped)return
    for(const src of lookAhead){
      if(pending.size>=4)break
      if(files.has(src)||pending.has(src)||(retries.get(src)??0)>0)continue
      pending.add(src)
      fetch(src,{signal:controller.signal}).then(response=>{
        if(!response.ok)throw Error('Missing frame')
        return response.blob()
      }).then(blob=>{if(!stopped)files.set(src,blob)})
        .catch(()=>failed(src)).finally(()=>{pending.delete(src);pump()})
    }
    for(const src of active){
      if(converting.size>=2)break
      const blob=files.get(src)
      if(!blob||ready.has(src)||converting.has(src)||(retries.get(src)??0)>0)continue
      converting.add(src)
      decode(blob).then(image=>{
        if(stopped||!active.includes(src)){release(image);return}
        ready.set(src,image)
        if(required.includes(src))refresh()
      }).catch(()=>{files.delete(src);failed(src)})
        .finally(()=>{converting.delete(src);pump()})
    }
  }
  function focus(current:string[],ahead:string[]){
    required=current
    lookAhead=Array.from(new Set([...current,...ahead]))
    // Each high resolution atlas can occupy 15–28 MB after decoding.
    let budget=28e6
    active=lookAhead.filter(src=>{
      const pixels=src.includes('/media/')?1.6e6:src.includes('paint/guide')?3.8e6:
        src.includes('guide')?6.2e6:src.includes('spray')?2.7e6:
        src.includes('/paint/')?7e6:src.includes('foam')?5.4e6:3.7e6
      if(!current.includes(src)&&budget<pixels)return false
      budget-=pixels
      return true
    })
    for(const [src,image] of ready){
      if(!active.includes(src)){ready.delete(src);release(image)}
    }
    pump()
  }
  function dispose(){
    stopped=true
    controller.abort()
    timers.forEach(t=>clearTimeout(t))
    ready.forEach(release)
    files.clear()
    ready.clear()
  }
  return {focus,get:(key:string)=>ready.get(key),dispose}
}
