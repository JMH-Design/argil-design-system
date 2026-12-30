import Host from './Host.astro';
import { about } from './about';

const options = { variant: 'fill', size: 'md', disabled: false, loading: false, slots: { default: 'Send' } };
export default { title: 'Actions/Button', component: Host, ...about('Button', options) };
export const Examples = { args: { example: 'Button' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Button', ...options } };
