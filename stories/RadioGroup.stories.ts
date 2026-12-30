import Host from './Host.astro';
import { about } from './about';

export default { title: 'Forms/RadioGroup', component: Host, ...about('RadioGroup') };
export const Examples = { args: { example: 'RadioGroup' } };
