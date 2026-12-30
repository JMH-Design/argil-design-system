import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Reduce motion', checked: true, description: '' };
export default { title: 'Forms/Switch', component: Host, ...about('Switch', options) };
export const Examples = { args: { example: 'Switch' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Switch', ...options } };
