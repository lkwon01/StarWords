const translations = {
  en: {
    languageLabel: "Website language",
    learningLanguageLabel: "Learn",
    courseKorean: "Korean",
    courseMandarin: "Mandarin Chinese",
    courseSpanish: "Spanish",
    courseFrench: "French",
    courseJapanese: "Japanese",
    signIn: "Sign in",
    signOut: "Sign Out",
    
    footerDescription:
      "Learn Korean, Mandarin, Spanish, French, and Japanese through listening games, guided speaking, and practical missions.",
  



    searchPlaceholder: "Search lessons, topics, or missions...",

    backstoryTitle: "📜 Backstory",

    backstory1:
      "A long time ago, in a galaxy filled with silenced voices, the ancient language of Hangul was nearly forgotten across the stars. A powerful Empire known as The Grammar Order suppressed free speech and erased cultural knowledge.",

    backstory2:
      "But a small group of rebels discovered ancient scrolls containing the secrets of Hangul. You are one of them — a young Padawan of language, chosen by the Hangul Force.",

    missionText:
      "Your mission: restore language, defeat confusion, and bring clarity to the galaxy… one Hangul word at a time.",

    startMission: "Start Mission",
    homeSpeakingNote: "Sign in for speaking practice with STAR, your AI tutor.",

    learnTitle: "LEARN",
    koreanRoadmap: "Korean Learning Roadmap",
    gamesTitle: "Games",
    vocabularyTitle: "Vocabulary",
    vocabularyPractice: "Vocabulary Practice",
    questTitle: "Quest",
    wordCandies: "Word Candies",
    seoulQuest: "Seoul Quest · Beginner Adventure",
    starFlight: "Star Flight · Flying Game",
    shadowArena: "Shadow Arena · Fighting Game",
    sevenDayCourse: "7-Day Korean Course",
    vocabApp: "Vocab App",
    youtubeLessons: "YouTube Lessons",
    foodDining: "Food & Dining",
    healthHelp: "Health & Help",

    companyTitle: "COMPANY",
    aboutStarWords: "About Star Words",
    contact: "Contact",
    support: "Support · Ask Star Words",

    legalTitle: "LEGAL",
    privacy: "Privacy",
    terms: "Terms",

    supportTitle: "Ask Star Words",
    supportOnline: "AI assistant · Online",
    supportGreeting:
      "안녕하세요! I’m STAR. How can I help with your Korean mission?",
    supportPlaceholder: "Ask a question...",
    close: "Close",
    supportLauncher: "Ask Star Words",

  },

  ko: {
    languageLabel: "웹사이트 표시 언어",
    learningLanguageLabel: "학습 언어",
    courseKorean: "한국어",
    courseMandarin: "중국어 (표준중국어)",
    courseSpanish: "스페인어",
    courseFrench: "프랑스어",
    courseJapanese: "일본어",
    signIn: "로그인",
    signOut: "로그아웃",

    footerDescription:
      "듣기 게임과 말하기 연습, 실용적인 미션으로 한국어, 중국어, 스페인어, 프랑스어, 일본어를 배워보세요.",


    
    searchPlaceholder: "레슨, 주제 또는 미션 검색...",

    backstoryTitle: "📜 이야기의 시작",

    backstory1:
      "아주 오래전, 침묵된 목소리로 가득한 은하계에서 한글이라는 고대 언어는 점차 잊혀지고 있었습니다. 문법의 질서라는 강력한 제국이 자유로운 표현을 억압하고 문화 지식을 지워버렸습니다.",

    backstory2:
      "그러던 중 작은 반란군이 한글의 비밀이 담긴 고대 문서를 발견했습니다. 당신은 한글 포스의 선택을 받은 언어의 파다완, 그중 한 명입니다.",

    missionText:
      "당신의 미션은 언어를 되찾고, 혼란을 물리치며, 한글 한 단어씩 은하계에 다시 빛을 가져오는 것입니다.",

    startMission: "미션 시작",
    homeSpeakingNote: "AI 튜터 STAR와 말하기를 연습하려면 로그인하세요.",

    learnTitle: "배우기",
    koreanRoadmap: "한국어 학습 로드맵",
    gamesTitle: "게임",
    vocabularyTitle: "어휘",
    vocabularyPractice: "어휘 연습",
    questTitle: "퀘스트",
    wordCandies: "단어 캔디",
    seoulQuest: "서울 퀘스트 · 초급 모험",
    starFlight: "스타 플라이트 · 비행 게임",
    shadowArena: "섀도 아레나 · 대전 게임",
    sevenDayCourse: "7일 한국어 과정",
    vocabApp: "어휘 앱",
    youtubeLessons: "유튜브 강의",
    foodDining: "음식과 식사",
    healthHelp: "건강과 도움",

    companyTitle: "회사",
    aboutStarWords: "Star Words 소개",
    contact: "문의하기",
    support: "고객 지원 · STAR에게 질문하기",

    legalTitle: "법적 정보",
    privacy: "개인정보 처리방침",
    terms: "이용약관",

    supportTitle: "STAR에게 물어보세요",
    supportOnline: "AI 도우미 · 온라인",
    supportGreeting:
      "안녕하세요! 저는 STAR입니다. 한국어 학습을 어떻게 도와드릴까요?",
    supportPlaceholder: "질문을 입력하세요...",
    close: "닫기",
    supportLauncher: "STAR에게 물어보기",
  }
};


