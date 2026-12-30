import Host from './Host.astro';
import { about } from './about';

export default { title: 'Navigation/SkipLink', component: Host, ...about('SkipLink') };
export const Examples = { args: { example: 'SkipLink' } };
