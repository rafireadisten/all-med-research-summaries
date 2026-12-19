import assert from 'node:assert/strict';
import {tracks,scheduledTracks,evidenceWindow,influenceScore} from '../dist/departmentals/schedule.mjs';
for(const [date,want] of [["2026-12-20",["general-medicine"]],["2026-12-21",["hospital-medicine"]],["2026-12-22",["cardiovascular"]],["2026-12-23",["outpatient-neurology","cerebrovascular"]],["2026-12-24",["pulmonary-sleep","interventional-thoracic"]],["2026-12-25",["vascular-surgery","general-trauma-surgery"]],["2026-12-26",["nephrology","urology"]],["2026-12-27",["hematology","oncology"]],["2027-01-03",["general-medicine"]],["2027-01-10",["hematology","oncology"]],["2027-01-31",[]],["2026-12-30",["outpatient-neurology","cerebrovascular"]],["2027-01-06",["outpatient-neurology","cerebrovascular"]]]) assert.deepEqual(scheduledTracks(date).map(t=>t.id),want,date);
assert.equal(new Set(tracks.map(t=>t.id)).size,13);
assert.deepEqual(evidenceWindow('2026-12-20'),{start:'2026-09-22',end:'2026-12-20'});
assert.equal(influenceScore({impact:1,rigor:1,applicability:1,novelty:1,corroboration:1,recency:1}),100);
assert.throws(()=>scheduledTracks('2026-02-30'));
assert.throws(()=>influenceScore({impact:2}));
console.log('Departmentals schedule and scoring tests passed');
