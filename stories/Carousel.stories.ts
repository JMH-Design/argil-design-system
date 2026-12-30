import Host from './Host.astro';
import { about } from './about';

export default { title: 'Media/Carousel', component: Host, ...about('Carousel') };
export const Examples = { args: { example: 'Carousel' } };
export const WithBoxes = { args: { example: 'CarouselBoxes' } };
