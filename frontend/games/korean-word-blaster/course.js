// One engine, separate language content and progress. An entry page selects the course.
export function courseForPath(pathname=''){
  if(pathname.includes('/japanese-word-blaster/'))return {id:'ja',name:'Japanese',shortName:'Japanese',languageTag:'ja-JP',speakingDays:1,storageKey:'japanese-word-blaster:v3',entry:'/games/japanese-word-blaster/index.html'};
  if(pathname.includes('/french-word-blaster/'))return {id:'fr',name:'French',shortName:'French',languageTag:'fr-FR',speakingDays:1,storageKey:'french-word-blaster:v3',entry:'/games/french-word-blaster/index.html'};
  if(pathname.includes('/spanish-word-blaster/'))return {id:'es',name:'Spanish',shortName:'Spanish',languageTag:'es-MX',speakingDays:1,storageKey:'spanish-word-blaster:v3',entry:'/games/spanish-word-blaster/index.html'};
  const mandarin=pathname.includes('/mandarin-word-blaster/');
  return mandarin?{id:'zh',name:'Mandarin Chinese',shortName:'Mandarin',languageTag:'zh-CN',speakingDays:1,storageKey:'mandarin-word-blaster:v3',entry:'/games/mandarin-word-blaster/index.html'}:{id:'ko',name:'Korean',shortName:'Korean',languageTag:'ko',speakingDays:6,storageKey:'korean-word-blaster:v3',entry:'/games/korean-word-blaster/index.html'};
}
export const course=courseForPath(globalThis.location?.pathname||'');
const vocabulary=[
  ['hello','你好','nǐ hǎo','Hello','wave'],
  ['me','我','wǒ','I / me','person'],
  ['name','名字','míngzi','Name','tag'],
  ['usa','美国','Měiguó','United States','flag'],
  ['china','中国','Zhōngguó','China','china'],
  ['called','叫','jiào','To be called','called'],
  ['from','来自','láizì','To come from','arrival'],
];
export const mandarinWords=vocabulary.map(([id,text,pinyin,en,icon])=>({id,text,ko:text,pinyin,en,icon,meaning:'This means '+en.toLowerCase()+'.',day:1,source:'theme'}));
const ids=mandarinWords.map(word=>word.id);
export const mandarinStages=[{title:'Greetings & names',subtitle:'Recognize each sound twice, then try a conversation.',icon:'wave',ids,rounds:ids,choices:5,color:'#78e3d6'}];
export const mandarinExamples=[
  {text:'你好！',pinyin:'Nǐ hǎo!',en:'Hello!'},
  {text:'我叫安娜。',pinyin:'Wǒ jiào Ānnà.',en:'My name is Anna.'},
  {text:'你叫什么名字？',pinyin:'Nǐ jiào shénme míngzi?',en:'What is your name?'},
  {text:'我来自美国。',pinyin:'Wǒ láizì Měiguó.',en:'I am from the United States.'},
];
export const mandarinGrammar='Teach natural Mandarin Chinese, never Korean. Use simplified Chinese in captions and tone-marked pinyin when helpful. Model complete sentences: 你好！ (Nǐ hǎo!, Hello), 我叫安娜。 (Wǒ jiào Ānnà., My name is Anna), 你叫什么名字？ (Nǐ jiào shénme míngzi?, What is your name), 我来自美国。 (Wǒ láizì Měiguó., I am from the United States). Use 我叫 + a pretend name and 我来自 + a pretend country; do not insert 是 before 叫 or 来自. The vocabulary list is a focus, not a restriction on necessary grammar. Written 你好 is nǐ hǎo; in connected speech the first third tone rises like a second tone. Model naturally instead of two exaggerated dipping tones. 名字 has a neutral final syllable zi. Offer at most one gentle correction and never claim an objective tone or pronunciation score.';


const spanishVocabulary=[
  ['hello','Hola','Hello','wave'],
  ['me','Yo','I / me','person'],
  ['name','Nombre','Name','tag'],
  ['usa','Estados Unidos','United States','flag'],
  ['called','Me llamo','My name is','called'],
  ['from','Soy de','I am from','arrival'],
  ['thanks','Gracias','Thank you','heart'],
];
export const spanishWords=spanishVocabulary.map(([id,text,en,icon])=>({id,text,ko:text,en,icon,meaning:'This means '+en.toLowerCase()+'.',day:1,source:'theme'}));
const spanishIds=spanishWords.map(word=>word.id);
export const spanishStages=[{title:'Greetings & names',subtitle:'Recognize each sound twice, then try a conversation.',icon:'wave',ids:spanishIds,rounds:spanishIds,choices:5,color:'#78e3d6'}];
export const spanishExamples=[
  {text:'¡Hola!',en:'Hello!'},
  {text:'Me llamo Ana.',en:'My name is Ana.'},
  {text:'¿Cómo te llamas?',en:'What is your name?'},
  {text:'Soy de Estados Unidos.',en:'I am from the United States.'},
];
export const spanishGrammar='Teach natural beginner Spanish, never Korean or Mandarin. Model complete sentences: ¡Hola! (Hello), Me llamo Ana. (My name is Ana), ¿Cómo te llamas? (What is your name), Soy de Estados Unidos. (I am from the United States). Use Me llamo + a pretend name and Soy de + a pretend country. Explain accents and punctuation briefly in English when helpful. Use broadly understood Latin American Spanish, with tú for informal singular you. The vocabulary list is a focus, not a restriction on grammar. Give at most one gentle correction and never claim an objective pronunciation score.';

