import Host from './Host.astro';
import { about } from './about';

export default { title: 'Navigation/NavList', component: Host, ...about('NavList') };
export const Examples = { args: { example: 'NavList' } };
