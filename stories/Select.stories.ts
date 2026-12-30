import Host from './Host.astro';
import { about } from './about';

export default { title: 'Forms/Select', component: Host, ...about('Select') };
export const Examples = { args: { example: 'Select' } };
