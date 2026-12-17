// Every encounter revisits the three shrine lessons in trail order.
// Answers use stable token indices. Shuffling the physical pads never
// changes the Japanese, including the order of a multi-part answer.
const pick=(lesson,prompt,line,choices,hint,explain)=>({
  lesson,prompt,line,choices,order:[0],hint,explain
});
function sentence(lesson,prompt,parts,hint,explain){
  return {lesson,prompt,line:'',choices:parts,order:[0,1,2],hint,explain};
}
const turns=['←  Left','↑  Ahead','Right  →'];
const route=(lesson,line,order,hint,explain)=>({
  lesson,prompt:'Follow the directions in order',line,choices:turns,order,hint,explain
});

export const GUARDIANS={
  wordwood:{
    id:'wordwood',name:'Sumi',title:'Ink Tanuki',move:'Burrow hunt',action:'Dig',charm:'Leaf',
    color:'#8affae',dark:'#10343d',light:'#66cbb4',accent:'#fdbd4f',
    rule:'Move to a mound to sniff out its hidden kanji. Dig up the missing piece.',
    rounds:[
      pick('gi','Complete “meeting”','会 □  ・  かいぎ',['議','論','話'],'Look for the second kanji of kaigi.','会議（かいぎ）means meeting. 会話 means conversation.'),
      pick('ron','Complete “conclusion”','結 □  ・  けつろん',['論','議','果'],'The second sound is ron.','結論（けつろん）is a conclusion. 結果 is a result.'),
      pick('kankei','Find the word for a connection','かんけい',['関係','環境','会議'],'Read kankei, with a long ei ending.','関係 is a connection. 環境（かんきょう）means environment.')
    ]
  },
  workshop:{
    id:'workshop',name:'Hagane',title:'Clockwork Owl',move:'Gear lock',action:'Lock gear',charm:'Cog',
    color:'#ffe693',dark:'#412441',light:'#eb8963',accent:'#52ffd2',
    rule:'Turn the gears until the missing word is in the middle. Lock it into place.',
    rounds:[
      pick('naosu','I will repair the clock.','私が時計を ＿＿。',['直します','治します','直ります'],'Someone acts on a broken object. Use を with naosu.','時計を直します。直す repairs an object. 治す treats illness.'),
      pick('naoru','The clock is fixed now.','時計が ＿＿。',['直りました','治りました','直しました'],'が marks the clock itself. The change happened to it.','時計が直りました。直る describes something returning to working order.'),
      pick('osore','There is a risk of a breakdown.','故障の ＿＿。',['恐れがあります','ためです','ようにします'],'Osore names a risk or concern.','故障の恐れがあります。A noun plus の恐れがある warns of a risk.')
    ]
  },
  sky:{
    id:'sky',name:'Akane',title:'Sunset Crane',move:'Paper flight',action:'Leap',charm:'Plume',
    color:'#ffc3f5',dark:'#35255a',light:'#ff929d',accent:'#ffe99c',
    rule:'Jump for each phrase in Japanese order. Begin with the noun or goal and leave the main verb for last.',
    rounds:[
      sentence('motozuite','I judge based on the data.',['データ','に基づいて','判断します。'],'Begin with the data, then add “based on”.','データに基づいて判断します。に基づいて marks the basis for a decision.'),
      sentence('tameni','I study to pass the exam.',['試験に合格する','ために、','勉強します。'],'Put the goal first. Follow it with tame ni.','試験に合格するために、勉強します。ために connects a goal to an action.'),
      sentence('youni','I take notes so I won’t forget.',['忘れない','ように、','メモします。'],'Start with “won’t forget”. Then use you ni.','忘れないように、メモします。ように expresses an outcome you aim for.')
    ]
  },
  frost:{
    id:'frost',name:'Shiro',title:'Frost Kirin',move:'Ice trail',action:'Glide',charm:'Antlers',
    color:'#8ffffa',dark:'#182558',light:'#569ae9',accent:'#dac8ff',
    rule:'Read the route, then glide to each direction in order. Each arrow is one turn.',
    rounds:[
      route('hidari','左に曲がります。',[0],'ひだり is hidari. Picture the left bell arch.','左に曲がります。Turn left.'),
      route('migi','右を見て、前を見ます。',[2,1],'みぎ is right. 前（まえ）means ahead.','Look right, then look ahead. 右 means right.'),
      route('tekara','左に曲がってから、右に曲がります。',[0,2],'The action before てから happens first.','Turn left, then right. ～てから puts the two turns in sequence.')
    ]
  },
  coast:{
    id:'coast',name:'Nami',title:'Tide Dragon',move:'Wave rider',action:'Surf jump',charm:'Coral',
    color:'#75ffff',dark:'#032d54',light:'#36c4d9',accent:'#ffb975',
    rule:'Choose the missing word. Jump when the wave reaches the gold zone. A low jump is safe to retry.',
    rounds:[
      pick('umi','We are going to the sea.','明日、＿＿ に行きます。',['海','山','川'],'Look for umi. The water radical is on the left.','明日、海に行きます。海（うみ）is the sea. 川 is a river.'),
      pick('oyogu','A fish is swimming.','魚が ＿＿ います。',['泳いで','泳って','泳いだ'],'The て-form of a verb ending in ぐ ends in いで.','魚が泳いでいます。泳ぐ becomes 泳いで before います.'),
      pick('tai','I want to swim in the sea.','海で ＿＿ です。',['泳ぎたい','泳いで','泳ぐたい'],'Take ます off 泳ぎます, then add たい.','海で泳ぎたいです。The stem 泳ぎ plus たい expresses a wish.')
    ]
  },
  festival:{
    id:'festival',name:'Raika',title:'Thunder Tiger',move:'Taiko echo',action:'Beat drum',charm:'Festival',
    color:'#ff9882',dark:'#251342',light:'#ac4a8d',accent:'#ffdb64',
    rule:'Pick a word. Strike the same drum each time the ring turns gold.',
    rounds:[
      pick('matsuri','Complete “summer festival”','夏 ＿＿  ・  なつまつり',['祭り','休み','の海'],'Matsuri means festival.','夏祭り（なつまつり）is a summer festival. 夏休み is summer vacation.'),
      pick('oto','I can hear the sound of drums.','太鼓の ＿＿ が聞こえます。',['音','歌','祭り'],'The drum makes a sound, oto.','太鼓の音が聞こえます。音（おと）is a sound. 歌 is a song.'),
      pick('nagara','I dance while listening to music.','音楽を ＿＿ 踊ります。',['聞きながら','聞いてから','聞きたい'],'The two actions happen together. Use the stem of 聞きます.','音楽を聞きながら踊ります。ながら means while. てから would mean after.')
    ]
  }
};
export const guardianFor=id=>Object.hasOwn(GUARDIANS,id)?GUARDIANS[id]:null;
