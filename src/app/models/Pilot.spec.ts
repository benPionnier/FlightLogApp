import { Pilot } from './Pilot';

describe('Pilot.fromJson', () => {
  it('should read the birth day under both spellings, without its time', () => {
    expect(Pilot.fromJson({ birthday: '1897-07-24T00:00:00' }).birthDay).toBe('1897-07-24');
    expect(Pilot.fromJson({ birthDay: '1897-07-24' }).birthDay).toBe('1897-07-24');
  });

  it('should leave the birth day empty when it is missing', () => {
    expect(Pilot.fromJson({ id: '1' }).birthDay).toBe('');
  });
});
