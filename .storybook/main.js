export default {
  stories: ['../stories/*.mdx', '../stories/**/*.stories.ts'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  framework: { name: '@storybook-astro/framework', options: {} },
  core: { disableTelemetry: true },
  features: { sidebarOnboardingChecklist: false },
  // A cache of its own: `astro check` clears the usual one, and an open Storybook then can't load its pages.
  // Building the published copy writes in these, and shouldn't reload the one that's open.
  viteFinal: (config) => ({ ...config, cacheDir: 'node_modules/.vite-storybook', server: { ...config.server, watch: { ...config.server?.watch, ignored: ['**/.astro/**', '**/storybook-static/**', '**/playground/dist/**'] } } }),
  storySorts: [{ order: ['The look', 'Actions', 'Forms', 'Overlays', 'Navigation', 'Feedback', 'Content', 'Media', 'Layout'] }],
};
