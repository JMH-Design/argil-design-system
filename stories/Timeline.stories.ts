import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/Timeline', component: Host, ...about('Timeline') };
export const Examples = { args: { example: 'Timeline' } };
