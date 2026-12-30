import Host from './Host.astro';
import { about } from './about';

export default { title: 'Layout/Stack', component: Host, ...about('Stack') };
export const Examples = { args: { example: 'Stack' } };
