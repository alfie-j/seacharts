# Sea Chart demo video: production plan

An AI-animated product video, about **2 minutes 55 seconds**, with a **Chinese voiceover** and **bilingual subtitles** (Chinese above English). It mixes three kinds of footage:

| Kind | What | Made by |
|---|---|---|
| **AI animation** | The story: 莉莉 the sales rep, the paper boat, the reefs, 刘看山 with the chart | You, with an AI video tool, from the prompts below |
| **App clips** | The real product, recorded in Chinese at 1080p with a visible cursor | Done: `app-clips/A` to `H` |
| **Motion graphics** | Callouts, the evidence chart, the end card | You, in the editor, from the exact text below |

Rule of thumb: **the story is animated, the product is real.** Never generate the app's screens or Zhihu pages with AI; always cut to the real clips.

## Files in this pack

| File | Use |
|---|---|
| `voiceover-zh.txt` | Chinese voiceover, one paragraph per scene: paste into the TTS tool |
| `subtitles-bilingual.srt` | Chinese + English subtitles (recommended) |
| `subtitles-zh.srt`, `subtitles-en.srt` | Single-language versions |
| `storyboard.json` | Source of all lines and timings |
| `app-clips/A-chart-the-deal.mp4` (74s; starts on the landing page, trim hard) | Scene 4 |
| `app-clips/B-the-proof.mp4` (35s) | Scene 5 |
| `app-clips/C-what-to-send.mp4` (19s) | Scene 6 |
| `app-clips/D-rehearse.mp4` (19s) | Scene 7 |
| `app-clips/E-backtest.mp4` (12s) | Scene 8 background |
| `app-clips/F-case-base.mp4` (9s) | Scene 3 insert |
| `app-clips/G-voyage.mp4` (28s) | Scene 6 opener: the ship sails the terms as written and runs aground at 出运, then sails with the countermeasures and makes port |
| `app-clips/H-landing.mp4` (11s) | Scene 1 or 9: the landing page, a ship steering round three reefs |
| `reference/kanshan-front.png`, `kanshan-side.png` | 刘看山 references for the AI tool |
| `reference/app-chart-zh.png` | The real chart, for the animated chart's look and the match cut |
| `reference/app-desk-zh.png` | Full screen still of the deal desk |
| `kanshan-official/` | Official 刘看山 pack: 三视图 and animated GIFs (transparent); `*-alpha.webm` are larger, smoother transparent versions of three of them. If your editor does not keep the WebM transparency, use the GIF |

All clips are 1920×1080, 30 fps, H.264.

## Order of work (about 5 to 6 hours)

1. **Voice first (30 min).** Generate the voiceover scene by scene from `voiceover-zh.txt`. Lay it on the timeline. The scene lengths now come from the voice, not from this plan.
2. **莉莉 character sheet (20 min).** Generate one reference image (prompt below). Use it for every shot with her in it.
3. **AI shots (3 hours).** 14 shots of 5 to 6 seconds each. Generate 2 or 3 takes of each and keep the best. Start with the shots that carry the story: 1B, 2B, 3A, 3B, 5B1, 9A.
4. **Cut (1 hour).** App clips in, trim them to the voice, add the callouts and zooms.
5. **Graphics, music, subtitles (45 min).** Scene 8 chart, end card, music bed, sound effects, subtitles.
6. **Check and export (20 min).** Run the checklist at the end, export, upload.

The submission window closes **7 December at 10:00**. Leave an hour for upload and processing.

## Style bible

**Look.** Soft 3D clay and vinyl-toy miniatures, the same family as 刘看山: matte materials, rounded forms, gentle tilt-shift depth of field, cinematic but calm. It is a sea chart come to life, not a cartoon.

**Palette.** These are the app's own colours, so the animation and the real product feel like one piece:

| Role | Colour |
|---|---|
| Night sea, ink | `#1b2a36` |
| Chart paper, land | `#efe3b4` (land), `#fbfcfa` (paper) |
| Shallow water | `#d9ebf3`, `#b9d9e8` |
| Danger, reefs, highlights | magenta `#a8266f` |
| Safe passage | green `#3f7a4b` |

**Light.** Scenes 1 to 3 at night (navy, warm lamp and lantern light); scenes 6 to 9 move toward dawn and gold. The mood goes from hidden danger to safe passage.

**Camera.** Slow pushes, tilts and pans. No fast cuts, no shaky cam. Leave the lower 20% of the frame clear for subtitles.

**Text.** AI tools garble text, so put no readable text in any AI shot. Every real word on screen comes from the app clips or the editor.

