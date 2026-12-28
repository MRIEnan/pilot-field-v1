// The match and the penalty share the goal by the college building.
import { SKIN } from './people.js';
// Both goals of the field: x, z, the height of the ground, the way into the goal and the way along the bar to the shooter's right.
export const GOALS = { east: { x: 68.2, z: -12.2, y: .1, n: [.975, -.222], r: [.222, .975] }, west: { x: -27.6, z: 5, y: .1, n: [-.979, .206], r: [-.206, -.979] } };
// The goal in use. The story and the matches always play at the college end.
export const GOAL = { ...GOALS.east }, HALF = 3.66, BAR = 2.44, SPOT = 11;
export const goalPt = (side, up, out = 0) => [GOAL.x + GOAL.r[0] * side - GOAL.n[0] * out, GOAL.y + up, GOAL.z + GOAL.r[1] * side - GOAL.n[1] * out];
export let [SX, , SZ] = goalPt(0, 0, SPOT);
export function useGoal(k, y) { Object.assign(GOAL, GOALS[k]); if (y !== undefined) GOAL.y = y; [SX, , SZ] = goalPt(0, 0, SPOT); }
export const RED = '#c23a30', BLUE = '#2a62b0', NAVY = '#1f2d4c';
export const SAMAD = { face: 'samad', skin: SKIN[1], h: .95, seed: .13, hair: '#14100e' };
export const kit = (w, red) => ({ ...w, top: red ? RED : BLUE, bottom: red ? '#ecece6' : NAVY, shorts: true, sock: red ? '#d8d6cf' : '#22304e', bag: null });
export const KEEPER = { face: 'boy1', top: '#e0a92e', bottom: '#1f1f22', shorts: true, long: true, skin: SKIN[0], h: 1, seed: .7, sock: '#1f1f22' };
