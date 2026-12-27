const bucketURL = 'https://storage.yandexcloud.net/snezhanakomissar-video/'
const catalogURL = bucketURL + 'portfolio/content.json'
const photoURL = id => (id.startsWith('upload-') ? bucketURL+'portfolio/' : 'images/') + encodeURIComponent(id)+'.webp'
const videoURL = id => bucketURL + (id.startsWith('upload-') ? 'portfolio/' : '') + encodeURIComponent(id)+'.mp4'
const defaultCategories = [
 ['commercial','реклама'],['short film','короткий метр'],['fashion','мода'],['music video','клип']
]
const categoryList = (custom=[]) => [...defaultCategories,...custom.map(names=>Array.isArray(names)?names:[names,names])]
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
 return Array.isArray(data?.projects) && data.projects.length>=portfolioContent.projects.length &&
  (data.customCategories===undefined || (Array.isArray(data.customCategories) &&
   data.customCategories.every(names=>Array.isArray(names)
    ? names.length===2 && categoryName(names[0]) && categoryName(names[1]) : categoryName(names)))) &&
  (data.projectOrder===undefined || (Array.isArray(data.projectOrder) &&
   data.projectOrder.every(id=>Number.isInteger(id) && id>=0 && id<data.projects.length) &&
   new Set(data.projectOrder).size===data.projectOrder.length)) &&
  data.projects.every(p=>p && (p.deleted===true ? Object.keys(p).length===1 : text(p.title) && text(p.director) && file(p.video) && file(p.cover) &&
   Number.isInteger(p.genre) && p.genre>=0 && p.genre<defaultCategories.length+(data.customCategories?.length||0) && Number.isFinite(p.focus) && p.focus>=0 && p.focus<=100 &&
   ['playerTitle','playerTitleRu','description'].every(k=>p[k]===undefined || typeof p[k]==='string') &&
   validCredits(p.credits) && validCredits(p.creditsRu))) &&
  Array.isArray(data.photos) && data.photos.length>0 && data.photos.every(file) &&
  file(data.about?.portrait) && ['ru','en'].every(k=>Array.isArray(data.about[k]) && data.about[k].length && data.about[k].every(text)) &&
  ['name','nameRu','subtitle','subtitleRu','email'].every(k=>text(data.about[k])) &&
  /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(data.about.email)
}
