import Host from './Host.astro';
import { about } from './about';

const options = { initials: 'AM', alt: 'Ada Moreno', size: 'lg' };
export default { title: 'Content/Avatar', component: Host, ...about('Avatar', options) };
export const Examples = { args: { example: 'Avatar' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Avatar', ...options } };
