const bucketURL = 'https://storage.yandexcloud.net/snezhanakomissar-video/'
const catalogURL = bucketURL + 'portfolio/content.json'
const photoURL = id => (id.startsWith('upload-') ? bucketURL+'portfolio/' : 'images/') + encodeURIComponent(id)+'.webp'
const videoURL = id => bucketURL + (id.startsWith('upload-') ? 'portfolio/' : '') + encodeURIComponent(id)+'.mp4'
// Project array positions are public IDs. Display order is stored separately.
function orderedProjectIds(projects, order=[]) {
 return [...new Set([...order,...projects.keys()])].filter(id=>projects[id]&&!projects[id].deleted)
}
function validCatalog(data) {
 const file = s => typeof s==='string' && /^[a-zA-Z0-9_-]{1,120}$/.test(s)
 const text = s => typeof s==='string' && s.trim().length && s.length<=5000
 return Array.isArray(data?.projects) && data.projects.length>=portfolioContent.projects.length &&
  (data.projectOrder===undefined || (Array.isArray(data.projectOrder) &&
   data.projectOrder.every(id=>Number.isInteger(id) && id>=0 && id<data.projects.length) &&
   new Set(data.projectOrder).size===data.projectOrder.length)) &&
  data.projects.every(p=>p && (p.deleted===true ? Object.keys(p).length===1 : text(p.title) && text(p.director) && file(p.video) && file(p.cover) &&
   [0,1,2,3].includes(p.genre) && Number.isFinite(p.focus) && p.focus>=0 && p.focus<=100 &&
   ['playerTitle','playerTitleRu','description','credits','creditsRu'].every(k=>p[k]===undefined || typeof p[k]==='string'))) &&
  Array.isArray(data.photos) && data.photos.length>0 && data.photos.every(file) &&
  file(data.about?.portrait) && ['ru','en'].every(k=>Array.isArray(data.about[k]) && data.about[k].length && data.about[k].every(text)) &&
  ['name','nameRu','subtitle','subtitleRu','email'].every(k=>text(data.about[k])) &&
  /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(data.about.email)
}
