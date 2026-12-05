"use strict";
const $=id=>document.getElementById(id);
const fmt=new Intl.DateTimeFormat("ko-KR",{timeZone:"Asia/Seoul",year:"numeric",month:"long",day:"numeric"});
$("date").textContent=fmt.format(new Date());
let all=[],days=0,unreadOnly=false,loading=false,lastSignature=null;
const readKey='j-edu-brief-read-v1';
let readIds=new Set();try{const saved=JSON.parse(localStorage.getItem(readKey)||'[]');if(Array.isArray(saved))readIds=new Set(saved)}catch(e){}
const idOf=r=>JSON.stringify([r.url||'',r.title||'',r.published||r.day||'']);
const isUnread=r=>!readIds.has(idOf(r));
function persistRead(){try{localStorage.setItem(readKey,JSON.stringify([...readIds]))}catch(e){}}
function markRead(r){if(!r)return;readIds.add(idOf(r));persistRead();render()}
function syncUnread(){const n=all.filter(isUnread).length;$('new-count').textContent=n+'건';$('unread-filter').textContent='미확인 뉴스 ('+n+')';$('unread-filter').setAttribute('aria-pressed',String(unreadOnly));$('mark-all-read').disabled=n===0;document.title=(n?'('+n+') ':'')+'교육정책 브리핑 | 제천교육지원청';}

