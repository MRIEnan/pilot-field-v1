// Makes the sounds away from the page, so the picture does not wait for them.
import { RECIPES } from './sound.js';
onmessage = e => { for (const n of e.data) { const a = RECIPES[n](); postMessage([n, a], [a.buffer]); } postMessage(null); };
