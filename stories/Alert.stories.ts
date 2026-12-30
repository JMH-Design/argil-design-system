import Host from './Host.astro';
import { about } from './about';

const options = { variant: 'info', title: 'New version', slots: { default: 'It has two new layouts.' } };
export default { title: 'Feedback/Alert', component: Host, ...about('Alert', options) };
export const Examples = { args: { example: 'Alert' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Alert', ...options } };
