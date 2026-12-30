import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Results', component: Host, ...about('Results') };
export const Examples = { args: { example: 'Results' } };
