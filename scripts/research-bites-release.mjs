// Only individually approved, source-matched short Kokoro narrations enter this queue.
// Bibliographic-only records and the older composite NEJM draft are deliberately excluded.
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import path from 'node:path';
const hash=b=>createHash('sha256').update(b).digest('hex');
export const isBite=(brief)=>brief?.type==='Research Bite' && /^research-bite-[a-z0-9-]+$/.test(brief.id);
export function releasedBite(root,id,brief,item,approved) {
  if(!approved || !isBite(brief) || id!==brief.id || item?.provider!=='Kokoro' ||
    item.publication_status!=='approved' || !/^V[1-4]$/.test(item.verification?.level) ||
    !Number.isFinite(item.duration_seconds) || item.duration_seconds<=0 || item.duration_seconds>=300 ||
    brief.file!=='briefs/'+id+'.txt' || brief.narration_file!=='briefs/'+id+'-narration.txt' ||
    !/^audio\/[\w-]+-[a-f0-9]{16}\.mp3$/.test(item.file) || !item.file.startsWith('audio/'+id+'-')) return null;
  const files=[brief.file,brief.narration_file,item.file].map(p=>path.join(root,p));
  if(!files.every(existsSync)) return null;
  const [written,script,media]=files.map(p=>readFileSync(p));
  // Retroactive publication dates don't bypass the explicit approval gate.
  if(!/^Publication approval: AUTO-APPROVED\s*$/m.test(written.toString('utf8')) ||
    /^Publication approval: HOLD\b/im.test(written.toString('utf8')) ||
    hash(written)!==item.source_sha256 || hash(script)!==item.script_sha256 ||
    hash(media)!==item.audio_sha256) return null;
  return {id,date:brief.date,title:brief.title,specialty:brief.specialty||brief.department||'General',file:item.file,
    written:brief.file,narration:brief.narration_file,duration_seconds:item.duration_seconds,verification:item.verification.level};
}
