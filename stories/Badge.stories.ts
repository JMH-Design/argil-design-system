import Host from './Host.astro';
import { about } from './about';

const options = { variant: 'success', dot: true, slots: { default: 'Live' } };
export default { title: 'Feedback/Badge', component: Host, ...about('Badge', options) };
export const Examples = { args: { example: 'Badge' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Badge', ...options } };
