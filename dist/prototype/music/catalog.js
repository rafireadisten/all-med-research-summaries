// Shared ordered catalog: identical indices in the full page and compact player.
window.ALLMED_GROUPS=["Lo-fi","Cinematic","Jazz Orchestra","Classical","Background","Winter Holiday Jazz"];
window.ALLMED_CATALOG=[...window.ALLMED_PLAYLIST,...(window.ALLMED_IMPORTED_TRACKS||[])].map(t=>({...t,source:t.source||"Original synthesis"})).sort((a,b)=>window.ALLMED_GROUPS.indexOf(a.group)-window.ALLMED_GROUPS.indexOf(b.group));
