export function getPeriodRange(type, { year, month, customStart, customEnd } = {}) {
  const now = new Date();
  const y = year || now.getFullYear();
  const m = (month !== undefined ? month : now.getMonth()); // 0-11
  
  let start, end;

  if (type === 'month') {
    start = new Date(y, m, 1);
    end = new Date(y, m + 1, 0, 23, 59, 59);
  } else if (type === 'quarter') {
    const qStart = Math.floor(m / 3) * 3;
    start = new Date(y, qStart, 1);
    end = new Date(y, qStart + 3, 0, 23, 59, 59);
  } else if (type === 'year') {
    start = new Date(y, 0, 1);
    end = new Date(y, 11, 31, 23, 59, 59);
  } else if (type === 'custom' && customStart && customEnd) {
    const s = new Date(customStart + 'T00:00:00');
    const e = new Date(customEnd + 'T23:59:59');
    if (!Number.isNaN(s.getTime()) && !Number.isNaN(e.getTime())) {
      if (s <= e) {
        start = s;
        end = e;
      } else {
        start = new Date(customEnd + 'T00:00:00');
        end = new Date(customStart + 'T23:59:59');
      }
    } else {
      start = new Date(y, m, 1);
      end = new Date(y, m + 1, 0, 23, 59, 59);
    }
  } else {
    start = new Date(y, m, 1);
    end = new Date(y, m + 1, 0, 23, 59, 59);
  }

  return { start, end };
}