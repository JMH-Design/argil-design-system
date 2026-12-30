import Host from './Host.astro';
import { about } from './about';

const options = { variant: 'pull', text: '“The best interface is the one you stop noticing.”', name: 'Ada Moreno', role: 'on her blog' };
export default { title: 'Content/Quote', component: Host, ...about('Quote', options) };
export const Examples = { args: { example: 'Quote' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Quote', ...options } };
