// The match and the penalty share the goal by the college building.
import { SKIN } from './people.js';
export const GOAL = { x: 68.2, z: -12.2, y: .1, n: [.975, -.222], r: [.222, .975] }, HALF = 3.66, BAR = 2.44, SPOT = 11;
export const goalPt = (side, up, out = 0) => [GOAL.x + GOAL.r[0] * side - GOAL.n[0] * out, GOAL.y + up, GOAL.z + GOAL.r[1] * side - GOAL.n[1] * out];
export const [SX, , SZ] = goalPt(0, 0, SPOT);
export const RED = '#c23a30', BLUE = '#2a62b0', NAVY = '#1f2d4c';
export const SAMAD = { face: 'samad', skin: SKIN[1], h: .95, seed: .13, hair: '#14100e' };
export const kit = (w, red) => ({ ...w, top: red ? RED : BLUE, bottom: red ? '#ecece6' : NAVY, shorts: true, sock: red ? '#d8d6cf' : '#22304e', bag: null });
export const KEEPER = { face: 'boy1', top: '#e0a92e', bottom: '#1f1f22', shorts: true, long: true, skin: SKIN[0], h: 1, seed: .7, sock: '#1f1f22' };
