// Generated policy data is injected at deployment; no duplicated editorial calendar.
(function(root){
  function dateOf(s){return new Date(s+"T12:00:00Z")}
  function day(s){return dateOf(s).getUTCDay()}
  function ordinal(s){return Math.ceil(dateOf(s).getUTCDate()/7)}
  function audioIds(c,s){return due(c,s).map(t=>t.id)}
  function revision(c,s){const r=c.departmentals.revision;return r&&s>=r.effective?r:null}
  function tracksFor(c,s){return revision(c,s)?.tracks||c.departmentals.tracks}
  function weekdays(t){return t.days||[t.day]}
  function eligible(t,s){const i=t.interval;
    return weekdays(t).includes(day(s))&&(!t.from||s>=t.from)&&(!t.onlyDates||t.onlyDates.includes(s))&&(!t.ordinals||t.ordinals.includes(ordinal(s)))&&(!i||(s>=i.anchor&&((dateOf(s)-dateOf(i.anchor))/86400000)%i.everyDays===0))}
  function editionFocus(t,s){
    const d=day(s);
    return [t.focus?.[d],t.ordinalFocus?.[d]?.[ordinal(s)]].filter(Boolean).join(" · ")||null;
  }
  function due(c,s){return tracksFor(c,s).filter(t=>eligible(t,s))}
  root.ALLMED_SCHEDULE_MODEL={day,ordinal,audioIds,due,revision,tracksFor,weekdays,eligible,editionFocus};
})(typeof window==="undefined"?globalThis:window);
