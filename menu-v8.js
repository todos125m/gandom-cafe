const categories=['همه آیتم‌ها']
let originalTiles=[]
function tileFor(i){return originalTiles[i]??-1}
const endpoint='https://gandom-api.yildirayanil19.workers.dev/v2/menu'
let banner=''
function unpack(data){
 if(data.settings){
 categories.splice(1,categories.length-1,...data.settings.categories)
 banner=data.settings.banner
 }
 const rows=data.items||data
 originalTiles=rows.map(r=>({'کاپوچینو':0,'آیس کارامل':1,'هات چاکلت':5})[r.name]??-1)
 return rows
}
function pack(items){return {items,settings:{categories:categories.slice(1),banner}}}
function drawBanner(box){
 box.replaceChildren()
 if(!banner)return
 const frame=document.createElement('span'),pic=new Image()
 frame.className='full-frame';frame.style.setProperty('--back','url("'+banner+'")')
 pic.src=banner;pic.alt='بنر کافه گندم';frame.append(pic);box.append(frame)
}
let revision=null
async function published(){
 const r=await fetch(endpoint,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(9500)})
 if(!r.ok)throw Error('connection')
 revision=(r.headers.get('etag')||'').replace(/^W\//,'')||null
 if(r.status===204)throw Error('empty menu')
 const data=await r.json()
 if(!data?.settings?.categories||!data.items?.length)throw Error('menu')
 return data
}
function draftStore(action,value,base){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('gandom-cafe-printed-menu',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('menu')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('menu','readwrite'),table=tx.objectStore('menu')
 if(action==='save')table.put(base,'base')
 const op=action==='getBase'?table.get('base'):action==='get'?table.get('draft'):action==='save'?table.put(value,'draft'):table.delete('draft')
 tx.oncomplete=()=>{resolve(op.result);db.close()}
 tx.onabort=()=>{reject(tx.error);db.close()}
 }
 })
}
function tile(i){return '--x:'+(0.19+i%4*33.19)+'%;--y:'+(33.38+Math.floor(i/4)*33.19)+'%'}
