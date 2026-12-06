// One engine, separate language content and progress. An entry page selects the course.
export function courseForPath(pathname=''){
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
