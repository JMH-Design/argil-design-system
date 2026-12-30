import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Steps', component: Host, ...about('Steps') };
export const Examples = { args: { example: 'Steps' } };
