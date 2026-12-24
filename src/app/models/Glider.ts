/** Shape of a glider in the API answers. */
export type GliderApiDto = {
  registration: string;
  type?: string | null;
  wingspan?: number | null;
  isSingleSeat?: boolean | null;
};

export class Glider {
  /** Identifies the glider: it cannot change once the glider exists. */
  public registration: string;
  public type: string;
  /** In whole meters; null while the form field is empty. */
  public wingspan: number | null;
  public isSingleSeat: boolean;

  constructor({
    registration = '',
    type = '',
    wingspan = 15,
    isSingleSeat = false,
  }: Partial<Pick<Glider, 'registration' | 'type' | 'wingspan' | 'isSingleSeat'>> = {}) {
    this.registration = registration;
    this.type = type;
    this.wingspan = wingspan;
    this.isSingleSeat = isSingleSeat;
  }

  public static fromJson(json: GliderApiDto): Glider {
    return new Glider({
      registration: json.registration,
      type: json.type ?? undefined,
      wingspan: json.wingspan ?? undefined,
      isSingleSeat: json.isSingleSeat ?? undefined,
    });
  }

  /** Registrations are compared and stored in upper case, without surrounding spaces. */
  public static normalizeRegistration(registration: string): string {
    return registration.trim().toUpperCase();
  }
}
