let db,s={items:[],trips:[]},tab=0,closed=new Set()
const $=id=>document.getElementById(id),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const children=id=>s.items.filter(x=>x.p===id), find=id=>s.items.find(x=>x.id===id), path=x=>x.p?path(find(x.p))+' › '+x.n:x.n
const all=x=>[x,...children(x.id).flatMap(all)], picked=()=>s.items.filter(x=>!x.f&&x.c)
const req=indexedDB.open('mochimono-v1',1)
req.onupgradeneeded=()=>req.result.createObjectStore('data')
req.onerror=()=>alert('保存領域を開けません。設定を確認してください。')
req.onsuccess=()=>{db=req.result;let r=db.transaction('data').objectStore('data').get(1);r.onsuccess=()=>{s=r.result||s;draw()}}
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
 return `<div class="row"><input aria-label="${esc(x.n)}を選択" type="checkbox" ${!a.length?'disabled':k===a.length?'checked':k?'data-partial':''} onchange="toggle(${id},this.checked)">${x.pic?`<img src="${x.pic}" alt="">`:''}<button class="name" onclick="${x.f?'fold':'edit'}(${id})">${x.f?(hide?'▸ ':'▾ '):''}${esc(x.n)} ${x.f?`<small>${k}/${a.length}</small>`:''}</button>${x.f?`<button aria-label="中に追加" onclick="edit(0,${id})">＋</button>`:''}<button aria-label="編集" onclick="edit(${id})">•••</button></div>`+(x.f&&!hide?`<div class="${d<4?'sub':''}">${children(id).map(y=>tree(y,d+1)).join('')}</div>`:'')
}
function draw(){
 tabs.innerHTML=['持ち物','外出履歴','設定'].map((n,i)=>`<button class="${i===tab?'on':''}" onclick="go(${i})">${n}</button>`).join('')
 query.hidden=tab!==0||!s.items.length
 foot.hidden=tab!==0||!s.items.length
 const k=picked().length,total=s.items.filter(x=>!x.f).length
 foot.innerHTML=`<button class="main wide" onclick="depart()" ${k?'':'disabled'}>外出を記録する　${k} 点　→</button>`
 if(tab===0){
 let rows=children(0).map(x=>tree(x)).filter(Boolean).map(r=>'<article>'+r+'</article>').join('')
 view.innerHTML=!s.items.length?`<article class="empty"><img src="icon.png" alt=""><h2>最初のカバンを登録</h2><p>カバンの「＋」からポケットや持ち物を追加できます。</p><button class="main" onclick="edit(0,0,true)">＋ カバンを作る</button><br><button onclick="demo()">サンプルで試す</button></article>`:`<div class="row"><b class="name">選択中　${k} / ${total} 点</b><button onclick="s.items.forEach(x=>x.c=false);save()">選択解除</button></div><progress max="${total||1}" value="${k}"></progress>${rows||'<p>見つかりませんでした</p>'}`
 document.querySelectorAll('[data-partial]').forEach(x=>x.indeterminate=true)
 }else if(tab===1){
 view.innerHTML=s.trips.map((t,i)=>`<article><details ${i?'':'open'}><summary>${new Date(t.time).toLocaleString('ja-JP',{dateStyle:'short',timeStyle:'short'})}　${t.list.length}点<br><small>${t.end?'帰宅済み':'帰宅チェック'}　${t.list.filter(x=>x.ok).length} / ${t.list.length}</small></summary>${t.list.map((x,j)=>`<label class="line"><input type="checkbox" ${x.ok?'checked':''} ${t.end?'disabled':''} onchange="s.trips[${i}].list[${j}].ok=this.checked;save();document.querySelectorAll('details')[${i}].open=true">${esc(x.name)}</label>`).join('')}<button class="soft" onclick="finish(${i})">${t.end?'再確認する':'帰宅を記録'}</button><button class="red" onclick="if(confirm('この履歴を削除しますか？')){s.trips.splice(${i},1);save()}">削除</button></details></article>`).join('')||'<p>出発時に選んだ持ち物と収納場所がここに残ります。</p>'
 }else view.innerHTML=`<article><h2>バックアップ</h2><p>写真と履歴はこの端末内に保存されます。機種変更やデータ消去の前にファイルを保存してください。公開リポジトリには置かないでください。</p><button class="main wide" onclick="backup()">ファイルに保存</button><h3>復元</h3><input type="file" accept=".json" onchange="restore(this.files[0])"></article>`
}
function demo(){s.items=['通勤カバン','ポケット1','財布','家の鍵','ポーチ','充電器'].map((n,i)=>({id:i+1,n,p:[0,1,2,2,1,5][i],f:[0,1,4].includes(i)}));save()}
function depart(){let list=picked().map(x=>({name:path(x),ok:false}));if(!list.length||!confirm('この内容で出発しますか？\n'+list.map(x=>x.name).join('\n')))return;s.trips.unshift({time:Date.now(),list});picked().forEach(x=>x.c=false);go(1);save()}
function finish(i){let t=s.trips[i];if(!t.end&&t.list.some(x=>!x.ok)&&!confirm('未確認の持ち物があります。帰宅済みにしますか？'))return;t.end=t.end?0:Date.now();save()}
function edit(id=0,p=0,folder=false){
 const x=find(id)||{id:Math.max(0,...s.items.map(y=>y.id))+1,p,n:'',f:folder},skip=all(x)
 dlg.innerHTML=`<form id="editor"><h2>${id?'編集・移動':'新しく追加'}</h2><label>種類<select id="kind" ${id?'disabled':''}><option value="item">持ち物</option><option value="folder" ${x.f?'selected':''}>収納（カバン・ポケットなど）</option></select></label><label>名前<input required maxlength="80" id="titleInput" value="${esc(x.n)}"></label><label>入れる場所<select id="parentInput"><option value="0">一番上</option>${s.items.filter(y=>y.f&&!skip.includes(y)).map(y=>`<option value="${y.id}" ${x.p===y.id?'selected':''}>${esc(path(y))}</option>`).join('')}</select></label><label>写真（任意）<input id="photo" type="file" accept="image/*"></label>${x.pic?'<label><input id="removePic" type="checkbox">写真を外す</label>':''}<button class="main wide">保存</button><button type="button" onclick="dlg.close()">キャンセル</button>${id?'<button type="button" class="red" id="del">削除</button>':''}</form>`
 if(id)$('del').onclick=()=>{if(confirm(x.n+'を削除しますか？'+(skip.length>1?'中身もすべて削除されます。':''))){s.items=s.items.filter(y=>!skip.includes(y));dlg.close();save()}}
 $('editor').onsubmit=async e=>{
 e.preventDefault()
 let n=$('titleInput').value.trim(),p=+$('parentInput').value,f=$('kind').value==='folder',file=$('photo').files[0],pic=$('removePic')?.checked?'':x.pic
 if(!n)return alert('名前を入力してください')
 const form=e.target
 if(file){try{form.querySelector('.main').disabled=true;pic=await shrink(file)}catch{alert('写真を読み込めません。別の画像を選んでください。');return}finally{form.querySelector('.main').disabled=false}}
 if(!dlg.open||!form.isConnected)return
 Object.assign(x,{n,p,f,pic});if(!id)s.items.push(x)
 for(let a=find(p);a;a=find(a.p))closed.delete(a.id)
 dlg.close();go(0);save()
 }
 dlg.showModal();$('titleInput').focus()
}
async function shrink(file){
 let im=new Image(),url=URL.createObjectURL(file)
 try{im.src=url;await im.decode();let c=document.createElement('canvas'),r=Math.min(1,720/Math.max(im.width,im.height));c.width=im.width*r;c.height=im.height*r;c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}finally{URL.revokeObjectURL(url)}
}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='mochimono-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
async function restore(file){
 if(!file)return
 try{
 let b=JSON.parse(await file.text()),m=new Map(b.items.map(x=>[x.id,x]))
 if(m.size!==b.items.length||!Array.isArray(b.items)||!Array.isArray(b.trips))throw Error()
 for(let x of b.items){
 if(!Number.isSafeInteger(x.id)||x.id<=0||typeof x.n!=='string'||typeof x.f!=='boolean'||(x.pic&&!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(String(x.pic))))throw Error()
 let seen=new Set()
 for(let y=x;y.p!==0;y=m.get(y.p)){if(!m.get(y.p)?.f||seen.has(y))throw Error();seen.add(y)}
 }
 for(let t of b.trips)if(!Number.isFinite(t.time)||!Array.isArray(t.list)||t.list.some(y=>typeof y.name!=='string'))throw Error()
 if(confirm('現在のデータをバックアップの内容で置き換えますか？')){s=b;closed.clear();go(0);save()}
 }catch{alert('バックアップを読み込めませんでした')}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>alert('オフライン設定に失敗しました。通信状態を確認してください。'))
