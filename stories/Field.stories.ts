import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Email', name: 'email', type: 'email', description: 'Only used to reply.', error: '', orientation: 'vertical', hideLabel: false, multiline: false };
export default { title: 'Forms/Field', component: Host, ...about('Field', options) };
export const Examples = { args: { example: 'Field' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Field', ...options } };
