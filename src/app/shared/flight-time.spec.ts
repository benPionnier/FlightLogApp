import { formatFlightTime, parseFlightTime } from './flight-time';

describe('flight-time', () => {
  it('should format minutes as hours and minutes', () => {
    expect(formatFlightTime(0)).toBe('0h00');
    expect(formatFlightTime(6)).toBe('0h06');
    expect(formatFlightTime(203 * 60 + 4)).toBe('203h04');
  });

  it('should parse both separators', () => {
    expect(parseFlightTime('1:05')).toBe(65);
    expect(parseFlightTime(' 203h04 ')).toBe(203 * 60 + 4);
  });

  it('should reject invalid flight times', () => {
    for (const text of ['', '90', '1:5', '1:60', '-1:00', 'abc']) {
      expect(parseFlightTime(text)).toBeNull();
    }
  });
});
