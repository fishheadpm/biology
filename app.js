const modes=['一問一答','選択','複数選択','並べ替え','計算']
const units={}
const all=[]
const main=document.querySelector('main')

function figure(path){
 return path ? '<img class="diagram" src="'+path+'" alt="問題の模式図">' : ''
}

function loadData(data){
 const ids=new Set()
 for(const round of data.rounds){
  const unit=round.id
  const items=[]
  units[unit]={title:round.name,items}
  for(const item of round.questions){
   const mode=modes.indexOf(item.type)
   if(mode<0 || !item.id || ids.has(item.id)) throw Error('問題形式またはIDを確認してください。')
   ids.add(item.id)
   const a=Array.isArray(item.answer)?item.answer.join(mode===3?'>':'+'):item.answer
   const question={unit,id:item.id,mode,q:item.question,a,others:(item.distractors||[]).join('/'),
    hint:item.explanation||'',fig:item.image||''}
   items.push(question)
   all.push(question)
   // 初回のみ旧版の「単元番号＋問題文」から固定IDへ移行
   const oldKey=unit+item.question
   if(Object.hasOwn(historyMap,oldKey)){
    historyMap[item.id] ??= historyMap[oldKey]
    delete historyMap[oldKey]
   }
  }
 }
 save()
}

async function init(){
 const button=document.querySelector('header button')
 button.disabled=true
 main.textContent='問題を読み込んでいます…'
 try{
  const response=await fetch('./biology.json',{cache:'no-cache'})
  if(!response.ok) throw Error(response.status)
  loadData(await response.json())
  button.disabled=false
  home()
 }catch(error){
  console.error(error)
  main.textContent=location.protocol==='file:'?'GitHub PagesなどのWebサーバーで開いてください。':'biology.json の配置と内容を確認してください。'
 }
}
const key='bio-17-23-v1:'+location.pathname
let historyMap={},warning='',filter='all',scope,queue,index,score,selected,current,marked
try{historyMap=JSON.parse(localStorage.getItem(key)||'{}')}catch{warning='履歴を読み込めません。'}
function save(){
 try{localStorage.setItem(key,JSON.stringify(historyMap))}
 catch{warning='このブラウザでは履歴を保存できません。'}
}
function shuffle(list){
 const result=[...list]
 for(let i=result.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
function pool(n){
 return (n?units[n].items:all).filter(t=>filter==='all'||(filter==='fig'?t.fig:t.mode===Number(filter)))
}
function done(list){return list.filter(t=>historyMap[t.id]===true).length}
function misses(list){return list.filter(t=>historyMap[t.id]===false)}
function home(){
 scope=''
 const list=pool()
 main.innerHTML=`<div class="hero"><small>テスト対策　／　6単元</small><h1>生物の総復習</h1>
 <p>習得済み　${done(list)} / ${list.length} 問</p>
 <svg viewBox="0 0 140 130">${Array.from({length:13},(_,i)=>{
 const d=33*Math.cos(i*.43)
 return `<path stroke="#88cdb4" stroke-width="3" d="M${70-d} ${i*10}h${2*d}"/><circle cx="${70-d}" cy="${i*10}" r="4" fill="#f7c375"/><circle cx="${70+d}" cy="${i*10}" r="4" fill="white"/>`}).join('')}</svg></div>
 ${warning}<select aria-label="問題形式" onchange="filter=this.value;home()"><option value="all">すべての形式</option><option value="fig">図のある問題</option>${modes.map((m,i)=>`<option value="${i}">${m}</option>`).join('')}</select>
 <div class="row"><button class="primary" onclick="menu('')">全単元ミックス</button><button onclick="start('miss')" ${misses(list).length?'':'disabled'}>苦手復習　${misses(list).length}</button></div>
 <div class="grid">${Object.entries(units).map(([n,u])=>{
 const items=pool(n)
 return `<button class="unit" onclick="menu('${n}')" ${items.length?'':'disabled'}><small>No.${n}　・　${done(items)}/${items.length}</small><b>${u.title}</b><progress max="${items.length||1}" value="${done(items)}"></progress></button>`
 }).join('')}</div><small>正解した問題は「続きから」の出題対象から外れます。履歴はこのブラウザに保存されます。</small>`
 main.querySelector('select').value=filter
 window.scrollTo(0,0)
}
function menu(n){
 scope=n
 const items=pool(n),left=items.length-done(items),wrong=misses(items).length
 main.innerHTML=`<section><small>${filter==='all'?'全形式':filter==='fig'?'図のある問題':modes[filter]}</small><h2>${n?units[n].title:'全単元ミックス'}</h2>習得済み　${done(items)} / ${items.length} 問</section>
 <button class="primary" onclick="start('continue')" ${left?'':'disabled'}>続きから　${left}問</button>
 <button onclick="start('miss')" ${wrong?'':'disabled'}>苦手な問題だけ　${wrong}問</button>
 <button onclick="start('all')">最初から全問　${items.length}問</button>
 <button onclick="start('short')">ランダムで${Math.min(10,items.length)}問</button>
 <small>どのコースでも今回の採点結果で各問の履歴を更新します。</small>
 <details><summary>履歴の管理</summary><button onclick="resetProgress()">選択範囲の履歴を消去</button></details>`
}
function resetProgress(){
 if(!confirm('表示中の範囲（'+pool(scope).length+'問）の履歴を消去しますか？'))return
 for(const t of pool(scope))delete historyMap[t.id]
 save()
 menu(scope)
}
function start(type){
 const items=pool(scope)
 queue=shuffle(type==='miss'?misses(items):type==='continue'?items.filter(t=>!historyMap[t.id]):items)
 if(type==='short')queue=queue.slice(0,10)
 index=score=0
 show()
}
function show(){
 window.scrollTo(0,0)
 if(index===queue.length){
 main.innerHTML=`<section><h2>今回の結果</h2><h1>${score} / ${index} 問正解</h1>${warning}</section>
 ${misses(queue).length?'<button class="primary" onclick="retry()">今回の間違いをもう一度</button>':''}<button onclick="menu(scope)">コース選択へ</button>`
 return
 }
 current=queue[index]
 marked=false
 selected=[]
 const {unit,q,a,mode,fig,others}=current
 main.innerHTML=`<div><small>No.${unit}　${units[unit].title}　｜　${index+1} / ${queue.length}</small><progress value="${index+1}" max="${queue.length}"></progress></div>
 <section><small>${modes[mode]}</small><h2>${q}</h2>${figure(fig)}</section><div class="answers"></div><div id="result"></div>`
 const box=main.querySelector('.answers')
 if(mode===0){
 box.innerHTML='<button class="primary" onclick="reveal()">答えを見る</button>'
 }else if(mode===4){
 box.innerHTML=`<form class="row"><input required inputmode="decimal" placeholder="数値" aria-label="答え"><b>${a.split(' ')[1]}</b><button class="primary">採点</button></form>`
 box.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const value=box.querySelector('input').value.normalize('NFKC').trim().replaceAll(',','')
 if(value)grade(Number(value)===parseFloat(a),value)
 }
 }else{
 const options=shuffle([...a.split(/[+>]/),...others.split('/').filter(Boolean)])
 if(mode===3&&options.join('>')===a)options.reverse()
 options.forEach(item=>{
 const button=document.createElement('button')
 button.textContent=item
 button.onclick=()=>{
 if(mode===1)return grade(a===item,item)
 if(selected.includes(item))selected=selected.filter(x=>x!==item)
 else selected.push(item)
 options.forEach((label,i)=>{
 const pos=selected.indexOf(label)
 box.children[i].classList.toggle('on',pos>=0)
 box.children[i].textContent=(pos<0?'':mode===3?(pos+1)+'．':'✓ ')+label
 })
 check.disabled=mode===3?selected.length!==options.length:!selected.length
 }
 box.append(button)
 })
 const check=document.createElement('button')
 if(mode!==1){
 check.className='primary'
 check.textContent='採点する'
 check.disabled=true
 check.onclick=()=>grade(mode===3?selected.join('>')===a:selected.slice().sort().join('+')===a.split('+').sort().join('+'),selected.join(mode===3?' → ':'、'))
 box.append(check)
 }
 }
}
function retry(){
 queue=shuffle(misses(queue))
 index=score=0
 show()
}
function reveal(){
 main.querySelector('.answers').innerHTML=`<section class="note"><h2>${current.a}</h2>${current.hint}</section><div class="row"><button onclick="grade(false)">わからなかった</button><button class="primary" onclick="grade(true)">わかっていた</button></div>`
}
function grade(ok,answer){
 if(marked)return
 marked=true
 historyMap[current.id]=ok
 save()
 if(ok)score++
 main.querySelector('.answers').remove()
 const result=document.querySelector('#result')
 result.className='answers'
 result.innerHTML=`<section class="${ok?'note':'wrong'}"><b>${ok?'正解！':'もう一度復習'}</b><p></p><h2>${current.a.replaceAll('>',' → ').replaceAll('+','、')}</h2>${current.hint}</section>${warning}<button class="primary" onclick="index++;show()">${index+1===queue.length?'結果を見る':'次の問題へ'}</button>`
 if(!ok&&answer)result.querySelector('p').textContent='あなたの答え　'+answer
 result.scrollIntoView({block:'nearest'})
}
init()