function setLanguage(lang) {
  const selected = translations[lang] ? lang : "en";

  document.documentElement.lang = selected;

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;

    if (translations[selected][key]) {
      const isStory = ["backstory1", "backstory2", "missionText"].includes(key);
      const learningLanguage = document.getElementById("learning-language-select")?.value || "ko";
      const courseNames = {zh:["Chinese","중국어"],es:["Spanish","스페인어"],fr:["French","프랑스어"],ja:["Japanese","일본어"]};
      const text = translations[selected][key];
      element.textContent = isStory && courseNames[learningLanguage]
        ? text.replaceAll("Hangul", courseNames[learningLanguage][0]).replaceAll("한글", courseNames[learningLanguage][1])
        : text;
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    const key = element.dataset.i18nPlaceholder;

    if (translations[selected][key]) {
      element.placeholder = translations[selected][key];
    }
  });

  const learningCourse = document.getElementById("learning-language-select")?.value || "ko";
  const mandarinCourse = learningCourse === "zh";
  document.querySelectorAll("[data-korean-only]").forEach((element) => {
    element.hidden = learningCourse !== "ko";
  });
  const youtubeLessons = document.getElementById("footer-youtube-lessons");
  if (youtubeLessons) {
    youtubeLessons.hidden = learningCourse === "fr" || learningCourse === "ja";
    youtubeLessons.href = learningCourse === "es"
      ? "https://www.youtube.com/playlist?list=PLGa8L68AG9wQ"
      : mandarinCourse
      ? "https://www.youtube.com/playlist?list=PLc058msDGvDE"
      : "https://www.youtube.com/playlist?list=PLz6aiCfrzdgeMVR4792kSTt0zG0U7vkG0";
  }

  const languageSelect = document.getElementById("language-select");

  if (languageSelect) {
    languageSelect.value = selected;
  }

  localStorage.setItem("starwords-language", selected);
}


document.addEventListener("DOMContentLoaded", () => {
  const languageSelect = document.getElementById("language-select");

  const savedLanguage =
    localStorage.getItem("starwords-language") || "en";

  setLanguage(savedLanguage);

  if (languageSelect) {
    languageSelect.addEventListener("change", (event) => {
      setLanguage(event.target.value);
    });
  }
});

// Re-render the selected course story without changing the site's display language.
document.addEventListener("starwords:coursechange", () => {
  setLanguage(document.documentElement.lang || "en");
});


