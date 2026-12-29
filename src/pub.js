// The address of a file in public/, with a mark of its contents, so that a browser may keep it for good and still fetch it anew when it has changed.
const MARK = typeof __MARKS__ === 'undefined' ? {} : __MARKS__;
export const pub = p => import.meta.env.BASE_URL + p + (MARK[p] ? '?v=' + MARK[p] : '');
