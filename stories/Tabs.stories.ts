import Host from './Host.astro';
import { about } from './about';

export default { title: 'Navigation/Tabs', component: Host, ...about('Tabs') };
export const Examples = { args: { example: 'Tabs' } };
