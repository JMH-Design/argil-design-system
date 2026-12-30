import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Tags', component: Host, ...about('Tags') };
export const Examples = { args: { example: 'Tags' } };
