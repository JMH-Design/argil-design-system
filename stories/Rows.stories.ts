import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Rows', component: Host, ...about('Rows') };
export const Examples = { args: { example: 'Rows' } };
