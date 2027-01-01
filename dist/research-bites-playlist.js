'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const player=$('bites-player'), status=$('bites-status'), list=$('bites-queue');
 let queue=[], active=-1, request=0, font=16;
 const eligible=t=>t && /^research-bite-[a-z0-9-]+$/.test(t.id) && /^\d{4}-\d{2}-\d{2}$/.test(t.date) &&
   typeof t.title==='string' && /^audio\/[\w-]+-[a-f0-9]{16}\.mp3$/.test(t.file) &&
   t.file.startsWith('audio/'+t.id+'-') && t.narration==='briefs/'+t.id+'-narration.txt' &&
   t.written==='briefs/'+t.id+'.txt' && /^V[1-4]$/.test(t.verification) &&
   Number.isFinite(t.duration_seconds) && t.duration_seconds>0 && t.duration_seconds<300;
 async function select(i,play=false) {
   if(i<0||i>=queue.length)return;
   active=i; const t=queue[i], seq=++request;
   for(let n=0;n<list.children.length;n++)list.children[n].firstChild.setAttribute('aria-current',String(n===i));
   player.src=t.file; $('bites-mp3').href=t.file; $('bites-written').href=t.written;
   $('bites-transcript').href=t.narration; $('bites-prev').disabled=i===0; $('bites-next').disabled=i===queue.length-1;
   status.textContent=t.date+' · '+t.title; $('bites-reader-title').textContent='Read along · '+t.title;
   $('bites-text').textContent=''; $('bites-reader-status').textContent='Loading narration text…';
   if(play)player.play().catch(()=>{if(seq===request)status.textContent=t.title+' · Press play to continue.';});
   try {
     const res=await fetch(t.narration,{cache:'no-cache'}); if(!res.ok)throw Error('Transcript unavailable');
     const text=await res.text(); if(seq!==request)return;
     $('bites-text').textContent=text; $('bites-text').scrollTop=0; $('bites-reader-status').textContent='';
   } catch { if(seq===request)$('bites-reader-status').textContent='Text unavailable. Use the narration TXT link above.'; }
 }
 player.addEventListener('ended',()=>{if(active+1<queue.length)select(active+1,true);else if($('playlist-loop').checked&&queue.length)select(0,true);else status.textContent='End of playlist.';});
 player.addEventListener('error',()=>{if(active>=0)status.textContent='Recording unavailable. Choose another Research Bite or try again later.';});
 $('bites-prev').addEventListener('click',()=>select(active-1,true));
 $('bites-next').addEventListener('click',()=>select(active+1,true));
 $('bites-volume').addEventListener('input',e=>player.volume=Number(e.target.value));
 for(const [id,delta] of [['bites-smaller',-2],['bites-larger',2]])$(id).addEventListener('click',()=>{font=Math.max(12,Math.min(30,font+delta));$('bites-text').style.fontSize=font+'px';});
 async function init(){
   try{
     const res=await fetch('audio/research-bites-queue.json',{cache:'no-cache'});if(!res.ok)throw Error('Queue unavailable');
     const data=await res.json();if(!Array.isArray(data))throw Error('Invalid queue');
     queue=[...new Map(data.filter(eligible).map(t=>[t.id,t])).values()].sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
     if(!queue.length){status.textContent='No individually cleared Research Bite recordings are published yet. The source archive is available while narration reviews are completed.';return;}
     for(const [i,t] of queue.entries()){
       const li=document.createElement('li'),button=document.createElement('button'),info=document.createElement('div');
       button.type='button';button.textContent=t.date+' · '+t.title;button.addEventListener('click',()=>select(i,true));
       info.textContent=(t.specialty||'General')+' · '+Math.floor(t.duration_seconds/60)+':'+String(Math.floor(t.duration_seconds%60)).padStart(2,'0')+' · '+t.verification;
       li.append(button,info);list.append(li);
     }
     $('bites-ready').hidden=false;$('bites-reader').hidden=false;await select(0);
   }catch{status.textContent='Unable to load the Research Bites queue. Please retry later or browse the source archive.';}
 }
 init();
})();
