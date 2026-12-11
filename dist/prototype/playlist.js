// Original procedural compositions, no external recordings or APIs.
window.ALLMED_PLAYLIST = [
{title:"Midnight Rounds",group:"Lo-fi",style:"Warm Rhodes and dusty drums",bpm:82,seed:11,notes:[[48,55,58,62,64],[45,52,55,59,60],[50,57,60,64,65],[43,50,53,57,59]]},
{title:"Coffee & Citations",group:"Lo-fi",style:"Mellow keys and syncopated bass",bpm:90,seed:29,notes:[[53,60,64,67,69],[50,57,60,64,65],[55,62,65,69,70],[48,55,58,62,64]]},
{title:"Rain on the Hudson",group:"Lo-fi",style:"Soft minor-key night beat",bpm:74,seed:43,notes:[[45,52,55,60,64],[41,48,52,55,60],[48,55,59,62,64],[43,50,53,57,62]]},
{title:"After Hours Library",group:"Lo-fi",style:"Laid-back jazz-hop",bpm:86,seed:61,notes:[[50,57,60,65,69],[55,62,65,69,71],[48,55,59,62,64],[45,52,55,59,64]]},
{title:"Beyond the Horizon",group:"Cinematic",style:"Inspirational strings and brass",bpm:92,seed:79,notes:[[48,55,60,64,67],[43,50,55,59,62],[45,52,57,60,64],[41,48,53,57,60]]},
{title:"The Light We Carry",group:"Cinematic",style:"Theatrical piano and rising orchestra",bpm:78,seed:97,notes:[[50,57,62,65,69],[46,53,58,62,65],[53,60,65,69,72],[48,55,60,64,67]]},
{title:"Broadway at Dawn",group:"Jazz Orchestra",style:"American concert jazz, swing piano and brass",bpm:116,seed:113,notes:[[48,55,58,62,64],[57,64,67,70,73],[50,57,60,64,65],[55,62,65,69,71],[52,59,62,67,71],[45,52,55,61,64],[50,57,60,65,69],[43,50,53,57,59]]},
{title:"Manhattan Promenade",group:"Jazz Orchestra",style:"Blues-inflected symphonic jazz",bpm:104,seed:137,notes:[[53,60,63,67,69],[58,65,68,72,74],[53,60,63,67,69],[55,62,65,69,71],[48,55,58,62,64],[57,64,67,70,73],[50,57,60,65,69],[48,55,58,62,64]]}
];
window.makeAllMedDemo=function(track){
 const rate=22050, beat=60/track.bpm,bars=32,length=Math.ceil((bars*4*beat+2)*rate),s=new Float32Array(length);
 let seed=track.seed;function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const lo=track.group==="Lo-fi", film=track.group==="Cinematic", jazz=!lo&&!film;
 function note(m,start,d,g,voice){
  const f=440*2**((m-69)/12),off=Math.max(0,Math.floor(start*rate)),n=Math.min(length-off,Math.floor(d*rate)),phase=random()*6.283;
  for(let i=0;i<n;i++){const t=i/rate,p=6.2831853*f*t,release=Math.min(1,(d-t)/.12),attack=Math.min(1,t/(voice==="strings"?.17:.012));let wave,env;
   if(voice==="strings"){wave=.65*Math.sin(p+.15*Math.sin(33*t))+.24*Math.sin(p*2+phase)+.12*Math.sin(p*3);env=attack*release;}
   else if(voice==="brass"){wave=.65*Math.sin(p)+.30*Math.sin(2*p)+.18*Math.sin(3*p)+.08*Math.sin(4*p);env=Math.min(1,t/.07)*release*Math.exp(-.45*t);}
   else if(voice==="bass"){wave=Math.sin(p)+.13*Math.sin(2*p);env=attack*release*Math.exp(-1.3*t);}
   else{wave=Math.sin(p)+.24*Math.sin(2*p)*Math.exp(-2*t)+.12*Math.sin(3*p)*Math.exp(-4*t);env=attack*release*Math.exp(-1.8*t);}
   s[off+i]+=g*wave*env;
  }
 }
 function drum(start,kind,g){const off=Math.floor(start*rate),dur=kind==="kick"?.28:kind==="snare"?.20:.075,n=Math.min(length-off,Math.floor(dur*rate));let last=0;for(let i=0;i<n;i++){const t=i/rate,noise=random()*2-1,high=noise-last;last=noise;const y=kind==="kick"?Math.sin(6.283*(45*t+3*(1-Math.exp(-25*t))))*Math.exp(-17*t):kind==="snare"?(.7*noise+.3*Math.sin(6.283*175*t))*Math.exp(-20*t):high*Math.exp(-55*t)*.5;s[off+i]+=g*y;}}
 for(let bar=0;bar<bars;bar++){
  const chord=track.notes[bar%track.notes.length],start=bar*4*beat,section=Math.floor(bar/8),last=bar===bars-1,root=chord[0],lift=section===2?1.18:section===3?.83:1;
  if(film){
   chord.slice(1).forEach((m,k)=>note(m,start,4.1*beat,.047*lift,"strings"));
   note(root-12,start,3.95*beat,.13,"bass");
   for(let k=0;k<8;k++)note(chord[1+k%4],start+k*beat/2,beat*.95,.06,"keys");
   const melody=chord[3+(bar%2)]+(section>=1?12:0);note(melody,start+.5*beat,2.8*beat,.105*lift,section===2?"brass":"strings");
   if(section>=1){note(chord[2],start+2*beat,1.9*beat,.07,"brass");drum(start,"kick",.13*lift);}
  }else{
   const swing=jazz?.67:.56;
   for(let k=0;k<4;k++){note((k===0?root:k===1?chord[1]:k===2?root+12:chord[2])-12,start+k*beat,beat*.84,.12,"bass");
    drum(start+k*beat,"hat",lo?.045:.032);drum(start+(k+swing)*beat,"hat",.023);
    if(k===0||k===2)drum(start+k*beat,"kick",lo?.24:.13);
    if(k===1||k===3)drum(start+k*beat,"snare",lo?.11:.075);
   }
   for(const at of [0,1+swing,3])chord.slice(1).forEach(m=>note(m,start+at*beat,beat*1.1,.039*lift,"keys"));
   for(let k=0;k<4;k++){const m=chord[1+((k+bar+section)%4)]+12+(jazz&&k===2&&bar%3===0?-1:0);if(random()>.17)note(m,start+(k+(k%2?swing:0))*beat,beat*.62,.075*lift,jazz&&section%2?"brass":"keys");}
  }
  if(last)note(root+12,start+2*beat,2.6*beat,.075,film?"strings":"keys");
 }
 const delay=Math.floor(rate*.19);let peak=0;for(let i=0;i<length;i++){if(i>=delay)s[i]+=.12*s[i-delay];if(lo)s[i]+=(random()*2-1)*.0015;const fade=Math.min(1,i/(rate*.2),(length-i)/(rate*1.5));s[i]*=fade;peak=Math.max(peak,Math.abs(s[i]));}
 const buffer=new ArrayBuffer(44+length*2),d=new DataView(buffer);function str(o,v){for(let i=0;i<v.length;i++)d.setUint8(o+i,v.charCodeAt(i))}
 str(0,"RIFF");d.setUint32(4,36+length*2,true);str(8,"WAVE");str(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,"data");d.setUint32(40,length*2,true);for(let i=0;i<length;i++)d.setInt16(44+i*2,Math.round(s[i]*.85/Math.max(peak,.1)*32767),true);
 return URL.createObjectURL(new Blob([buffer],{type:"audio/wav"}));
};