### Characters

**莉莉 (Lily)**, the sales rep. Make one reference image first, then use it as the subject or character reference in every shot with her:

> Character sheet, front view and three-quarter view, of a young Chinese woman in her mid-20s, export sales rep at a small electronics factory, short black bob haircut, round thin-rimmed glasses, navy cardigan over a white shirt, blue staff lanyard, friendly and earnest expression, soft 3D clay animation style, matte vinyl-toy materials, rounded proportions, plain light grey background, even studio lighting, no text

中文提示词（即梦、可灵等国产工具）：

> 角色设定图，正面与四分之三侧面，二十多岁的中国年轻女性，小型电子厂的外贸业务员，黑色齐耳短发，细框圆眼镜，白衬衫外搭藏青色开衫，蓝色工牌挂绳，表情友善认真，柔和的 3D 黏土动画风格，哑光软胶玩具质感，圆润比例，浅灰色纯色背景，均匀棚拍光，无文字

**刘看山 (Liu Kanshan)**, Zhihu's mascot, as the guide who brings the sea chart. Use `reference/kanshan-front.png` (and `kanshan-side.png` for profile shots) as the subject reference. Rules:
- Keep his design exactly: white rounded body, pointed ears, large glossy black nose, small black dot eyes, thin black arms and legs, small white tail. Add nothing: no clothes, hats or text.
- Discard any take where his face or proportions drift. The official animations in `kanshan-official/` are always safe to use instead.
- He is only ever helpful and friendly, never in danger or comic distress.
- The official pack may be used during the competition only. Do not reuse the video commercially afterwards.

## Shot list

Times are from this plan; after recording the voice, follow the voice. "AI" shots are 5 or 6 seconds; generate at 16:9, 1080p if offered.

### Scene 1: 开场 Hook (0:00 to 0:17)

**VO:** 深夜十一点，深圳一家音箱工厂的业务员莉莉收到一封迪拜来的询盘：五千台蓝牙音箱，价格不还，今天就要确认。她以为接到了大单，可在老外贸眼里，这封邮件里藏着好几块暗礁。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 1A | 0:00–0:05 | AI | Shenzhen at night, factory office beside the port |
| 1B | 0:05–0:11 | AI, 莉莉 ref | 莉莉 at her desk, the email arrives, she lights up |
| 1C | 0:11–0:17 | App still + graphics | The real email, four phrases underlined in magenta |

**1A prompt:**
> Miniature clay diorama of Shenzhen at night, a small factory office building beside a container port, stacks of colourful shipping containers, gantry cranes with tiny warm lights, distant skyscrapers glowing, deep navy sky, soft tilt-shift depth of field, matte clay and vinyl-toy materials, slow cinematic push-in toward one lit office window, no text

**1B prompt** (with 莉莉 reference):
> The young woman from the reference image sits at a cluttered office desk at night next to stacked cardboard boxes of Bluetooth speakers, her laptop screen lights her face, she leans in to read, eyes widen, then a delighted smile, warm desk lamp, navy night outside the window, soft 3D clay animation style, shallow depth of field, gentle dolly-in, laptop screen not readable, no text

**1C edit:** use `reference/app-desk-zh.png` or the first seconds of clip A, cropped to the email. Slow zoom (Ken Burns). Animate magenta underlines under: "balance against copy of B/L", "Our own forwarder", "partner company in Hong Kong", "telex release". Small caption bottom-left for the whole shot: **示例交易为团队编写 · Sample deal written by the team**. SFX: a soft email chime at 0:05; a low tone when the underlines appear.

### Scene 2: 问题 The problem (0:17 to 0:37)

**VO:** 中小外贸企业不缺翻译，也不缺模板，缺的是经验。那些让人血本无归的坑，比如无单放货、第三方付款、客户指定货代，很少写进教科书。但成千上万的外贸人，早已在知乎上把自己踩过的坑，一步步写了下来。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 2A | 0:17–0:23 | AI | The email folds into a paper boat and sails onto a dark sea |
| 2B | 0:23–0:30 | AI | Underwater: the boat above, magenta-glowing reefs below |
| 2C | 0:30–0:37 | AI | Wrecks in the fog; lanterns rise from them like written stories |

**2A prompt:**
> A glowing sheet of paper lifts off a laptop on a night desk and folds itself into a small paper boat, the desk surface turns into a calm dark navy sea and the paper boat slides onto the water and drifts away, magical realism, paper and clay materials, cream paper against navy water, smooth continuous camera move, no text

