import Host from './Host.astro';
import { about } from './about';

const options = { label: 'Shipping', note: '3 options', open: true, slots: { default: '<p>Two days, five days, or you pick it up.</p>' } };
export default { title: 'Content/Accordion', component: Host, ...about('Accordion', options) };
export const Examples = { args: { example: 'Accordion' } };
/** Change its options in the panel below. That works while Storybook is running on your computer, not in the published copy. */
export const Options = { args: { part: 'Accordion', ...options } };
