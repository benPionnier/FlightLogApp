import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Observable, of, Subject, throwError } from 'rxjs';
import { Glider } from '../../models/Glider';
import { Pilot } from '../../models/Pilot';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { GliderService } from '../../services/glider.service';
import { GliderDialogResult } from '../glider/glider.component';
import { HangarComponent } from './hangar.component';

describe('HangarComponent', () => {
  const ask13 = new Glider({ registration: 'F-CEJT', type: 'Ask-13', wingspan: 17 });
  const ls8 = new Glider({ registration: 'F-CHML', type: 'Ls8-18', isSingleSeat: true });

  let fixture: ComponentFixture<HangarComponent>;
  let root: HTMLElement;
  const getHangar = vi.fn<(pilotId: string) => Observable<Glider[]>>();
  const getFlownRegistrations = vi.fn<(pilotId: string) => Observable<ReadonlySet<string>>>();
  const open = vi.fn();
  const notify = vi.fn();

  async function setup(hangar$: Observable<Glider[]>): Promise<void> {
    getHangar.mockReset().mockReturnValue(hangar$);
    getFlownRegistrations.mockReset().mockReturnValue(of(new Set<string>()));
    open.mockReset();
    notify.mockReset();
    TestBed.configureTestingModule({
      imports: [HangarComponent],
      providers: [
        { provide: GliderService, useValue: { getHangar, getFlownRegistrations } },
        { provide: ErrorNotifier, useValue: { notify } },
        { provide: MatDialog, useValue: { open } },
      ],
    });
    fixture = TestBed.createComponent(HangarComponent);
    root = fixture.nativeElement as HTMLElement;
    await selectPilot(new Pilot({ id: '1' }));
  }

  async function selectPilot(pilot: Pilot): Promise<void> {
    fixture.componentRef.setInput('pilot', pilot);
    await fixture.whenStable();
  }

  function registrations(): (string | undefined)[] {
    return Array.from(root.querySelectorAll('tr[mat-row] td:first-child'), (cell) =>
      cell.textContent?.trim(),
    );
  }

  /** Clicks a button that opens the dialog, which closes at once with the given result. */
  async function clickAndClose(selector: string, result?: GliderDialogResult): Promise<void> {
    open.mockReturnValueOnce({ afterClosed: () => of(result) });
    root.querySelector<HTMLButtonElement>(selector)!.click();
    await fixture.whenStable();
  }

  it('should list the gliders of the pilot', async () => {
    await setup(of([ask13, ls8]));

    expect(getHangar).toHaveBeenCalledWith('1');
    const rows = Array.from(root.querySelectorAll('tr[mat-row]'), (row) => row.textContent);
    expect(rows[0]).toMatch(/F-CEJT.*Ask-13.*17 m.*Two-seat/);
    expect(rows[1]).toMatch(/F-CHML.*Ls8-18.*15 m.*Single-seat/);
  });

  it('should say when the hangar is empty', async () => {
    await setup(of([]));
    expect(root.textContent).toContain('The hangar is empty.');
  });

  it('should report a failed load, then load the next pilot', async () => {
    const error = new Error('boom');
    await setup(throwError(() => error));
    expect(notify).toHaveBeenCalledWith('Failed to load the hangar.', error);
    expect(root.textContent).not.toContain('The hangar is empty.');

    getHangar.mockReturnValue(of([ls8]));
    await selectPilot(new Pilot({ id: '2' }));
    expect(registrations()).toEqual(['F-CHML']);
  });

  it('should ignore a late answer for the previous pilot', async () => {
    const late = new Subject<Glider[]>();
    await setup(late);
    getHangar.mockReturnValue(of([ls8]));
    await selectPilot(new Pilot({ id: '2' }));

    late.next([ask13]);
    await fixture.whenStable();

    expect(registrations()).toEqual(['F-CHML']);
  });

  it('should not reload when the same pilot is edited', async () => {
    await setup(of([ls8]));
    await selectPilot(new Pilot({ id: '1', firstName: 'Renamed' }));
    expect(getHangar).toHaveBeenCalledTimes(1);
  });

  it('should insert an added glider in registration order', async () => {
    await setup(of([ls8]));
    await clickAndClose('.hangar-actions button', { action: 'saved', glider: ask13 });

    expect(open.mock.calls[0][1].data).toEqual({
      pilotId: '1',
      glider: null,
      canRemove: false,
      removeOnly: false,
    });
    expect(registrations()).toEqual(['F-CEJT', 'F-CHML']);
  });

  it('should replace an edited glider', async () => {
    await setup(of([ask13, ls8]));
    const glider = new Glider({ ...ask13, type: 'ASK 13' });
    await clickAndClose('[aria-label="Edit F-CEJT"]', { action: 'saved', glider });

    expect(open.mock.calls[0][1].data).toMatchObject({
      glider: ask13,
      canRemove: true,
      removeOnly: false,
    });
    expect(registrations()).toEqual(['F-CEJT', 'F-CHML']);
    expect(root.textContent).toContain('ASK 13');
  });

  it('should offer to remove only the gliders the pilot has not flown', async () => {
    await setup(of([ask13, ls8]));
    getFlownRegistrations.mockReturnValue(of(new Set(['F-CHML'])));
    await selectPilot(new Pilot({ id: '2' }));

    expect(getFlownRegistrations).toHaveBeenLastCalledWith('2');
    expect(root.querySelector('[aria-label="Remove F-CHML"]')).toBeNull();
    await clickAndClose('[aria-label="Remove F-CEJT"]', {
      action: 'removed',
      registration: 'F-CEJT',
    });
    expect(open.mock.calls[0][1].data).toMatchObject({ glider: ask13, removeOnly: true });
    expect(registrations()).toEqual(['F-CHML']);
  });

  it('should list the gliders but offer no removal when the flights are unknown', async () => {
    const error = new Error('boom');
    await setup(of([ls8]));
    getFlownRegistrations.mockReturnValue(throwError(() => error));
    await selectPilot(new Pilot({ id: '2' }));

    expect(notify).toHaveBeenCalledWith(
      'Failed to load the flights: gliders cannot be removed.',
      error,
    );
    expect(registrations()).toEqual(['F-CHML']);
    expect(root.querySelector('[aria-label^="Remove"]')).toBeNull();
  });

  it('should drop a removed glider, and keep the list when cancelled', async () => {
    await setup(of([ask13, ls8]));
    await clickAndClose('[aria-label="Edit F-CEJT"]');
    expect(registrations()).toEqual(['F-CEJT', 'F-CHML']);

    await clickAndClose('[aria-label="Edit F-CEJT"]', {
      action: 'removed',
      registration: 'F-CEJT',
    });
    expect(registrations()).toEqual(['F-CHML']);
  });
});
