# Does the guide help coding agents?

Agents were asked for whole pages, in an empty Astro project with Argil installed. Some read the README of version 0.1.0 first, and some read [AGENTS.md](../AGENTS.md). A script then counted the mistakes in what they built. Nobody, and no model, judged a page for its score.

## The result

Four pages the agents and the guide hadn't seen, built up to three times each by Claude Sonnet 5.6 and Claude Haiku 5.5, in December 2026:

| | README only | With the guide |
| --- | --- | --- |
| Pages built | 18 | 22 |
| Mistakes | 47 (2.6 a page) | 2 (0.1 a page) |
| Pages with none | 3 | 21 |
| Steps an agent took, middle page | 31 | 13.5 |
| Seconds, middle page | 123 | 83 |
| Cost, average page | $0.25 | $0.21 |

Without the guide, the mistakes were space between a heading and its text (17), sizes typed by hand (8), styles aimed inside a component (8), accessibility (8), type errors (3), a page wider than its window (2) and a control drawn by hand (1). With it, two headings touched the line under them.

## What to keep in mind

- **The first guide made pages worse.** One sentence in it put a large gap inside every section, so headings drifted away from their own text. The script didn't count that yet. Looking at the pages did it. With spacing counted, that round was 61 mistakes in 24 pages without the guide and 69 with it. The sentence was replaced, the count was added, and the result above is from new pages, written before the guide was corrected.
- **It's a small test.** Two models from one company, four pages, three tries.
- **The two sides aren't quite even.** The runs stopped early, so six pages are missing without the guide, three of them the staff list, and two with it.
- **Some expectations were wrong, and were corrected on both sides:** nine buttons on the files page where eight would do, and a description on photos that have the person's name beside them.
- **It counts mistakes, not taste.** A page with none can still be dull.
- **Two things changed after the last run:** the guide gained a line about people's photos, and a list in an `Alert` got room above it.

Every page's counts are in [results/](results/).

## What counts as a mistake

In [score.mjs](score.mjs), one each: a color or a size typed where a token exists, a token that doesn't exist, a raw palette color, a style aimed at a `.ds-` class, a control drawn by hand, a type error, a page that doesn't build, each element axe finds a problem with at laptop and phone size, sideways scroll, a script error, a second main button in one view, something the request asked for that isn't there, and a heading that touches what's under it (less than 6px) or sits far from it (more than 56px).

## Run it

It needs Claude Code, signed in, and Google Chrome. **Every page costs tokens,** about $0.20 on average, and counts towards your plan's limit. If the limit is reached it stops, and the same command carries on later.

```sh
npm pack
node evals/run.mjs before argil-design-system@0.1.0 README.md --set fresh --times 3 --out /tmp/argil
node evals/run.mjs after argil-design-system-0.2.0.tgz AGENTS.md --set fresh --times 3 --out /tmp/argil
node evals/compare.mjs /tmp/argil/before /tmp/argil/after
```

The requests are in [tasks.mjs](tasks.mjs). None of them names a component. The three pages in `examples/` are like the `practice` requests and none of the others.
