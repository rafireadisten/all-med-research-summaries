/* Canonical public page introduction. Existing editorial nodes are retained. */
(() => {
  const banner=document.querySelector("body > .artwork-banner");
  if(!banner||document.querySelector(".am-page-intro"))return;
  const main=()=>document.querySelector("main");
  const route=new URL(location.href).pathname;
  const home=document.body.classList.contains("home-page");
  const intro=document.createElement("header");
  intro.className="am-page-intro";intro.setAttribute("aria-label","Page introduction");
  banner.after(intro);
  const fallbackTitle=()=>document.title.replace(/\s*\|\s*All Medicine\s*$/i,"").trim()||"All Medicine";
  const fallbackDescription=()=>{
    if(/\/in-depth\/\d{4}-\d{2}-\d{2}\.html$/.test(route))return "An In-Depth clinical research review with evidence interpretation, limitations, references and available narration.";
    if(/\/monthly\/\d{4}-\d{2}(?:\/|\/index\.html)?$/.test(route))return "A monthly clinical research review with selected findings, quantitative evidence, source references and available narration.";
    const names={"changelog.html":"Review changes to the website, publishing workflow and research features.","developer.html":"Access developer resources, prototype features and quality assurance.","foundational-knowledge.html":"Explore foundational biomedical knowledge and related research resources.","in-progress.html":"Browse experimental and developing research and education features.","theoretical-cures.html":"Explore theoretical research concepts and developing educational resources.","monthly-text.html":"Browse the written monthly research review editions.","site-map.html":"Find the principal sections and publication collections across All Medicine."};
    const named=names[route.split("/").pop()];if(named)return named;
    const desc=document.querySelector('meta[name="description"]')?.content?.trim();
    return desc||"Browse the content and available features of this All Medicine page.";
  };
  const plain=p=>p?.matches("p")&&p.textContent.trim()&&!p.matches(".card-meta,.recent-meta,.publication-name,[role=status],[aria-live]")&&!p.querySelector("time,button,input,select")&&!/^loading\b/i.test(p.textContent.trim())&&(!p.querySelector("a")||[...p.childNodes].some(n=>n.nodeType===3&&/[\p{L}\p{N}]{3}/u.test(n.textContent)));
  let currentTitle=null,currentDescription=null;
  if(home){
    const supertitle=document.createElement("p");supertitle.className="am-page-supertitle";
    supertitle.textContent="Open Medicine Research Publication Data and Information Reviews";
    intro.append(supertitle);
    const old=document.querySelector(".hero .publication-name");if(old)old.remove();
  }
  function synchronize(){
    const content=main();
    const editorial=[...document.querySelectorAll("body > header:not(.site-header):not(.am-page-intro)")];
    const candidates=[...(content?.querySelectorAll("h1")||[]),...editorial.flatMap(h=>[...h.querySelectorAll("h1")])];
    const dynamic=document.body.classList.contains("am-landing")||/\/navigation-test\/(?:index\.html)?$/.test(route);
    const title=(!currentTitle||dynamic)?candidates.find(h=>h.textContent.trim()&&!/^all medicine$/i.test(h.textContent.trim())&&!h.closest("dialog,[hidden]")):null;
    let description=(!currentDescription||dynamic)?content?.querySelector("[data-page-description],.ser-intro"):null;
    if(home&&!currentDescription)description=content?.querySelector(".hero-description")||description;
    const datedChapter=/\/in-depth\/\d{4}-\d{2}-\d{2}\.html$/.test(route);
    if(datedChapter)description=null;
    if(!description&&title&&!datedChapter){
      let n=title.nextElementSibling;
      while(n?.matches(".card-meta"))n=n.nextElementSibling;
      if(plain(n)&&n.textContent.trim().length<=550)description=n;
    }
    if(title){
      const origin=title.parentElement;
      if(currentTitle&&currentTitle!==title)currentTitle.remove();
      currentTitle=title;
      intro.insertBefore(title,currentDescription||intro.querySelector(".am-a11y-global")||null);
      if(origin!==content&&origin?.matches("header,.hero-copy"))origin.classList.add("am-intro-origin");
    }else if(!currentTitle){
      currentTitle=document.createElement("h1");currentTitle.textContent=fallbackTitle();
      intro.append(currentTitle);
    }
    // Legacy navigation mockups used an extra All Medicine H1 as a brand.
    for(const h of candidates)if(h!==currentTitle&&/^all medicine$/i.test(h.textContent.trim()))h.hidden=true;
    if(description&&description!==currentDescription){
      if(currentDescription)currentDescription.remove();
      currentDescription=description;
      currentDescription.classList.add("am-page-description");
      currentDescription.setAttribute("data-page-description","true");
      currentTitle.after(currentDescription);
    }else if(!currentDescription){
      currentDescription=document.createElement("p");
      currentDescription.className="am-page-description";
      currentDescription.setAttribute("data-page-description","true");
      currentDescription.textContent=fallbackDescription();
      currentTitle.after(currentDescription);
    }
  }
  synchronize();
  new MutationObserver(synchronize).observe(document.body,{childList:true,subtree:true});
})();
