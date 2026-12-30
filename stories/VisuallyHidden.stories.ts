import Host from './Host.astro';
import { about } from './about';

export default { title: 'Layout/VisuallyHidden', component: Host, ...about('VisuallyHidden') };
export const Examples = { args: { example: 'VisuallyHidden' } };
