"""Builds the video's subtitle and voiceover files from docs/video/storyboard.json.

Writes to docs/video/:
  subtitles-zh.srt, subtitles-en.srt, subtitles-bilingual.srt (Chinese line above English)
  voiceover-zh.txt  (one scene per paragraph, for text-to-speech)

Each scene's lines are spread over its time range in proportion to their Chinese length.
After recording the voice, nudge the cues to it in the editor.
"""
import json

SB = json.load(open("docs/video/storyboard.json", encoding="utf-8"))


def secs(mmss):
    m, s = mmss.split(":")
    return int(m) * 60 + int(s)


def ts(t):
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


cues = []
for sc in SB["scenes"]:
    start, end = secs(sc["start"]), secs(sc["end"])
    total = sum(len(zh) for zh, _ in sc["lines"])
    t = start + 0.3
    span = end - start - 0.6
    for zh, en in sc["lines"]:
        d = span * len(zh) / total
        cues.append((t, t + d - 0.05, zh, en))
        t += d

for name, pick in (("zh", lambda c: c[2]), ("en", lambda c: c[3]), ("bilingual", lambda c: f"{c[2]}\n{c[3]}")):
    body = "\n".join(f"{i}\n{ts(a)} --> {ts(b)}\n{pick((a, b, zh, en))}\n" for i, (a, b, zh, en) in enumerate(cues, 1))
    open(f"docs/video/subtitles-{name}.srt", "w", encoding="utf-8").write(body)

with open("docs/video/voiceover-zh.txt", "w", encoding="utf-8") as f:
    for sc in SB["scenes"]:
        f.write(f"【第{sc['id']}场 {sc['name']} {sc['start']}–{sc['end']}】\n{''.join(zh for zh, _ in sc['lines'])}\n\n")

for sc in SB["scenes"]:
    n = sum(len(zh) for zh, _ in sc["lines"])
    sec = secs(sc["end"]) - secs(sc["start"])
    print(f"scene {sc['id']}: {n} chars in {sec}s = {n / sec:.1f} chars/s")
print(len(cues), "cues")
