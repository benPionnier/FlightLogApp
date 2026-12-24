import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { Glider, GliderApiDto } from '../models/Glider';
import { PilotService } from './pilot.service';

/** The only part of the flight logs needed to know which gliders were flown. */
type FlownGlidersApiDto = {
  pages?: { flights?: { gliderRegistration: string }[] | null }[] | null;
};

/**
 * Gliders live in a catalogue shared by all the pilots (/gliders);
 * a hangar only references some of them (/pilots/{id}/gliders).
 */
@Injectable({ providedIn: 'root' })
export class GliderService {
  private readonly http = inject(HttpClient);
  private readonly pilotService = inject(PilotService);
  private readonly glidersUrl = `${environment.apiBaseUrl}/gliders`;

  /** The whole catalogue. */
  public getGliders(): Observable<Glider[]> {
    return this.fetchGliders(this.glidersUrl);
  }

  /** The gliders of one pilot, sorted by registration. */
  public getHangar(pilotId: string): Observable<Glider[]> {
    return this.fetchGliders(this.hangarUrl(pilotId));
  }

  /** Normalized registrations of the gliders used in at least one flight of the pilot. */
  public getFlownRegistrations(pilotId: string): Observable<ReadonlySet<string>> {
    return this.http
      .get<FlownGlidersApiDto[]>(`${environment.apiBaseUrl}/pilots/${pilotId}/flightlogs`)
      .pipe(
        map((flightLogs) => {
          const flights = flightLogs
            .flatMap((flightLog) => flightLog.pages ?? [])
            .flatMap((page) => page.flights ?? []);
          return new Set(flights.map((f) => Glider.normalizeRegistration(f.gliderRegistration)));
        }),
      );
  }

  /**
   * Adds a glider to a hangar, creating it in the catalogue first if it is unknown there.
   * A glider already in the catalogue keeps its characteristics: use the returned one.
   */
  public addToHangar(pilotId: string, glider: Glider): Observable<Glider> {
    const reference$ = this.http
      .post<GliderApiDto>(this.hangarUrl(pilotId), { registration: glider.registration })
      .pipe(map((added) => Glider.fromJson(added)));

    // Trying the hangar first also makes a retry safe when only the creation had succeeded.
    return reference$.pipe(
      catchError((error: unknown) =>
        error instanceof HttpErrorResponse && error.status === 404
          ? // The API also answers 404 for an unknown pilot: do not fill the catalogue for nothing.
            this.pilotService.getPilotById(pilotId).pipe(
              switchMap(() => this.http.post(this.glidersUrl, glider)),
              switchMap(() => reference$),
            )
          : throwError(() => error),
      ),
    );
  }

  /** Updates the catalogue: the change is visible in every hangar holding this glider. */
  public updateGlider(glider: Glider): Observable<Glider> {
    return this.http
      .put<GliderApiDto | null>(
        `${this.glidersUrl}/${encodeURIComponent(glider.registration)}`,
        glider,
      )
      .pipe(map((updated) => Glider.fromJson(updated ?? glider))); // The API answers 204
  }

  /** Removes the glider from this hangar only; it stays in the catalogue. */
  public removeFromHangar(pilotId: string, registration: string): Observable<void> {
    return this.http.delete<void>(`${this.hangarUrl(pilotId)}/${encodeURIComponent(registration)}`);
  }

  private hangarUrl(pilotId: string): string {
    return `${environment.apiBaseUrl}/pilots/${pilotId}/gliders`;
  }

  private fetchGliders(url: string): Observable<Glider[]> {
    return this.http
      .get<GliderApiDto[]>(url)
      .pipe(map((gliders) => gliders.map((glider) => Glider.fromJson(glider))));
  }
}
