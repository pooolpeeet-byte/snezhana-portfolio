// Год и хронометраж условные для макета. Сверить перед публикацией.
const projects = [
 ['mute',0,2026,'00:52','@eireenindust'],
 ['placeat diis',1,2023,'12:30'],
 ['aspette',2,2026,'01:15'],
 ['aigel — life is comedy',3,2025,'03:42'],
 ['katisha like it',0,2025,'01:04','Smirnov Innokentiy'],
 ['мама',3,2024,'04:12'],
 ['mr sho',0,2025,'00:45'],
 ['bel suono',3,2024,'03:26'],
 ['магнит',0,2025,'00:30'],
 ['leroy',0,2024,'00:40']
]
const instagram = 'https://www.instagram.com/yourcj/'
const external = (url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
const cover = document.querySelector('.cinema')
let ru = false, scrollYWork = 0
const $ = s=>document.querySelector(s)
const tr = (en,r)=>ru?r:en
const num = i=>String(i+1).padStart(2,'0')
const genre = i=>tr(['commercial','short film','fashion','music video'],['реклама','короткий метр','мода','клип'])[projects[i][1]]
const image = (id,alt)=>`<img src="images/${id}.webp" alt="${alt}">`
const strip = i=>`<div class="strip">${[0,1,2].map(n=>`<a href="#project/${i}/${n}">${image('w'+(3*i+n),projects[i][0]+' / '+(n+1))}</a>`).join('')}</div>`
function trackLight(e){
 const x=Math.max(0,Math.min(e.offsetX,this.offsetWidth))+'px'
 const y=Math.max(0,Math.min(e.offsetY,this.offsetHeight))+'px'
 this.style.setProperty('--light-x',x)
 this.style.setProperty('--echo-x',x)
 this.style.setProperty('--light-y',y)
 this.style.setProperty('--echo-y',y)
}
function home(name){
 const video=cover.querySelector('video')
 const title=cover.querySelector('h1')
 const label=document.createElement('span')
 label.textContent=title.dataset.name=name
 title.replaceChildren(label)
 cover.querySelector('p').textContent=tr('director of photography','оператор-постановщик')
 cover.querySelector('#lang').textContent=tr('ru','en')
 if(!video.src)video.src='video/showreel-v2-fhd.mp4'
 return cover
}
// Кадр из тройки или отдельный стилл, вертикальный фокус в процентах.
const covers = [[2,0],['cover',53],['cover',50],[0,13],[0,50],['cover',20],[0,33],[0,50],[1,40],[1,50]]
const stillId=(i,frame)=>frame==='cover'?'cover'+i:'w'+(3*i+Number(frame))
const director=i=>tr('director','режиссёр')+' '+(projects[i][4] || '—')
function work(){
 return projects.map(([title,,year,duration],i)=>{
  const [frame,focus]=covers[i]
  return `<a class="poster" style="--focus:${focus}%" href="#project/${i}/${frame}">
   ${image(stillId(i,frame),'')}
   <span class="credits">
    <strong>${title}</strong><small>${director(i)}</small><small>${genre(i)}</small>
    <small class="timing">${year}<br>${duration}</small>
   </span>
  </a>`
 }).join('')
}
function videoProject(i){
 const katisha=i===4
 const title=katisha?'for KATISHALIKEIT':'MUTE: CO-CRAFTED'
 const credits=katisha?[
  ['Director','Smirnov Innokentiy'],
  ['DOP','Komissar Snezhana'],
  ['Executive producer','Aksenova Anastasiia'],
  ['Compositor','Chernikov Kita'],
  ['Rental','@yourrental']
 ]:[
  ['director idea','eireenindust'],
  ['dop','yourcj'],
  ['producer/1AD','aleksandramgl'],
  ['executive producer','iam_millerrr'],
  ['style','yanaegrashina'],
  ['1AC','andrushihin'],
  ['edit','miketemniy'],
  ['sound','fealmusician'],
  ['color','anton.veselovskii'],
  ['special thanks','tonyskorobogatov kinoarenda_msk']
 ]
 return `<section class="mute-project" lang="en">
  <video playsinline preload="metadata" aria-label="${title}" src="video/${katisha?'katisha':'mute'}.mp4"></video>
  <div class="mute-overlay">
   <div><h1>${title}</h1>${katisha?'':'<p>mute.moscow starring mar4cut katya.shmo</p>'}</div>
   <dl>${credits.map(([role,person])=>`<dt>${role}</dt><dd>${person}</dd>`).join('')}</dl>
  </div>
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
 player.onpointermove=player.onpointerdown=bar.onkeydown=show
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
function render(){
 const name=tr('snezhana komissar','снежана комиссар')
 document.title=name+' — '+tr('director of photography','оператор-постановщик')
 const [page,id,frame]=location.hash.slice(1).split('/')
 const i=Number(id), active=page==='project'?'work':page
 document.documentElement.lang=ru?'ru':'en'
 const links=['photography','work','about & contact'].map((s,k)=>{
 const key=['photos','work','about'][k]
 return `<a href="#${key}" ${key===page?'aria-current="page"':''}>${tr(s,['фото','работы','обо мне'][k])}</a>`
 })
 $('header').innerHTML=links[0]+(page?`<a class="home-link" href="#" aria-label="${tr('home','домой')}">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
   <path d="M3 10 12 2.5 21 10v11H3Z"/>
  </svg></a>`:'')+links[1]
 $('footer').innerHTML=(active==='work'||active==='photos'||active==='about')?'':external(instagram,'instagram')+
  (page?`<button id="lang">${tr('ru','en')}</button>`:'')+links[2]
 const main=$('main')
 main.className=page==='work'?'mosaic':''
 if(page==='work')main.innerHTML=work()
 else if(page==='project' && (i===0||i===4)){
  main.innerHTML=videoProject(i)
  const video=main.querySelector('video')
  setupControls(video.parentElement,video)
  const play=main.querySelector('.mute-play')
  play.onclick=()=>video.paused?video.play():video.pause()
  video.onplay=video.onpause=video.onended=()=>{
   video.classList.toggle('playing',!video.paused)
   play.setAttribute('aria-label',video.paused?'Play':'Pause')
  }
 }
 else if(page==='project' && projects[i]){
 const n=frame===covers[i][0] || [0,1,2].includes(+frame)?frame:1
 main.innerHTML=`<section class="detail"><div class="line"><h2>${projects[i][0]} <small>${genre(i)} · ${projects[i][2]} · ${projects[i][3]}<br>${director(i)}</small></h2><a href="#work" aria-label="${tr('Close','Закрыть')}">×</a></div>${image(stillId(i,n),projects[i][0])}${strip(i)}</section>`
 }else if(page==='photos')photoField(main)
 else if(page==='about'){
  main.innerHTML=`<canvas class="waves" aria-hidden="true"></canvas><section class="bio">
   <div><p>${tr('i’m a cinematographer and a graduate of moscow film school. i shoot commercials, music videos and short films. in cinema, i mostly work as a second camera operator.','я оператор-постановщик, выпускница московской школы кино. снимаю рекламу, клипы и короткий метр. в кино чаще работаю вторым оператором.')}</p><p>${tr('away from set, i shoot film, mostly medium format.','в свободное время фотографирую на плёнку, в основном на средний формат.')}</p>
    <nav class="profiles"><strong>${name}</strong>${external('https://vimeo.com/yourcj','vimeo ↗')}${external('https://www.kinopoisk.ru/name/6828968/',tr('kinopoisk ↗','кинопоиск ↗'))}${external(instagram,'instagram ↗')}</nav>
   </div>
   <img src="images/contact.jpg" width="640" height="640" alt="${name}">
  </section>`
  animateWaves(main.firstElementChild)
 }
 else if(cover.isConnected)home(name)
 else {
  main.replaceChildren(home(name))
  cover.querySelector("video").play().catch(()=>{})
 }
 document.querySelectorAll('header a:not(.home-link),footer a,#lang,.profiles a,.cinema h1,.cinema p').forEach(el=>{
  el.classList.add('text-light')
  el.onpointermove=el.onpointerleave=trackLight
 })
}
function animateWaves(waves){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const pen=waves.getContext('2d')
 let waveFrame,last=0,activity=0,impulse=0,mouseX=0,mouseY=0,targetX=0,targetY=0
 function ripple(now){
  if(!waves.isConnected)return
  if(!reduced.matches)waveFrame=requestAnimationFrame(ripple)
  if(last && now-last<16)return
  const dt=Math.min(.1,(now-last)/1000)
  last=now
  const ease=1-Math.exp(-3.5*dt)
  mouseX+=(targetX-mouseX)*ease
  mouseY+=(targetY-mouseY)*ease
  impulse*=Math.exp(-1.35*dt)
  activity+=(impulse-activity)*ease
  const t=now*.00016
  const radius=Math.min(210,innerWidth*.32)
  pen.clearRect(0,0,innerWidth,innerHeight)
  for(let y=-100;y<innerHeight+100;y+=11){
   const dy=(y-mouseY)/radius
   const phase=y*.012+t
   pen.beginPath()
   for(let x=-100;x<=innerWidth+108;x+=8){
    const dx=(x-mouseX)/radius
    const bend=activity*radius*.30*Math.exp(-dx*dx-dy*dy)
    const wave=23*Math.sin(x*.009+phase)+12*Math.cos(x*.018-y*.015-t*.7)
    const detail=5*Math.sin(x*.034+Math.sin(phase)*3+t)
    pen.lineTo(x+dx*bend,y+wave+detail+(dy-.65)*bend)
   }
   pen.stroke()
  }
 }
 function resize(){
  const ratio=Math.min(devicePixelRatio,2)
  waves.width=innerWidth*ratio
  waves.height=innerHeight*ratio
  pen.scale(ratio,ratio)
  pen.lineCap='round'
  pen.lineWidth=1.8
  pen.setLineDash([.1,4.4])
  const light=pen.createLinearGradient(0,0,innerWidth,0)
  pen.globalAlpha=.68
  light.addColorStop(0,'#ffffff66')
  light.addColorStop(.4,'#ffffff22')
  light.addColorStop(.78,'#ffffffcc')
  light.addColorStop(1,'#ffffff55')
  pen.strokeStyle=light
  cancelAnimationFrame(waveFrame)
  last=0
  ripple(performance.now())
 }
 function track(e){
  if(reduced.matches)return
  if(activity<.01 && impulse<.01){mouseX=e.clientX;mouseY=e.clientY}
  targetX=e.clientX
  targetY=e.clientY
  impulse=1
 }
 resize()
 reduced.onchange=resize
 window.addEventListener('pointermove',track)
 window.addEventListener('resize',resize)
 window.addEventListener('hashchange',()=>{
  cancelAnimationFrame(waveFrame)
  reduced.onchange=null
  window.removeEventListener('pointermove',track)
  window.removeEventListener('resize',resize)
 },{once:true})
}
function photoField(main){
 main.innerHTML='<section class="grid"></section>'
 const grid=main.firstElementChild
 const wrap=(n,size)=>(n%size+size)%size
 let x=0,y=0,size,drag,frame,vx=0,vy=0
 const tiles=Array.from({length:30},()=>{
  const tile=document.createElement('div')
  grid.append(tile)
  return tile
 })
 function draw(){
  tiles.forEach((tile,i)=>{
   const col=Math.floor(x/size)+wrap(i-Math.floor(x/size),6)
   const top=y+wrap(col,2)*Math.round(size/2)
   const row=Math.floor(top/size)+wrap(Math.floor(i/6)-Math.floor(top/size),5)
   const id=wrap(col+5*row,24)
   if(tile.dataset.photo!==String(id)){
    tile.dataset.photo=id
    tile.innerHTML=image('p'+id,tr('photograph ','фотография ')+num(id))
   }
   tile.style.transform='translate3d('+Math.round(col*size-x)+'px,'+Math.round(row*size-top)+'px,0)'
  })
 }
 function resize(){
  size=Math.ceil(Math.max(grid.clientWidth/(grid.clientWidth<700?1.8:3.6),grid.clientHeight/4))
  grid.style.setProperty('--tile',size+'px')
  draw()
 }
 resize()
 const observer=new ResizeObserver(resize)
 observer.observe(grid)
 window.addEventListener('hashchange',()=>observer.disconnect(),{once:true})
 function move(dx,dy){
  x+=dx;y+=dy
  draw()
 }
 grid.onwheel=e=>{
  if(e.ctrlKey)return
  e.preventDefault()
  cancelAnimationFrame(frame)
  const scale=e.deltaMode===1?16:1
  move((e.shiftKey?e.deltaY:e.deltaX)*scale,e.shiftKey?0:e.deltaY*scale)
 }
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
document.onclick=e=>{
 const btn=e.target.closest('button')
 if(e.target.closest('a') && location.hash==='#work')scrollYWork=window.scrollY
 if(btn?.id==='lang'){ru=!ru;render()}
}
document.onkeydown=e=>{
 if(e.key==='Escape'&&location.hash.startsWith('#project'))location.hash='work'
}
history.scrollRestoration='manual'
window.onhashchange=e=>{
 render()
 scrollTo(0,e.oldURL.includes('#project')&&location.hash==='#work'?scrollYWork:0)
}
render()
