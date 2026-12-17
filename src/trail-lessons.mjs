// The separators are deliberate phrase breaks for Lantern Leap. The same
// Japanese text, without the separators, appears on the scroll and in audio.
export const trailPhrases=new Map();
function example(line,romaji,english){
  const parts=line.split('|'),japanese=parts.join('');
  trailPhrases.set(japanese,parts);
  return {japanese,romaji,english};
}

function question(prompt,answers,answer,why,context,romaji){
  return {prompt,choices:answers.map(text=>({text})),answer,why,context,romaji};
}

function lesson(id,title,kana,romaji,meaning,en,ne,explanation,examples,questions){
  return {
    id,title,kana,romaji,meaning,kind:title.startsWith('～')?'grammar':'kanji',
    hook:{en,ne},explanation,examples,
    questions:questions.map((q,i)=>({...q,id:id+'-'+(i+1)}))
  };
}

export const TRAIL_LESSONS=[
  lesson('hidari','左','ひだり','hidari','Left',
    'Picture Quest leaving a paw print on the left side of the snow. Say hidari as you steer left.',
    'Hiuma Quest ko baya patti ko panja samjha. Baya tira janda hidari bhana.',
    '左 names the left side. In 左に曲がる, に marks the direction of the turn. In 駅の左, の links the station to its left side.',
    [
      example('次の角を|左に|曲がります。','Tsugi no kado o hidari ni magarimasu.','I turn left at the next corner.'),
      example('駅の左に|店が|あります。','Eki no hidari ni mise ga arimasu.','There is a shop to the left of the station.')
    ],[
      question('A sign says 左. Which way do you steer?',['Straight','Left','Right'],1,'左 (hidari) is left. 右 (migi) is right.'),
      question('How do you read 左 in 左に曲がります?',['hidari','migi','kado'],0,'左 is read ひだり here. 角 (kado) is the corner where you turn.'),
      question('Where is the shop?',['Inside the station','Right of the station','Left of the station'],2,'駅の左 means the left side of the station. に marks where the shop is.','駅の左に店があります。','Eki no hidari ni mise ga arimasu.')
    ]),
  lesson('migi','右','みぎ','migi','Right',
    'Imagine a bell tied to Quest’s right paw. Each time it rings, call out migi.',
    'Quest ko daya panjama ghanti chha. Ghanti bajda migi bhana.',
    '右 means right. 右手 (みぎて) is the right hand. Use 右に with a turn and 右を with a verb like 見る when you look to the right.',
    [
      example('橋を|渡って、|右に|曲がります。','Hashi o watatte, migi ni magarimasu.','I cross the bridge and turn right.'),
      example('右手で|鈴を|鳴らします。','Migite de suzu o narashimasu.','I ring a bell with my right hand.')
    ],[
      question('Which sign points right?',['前','左','右'],2,'右 (migi) points right. 左 means left and 前 means front.'),
      question('Which hand rings the bell?',['Right hand','Left hand','Both hands'],0,'右手 is the right hand. で marks what you use to ring the bell.','右手で鈴を鳴らします。','Migite de suzu o narashimasu.'),
      question('What comes after crossing the bridge?',['Go straight','Turn right','Turn left'],1,'渡って links crossing the bridge to the next action, 右に曲がります.','橋を渡って、右に曲がります。','Hashi o watatte, migi ni magarimasu.')
    ]),
  lesson('tekara','～てから','てから','te kara','After doing something',
    'Touch the bell first, then turn. Attach kara to the first action’s te-form.',
    'Pahila ghanti bajau, ani moda. Pahilo kaam ko te-form pachhi kara rakha.',
    'Use a verb in the て-form followed by から to make the order clear. 見てから出ます means “I leave after looking.” A で ending works too, as in 読んでから.',
    [
      example('地図を|見てから、|出発します。','Chizu o mite kara, shuppatsu shimasu.','I set out after looking at the map.'),
      example('雪が|やんでから、|山を|下ります。','Yuki ga yande kara, yama o orimasu.','I go down the mountain after the snow stops.')
    ],[
      question('What happens first?',['Check the map','Set out','Go to sleep'],0,'見てから puts looking at the map before the departure.','地図を見てから、出発します。','Chizu o mite kara, shuppatsu shimasu.'),
      question('Complete “after reading.”',['読むから','読みから','読んでから'],2,'The て-form of 読む is 読んで. Add から to get 読んでから.'),
      question('When do we go down the mountain?',['As snow begins','After it stops','Before it snows'],1,'雪がやんでから means after the snow has stopped. 下ります is the next action.','雪がやんでから、山を下ります。','Yuki ga yande kara, yama o orimasu.')
    ]),
  lesson('umi','海','うみ','umi','Sea / ocean',
    'Follow the water on Quest’s map all the way to the sea. Say umi when you reach the shore.',
    'Naksama paani pachhyaudai samudra samma jau. Kinara pugda umi bhana.',
    '海 on its own is うみ. 海で marks the sea as the setting of an action. 海に行く makes it the destination. 海岸 (かいがん) means coast.',
    [
      example('夏に|海で|泳ぎます。','Natsu ni umi de oyogimasu.','I swim in the sea in summer.'),
      example('明日、|友達と|海に|行きます。','Ashita, tomodachi to umi ni ikimasu.','Tomorrow I’m going to the seaside with a friend.')
    ],[
      question('Which landscape is 海?',['Mountain','Forest','Sea'],2,'海 is the sea. 山 is a mountain and 森 is a forest.'),
      question('How do you read 海 in 海で泳ぐ?',['umi','yama','kawa'],0,'海 is うみ here. 川 (kawa) is a river.'),
      question('Which particle marks the sea as the place where you swim?',['を','で','と'],1,'Use で to mark where the action takes place. 海で泳ぎます means “I swim in the sea.”','海＿泳ぎます。')
    ]),
  lesson('oyogu','泳ぐ','およぐ','oyogu','To swim',
    'Watch Quest paddle alongside a golden fish. Say oyogu with each stroke.',
    'Sunaaulo maachha sanga Quest paudeko samjha. Paudinu bhaneko oyogu ho.',
    '泳ぐ is a verb ending in ぐ. Its polite form is 泳ぎます, and its て-form is 泳いで. In 泳いでいます, the action is in progress.',
    [
      example('魚が|川を|泳いでいます。','Sakana ga kawa o oyoide imasu.','A fish is swimming along the river.'),
      example('毎朝、|プールで|泳ぎます。','Maiasa, puuru de oyogimasu.','I swim in the pool every morning.')
    ],[
      question('Choose the polite form of 泳ぐ.',['泳げます','泳ぎます','泳みます'],1,'泳ぐ changes to 泳ぎます. 泳げます means “can swim.”'),
      question('What is the fish doing?',['Jumping','Sleeping','Swimming'],2,'泳いでいます describes swimming in progress. 魚 is the fish.','魚が川を泳いでいます。','Sakana ga kawa o oyoide imasu.'),
      question('Which is the て-form of 泳ぐ?',['泳いで','泳いて','泳って'],0,'Verbs ending in ぐ such as 泳ぐ form this connection with いで.')
    ]),
  lesson('tai','～たい','たい','tai','Want to do something',
    'Quest stares at a wave and wants to swim. Swap masu for tai in oyogimasu.',
    'Quest lai paudina man chha. Oyogimasu ko masu hataera tai joda.',
    'For your own wishes, replace ます with たい. 泳ぎます becomes 泳ぎたい. Add です for a polite ending. To say you do not want to do it, change たい to たくない.',
    [
      example('今日は|海で|泳ぎたいです。','Kyou wa umi de oyogitai desu.','I want to swim in the sea today.'),
      example('船に|乗って、|島に|行きたいです。','Fune ni notte, shima ni ikitai desu.','I want to take a boat to the island.')
    ],[
      question('How do you say “I want to swim”?',['泳ぎたいです','泳ぎました','泳ぎません'],0,'Take 泳ぎ from 泳ぎます and add たいです to express a wish.'),
      question('What does the speaker want to do?',['Buy a boat','Visit an island','Swim home'],1,'島に行きたい means “I want to go to the island.” 船に乗って describes how.','船に乗って、島に行きたいです。','Fune ni notte, shima ni ikitai desu.'),
      question('Choose “I don’t want to go.”',['行きました','行きたいです','行きたくないです'],2,'The negative form of 行きたい is 行きたくない. Add です for politeness.')
    ]),
  lesson('matsuri','祭り','まつり','matsuri','Festival',
    'When the lanterns light up and the food stalls open, the matsuri begins.',
    'Batti balyo, khanako pasal khulyo. Aba matsuri suru bhayo.',
    '祭り means festival. The familiar form お祭り adds the prefix お. 夏祭り (なつまつり) is a summer festival. When you say 祭りに行きます, the festival is your destination.',
    [
      example('今夜、|夏祭りに|行きます。','Konya, natsumatsuri ni ikimasu.','I’m going to the summer festival tonight.'),
      example('お祭りで|友達に|会いました。','Omatsuri de tomodachi ni aimashita.','I met a friend at the festival.')
    ],[
      question('Which word means summer festival?',['夏休み','夏祭り','夏の海'],1,'夏 means summer and 祭り means festival. Together they read なつまつり.'),
      question('How do you read お祭り?',['omatsuri','ohanami','oyasumi'],0,'The prefix お comes before まつり, giving おまつり.'),
      question('Where did the friends meet?',['At a station','On a boat','At a festival'],2,'お祭りで tells us the place where the meeting happened.','お祭りで友達に会いました。','Omatsuri de tomodachi ni aimashita.')
    ]),
  lesson('oto','音','おと','oto','Sound',
    'Listen for the deep sound of the drum. Each beat is an oto.',
    'Taiko ko aawaj suna. Tyo aawaj lai oto bhanchha.',
    '音 (おと) is a sound. 太鼓の音 is the sound of a drum. 聞こえます describes a sound reaching your ears. 音楽 (おんがく) uses the reading おん and means music.',
    [
      example('遠くから|太鼓の音が|聞こえます。','Tooku kara taiko no oto ga kikoemasu.','I can hear drums in the distance.'),
      example('鈴の音が|とても|きれいです。','Suzu no oto ga totemo kirei desu.','The bell sounds beautiful.')
    ],[
      question('How do you read 音 in 太鼓の音?',['on','neko','oto'],2,'太鼓の音 is たいこのおと, the sound of a drum.'),
      question('What can you hear in the distance?',['A bell','A drum','A train'],1,'太鼓 means drum. 遠くから means from far away.','遠くから太鼓の音が聞こえます。','Tooku kara taiko no oto ga kikoemasu.'),
      question('Which word means music?',['音楽','太鼓','鈴'],0,'音楽 is read おんがく. 太鼓 and 鈴 name instruments that make sounds.')
    ]),
  lesson('nagara','～ながら','ながら','nagara','While doing something',
    'Quest runs to the beat while listening. Hold two actions together with nagara.',
    'Quest taiko sundai daudinchha. Ekai choti garne dui kaam nagara le joda.',
    'Use the stem before ます plus ながら for a background action by the same person. The last verb is the main action. 聞きながら踊ります means “I dance while listening.”',
    [
      example('音楽を|聞きながら、|踊ります。','Ongaku o kikinagara, odorimasu.','I dance while listening to music.'),
      example('歌いながら、|太鼓を|たたきます。','Utainagara, taiko o tatakimasu.','I beat the drum while singing.')
    ],[
      question('What is the main action?',['Dancing','Listening','Singing'],0,'踊ります is the final verb. Listening to music is the background action.','音楽を聞きながら、踊ります。','Ongaku o kikinagara, odorimasu.'),
      question('Complete “while singing.”',['歌ってから','歌うながら','歌いながら'],2,'Drop ます from 歌います and add ながら. 歌ってから puts the next action after singing.'),
      question('What happens at the same time as the drumming?',['Swimming','Singing','Sleeping'],1,'歌いながら means “while singing.” The same person sings and plays the drum.','歌いながら、太鼓をたたきます。','Utainagara, taiko o tatakimasu.')
    ])
];
