// Original synthetic demonstration compositions. No third-party recordings.
window.ALLMED_PLAYLIST = [
 {title:"Hudson Valley Morning",style:"Gentle piano",bpm:76,notes:[[60,64,67,72],[57,60,64,69],[53,57,60,65],[55,59,62,67]],voice:"piano"},
 {title:"Quiet Inquiry",style:"Soft chamber study",bpm:64,notes:[[62,65,69,74],[58,62,65,70],[53,57,60,65],[57,61,64,69]],voice:"chamber"},
 {title:"Evening Reflections",style:"Neoclassical piano",bpm:70,notes:[[55,59,62,67],[52,55,59,64],[48,52,55,60],[50,54,57,62]],voice:"piano"}
];
// Browser synthesizer fallback; a future licensed ElevenLabs asset may use a local file.
window.makeAllMedDemo = function(track) {
 const rate=22050, beat=60/track.bpm, bars=16, length=Math.ceil((bars*4*beat+1.5)*rate);
 const samples=new Float32Array(length);
 function note(midi,start,duration,gain,voice){
  const freq=440*Math.pow(2,(midi-69)/12), offset=Math.floor(start*rate), n=Math.min(length-offset,Math.floor(duration*rate));
  for(let i=0;i<n;i++){const t=i/rate, env=Math.min(1,t/.025)*Math.exp(-t*(voice==="chamber"?1.3:2.7))*Math.min(1,(duration-t)/.12);
   const p=2*Math.PI*freq*t;
   samples[offset+i]+=gain*env*(Math.sin(p)+.24*Math.sin(2*p)+.08*Math.sin(3*p));}
 }
 for(let bar=0;bar<bars;bar++){
  const chord=track.notes[bar%track.notes.length],start=bar*4*beat;
  note(chord[0]-12,start,3.8*beat,.12,track.voice);
  for(let k=0;k<8;k++)note(chord[[0,1,2,3,2,1,2,3][k]],start+k*beat/2,beat*1.35,.075,track.voice);
  note(chord[3]+(bar%4===2?0:12),start+beat,2.4*beat,.055,track.voice);
 }
 const buffer=new ArrayBuffer(44+length*2),d=new DataView(buffer);
 function str(o,s){for(let i=0;i<s.length;i++)d.setUint8(o+i,s.charCodeAt(i))}
 str(0,"RIFF");d.setUint32(4,36+length*2,true);str(8,"WAVE");str(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,"data");d.setUint32(40,length*2,true);
 for(let i=0;i<length;i++)d.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,samples[i]))*32767),true);
 return URL.createObjectURL(new Blob([buffer],{type:"audio/wav"}));
};
