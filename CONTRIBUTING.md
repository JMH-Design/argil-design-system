# Contributing

You need Node 24 and Google Chrome.

```sh
npm install
npx playwright-core install webkit   # Safari's engine, for the tests
npm run dev                          # every component on a page of its own
npm run storybook                    # the same, with documentation, on port 6016
```

## Where things are

- `tokens/`: every color, size and space, in the [Design Tokens format](https://www.designtokens.org/tr/2025.10/format/). `npm run tokens` turns them into CSS.
- `src/components/`: one file for each component. The comment at the top says what it's for and how it's used. Storybook shows it.
- `src/styles/components/`: their styles.
- `src/elements/`: their scripts, as custom elements.
- `playground/src/examples/`: one example for each component. The tests and Storybook both use it.

## Rules

- Use the browser's own feature first. Write a script only for what it can't do.
- Colors come from the roles (`--ds-color-danger`), never from the palette and never typed by hand.
- `--ds-color-border` is decoration. The edge of a field, a checkbox, a radio button and a switch is `--ds-color-border-control`, because without it you can't see where they are. A button has its words, so it needs none, and a menu, a tooltip or a dialog is only the card around what you operate. A test keeps the control edge to those four.
- Follow [the look](README.md#the-look). Storybook shows the same rules.
- A status color always comes with words.
- Every rule sits in a `ds.` layer and starts with a `ds-` class. No `!important`.
- Pass on `class`, `class:list`, `style` and every other attribute.
- Text is only ever text. Don't put an option through `set:html` or `innerHTML`.

## Add a component

1. Write `src/components/Name.astro`, with the comment at the top and one over each option.
2. Add it to `src/index.ts` and to the table in `README.md`.
3. Write `playground/src/examples/Name.astro` and `stories/Name.stories.ts`.
4. If it does something, test that in `test/browser/`. The tests that every component gets (axe, small screens, right to left) find it by themselves.

## Before you open a pull request

```sh
npm run check
```

It checks the tokens, contrast, styles and types, builds everything, and runs the browser tests in Chrome and WebKit. `BROWSERS=firefox npm run test:browser` picks another browser, and `MOTION=1` leaves animations on.

Add a line to `CHANGELOG.md` if someone using the package would notice the change.
