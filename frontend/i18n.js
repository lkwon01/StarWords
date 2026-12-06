const translations = {
  en: {
    languageLabel: "Website language",
    learningLanguageLabel: "Learn",
    courseKorean: "Korean",
    courseMandarin: "Mandarin Chinese",
    koreanCourseSummary: "Korean · Seven days of listening games and guided speaking.",
    mandarinCourseSummary: "Mandarin Chinese · Day 1: greetings, names, and introductions. Taught in English.",
    signIn: "Sign in",
    signOut: "Sign Out",
    
    footerDescription:
      "Learn Korean and Mandarin through listening games, guided speaking, and practical missions.",
  



    searchPlaceholder: "Search lessons, topics, or missions...",

    backstoryTitle: "📜 Backstory",

    backstory1:
      "Across the stars, forgotten words are waiting to be heard again.",

    backstory2:
      "Join the Star Words flight academy: listen, practice, and bring new voices to the galaxy.",

    missionText:
      "Choose a language, launch a mission, and build confidence one phrase at a time.",

    startMission: "Start Mission",

    learnTitle: "LEARN",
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
    koreanCourseSummary: "한국어 · 7일간의 듣기 게임과 말하기 연습",
    mandarinCourseSummary: "중국어 · 1일차: 인사와 자기소개. 영어로 배우는 과정입니다.",
    signIn: "로그인",
    signOut: "로그아웃",

    footerDescription:
      "듣기 게임과 말하기 연습, 실용적인 미션으로 한국어와 중국어를 배워보세요.",


    
    searchPlaceholder: "레슨, 주제 또는 미션 검색...",

    backstoryTitle: "📜 이야기의 시작",

    backstory1:
      "별들 사이에서 잊힌 단어들이 다시 들려오기를 기다리고 있습니다.",

    backstory2:
      "Star Words 비행 아카데미에서 듣고 연습하며 은하계에 새로운 목소리를 더해보세요.",

    missionText:
      "학습할 언어를 선택하고 미션을 시작하세요. 한 문장씩 연습하며 자신감을 키워보세요.",

    startMission: "미션 시작",

    learnTitle: "배우기",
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
      element.textContent = translations[selected][key];
    }
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    const key = element.dataset.i18nPlaceholder;

    if (translations[selected][key]) {
      element.placeholder = translations[selected][key];
    }
  });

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
