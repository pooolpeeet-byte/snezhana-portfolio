const videoURL = name=>'https://storage.yandexcloud.net/snezhanakomissar-video/'+name+'.mp4'
const projects = [
 ['mute',0,'eireen emlyn','mute'],
 ['placeat diis',1,'innokentiy smirnov','placeat'],
 ['aspette',2,'sasha isakova & yegor meshkovoy','aspette'],
 ['aigel — life is comedy',3,'alika yung','aigel'],
 ['katishalikeit',0,'innokentiy smirnov','katisha'],
 ['Nadi Ya - Мама',3,'alika yung','mama'],
 ['mr.sho',0,'innokentiy smirnov','mr-sho'],
 ['bel suono',3,'liza prigozhina','bel-suono'],
 ['магнит',0,'svetlana permyakova','Magnit_mst_CC_v2'],
 ['leroy',0,'snezhana komissar','leroy']
]
const telegram = 'https://t.me/Snezhana_Komissar'
const external = (url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
const cover = document.querySelector('.cinema')
let ru = false, scrollYWork = 0
const $ = s=>document.querySelector(s)
const tr = (en,r)=>ru?r:en
const num = i=>String(i+1).padStart(2,'0')
const genre = i=>tr(['commercial','short film','fashion','music video'],['реклама','короткий метр','мода','клип'])[projects[i][1]]
const image = (id,alt)=>`<img src="images/${id}.webp" alt="${alt}">`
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
 if(!video.src)video.src=videoURL('showreel-v2-fhd')
 return cover
}
// Кадр из тройки или отдельный стилл, вертикальный фокус в процентах.
const covers = [[2,0],['cover',53],['cover',50],[0,13],[0,50],['cover',20],[0,33],[0,50],[1,40],[1,50]]
const stillId=(i,frame)=>frame==='cover'?'cover'+i:'w'+(3*i+Number(frame))
const director=i=>tr('dir: ','режиссёр: ')+projects[i][2]
function work(){
 return projects.map(([title],i)=>{
  const [frame,focus]=covers[i]
  return `<a class="poster" style="--focus:${focus}%" href="${projectPath(i)}" data-page="project/${i}">
   ${image(stillId(i,frame),'')}
   <span class="credits">
    <strong>${title}</strong><small>${genre(i)}</small><small>${director(i)}</small>
   </span>
  </a>`
 }).join('')
}
function videoProject(i){
 const katisha=i===4
 const magnit=i===8
 const [name,,directorName,file]=projects[i]
 const src=videoURL(file)
 const title=magnit?tr('MAGNIT','МАГНИТ'):katisha?'for KATISHALIKEIT':i===0?'MUTE: CO-CRAFTED':name
 const credits=magnit?[[tr('DOP','оператор-постановщик'),tr('Snezhana Komissar','Снежана Комиссар')]]:katisha?[
  ['Director','Smirnov Innokentiy'],
  ['DOP','Komissar Snezhana'],
  ['Executive producer','Aksenova Anastasiia'],
  ['Compositor','Chernikov Kita'],
  ['Rental','@yourrental']
 ]:i===0?[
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
 ]:[[tr('Director','режиссёр'),directorName],[tr('DOP','оператор-постановщик'),tr('Snezhana Komissar','Снежана Комиссар')]]
 return `<section class="mute-project" lang="${!katisha&&i!==0&&ru?'ru':'en'}">
  <video playsinline preload="metadata" aria-label="${title}" src="${src}"></video>
  <div class="mute-overlay">
   <div><h1>${title}</h1>${i!==0?'':'<p>mute.moscow starring mar4cut katya.shmo</p>'}</div>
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
 const [page,id]=route.split('/')
 const i=Number(id), active=page==='project'?'work':page
 const hasPlayer=page==='project' && Boolean(projects[i])
 document.documentElement.lang=ru?'ru':'en'
 const links=['photography','work','about | contact'].map((s,k)=>{
 const key=['photos','work','about'][k]
 return `<a href="/${key}/" data-page="${key}" ${key===page?'aria-current="page"':''}>${tr(s,['фото','работы','обо мне | контакты'][k])}</a>`
 })
 $('header').innerHTML=links[0]+(page?`<a class="home-link" href="/" data-page="" aria-label="${tr('home','домой')}">
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
   <path d="M3 10 12 2.5 21 10v11H3Z"/>
  </svg></a>`:'')+links[1]
 const navigation=links[2]+((active==='work'||active==='photos')?'':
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
  const play=main.querySelector('.mute-play')
  play.onclick=()=>video.paused?video.play():video.pause()
  video.onplay=video.onpause=video.onended=()=>{
   video.classList.toggle('playing',!video.paused)
   play.setAttribute('aria-label',video.paused?'Play':'Pause')
  }
 }else if(page==='photos')photoField(main)
 else if(page==='about'){
  main.innerHTML=`<section class="bio">
   <img src="images/p17.webp" width="1200" height="1200" alt="${tr('Snezhana Komissar with a film camera','Снежана Комиссар с плёночной камерой')}">
   <div><p>${tr('my name is Snezhana Komissar. i’m a cinematographer based in Moscow. my portfolio includes projects shot in Russia and abroad.','меня зовут Снежана Комиссар, я оператор-постановщик, живу и работаю в Москве, в моём портфолио представлены проекты, созданные как в России, так и за её пределами.')}</p><p>${tr('i work on narrative films, commercials and music videos. i try to get a feel for each story and find a visual language of its own.','работаю над игровыми, рекламными и музыкальными проектами, стремясь почувствовать характер каждой истории и найти для неё собственный визуальный язык.')}</p><p>${tr('documentary photography shapes my style and helps me explore a question i keep coming back to: what makes everyday life beautiful?','развитию моего творческого стиля способствует увлечение документальной фотографией, благодаря которой я отвечаю себе на вопрос «что есть красота каждодневности».')}</p><p>${tr('here you’ll find my cinematography and photography projects.','на сайте представлены мои операторские работы и фотографические проекты.')}</p>
    <nav class="profiles"><span class="profile-frame" aria-hidden="true"></span><strong>${name}</strong>${external('https://vimeo.com/yourcj','vimeo')}${external('https://www.instagram.com/yourcj/','instagram')}${external('https://www.kinopoisk.ru/name/6828968/',tr('kinopoisk','кинопоиск'))}<a href="mailto:your.cj@yandex.ru">your.cj@yandex.ru</a></nav>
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
 else if(cover.isConnected)home(name)
 else {
  main.replaceChildren(home(name))
  cover.querySelector("video").play().catch(()=>{})
 }
 document.querySelectorAll('header a:not(.home-link),footer a,#lang,.profiles a,.profiles strong,.bio p,.cinema h1,.cinema p').forEach(el=>{
  el.classList.add('text-light')
  el.onpointermove=el.onpointerleave=trackLight
 })
}
function photoField(main){
 main.innerHTML='<section class="grid"></section>'
 const grid=main.firstElementChild
 const wrap=(n,size)=>(n%size+size)%size
 let x=0,y=0,size,drag,frame,vx=0,vy=0,scale=1,gestureScale
 const photos=[
  0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15,
  16, 17, 20, 21, 22, 23, 24, 25, 26, 27, 28, 30, 31, 33, 34,
  36, 37, 38, 39, 40, 44, 45, 46, 47, 48, 50, 51, 52, 54, 55,
  56, 57, 58, 59, 60, 61, 66, 67, 69, 70, 71, 72, 73, 74, 80,
  81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 92, 94, 96, 97, 98,
  99, 100, 101, 102, 103, 104, 110, 112, 113, 114, 115, 116, 117, 118, 119,
  120, 122, 123, 124, 125, 127, 129, 130, 131, 132, 136, 137, 138, 139, 141,
  142, 143, 146, 147, 148, 152, 153, 154, 157, 158, 159, 160, 161, 162, 163,
  166, 167, 168, 169, 170, 171, 173, 175, 177, 182, 183, 184
 ]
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
   const index=wrap(col+7*row,photos.length)
   const id=photos[index]
   if(tile.dataset.photo!==String(id)){
    tile.dataset.photo=id
    tile.innerHTML=image('p'+id,tr('photograph ','фотография ')+num(index))
   }
   tile.style.transform='translate3d('+Math.round(col*size-x)+'px,'+Math.round(row*size-top)+'px,0)'
  })
 }
 function resize(){
  const width=grid.clientWidth, height=grid.clientHeight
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
const projectSlugs='mute placeat aspette aigel katisha mama mr-sho bel-suono magnit leroy'.split(' ')
const projectPath=i=>projectSlugs[i]?'/'+projectSlugs[i]+'/':'/#project/'+i
let route=''
function navigate(next,push=false){
 const previous=route
 if(previous==='work')scrollYWork=window.scrollY
 window.dispatchEvent(new Event('pagechange'))
 route=next
 const path=route.startsWith('project/')?projectPath(Number(route.split('/')[1])):route?'/'+route+'/':'/'
 if(location.protocol!=='file:')history[push?'pushState':'replaceState'](null,'',path.includes('#')?path:path+location.search)
 render()
 scrollTo(0,previous.startsWith('project/')&&route==='work'?scrollYWork:0)
}
function readRoute(){
 const slug=location.pathname.split('/')[1].replace(/\.html$/,'')
 const project=projectSlugs.indexOf(slug)
 const next=location.hash.slice(1)||(project>=0?'project/'+project:slug.replace('project-','project/'))
 const [page,id]=next.split('/')
 navigate(page==='project'&&projects[Number(id)]?'project/'+Number(id):
  ['photos','work','about'].includes(page)?page:'')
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
 if(e.key==='Escape'&&route.startsWith('project/'))navigate('work',true)
}
history.scrollRestoration='manual'
window.onpopstate=readRoute
readRoute()
