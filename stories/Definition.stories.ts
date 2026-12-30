import Host from './Host.astro';
import { about } from './about';

export default { title: 'Overlays/Definition', component: Host, ...about('Definition') };
export const Examples = { args: { example: 'Definition' } };
