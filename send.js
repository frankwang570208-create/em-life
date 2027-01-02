/* 電磁與生活：紀錄表的「送出」
   學生填班級、座號、姓名和「我的發現」，按送出：
   1. 整理成文字並複製（沒有網路也能交）
   2. 網頁放在 GitHub 網站上、又有 Firebase 設定時，同時送到老師的雲端（匿名登入）
   同一個實驗＋班級＋座號固定一份資料，重複送出只會更新成最新的。 */
(function(){
const css=`.es{display:grid;gap:8px;margin-top:8px;padding:12px;border:1.5px solid #d5dde8;border-radius:14px;background:#f4f7fb;color:#1e2d45;color-scheme:light}
.es-h{font-weight:900;color:#1f3a60;font-size:1.08em}
.es-who{display:grid;grid-template-columns:1fr 1fr 1.4fr;gap:8px}
.es label{display:grid;gap:3px}
.es label>span{font-weight:900;font-size:.95em;color:#1f3a60}
.es input,.es textarea{font:inherit;font-size:16px;color:#1e2d45;background:#fff;border:1.5px solid #b9c6d8;border-radius:10px;padding:6px 8px;min-height:44px;width:100%}
.es input::placeholder,.es textarea::placeholder{color:#8a97a8;font-weight:400}
.es textarea{resize:vertical;min-height:60px;line-height:1.45}
.es input:focus-visible,.es textarea:focus-visible,.es-btn:focus-visible{outline:3px solid #f0b429;outline-offset:2px}
.es-btn{justify-self:stretch;min-height:52px;font:inherit;font-size:1.12em;font-weight:900;color:#fff;background:#2b6cb0;border:1.5px solid #2b6cb0;border-radius:14px;cursor:pointer}
.es-btn:disabled{background:#25855a;border-color:#25855a;opacity:.9;cursor:default}
.es-msg{margin:0;font-weight:800;font-size:.92em;color:#1f7a52;min-height:1.2em}
.es-msg.w{color:#b83a32}
.es-text{font-size:14px!important;min-height:90px!important}
[hidden].es-text{display:none}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const WHO='em-who-v1',mounts=[];
const rd=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const wr=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const who=()=>{try{return JSON.parse(rd(WHO)||'{}')}catch(e){return {}}};
const clean=v=>String(v||'').trim().replace(/[\/\s]+/g,'');
const pad=n=>String(n).padStart(2,'0');
const cloudOn=()=>{const C=window.EM_FIREBASE;return !!(C&&C.apiKey&&/\.github\.io$/.test(location.hostname))};
let fb=null;
async function cloud(data){
  const C=window.EM_FIREBASE,V='13.4.0',U=n=>`https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`;
  if(!fb){const [ap,au,fs]=await Promise.all([import(U('app')),import(U('auth')),import(U('firestore'))]);
    /* 學生用自己的 app 名稱，不會蓋掉老師頁的 Google 登入 */
    const app=ap.getApps().find(a=>a.name==='em-student')||ap.initializeApp(C,'em-student');
    fb={au,fs,auth:au.getAuth(app),db:fs.getFirestore(app)};}
  await fb.auth.authStateReady();if(!fb.auth.currentUser)await fb.au.signInAnonymously(fb.auth);
  const id=`${data.lab}_${data.cls}_${data.no}`;
  await fb.fs.setDoc(fb.fs.doc(fb.db,'submissions',id),{...data,uid:fb.auth.currentUser.uid,count:fb.fs.increment(1),createdAt:fb.fs.serverTimestamp()});
  return 'ok';
}
let uid=0;
function mount(host,o){
  const n=++uid,box=document.createElement('div');box.className='es';
  box.innerHTML=`<div class="es-h">送出給老師</div>
<div class="es-who"><label><span>班級</span><input id="es-c${n}" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="例：601"></label><label><span>座號</span><input id="es-n${n}" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="例：5"></label><label><span>姓名</span><input id="es-m${n}" maxlength="12" autocomplete="off" placeholder="你的名字"></label></div>
<label><span>我的發現</span><textarea id="es-f${n}" rows="2" maxlength="2000" placeholder="看完上面的紀錄表，寫下你發現的規律"></textarea></label>
<button class="es-btn" id="es-b${n}" type="button">送出</button>
<p class="es-msg" id="es-g${n}" aria-live="polite"></p>
<textarea class="es-text" id="es-t${n}" readonly hidden aria-label="送出的文字"></textarea>`;
  host.appendChild(box);
  const q=s=>box.querySelector(s),cl=q('#es-c'+n),no=q('#es-n'+n),nm=q('#es-m'+n),fd=q('#es-f'+n),btn=q('#es-b'+n),msg=q('#es-g'+n),ta=q('#es-t'+n);
  const FK='em-find-'+o.key;
  const fill=()=>{const w=who();cl.value=w.cl||'';no.value=w.no||'';nm.value=w.nm||''};fill();fd.value=rd(FK)||'';
  const keep=()=>{wr(WHO,JSON.stringify({cl:cl.value,no:no.value,nm:nm.value}));mounts.forEach(m=>m!==me&&m.fill())};
  [cl,no,nm].forEach(i=>i.addEventListener('input',keep));fd.addEventListener('input',()=>wr(FK,fd.value));
  const me={fill};mounts.push(me);
  let sent=null;const sig=()=>JSON.stringify([o.data(),fd.value.trim(),cl.value,no.value,nm.value]);
  setInterval(()=>{if(sent!==null&&sig()!==sent){sent=null;btn.disabled=false;btn.textContent='送出'}},800);
  btn.onclick=async()=>{
    const d=o.data(),find=fd.value.trim(),t=new Date();
    const lines=[`【${o.lab}】`,`班級：${cl.value||'（未填）'}　座號：${no.value||'（未填）'}　姓名：${nm.value||'（未填）'}`,
      `時間：${t.getFullYear()}/${t.getMonth()+1}/${t.getDate()} ${pad(t.getHours())}:${pad(t.getMinutes())}`,
      `紀錄：完成 ${d.total} 項，預測正確 ${d.correct} 項`,...d.lines,`${d.ruleName}：${d.rule}`,`我的發現：${find||'（未填）'}`];
    const text=lines.join('\n');ta.value=text;ta.hidden=false;
    let copied=false;try{await navigator.clipboard.writeText(text);copied=true}catch(e){}
    if(!copied){try{ta.focus();ta.select();copied=document.execCommand('copy')}catch(e){}}
    const warn=(!d.total?'　提醒：紀錄表還是空的。':'')+(!find?'　提醒：我的發現還沒寫。':'');
    let s='off';
    if(cloudOn()){
      if(!clean(cl.value)||!clean(no.value))s='need';
      else{msg.className='es-msg';msg.textContent='送出中…';btn.disabled=true;
        try{s=await cloud({lab:o.lab.slice(0,40),cls:clean(cl.value).slice(0,6),no:clean(no.value).slice(0,3),name:nm.value.trim().slice(0,12),
          records:d.lines.slice(0,300).map(x=>x.slice(0,300)),total:d.total|0,correct:d.correct|0,rule:String(d.rule).slice(0,10),find:find.slice(0,2000)})}catch(e){s='err'}
        btn.disabled=false;}
    }
    const cp=copied?'也已複製成文字。':'下面的文字可以長按複製。';
    msg.className='es-msg'+(s==='need'||s==='err'||warn?' w':'');
    msg.textContent=(s==='ok'?'已送到老師的雲端 ✓ 再送一次只會更新成最新的內容。'+cp
      :s==='need'?'要先填班級和座號，才能送到老師的雲端。'
      :s==='err'?'雲端送出沒有成功（可能沒有網路），請把下面的文字交給老師。'
      :(cloudOn()?'':(/\.github\.io$/.test(location.hostname)?'':'這是預覽頁，還不會送到雲端。'))+(copied?'已複製！貼到老師指定的地方就完成送出。':'請長按下面的文字，全選後複製，再貼到老師指定的地方。'))+(s==='need'?'':warn);
    if(s==='ok'){sent=sig();btn.disabled=true;btn.textContent='已送出 ✓'}
  };
}
window.EMSend={mount};
})();
