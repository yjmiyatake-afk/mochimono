let db,s={items:[],trips:[]},tab=0,closed=new Set()
const $=id=>document.getElementById(id),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const children=id=>s.items.filter(x=>x.p===id).sort((a,b)=>(a.rank??Number(a.f))-(b.rank??Number(b.f))), find=id=>s.items.find(x=>x.id===id), path=x=>x.p?path(find(x.p))+' › '+x.n:x.n
const all=x=>[x,...children(x.id).flatMap(all)], picked=()=>s.items.filter(x=>!x.f&&x.c)
const req=indexedDB.open('mochimono-v1',1)
req.onupgradeneeded=()=>req.result.createObjectStore('data')
req.onerror=()=>alert('保存領域を開けません。設定を確認してください。')
req.onsuccess=()=>{db=req.result;db.onversionchange=()=>{db.close();document.body.textContent='別の画面でデータが変更されました。この画面を閉じてください。'};let r=db.transaction('data').objectStore('data').get(1);r.onsuccess=()=>{s=r.result||s;draw()}}
function save(){
 const t=db.transaction('data','readwrite')
 t.objectStore('data').put(s,1)
 t.onabort=()=>{alert('保存できませんでした。空き容量を確認してください。');location.reload()}
 draw()
}
function go(i){tab=i;query.value='';draw();scrollTo(0,0)}
function toggle(id,v){all(find(id)).forEach(x=>{if(!x.f)x.c=v});save()}
function fold(id){closed.has(id)?closed.delete(id):closed.add(id);draw()}
function tree(x,d=0){
 const a=all(x).filter(y=>!y.f),k=a.filter(y=>y.c).length,id=x.id,hide=closed.has(id)&&!query.value
 if(!path(x).toLowerCase().includes(query.value.trim().toLowerCase())&&!all(x).some(y=>y.n.toLowerCase().includes(query.value.trim().toLowerCase())))return ''
 return `<div class="row"><input aria-label="${esc(x.n)}を選択" type="checkbox" ${!a.length?'disabled':k===a.length?'checked':k?'data-partial':''} onchange="toggle(${id},this.checked)">${x.f?`<button class="name" aria-expanded="${!hide}" onclick="fold(${id})">${hide?'▸ ':'▾ '}${esc(x.n)} <small>${k}/${a.length}</small></button>`:`<span class="name itemName">${esc(x.n)}</span>`}<button aria-label="編集" onclick="edit(${id})">•••</button></div>`+(x.f&&!hide?`<div class="${d<4?'sub':''}">${children(id).map(y=>tree(y,d+1)).join('')}</div>`:'')
}
function draw(){
 tabs.innerHTML=['持ち物','外出履歴'].map((n,i)=>`<button class="${i===tab?'on':''}" onclick="go(${i})">${n}</button>`).join('')
 query.hidden=tab!==0||!s.items.length
 foot.hidden=tab!==0||!s.items.length
 const k=picked().length,total=s.items.filter(x=>!x.f).length
 foot.innerHTML=`<button class="main wide" onclick="depart()" ${k?'':'disabled'}>外出を記録する　${k} 点　→</button>`
 if(tab===0){
 let rows=children(0).map(x=>tree(x)).filter(Boolean).map(r=>'<article>'+r+'</article>').join('')
 view.innerHTML=!s.items.length?`<article class="empty"><img src="icon.png" alt=""><h2>最初のカバンを登録</h2><p>カバンの「•••」からポケットや持ち物を追加できます。</p><button class="main" onclick="edit(0,0,true)">カバンを作る</button><br><button onclick="demo()">サンプルで試す</button></article>`:`<div class="row"><b class="name">選択中　${k} / ${total} 点</b><button onclick="s.items.forEach(x=>x.c=false);save()">選択解除</button></div><progress max="${total||1}" value="${k}"></progress>${rows||'<p>見つかりませんでした</p>'}<button class="soft wide" onclick="edit(0,0,true)">カバンを作る</button>`
 document.querySelectorAll('[data-partial]').forEach(x=>x.indeterminate=true)
 }else if(tab===1){
 view.innerHTML=s.trips.map((t,i)=>`<article><details ${i?'':'open'}><summary>${new Date(t.time).toLocaleString('ja-JP',{dateStyle:'short',timeStyle:'short'})}　${t.list.length}点<br><small>${t.end?'帰宅済み':'帰宅チェック'}　${t.list.filter(x=>x.ok).length} / ${t.list.length}</small></summary>${t.list.map((x,j)=>`<label class="line"><input type="checkbox" ${x.ok?'checked':''} ${t.end?'disabled':''} onchange="s.trips[${i}].list[${j}].ok=this.checked;save();document.querySelectorAll('details')[${i}].open=true">${esc(x.name)}</label>`).join('')}<button class="soft" onclick="finish(${i})">${t.end?'再確認する':'帰宅を記録'}</button><button class="red" onclick="if(confirm('この履歴を削除しますか？')){s.trips.splice(${i},1);save()}">削除</button></details></article>`).join('')||'<p>出発時に選んだ持ち物と収納場所がここに残ります。</p>'
 view.innerHTML+=`<section><b>使用中のストレージ容量</b><output id="usage">計算中…</output>
 <button class="red wide" onclick="resetAll()">全データを完全に初期化</button>
 <p>持ち物・外出履歴・旧版の写真（IndexedDB）、アプリのキャッシュ、Service Workerの登録を削除します。元には戻せません。</p></section>`
 showUsage()
 }
}
function demo(){s.items=['通勤カバン','ポケット1','財布','家の鍵','ポーチ','充電器'].map((n,i)=>({id:i+1,n,p:[0,1,2,2,1,5][i],f:[0,1,4].includes(i)}));save()}
function depart(){let list=picked().map(x=>({name:path(x),ok:false}));if(!list.length||!confirm('この内容で出発しますか？\n'+list.map(x=>x.name).join('\n')))return;s.trips.unshift({time:Date.now(),list});picked().forEach(x=>x.c=false);go(1);save()}
function finish(i){let t=s.trips[i];if(!t.end&&t.list.some(x=>!x.ok)&&!confirm('未確認の持ち物があります。帰宅済みにしますか？'))return;t.end=t.end?0:Date.now();save()}
function defaultSlot(peers,folder){
 const first=peers.findIndex(y=>y.f)
 return folder||first<0?peers.length:first
}
function place(x,p,f,slot){
 const peers=children(p).filter(y=>y!==x)
 peers.splice(slot,0,x)
 x.p=p;x.f=f
 peers.forEach((y,i)=>y.rank=i)
}
function edit(id=0,p=0,folder=false){
 const x=find(id)||{id:Math.max(0,...s.items.map(y=>y.id))+1,p,n:'',f:folder},skip=all(x)
 dlg.innerHTML=`<form id="editor"><h2 id="editTitle" tabindex="-1" autofocus>${id?'編集・移動':'新しく追加'}</h2>${id&&x.f?'<button type="button" class="soft wide" id="inside">この中に持ち物・収納場所を追加</button>':''}<fieldset id="kind"><legend>種類</legend><div class="choice">
 <label><input type="radio" name="kind" value="item" ${!x.f?'checked':id?'disabled':''}><span>持ち物</span></label>
 <label><input type="radio" name="kind" id="isFolder" value="folder" ${x.f?'checked':id?'disabled':''}><span>収納場所</span></label>
 </div></fieldset><label>名前<input required maxlength="80" id="titleInput" value="${esc(x.n)}"></label><label>入れる場所<select id="parentInput"><option value="0">一番上</option>${s.items.filter(y=>y.f&&!skip.includes(y)).map(y=>`<option value="${y.id}" ${x.p===y.id?'selected':''}>${esc(path(y))}</option>`).join('')}</select></label><label id="positionLabel">表示順<select id="position"></select></label>
 <div class="actions"><button class="main" type="submit">保存</button><button type="button" onclick="dlg.close()">キャンセル</button><button type="button" class="red" id="del" ${id?'':'disabled'}>削除</button></div></form>`
 function slots(){
  const parent=+$('parentInput').value
  const siblings=children(parent)
  const peers=siblings.filter(y=>y!==x)
  const index=id&&parent===x.p?siblings.indexOf(x):defaultSlot(peers,$('isFolder').checked)
  $('positionLabel').hidden=!peers.length
  $('position').innerHTML=[...peers,null].map((y,i)=>`<option value="${i}" ${i===index?'selected':''}>${i+1}番目　${y?'「'+esc(y.n)+'」の前':'最後'}</option>`).join('')
 }
 $('parentInput').onchange=$('kind').onchange=slots
 slots()
 if(id&&x.f)$('inside').onclick=()=>{
  if(($('titleInput').value!==x.n||+$('parentInput').value!==x.p||+$('position').value!==children(x.p).indexOf(x))&&!confirm('未保存の変更を破棄して追加しますか？'))return
  dlg.close();edit(0,id)
 }
 if(id)$('del').onclick=()=>{if(confirm(x.n+'を削除しますか？'+(skip.length>1?'中身もすべて削除されます。':''))){s.items=s.items.filter(y=>!skip.includes(y));dlg.close();save()}}
 $('editor').onsubmit=async e=>{
 e.preventDefault()
 let n=$('titleInput').value.trim(),p=+$('parentInput').value,f=id?x.f:$('isFolder').checked
 if(!n)return alert('名前を入力してください')
 const form=e.target

 if(!dlg.open||!form.isConnected)return
 place(x,p,f,+$('position').value);x.n=n;if(!id)s.items.push(x)
 for(let a=find(p);a;a=find(a.p))closed.delete(a.id)
 dlg.close();go(0);save()
 }
 dlg.showModal();$(id?'editTitle':'titleInput').focus({preventScroll:true})
}
const scope=new URL('./',location.href).href
const ownCache=name=>name.startsWith('mochimono-'+scope+'-')
const registration=navigator.serviceWorker?.register('./sw.js',{updateViaCache:'none'}).catch(()=>null)
function size(n){
 const i=n>=1048576?2:n>=1024?1:0
 return (n/1024**i).toLocaleString('ja-JP',{maximumFractionDigits:2})+' '+['B','KB','MB'][i]
}
async function showUsage(){
 const out=$('usage')
 const data=new Blob([JSON.stringify(s)]).size
 out.textContent='保存データ 約 '+size(data)
 try{
  const {usage}=await navigator.storage.estimate()
  if(Number.isFinite(usage)&&usage>0){
   out.textContent='約 '+size(usage)
   const note=document.createElement('small')
   note.textContent='（同じサイト全体の推定値。登録データは約 '+size(data)+'）'
   out.append(note)
  }
 }catch{}
}
function eraseDB(){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase('mochimono-v1')
  r.onblocked=()=>{view.textContent='ほかの画面で開いている「もちもの」を閉じてください。閉じると削除を続けます。'}
  r.onsuccess=()=>resolve()
  r.onerror=()=>reject(r.error)
 })
}
async function resetAll(){
 if(!confirm('このアプリの持ち物・写真・外出履歴とオフライン用データをすべて削除しますか？\nこの操作は取り消せません。'))return
 if(!confirm('最終確認です。全データを削除して初期化しますか？'))return
 tabs.hidden=true;tabs.style.display='none';query.hidden=foot.hidden=true
 view.textContent='初期化中です。この画面を閉じずにお待ちください。'
 db.close()
 s={items:[],trips:[]};closed.clear();dlg.innerHTML='';query.value=''
 const failed=[]
 try{await eraseDB()}catch{failed.push('IndexedDB')}
 try{
  await registration
  if(navigator.serviceWorker){
   const regs=await navigator.serviceWorker.getRegistrations()
   for(const r of regs)if(r.scope===scope){
    const installing=r.installing
    if(installing)await new Promise(done=>{
     const check=()=>{if(installing.state!=='installing')done()}
     installing.addEventListener('statechange',check);check()
    })
    await r.unregister()
   }
   if((await navigator.serviceWorker.getRegistrations()).some(r=>r.scope===scope))throw Error()
  }
 }catch{failed.push('Service Worker')}
 try{
  if('caches' in window){
   for(const name of (await caches.keys()).filter(ownCache))await caches.delete(name)
   if((await caches.keys()).some(ownCache))throw Error()
  }
 }catch{failed.push('キャッシュ')}
 view.innerHTML=failed.length?
 '<article>削除を確認できませんでした。対象は '+failed.join('、')+' です。<button onclick="resetAll()">再試行</button></article>':
 '<article class="empty"><h2>初期化しました</h2><p>利用を終了する場合は、このまま閉じてください。再開すると保存領域とオフライン用データを作り直します。</p><button class="main" onclick="location.reload()">オンラインで再開</button></article>'
}
