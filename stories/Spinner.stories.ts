import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Loading', size: 'lg' };
export default { title: 'Feedback/Spinner', component: Host, ...about('Spinner', options) };
export const Examples = { args: { example: 'Spinner' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Spinner', ...options } };
