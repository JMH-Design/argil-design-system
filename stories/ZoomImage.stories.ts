import Host from './Host.astro';
import { about } from './about';

export default { title: 'Media/ZoomImage', component: Host, ...about('ZoomImage') };
export const Examples = { args: { example: 'ZoomImage' } };
