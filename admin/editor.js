const AUTH_URL='https://functions.yandexcloud.net/d4es6f8g8ekns50apvsr'
const SESSION_KEY='portfolio-editor-session-v2'
let token, authenticated=false, loaded=false
try{token=sessionStorage.getItem(SESSION_KEY)}catch{}
async function api(action,fields={}){
 const response=await fetch(AUTH_URL,{method:'POST',headers:{'Content-Type':'application/json',...(token?{'X-Portfolio-Session':token}:{})},body:JSON.stringify({action,...fields}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)})
 const result=await response.json()
 if(!response.ok){
  if(response.status===401 && action!=='login')showLogin('Сессия истекла. Войди снова, черновик сохранён.')
  throw Error(result.error||'Ошибка авторизации.')
 }
 return result
}
function showLogin(message=''){
 token=null; authenticated=false;clearSession()
 $('#loginform').hidden=false;$('#logout').hidden=true
 $('main').hidden=true;$('.toolbar').hidden=true;$('footer').hidden=true
 $('#source').textContent='Авторизуйся для работы с портфолио'
 $('#loginstatus').textContent=message
 if(typeof refresh==='function')refresh()
}
async function showEditor(){
 authenticated=true
 $('#loginform').hidden=true;$('#logout').hidden=false
 $('.toolbar').hidden=false;$('footer').hidden=false
 if(!loaded){
  try{
   const latest=await current();data=latest.data;version=latest.version
   $('#source').textContent=version?'Текущая версия сайта':'Первая публикация · материалы сайта'
  }catch{
   data=structuredClone(portfolioContent)
   $('#source').textContent='Пробный режим. Нет связи с хранилищем.'
  }
  loaded=true;draw()
 }else{
  $('main').hidden=false;$('#source').textContent='Редактор авторизован'
 }
 refresh()
}
const signedClient={async fetch(url,options){
 const target=new URL(url)
 if(!target.href.startsWith(bucketURL)||options.method!=='PUT')throw Error('Недопустимый адрес записи.')
 const size=typeof options.body==='string'?new TextEncoder().encode(options.body).length:options.body.size
 const signed=await api('sign',{key:target.href.slice(bucketURL.length),size})
 const putURL=new URL(signed.url)
 if(putURL.origin!==target.origin||putURL.pathname!==target.pathname)throw Error('Неверный адрес загрузки.')
 return fetch(putURL.href,{method:'PUT',body:options.body,headers:signed.headers,credentials:'omit',cache:'no-store'})
}}

function clearSession(){try{sessionStorage.removeItem(SESSION_KEY)}catch{}}

const $=selector=>document.querySelector(selector)
const status=message=>$('#status').textContent=message
const pending=new Map()
const dialog=$('dialog')
let data, version, dirty=false, busy=false, processing=0
function element(tag,text){
 const node=document.createElement(tag)
 if(text!==undefined)node.textContent=text
 return node
}
function refresh(){
 $('#publish').disabled=!authenticated || !dirty || busy || processing>0 || version===undefined
}
function changed(){
 dirty=true
 status(version===undefined?'Пробный режим · публикация недоступна':'Есть неопубликованные изменения')
 refresh()
}
window.onbeforeunload=event=>{
 if(dirty || busy){event.preventDefault();event.returnValue=true}
}
// Bump editor.js?v in both admin pages with each editor release.
const editorVersion=new URL(import.meta.url).searchParams.get('v')
let checking=false
async function checkUpdates(){
 if(checking || busy || processing || document.hidden)return
 checking=true
 try{
  const url=new URL(location.href)
  url.searchParams.set('check',Date.now())
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(6000)})
  if(!response.ok)return
  const next=(await response.text()).match(/src="editor\.js\?v=([\d-]+)"/)?.[1]
  const upgrade=next && next.localeCompare(editorVersion,'en',{numeric:true})>0
  const previous=version
  const updated=!upgrade && loaded && authenticated && (await current()).version!==previous
  if(busy || processing || previous!==version || (!upgrade && !updated))return
  if(dirty){
   status('Есть обновление. Черновик оставлен в этой вкладке. Открой актуальную админку в новой вкладке для сверки.')
   return
  }
  if(upgrade)location.replace(url)
  else location.reload()
 }catch{ /* Keep the open editor usable offline. */ }
 finally{checking=false}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpdates()})
