"""Regenerate bundled synthesized listening audio. Requires pip install edge-tts.
Run from any directory; no credentials or runtime speech API are needed.
"""
import asyncio
import json
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent

async def main():
    entries = json.loads((ROOT / 'scripts/mandarin-audio.json').read_text())
    semaphore = asyncio.Semaphore(3)
    async def generate(entry):
        target = ROOT / 'assets/audio' / ('zh' if entry['language'] == 'zh' else 'zh-en') / (entry['id'] + '.mp3')
        target.parent.mkdir(parents=True, exist_ok=True)
        if target.exists() and target.stat().st_size > 0:
            return
        async with semaphore:
            voice = 'zh-CN-XiaoxiaoNeural' if entry['language'] == 'zh' else 'en-US-JennyNeural'
            await asyncio.wait_for(edge_tts.Communicate(entry['text'], voice, rate='-15%' if entry['language'] == 'zh' else '+0%').save(str(target)), timeout=60)
            print('Generated', target.name, flush=True)
    await asyncio.gather(*(generate(entry) for entry in entries))

if __name__ == '__main__':
    asyncio.run(main())
