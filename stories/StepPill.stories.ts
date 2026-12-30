import Host from './Host.astro';
import { about } from './about';

const options = { number: 1, current: true, slots: { default: 'Listen' } };
export default { title: 'Content/StepPill', component: Host, ...about('StepPill', options) };
export const Examples = { args: { example: 'StepPill' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'StepPill', ...options } };
