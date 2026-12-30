import Host from './Host.astro';
import { about } from './about';

const options = { variant: 'raised', label: 'Results', labelAs: 'p', slots: { default: '<p>A box around one thing.</p>' } };
export default { title: 'Layout/Card', component: Host, ...about('Card', options) };
export const Examples = { args: { example: 'Card' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Card', ...options } };
