import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { App } from './app';
import { PilotService } from './services/pilot.service';
import { Pilot } from './models/Pilot';

describe('App', () => {
  const pilots = [new Pilot({ id: '1', firstName: 'Amelia', lastName: 'Earhart' })];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // Stub the service so the tests never call the real API.
      providers: [{ provide: PilotService, useValue: { getPilots: () => of(pilots) } }],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Flight log');
  });
});