**2B prompt:**
> Underwater view looking up at a small paper boat on a dark navy sea surface at night, below it jagged dark rocks with a faint magenta glow rising from the deep, drifting particles, slow upward tilt from the reefs to the boat, ominous but beautiful, soft 3D clay diorama style, no text

**2C prompt:**
> Foggy night sea with several small wrecked clay cargo ships stuck on rocks, from each wreck a small warm paper lantern rises into the sky, dozens of lanterns drifting upward, the mood turns from loss to hope, soft volumetric light, slow pan to the right, no text

**Edit:** time the three hazards in the VO (无单放货 / 第三方付款 / 客户指定货代) to 2B; the lanterns in 2C arrive on "知乎上". SFX: paper folding, waves, a distant foghorn under 2C.

### Scene 3: 刘看山登场 The guide (0:37 to 0:51)

**VO:** 海图把这些知乎上的真实经历整理成先例库。出海之前，先替你把航线看一遍：哪里有暗礁、哪里要小心，一眼就能看明白。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 3A | 0:37–0:43 | AI, 刘看山 ref | 刘看山 under a lighthouse holding a lantern; the lanterns gather to him |
| 3A+ | 0:41–0:43 | App clip F | Optional: 2 seconds of the real case base, framed like a page in the lantern light |
| 3B | 0:43–0:51 | AI, 刘看山 ref | He unrolls a sea chart; push in; match cut to the real chart |

**3A prompt** (with `kanshan-front.png`):
> The character from the reference image, a white rounded vinyl figure with pointed ears, a large glossy black nose, small black dot eyes and thin black arms and legs, stands on a rocky point beneath a lighthouse at night holding up a glowing lantern, floating paper lanterns gather around him, the lighthouse beam sweeps across the sea, he turns toward the camera, matte white material, soft 3D render, keep the character design exactly as in the reference, no text

**3B prompt** (with `kanshan-front.png`; if your tool takes an end frame, use `reference/app-chart-zh.png` as the end frame):
> The same white character unrolls a large cream-coloured nautical chart on a wooden table lit by a lantern, on the chart a dashed route line with small dots runs from a sandy coastline on the left to another on the right, pale blue circles with dotted magenta rings appear along the route one by one, the camera tilts down and pushes into the chart until it fills the frame, warm light, no text

**Edit:** match cut, or a 12-frame cross-dissolve, from the end of 3B to `app-chart-zh.png`, then straight into clip A. SFX: the paper unrolling; a soft chime as each circle appears.

### Scene 4: 绘制海图 Chart the deal (0:51 to 1:15)

**VO:** 把客户的邮件、聊天记录或形式发票粘贴进来，点一下“绘制本单海图”。从询盘到收款，整条航线一目了然。小船停在“条款”这一站：现在改，成本最低。每个圆圈代表一块暗礁，标在损失会发生的位置。下面写着，有几篇知乎帖子作证。

**Picture:** clip **A** (74s raw; trim to the voice). The clip opens on the landing page (optional 2s), then: choose the Dubai sample → glide over the email → click 绘制本单海图 → the chart appears → the cursor runs along the route from 询盘 to 收款 → rests on the ship at 条款 → visits four reefs.

**Edit:**
- Frame the clip at about 92% on a `#efe3b4` background with a soft shadow, or full screen. Choose one and keep it for all app clips.
- Callouts (editor text, magenta `#a8266f`): a ring on the 绘制本单海图 button at the click; a label **询盘 → 收款** while the cursor runs along the route; a ring around the ship with **当前位置：条款**; a pulse on "6 篇帖子" under 无单放货.
- Optional: 刘看山's official 电脑 animation (`kanshan-电脑-alpha.webm`, or the 电脑 GIF), small in the bottom-right corner, as if he is working alongside.
- SFX: soft UI clicks on the clicks.

### Scene 5: 证据 The proof (1:15 to 1:51)

**VO:** 点开“无单放货”。左边高亮的，是客户邮件里触发预警的那几句话：尾款见提单副本、客户指定货代、货一到港就要电放。右边是别人的真实经历：货代私下安排了电放，价值约四十七万元的三个柜子，在没有正本提单的情况下被提走，工厂只能打官司。每个先例都写明了损失、教训和应对办法，并附上知乎原帖链接。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 5A | 1:15–1:29 | Clip B, first part | Click 无单放货; the cursor visits each highlighted sentence |
| 5B1 | 1:29–1:34 | AI | Night port in fog: three containers lifted away |
| 5B2 | 1:34–1:39 | AI | Morning: the factory owner at the empty dock |
| 5C | 1:39–1:51 | Clip B, second part | The precedent card: loss, lesson, 在知乎阅读, the excerpt opens |

