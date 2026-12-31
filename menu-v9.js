const categories=['همه آیتم‌ها']
const photoNames=["اسپرسو","آمریکانو","لانگ بلک","قهوه مخصوص گندم","کاپوچینو","لاته","لاته طعم‌دار","کارامل ماکیاتو","موکا","دالگونا","هات چاکلت","هات چاکلت فرانسوی","وایت چاکلت","وایت چاکلت ادموند","نسکافه کلاسیک","شیر نسکافه","شیر کاکائو","آیس آمریکانو","آیس لاته","آیس کارامل","آفوگاتو","قهوه فرانسه","قهوه ترک","قهوه یونانی","کیک خیس","پای سیب دارچینی","اسموتی مخصوص","شیر موز","شیر خرما","شیر موز مغزدار","شیر موز خرما","آب زرشک","بستنی یک اسکوپ","موهیتو مخصوص گندم","لیموناد","شیک شکلات","شیک نوتلا","شیک وانیل","شیک کارامل","شیک اسپرسو","شیک موز","شیک پروتئین","چای تک‌نفره فرنچ","چای طعم‌دار","چای ترش","چای سبز","چای با لیموی تازه","چای مراکشی","چای کرک","چای ماسالا","دمنوش آرام‌بخش","دمنوش بهارنارنج و دارچین","دمنوش سرماخوردگی","دمنوش به‌لیمو","سرویس چای ۷ نفره","چای زعفران فرنچ","چای زعفران لیوانی","پاستا چیکن آلفردو","پاستا چیکن تنوری","پاستا بیف تنوری","پاستا بیف","پاستا چیکن پستو","سالاد سزار گریل","سالاد ماکارونی ژامبون","سالاد ماکارونی فیله مرغ","سالاد فصل مخصوص","اسنک مرغ","اسنک ژامبون","سیب‌زمینی","سیب‌زمینی پنیری","سیب‌زمینی تنوری","ساندویچ دونر گوشت","ساندویچ دونر مرغ","ساندویچ دونر میکس","ساندویچ پیرویی","ساندویچ پیرویی پنیری","ساندویچ سرد (خشک)","ساندویچ کوکتل","برگر ۷۰ درصد","چیزبرگر ۷۰ درصد","برگر گوشت دست‌ساز","چیزبرگر دست‌ساز","رویال برگر شرکتی","رویال برگر دست‌ساز","هات داگ","هات داگ پنیری","برگر ۳۰ درصد","چیزبرگر ۳۰ درصد","چیز ژامبون","املت مخصوص","قیساوا","پنیر پیتزا ۱۰۰ گرم"]
const photoCache=new Map()
function loadSet(set){
 if(!photoCache.has(set))photoCache.set(set,fetch('gallery/set-'+set+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{photoCache.delete(set);throw e}))
 return photoCache.get(set)
}
async function revealPhoto(pic){
 const id=Number(pic.dataset.dish)
 try{
 const src=(await loadSet(Math.floor(id/16)))[id]
 if(!src)throw Error()
 pic.src='data:image/webp;base64,'+src
 }catch{if(pic.isConnected&&Number(pic.dataset.tries||0)<2){pic.dataset.tries=Number(pic.dataset.tries||0)+1;setTimeout(()=>revealPhoto(pic),1400)}}
}
const lazyPhotos='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){lazyPhotos.unobserve(target);revealPhoto(target)}
},{rootMargin:'480px 0px'}):null
function observePhotos(root){
 for(const p of root.querySelectorAll('img[data-dish]:not([src])'))lazyPhotos?lazyPhotos.observe(p):revealPhoto(p)
}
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
 originalTiles=rows.map(r=>photoNames.indexOf(r.name))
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
