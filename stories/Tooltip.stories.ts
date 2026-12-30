import Host from './Host.astro';
import { about } from './about';

export default { title: 'Overlays/Tooltip', component: Host, ...about('Tooltip') };
export const Examples = { args: { example: 'Tooltip' } };
