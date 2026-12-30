import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Send me news', description: 'Once a month.', checked: true };
export default { title: 'Forms/Checkbox', component: Host, ...about('Checkbox', options) };
export const Examples = { args: { example: 'Checkbox' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Checkbox', ...options } };