const frenchVocabulary=[
  ['hello','Bonjour','Hello','wave'],
  ['me','Je','I','person'],
  ['name','Nom','Name','tag'],
  ['usa','Les États-Unis','The United States','flag'],
  ['called',"Je m’appelle",'My name is','called'],
  ['from','Je viens de','I come from','arrival'],
  ['thanks','Merci','Thank you','heart'],
];
export const frenchWords=frenchVocabulary.map(([id,text,en,icon])=>({id,text,ko:text,en,icon,meaning:'This means '+en.toLowerCase()+'.',day:1,source:'theme'}));
const frenchIds=frenchWords.map(word=>word.id);
export const frenchStages=[{title:'Greetings & names',subtitle:'Recognize each sound twice, then try a conversation.',icon:'wave',ids:frenchIds,rounds:frenchIds,choices:5,color:'#78e3d6'}];
export const frenchExamples=[
  {text:'Bonjour !',en:'Hello!'},
  {text:'Je m’appelle Anna.',en:'My name is Anna.'},
  {text:'Comment tu t’appelles ?',en:'What is your name? (informal)'},
  {text:'Je viens des États-Unis.',en:'I come from the United States.'},
];
export const frenchGrammar='Teach natural beginner French, never Korean, Mandarin or Spanish. Use complete sentences: Bonjour ! (Hello), Je m’appelle Anna. (My name is Anna), Comment tu t’appelles ? (What is your name, informal), Je viens des États-Unis. (I come from the United States). Use Je m’appelle plus a pretend name. For origins model Je viens de France, Je viens du Canada, and Je viens des États-Unis; do not say Je viens de les États-Unis. Explain that de changes with the country expression. Explain any grammar term in plain English before using it. Être means to be, but I am is je suis, not je être. Explain silent final letters and natural connected speech briefly in English when helpful. Use tu for informal singular you, explaining that vous is polite singular or plural. The vocabulary is a focus, not a restriction on necessary grammar. Give at most one gentle correction; never claim an objective pronunciation score.';


const japaneseVocabulary=[
  ['hello','こんにちは','konnichiwa','Hello','wave'],
  ['me','わたし','watashi','I / me','person'],
  ['name','なまえ','namae','Name','tag'],
  ['usa','アメリカ','Amerika','United States','flag'],
  ['called','といいます','to iimasu','Am called','called'],
  ['from','から','kara','From','arrival'],
  ['thanks','ありがとうございます','arigatō gozaimasu','Thank you (polite)','heart'],
];
export const japaneseWords=japaneseVocabulary.map(([id,text,romaji,en,icon])=>({id,text,ko:text,romaji,en,icon,meaning:'This means '+en.toLowerCase()+'.',day:1,source:'theme'}));
const japaneseIds=japaneseWords.map(word=>word.id);
export const japaneseStages=[{title:'Greetings & names',subtitle:'Recognize each sound twice, then try a conversation.',icon:'wave',ids:japaneseIds,rounds:japaneseIds,choices:5,color:'#78e3d6'}];
export const japaneseExamples=[
  {text:'こんにちは。',romaji:'Konnichiwa.',en:'Hello.'},
  {text:'アンナといいます。',romaji:'Anna to iimasu.',en:'My name is Anna.'},
  {text:'お名前は何ですか。',romaji:'Onamae wa nan desu ka.',en:'What is your name? (polite)'},
  {text:'アメリカから来ました。',romaji:'Amerika kara kimashita.',en:'I come from the United States.'},
];
export const japaneseGrammar='Teach natural polite beginner Japanese, never Korean, Mandarin, Spanish or French. Model complete sentences: こんにちは。 (Konnichiwa, Hello), アンナといいます。 (Anna to iimasu, My name is Anna), お名前は何ですか。 (Onamae wa nan desu ka, What is your name), アメリカから来ました。 (Amerika kara kimashita, I come from the United States). Use a pretend name before といいます and a pretend country before から来ました. Never concatenate vocabulary fragments as a sentence. The vocabulary is a focus, not a restriction on grammar. Explain sentence order and particles in plain English; topic は sounds wa and object を sounds o. There is no grammatical masculine/feminine noun agreement. Use わたし for neutral polite beginner self-reference without prescribing gender stereotypes. Captions may include kana, kanji with readings, and romaji; speak the Japanese naturally, never English letter names. Give at most one gentle correction and never claim an objective pronunciation score.';
