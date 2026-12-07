# Pitch notes

Draft, revised 2026-11-29 after the general-model experiment and updated 2026-12-07 for the 42-story results and the animated chart. The pitch is about grounding, not detection.

## One sentence

Sea Chart reads an export deal, names the risks, and shows for each one the Zhihu posts of exporters it already happened to: what they lost, and what they would do differently.

## The story in four beats

1. **The problem is experience, not language.** A first-time exporter can translate any email, and any chatbot will list generic risks. What they lack is proof that this exact setup has burned real people, and what those people learned.
2. **Zhihu already holds that experience.** Thousands of exporters have written down how they lost money.
3. **We turned stories into precedents.** Each post becomes a set of observable signals and an outcome. A model reads the deal and names the risks; the case base finds the precedents that match.
4. **Every warning has a source.** On 42 real stories cut before the loss, 89 to 97% of the risks the model found correctly came with at least one real Zhihu post.

## Three-minute demo

| Time | On screen | Say |
|---|---|---|
| 0:00 | The Dubai sample email | "A Shenzhen factory gets this order for 5,000 speakers. It looks like a good day." |
| 0:20 | Press "Chart a Dubai deal now" | "This is the route from inquiry to payment. The ship is where the deal stands. Each mark is a place where someone else lost money on these same terms: five hazards, seventeen Zhihu posts behind them." |
| 0:45 | Point at "arrange telex release" in the email | "Every warning comes from a sentence. Point at it, and its reef lights up." |
| 1:00 | Press "Sail as written" | "If nothing changes, this is where it ends: cargo released without payment, at arrival. Six exporters wrote down how." |
| 1:20 | "See what happened to them": the Dubai precedent | "Same market, same request. This seller shipped two lots to one buyer: the lot he released early was paid 50 days late, the lot he held was paid on time." |
| 1:45 | "Where experienced exporters disagree" | "We do not hide disagreement. Some veterans say never accept the buyer's forwarder, others say accept it in writing." |
| 2:00 | "Sail with the countermeasures", then "What to send" | "Write the countermeasures into the terms and the route clears every reef. Here they are as an ordinary reply to the buyer, and as a printable report for the boss." |
| 2:25 | Brazil sample in Chinese | "It works on Chinese notes, and it knows this deal is already past the point where the risk was cheap to avoid." |
| 2:40 | Backtest page | "We cut 42 real stories just before the loss. A model alone spots 76 to 83%; with Zhihu precedents, 88 to 90%, and nearly all its correct warnings come with a real post." Then the limit: labels not yet checked by a person, and more wrong extra flags when combined. |

Keep the German sample ready: a well-protected deal produces an empty chart, which shows the system is not an alarm that always rings.

## What can and cannot be said today

| Can say | Cannot say yet |
|---|---|
| "63 real cases from Zhihu, each linked to its post" | "Thousands of cases" |
| "On 42 real stories cut before the loss, 89 to 97% of the risks the model found correctly were backed by a Zhihu post" | That the posts shown are always relevant (graded by a model on 24 stories; a close match in about 6 of 10) |
| "A general model finds most risks; adding Zhihu precedents took it from 76–83% to 88–90%" | "We detect risks better than ChatGPT" |
| "Plain text search finds only 14% before the loss; matching on what the seller can see finds 62% with no AI at all" | |
| "None of five ordinary protected deals raised an alarm" | Any false-alarm rate; those five were written by hand |
| "The labels were written by an AI reader and are being reviewed" | "Validated" |

## Questions judges are likely to ask

- **"Couldn't ChatGPT do this?"** It can name most of the risks; we tested that and say so. It can't show that the risk has already hit real exporters, link to them, or tell you what they lost and what they would do differently. On our test, nearly all of its correct warnings (89 to 97%) came with a matching Zhihu post. A warning with a real story behind it is one a seller acts on.
- **"How do you know the cases are true?"** We do not verify the posts. We show the author, verification badge, upvotes and Zhihu's own authority level, and link to the original.
- **"Why would Zhihu want this?"** It turns answers into something used at the moment of a decision, and sends the reader back to the post. It uses search, question answers and Direct Answer.
- **"What stops it crying wolf?"** Hazards need two shared signals or one hallmark; safe signals such as credit insurance reduce the score; a protected deal charts empty.
- **"Does it scale?"** The learning curve is still rising at 63 cases, if slowly (57% at 16 cases to 62% at 63 on cut stories), and 203 unread posts in hand already match a hazard.
- **"What about the Greater Bay Area?"** The demo is a Shenzhen factory, a Dongguan electronics case is in the base, and the Hong Kong routes show up in two hazard types: third-party payment through Hong Kong and re-export seizures.
