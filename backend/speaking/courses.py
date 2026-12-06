"""Server-owned language selection and lesson limits."""
import json
from pathlib import Path

MANDARIN_LESSONS = {lesson['day']: lesson for lesson in json.loads(Path(__file__).with_name('mandarin-lessons.json').read_text())}

def valid_language(language):
    return isinstance(language, str) and language in ('ko', 'zh')

def valid_listening_day(language, day):
    return type(day) is int and 1 <= day <= (1 if language == 'zh' else 7)

def prefix(language, category):
    return ('' if language == 'ko' else 'course#zh#') + category + '#'

def recognition_limit(language, day):
    return 14 if language == 'zh' else (14, 14, 14, 20, 14, 12, 14)[day - 1]
