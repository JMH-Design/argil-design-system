import Host from './Host.astro';
import { about } from './about';

const options = { name: 'arrow-right' };
export default { title: 'Media/Icon', component: Host, ...about('Icon', options) };
export const Examples = { args: { example: 'Icon' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Icon', ...options } };
