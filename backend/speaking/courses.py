"""Server-owned language selection and lesson limits."""
import json
from pathlib import Path

MANDARIN_LESSONS = {lesson['day']: lesson for lesson in json.loads(Path(__file__).with_name('mandarin-lessons.json').read_text())}

SPANISH_LESSONS = {lesson['day']: lesson for lesson in json.loads(Path(__file__).with_name('spanish-lessons.json').read_text())}

FRENCH_LESSONS = {lesson['day']: lesson for lesson in json.loads(Path(__file__).with_name('french-lessons.json').read_text())}

JAPANESE_LESSONS = {lesson['day']: lesson for lesson in json.loads(Path(__file__).with_name('japanese-lessons.json').read_text())}

def valid_language(language):
    return isinstance(language, str) and language in ('ko', 'zh', 'es', 'fr', 'ja')

def valid_listening_day(language, day):
    return type(day) is int and 1 <= day <= (7 if language == 'ko' else 1)

def prefix(language, category):
    return ('' if language == 'ko' else 'course#' + language + '#') + category + '#'

def recognition_limit(language, day):
    return 14 if language != 'ko' else (14, 14, 14, 20, 14, 12, 14)[day - 1]


