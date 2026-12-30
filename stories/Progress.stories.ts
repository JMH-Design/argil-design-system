import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Uploading', value: 64, hideLabel: false };
export default { title: 'Feedback/Progress', component: Host, ...about('Progress', options) };
export const Examples = { args: { example: 'Progress' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Progress', ...options } };
