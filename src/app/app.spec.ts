import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { App } from './app';
import { ErrorNotifier } from './services/error-notifier.service';
import { GliderService } from './services/glider.service';
import { PilotService } from './services/pilot.service';
import { Pilot } from './models/Pilot';

describe('App', () => {
  const pilots = [new Pilot({ id: '1', firstName: 'Amelia', lastName: 'Earhart' })];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      // Stub the service so the tests never call the real API.
      providers: [
        { provide: PilotService, useValue: { getPilots: () => of(pilots) } },
        { provide: GliderService, useValue: { getHangar: () => of([]), getFlownRegistrations: () => of(new Set()) } },
      ],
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

  it('should tell the user when the pilots cannot be loaded', () => {
    const error = new Error('boom');
    const notify = vi.fn();
    TestBed.overrideProvider(PilotService, {
      useValue: { getPilots: () => throwError(() => error) },
    });
    TestBed.overrideProvider(ErrorNotifier, { useValue: { notify } });

    TestBed.createComponent(App).detectChanges();

    expect(notify).toHaveBeenCalledWith('Failed to load the pilots.', error);
  });

  it('should show the hangar and flights tabs for the selected pilot', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const tabs = (fixture.nativeElement as HTMLElement).querySelectorAll('[role="tab"]');
    expect(Array.from(tabs, (tab) => tab.textContent?.trim())).toEqual(['Hangar', 'Flights']);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-hangar')).not.toBeNull();
  });

  it('should hide the tabs when no pilot is selected', async () => {
    TestBed.overrideProvider(PilotService, { useValue: { getPilots: () => of([]) } });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelector('mat-tab-group')).toBeNull();
  });
});
