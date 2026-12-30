import Host from './Host.astro';
import { about } from './about';

export default { title: 'Actions/DropdownMenu', component: Host, ...about('DropdownMenu') };
export const Examples = { args: { example: 'DropdownMenu' } };
