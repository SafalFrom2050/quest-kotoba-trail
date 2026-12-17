import { trailPhrases } from './trail-lessons.mjs';

// A star represents one distinct practice question answered correctly.
// Choose unlit stars first, cycling through the questions after each try.
export function starsFor(lesson,progress){
  return lesson.questions.map(q=>progress.stars.includes(q.id));
}
export function nextTrial(lesson,progress){
  const lit=starsFor(lesson,progress);
  const attempts=progress.attempts.filter(a=>a.lessonId===lesson.id);
  const previous=attempts[attempts.length-1]?.questionId;
  const start=1+lesson.questions.findIndex(q=>q.id===previous);
  const order=lit.map((_,i)=>(i+start)%lit.length);
  const index=order.find(i=>!lit[i])??order[0];
  return lesson.questions[index];
}

// Phrase boundaries are authored for the examples in each built-in scroll.
// Particles that mark the role of a noun generally travel with it.
const outlines=[
  '会議で|安全について|議論します。','午後に|会議が|あります。',
  '会議で|改善案を|議論します。','この|論文を|読みました。','結論|を|説明します。',
  'この問題は|温度に|関係が|あります。','作業環境|を|改善します。',
  '医師が|病気を|治します。','時計|を|直します。','レポートの|間違いを|直します。',
  '病気|が|治りました。','時計|が|直りました。','私が|時計を|直しました。',
  '故障の|恐れが|あります。','この部品は|落下する|恐れが|あります。','感電の|恐れが|あります。',
  '仕様書に|基づいて|作業します。','基準に|基づいて|確認します。','データに|基づいて|判断します。',
  '資格を|取るために、|毎日|勉強します。','安全確認の|ために、|点検表を|使います。','記録を|残すために、|ファイルを|保存します。',
  '新しいスタッフが|使えるように、|説明書を|作りました。','みんなに|聞こえるように、|大きな声で|話します。','機械が|故障しないように、|定期的に|点検します。',
  '住民|に|説明します。','市民が|公園に|集まりました。',
  '接触不良により、|エラーが|発生しました。','強風により、|電車が|遅れました。',
  '実験の|結果を|記録します。','実際に|確認|します。',
  '米|を|炊きます。','米国の|会社|です。'
];
export const phrases=new Map(outlines.map(row=>[row.replaceAll('|',''),row.split('|')]));
for(const [text,parts] of trailPhrases)phrases.set(text,parts);

export function puzzlePieces(japanese){
  const pieces=phrases.get(japanese);
  if(pieces)return pieces;
  // Personal packs can contain arbitrary text. Avoid cutting a combining
  // mark in half or turning a punctuation mark into a whole tile.
  const segments=typeof Intl.Segmenter==='function'
    ? [...new Intl.Segmenter('ja',{granularity:'word'}).segment(japanese)].map(s=>s.segment)
    : [...japanese];
  const words=[];
  for(const segment of segments){
    if(words.length&&/^[\s\p{P}]+$/u.test(segment))words[words.length-1]+=segment;
    else words.push(segment);
  }
  const count=Math.min(5,words.length);
  const chunks=Array.from({length:count},(_,i)=>words.slice(Math.round(i*words.length/count),Math.round((i+1)*words.length/count)).join(''));
  return new Set(chunks).size>1?chunks:[];
}

export function deal(pieces,random=Math.random){
  const stack=[...pieces];
  for(let i=stack.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [stack[j],stack[i]]=[stack[i],stack[j]];
  }
  if(stack.length&&stack.join('')===pieces.join(''))stack.push(stack.shift());
  return stack;
}
