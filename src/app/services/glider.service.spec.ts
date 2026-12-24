import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Glider } from '../models/Glider';
import { GliderService } from './glider.service';

describe('GliderService', () => {
  const glidersUrl = `${environment.apiBaseUrl}/gliders`;
  const pilotUrl = `${environment.apiBaseUrl}/pilots/42`;
  const hangarUrl = `${pilotUrl}/gliders`;
  const glider = new Glider({ registration: 'F-CHML', type: 'Ls8-18', wingspan: 18 });
  const notFound = { status: 404, statusText: 'Not Found' };
  const conflict = { status: 409, statusText: 'Conflict' };
  let service: GliderService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(GliderService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should map the catalogue and the hangar of a pilot', () => {
    const results: Glider[][] = [];
    service.getGliders().subscribe((gliders) => results.push(gliders));
    service.getHangar('42').subscribe((gliders) => results.push(gliders));

    http.expectOne({ method: 'GET', url: glidersUrl }).flush([glider]);
    http.expectOne({ method: 'GET', url: hangarUrl }).flush([glider]);

    expect(results).toEqual([[glider], [glider]]);
    expect(results[1][0]).toBeInstanceOf(Glider);
  });

  it('should collect the gliders flown by the pilot', () => {
    let result: ReadonlySet<string> | undefined;
    service.getFlownRegistrations('42').subscribe((flown) => (result = flown));

    const flights = ['F-CHML', 'f-cejt', 'F-CHML'].map((gliderRegistration) => ({
      gliderRegistration,
    }));
    http
      .expectOne({ method: 'GET', url: `${environment.apiBaseUrl}/pilots/42/flightlogs` })
      .flush([{ pages: [{ flights }, { flights: null }] }, { pages: null }]);

    expect(result).toEqual(new Set(['F-CHML', 'F-CEJT']));
  });

  it('should only reference a glider that is already in the catalogue', () => {
    service.addToHangar('42', glider).subscribe();

    const { request } = http.expectOne({ method: 'POST', url: hangarUrl });
    expect(request.body).toEqual({ registration: 'F-CHML' });
    http.expectNone(glidersUrl);
  });

  it('should return the characteristics of the catalogue', () => {
    let result: Glider | undefined;
    service
      .addToHangar('42', new Glider({ registration: 'F-CHML', type: 'typo' }))
      .subscribe((g) => (result = g));

    http.expectOne(hangarUrl).flush(glider);

    expect(result).toEqual(glider);
  });

  it('should create an unknown glider before adding it to the hangar', () => {
    let result: Glider | undefined;
    service.addToHangar('42', glider).subscribe((g) => (result = g));

    http.expectOne(hangarUrl).flush('Glider does not exist.', notFound);
    http.expectOne({ method: 'GET', url: pilotUrl }).flush({ id: '42' });
    const creation = http.expectOne({ method: 'POST', url: glidersUrl });
    expect(creation.request.body).toEqual(glider);
    creation.flush(glider);
    http.expectOne({ method: 'POST', url: hangarUrl }).flush(glider);

    expect(result).toEqual(glider);
  });

  it('should not create a glider when the pilot no longer exists', () => {
    const error = vi.fn();
    service.addToHangar('42', glider).subscribe({ error });

    http.expectOne(hangarUrl).flush('Pilot does not exist.', notFound);
    http.expectOne({ method: 'GET', url: pilotUrl }).flush(null, notFound);

    http.expectNone(glidersUrl);
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 404 }));
  });

  it('should not create a glider that is already in the hangar', () => {
    const error = vi.fn();
    service.addToHangar('42', glider).subscribe({ error });

    http.expectOne(hangarUrl).flush('Already in the hangar.', conflict);

    http.expectNone(glidersUrl);
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 409 }));
  });

  it('should return the glider that was sent when the update answers 204', () => {
    let result: Glider | undefined;
    service.updateGlider(glider).subscribe((g) => (result = g));

    http
      .expectOne({ method: 'PUT', url: `${glidersUrl}/F-CHML` })
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(result).toEqual(glider);
  });

  it('should remove the glider from the hangar, not from the catalogue', () => {
    const complete = vi.fn();
    service.removeFromHangar('42', 'F-CHML').subscribe({ complete });

    http.expectOne({ method: 'DELETE', url: `${hangarUrl}/F-CHML` }).flush(null);

    expect(complete).toHaveBeenCalled();
  });
});