**5B1 prompt:**
> Night container port in thick fog, a gantry crane lifts three shipping containers one by one onto a waiting truck, the truck drives away into the fog with its tail lights fading, tense quiet mood, navy and amber light, soft 3D clay diorama style, no logos, no text

**5B2 prompt:**
> Early morning at the same empty dock, wet ground with puddles, a small clay figure of a middle-aged factory owner in a work jacket hurries in holding a folder of papers, stops and stares at the empty space where the containers stood, wide shot, quiet and sad, soft 3D clay diorama style, no text

**Edit:** zoom to about 130% on the left highlights during 5A. Caption over 5B1 and 5B2: **动画示意 · 案例来自知乎帖子 · Illustration of a case from a Zhihu post**. In 5C, ring "约 $65,000 损失" and "在知乎阅读". SFX: crane clank and truck engine under 5B1; rain drips under 5B2.

### Scene 6: 怎么回复 What to send (1:51 to 2:08)

**VO:** 知道了风险，还得知道怎么开口。海图列出针对每块暗礁的条款，再用客户的语言起草回复，把保护措施写成正常商务条款，生意照样谈得和气。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 6A0 | 1:51–1:57 | Clip G (cut to the two sails, ~3s each) | 按现有条款出航: the ship veers into the reef and tilts; 按应对条款出航: green route, glow at port |
| 6A | 1:57–2:03 | Clip C | The 怎么回复 tab: the terms, then 起草回复 and the English draft |
| 6B | 2:03–2:08 | AI, 莉莉 ref | 莉莉 sends the reply; outside, the paper boat steers around a reef |

**6B prompt** (with 莉莉 reference):
> The young woman from the reference image types confidently on her laptop and presses enter with a small satisfied nod, through the window behind her a miniature night sea where a small paper boat turns smoothly around a magenta-glowing reef, the first hint of dawn on the horizon, soft 3D clay animation style, no text

**Edit:** in 6A, ring "尾款发货前收齐" in the list, then let the draft scroll; ring "the balance is payable before loading" in the reply.

### Scene 7: 谈判演练 Rehearse (2:08 to 2:20)

**VO:** 发出去之前，还能先练一练：看看先例里的客户会怎么反驳，你又该怎么守住底线，还有船长点评。

**Picture:** clip **D** (14s): the 谈判演练 tab, "尾款需要在装船前付清。" typed and sent, then the drill with the buyer's pushback (客户), the captain's note (船长) and the line to hold (守住这句).

**Edit:** zoom on the first 客户 / 船长 / 守住这句 block. Small caption: **公开演示版为脚本演练；完整版由模型实时扮演客户 · Scripted drill in the public demo; live in the full version**.

### Scene 8: 效果验证 Evidence (2:20 to 2:43)

**VO:** 我们用知乎以外网站上的真实故事做了测试，每篇都截在损失结果揭晓之前。通用大模型本身就能发现大部分风险；结合知乎先例后，海图在二十四篇中找出了二十二篇的暗礁，而在模型判断正确的风险中，约九成都有知乎帖子作证。

**Picture:** clip **E** (the real backtest page), blurred and darkened to 40%, under three motion-graphic cards. Use exactly this text:

1. **2:20–2:27**
   - 测试：24 篇知乎以外网站的真实外贸故事，每篇截在损失揭晓之前
   - Test: 24 real trade stories from sites other than Zhihu, each cut before the loss
2. **2:27–2:36** Two bars growing from the left:
   - 通用大模型单独 · General model alone: **83–88%** (grey `#586874`)
   - 海图：模型 + 知乎先例 · Sea Chart: model + Zhihu precedents: **92%（22/24）** (magenta `#a8266f`)
3. **2:36–2:43** One large figure:
   - **约九成 · About 9 in 10**
   - 模型判断正确的风险，有知乎帖子作证 · of the risks the model gets right are backed by a Zhihu post
   - Footnote, small: 另测 18 篇新故事：83–89% · 标注尚未经人工核对 · 详见 github.com/alfie-j/seacharts

The footnote is not optional: it keeps the claim honest.

### Scene 9: 收尾 Close (2:43 to 2:55)

**VO:** 海图：出海之前，先看清别人触过的礁。这是外贸人用真实经历绘成的航线。

| Shot | Time | Kind | Picture |
|---|---|---|---|
| 9A | 2:43–2:49 | AI | Dawn: a small ship sails between marked reefs into a sunny harbour |
| 9B | 2:49–2:55 | End card | Logo, line, link, team; 刘看山 waves |