const isNews=r=>r.mode==="news";
const scopeOf=r=>r.scope||(/교육지원청|지역교육청/.test(r.org)?"district":/유치원|초등학교|중학교|고등학교|특수학교|초교|중교|고교/.test(r.org)?"school":/교육부/.test(r.org)?"moe":/의회/.test(r.org)?"council":/충북|충청북도/.test(r.org)?"cbe":"nation");
const dateOf=r=>validDate(r.published)?r.published:r.day;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"");
const setOptions=(id,values)=>{const selected=$(id).value;while($(id).options.length>1)$(id).remove(1);for(const value of [...new Set(values.filter(Boolean))].sort()){const o=document.createElement("option");o.value=value;o.textContent=value;$(id).append(o)}$(id).value=[...$(id).options].some(o=>o.value===selected)?selected:""};
const dayDiff=s=>validDate(s)?Math.floor((Date.now()-new Date(s+"T00:00:00+09:00").getTime())/86400000):Infinity;
function render(){syncUnread();const q=$("search").value.trim().toLowerCase(),org=$("org").value,topic=$("topic").value,status=$("status").value,mode=$("mode").value,scope=$("scope").value;
const chosen=all.filter(r=>(!unreadOnly||isUnread(r))&&(!mode||(isNews(r)?"news":"policy")===mode)&&(!scope||scopeOf(r)===scope)&&(!org||r.org===org)&&(!topic||r.topic===topic)&&(!status||r.type===status)&&(!days||dayDiff(dateOf(r))>=0&&dayDiff(dateOf(r))<days)&&(!q||[r.title,r.facts,isNews(r)?"":r.analysis,isNews(r)?"":r.local,r.topic,r.org,r.school,r.region,r.tags?.join(" ")].join(" ").toLowerCase().includes(q)));
$("list").innerHTML=chosen.length?chosen.map((r,i)=>{const link=/^https:\/\//.test(r.url||"")?'<a class="source-link" href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">공식 원문 또는 원 보도 열기 ↗</a>':"<span>원문 링크 미확인</span>";return '<article class="record'+(isUnread(r)?' unread-record':'')+'" data-record-index="'+i+'"><div class="meta">'+(isUnread(r)?'<span class="new-chip">NEW</span>':'')+'<span>'+esc(dateOf(r))+'</span><span>· '+esc(r.org)+'</span><span class="chip">'+esc(r.topic)+'</span>'+(r.type&&r.type!=="새 소식"?'<span class="chip changed">'+esc(r.type)+'</span>':"")+(r.priority==="높음"?'<span>● 주요</span>':"")+'</div><h3>'+esc(r.title)+'</h3><p class="desc">'+esc(r.facts)+'</p>'+(isNews(r)?'<div class="news-source">교육현장 소식 · '+link+'</div>':'<details><summary>분석 · 업무 영향 · 출처 보기</summary><div class="detail-body"><h4>해석 및 분석</h4><p>'+esc(r.analysis||"별도 분석 없음")+'</p><h4>제천교육지원청 업무 영향</h4><p>'+esc(r.local||"검토 사항 없음")+'</p>'+(r.before||r.after?'<h4>변경 전후</h4><p>변경 전: '+esc(r.before||"—")+'\n변경 후: '+esc(r.after||"—")+'</p>':"")+'<h4>발표·적용 시점</h4><p>발표: '+esc(r.published||"미확인")+' / 적용: '+esc(r.effective||"미확인")+'</p>'+link+'</div></details>')+(isUnread(r)?'<button type="button" class="mark-read" data-read="'+i+'">읽음 처리</button>':'')+'</article>'}).join(""):'<div class="empty">해당 조건에 맞는 자료가 없습니다.<br>아직 검증된 뉴스가 등록되지 않았다면 다음 데이터 갱신을 확인해 주세요.</div>';$("list").querySelectorAll('[data-read]').forEach(b=>b.addEventListener('click',()=>markRead(chosen[Number(b.dataset.read)])));$("list").querySelectorAll('.source-link').forEach(a=>a.addEventListener('click',()=>{const r=chosen[Number(a.closest('[data-record-index]').dataset.recordIndex)];if(r){readIds.add(idOf(r));persistRead();setTimeout(render,0)}}));}
for(const id of ["search","org","topic","status","mode","scope"])$(id).addEventListener("input",render);
document.querySelectorAll(".tabs button").forEach(b=>b.addEventListener("click",()=>{days=Number(b.dataset.days);document.querySelectorAll(".tabs button").forEach(t=>t.classList.toggle("active",t===b));render()}));
async function refreshNews(){if(loading)return;loading=true;return fetch("./data/briefings.json",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("데이터 조회 실패");return r.json()}).then(d=>{const signature=JSON.stringify(d);if(signature===lastSignature)return;lastSignature=signature;all=(Array.isArray(d.records)?d.records:[]).filter(r=>r&&r.title&&validDate(r.day)).sort((a,b)=>dateOf(b).localeCompare(dateOf(a))||b.day.localeCompare(a.day));$("updated").textContent=d.updated_at?"자료 갱신: "+d.updated_at:"아직 등록된 브리핑이 없습니다";$("total").textContent=all.length;$("weekly").textContent=all.filter(r=>dayDiff(dateOf(r))>=0&&dayDiff(dateOf(r))<7).length;$("important").textContent=all.filter(r=>r.priority==="높음").length;$("changes").textContent=all.filter(r=>!isNews(r)&&["변경","신설","통합","폐지"].includes(r.type)).length;setOptions("org",all.map(r=>r.org));setOptions("topic",all.map(r=>r.topic));setOptions("status",all.map(r=>r.type));render()}).catch(()=>{if(all.length)return;$("updated").textContent="자료를 불러오지 못했습니다";$("list").innerHTML='<div class="empty">브리핑 자료를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</div>'}).finally(()=>{loading=false})}
$('unread-filter').addEventListener('click',()=>{unreadOnly=!unreadOnly;render()});
$('mark-all-read').addEventListener('click',()=>{if(!confirm('현재 등록된 모든 뉴스를 읽음 처리하시겠습니까?'))return;all.forEach(r=>readIds.add(idOf(r)));persistRead();render()});
refreshNews();
setInterval(()=>{if(!document.hidden&&navigator.onLine)refreshNews()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNews()});
window.addEventListener('focus',refreshNews);
window.addEventListener('online',refreshNews);
