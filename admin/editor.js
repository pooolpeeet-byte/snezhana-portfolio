import {AwsClient} from './aws4fetch.js'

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
 $('#publish').disabled=!dirty || busy || processing>0 || version===undefined
}
function changed(){
 dirty=true
 status(version===undefined?'Пробный режим · публикация недоступна':'Есть неопубликованные изменения')
 refresh()
}
window.onbeforeunload=event=>{
 if(dirty || busy){event.preventDefault();event.returnValue=true}
}
function selectTab(id){
 for(const section of document.querySelectorAll('main section'))section.hidden=section.id!==id
 for(const button of document.querySelectorAll('nav button'))button.setAttribute('aria-pressed',button.dataset.tab===id)
}
for(const button of document.querySelectorAll('nav button'))button.onclick=()=>selectTab(button.dataset.tab)
selectTab('works')
const languageButtons=document.querySelectorAll('[data-language]')
for(const button of languageButtons)button.onclick=()=>{
 document.body.dataset.editorLanguage=button.dataset.language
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
function remember(blob){
 const id='upload-'+crypto.randomUUID()
 pending.set(id,{blob,url:URL.createObjectURL(blob)})
 return id
}
function discard(id){
 if(pending.has(id)){
  URL.revokeObjectURL(pending.get(id).url)
  pending.delete(id)
 }
}
async function convert(file){
 const img=await createImageBitmap(file)
 const canvas=element('canvas')
 const scale=Math.min(1,1800/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*scale))
 canvas.height=Math.max(1,Math.round(img.height*scale))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 img.close()
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
 if(blob?.type!=='image/webp')throw Error('Для подготовки WebP открой редактор в Chrome.')
 return remember(blob)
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
function mediaPicker(parent,label,currentId,accept,handler){
 const input=element('input'), picker=element('button')
 const fileStatus=element('span')
 fileStatus.setAttribute('role','status')
 const update=filename=>{
  picker.textContent=(currentId()?'Заменить ':'Выбрать ')+label
  fileStatus.textContent=filename?filename+' · готово к публикации':currentId()?'Файл опубликован':'Файл не добавлен'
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
   await handler(file)
   update(file.name)
  }finally{picker.disabled=false}
 })
 input.accept=accept
}
function photo(parent,title,item,key,thumb){
 const img=element('img')
 img.alt=title
 img.loading='lazy'
 const set=id=>{
  const url=pending.get(id)?.url || (id.startsWith('upload-')?photoURL(id):'../'+photoURL(id))
  img.src=url
  if(thumb)thumb.src=url
 }
 if(item[key])set(item[key])
 parent.append(img)
 mediaPicker(parent,key==='cover'?'обложку':'портрет',()=>item[key],'image/*',async file=>{
  const id=await convert(file)
  discard(item[key])
  item[key]=id
  set(id)
  changed()
 })
 return img
}
function video(parent,item){
 const player=element('video')
 player.controls=true
 player.preload='none'
 player.playsInline=true
 if(item.video)player.src=pending.get(item.video)?.url||videoURL(item.video)
 parent.append(player)
 mediaPicker(parent,'видео',()=>item.video,'video/mp4,.mp4',async file=>{
  if(!/\.mp4$/i.test(file.name)||!file.size||file.size>5*1024**3)throw Error('Выбери MP4 размером до 5 ГиБ.')
  const test=element('video')
  const url=URL.createObjectURL(file)
  try{
   await new Promise((ok,fail)=>{
    test.onloadedmetadata=()=>test.videoWidth?ok():fail(Error('Нет видеодорожки.'))
    test.onerror=()=>fail(Error('Видео не открывается. Проверь экспорт MP4.'))
    test.src=url
   })
  }finally{URL.revokeObjectURL(url)}
  discard(item.video)
  item.video=remember(file)
  player.src=pending.get(item.video).url
  changed()
 })
 parent.append(element('p','MP4 · H.264 · звук AAC'))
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
function project(item){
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
 box.dataset.projectId=data.projects.indexOf(item)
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
 box.append(controls)
 edit(box,item,'title','Название карточки').addEventListener('input',()=>title.textContent=item.title)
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
 const playerSection=element('details')
 playerSection.className='player-section'
 playerSection.open=true
 playerSection.append(element('summary','Плеер'))
 box.append(playerSection)
 video(playerSection,item)
 edit(playerSection,item,'playerTitle','Заголовок в плеере · по умолчанию название карточки',false,'en')
 edit(playerSection,item,'playerTitleRu','Заголовок в плеере · по умолчанию заголовок EN',false,'ru')
 edit(playerSection,item,'description','Подпись под заголовком')
 editCredits(playerSection,item,'credits','en')
 editCredits(playerSection,item,'creditsRu','ru')
 const remove=element('button','Удалить проект')
 remove.className='delete-project'
 remove.onclick=()=>{
  if(processing||busy)return status('Дождись завершения обработки файлов.')
  if(!window.confirm('Удалить проект «'+(item.title||'Новый проект')+'» из портфолио? Это вступит в силу после публикации. Медиафайлы останутся в хранилище.'))return
  const index=data.projects.indexOf(item)
  if(index<0)return
  // Preserve the slot: existing public project URLs and legacy links use the index.
  data.projects[index]={deleted:true}
  discard(item.cover);discard(item.video);box.remove();refreshOrderButtons();changed()
 }
 box.append(remove)
 $('#list').append(box)
 refreshOrderButtons()
 return box
}
function gallery(){
 $('#grid').replaceChildren()
 data.photos.forEach((id,index)=>{
  const box=element('div')
  photo(box,'Заменить',data.photos,index)
  const remove=element('button','Убрать из галереи')
  remove.onclick=()=>{
   if(data.photos.length===1)return status('Оставь хотя бы одно фото.')
   discard(data.photos[index])
   data.photos.splice(index,1)
   gallery();changed()
  }
  box.append(remove)
  $('#grid').append(box)
 })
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
 files($('#more'),async file=>{
  data.photos.unshift(await convert(file))
  gallery();changed()
 })
 const bio=$('#bio')
 bio.replaceChildren()
 for(const [language,name,subtitle] of [['en','name','subtitle'],['ru','nameRu','subtitleRu']]){
  edit(bio,data.about,name,'Имя',false,language)
  edit(bio,data.about,subtitle,'Профессия',false,language)
  edit(bio,data.about,language,'Биография',true,language)
 }
 edit(bio,data.about,'email','Почта')
 photo(bio,'Портрет',data.about,'portrait')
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
  const url=movie?videoURL(id):photoURL(id)
  const result=await client.fetch(url,{method:'PUT',body:blob,headers:{'Content-Type':movie?'video/mp4':'image/webp'}})
  if(!result.ok)throw Error('Ошибка загрузки файла ('+result.status+'). Проверь ключ и права.')
  const check=await fetch(url,{method:'HEAD',cache:'no-store'})
  if(!check.ok||Number(check.headers.get('Content-Length'))!==blob.size)throw Error('Проверка загруженного файла не прошла.')
 }
 status('Обновляю сайт…')
 if((await current()).version!==version)throw Error('Сайт изменился в другой вкладке. Обнови страницу.')
 const body=JSON.stringify(data)
 const response=await client.fetch(catalogURL,{method:'PUT',body,headers:{'Content-Type':'application/json','Cache-Control':'no-cache'}})
 if(!response.ok)throw Error('Ошибка публикации ('+response.status+'). Проверь права ключа.')
 if((await current()).version!==body)throw Error('Не удалось подтвердить публикацию. Проверь сайт.')
 version=body
 dirty=false
 for(const id of pending.keys())discard(id)
 draw()
 $('#source').textContent='Версия сайта обновлена'
 status('Опубликовано')
}
$('#publish').onclick=()=>{
 if(!validCatalog(data))return status('Проверь названия, режиссёров, обложки, видео, почту и обе версии текстов.')
 dialog.showModal()
}
$('#cancel').onclick=()=>dialog.close()
dialog.onclose=()=>{$('#secret').value='';$('#key').value=''}
$('#confirm').onclick=async()=>{
 const accessKeyId=$('#key').value.trim(), secretAccessKey=$('#secret').value.trim()
 if(!accessKeyId||!secretAccessKey)return alert('Введи обе части ключа.')
 const client=new AwsClient({accessKeyId,secretAccessKey,region:'ru-central1',service:'s3',retries:1})
 dialog.close()
 busy=true
 $('main').inert=true
 refresh()
 try{await publish(client)}
 catch(e){status(e.message==='Failed to fetch'?'Ошибка сети или CORS. Проверь сайт перед повтором.':e.message)}
 finally{busy=false;$('main').inert=false;refresh()}
}
try{
 const latest=await current()
 data=latest.data
 version=latest.version
 $('#source').textContent=version?'Текущая версия сайта':'Первая публикация · материалы сайта'
}catch{
 data=structuredClone(portfolioContent)
 $('#source').textContent='Пробный режим. Нет связи с хранилищем. Изменения видны только в этой вкладке и исчезнут после её закрытия.'
}
draw()
