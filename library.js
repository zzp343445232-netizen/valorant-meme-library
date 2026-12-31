"use strict";
const $ = id => document.getElementById(id);
const db = JSON.parse($("library").textContent);
const cards = db.cards, all = new Map(cards.map(c=>[c.id,c]));
const esc = s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const norm = s => String(s).normalize("NFKC").toLowerCase().replace(/[\s，,。·.!?！？、]/gu,"");
const mention = s => esc(s).replace(/\bV(\d{2,4})\b/g,id=>all.has(id)?'<a class="rel" href="#'+id+'">'+id+'</a>':id);
const mobile = matchMedia("(max-width:800px)");
function fitSearch(){$("q").placeholder=innerWidth<510?"搜梗名、特工或选手":"搜梗名、特工、选手或一句话"}
fitSearch();
window.addEventListener("resize",fitSearch);
const search = new Map(cards.map(c=>[c.id,norm([c.id,c.category,c.kind,c.name,...c.aliases,...c.scenes,c.meaning,c.usage,c.caution,c.variation,...c.refs.flatMap(e=>[e.author,e.platform,e.excerpt,...e.quotes])].join("|"))]));
const filterIds=["cat","scene","platform","extra"];
const selectedHash=()=>location.hash.slice(1).toUpperCase();
let selected=all.has(selectedHash())?selectedHash():cards[0].id, view=[], notice;
$("total").textContent=cards.length;
$("nsources").textContent=db.sources;
$("date").textContent=db.date.replaceAll("-",".");
$("recent").textContent=Number(db.date.slice(5,7))+" 月有新样本";
function options(id,arr){
 for(const v of new Set(arr)) $(id).add(new Option(v,v));
}
options("cat",cards.map(c=>c.category));
options("scene",db.scenes);
options("platform",cards.flatMap(c=>c.refs.map(x=>x.platform)));
function findCards(){
 const query=$("q").value.trim(),q=norm(query),exact=all.has(query.toUpperCase());
 const [cat,scene,platform,extra]=filterIds.map(k=>$(k).value);
 const other={
  "第一批": c=>c.group==="第一批","第二批": c=>c.group==="第二批",
  "有补充用法":c=>c.variation,"有评论短摘":c=>c.refs.some(e=>e.quotes.length),
  "recent":c=>c.last.slice(0,7)===db.date.slice(0,7),
  "仅一条直链":c=>c.refs.length===1,"有待核提示":c=>c.flag
 };
 view=cards.filter(c=>(exact ? c.id===query.toUpperCase():!q||search.get(c.id).includes(q))
  &&(!cat||cat===c.category)&&(!scene||c.scenes.includes(scene))
  &&(!platform||c.refs.some(e=>e.platform===platform))&&(!extra||other[extra](c)));
 const rank=c=>norm(c.name).includes(q)?0:c.aliases.some(a=>norm(a).includes(q))?1:2;
 if($("order").value==="latest")view.sort((a,b)=>b.last.localeCompare(a.last));
 else if($("order").value==="number")view.sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
 else if(q)view.sort((a,b)=>rank(a)-rank(b));
 $("count").textContent=view.length+" / "+cards.length;
 $("refine").classList.toggle("active",filterIds.some(n=>$(n).value));
 for(const id of filterIds)$(id).parentElement.classList.toggle("active",!!$(id).value);
 $("index").innerHTML=view.map(c=>'<a class="item" id="i'+c.id+'" href="#'+c.id+'"><span class="seq">'+c.id+'</span><span><b>'+esc(c.name)+'</b><small>'+esc(c.category)+' · '+esc($("order").value==="latest"?(c.last||"日期不详"):c.kind)+'</small></span></a>').join("");
}
function showRef(e){
 const title=esc(e.author||e.platform);
 return '<section class="source"><div class="sourcehead"><div class="source-name"><span class="tag green">'+esc(e.platform)+'</span><b>'+title+'</b><time>'+esc(e.date)+'</time></div>'+
 '<a href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer" aria-label="查看来源，'+title+'，新窗口打开">查看来源</a></div>'+
 (e.excerpt?'<p>'+esc(e.excerpt)+'</p>':'')+
 e.quotes.map(t=>'<blockquote><span>评论短摘</span>'+esc(t)+'</blockquote>').join("")+'</section>';
}
function actions(i){
 return '<div class="actions"><button id="prev" '+(i<=0?'disabled':'')+'>上一条</button><button id="next" '+(i>=view.length-1?'disabled':'')+'>下一条</button><button class="copy" id="copy"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.4.6l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.4-.6l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>复制本条链接</button></div>';
}
function align(){
 const a=$("i"+selected),box=$("index");
 if(!a||!box.clientHeight)return;
 const r=a.getBoundingClientRect(),b=box.getBoundingClientRect();
 if(r.top<b.top-1||r.bottom>b.bottom+1)box.scrollTop+=r.top-b.top-(b.height-r.height)/2;
}
function collapse(state){
 const hide=mobile.matches&&state&&view.length>0;
 $("directory").classList.toggle("closed",hide);
 $("fold").setAttribute("aria-expanded",String(!hide));
 $("fold").disabled=!mobile.matches||!view.length;
 if(!hide)align();
}
function render(id){
 const index=view.findIndex(c=>c.id===id);
 const c=view[index],box=$("detail");
 $("index").querySelector('[aria-current="true"]')?.removeAttribute("aria-current");
 selected=c?.id||"";
 if(!c){
  document.title="无畏契约热梗库";
  box.innerHTML='<div class="empty"><b>没找到匹配的梗卡</b><p>可以试试角色别称，或者减少筛选条件。</p><button id="again">查看全部梗卡</button></div>';
  $("again").onclick=reset;return;
 }
 $("i"+id).setAttribute("aria-current","true");
 document.title=c.name+" · 无畏契约热梗库";
 const use=(label,t,css="")=>'<div class="use '+css+'"><b>'+label+'</b><div>'+mention(t)+'</div></div>';
 const refs=c.refs.slice().sort((a,b)=>Number(b.platform===$("platform").value)-Number(a.platform===$("platform").value));
 box.innerHTML='<div class="row top"><div class="tags"><span class="code">'+c.id+'</span><span class="tag green">'+esc(c.category)+'</span><span class="tag">'+esc(c.kind)+'</span></div>'+actions(index)+'</div>'+
 '<h2>'+esc(c.name)+'</h2><div class="alias"><b>相关词</b>'+c.aliases.map(t=>'<span>'+esc(t)+'</span>').join("")+'</div>'+
 '<p class="blurb">'+mention(c.meaning)+'</p>'+use("怎么接",c.usage)+(c.variation?use("另一种",c.variation):"")+use("留意",c.caution,"note")+
 '<div class="tags context"><small>同场景</small>'+c.scenes.map(t=>'<button data-scene="'+esc(t)+'" aria-pressed="'+($("scene").value===t)+'">'+esc(t)+'</button>').join("")+'</div>'+
 '<div class="row section"><h3>用例与出处 · '+refs.length+'</h3><span class="helper">'+(c.last?'最近样本 '+esc(c.last):'暂无样本日期')+'</span></div>'+
 (c.flag?'<p class="flag">'+esc(c.flag)+'</p>':'')+refs.map(showRef).join("");
 $("prev").onclick=()=>go(view[index-1]?.id);
 $("next").onclick=()=>go(view[index+1]?.id);
 $("copy").onclick=copy;
 align();
}
function address(id,push=false){
 const hash=id?"#"+id:"";
 if(location.hash!==hash)history[push?"pushState":"replaceState"](null,"",location.pathname+location.search+hash);
}
function go(id,push=true){
 if(!all.has(id))return;
 if(!view.some(x=>x.id===id)){clear();findCards()}
 render(id);address(id,push);collapse(true);
 if($("detail").getBoundingClientRect().top<0) $("detail").scrollIntoView({block:"start"});
}
function refresh(keep=false){
 findCards();
 const id=keep&&view.some(c=>c.id===selected)?selected:view[0]?.id;
 $("index").scrollTop=0;
 render(id);address(selected);collapse(false);
}
function clear(){
 for(const id of [...filterIds,"q"])$(id).value="";
 $("order").value="default";
}
function reset(){clear();refresh();window.scrollTo(0,0)}
async function copy(){
 const id=selected,url=new URL(location.pathname,location.origin);
 url.hash=id;
 try{
  await navigator.clipboard.writeText(url.href);
  $("toast").textContent="已复制 "+id+" 的链接";$("toast").hidden=false;
  clearTimeout(notice);notice=setTimeout(()=>$("toast").hidden=true,2200);
 }catch{window.prompt("复制这条梗卡的链接",url.href)}
}
$("reset").onclick=reset;
$("q").oninput=()=>refresh();
for(const id of [...filterIds,"order"])$(id).onchange=()=>refresh();
$("refine").onclick=()=>$("refine").setAttribute("aria-expanded",String($("refine").getAttribute("aria-expanded")!=="true"));
$("fold").onclick=()=>collapse(!$("directory").classList.contains("closed"));
document.addEventListener("click",e=>{
 const anchor=e.target.closest('a[href^="#V"]');
 if(anchor&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go(anchor.hash.slice(1));return}
 const tag=e.target.closest("button[data-scene]");
 if(tag){
  const s=tag.dataset.scene,drop=$("scene").value===s;
  clear();$("scene").value=drop?"":s;
  $("refine").setAttribute("aria-expanded",String(!drop));
  refresh(true);window.scrollTo(0,0);
 }
});
window.addEventListener("hashchange",()=>{if(all.has(selectedHash()))go(selectedHash(),false);else reset()});
window.addEventListener("resize",align);
mobile.addEventListener("change",()=>collapse(false));
findCards();render(selected);collapse(all.has(selectedHash()));

