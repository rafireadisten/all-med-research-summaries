import {createHash} from 'node:crypto';
import {existsSync,readFileSync,writeFileSync,readdirSync,unlinkSync} from 'node:fs';
import path from 'node:path';
const hash=b=>createHash('sha256').update(b).digest('hex');
const isHash=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
export function validateView(release){
 const read=p=>readFileSync(path.join(release,p));
 const json=p=>JSON.parse(read(p));
 const m=json('view/manifest.json'),briefs=new Map(json('briefs-index.json').map(x=>[x.id,x]));
 const dates=new Set(),ids=new Set(),figures=new Set();
 for(const [id,a] of Object.entries(m.assets)){
  if(!/^[a-z-]+$/.test(id)||a.file!=='view/assets/'+id+'.jpg'||a.license!=='CC BY 3.0'||a.license_url!=='https://creativecommons.org/licenses/by/3.0/'||!a.source.startsWith('https://commons.wikimedia.org/wiki/File:')||!a.author||!isHash(a.sha256)||hash(read(a.file))!==a.sha256)throw Error('Invalid VIEW image '+id);
 }
 for(const r of m.editions){
  const b=briefs.get(r.source_id);
  if(dates.has(r.date)||ids.has(r.source_id)||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||r.date<m.start_date||r.publication_status!=='approved'||!b||b.date!==r.date||b.file!==r.source_file||!/^briefs\/[\w-]+\.txt$/.test(r.source_file)||hash(read(r.source_file))!==r.source_sha256||!r.verification?.startsWith('V1')||!/^https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov|doi\.org)\//.test(r.reference))throw Error('Invalid VIEW source '+r.date);
  dates.add(r.date);ids.add(r.source_id);
  if(r.caption_file!=='view/captions/'+r.date+'.txt'||hash(read(r.caption_file))!==r.caption_sha256)throw Error('Caption mismatch '+r.date);
  const text=read(r.caption_file).toString('utf8');
  if(r.figures.length!==4||r.figures.map(f=>f.kind).join(',')!=='image,diagram,chart,table')throw Error('Incomplete visual edition '+r.date);
  for(const [i,f] of r.figures.entries()){
   const expected='VIEW-'+r.date+'-'+(i===3?'T01':'F0'+(i+1));
   if(f.id!==expected||figures.has(f.id)||!f.title||!f.caption||!text.includes(f.caption))throw Error('Invalid/captionless figure '+expected);
   figures.add(f.id);
   if(f.kind==='image'&&!m.assets[f.image])throw Error('Missing licensed asset');
   if(f.kind==='diagram'&&f.steps.length!==3)throw Error('Invalid diagram');
   if(f.kind==='chart'&&(f.unit!=='%'||f.values.length<2||f.values.some(x=>!x.label||!Number.isFinite(x.value)||x.value<0||x.value>100)))throw Error('Invalid chart');
   if(f.kind==='table'&&f.rows.some(x=>!x.measure||!x.result))throw Error('Invalid table');
  }
 }
 const index='view/audio-index.json',raw=existsSync(path.join(release,index))?json(index):{},valid={};
 for(const r of m.editions){const x=raw[r.date];if(x&&x.provider==='Kokoro'&&x.publication_status==='approved'&&x.caption_sha256===r.caption_sha256&&x.source_sha256===r.source_sha256&&new RegExp('^view/audio/'+r.date+'-[a-f0-9]{16}\\.mp3$').test(x.file)&&existsSync(path.join(release,x.file))&&hash(read(x.file))===x.audio_sha256)valid[r.date]=x;}
 writeFileSync(path.join(release,index),JSON.stringify(valid,null,2)+'\n');
 const dir=path.join(release,'view/audio');if(existsSync(dir))for(const name of readdirSync(dir))if(/\.mp3$/i.test(name)&&!Object.values(valid).some(x=>x.file==='view/audio/'+name))unlinkSync(path.join(dir,name));
 console.log('Validated VIEW: '+dates.size+' dated editions, '+figures.size+' captioned elements, '+Object.keys(m.assets).length+' licensed assets, '+Object.keys(valid).length+' matching caption recordings.');
}
