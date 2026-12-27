// Generated policy data is injected at deployment; no duplicated editorial calendar.
(function(root){
  function dateOf(s){return new Date(s+"T12:00:00Z")}
  function day(s){return dateOf(s).getUTCDay()}
  function ordinal(s){return Math.ceil(dateOf(s).getUTCDate()/7)}
  function audioIds(c,s){return due(c,s).map(t=>t.id)}
  function due(c,s){return c.departmentals.tracks.filter(t=>t.day===day(s)&&(!t.from||s>=t.from)&&(!t.onlyDates||t.onlyDates.includes(s))&&(!t.ordinals||t.ordinals.includes(ordinal(s))))}
  root.ALLMED_SCHEDULE_MODEL={day,ordinal,audioIds,due};
})(typeof window==="undefined"?globalThis:window);
