# Mandarin Day 1 for English speakers

This entry reuses the Flight Academy engine. It offers seven Mandarin vocabulary sounds, picture matching, complete introduction examples, simplified characters and tone-marked pinyin. There is one available day, not a translated seven-day course.

## Lesson

- 你好 — nǐ hǎo — hello
- 我 — wǒ — I/me
- 名字 — míngzi — name
- 美国 — Měiguó — United States
- 中国 — Zhōngguó — China
- 叫 — jiào — to be called (in a name introduction)
- 来自 — láizì — to come from

Original practice examples: 你好！ / 我叫安娜。 / 你叫什么名字？ / 我来自美国。

The tone note distinguishes written nǐ hǎo from the natural rising first syllable in connected speech. 名字 uses neutral-tone zi. Lesson vocabulary is a focus list; the AI is explicitly permitted to add grammar needed for complete sentences. It must guide in English and must not claim a reliable objective tone score.

## Listening audio

Forty-five bundled MP3s provide Mandarin vocabulary/examples and English cues, meanings and shop narration. They were synthesized with zh-CN-XiaoxiaoNeural and en-US-JennyNeural using edge-tts; no speech API credentials are needed by the browser. They are synthesized voices, not human recordings. Regeneration source is `../korean-word-blaster/scripts/mandarin-audio.json` and the adjacent `generate-mandarin-audio.py` script (requires edge-tts). Browser speech synthesis is a recovery fallback if a bundled clip is missing, with a clear error if no Mandarin voice is installed. Do not require learners to install a voice for normal bundled playback.

Native-speaker review of the complete spoken lesson and AI responses remains necessary before treating this as a fully reviewed teaching product. Automated tests check configuration, separation and file presence, not live model pronunciation quality.

## Language and progress separation

The entry path selects Mandarin; Korean remains the default for existing URLs. Local Mandarin coins, mastery and settings use `mandarin-word-blaster:v3`, never Korean's legacy storage keys. Authenticated requests include `language: zh`. The backend binds language to each server-issued session. Mandarin summary and activity keys use a `course#zh#` prefix in the existing account partition; Korean keys and requests without a language remain compatible. This separates both courses within the same learner account, including CSV/activity reports. The five daily voice connection attempts remain shared across courses.

## Deployment

1. Deploy the updated `backend/speaking` through the existing SAM stack. The ZIP must include `courses.py` and `mandarin-lessons.json` alongside `lambda_function.py`, `tracking.py` and the existing Korean lessons. Run `sam build` then `sam deploy --stack-name starwords-speaking-demo-v2 --region us-east-1` with the saved configuration.
2. Deploy frontend main using Deploy Frontend PROD. The updated DEV/PROD workflows copy both compiled game entry pages and all bundled assets. Do not deploy the raw Mandarin HTML alone; it references the shared source engine.
3. Choose Korean or Mandarin Chinese from the main site’s Learn menu, then select Start Mission. Check local progress is separate, complete listening, then start an opted-in Mandarin AI conversation while signed in. Confirm English guidance, correct Mandarin and tone modelling, and a Mandarin-only report. Repeat with a second account to verify isolation.

No new table, secret, IAM permission, route or Cognito app is required. Never deploy the Mandarin frontend against the old backend: it does not understand language selection.

## Content checks

Basic introduction patterns were cross-checked against AllSet Learning's introductory lesson (https://www.youtube.com/watch?v=nYqJS-Cow0o). The 你好 tone-change explanation was cross-checked against ChineseClass101's original teaching material (https://www.chineseclass101.com/lesson/listen-learn-speak-audio-can-do-chinese-6-how-to-use-basic-greetings?lp=296). The examples and lesson copy here are short original exercises, not a reproduction of either course.
