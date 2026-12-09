const briefState={query:"",type:"All"};
const briefs=window.BRIEFS||[];
const briefEls={grid:document.querySelector("#brief-grid"),count:document.querySelector("#brief-count"),search:document.querySelector("#brief-search"),types:document.querySelector("#brief-type-filters"),empty:document.querySelector("#brief-empty"),dialog:document.querySelector("#brief-dialog"),content:document.querySelector("#brief-dialog-content")};

const escapeHtml=value=>value.replace(/[&<>"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[char]));
const formatDate=value=>new Intl.DateTimeFormat("en-US",{year:"numeric",month:"long",day:"numeric",timeZone:"UTC"}).format(new Date(`${value}T12:00:00Z`));

function renderBriefTypes(){
  const types=["All",...new Set(briefs.map(brief=>brief.type))];
  briefEls.types.innerHTML=types.map(type=>`<button class="chip ${briefState.type===type?"active":""}" type="button" data-brief-type="${type}">${type}</button>`).join("");
  briefEls.types.querySelectorAll("[data-brief-type]").forEach(button=>button.addEventListener("click",()=>{briefState.type=button.dataset.briefType;renderBriefTypes();renderBriefs();}));
}

function filteredBriefs(){
  const query=briefState.query.toLowerCase().trim();
  return briefs.filter(brief=>(briefState.type==="All"||brief.type===briefState.type)&&(!query||JSON.stringify(brief).toLowerCase().includes(query)));
}

function briefCard(brief){
  const audio=brief.audio?`<div class="brief-audio-row"><audio controls preload="none"><source src="${brief.audio}" type="audio/mpeg"></audio><a href="${brief.audio}" download>Download MP3 ↓</a></div>`:`<p class="brief-audio-note">Use ChatGPT Read Aloud for this written brief.</p>`;
  return `<article class="brief-card"><div class="brief-card-meta"><span class="badge">${brief.type}</span><time datetime="${brief.date}">${formatDate(brief.date)}</time></div><h3>${brief.title}</h3><p>${brief.summary}</p><div class="brief-topics">${brief.topics.map(topic=>`<span>${topic}</span>`).join("")}</div>${audio}<button class="brief-open" type="button" data-open-brief="${brief.id}">Open full brief →</button></article>`;
}

function renderBriefs(){
  const list=filteredBriefs();
  briefEls.count.textContent=`${list.length} ${list.length===1?"brief":"briefs"}`;
  briefEls.grid.innerHTML=list.map(briefCard).join("");
  briefEls.empty.hidden=list.length>0;
  briefEls.grid.hidden=list.length===0;
  briefEls.grid.querySelectorAll("[data-open-brief]").forEach(button=>button.addEventListener("click",()=>openBrief(button.dataset.openBrief)));
}

async function openBrief(id){
  const brief=briefs.find(item=>item.id===id);
  briefEls.content.innerHTML=`<div class="brief-loading">Loading full brief…</div>`;
  briefEls.dialog.showModal();
  try{
    const response=await fetch(brief.file);
    if(!response.ok)throw new Error("Brief unavailable");
    const text=await response.text();
    const audio=brief.audio?`<div class="article-audio"><strong>Archived audio</strong><audio controls preload="metadata"><source src="${brief.audio}" type="audio/mpeg"></audio><a href="${brief.audio}" download>Download MP3 ↓</a><small>Legacy synthesized narration; ChatGPT Read Aloud may sound more natural.</small></div>`:`<div class="article-audio"><strong>Listen with ChatGPT Read Aloud</strong><p>No downloadable natural-voice recording is available for this edition.</p></div>`;
    briefEls.content.innerHTML=`<article class="dialog-body brief-dialog-body"><div class="card-meta"><span class="badge">${brief.type}</span><time datetime="${brief.date}">${formatDate(brief.date)}</time></div><h2 id="brief-dialog-title">${brief.title}</h2>${audio}<pre class="brief-full-text">${escapeHtml(text)}</pre><a class="source-link" href="${brief.file}" target="_blank" rel="noopener">Open text in a new tab ↗</a></article>`;
  }catch(error){
    briefEls.content.innerHTML=`<article class="dialog-body"><h2>Brief unavailable</h2><p>The archived text could not be loaded. Please try again.</p></article>`;
  }
}

briefEls.search.addEventListener("input",event=>{briefState.query=event.target.value;renderBriefs();});
document.querySelector("#brief-clear").addEventListener("click",()=>{briefState.query="";briefState.type="All";briefEls.search.value="";renderBriefTypes();renderBriefs();});
briefEls.dialog.querySelector(".dialog-close").addEventListener("click",()=>briefEls.dialog.close());
briefEls.dialog.addEventListener("click",event=>{if(event.target===briefEls.dialog)briefEls.dialog.close();});

renderBriefTypes();
renderBriefs();

// Audio Engine v0.1: hydrate existing players from generated manifest.
fetch('audio/index.json').then(r=>r.ok?r.json():{}).then(index=>{for(const brief of briefs){const file=index[brief.id]?.file;if(typeof file==='string' && /^audio\/[a-zA-Z0-9_-]+\.mp3$/.test(file))brief.audio=file;}renderBriefs();}).catch(()=>{});