**9A prompt:**
> Golden dawn over a calm sea, a small sturdy clay cargo ship sails between glowing reefs marked by little buoys, following a faint dashed route line on the water toward a bright harbour with a modern desert-city skyline and palm trees, warm light, wide aerial shot slowly descending, soft 3D clay diorama style, no logos, no text

**9B end card**, background `#efe3b4`, ink `#1b2a36`:
- **海图 Sea Chart** (large)
- 出海之前，先看清别人触过的礁 · Before you sail, see the reefs others hit
- seacharts.netlify.app
- ACE 团队 · 知乎黑客松 S3 · AI × 出海
- Right side: `kanshan-打招呼-alpha.webm` or the 打招呼 GIF (the official waving animation)
- Bottom, small: 刘看山形象由知乎官方提供，仅用于本次比赛

## Voice

- **Tool:** 剪映 text-to-speech is the simplest, since you can edit in the same app. 火山引擎 / 豆包 voices or Azure `zh-CN` neural voices are good alternatives.
- **Voice:** a calm, warm standard-Mandarin narrator, documentary rather than advert. Speed 1.0 (1.05 at most).
- **Make it scene by scene** from `voiceover-zh.txt`, so each scene can be moved on its own.
- **Check these readings:** 海图 hǎi tú · 刘看山 Liú Kànshān · 电放 diàn fàng · 提单 tí dān · 柜子 guì zi · 莉莉 Lì li · 二十四篇中找出了二十二篇. The numbers are written as Chinese words so the TTS reads them correctly; keep them that way.
- If a scene runs long, trim the picture, not the words. If it runs short, hold the last shot.

## Music and sound

- **Music:** one track, calm and curious at the start (soft piano or plucked strings), building gently from scene 6, warm and resolved for scene 9. Search the 剪映 music library for 纪录片 / 温暖 / 希望, or use a royalty-free library. No music with vocals.
- **Levels:** voice about −14 LUFS; music −28 to −30 dB under the voice, up to about −20 in the gaps and the end card.
- **SFX:** email chime (1B), paper fold (2A), waves and foghorn (2B, 2C), lantern whoosh (3A), paper unroll (3B), soft UI clicks (scenes 4 to 7), crane and truck (5B1), rain (5B2), gentle chime under each evidence card (scene 8), seagulls and harbour (9A).

## Subtitles

- Import `subtitles-bilingual.srt`, then align the cues to the recorded voice. The cues are spread evenly through each scene, so they will be close but not exact.
- Style: Chinese 46 px, English 32 px below it, white with a soft dark shadow, bottom-centre, inside the lower 20% of the frame you kept clear.
- If the editor imports only one language, use `subtitles-zh.srt` and `subtitles-en.srt` as two tracks.

## Export and upload

- MP4, H.264, 1920×1080, 30 fps, 12 to 16 Mbps, AAC 48 kHz.
- The submission needs a **public online video link** that judges in mainland China can open. Zhihu video (知乎视频) fits the competition best; Bilibili also works. YouTube is often blocked in mainland China.
- Put the demo link in the video description.

## Checklist before upload

- [ ] Every number matches the claims table below; the scene 8 footnote is there.
- [ ] The caption "示例交易为团队编写 · Sample deal written by the team" is on the email shot.
- [ ] The cutaway caption "动画示意 · 案例来自知乎帖子" is on 5B1 and 5B2.
- [ ] No AI shot shows the app, a Zhihu page, a Zhihu logo or any readable text.
- [ ] 刘看山 looks like the official design in every shot.
- [ ] No API key, token or private message appears anywhere (competition rule).
- [ ] Subtitles line up with the voice and cover the whole video.
- [ ] The end card link works: seacharts.netlify.app.

## What the video claims, and where it comes from

| Claim | Source |
|---|---|
| 22 of 24 held-out stories found by DeepSeek + precedents (92%) | `docs/RESEARCH.md` table I |
| A general model alone finds 83 to 88% | table I |
| About nine in ten correct model hazards backed by a Zhihu post: 95% on the first 24, 81 to 92% on the 18 newer stories, 89 to 97% on all 42 | tables I and L |
| 83 to 89% on 18 newer stories | table L |
| Three containers worth about 470,000 yuan collected without the original bill; the factory went to court | the first precedent for 无单放货, a Zhihu post by 大信格略律所 (the court held the forwarder liable) |
| Labels not yet checked by a person | `docs/RESEARCH.md` section 5 |

Do not claim: better detection than a general model; live Zhihu or AI calls in the public demo; that the sample deal is real.
