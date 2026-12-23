// Generated policy data is injected at deployment; no duplicated editorial calendar.
(function(root){
  function dateOf(s){return new Date(s+"T12:00:00Z")}
  function day(s){return dateOf(s).getUTCDay()}
  function ordinal(s){return Math.ceil(dateOf(s).getUTCDate()/7)}
  function audioIds(c,s){const a=c.audio,n=Math.floor((dateOf(s)-dateOf(a.start))/604800000);return n<0?[]:Array.from({length:a.perWeek},(_,j)=>a.rotation[(n*a.perWeek+j)%a.rotation.length])}
  function due(c,s){const paid=new Set(audioIds(c,s));return c.departmentals.tracks.filter(t=>t.day===day(s)&&(!t.from||s>=t.from)&&(!t.ordinals||t.ordinals.includes(ordinal(s))||paid.has(t.id)))}
  root.ALLMED_SCHEDULE_MODEL={day,ordinal,audioIds,due};
})(typeof window==="undefined"?globalThis:window);
