import Host from './Host.astro';
import { about } from './about';

export default { title: 'Content/CodeBlock', component: Host, ...about('CodeBlock') };
export const Examples = { args: { example: 'CodeBlock' } };
