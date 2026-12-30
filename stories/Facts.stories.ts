import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Facts', component: Host, ...about('Facts') };
export const Examples = { args: { example: 'Facts' } };
