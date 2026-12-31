# Argil Design System

**[See every component in Storybook](https://jmh-design.github.io/argil-design-system/)**

Argil is potter's clay: plain blocks that take the shape you give them. It's a dark design system for sites people read, built for [Astro](https://astro.build). It has 46 components, set in type made for reading, with one accent color and a pane of reeded glass that light moves behind.

- **Built on the browser.** Dialogs, popovers, accordions and form checks are the browser's own. Scripts only add what it lacks, so most of it works with scripts off.
- **Accessible.** Every component is checked with axe at three widths, by keyboard, and right to left.
- **Yours to change.** Every color, size and space is a CSS variable, and your styles win without `!important`.
- **It stays out of the way.** The stylesheet touches nothing but its own classes. There are no dependencies besides Astro.

It hasn't reached version 1.0, so details can still change. The [changelog](CHANGELOG.md) says when they do.

## Install

Needs Astro 7.

```sh
npm install argil-design-system
```

Import the styles once, in your layout:

```astro
---
import 'argil-design-system/styles.css'; // the components and their variables
import 'argil-design-system/base.css';   // optional: the look for plain headings, paragraphs and links
import 'argil-design-system/fonts.css';  // optional: the typefaces. The file says what to install first
---
```

Without `base.css`, give your page a dark background: `background: var(--ds-color-background)`.

## Use

```astro
---
import { Button, Field, Tabs } from 'argil-design-system';
---
<form>
  <Field label="Email" name="email" type="email" description="Only used to reply." required />
  <Button type="submit">Send</Button>
</form>

<Tabs label="Delivery" items={[{ id: 'standard', label: 'Standard' }, { id: 'express', label: 'Express' }]}>
  <p slot="standard">Two to five days, and free.</p>
  <p slot="express">The same day, if you order before noon.</p>
</Tabs>
```

A page only loads the scripts of the components on it. One with nothing but buttons loads none.

Every component takes `class`, `style` and any HTML attribute. On a form control, `class` and `style` go on the box around it and the rest goes on the control itself.

## With a coding agent

The package brings what an agent needs to read. Add this to your project's `AGENTS.md` or `CLAUDE.md`:

```md
The interface is built with argil-design-system. Before you write any of it, read node_modules/argil-design-system/AGENTS.md.
```

- [AGENTS.md](AGENTS.md): which component to use when, the rules, and where agents trip.
- [llms-full.txt](llms-full.txt): every component's options and every token, made from the code.
- [examples/](examples/): whole pages to start from.

In a [small test](https://github.com/JMH-Design/argil-design-system/blob/main/evals/README.md) on pages they hadn't seen, agents reading it made 2 mistakes in 22 pages. With only the README of 0.1.0 it was 47 in 18.

## Components

| | |
| --- | --- |
| Actions | Button, IconButton, DropdownMenu |
| Forms | Field, Input, Textarea, Select, Checkbox, RadioGroup, Switch |
| Overlays | Dialog, Popover, Tooltip, Definition |
| Navigation | Tabs, NavList, SkipLink |
| Feedback | Alert, Badge, Progress, Spinner |
| Content | Accordion, Avatar, Byline, CodeBlock, Facts, Fact, Kbd, Quote, Results, Rows, Row, StepPill, Steps, Table, Tags, Timeline |
| Media | Carousel, Glass, Icon, ZoomImage |
| Layout | Card, Grid, Separator, Stack, VisuallyHidden |

[Storybook](https://jmh-design.github.io/argil-design-system/) has a page for each, with its options. The comment at the top of each file in `src/components/` says the same.

The same few names mean the same thing everywhere: `label` is the words on it, `variant` is how it looks, `size` is how big it is, `items` is its list, and `href` makes it a link.

## The look

Quiet blocks: a grey block a step lighter or darker than what it sits on, with color kept for what's on.

| Rule | What it means |
| --- | --- |
| Tone, not outlines | Four steps, darkest first: `sunk` is where you type or slide, then the page (`background`), a card (`surface`), and what you press or chose (`raised`). A hairline stays where it does a job, such as between a table's rows. |
| Corners nest | 9px inside 12px, inside 22px. Fully round is for round things: a person's picture, a radio button. |
| Color says what's on | The block stays grey, and its word or mark turns green when it's chosen, on or done. Coral is for failure. Never a colored line or block. Pointing at something gets no color. |
| One block moves | It slides to what you chose, and under the menu item you're on. What you press goes down. |
| Cream is the main button | One in a view. |
| Edges where you need them | A field, a checkbox, a radio button and a switch have an edge of 3 to 1, because without it you can't see where they are. A button has its words. |
| Glass is for pictures | On top of one, or in place of one. Never on a control elsewhere. |

## Change the look

Set a variable:

```css
:root {
  --ds-color-accent: hotpink;
  --ds-font-family-ui: Inter, sans-serif;
}
```

To change one part of a page, set the variable on an element that also has `data-theme="dark"`. Its links, focus rings and tints then follow the new accent.

With Tailwind 4, put this line before both imports, so utilities win over components:

```css
@layer theme, base, ds, components, utilities;
```

There's no light theme yet. The components only use colors by their job, so a light one would be a second token file.

## Good to know

- **Form errors.** Field shows the browser's own message, in the reader's language. Change the words with `messages`. For an error from your server, pass `error`.
- **Checking a form in script.** Use `form.matches(':valid')`. `form.checkValidity()` shows every error.
- **Linked tabs.** With `linked` on Tabs, a tab's `id` becomes a real id on the page, so it has to be the only one.
- **Other languages.** Words a component adds itself ("Close", "Copied") can be changed through `labels`, or an option ending in `Label`.
- **Icons.** `Icon` holds only what the components use. Anywhere an icon goes, you can put any SVG.
- **Older browsers.** Where popovers can't be placed beside their button, they open in the middle of the window.

## What's left out

- **Date picker, combobox, data table, command menu.** Each needs far more script than the rest together. Use a library made for it.
- **Toast.** A message that leaves on its own is easy to miss. Use an Alert beside what it's about.

## Work on it

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The typefaces are Newsreader, Geist and Geist Mono, under the SIL Open Font License. They're installed separately.
