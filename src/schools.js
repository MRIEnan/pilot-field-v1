// The 38 schools and colleges a batch card can belong to. Pilot is the first; a card without a school is Pilot's.
import { CAMPUSES } from './campuses.js';
export const PILOT = 'pilot', YEAR = { college: 'HSC সাল', school: 'SSC সাল', primary: 'স্কুল ছাড়ার সাল', private: 'স্কুল ছাড়ার সাল' }, KIND = { college: 'কলেজ ও ইনস্টিটিউট', school: 'উচ্চ বিদ্যালয়', primary: 'প্রাথমিক বিদ্যালয়', private: 'অন্যান্য স্কুল' };
// Those that do not end with an HSC or SSC.
const LAST = { uni: 'পাশের সাল', poly: 'পাশের সাল', ttc: 'পাশের সাল' };
const INK = { college: ['#234a6b', '#3b5b2e', '#5a2f6b', '#1f5f5b', '#6b4a1f'], school: ['#1f5a44', '#2f4a86', '#7a4a12', '#6a2f55'], primary: ['#2b6a4a', '#8a4a1a', '#35598a', '#7a2f4a'], private: ['#3a4a8a', '#1f6a6a', '#7a3a5f', '#5f5a1a', '#4a3a7a'] };
const rows = [[PILOT, 'ফেনী সরকারি পাইলট উচ্চ বিদ্যালয়', 'school'], ['fgc', 'ফেনী সরকারি কলেজ', 'college'], ['pilotps', 'পাইলট আদর্শ সরকারি প্রাথমিক বিদ্যালয়', 'primary'], ...CAMPUSES.filter(c => c[2] !== 'place')], seen = {};
export const SCHOOLS = rows.map(([id, name, kind]) => { const n = seen[kind] = (seen[kind] ?? -1) + 1; return { id, name, kind, year: LAST[id] || YEAR[kind], ink: id === PILOT ? '#8a3427' : INK[kind][n % INK[kind].length] }; });
const BY = new Map(SCHOOLS.map(s => [s.id, s]));
export const school = id => BY.get(id || PILOT) || BY.get(PILOT), known = id => BY.has(id);
