import Host from './Host.astro';
import { about } from './about';

export default { title: 'Forms/Input', component: Host, ...about('Input') };
export const Examples = { args: { example: 'Input' } };
