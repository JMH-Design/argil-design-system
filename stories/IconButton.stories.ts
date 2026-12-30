import Host from './Host.astro';
import { about } from './about';

export default { title: 'Actions/IconButton', component: Host, ...about('IconButton') };
export const Examples = { args: { example: 'IconButton' } };
