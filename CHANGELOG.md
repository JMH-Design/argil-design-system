# Changelog

Versions follow [Semantic Versioning](https://semver.org). Until 1.0, a minor version can change how a component is used.

## Unreleased

- `ZoomImage` takes a `narrow` picture, for phones: a phone's version of a screen, or a closer crop.
- An open `ZoomImage` shown much smaller than its file can be brought closer, by pressing it or the new button beside the X. Its words are `labels.closer`.
- On a phone held sideways, an open `ZoomImage` takes the width it can be read at and scrolls down, where it used to be as small as the window is short.
- `ZoomImage` puts its images in a `<picture>`. Styles of your own that name `.ds-zoom > img` need `.ds-zoom img`.
- `Alert` puts its `action` under the title and the text, at the end of the block. Before, it sat beside them.

## 0.1.0

The first version.

- 46 components for Astro 7: actions, forms, overlays, navigation, feedback, content, media and layout.
- The design tokens, as CSS variables and in the Design Tokens format.
- Three optional stylesheets: the components, a look for plain HTML, and the typefaces.
- Storybook, with a page for each component and one for the rules of the look.
