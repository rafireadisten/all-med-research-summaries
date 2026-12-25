// Shared catalog. Keep synthesis group intact for sound generation; display group is independent.
window.ALLMED_GROUPS=["Lo-fi","Cinematic / Inspirational","Jazz Orchestra","Smooth Jazz","Classical","Background / Ambient","Winter Holiday Jazz","Piano","Meditation","Grunge Hop Mix Up","Pop Instrumental","Mexican Indie Electronica","GPT Synthesized MIDI Instrumentals"];
const synthIds=["001","002","003","004","005","006","013","014"];
window.ALLMED_CATALOG=[...window.ALLMED_PLAYLIST.map((t,i)=>({...t,id:"AM-"+synthIds[i],musicalStyle:t.group,group:"GPT Synthesized MIDI Instrumentals",source:"Original synthesis"})),...(window.ALLMED_IMPORTED_TRACKS||[])].sort((a,b)=>window.ALLMED_GROUPS.indexOf(a.group)-window.ALLMED_GROUPS.indexOf(b.group)||a.id.localeCompare(b.id));
