// Departmentals v0.1: dates are Eastern calendar dates supplied by the caller.
export const tracks = [
  {
    "id": "general-medicine",
    "title": "General Medicine",
    "weekday": 0,
    "scope": "Family Medicine; Outpatient Internal Medicine; Outpatient Pediatric Medicine",
    "journals": [
      "NEJM",
      "JAMA",
      "Annals of Internal Medicine",
      "Annals of Family Medicine",
      "Pediatrics",
      "JAMA Pediatrics",
      "BMJ"
    ],
    "monthWeeks": [
      1,
      3
    ]
  },
  {
    "id": "hospital-medicine",
    "title": "Hospital & Emergency Medicine",
    "weekday": 1,
    "scope": "Hospital Medicine; Inpatient Internal Medicine; Inpatient Critical Care; Emergency Medicine",
    "journals": [
      "Journal of Hospital Medicine",
      "JAMA Internal Medicine",
      "Critical Care Medicine",
      "Annals of Emergency Medicine"
    ],
    "monthWeeks": []
  },
  {
    "id": "cardiovascular",
    "title": "Cardiovascular Medicine",
    "weekday": 2,
    "scope": "Cardiology; Electrophysiology; Cardiovascular Surgery",
    "journals": [
      "JACC",
      "Circulation",
      "European Heart Journal",
      "Heart Rhythm",
      "JTCVS"
    ],
    "monthWeeks": []
  },
  {
    "id": "outpatient-neurology",
    "title": "Outpatient & General Neurology",
    "weekday": 3,
    "scope": "Office Neurology; Movement Disorders; Parkinson's Disease; Cognitive Disorders; General Neurology (non-stroke); Headaches; Neuropathies",
    "journals": [
      "Neurology",
      "JAMA Neurology",
      "Lancet Neurology",
      "Annals of Neurology",
      "Movement Disorders",
      "Brain",
      "Headache",
      "Cephalalgia",
      "Muscle & Nerve",
      "Alzheimer's & Dementia"
    ],
    "monthWeeks": []
  },
  {
    "id": "cerebrovascular",
    "title": "Cerebrovascular Medicine & Surgery",
    "weekday": 3,
    "scope": "Stroke Neurology; Neurovascular Surgery; Cerebrovascular Medicine and Surgery; Neuroendovascular and Neurointerventional Medicine and Surgery",
    "journals": [
      "Stroke",
      "Neurology",
      "JAMA Neurology",
      "Neurosurgery",
      "Journal of Neurosurgery",
      "Journal of NeuroInterventional Surgery"
    ],
    "monthWeeks": []
  },
  {
    "id": "gastroenterology",
    "title": "General Gastroenterology & GI Surgery",
    "weekday": 3,
    "monthWeeks": [
      1
    ],
    "scope": "General Gastroenterology; General GI Surgery; Esophageal and gastric disorders; Inflammatory bowel disease; GI motility; Luminal endoscopy; Small bowel disease",
    "journals": [
      "Gastroenterology",
      "Gut",
      "American Journal of Gastroenterology",
      "Clinical Gastroenterology and Hepatology",
      "Gastrointestinal Endoscopy",
      "Annals of Surgery",
      "JAMA Surgery"
    ]
  },
  {
    "id": "hepatopancreatobiliary",
    "title": "Hepatopancreatobiliary Medicine & Surgery",
    "weekday": 3,
    "monthWeeks": [
      2,
      3
    ],
    "scope": "Hepatology; Pancreatic medicine and surgery; Biliary medicine and surgery; HPB oncology; Liver surgery; Therapeutic endoscopy and multidisciplinary HPB care",
    "journals": [
      "Hepatology",
      "Journal of Hepatology",
      "HPB",
      "Annals of Surgery",
      "Gastroenterology",
      "Pancreatology",
      "Journal of the American College of Surgeons"
    ]
  },
  {
    "id": "colorectal-surgery",
    "title": "Colorectal Surgery",
    "weekday": 3,
    "monthWeeks": [
      4
    ],
    "scope": "Colon and rectal surgery; Colorectal cancer; Benign colorectal disease; Inflammatory bowel disease surgery; Anorectal disorders; Perioperative outcomes",
    "journals": [
      "Diseases of the Colon & Rectum",
      "Colorectal Disease",
      "Annals of Surgery",
      "JAMA Surgery",
      "British Journal of Surgery"
    ]
  },
  {
    "id": "pulmonary-sleep",
    "title": "Outpatient Pulmonary & Sleep Medicine",
    "weekday": 4,
    "scope": "Outpatient Pulmonary Medicine; Sleep Medicine",
    "journals": [
      "AJRCCM",
      "CHEST",
      "European Respiratory Journal",
      "Thorax",
      "SLEEP"
    ],
    "monthWeeks": []
  },
  {
    "id": "interventional-thoracic",
    "title": "Interventional Pulmonary & Thoracic Surgery",
    "weekday": 4,
    "scope": "Interventional Pulmonology; Thoracic Surgery",
    "journals": [
      "Annals of Thoracic Surgery",
      "JTCVS",
      "CHEST",
      "Journal of Bronchology & Interventional Pulmonology"
    ],
    "monthWeeks": []
  },
  {
    "id": "vascular-surgery",
    "title": "Vascular Surgery",
    "weekday": 5,
    "scope": "Vascular Surgery",
    "journals": [
      "Journal of Vascular Surgery",
      "EJVES",
      "Annals of Vascular Surgery"
    ],
    "monthWeeks": []
  },
  {
    "id": "general-trauma-surgery",
    "title": "General, Critical Care & Trauma Surgery",
    "weekday": 5,
    "scope": "General Surgery; Critical Care Surgery; Trauma Surgery",
    "journals": [
      "Annals of Surgery",
      "JAMA Surgery",
      "Journal of Trauma and Acute Care Surgery"
    ],
    "monthWeeks": []
  },
  {
    "id": "nephrology",
    "title": "Nephrology",
    "weekday": 6,
    "scope": "Nephrology",
    "journals": [
      "JASN",
      "CJASN",
      "Kidney International",
      "American Journal of Kidney Diseases"
    ],
    "monthWeeks": []
  },
  {
    "id": "urology",
    "title": "Urology",
    "weekday": 6,
    "scope": "Urology",
    "journals": [
      "Journal of Urology",
      "European Urology",
      "BJU International"
    ],
    "monthWeeks": []
  },
  {
    "id": "hematology",
    "title": "Hematology",
    "weekday": 0,
    "scope": "Hematology",
    "journals": [
      "Blood",
      "Blood Advances",
      "American Journal of Hematology"
    ],
    "monthWeeks": [
      2,
      4
    ]
  },
  {
    "id": "oncology",
    "title": "Oncology",
    "weekday": 0,
    "scope": "Oncology",
    "journals": [
      "Journal of Clinical Oncology",
      "Lancet Oncology",
      "JAMA Oncology",
      "Cancer Discovery",
      "Annals of Oncology"
    ],
    "monthWeeks": [
      2,
      4
    ]
  }
];
function dateUTC(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))throw Error("Invalid date");const d=new Date(iso+"T00:00:00Z");if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==iso)throw Error("Invalid date");return d;}
export function scheduledTracks(iso){const d=dateUTC(iso),week=Math.ceil(d.getUTCDate()/7);return tracks.filter(t=>t.weekday===d.getUTCDay()&&(!t.monthWeeks.length||t.monthWeeks.includes(week)));}
export function evidenceWindow(iso){const d=dateUTC(iso);d.setUTCDate(d.getUTCDate()-89);return {start:d.toISOString().slice(0,10),end:iso};}
export function influenceScore(values){const weights={impact:30,rigor:25,applicability:20,novelty:10,corroboration:10,recency:5};return Object.entries(weights).reduce((sum,[k,w])=>{const n=values[k];if(typeof n!=="number"||!Number.isFinite(n)||n<0||n>1)throw Error("Invalid score component: "+k);return sum+w*n;},0);}
