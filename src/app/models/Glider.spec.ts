import { Glider } from './Glider';

describe('Glider', () => {
  it('should read a glider from the API', () => {
    const json = { registration: 'F-CHML', type: 'Ls8-18', wingspan: 18, isSingleSeat: true };
    expect(Glider.fromJson(json)).toEqual(new Glider(json));
  });

  it('should fall back to the defaults when characteristics are missing', () => {
    const glider = Glider.fromJson({ registration: 'F-CHML', type: null });
    expect(glider).toMatchObject({ type: '', wingspan: 15, isSingleSeat: false });
  });

  it('should normalize a registration', () => {
    expect(Glider.normalizeRegistration(' f-chml ')).toBe('F-CHML');
  });
});
