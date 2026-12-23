import { toDate, toIsoDate } from './iso-date';

describe('iso-date', () => {
  it('should read an ISO date as a local day', () => {
    expect(toDate('1980-03-04')).toEqual(new Date(1980, 2, 4));
  });

  it('should return null when the text is not an ISO date', () => {
    expect(toDate('')).toBeNull();
    expect(toDate('04/03/1980')).toBeNull();
  });

  it('should keep the local day whatever the time', () => {
    expect(toIsoDate(new Date(2026, 0, 1, 0, 0))).toBe('2026-01-01');
    expect(toIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });

  it('should return an empty string without a date', () => {
    expect(toIsoDate(null)).toBe('');
  });
});
