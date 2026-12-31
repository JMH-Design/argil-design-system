# Building with Argil

For coding agents, and anyone in a hurry. Argil is a dark design system for Astro 7. This file says how to put a page together with it. Two others say the rest:

- `llms-full.txt`: every component's options, slots and an example, and every token. Look a component up here before you use it. You don't need to open its source.
- `examples/`: whole pages to start from: `settings.astro`, `overview.astro`, `article.astro`.

All of it is in the package, in `node_modules/argil-design-system/`. To change Argil itself, read `CONTRIBUTING.md` in its repo instead.

## Start a page

```astro
---
import 'argil-design-system/styles.css'; // the components and tokens: always
import 'argil-design-system/base.css';   // the dark page, headings, paragraphs and links: always, unless the site has its own
import 'argil-design-system/fonts.css';  // only if the three @fontsource-variable packages are installed (the file names them)
import { Button, SkipLink } from 'argil-design-system';
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Letters</title>
  </head>
  <body>
    <SkipLink href="#main" />
    <main id="main">
      <h1>Letters</h1>
    </main>
  </body>
</html>

<style>
  main { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ds-space-40); max-width: var(--ds-width-read); margin-inline: auto; padding: var(--ds-space-64) var(--ds-space-gutter); }
  section, header { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--ds-space-20); }
</style>
```

`base.css` already sets the size, color and face of `h1` to `h4`, `p` and `a`, and takes away their margins. Don't set them again. Space comes from the `gap` of what they sit in.

## Space

What belongs together sits close. A heading is always nearer to what's under it than to what's above it.

| Between | Space |
| --- | --- |
| A title and the line under it | `--ds-space-16` |
| A heading and what it's about, and the parts of one section: text, a table, a form, a button | `--ds-space-20` |
| Fields in a form | `--ds-space-24` |
| Boxes and sections on a page people work in: settings, a list, an overview | `--ds-space-40` |
| Sections on a page people read: an article, a home page, a case study | `--ds-space-sub`, or `--ds-space-section` if it's long |
| `Accordion`s in a row | None: they join up. Put them in a plain `<div>`, not in a `Stack` or a grid with a gap |

So the large gap goes on `main`, and never on a `section` or a `header`.

## Choose a component

| You need | Use | Not |
| --- | --- | --- |
| Something to press, with words | `Button`. With `href` it's a link | A `<button>` or a styled `<a>` |
| Something to press, icon only | `IconButton`, in a `Tooltip` with the same words | |
| Actions on one thing | `DropdownMenu` (`compact` draws three dots) | `Popover` |
| Places to go, from a button | `Popover` with a `NavList` | `DropdownMenu` |
| A line of text to fill in | `Field`. `multiline` for several lines | `Input` alone: it has no label |
| One of many | `Select` in a `Field` | |
| One of up to six, all in view | `RadioGroup` | |
| Agree, or pick any number | `Checkbox` | `Switch` |
| A setting that applies at once | `Switch` | `Checkbox` |
| Confirm, or a short form | `Dialog` | A page of its own |
| What a word means | `Definition` | `Tooltip`: a finger can't open it |
| Two to five views of one thing | `Tabs` | `Accordion` |
| Answers people look up | `Accordion` | It for a story: readers skip what's closed |
| Two to four big figures | `Results` | `Card`s with numbers |
| Labels and values | `Facts` | A two-column `Table` |
| Things compared by the same questions | `Table` | |
| A list, a line each | `Rows` with a `Row` each | |
| Numbered parts in order | `Steps` | `Timeline` |
| Things with dates | `Timeline`, oldest first | `Steps` |
| Someone's words | `Quote`: `testimonial`, `review` or `pull` | |
| A status or a count | `Badge` | |
| Topics | `Tags` | |
| News about the page | `Alert`, beside what it's about | A toast |
| A task you can measure | `Progress` | `Spinner`: only when there's no telling |
| Space between things | `Stack` down, `Grid` across | Margins |

There's no date picker, combobox, command menu or sortable table. Use a library, and give it Argil's tokens.

## Rules

1. **One `fill` button in a view.** It's the main action, and it's what you get when you leave `variant` out. Every other button says `variant="soft"`, moving between pages is `text`, and deleting is `danger`. In a row of plans or cards, only one can be `fill`.
2. **Never type a size, color, corner, face or duration.** Use a token everywhere, layout and phone sizes included. Spacing has these steps and no others: 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, as in `--ds-space-24`. The large ones go between whole sections only: see Space, below. If no step is exactly right, take the nearest. A width, or a media query, can be your own.
3. **Never write CSS for a `.ds-` class.** Set an option, or give the component your own `class`. To place several components, put them in a `Stack`, a `Grid` or a grid of your own.
4. **Use colors by their job:** `--ds-color-text` for titles and key facts, `--ds-color-text-muted` for reading, `--ds-color-text-subtle` for labels and dates, `--ds-color-surface` for a box. Never `--ds-palette-*`.
5. **Green is for what's on, chosen or done,** and for links. Never a fill, a border or decoration.
6. **Color never says it alone.** A badge or an error has words.
7. **Lift with tone, not outlines or shadows.** A box is a `Card`. Don't put a `Card` in a `Card`, or paragraphs in one just to fill the page.
8. **Headings go in order.** One `h1`, then `h2`. A component with a title inside takes its level: `labelAs="h2"` on `Card`, `titleAs` on `Alert`, `level` on `Steps`, `Timeline`, `Accordion` and `Quote`.
9. **Reading text stays inside `--ds-width-read`.** Tables and galleries can take `--ds-width-wide`.
10. **The components bring their own keyboard use, focus, errors and scripts.** Don't write them again.

## Where agents trip

- **Drawing with a function.** `Field`, `Tabs`, `Steps`, `Timeline` and `Carousel` can take one function as their only child. Type what it gets: `{(control: object) => <Select {...control} options={…} />}`.
- **Tab panels.** Each goes in the slot named by its tab's `id`, or one function draws them all. A tab with no panel stops the build.
- **Rows of your own in a `Table`.** Keep the roles, and give each `<td>` its `data-label`, because on a phone each row becomes a block: `<tr role="row"><th scope="row" role="rowheader">…</th><td role="cell" data-label="Date">…</td></tr>`. For plain text, use `rows`.
- **A picture by its address.** `ZoomImage` with a string `src`, such as `/photos/1.jpg`, needs its own `width` and `height`.
- **A form.** `<Stack as="form" gap={24} method="post">`. The browser's checks show in each `Field` by themselves.
- **A button in a grid or a `Stack` stretches.** Put it in a `<div>`.
- **Buttons in a dialog** go in `<form slot="footer" method="dialog">`. Each one's `value` becomes the dialog's `returnValue`.
- **Events.** `ds-menu-select` on a `DropdownMenu` (`event.detail.id`), `ds-tabs-change` on `Tabs`, `close` on a `Dialog`, `change` on form controls.
- **A person's photo.** Beside their name, leave out `alt` on `Avatar`: the name already says who it is. `Byline` does this for you.
- **Icons.** `Icon` has only the few names in `llms-full.txt`. For another, put your own `<svg>` in the same place.

## Before you finish

1. `astro check` passes. A made-up option or value fails it.
2. The page builds.
3. Search your CSS for `px`, `rem` and `#`. What's left should be widths, media queries and hairlines.
4. Count the buttons with no `variant`. In any one screenful there's one.
5. No heading touches what's under it, or sits further from it than 40px.
6. On a phone's width nothing scrolls sideways.
