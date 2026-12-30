import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Kbd', component: Host, ...about('Kbd') };
export const Examples = { args: { example: 'Kbd' } };
