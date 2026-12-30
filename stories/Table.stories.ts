import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Table', component: Host, ...about('Table') };
export const Examples = { args: { example: 'Table' } };
