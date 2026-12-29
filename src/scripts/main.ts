import { bindControls } from './controls';
import { start } from './engine';

bindControls();

// Let the page paint first, then start the drawings when the browser has a quiet moment.
const later = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 50));
requestAnimationFrame(() => setTimeout(later));
