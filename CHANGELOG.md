# Changelog

Versions follow [Semantic Versioning](https://semver.org). Until 1.0, a minor version can change how a component is used.

## Unreleased

- An open `ZoomImage` finds the small picture that stands in while the large one loads when its address is relative. Before, it was looked for in the stylesheet's folder.

## 0.3.1

- The Zoom in button of an open `ZoomImage` is out of sight until someone tabs to it. A press on the picture does the same, and the cursor says so.

## 0.3.0

- `ZoomImage` takes a `narrow` picture, for phones: a phone's version of a screen, or a closer crop.
- An open `ZoomImage` shown much smaller than its file can be brought closer, by pressing it or the new button beside the X. Its words are `labels.closer`.
- On a phone held sideways, an open `ZoomImage` takes the width it can be read at and scrolls down, where it used to be as small as the window is short.
- `ZoomImage` puts its images in a `<picture>`. Styles of your own that name `.ds-zoom > img` need `.ds-zoom img`.

## 0.2.0

- **Made for coding agents too.** The package brings `AGENTS.md` (which component to use when, the rules, and where agents trip), `llms-full.txt` (every component's options and every token, made from the code) and three whole pages in `examples/`. They're on the Storybook site as well, with an `llms.txt`.
- `evals/` in the repo measures how well agents build with Argil. With the guide they made 2 mistakes in 22 pages, and without it 47 in 18.
- A list inside an `Alert` no longer touches the words above it.
- `Stack` takes a form's own attributes, such as `method` and `action`, with `as="form"`. Before, the type check turned them down.
- `Alert` puts its `action` under the title and the text, at the end of the block. Before, it sat beside them.

## 0.1.0

The first version.

- 46 components for Astro 7: actions, forms, overlays, navigation, feedback, content, media and layout.
- The design tokens, as CSS variables and in the Design Tokens format.
- Three optional stylesheets: the components, a look for plain HTML, and the typefaces.
- Storybook, with a page for each component and one for the rules of the look.
