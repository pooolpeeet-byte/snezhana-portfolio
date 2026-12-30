const bucketURL = 'https://storage.yandexcloud.net/snezhanakomissar-video/'
const catalogURL = bucketURL + 'portfolio/content.json'
const catalogCacheKey = 'portfolio:catalog:v1'
function saveCatalog(text){
 try{localStorage.setItem(catalogCacheKey,text)}catch{ /* Storage can be disabled. */ }
}
async function fetchCatalog(){
 try{
  const response=await fetch(catalogURL,{cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(response.ok)return await response.text()
 }catch{ /* Keep the last working catalog during network outages. */ }
}
const firstCatalog=document.currentScript?.hasAttribute('data-site')?fetchCatalog():null
const photoURL = id => (id.startsWith('upload-') ? bucketURL+'portfolio/' : 'images/') + encodeURIComponent(id)+'.webp'
const videoURL = id => bucketURL + (id.startsWith('upload-') ? 'portfolio/' : '') + encodeURIComponent(id)+'.mp4'
const sharePreviewURL = key => bucketURL+'portfolio/preview-'+key+'.jpg'
const projectFirstFrames = new Map([
 ['mute',0],['placeat',1],['aspette',2],['aigel',3],['katisha',4],['mama',5],
 ['mr-sho',6],['bel-suono',7],['Magnit_mst_CC_v2',8],['leroy',9],
 ['upload-91fcef9e-311d-4f1f-adeb-5fb3c747bf04',11],
 ['upload-bb39cc18-c829-4e81-9277-b1dfd5d2ff48',13],
 ['upload-b86c48ef-febf-4fb6-9a9b-7f5765fc8cbd',14],
 ['upload-b7aa26e8-78f5-4939-86aa-b4e74ec8a264',15],
 ['upload-cd791215-2b14-41ee-936c-3edef8abcfba',16]
])
const projectPosterURL = ({video,poster}) => poster?photoURL(poster):
 projectFirstFrames.has(video)?'previews/first-frame-'+projectFirstFrames.get(video)+'.webp':''
const siteOrigin = 'https://snezhanakomissar.pro/'
const projectSlugs='mute placeat aspette aigel katisha mama mr-sho bel-suono magnit leroy'.split(' ')
const shortProjectPages=[11,13,14,15,16]
function defaultProjectPath(id){
 if(projectSlugs[id])return '/'+projectSlugs[id]+'/'
 return shortProjectPages.includes(id)?'/project-'+id+'/':'/#project/'+id
}
function projectPathFor(item,id){
 return item.slug?'/#/'+item.slug:defaultProjectPath(id)
}
function slugError(projects,id){
 const item=projects[id]
 if(!item||item.deleted)return ''
 const aliases=item.aliases??[]
 if(!Array.isArray(aliases))return 'Проверь прежние адреса'
 for(const slug of [item.slug,...aliases]){
  if(slug===undefined)continue
  if(typeof slug!=='string'||slug.length>80||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
   return 'Используй латинские буквы, цифры и одиночные дефисы'
  if(['home','work','about','photos','admin'].includes(slug)||/^project-[0-9]+$/.test(slug))
   return 'Этот адрес зарезервирован'
  const original=projectSlugs.indexOf(slug)
  if((original>=0&&original!==id)||projects.some((p,i)=>i!==id&&
   (p?.slug===slug||(Array.isArray(p?.aliases)&&p.aliases.includes(slug)))))
   return 'Этот адрес уже занят другим проектом'
 }
 return ''
}
const sharePageURL = key => bucketURL+'portfolio/share-'+key+'.html'
const shareSections = {home:'Снежана Комиссар',work:'Работы',photos:'Фотографии',about:'Обо мне и контакты'}
function shareCard(data,key){
 const id=key.startsWith('project-')?Number(key.slice(8)):null
 const project=id===null?null:data.projects[id]
 const custom=data.shareText?.[key]
 const stockKey=key==='home'?'home-wide':key
 const image=data.sharePreviews?.includes(key)?sharePreviewURL(key)
  :project&&id>=portfolioContent.projects.length
   ?(project.cover?new URL(photoURL(project.cover),siteOrigin).href:siteOrigin+'previews/work.jpg')
   :siteOrigin+'previews/'+stockKey+'.jpg'
 return {
  title:custom?.title?.trim()||project?.playerTitle||project?.title||shareSections[key]||'Проект',
  description:custom?.description?.trim()||project?.description||'Снежана Комиссар · оператор-постановщик',
  image,
  destination:siteOrigin+(id===null?(key==='home'?'':key+'/'):'#project/'+id)
 }
}
function sharePageHTML(data,key){
 const {title,description,image,destination}=shareCard(data,key)
 const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
 return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Snezhana Komissar">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:image" content="${escape(image)}">
<meta property="og:url" content="${sharePageURL(key)}">
<meta name="twitter:card" content="summary_large_image">
</head><body>
<a id="project-link" href="${escape(destination)}">${escape(title)}</a>
<script>location.replace(document.getElementById('project-link').href)</script>
</body></html>`
}
const defaultHomeTeaser = 'showreel-v2-fhd'
const defaultAboutLinks = [
 {label:'vimeo',url:'https://vimeo.com/yourcj'},
 {label:'instagram',url:'https://www.instagram.com/yourcj/'},
 {label:'kinopoisk',labelRu:'кинопоиск',url:'https://www.kinopoisk.ru/name/6828968/'}
]
function validAboutLink(link){
 if(typeof link?.label!=='string'||!link.label.trim()||link.label.length>80||
  (link.labelRu!==undefined&&(typeof link.labelRu!=='string'||link.labelRu.length>80))||
  typeof link.url!=='string'||!/^https?:\/\//i.test(link.url))return false
 try{return Boolean(new URL(link.url).hostname)}catch{return false}
}
const defaultHomeNav = {
 en:{photos:'photography',work:'work',about:'about | contact'},
 ru:{photos:'фото',work:'работы',about:'обо мне | контакты'}
}
const defaultCategories = [
 ['commercial','реклама'],['short film','короткий метр'],['fashion','мода'],['music video','клип']
]
const categoryList = (custom=[]) => [...defaultCategories,...custom.map(names=>Array.isArray(names)?names:[names,names])]
function galleryPhotoIndex(column,row,count){
 const position=column+7*row
 return (position%count+count)%count
}
function creditRows(credits){
 if(Array.isArray(credits))return credits
 return (credits||'').split('\n').filter(Boolean).map(line=>{
  const [role,...person]=line.split(' — ')
  return [role,person.join(' — ')]
 })
}
// Project array positions are public IDs. Display order is stored separately.
function orderedProjectIds(projects, order=[]) {
 return [...new Set([...order,...projects.keys()])].filter(id=>projects[id]&&!projects[id].deleted)
}
function validCatalog(data) {
 const file = s => typeof s==='string' && /^[a-zA-Z0-9_-]{1,120}$/.test(s)
 const text = s => typeof s==='string' && s.trim().length && s.length<=5000
 const validCredits = credits => credits===undefined || typeof credits==='string' ||
  (Array.isArray(credits) && credits.every(row=>Array.isArray(row) && row.length===2 &&
   row.every(value=>typeof value==='string') && row.some(value=>value.trim())))
 const categoryName = name => text(name) && name.length<=80
 const shareKey = key => typeof key==='string' && (Object.hasOwn(shareSections,key) ||
  (/^project-(0|[1-9][0-9]*)$/.test(key) && Number(key.slice(8))<data.projects.length))
 return Array.isArray(data?.projects) && data.projects.length>=portfolioContent.projects.length &&
  (data.homeTeaser===undefined || (file(data.homeTeaser?.video) &&
   (data.homeTeaser.poster===undefined || file(data.homeTeaser.poster)))) &&
  (data.homeNav===undefined || ['en','ru'].every(lang=>
   Object.keys(defaultHomeNav[lang]).every(key=>text(data.homeNav?.[lang]?.[key]) && data.homeNav[lang][key].length<=80))) &&
  ['sharePreviews','sharePages'].every(field=>data[field]===undefined ||
   (Array.isArray(data[field]) && data[field].every(shareKey))) &&
  (data.shareText===undefined || (data.shareText && typeof data.shareText==='object' &&
   !Array.isArray(data.shareText) && Object.entries(data.shareText).every(([key,fields])=>
    shareKey(key) && fields && typeof fields.title==='string' && fields.title.length<=100 &&
    typeof fields.description==='string' && fields.description.length<=240))) &&
  (data.customCategories===undefined || (Array.isArray(data.customCategories) &&
   data.customCategories.every(names=>Array.isArray(names)
    ? names.length===2 && categoryName(names[0]) && categoryName(names[1]) : categoryName(names)))) &&
  (data.projectOrder===undefined || (Array.isArray(data.projectOrder) &&
   data.projectOrder.every(id=>Number.isInteger(id) && id>=0 && id<data.projects.length) &&
   new Set(data.projectOrder).size===data.projectOrder.length)) &&
  data.projects.every((p,id)=>p && !slugError(data.projects,id) && (p.deleted===true ? Object.keys(p).length===1 : text(p.title) && (p.titleRu===undefined || text(p.titleRu)) && text(p.director) && file(p.video) && file(p.cover) &&
   (p.hidden===undefined || typeof p.hidden==='boolean') &&
   Number.isInteger(p.genre) && p.genre>=0 && p.genre<defaultCategories.length+(data.customCategories?.length||0) && Number.isFinite(p.focus) && p.focus>=0 && p.focus<=100 &&
   ['playerTitle','playerTitleRu','description'].every(k=>p[k]===undefined || typeof p[k]==='string') &&
   (p.poster===undefined || file(p.poster)) && validCredits(p.credits) && validCredits(p.creditsRu))) &&
  Array.isArray(data.photos) && data.photos.length>0 && data.photos.every(file) &&
  file(data.about?.portrait) && ['ru','en'].every(k=>Array.isArray(data.about[k]) && data.about[k].length && data.about[k].every(text)) &&
  ['linksTitle','linksTitleRu'].every(key=>data.about[key]===undefined ||
   (typeof data.about[key]==='string' && data.about[key].length<=80)) &&
  (data.about.links===undefined || (Array.isArray(data.about.links) && data.about.links.every(validAboutLink))) &&
  ['name','nameRu','subtitle','subtitleRu','email'].every(k=>text(data.about[k])) &&
  /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(data.about.email)
}
