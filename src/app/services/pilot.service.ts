import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { Pilot } from '../models/Pilot';
import { environment } from '../../environments/environment';

type PilotApiDto = {
	id: string;
	firstName: string;
	lastName: string;
	birthDay: string;
	licenseNumber: string;
	flightLogs: any[];
};

@Injectable({
	providedIn: 'root'
})

export class PilotService {
	private readonly http = inject(HttpClient);
	private readonly pilotsUrl = `${environment.apiBaseUrl}/pilots`;

	public getPilots(): Observable<Pilot[]> {
	 	return this.http.get<PilotApiDto[]>(this.pilotsUrl).pipe(
			map((pilots) => pilots.map((pilot) => Pilot.fromJson(pilot)))
		);
	}

	public getPilotById(id: string): Observable<Pilot> {
		return this.http.get<PilotApiDto>(`${this.pilotsUrl}/${id}`).pipe(
			map((pilot) => Pilot.fromJson(pilot))
		);
	}

	public createPilot(pilot: Pilot): Observable<Pilot> {
		return this.http.post<PilotApiDto>(this.pilotsUrl, pilot).pipe(
			map((createdPilot) => Pilot.fromJson(createdPilot))
		);
	}

	public updatePilot(pilot: Pilot): Observable<Pilot> {
		// The API does not return the flight logs with the pilot: never send back our empty list.
		const { flightLogs, ...body } = pilot;
		return this.http.put<PilotApiDto | null>(`${this.pilotsUrl}/${pilot.id}`, body).pipe(
			// The API may answer 204 No Content: fall back to the pilot that was sent.
			map((updatedPilot) => Pilot.fromJson(updatedPilot ?? pilot))
		);
	}

	public deletePilot(id: string): Observable<void> {
		return this.http.delete<void>(`${this.pilotsUrl}/${id}`);
	}
		
}
