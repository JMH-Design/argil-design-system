import Host from './Host.astro';
import { about } from './about';

const options = { rod: 34, direction: 'right', slots: { default: '<p>Northwind</p>' } };
export default { title: 'Media/Glass', component: Host, ...about('Glass', options) };
export const Examples = { args: { example: 'Glass' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Glass', ...options } };
