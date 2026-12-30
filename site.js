const isVisibleProject = project => Boolean(project && !project.deleted && !project.hidden)
const visibleProjectIds = () => orderedProjectIds(projects,projectOrder).filter(id=>isVisibleProject(projects[id]))
let {projects,photos,about,projectOrder,customCategories,homeNav,sharePages,homeTeaser} = portfolioContent
const escapeHTML = value=>String(value).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
const telegram = 'https://t.me/Snezhana_Komissar'
const external = (url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
let cover = document.querySelector('.cinema')
let ru = false, scrollYWork = 0
const $ = s=>document.querySelector(s)
const tr = (en,r)=>ru?r:en
const num = i=>String(i+1).padStart(2,'0')
const genre = id=>escapeHTML(tr(...categoryList(customCategories)[id]))
const mobileCovers = new Set([
 'upload-01058f16-b05e-4ada-af06-8fcb62f230f5',
 'upload-0ec0e85b-4af0-4371-a4a3-bdfaa0dca32b',
 'upload-23ed2efe-d430-43b4-92fe-9afa0f85c357',
 'upload-2c331526-12df-4c0b-a5f9-40c93918839e',
 'upload-5583127b-35f1-4639-b214-a5a85b546748',
 'upload-66595e49-177d-4231-a545-082d71b1e2a3',
 'upload-7b4ee12a-102b-463b-9b2f-fe52abdf3337',
 'upload-95c8f7af-5b5c-4275-8204-237d77454ab7',
 'upload-c39adb1c-eca0-4028-81f9-3f412fc594f5',
 'upload-d4510365-404f-450b-b279-810a0d2734e5',
 'upload-e234e189-d082-48fa-8e6e-3ac4da8bc784',
])
function mobileImage(id,img){
 if(!/^(?:p|w|cover)\d+$/.test(id)&&!mobileCovers.has(id))return img
 return `<picture><source media="(max-width:700px)" srcset="images/mobile/${id}.webp">${img}</picture>`
}
const image = (id,alt,loading)=>mobileImage(id,`<img src="${photoURL(id)}" alt="${alt}" loading="${loading}" decoding="async">`)
function trackLight(e){
 const x=Math.max(0,Math.min(e.offsetX,this.offsetWidth))+'px'
 const y=Math.max(0,Math.min(e.offsetY,this.offsetHeight))+'px'
 this.style.setProperty('--light-x',x)
 this.style.setProperty('--echo-x',x)
 this.style.setProperty('--light-y',y)
 this.style.setProperty('--echo-y',y)
}
function home(name){
 if(!cover){
  cover=document.createElement('section')
  cover.className='cinema'
  cover.innerHTML=`<video autoplay muted loop playsinline aria-hidden="true"></video>
   <a href="/work/" data-page="work"><h1></h1><p></p></a>`
 }
 const video=cover.querySelector('video')
 const title=cover.querySelector('h1')
 const label=document.createElement('span')
 label.textContent=title.dataset.name=name
 title.replaceChildren(label)
 cover.querySelector('p').textContent=tr(about.subtitle,about.subtitleRu)
 const teaser=homeTeaser?.video??defaultHomeTeaser
 const src=teaser===defaultHomeTeaser?'video/showreel-web.mp4?v=2':videoURL(teaser)
 const poster=homeTeaser?.poster?photoURL(homeTeaser.poster):'images/home-teaser-first-frame.webp'
 if(video.getAttribute('poster')!==poster)video.poster=poster
 if(video.getAttribute('src')!==src)video.src=src
 return cover
}
const director=i=>tr('dir: ','режиссёр: ')+escapeHTML(projects[i].director)
function work(){
 return visibleProjectIds().map((i,index)=>{
  const {cover,focus}=projects[i]
  const title=cardTitle(projects[i])
  return `<a class="poster" style="--focus:${Number(focus)}%" href="${projectLink(i)}" data-page="project/${i}">
   ${image(cover,'',index<3?'eager':'lazy')}
   <span class="credits">
    <strong>${escapeHTML(title)}</strong><small>${genre(projects[i].genre)}</small><small>${director(i)}</small>
   </span>
  </a>`
 }).join('')
}
const cardTitle=project=>(ru && project.titleRu)||project.title
const playerTitle=project=>{
 if(ru && project.playerTitleRu)return project.playerTitleRu
 if(ru && project.titleRu)return cardTitle(project)
 return project.playerTitle||project.title
}
function projectOverlay(project){
 const title=playerTitle(project)
 const russianCredits=ru?creditRows(project.creditsRu):[]
 const rows=russianCredits.length?russianCredits:creditRows(project.credits)
 const credits=rows.length?rows:[[tr('Director','режиссёр'),project.director],[tr('DOP','оператор-постановщик'),tr('Snezhana Komissar','Снежана Комиссар')]]
 return `<div class="mute-overlay">
   <div><h1>${escapeHTML(title)}</h1>${project.description?`<p>${escapeHTML(project.description)}</p>`:''}</div>
   <dl>${credits.map(([role,person])=>`<dt>${escapeHTML(role)}</dt><dd>${escapeHTML(person)}</dd>`).join('')}</dl>
  </div>`
}
function videoProject(i){
 const project=projects[i]
 const src=videoURL(project.video)
 const poster=projectPosterURL(project)
 return `<section class="mute-project" lang="${ru?'ru':'en'}">
  <video playsinline preload="metadata" aria-label="${escapeHTML(playerTitle(project))}" src="${src}"${poster?' poster="'+poster+'"':''}></video>
  ${projectOverlay(project)}
  <button class="mute-play" aria-label="Play"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3L29 16 7 29Z" fill="currentColor"/></svg></button>
  <div class="mute-controls">
   <input type="range" class="seek" aria-label="Seek" value="0" step="0.01" disabled>
   <button class="sound" aria-label="Mute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M16 9q3 3 0 6M19 6q6 6 0 12"/><path class="cross" d="m16 9 6 6m0-6-6 6"/></svg></button>
   <input type="range" class="volume" aria-label="Volume" value="100">
   <button class="expand" aria-label="Full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button>
  </div>
 </section>`
}
function setupControls(player,video){
 const bar=player.querySelector('.mute-controls')
 const seek=bar.querySelector('.seek'),volume=bar.querySelector('.volume')
 const sound=bar.querySelector('.sound'),expand=bar.querySelector('.expand')
 let timer
 function show(){
  bar.classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>bar.classList.remove('visible'),2000)
 }
 // Keep the first tap on Play until the browser delivers its click.
 player.onpointermove=player.onpointerdown=()=>{
  if(!video.paused&&!video.ended)show()
 }
 bar.onkeydown=show
 video.addEventListener('playing',show)
 function update(range,value){
  range.value=value
  range.style.setProperty('--fill',100*value/(+range.max||100)+'%')
 }
 video.onloadedmetadata=()=>{
  seek.max=video.duration
  seek.disabled=false
 }
 video.ontimeupdate=()=>update(seek,video.currentTime)
 seek.oninput=()=>{video.currentTime=+seek.value;update(seek,video.currentTime)}
 function syncSound(){
  const silent=video.muted||!video.volume
  sound.setAttribute('aria-label',silent?'Unmute':'Mute')
  update(volume,silent?0:video.volume*100)
 }
 sound.onclick=()=>{
  if(!video.volume){video.volume=1;video.muted=false}
  else video.muted=!video.muted
 }
 volume.oninput=()=>{video.volume=volume.value/100;video.muted=false;syncSound()}
 video.onvolumechange=syncSound
 syncSound()
 expand.onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else if(player.requestFullscreen)player.requestFullscreen()
  else video.webkitEnterFullscreen?.()
 }
 player.onfullscreenchange=()=>{
  expand.setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
  show()
 }
}
function setupProjectPlayback(player,video,id){
 const play=player.querySelector('.mute-play')
 let start, suppressClick=false
 const sync=()=>{
  const playing=!video.paused&&!video.ended
  video.classList.toggle('playing',playing)
  play.setAttribute('aria-label',playing?'Pause':'Play')
 }
 player.onclick=event=>{
  if(event.target.closest('.mute-controls')||(suppressClick&&event.detail))return
  if(!video.paused&&!video.ended)video.pause()
  else if(event.target.closest('.mute-play'))video.play().catch(sync)
 }
 player.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return
  suppressClick=false
  start=event.target.closest('.mute-controls')?null:{id:event.pointerId,x:event.clientX,y:event.clientY}
 })
 player.addEventListener('pointercancel',event=>{
  if(start?.id===event.pointerId)start=null
 })
 player.addEventListener('pointerup',event=>{
  if(start?.id!==event.pointerId)return
  const dx=event.clientX-start.x,dy=event.clientY-start.y
  start=null
  if(Math.abs(dx)<55||Math.abs(dx)<Math.abs(dy)*1.25)return
  suppressClick=true
  const order=visibleProjectIds()
  const next=order[order.indexOf(id)+(dx<0?1:-1)]
  if(next!==undefined)navigate('project/'+next,true)
 })
 video.onplay=video.onpause=video.onended=sync
}
function render(){
 const name=tr(about.name,about.nameRu)
 document.title=name+' — '+tr(about.subtitle,about.subtitleRu)
 const [page,id]=route.split('/')
 const i=Number(id), active=page==='project'?'work':page
 const hasPlayer=page==='project' && isVisibleProject(projects[i])
 document.documentElement.lang=ru?'ru':'en'
 const language=ru?'ru':'en'
 const labels=(page?null:homeNav?.[language])||defaultHomeNav[language]
 const links=Object.entries(defaultHomeNav[language]).map(([key,fallback])=>
  `<a href="/${key}/" data-page="${key}" ${key===page?'aria-current="page"':''}>${escapeHTML(labels[key]||fallback)}</a>`)
 $('header').innerHTML=links[0]+(page?`<a class="home-link" href="/" data-page="" aria-label="${tr('home','домой')}">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
   <path d="M3 10 12 2.5 21 10v11H3Z"/>
  </svg></a>`:'')+links[1]
 const navigation=links[2]+((active==='photos')?'':
  `<button id="lang">${tr('ru','en')}</button>`)
 $('footer').innerHTML=hasPlayer?'':navigation+external(telegram,`<svg width="26" height="26" viewBox="0 0 24 24" role="img" aria-label="Telegram">
  <path fill="currentColor" d="M2 10.7 21 3q1.5-.6 1.1 1L18.6 21q-.2 1-1.3.3L11 16.5l-3 2.8.6-4.9L18 6.8 6.5 12.9 2 11.6q-1-.4 0-.9Z"/>
 </svg>`)
 const main=$('main')
 main.onpointerenter=null
 main.className=page==='work'?'mosaic':''
 if(page==='work')main.innerHTML=work()
 else if(hasPlayer){
  main.innerHTML=videoProject(i)
  const video=main.querySelector('video')
  setupControls(video.parentElement,video)
  setupProjectPlayback(video.parentElement,video,i)
 }else if(page==='photos')photoField(main)
 else if(page==='about'){
  const linksTitle=tr(about.linksTitle,about.linksTitleRu)?.trim()||name
  const links=(about.links??defaultAboutLinks).map(({label,labelRu,url})=>
   external(escapeHTML(url),escapeHTML(tr(label,labelRu?.trim()||label)))).join('')
  main.innerHTML=`<section class="bio">
   ${mobileImage(about.portrait,`<img src="${photoURL(about.portrait)}" width="1200" height="1200" alt="${tr('Snezhana Komissar with a film camera','Снежана Комиссар с плёночной камерой')}">`)}
   <div>${about[ru?'ru':'en'].map(paragraph=>`<p>${escapeHTML(paragraph)}</p>`).join('')}
    <nav class="profiles"><span class="profile-frame" aria-hidden="true"></span><strong>${escapeHTML(linksTitle)}</strong>${links}<a href="mailto:${escapeHTML(about.email)}">${escapeHTML(about.email)}</a></nav>
   </div>
  </section>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
   <filter id="about-wave-flow" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".003 .005" numOctaves="2" seed="7" result="flow"/>
    <feDisplacementMap in="SourceGraphic" in2="flow" scale="0" xChannelSelector="R" yChannelSelector="G">
     <animate attributeName="scale" values="0;34;0;-34;0" dur="36s" repeatCount="indefinite"
      calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1;.42 0 .58 1;.42 0 .58 1"/>
     <animate class="wave-hover" attributeName="scale" begin="indefinite" additive="sum"
      values="0;14;0" dur="4s" restart="whenNotActive" calcMode="spline" keySplines=".42 0 .58 1;.42 0 .58 1"/>
    </feDisplacementMap>
   </filter>
  </svg>`
  const waveHover=main.querySelector('.wave-hover')
  main.onpointerenter=e=>{
   if(e.pointerType==='mouse'&&matchMedia('(prefers-reduced-motion:no-preference)').matches)waveHover.beginElement()
  }
  const profiles=main.querySelector('.profiles')
  profiles.onpointermove=profiles.onpointerleave=e=>{
   const box=profiles.getBoundingClientRect()
   trackLight.call(profiles.firstElementChild,{offsetX:e.clientX-box.left,offsetY:e.clientY-box.top})
  }
 }
 else if(cover?.isConnected)home(name)
 else {
  main.replaceChildren(home(name))
  cover.querySelector("video").play().catch(()=>{})
 }
 const footerLinks=page?'footer a:not([data-page="about"])':'footer a'
 document.querySelectorAll(`header a:not(.home-link),${footerLinks},#lang,.profiles a,.profiles strong,.bio p,.cinema h1,.cinema p`).forEach(el=>{
  el.classList.add('text-light')
  el.onpointermove=el.onpointerleave=trackLight
 })
}
function photoField(main){
 main.innerHTML='<section class="grid"></section>'
 const grid=main.firstElementChild
 const wrap=(n,size)=>(n%size+size)%size
 let x=0,y=0,size,width,height,drag,frame,vx=0,vy=0,scale=1,gestureScale
 const poolSide=8
 const tiles=Array.from({length:poolSide**2},()=>{
  const tile=document.createElement('div')
  grid.append(tile)
  return tile
 })
 function draw(){
  tiles.forEach((tile,i)=>{
   const col=Math.floor(x/size)+wrap(i-Math.floor(x/size),poolSide)
   const top=y+wrap(col,2)*Math.round(size/2)
   const row=Math.floor(top/size)+wrap(Math.floor(i/poolSide)-Math.floor(top/size),poolSide)
   const left=col*size-x, tileTop=row*size-top
   const margin=size/2
   tile.hidden=left+size < -margin || left > width+margin ||
    tileTop+size < -margin || tileTop > height+margin
   if(tile.hidden)return
   const index=galleryPhotoIndex(col,row,photos.length)
   const id=photos[index]
   if(tile.dataset.photo!==String(id)){
    tile.dataset.photo=id
    tile.innerHTML=image(id,tr('photograph ','фотография ')+num(index),'lazy')
   }
   tile.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(tileTop)+'px,0)'
  })
 }
 function resize(){
  width=grid.clientWidth
  height=grid.clientHeight
  const nextSize=Math.max(1,Math.ceil(Math.max(width/(width<700?2.4:5),height/5.4)*scale))
  if(size){
   x=(x+width/2)*nextSize/size-width/2
   y=(y+height/2)*nextSize/size-height/2
  }
  size=nextSize
  grid.style.setProperty('--tile',size+'px')
  draw()
 }
 function zoom(nextScale){
  scale=Math.max(.8,Math.min(1.35,nextScale))
  cancelAnimationFrame(frame)
  resize()
 }
 grid.addEventListener('gesturestart',e=>{
  e.preventDefault()
  gestureScale=scale
 },{passive:false})
 grid.addEventListener('gesturechange',e=>{
  e.preventDefault()
  zoom(gestureScale*e.scale)
 },{passive:false})
 resize()
 const observer=new ResizeObserver(resize)
 observer.observe(grid)
 window.addEventListener('pagechange',()=>observer.disconnect(),{once:true})
 function move(dx,dy){
  x+=dx;y+=dy
  draw()
 }
 grid.addEventListener('wheel',e=>{
  e.preventDefault()
  const deltaUnit=e.deltaMode===1?16:1
  if(e.ctrlKey){
   zoom(scale*Math.exp(-e.deltaY*deltaUnit*.008))
   return
  }
  cancelAnimationFrame(frame)
  move((e.shiftKey?e.deltaY:e.deltaX)*deltaUnit,e.shiftKey?0:e.deltaY*deltaUnit)
 },{passive:false})
 grid.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  cancelAnimationFrame(frame)
  drag={x:e.clientX,y:e.clientY,time:e.timeStamp}
  vx=vy=0
 }
 grid.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  const dx=drag.x-e.clientX,dy=drag.y-e.clientY
  if(!drag.moved && Math.hypot(dx,dy)<6)return
  grid.setPointerCapture(e.pointerId)
  const dt=Math.max(8,e.timeStamp-drag.time)
  vx=dx*16/dt;vy=dy*16/dt
  drag={x:e.clientX,y:e.clientY,time:e.timeStamp,moved:true}
  move(dx,dy)
 }
 function coast(){
  if(!grid.isConnected||Math.hypot(vx,vy)<.4)return
  move(vx*=.91,vy*=.91)
  frame=requestAnimationFrame(coast)
 }
 grid.onpointerup=e=>{
  if(!drag||!e.isPrimary)return
  if(drag.moved && e.timeStamp-drag.time<80 && !matchMedia('(prefers-reduced-motion: reduce)').matches)coast()
  drag=null
 }
 grid.onpointercancel=()=>drag=null
}
const projectPath=i=>projectPathFor(projects[i],i)
const projectLink=i=>projectPath(i).startsWith('/#project/')&&sharePages?.includes('project-'+i)?sharePageURL('project-'+i):projectPath(i)
let route=null
function updateAddress(push=false){
 if(location.protocol==='file:')return
 const path=route.startsWith('project/')?projectPath(Number(route.split('/')[1])):route?'/'+route+'/':'/'
 const url=new URL(path,location.href)
 url.search=location.search
 history[push?'pushState':'replaceState'](null,'',url)
}
function navigate(next,push=false){
 const previous=route
 pendingProject=false
 if(previous==='work')scrollYWork=window.scrollY
 if(previous?.startsWith('project/'))document.querySelector('.mute-project video')?.pause()
 window.dispatchEvent(new Event('pagechange'))
 route=next
 updateAddress(push)
 render()
 scrollTo(0,previous?.startsWith('project/')&&route==='work'?scrollYWork:0)
 if(push)refreshCatalog()
}
function requestedRoute(){
 const slug=location.pathname.split('/')[1].replace(/\.html$/,'')
 if(location.hash.startsWith('#/')){
  const name=location.hash.slice(2).replace(/\/$/,'')
  const id=projects.findIndex(item=>!item.deleted&&(item.slug===name||item.aliases?.includes(name)))
  return 'project/'+id
 }
 const project=projectSlugs.indexOf(slug)
 const next=location.hash.slice(1)||(project>=0?'project/'+project:slug.replace('project-','project/'))
 const [page,id]=next.split('/')
 if(page==='project')return 'project/'+Number(id)
 return ['photos','work','about'].includes(page)?page:''
}
function readRoute(waitForProject=false,offline=false){
 const next=requestedRoute()
 if(next.startsWith('project/')){
  const project=projects[Number(next.split('/')[1])]
  if(!isVisibleProject(project)){
   if(waitForProject)return
   if(offline){
    // Retain a deep link missing from the offline copy until the next successful fetch.
    pendingProject=true
    route='work'
    render()
   }else navigate('work')
   return
  }
 }
 navigate(next)
}
document.onclick=e=>{
 const link=e.target.closest('a[data-page]')
 if(link&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){
  e.preventDefault()
  navigate(link.dataset.page,true)
 }
 if(e.target.closest('#lang')){ru=!ru;render()}
}
document.onkeydown=e=>{
 if(e.key==='Escape'&&route?.startsWith('project/'))navigate('work',true)
}
history.scrollRestoration='manual'
let catalogVersion
let refreshPending=false
let revision=0
let pendingProject=false

