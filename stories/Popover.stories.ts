import Host from './Host.astro';
import { about } from './about';

export default { title: 'Overlays/Popover', component: Host, ...about('Popover') };
export const Examples = { args: { example: 'Popover' } };
