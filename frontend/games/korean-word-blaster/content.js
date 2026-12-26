import {course,mandarinWords,mandarinStages,spanishWords,spanishStages,frenchWords,frenchStages,japaneseWords,japaneseStages} from './course.js';
// Seven-day course vocabulary. source: lesson, extracted stem, or thematic addition.
export const words = course.id==='ja'?japaneseWords:course.id==='fr'?frenchWords:course.id==='es'?spanishWords:course.id==='zh'?mandarinWords:[
  {
    "id": "hello",
    "ko": "안녕하세요",
    "en": "Hello",
    "icon": "wave",
    "meaning": "This means hello.",
    "source": "lesson",
    "day": 1
  },
  {
    "id": "me",
    "ko": "저",
    "en": "I / me",
    "icon": "person",
    "meaning": "This means i / me.",
    "source": "lesson",
    "day": 1
  },
  {
    "id": "name",
    "ko": "이름",
    "en": "Name",
    "icon": "tag",
    "meaning": "This means name.",
    "source": "theme",
    "day": 1
  },
  {
    "id": "usa",
    "ko": "미국",
    "en": "United States",
    "icon": "flag",
    "meaning": "This means united states.",
    "source": "lesson",
    "day": 1
  },
  {
    "id": "korea",
    "ko": "한국",
    "en": "Korea",
    "icon": "korea",
    "meaning": "This means korea.",
    "source": "lesson",
    "day": 1
  },
  {
    "id": "came",
    "ko": "왔어요",
    "en": "Came",
    "icon": "arrival",
    "meaning": "This means came.",
    "source": "lesson",
    "day": 1
  },
  {
    "id": "belgium",
    "ko": "벨기에",
    "en": "Belgium",
    "icon": "belgium",
    "meaning": "This means belgium.",
    "source": "personal addition",
    "day": 1
  },
  {
    "id": "tteokbokki",
    "ko": "떡볶이",
    "en": "Spicy rice cakes",
    "icon": "tteokbokki",
    "meaning": "This means spicy rice cakes.",
    "source": "lesson",
    "day": 2
  },
  {
    "id": "gimbap",
    "ko": "김밥",
    "en": "Seaweed rice rolls",
    "icon": "gimbap",
    "meaning": "This means seaweed rice rolls.",
    "source": "lesson",
    "day": 2
  },
  {
    "id": "ramyeon",
    "ko": "라면",
    "en": "Instant noodles",
    "icon": "ramyeon",
    "meaning": "This means instant noodles.",
    "source": "lesson",
    "day": 2
  },
  {
    "id": "hotteok",
    "ko": "호떡",
    "en": "Sweet pancake",
    "icon": "hotteok",
    "meaning": "This means sweet pancake.",
    "source": "lesson",
    "day": 2
  },
  {
    "id": "water",
    "ko": "물",
    "en": "Water",
    "icon": "water",
    "meaning": "This means water.",
    "source": "theme",
    "day": 2
  },
  {
    "id": "price",
    "ko": "가격",
    "en": "Price",
    "icon": "price",
    "meaning": "This means price.",
    "source": "theme",
    "day": 2
  },
  {
    "id": "seaweed",
    "ko": "김",
    "en": "Seaweed",
    "icon": "seaweed",
    "meaning": "This means seaweed.",
    "source": "personal addition",
    "day": 2
  },
  {
    "id": "music",
    "ko": "음악",
    "en": "Music",
    "icon": "music",
    "meaning": "This means music.",
    "source": "lesson",
    "day": 3
  },
  {
    "id": "game",
    "ko": "게임",
    "en": "Game",
    "icon": "controller",
    "meaning": "This means game.",
    "source": "lesson",
    "day": 3
  },
  {
    "id": "swim",
    "ko": "수영",
    "en": "Swimming",
    "icon": "swim",
    "meaning": "This means swimming.",
    "source": "lesson",
    "day": 3
  },
  {
    "id": "movie",
    "ko": "영화",
    "en": "Movie",
    "icon": "movie",
    "meaning": "This means movie.",
    "source": "lesson",
    "day": 3
  },
  {
    "id": "like",
    "ko": "좋아해요",
    "en": "Like",
    "icon": "heart",
    "meaning": "This means like.",
    "source": "lesson",
    "day": 3
  },
  {
    "id": "what",
    "ko": "뭐",
    "en": "What",
    "icon": "what",
    "meaning": "This means what.",
    "source": "stem",
    "day": 3
  },
  {
    "id": "tennis",
    "ko": "테니스",
    "en": "Tennis",
    "icon": "tennis",
    "meaning": "This means tennis.",
    "source": "personal addition",
    "day": 3
  },
  {
    "id": "mom",
    "ko": "엄마",
    "en": "Mom",
    "icon": "mom",
    "meaning": "This means mom.",
    "source": "lesson",
    "day": 4
  },
  {
    "id": "dad",
    "ko": "아빠",
    "en": "Dad",
    "icon": "dad",
    "meaning": "This means dad.",
    "source": "lesson",
    "day": 4
  },
  {
    "id": "brother",
    "ko": "남동생",
    "en": "Younger brother",
    "icon": "brother",
    "meaning": "This means younger brother.",
    "source": "lesson",
    "day": 4
  },
  {
    "id": "sister",
    "ko": "여동생",
    "en": "Younger sister",
    "icon": "sister",
    "meaning": "This means younger sister.",
    "source": "lesson",
    "day": 4
  },
  {
    "id": "family",
    "ko": "가족",
    "en": "Family",
    "icon": "family",
    "meaning": "This means family.",
    "source": "theme",
    "day": 4
  },
  {
    "id": "person",
    "ko": "사람",
    "en": "Person",
    "icon": "human",
    "meaning": "This means person.",
    "source": "theme",
    "day": 4
  },
  {
    "id": "hyung",
    "ko": "형",
    "en": "Older brother (boy speaking)",
    "icon": "older-brother",
    "meaning": "This means older brother (boy speaking).",
    "source": "personal addition",
    "day": 4
  },
  {
    "id": "oppa",
    "ko": "오빠",
    "en": "Older brother (girl speaking)",
    "icon": "older-brother",
    "meaning": "This means older brother (girl speaking).",
    "source": "personal addition",
    "day": 4
  },
  {
    "id": "nuna",
    "ko": "누나",
    "en": "Older sister (boy speaking)",
    "icon": "older-sister",
    "meaning": "This means older sister (boy speaking).",
    "source": "personal addition",
    "day": 4
  },
  {
    "id": "eonni",
    "ko": "언니",
    "en": "Older sister (girl speaking)",
    "icon": "older-sister",
    "meaning": "This means older sister (girl speaking).",
    "source": "personal addition",
    "day": 4
  },
  {
    "id": "student",
    "ko": "학생",
    "en": "Student",
    "icon": "student",
    "meaning": "This means student.",
    "source": "lesson",
    "day": 5
  },
  {
    "id": "teacher",
    "ko": "선생님",
    "en": "Teacher",
    "icon": "teacher",
    "meaning": "This means teacher.",
    "source": "lesson",
    "day": 5
  },
  {
    "id": "developer",
    "ko": "개발자",
    "en": "Developer",
    "icon": "developer",
    "meaning": "This means developer.",
    "source": "lesson",
    "day": 5
  },
  {
    "id": "job",
    "ko": "직업",
    "en": "Job",
    "icon": "job",
    "meaning": "This means job.",
    "source": "stem",
    "day": 5
  },
  {
    "id": "highschool",
    "ko": "고등학교",
    "en": "High school",
    "icon": "highschool",
    "meaning": "This means high school.",
    "source": "stem",
    "day": 5
  },
  {
    "id": "middleschool",
    "ko": "중학교",
    "en": "Middle school",
    "icon": "middleschool",
    "meaning": "This means middle school.",
    "source": "personal addition",
    "day": 5
  },
  {
    "id": "school",
    "ko": "학교",
    "en": "School",
    "icon": "school",
    "meaning": "This means school.",
    "source": "theme",
    "day": 5
  },
  {
    "id": "stomach",
    "ko": "배",
    "en": "Stomach",
    "icon": "stomach",
    "meaning": "This means stomach.",
    "source": "stem",
    "day": 6
  },
  {
    "id": "head",
    "ko": "머리",
    "en": "Head",
    "icon": "head",
    "meaning": "This means head.",
    "source": "stem",
    "day": 6
  },
  {
    "id": "hurts",
    "ko": "아파요",
    "en": "Sick / hurts",
    "icon": "hurts",
    "meaning": "This means sick / hurts.",
    "source": "stem",
    "day": 6
  },
  {
    "id": "dizzy",
    "ko": "어지러워요",
    "en": "Dizzy",
    "icon": "dizzy",
    "meaning": "This means dizzy.",
    "source": "lesson",
    "day": 6
  },
  {
    "id": "helpword",
    "ko": "도와주세요",
    "en": "Please help me",
    "icon": "helpword",
    "meaning": "This means please help me.",
    "source": "theme",
    "day": 6
  },
  {
    "id": "hospital",
    "ko": "병원",
    "en": "Hospital",
    "icon": "hospital",
    "meaning": "This means hospital.",
    "source": "theme",
    "day": 6
  },
  {
    "id": "seoul",
    "ko": "서울",
    "en": "Seoul",
    "icon": "seoul",
    "meaning": "This means seoul.",
    "source": "lesson",
    "day": 7
  },
  {
    "id": "busan",
    "ko": "부산",
    "en": "Busan",
    "icon": "busan",
    "meaning": "This means busan.",
    "source": "lesson",
    "day": 7
  },
  {
    "id": "jeju",
    "ko": "제주도",
    "en": "Jeju Island",
    "icon": "jeju",
    "meaning": "This means jeju island.",
    "source": "lesson",
    "day": 7
  },
  {
    "id": "gyeongju",
    "ko": "경주",
    "en": "Gyeongju",
    "icon": "gyeongju",
    "meaning": "This means gyeongju.",
    "source": "lesson",
    "day": 7
  },
  {
    "id": "where",
    "ko": "어디",
    "en": "Where",
    "icon": "where",
    "meaning": "This means where.",
    "source": "stem",
    "day": 7
  },
  {
    "id": "go",
    "ko": "가요",
    "en": "Go",
    "icon": "go",
    "meaning": "This means go.",
    "source": "theme",
    "day": 7
  },
  {
    "id": "daegu",
    "ko": "대구",
    "en": "Daegu",
    "icon": "daegu",
    "meaning": "This means daegu.",
    "source": "personal addition",
    "day": 7
  }
];
export const items = Object.fromEntries(words.map(item=>[item.id,item]));
export const stages = course.id==='ja'?japaneseStages:course.id==='fr'?frenchStages:course.id==='es'?spanishStages:course.id==='zh'?mandarinStages:[
  {
    "title": "Greetings & names",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "wave",
    "ids": [
      "hello",
      "me",
      "name",
      "usa",
      "korea",
      "came",
      "belgium"
    ],
    "rounds": [
      "hello",
      "me",
      "name",
      "usa",
      "korea",
      "came",
      "belgium"
    ],
    "choices": 5,
    "color": "#78e3d6",
    "lesson": "/mission/mission-1/index.html"
  },
  {
    "title": "Food & ordering",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "ramyeon",
    "ids": [
      "tteokbokki",
      "gimbap",
      "ramyeon",
      "hotteok",
      "water",
      "price",
      "seaweed"
    ],
    "rounds": [
      "tteokbokki",
      "gimbap",
      "ramyeon",
      "hotteok",
      "water",
      "price",
      "seaweed"
    ],
    "choices": 5,
    "color": "#e8b37f",
    "lesson": "/mission/mission-2/index.html"
  },
  {
    "title": "Hobbies & likes",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "controller",
    "ids": [
      "music",
      "game",
      "swim",
      "movie",
      "like",
      "what",
      "tennis"
    ],
    "rounds": [
      "music",
      "game",
      "swim",
      "movie",
      "like",
      "what",
      "tennis"
    ],
    "choices": 5,
    "color": "#a99af3",
    "lesson": "/mission/mission-3/index.html"
  },
  {
    "title": "Family & people",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "family",
    "ids": [
      "mom",
      "dad",
      "brother",
      "sister",
      "family",
      "person",
      "hyung",
      "oppa",
      "nuna",
      "eonni"
    ],
    "rounds": [
      "mom",
      "dad",
      "brother",
      "sister",
      "family",
      "person",
      "hyung",
      "oppa",
      "nuna",
      "eonni"
    ],
    "choices": 5,
    "color": "#ef9fbb",
    "lesson": "/mission/mission-4/index.html"
  },
  {
    "title": "School & work",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "school",
    "ids": [
      "student",
      "teacher",
      "developer",
      "job",
      "highschool",
      "middleschool",
      "school"
    ],
    "rounds": [
      "student",
      "teacher",
      "developer",
      "job",
      "highschool",
      "middleschool",
      "school"
    ],
    "choices": 5,
    "color": "#92bff2",
    "lesson": "/mission/mission-5/index.html"
  },
  {
    "title": "Health & help",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "hospital",
    "ids": [
      "stomach",
      "head",
      "hurts",
      "dizzy",
      "helpword",
      "hospital"
    ],
    "rounds": [
      "stomach",
      "head",
      "hurts",
      "dizzy",
      "helpword",
      "hospital"
    ],
    "choices": 5,
    "color": "#f4ce79",
    "lesson": "/mission/mission-6/index.html"
  },
  {
    "title": "Places & travel",
    "subtitle": "Recognize each word twice to unlock the next day.",
    "icon": "seoul",
    "ids": [
      "seoul",
      "busan",
      "jeju",
      "gyeongju",
      "where",
      "go",
      "daegu"
    ],
    "rounds": [
      "seoul",
      "busan",
      "jeju",
      "gyeongju",
      "where",
      "go",
      "daegu"
    ],
    "choices": 5,
    "color": "#8be0ec",
    "lesson": "/mission/mission-7/index.html"
  }
];
export const targetPool = stage => stages[stage].ids;
export const shopItems = [
  {id:'silver',name:'Starlight jet',kind:'ship',price:0,level:1,color:'#b5cadf'},
  {id:'aurora',name:'Aurora jet',kind:'ship',price:80,level:2,color:'#6ce5c4'},
  {id:'solar',name:'Solar jet',kind:'ship',price:160,level:3,color:'#ffc16a'},
  {id:'comet',name:'Comet engines',kind:'trail',price:60,level:1,color:'#75e7ff'},
  {id:'violet',name:'Nebula engines',kind:'trail',price:100,level:2,color:'#d599ff'},
  {id:'buddy',name:'Robot copilot',kind:'buddy',price:140,level:3,color:'#a3eadb'},
];
const baseDirections = {
  welcome:'Welcome, space pilot! Tap the big play triangle. Listen to Korean, find pictures, and fly your jet!',
  discover:'First, meet your new sounds. Listen and look at the picture. You do not need to read.',
  next:'Tap the arrow when you are ready.',
  flight:'Listen to the Korean sound. Aim at its picture. Tap the picture to fire your jet! On a keyboard, use the arrow keys and space.',
  listen:'Listen. Which picture matches?',
  hit:'You found it!',
  wrong:'Good try! Listen again. Try another picture.',
  hint:'Here is a little help. Look for the glowing picture.',
  together:'Let us say it together.',
  turn:'Now your turn! Say it out loud. Tap the check mark when you are ready. Or tap the speaker to hear it again.',
  spoken:'Thanks for practicing! Five more coins for your adventure.',
  reward:'Mission complete! You earned thirty bonus coins. Tap the arrow for your next mission, or the little bag to visit the space shop.',
  level:'Level up! Your pilot badge is growing!',
  shop:'Welcome to your space shop. Your coins come from playing. Tap an item to see it and hear about it. Tap the coin button to buy it, or the check mark to use it.',
  equipped:'Ready for takeoff! Your space item is equipped.',
  bought:'It is yours! Your new space item is ready to fly.',
  needCoins:'Keep exploring to collect more coins for this item.',
  needLevel:'This item needs a higher pilot level. Keep listening and practicing!',
  paused:'Your jet is parked. Tap the play triangle to keep going, or the house to go home.',
  practice:'Choose a picture planet to practice its sounds. Take as much time as you like.',
  help:'Listen to Korean. Aim at the matching picture and tap to shoot. You can also use the arrow keys and space. After a hit, listen to the meaning and say it out loud. Collect coins for your space shop!',
};
export const directions=Object.fromEntries(Object.entries(baseDirections).map(([id,text])=>[id,text.replaceAll('Korean',course.name)]));
export const audioEntries = [
  ...Object.values(items).map(item=>({id:item.id,text:item.ko,language:course.id})),
  ...Object.values(items).map(item=>({id:'meaning-'+item.id,text:item.meaning,language:'en'})),
  ...Object.entries(directions).map(([id,text])=>({id,text,language:'en'})),
  ...shopItems.map(item=>({id:'shop-'+item.id,text:item.name+'. '+(item.price?item.price+' coins. Pilot level '+item.level+'.':'Your free starter jet.'),language:'en'})),
];
export function shuffle(values, random=Math.random) {
  const result=[...values];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
export function choicesFor(id,pool,count=2) {
  // Each choice has a distinct picture.
  const seen=new Set([items[id].icon]);
  const distractors=shuffle(pool).filter(other=>{
    if(!items[other]||seen.has(items[other].icon))return false;
    seen.add(items[other].icon);return true;
  });
  return shuffle([id,...distractors.slice(0,count-1)]);
}
export const starsFor=(correct,total)=>total&&correct/total>=.9?3:total&&correct/total>=.7?2:1;
export function hitReward(streak,firstTry) {
  const nextStreak=firstTry?streak+1:0;
  const bonus=nextStreak>0&&nextStreak%3===0;
  return {streak:nextStreak,points:100+(bonus?50:0),coins:10+(bonus?5:0),xp:20};
}