window.addEventListener('pageshow',event=>{if(event.persisted)checkUpdates()})
checkUpdates()
function selectTab(id){
 $('.editor-languages').hidden=id==='gallery'
 for(const section of document.querySelectorAll('main section'))section.hidden=section.id!==id
 for(const button of document.querySelectorAll('nav button'))button.setAttribute('aria-pressed',button.dataset.tab===id)
}
for(const button of document.querySelectorAll('nav button'))button.onclick=()=>selectTab(button.dataset.tab)
selectTab('works')
const languageButtons=document.querySelectorAll('[data-language]')
for(const button of languageButtons)button.onclick=()=>{
 document.body.dataset.editorLanguage=button.dataset.language
 for(const box of $('#list').querySelectorAll('details'))box.dispatchEvent(new Event('languagechange'))
 for(const option of languageButtons)option.setAttribute('aria-pressed',String(option===button))
 for(const select of $('#list').querySelectorAll('.project-category'))refreshCategories(select)
}
function refreshCategories(select){
 const selected=select.selectedIndex
 const languageIndex=document.body.dataset.editorLanguage==='ru'?1:0
 const options=categoryList(data.customCategories).map((names,index)=>{
  const name=names[languageIndex]
  const label=index<defaultCategories.length?name[0].toUpperCase()+name.slice(1):name
  return element('option',label)
 })
 const add=element('option','+ Добавить категорию…')
 add.value=''
 select.replaceChildren(...options,add)
 select.selectedIndex=selected
}
function addCategory(select,item){
 const categoryDialog=$('#category-dialog')
 const form=categoryDialog.querySelector('form')
 form.reset()
 form.onsubmit=event=>{
  event.preventDefault()
  if(event.submitter?.value==='cancel')return categoryDialog.close()
  const ru=$('#category-ru').value.trim(), en=$('#category-en').value.trim()
  if(!ru||!en)return (ru?$('#category-en'):$('#category-ru')).focus()
  const categories=categoryList(data.customCategories)
  const existing=categories.findIndex(([english,russian])=>
   english.toLowerCase()===en.toLowerCase()&&russian.toLowerCase()===ru.toLowerCase())
  if(existing>=0)item.genre=existing
  else{
   item.genre=categories.length
   data.customCategories??=[]
   data.customCategories.push([en,ru])
   for(const category of $('#list').querySelectorAll('.project-category'))refreshCategories(category)
  }
  select.selectedIndex=item.genre
  categoryDialog.close()
  changed()
 }
 categoryDialog.showModal()
}
function field(parent,title,node){
 const label=element('label',title)
 label.append(node)
 parent.append(label)
 return node
}
function edit(parent,object,key,title,area=false,language){
 const input=field(parent,title,element(area?'textarea':'input'))
 if(language){
  input.parentElement.dataset.textLanguage=language
  input.lang=language
 }
 const paragraphs=Array.isArray(object[key])
 input.value=paragraphs?object[key].join('\n\n'):object[key]||''
 input.oninput=()=>{
  object[key]=paragraphs?input.value.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean):input.value
  changed()
 }
 return input
}
function editCredits(parent,item,key,language){
 const group=element('fieldset')
 group.dataset.textLanguage=language
 group.append(element('legend','Титры'))
 const ownRows=creditRows(item[key])
 const inheritedRows=language==='ru'&&!ownRows.length?creditRows(item.credits):[]
 const hint=language==='en'?'Если оставить пустыми, будут показаны автоматические титры.'
  :inheritedRows.length?'Сейчас используются титры EN. Измени строки, чтобы сохранить отдельную версию RU.'
  :'Если оставить пустыми, будут показаны титры EN.'
 const help=element('p',hint)
 group.append(help)
 const list=element('div')
 const add=element('button','+ Добавить строку')
 add.type='button'
 const save=()=>{
  item[key]=[...list.children].map(row=>[...row.querySelectorAll('input')].map(input=>input.value.trim()))
   .filter(([role,person])=>role||person)
  if(language==='ru')help.textContent='Если оставить пустыми, будут показаны титры EN.'
  changed()
 }
 const appendRow=([role,person]=['',''])=>{
  const row=element('div')
  row.className='credit-row'
  const roleInput=field(row,'Роль',element('input'))
  const personInput=field(row,'Имя',element('input'))
  roleInput.lang=personInput.lang=language
  roleInput.value=role
  personInput.value=person
  roleInput.oninput=personInput.oninput=save
  const remove=element('button','Удалить')
  remove.type='button'
  remove.onclick=()=>{
   row.remove()
   save()
   const next=list.querySelector('input')||add
   next.focus()
  }
  row.append(remove)
  list.append(row)
  return roleInput
 }
 const rows=ownRows.length?ownRows:inheritedRows
 if(rows.length)rows.forEach(appendRow)
 else appendRow()
 add.onclick=()=>appendRow().focus()
 group.append(list,add)
 parent.append(group)
}
function remember(blob,id='upload-'+crypto.randomUUID()){
 discard(id)
 pending.set(id,{blob,url:URL.createObjectURL(blob)})
 return id
}
function discard(id){
 if(pending.has(id)){
  URL.revokeObjectURL(pending.get(id).url)
  pending.delete(id)
 }
}
async function encodeImage(file,type,x=.5,y=.5){
 const img=await createImageBitmap(file)
 const canvas=element('canvas')
 const jpeg=type==='image/jpeg'
 const scale=jpeg?Math.max(1200/img.width,675/img.height):Math.min(1,1800/Math.max(img.width,img.height))
 const width=Math.max(1,Math.round(img.width*scale))
 const height=Math.max(1,Math.round(img.height*scale))
 canvas.width=jpeg?1200:width
 canvas.height=jpeg?675:height
 const context=canvas.getContext('2d')
 if(jpeg){
  context.fillStyle='#111'
  context.fillRect(0,0,canvas.width,canvas.height)
 }
 context.drawImage(img,(canvas.width-width)*x,(canvas.height-height)*y,width,height)
 img.close()
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,.9))
 if(blob?.type!==type)throw Error('Не удалось подготовить изображение.')
 return blob
}
async function convert(file,type='image/webp',id){
 return remember(await encodeImage(file,type),id)
}
function files(input,handler){
 input.type='file'
 input.accept='image/*'
 input.onchange=async()=>{
  processing++
  input.disabled=true
  refresh()
  try{for(const file of Array.from(input.files))await handler(file)}
  catch(e){status(e.message)}
  finally{input.value='';input.disabled=false;processing--;refresh()}
 }
}
function mediaPicker(parent,label,currentId,accept,handler,emptyStatus='Файл не добавлен'){
 const input=element('input'), picker=element('button')
 const fileStatus=element('span')
 fileStatus.setAttribute('role','status')
 const update=filename=>{
  picker.textContent=(currentId()?'Заменить ':'Выбрать ')+label
  const upload=pending.get(currentId())
  fileStatus.textContent=upload?(filename||upload.filename||upload.blob.name||'Файл')+' · готово к публикации'
   :currentId()?'Файл опубликован':emptyStatus
 }
 input.hidden=true
 picker.type='button'
 picker.onclick=()=>input.click()
 update()
 const upload=element('div')
 upload.className='media-upload'
 upload.append(picker,fileStatus,input)
 parent.append(upload)
 files(input,async file=>{
  picker.disabled=true
  try{
   if(await handler(file)!==false)update(file.name)
  }finally{picker.disabled=false}
 })
 input.accept=accept
}
function editorPhotoURL(id){
 return pending.get(id)?.url||(id.startsWith('upload-')?photoURL(id):'../'+photoURL(id))
}
function photo(parent,title,item,key,thumb){
 const img=element('img')
 img.alt=title
 img.loading='lazy'
 const set=id=>{
  const url=editorPhotoURL(id)
  img.src=url
  if(thumb)thumb.src=url
 }
 if(item[key])set(item[key])
 parent.append(img)
 const label=key==='cover'?'обложку':'портрет'
 mediaPicker(parent,label,()=>item[key],'image/*',async file=>{
  const id=await convert(file)
  pending.get(id).filename=file.name
  discard(item[key])
  item[key]=id
  set(id)
  changed()
 })
 return img
}
async function choosePreviewCrop(file){
 const crop=element('dialog')
 crop.setAttribute('aria-label','Кадрирование превью')
 const form=element('form')
 form.method='dialog'
 const sample=element('div')
 sample.className='share-card'
 const image=element('img')
 image.alt='Область превью 16:9'
 const source=URL.createObjectURL(file)
 try{
  image.src=source
  await image.decode()
  sample.append(image)
  form.append(element('h2','Кадрирование превью 16:9'),sample)
  const position=field(form,image.naturalWidth/image.naturalHeight>16/9
   ?'Положение кадра по горизонтали':'Положение кадра по вертикали',element('input'))
  position.type='range'
  position.min=0
  position.max=100
  position.value=50
  position.parentElement.hidden=image.naturalWidth*9===image.naturalHeight*16
  const horizontal=image.naturalWidth*9>image.naturalHeight*16
  const update=()=>{image.style.objectPosition=horizontal?position.value+'% 50%':'50% '+position.value+'%'}
  position.oninput=update
  update()
  const actions=element('div')
  actions.className='dialog-actions'
  for(const [text,value] of [['Отмена','cancel'],['Применить','apply']]){
   const button=element('button',text)
   button.type='submit'
   button.value=value
   actions.append(button)
  }
  form.append(actions)
  crop.append(form)
  document.body.append(crop)
  await new Promise(resolve=>{
   crop.addEventListener('close',resolve,{once:true})
   crop.showModal()
  })
  if(crop.returnValue==='apply'){
   const fraction=Number(position.value)/100
   return await encodeImage(file,'image/jpeg',horizontal?fraction:.5,horizontal ? .5 : fraction)
  }
 }finally{
  crop.remove()
  URL.revokeObjectURL(source)
 }
}
function sharePreview(parent,key){
 const group=element('details')
 group.className='share-preview'
 group.append(element('summary','Превью ссылки'))
 const sample=element('article')
 sample.className='share-card'
 const image=element('img')
 image.alt=''
 image.loading='lazy'
 const text=element('div')
 text.className='share-card-text'
 const title=element('strong')
 const description=element('p')
 text.append(element('small','Snezhana Komissar'),title,description)
 sample.append(image,text)
 group.append(sample)
 const previewId=()=>data.sharePreviews?.includes(key)?'preview-'+key:''
 const update=()=>{
  const card=shareCard(data,key)
  const pendingImage=pending.get(previewId())?.url
  const draftCover=key.startsWith('project-')&&!previewId()
   ?pending.get(data.projects[Number(key.slice(8))]?.cover)?.url:null
  const src=pendingImage||draftCover||card.image.replace(siteOrigin+'previews/','../previews/')
  if(image.getAttribute('src')!==src)image.src=src
  title.textContent=card.title
  description.textContent=card.description
 }
 const fields=data.shareText?.[key]||{title:'',description:''}
 const inputs={}
 for(const [name,label,maxLength] of [['title','Заголовок ссылки',100],['description','Описание ссылки',240]]){
  const input=field(group,label,element(name==='title'?'input':'textarea'))
  input.maxLength=maxLength
  inputs[name]=input
  input.oninput=()=>{
   fields[name]=input.value
   data.shareText??={}
   data.shareText[key]=fields
   update()
   changed()
  }
 }
 mediaPicker(group,'превью',previewId,'image/*',async file=>{
  const blob=await choosePreviewCrop(file)
  if(!blob)return false
  const id=remember(blob,'preview-'+key)
  pending.get(id).filename=file.name
  data.sharePreviews??=[]
  if(!data.sharePreviews.includes(key))data.sharePreviews.push(key)
  update()
  changed()
 },'')
 if(data.sharePages?.includes(key)){
  const copy=element('button','Копировать ссылку')
  copy.type='button'
  copy.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(sharePageURL(key))
    copy.textContent='Ссылка скопирована'
   }catch{
    status('Скопируй адрес из поля ссылки.')
   }
  }
  const link=field(group,'Ссылка для отправки',element('input'))
  link.value=sharePageURL(key)
  link.readOnly=true
  link.onclick=()=>link.select()
  group.append(copy)
 }else group.append(element('p','Отдельная ссылка появится после публикации.'))
 const fillDefaults=()=>{
  const card=shareCard(data,key)
  for(const [name,input] of Object.entries(inputs))input.value=fields[name].trim()?fields[name]:card[name]
 }
 fillDefaults()
 group.ontoggle=()=>{
  if(group.open){
   fillDefaults()
   update()
  }
 }
 parent.append(group)
}
function video(container,item,isTeaser=false){
 const parent=element('details')
 parent.className='player-section'
 parent.open=true
 parent.append(element('summary','Плеер'))
 container.append(parent)
 const label=isTeaser?'тизер':'видео'
 const defaultTeaser=isTeaser&&item.video===defaultHomeTeaser
 const player=element('video')
 player.controls=true
 player.preload='none'
 player.playsInline=true
 const poster=defaultTeaser?'images/home-teaser-first-frame.webp':projectPosterURL(item)
 const existingPoster=item.poster?editorPhotoURL(item.poster):poster?'../'+poster:''
 if(existingPoster)player.poster=existingPoster
 if(defaultTeaser)player.src='../video/showreel-web.mp4?v=2'
 else if(item.video)player.src=pending.get(item.video)?.url||videoURL(item.video)
 parent.append(player)
 mediaPicker(parent,label,()=>item.video,'video/mp4,.mp4',async file=>{
  if(!/\.mp4$/i.test(file.name)||!file.size||file.size>5*1024**3)throw Error('Выбери MP4 размером до 5 ГиБ.')
  const test=element('video')
  const url=URL.createObjectURL(file)
  let poster
  const timeout=AbortSignal.timeout(20000)
  try{
   await new Promise((ok,fail)=>{
    test.preload='auto'
    test.onloadedmetadata=()=>{if(!test.videoWidth)fail(Error('Нет видеодорожки.'))}
    test.onloadeddata=ok
    test.onerror=()=>fail(Error('Видео не открывается. Проверь экспорт MP4.'))
    timeout.addEventListener('abort',()=>fail(Error('Не удалось прочитать первый кадр видео.')),{once:true})
    test.src=url
   })
   const canvas=element('canvas')
   const scale=Math.min(1,1920/Math.max(test.videoWidth,test.videoHeight))
   canvas.width=Math.max(1,Math.round(test.videoWidth*scale))
   canvas.height=Math.max(1,Math.round(test.videoHeight*scale))
   canvas.getContext('2d').drawImage(test,0,0,canvas.width,canvas.height)
   poster=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
   if(poster?.type!=='image/webp')throw Error('Не удалось сохранить первый кадр видео.')
  }finally{URL.revokeObjectURL(url)}
  discard(item.poster)
  item.poster=remember(poster)
  player.poster=editorPhotoURL(item.poster)
  discard(item.video)
  item.video=remember(file)
  player.src=pending.get(item.video).url
  changed()
 })
 const bitrate=isTeaser?'3,5–4':'6–8'
 const audio=isTeaser?'без звука':'звук AAC'
 parent.append(element('p',`MP4 · H.264 · ${audio} · Рекомендуемый битрейт для Full HD — ${bitrate} Мбит/с`))
 return parent
}
function refreshOrderButtons(){
 const rows=[...$('#list').children]
 rows.forEach((row,index)=>{
  row.querySelector('[data-move="-1"]').disabled=index===0
  row.querySelector('[data-move="1"]').disabled=index===rows.length-1
 })
}
function saveProjectOrder(){
 data.projectOrder=[...$('#list').children].map(row=>Number(row.dataset.projectId))
 refreshOrderButtons()
 changed()
}
let draggedProject
function checkProjectAddresses(){
 let invalid
 for(const field of $('#list').querySelectorAll('input.project-slug')){
  const id=Number(field.closest('[data-project-id]').dataset.projectId)
  const error=slugError(data.projects,id)
  const preview=field.nextElementSibling
  field.setAttribute('aria-invalid',String(Boolean(error)))
  preview.classList.toggle('error',Boolean(error))
  preview.textContent=error||siteOrigin+projectPathFor(data.projects[id],id).slice(1)
  if(error&&!invalid)invalid=field
 }
 return invalid
}
function editProjectAddress(box,item,index){
 const input=field(box,'Адрес проекта',element('input'))
 const preview=element('span',siteOrigin+projectPathFor(item,index).slice(1))
 preview.id='project-url-'+index
 preview.className='project-url'
 input.parentElement.append(preview)
 input.className='project-slug'
 input.setAttribute('aria-describedby',preview.id)
 input.maxLength=80
 input.spellcheck=false
 input.autocapitalize='none'
 input.placeholder=projectSlugs[index]||'new-film'
 input.value=item.slug||''
 const published=item.slug
 const aliases=item.aliases||[]
 input.oninput=()=>{
  const slug=input.value.trim().toLowerCase()
  if(slug)item.slug=slug
  else delete item.slug
  const previous=new Set(aliases)
  if(published)previous.add(published)
  previous.delete(slug)
  if(previous.size)item.aliases=[...previous]
  else delete item.aliases
  checkProjectAddresses()
  changed()
 }
 input.onblur=()=>{input.value=item.slug||''}
}
function project(item){
 if(item.titleRu===undefined){
  item.titleRu=item.title
  if(item.playerTitle && !item.playerTitleRu)item.playerTitleRu=item.playerTitle
 }
 const currentTitle=()=>document.body.dataset.editorLanguage==='ru'?item.titleRu:item.title
 const box=element('details'), summary=element('summary'), thumb=element('img'), title=element('span',item.title||'Новый проект')
 const handle=element('span','⠿')
 handle.className='drag-handle'
 handle.title='Перетащить проект'
 handle.setAttribute('aria-hidden','true')
 handle.draggable=true
 handle.ondragstart=event=>{
  draggedProject=box
  event.dataTransfer.effectAllowed='move'
  event.dataTransfer.setData('text/plain',box.dataset.projectId)
  event.dataTransfer.setDragImage(summary,16,16)
 }
 handle.ondragend=()=>{
  draggedProject=null
  $('#list').querySelector('[data-drop]')?.removeAttribute('data-drop')
 }
 summary.ondragover=event=>{
  if(!draggedProject||draggedProject===box)return
  event.preventDefault()
  event.dataTransfer.dropEffect='move'
  const {top,height}=summary.getBoundingClientRect()
  summary.dataset.drop=event.clientY<top+height/2?'before':'after'
 }
 summary.ondragleave=event=>{
  if(!summary.contains(event.relatedTarget))delete summary.dataset.drop
 }
 summary.ondrop=event=>{
  if(!draggedProject||!summary.dataset.drop)return
  event.preventDefault()
  box[summary.dataset.drop](draggedProject)
  delete summary.dataset.drop
  saveProjectOrder()
 }
 summary.append(handle,thumb,title)
 box.append(summary)
 const index=data.projects.indexOf(item)
 box.dataset.projectId=index
 const controls=element('div')
 controls.className='project-order'
 for(const [delta,label] of [[-1,'↑ Выше'],[1,'↓ Ниже']]){
  const button=element('button',label)
  button.dataset.move=delta
  button.onclick=()=>{
   const neighbor=delta<0?box.previousElementSibling:box.nextElementSibling
   if(!neighbor)return
   if(delta<0)neighbor.before(box)
   else neighbor.after(box)
   saveProjectOrder()
   const focusButton=button.disabled?controls.querySelector('button:not(:disabled)'):button
   focusButton?.focus()
  }
  controls.append(button)
 }
 const visibility=element('button')
 visibility.type='button'
 const updateVisibility=()=>{
  visibility.textContent=item.hidden?'Показать на сайте':'Скрыть с сайта'
  title.textContent=(currentTitle()||'Новый проект')+(item.hidden?' · скрыт':'')
 }
 visibility.onclick=()=>{
  item.hidden=!item.hidden
  updateVisibility()
  changed()
 }
 updateVisibility()
 controls.append(visibility)
 box.append(controls)
 box.addEventListener('languagechange',updateVisibility)
 for(const [language,key] of [['en','title'],['ru','titleRu']]){
  edit(box,item,key,'Название карточки',false,language).addEventListener('input',updateVisibility)
 }
 editProjectAddress(box,item,index)
 edit(box,item,'director','Режиссёр')
 const genre=field(box,'Категория',element('select'))
 genre.className='project-category'
 refreshCategories(genre)
 genre.selectedIndex=item.genre
 genre.onchange=()=>{
  if(genre.selectedIndex===genre.options.length-1){
   genre.selectedIndex=item.genre
   return addCategory(genre,item)
  }
  item.genre=genre.selectedIndex
  changed()
 }
 const coverPreview=photo(box,'Обложка',item,'cover',thumb)
 coverPreview.className='cover-preview'
 const focus=field(box,'Кадрирование обложки',element('input'))
 focus.type='range'
 focus.value=item.focus
 const previewCrop=()=>{
  thumb.style.objectPosition=coverPreview.style.objectPosition='50% '+focus.value+'%'
 }
 previewCrop()
 focus.oninput=()=>{
  item.focus=Number(focus.value)
  previewCrop()
  changed()
 }
 const playerSection=video(box,item)
 edit(playerSection,item,'playerTitle','Заголовок в плеере · по умолчанию название карточки',false,'en')
 edit(playerSection,item,'playerTitleRu','Заголовок в плеере · по умолчанию название карточки',false,'ru')
 edit(playerSection,item,'description','Подпись под заголовком')
 editCredits(playerSection,item,'credits','en')
 editCredits(playerSection,item,'creditsRu','ru')
 const remove=element('button','Удалить проект')
 remove.className='delete-project'
 remove.onclick=()=>{
  if(processing||busy)return status('Дождись завершения обработки файлов.')
  if(!window.confirm('Удалить проект «'+(currentTitle()||'Новый проект')+'» из портфолио? Это вступит в силу после публикации. Медиафайлы останутся в хранилище.'))return
  const index=data.projects.indexOf(item)
  if(index<0)return
  // Preserve the slot: existing public project URLs and legacy links use the index.
  data.projects[index]={deleted:true}
  discard(item.cover);discard(item.video);discard(item.poster);discard('preview-project-'+index)
  const key='project-'+index
  if(data.sharePreviews)data.sharePreviews=data.sharePreviews.filter(value=>value!==key)
  if(data.sharePages)data.sharePages=data.sharePages.filter(value=>value!==key)
  if(data.shareText)delete data.shareText[key]
  box.remove();refreshOrderButtons();checkProjectAddresses();changed()
 }
 box.append(remove)
 sharePreview(box,'project-'+index)
 $('#list').append(box)
 refreshOrderButtons()
 return box
}
let selectedPhoto=null, draggedPhoto=null
const newPhotos=new Set()
function swapPhotos(from,to){
 if(processing||busy)return status('Дождись завершения обработки файлов.')
 selectedPhoto=null
 if(from!==to){
  [data.photos[from],data.photos[to]]=[data.photos[to],data.photos[from]]
  gallery()
  changed()
 }else{
  renderPhotoSelection()
 }
}
function renderPhotoSelection(){
 for(const button of $('#gallery').querySelectorAll('button[data-photo-index]')){
  button.setAttribute('aria-pressed',String(Number(button.dataset.photoIndex)===selectedPhoto))
 }
}
function draggablePhoto(node,index){
 node.draggable=true
 node.ondragstart=event=>{
  if(processing||busy)return event.preventDefault()
  draggedPhoto=index
  event.dataTransfer.effectAllowed='move'
  event.dataTransfer.setData('text/plain',String(index))
 }
 node.ondragend=()=>{
  draggedPhoto=null
  $('#photo-layout').querySelector('.photo-drop')?.classList.remove('photo-drop')
 }
}
function photoLayout(){
 const layout=$('#photo-layout')
 layout.replaceChildren()
 for(let row=0;row<6;row++){
  for(let col=-1;col<=5;col++){
   const index=galleryPhotoIndex(col,row,data.photos.length)
   const id=data.photos[index]
   const slot=element('button')
   slot.type='button'
   slot.dataset.photoIndex=index
   slot.setAttribute('aria-label','Фото '+(index+1)+', ряд '+(row+1)+', колонка '+(col+2))
   slot.classList.toggle('photo-edge',col===-1||col===5)
   const img=element('img')
   img.alt=''
   img.draggable=false
   img.src=editorPhotoURL(id)
   slot.append(img)
   if(newPhotos.has(id)){
    const badge=element('span','Новое')
    badge.className='new-photo-badge'
    slot.classList.add('new-photo')
    slot.setAttribute('aria-label','Новое '+slot.getAttribute('aria-label').toLowerCase())
    slot.append(badge)
   }
   draggablePhoto(slot,index)
   slot.onclick=()=>{
    if(selectedPhoto===null){
     selectedPhoto=index
     renderPhotoSelection()
    }else{
     const position=[...layout.children].indexOf(slot)
     swapPhotos(selectedPhoto,index)
     layout.children[position]?.focus()
    }
   }
   slot.ondragover=event=>{
    if(draggedPhoto===null||draggedPhoto===index||processing||busy)return
    event.preventDefault()
    event.dataTransfer.dropEffect='move'
    slot.classList.add('photo-drop')
   }
   slot.ondragleave=event=>{
    if(!slot.contains(event.relatedTarget))slot.classList.remove('photo-drop')
   }
   slot.ondrop=event=>{
    if(draggedPhoto===null)return
    event.preventDefault()
    const from=draggedPhoto
    draggedPhoto=null
    slot.classList.remove('photo-drop')
    swapPhotos(from,index)
   }
   layout.append(slot)
  }
 }
}
function gallery(){
 selectedPhoto=null
 photoLayout()
 $('#grid').replaceChildren()
 data.photos.forEach((id,index)=>{
  const box=element('div')
  const img=element('img')
  img.alt='Фото '+(index+1)
  img.loading='lazy'
  img.src=editorPhotoURL(id)
  box.append(img)
  draggablePhoto(img,index)
  img.classList.add('gallery-drag')
  const place=element('button','В раскладку')
  place.type='button'
  place.dataset.photoIndex=index
  place.onclick=()=>{
   selectedPhoto=index
   renderPhotoSelection()
   $('#photo-layout button:not(.photo-edge)').focus()
  }
  const remove=element('button')
  remove.className='photo-remove'
  remove.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/></svg>'
  remove.type='button'
  remove.title='Убрать из галереи'
  remove.setAttribute('aria-label','Убрать фото '+(index+1)+' из галереи')
  remove.onclick=()=>{
   if(processing||busy)return status('Дождись завершения обработки файлов.')
   if(data.photos.length===1)return status('Оставь хотя бы одно фото.')
   newPhotos.delete(id)
   discard(id)
   data.photos.splice(index,1)
   gallery();changed()
  }
  const actions=element('div')
  actions.className='photo-actions'
  actions.append(place,remove)
  box.append(actions)
  $('#grid').append(box)
 })
 renderPhotoSelection()
}
function editAboutLinks(parent){
 parent.append(element('h2','Ссылки'))
 for(const [language,key,name] of [['en','linksTitle','name'],['ru','linksTitleRu','nameRu']]){
  const title=edit(parent,data.about,key,'Заголовок над ссылками',false,language)
  title.placeholder=data.about[name]
  title.maxLength=80
 }
 const list=element('div')
 const add=element('button','+ Добавить ссылку')
 add.type='button'
 const save=()=>{
  data.about.links=[...list.children].map(row=>{
   const [label,labelRu,url]=[...row.querySelectorAll('input')].map(input=>input.value.trim())
   return {label,labelRu,url}
  }).filter(({label,labelRu,url})=>label||labelRu||url)
  changed()
 }
 const activeName=()=>`[data-text-language="${document.body.dataset.editorLanguage}"] input`
 const appendRow=({label='',labelRu='',url=''}={})=>{
  const row=element('div')
  row.className='credit-row'
  const labels=element('div')
  row.append(labels)
  const name=field(labels,'Название',element('input'))
  const nameRu=field(labels,'Название',element('input'))
  name.parentElement.dataset.textLanguage='en'
  nameRu.parentElement.dataset.textLanguage='ru'
  name.lang='en'
  nameRu.lang='ru'
  const address=field(row,'Адрес ссылки',element('input'))
  name.maxLength=nameRu.maxLength=80
  address.type='url'
  address.placeholder='https://'
  name.value=label
  nameRu.value=labelRu
  address.value=url
  nameRu.placeholder=label
  name.oninput=()=>{nameRu.placeholder=name.value.trim();save()}
  nameRu.oninput=address.oninput=save
  const remove=element('button','Удалить')
  remove.type='button'
  remove.onclick=()=>{
   row.remove()
   save()
   ;(list.querySelector(activeName())||add).focus()
  }
  row.append(remove)
  list.append(row)
  return row.querySelector(activeName())
 }
 ;(data.about.links??defaultAboutLinks).forEach(appendRow)
 add.onclick=()=>appendRow().focus()
 parent.append(list,add)
}
function draw(){
 $('#list').replaceChildren()
 orderedProjectIds(data.projects,data.projectOrder).forEach(id=>project(data.projects[id]))
 $('#add').onclick=()=>{
  const item={title:'',director:'',genre:0,focus:50,video:'',cover:''}
  data.projects.push(item)
  const box=project(item)
  box.open=true
  box.scrollIntoView()
  changed()
 }
 gallery()
 const more=$('#more')
 $('#add-photos').onclick=()=>more.click()
 more.oninput=()=>{if(more.files.length)newPhotos.clear()}
 files(more,async file=>{
  const id=await convert(file)
  newPhotos.add(id)
  data.photos.unshift(id)
  gallery();changed()
 })
 const home=$('#home')
 home.replaceChildren()
 home.append(element('h2','Кнопки на главной'))
 data.homeNav??=structuredClone(defaultHomeNav)
 for(const language of ['en','ru']){
  for(const [key,label] of Object.entries({photos:'Фото',work:'Работы',about:'Обо мне и контакты'})){
   const input=edit(home,data.homeNav[language],key,label,false,language)
   input.maxLength=80
   input.required=true
  }
 }
 home.append(element('h2','Тизер'))
 data.homeTeaser??={video:defaultHomeTeaser}
 video(home,data.homeTeaser,true)
 sharePreview(home,'home')
 for(const [id,key] of [['work-preview','work'],['photos-preview','photos']]){
  const block=$('#'+id)
  block.replaceChildren()
  sharePreview(block,key)
 }
 const bio=$('#bio')
 bio.replaceChildren()
 for(const [language,name,subtitle] of [['en','name','subtitle'],['ru','nameRu','subtitleRu']]){
  edit(bio,data.about,name,'Имя',false,language)
  edit(bio,data.about,subtitle,'Профессия',false,language)
  edit(bio,data.about,language,'Биография',true,language)
 }
 edit(bio,data.about,'email','Почта')
 editAboutLinks(bio)
 photo(bio,'Портрет',data.about,'portrait')
 sharePreview(bio,'about')
 $('main').hidden=false
}
async function current(){
 const response=await fetch(catalogURL,{cache:'no-store'})
 if(response.status===404)return {data:structuredClone(portfolioContent),version:null}
 if(!response.ok)throw Error('Нет доступа к каталогу')
 const text=await response.text()
 const data=JSON.parse(text)
 if(!validCatalog(data))throw Error('Проверь данные сайта')
 return {data,version:text}
}
async function publish(client){
 const latest=await current()
 if(latest.version!==version)throw Error('Сайт уже изменился. Обнови вкладку и сверь изменения.')
 let i=0
 for(const [id,{blob}] of pending){
  status('Загрузка файлов · '+(++i)+' из '+pending.size)
  const movie=blob instanceof File
  const preview=id.startsWith('preview-')
  const url=preview?sharePreviewURL(id.slice(8)):movie?videoURL(id):photoURL(id)
  const headers={'Content-Type':preview?'image/jpeg':movie?'video/mp4':'image/webp'}
  if(preview)headers['Cache-Control']='no-cache'
  const result=await client.fetch(url,{method:'PUT',body:blob,headers})
  if(!result.ok)throw Error('Ошибка загрузки файла ('+result.status+'). Проверь ключ и права.')
  const check=await fetch(url,{method:'HEAD',cache:'no-store'})
  if(!check.ok||Number(check.headers.get('Content-Length'))!==blob.size)throw Error('Проверка загруженного файла не прошла.')
 }
 const publishedData={...data,sharePreviews:[...(data.sharePreviews||[])]}
 for(const id of orderedProjectIds(data.projects,data.projectOrder)){
  const key='project-'+id
  if(id<portfolioContent.projects.length||publishedData.sharePreviews.includes(key))continue
  status('Подготавливаю обложку для страницы ссылки…')
  const cover=data.projects[id].cover
  let source=pending.get(cover)?.blob
  if(!source){
   const response=await fetch(editorPhotoURL(cover))
   if(!response.ok)throw Error('Не удалось прочитать обложку проекта.')
   source=await response.blob()
  }
  const image=await encodeImage(source,'image/jpeg')
  const result=await client.fetch(sharePreviewURL(key),{method:'PUT',body:image,headers:{
   'Content-Type':'image/jpeg','Cache-Control':'no-cache'
  }})
  if(!result.ok)throw Error('Не удалось опубликовать обложку ссылки ('+result.status+').')
  const check=await fetch(sharePreviewURL(key),{method:'HEAD',cache:'no-store'})
  if(!check.ok||Number(check.headers.get('Content-Length'))!==image.size)throw Error('Не удалось подтвердить обложку ссылки.')
  publishedData.sharePreviews.push(key)
 }
 const shareKeys=[...Object.keys(shareSections),...orderedProjectIds(data.projects,data.projectOrder).map(id=>'project-'+id)]
 for(const key of shareKeys){
  const html=sharePageHTML(publishedData,key)
  if(latest.data.sharePages?.includes(key)&&sharePageHTML(latest.data,key)===html)continue
  status('Обновляю страницы ссылок…')
  const url=sharePageURL(key)
  const result=await client.fetch(url,{method:'PUT',body:html,headers:{
   'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'
  }})
  if(!result.ok)throw Error('Не удалось создать страницу ссылки ('+result.status+').')
  const check=await fetch(url,{cache:'no-store'})
  if(!check.ok||!(check.headers.get('Content-Type')||'').includes('text/html')||(await check.text())!==html){
   throw Error('Не удалось подтвердить страницу ссылки.')
  }
 }
 status('Обновляю сайт…')
 if((await current()).version!==version)throw Error('Сайт изменился в другой вкладке. Обнови страницу.')
 const body=JSON.stringify({...publishedData,sharePages:shareKeys})
 const response=await client.fetch(catalogURL,{method:'PUT',body,headers:{'Content-Type':'application/json','Cache-Control':'no-cache'}})
 if(!response.ok)throw Error('Ошибка публикации ('+response.status+'). Проверь права ключа.')
 if((await current()).version!==body)throw Error('Не удалось подтвердить публикацию. Проверь сайт.')
 saveCatalog(body)
 version=body
 data.sharePreviews=publishedData.sharePreviews
 data.sharePages=shareKeys
 dirty=false
 for(const id of pending.keys())discard(id)
 draw()
 $('#source').textContent='Версия сайта обновлена'
 status('Опубликовано')
}
$('#publish').onclick=()=>{
 const invalid=checkProjectAddresses()
 if(invalid){
  selectTab('works')
  invalid.closest('details').open=true
  invalid.focus()
  return status('Проверь адрес проекта')
 }
 if(data.about.links?.some(link=>!validAboutLink(link))){
  selectTab('bio')
  return status('У каждой ссылки должно быть название во вкладке EN и полный адрес, начинающийся с https:// или http://.')
 }
 if(!validCatalog(data))return status('Проверь названия, режиссёров, обложки, видео, подписи кнопок, почту и обе версии текстов.')
 dialog.showModal()
}
$('#cancel').onclick=()=>dialog.close()
$('#confirm').onclick=async()=>{
 dialog.close()
 busy=true;$('main').inert=true;refresh()
 try{await publish(signedClient)}
 catch(e){status(e.message==='Failed to fetch'?'Ошибка сети. Проверь сайт перед повтором.':e.message)}
 finally{busy=false;$('main').inert=false;refresh()}
}
$('#loginform').onsubmit=async event=>{
 event.preventDefault()
 const username=$('#username').value,password=$('#password').value
 $('#password').value='';$('#login').disabled=true
 $('#loginstatus').textContent='Входим…'
 try{
  const result=await api('login',{username,password})
  token=result.token
  try{sessionStorage.setItem(SESSION_KEY,token)}catch{}
  await showEditor()
 }catch(e){showLogin((e.name==='TimeoutError'||e.message==='Failed to fetch')?'Нет связи с сервером входа.':e.message)}
 finally{$('#login').disabled=false}
}
$('#logout').onclick=()=>{
 if(busy)return
 if(dirty&&!window.confirm('Выйти и сбросить неопубликованные изменения?'))return
 dirty=false;showLogin();location.reload()
}
if(token){
 try{await api('session');await showEditor()}
 catch{showLogin('Войди для продолжения.')}
}else showLogin()