function applyCatalog(text){
 if(!text||text===catalogVersion)return false
 let data
 try{
  data=JSON.parse(text)
  if(!validCatalog(data))return false
 }catch{return false}
 const previousPhotos=photos
 const previousProject=route?.startsWith('project/')?projects[route.split('/')[1]]:null
 catalogVersion=text
 ;({projects,photos,about,projectOrder,customCategories,homeNav,sharePages,homeTeaser}=data)
 if(route===null)return true
 if(pendingProject)readRoute()
 else if(previousProject){
  const id=Number(route.split('/')[1])
  const project=projects[id]
  if(!isVisibleProject(project))navigate('work')
  else if(previousProject.video!==project.video)navigate(route)
  else {
   if(previousProject.slug!==project.slug)updateAddress()
   // Update credits without resetting playback or gestures.
   $('.mute-overlay').outerHTML=projectOverlay(project)
   const video=$('.mute-project video')
   video.setAttribute('aria-label',playerTitle(project))
   const poster=projectPosterURL(project)
   if(poster)video.poster=poster
   else video.removeAttribute('poster')
  }
 }else if(route==='photos'){
  if(JSON.stringify(previousPhotos)!==JSON.stringify(photos)){
   window.dispatchEvent(new Event('pagechange'))
   render()
  }
 }else render()
 return true
}

