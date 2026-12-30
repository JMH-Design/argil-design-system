import { create } from 'storybook/theming';
import '../src/styles/index.css';
import '../src/styles/base.css';
import '../src/styles/fonts.css';
import './preview.css';

export default {
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    a11y: { test: 'error' },
    docs: { theme: create({ base: 'dark' }) },
  },
};
