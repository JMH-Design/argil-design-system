import Host from './Host.astro';
import { about } from './about';

const options = { name: 'Ada Moreno', role: 'Content designer', initials: 'AM', variant: 'row' };
export default { title: 'Content/Byline', component: Host, ...about('Byline', options) };
export const Examples = { args: { example: 'Byline' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Byline', ...options } };
