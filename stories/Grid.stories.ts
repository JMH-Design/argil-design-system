import Host from './Host.astro';
import { about } from './about';

export default { title: 'Layout/Grid', component: Host, ...about('Grid') };
export const Examples = { args: { example: 'Grid' } };
