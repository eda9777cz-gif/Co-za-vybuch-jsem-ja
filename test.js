require('./words.js');require('./engine.js');
const r=n=>Math.floor(Math.random()*n);let stats={},maxLen=0;
for(let g=0;g<6000;g++){const s=KB.create();const n=2+g%7;for(let i=0;i<n;i++)KB.addPlayer(s,'p'+i,'H'+i,i);
 const mode=['cards','custom','numbers'][g%3];let now=1;KB.act(s,'p0',{t:'set',v:{mode,warm:r(4),wires:4+r(5),chaos:!!r(2)}},now,true);
 if(!KB.act(s,'p0',{t:'start'},now,true))throw'start';let k=0;
 while(s.phase!=='over'&&s.phase!=='lobby'){if(++k>5000)throw new Error('stuck '+s.phase+JSON.stringify(s));now+=700;KB.tick(s,now);
  const ids=s.players.map(p=>p.id);
  for(const id of ids){const v=KB.view(s,id);const m=s.players.find(p=>p.id===id);maxLen=Math.max(maxLen,JSON.stringify(v).length);
   if(m&&m.status==='in'&&s.phase!=='over'&&m.word&&v.players.find(p=>p.id===id).word)throw'leak';
   if(m&&s.phase==='ask'&&mode==='custom'&&(s.written[id]||[]).includes(m.word))throw'own word';}
  if(s.phase==='write'){ids.forEach((id,i)=>KB.act(s,id,{t:'write',words:[id+'a',id+'b',id+'c']},now));continue}
  const a=s.players.find(p=>p.id===s.active);if(!a&&s.phase!=='over')throw'noactive '+s.phase;if(!a)continue;
  if(s.final&&s.phase==='ask'&&s.bomb.wires.length!==2)throw'final bomb';
  const x=r(100);
  if(x<1&&ids.length>2){KB.act(s,'p0',{t:'kick',id:ids[1+r(ids.length-1)]},now,true);continue}
  if(x<3){const q=ids[r(ids.length)];KB.setConn(s,q,false,now);continue} s.players.forEach(p=>{if(!p.conn&&r(3)==0)KB.setConn(s,p.id,true,now)});
  s.players.forEach(p=>p.cards[0]&&r(3)==0&&KB.act(s,p.id,{t:'card',card:p.cards[0],to:ids[r(ids.length)]},now));
  if(s.phase==='ask')r(6)==0?KB.act(s,a.id,{t:'guess',text:r(2)?a.word:'blbost'},now):KB.act(s,a.id,{t:'question',text:'x?'},now);
  else if(s.phase==='vote'||s.phase==='judge')ids.forEach(id=>KB.act(s,id,{t:'vote',v:['yes','no','maybe'][r(s.phase==='judge'?2:3)]},now));
  else if(s.phase==='cut')KB.act(s,a.id,{t:'cut',i:r(8)},now);
  else if(s.phase==='pick')KB.act(s,a.id,{t:'pick',w:s.options[r(s.options.length)]},now);
 }
 if(s.phase==='over'&&s.players.some(p=>p.status==='in'))throw'in at over';stats[s.phase]=(stats[s.phase]||0)+1}
console.log(stats,'max view bytes',maxLen);
for(const [a,b] of [['kocka','kočka'],['Velka britanie','Velká Británie'],['12','13'],['pes','les'],['tramvaje','tramvaj']])console.log(a,b,KB.sameWord(a,b));
