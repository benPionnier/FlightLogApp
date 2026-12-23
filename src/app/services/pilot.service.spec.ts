import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { Pilot } from '../models/Pilot';
import { PilotService } from './pilot.service';

describe('PilotService', () => {
  const url = `${environment.apiBaseUrl}/pilots`;
  const pilot = new Pilot({ id: '42', firstName: 'Amelia', birthDay: '1897-07-24' });
  let service: PilotService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PilotService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should map the pilots', () => {
    let result: Pilot[] = [];
    service.getPilots().subscribe((pilots) => (result = pilots));

    http.expectOne({ method: 'GET', url }).flush([{ id: '42', birthday: '1897-07-24T00:00:00' }]);

    expect(result[0]).toBeInstanceOf(Pilot);
    expect(result[0].birthDay).toBe('1897-07-24');
  });

  it('should return the created pilot with its id', () => {
    let result: Pilot | undefined;
    service.createPilot(new Pilot({ firstName: 'Amelia' })).subscribe((p) => (result = p));

    http.expectOne({ method: 'POST', url }).flush({ id: '42', firstName: 'Amelia' });

    expect(result?.id).toBe('42');
  });

  it('should return the pilot that was sent when the update answers 204', () => {
    let result: Pilot | undefined;
    service.updatePilot(pilot).subscribe((p) => (result = p));

    http
      .expectOne({ method: 'PUT', url: `${url}/42` })
      .flush(null, { status: 204, statusText: 'No Content' });

    expect(result).toEqual(pilot);
  });

  it('should not send the flight logs when updating a pilot', () => {
    service.updatePilot(pilot).subscribe();

    const { request } = http.expectOne({ method: 'PUT', url: `${url}/42` });
    expect(request.body.firstName).toBe('Amelia');
    expect(request.body).not.toHaveProperty('flightLogs');
  });

  it('should delete the pilot by id', () => {
    const completed = vi.fn();
    service.deletePilot('42').subscribe({ complete: completed });

    http.expectOne({ method: 'DELETE', url: `${url}/42` }).flush(null);

    expect(completed).toHaveBeenCalled();
  });
});