async function refreshCatalog(request){
 if(refreshPending)return
 refreshPending=true
 const started=revision
 const text=await (request||fetchCatalog())
 refreshPending=false
 if(started!==revision)return
 if(applyCatalog(text))saveCatalog(text)
 if(route===null)readRoute(false,!text||text!==catalogVersion)
 else if(pendingProject&&text&&text===catalogVersion)readRoute()
}

window.onpopstate=()=>{
 // A newly published hash link may be missing from the current tab's catalog.
 readRoute(false,true)
 refreshCatalog()
}
window.addEventListener('storage',event=>{
 if(event.key!==catalogCacheKey||!event.newValue)return
 if(applyCatalog(event.newValue)){
  revision++
  if(route===null)readRoute()
 }
})
window.addEventListener('online',()=>refreshCatalog())
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)refreshCatalog()
})
window.addEventListener('pageshow',event=>{
 if(event.persisted)refreshCatalog()
})
setInterval(()=>{
 if(!document.hidden)refreshCatalog()
},60000)

let cachedCatalog
try{cachedCatalog=localStorage.getItem(catalogCacheKey)}catch{ /* Storage can be disabled. */ }
if(applyCatalog(cachedCatalog))readRoute(true)
// Keep the request running on slow connections, especially for new project IDs.
if(route===null)setTimeout(()=>{
 if(route===null)readRoute(true)
},4000)
refreshCatalog(firstCatalog)
