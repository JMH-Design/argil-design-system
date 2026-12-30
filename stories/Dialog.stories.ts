import Host from './Host.astro';
import { about } from './about';

export default { title: 'Overlays/Dialog', component: Host, ...about('Dialog') };
export const Examples = { args: { example: 'Dialog' } };
