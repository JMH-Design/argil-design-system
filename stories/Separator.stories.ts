import Host from './Host.astro';
import { about } from './about';

export default { title: 'Layout/Separator', component: Host, ...about('Separator') };
export const Examples = { args: { example: 'Separator' } };
