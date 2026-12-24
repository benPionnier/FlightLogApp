import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';
import { Glider } from '../../models/Glider';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { GliderService } from '../../services/glider.service';
import { GliderComponent, GliderDialogData } from './glider.component';

describe('GliderComponent', () => {
  const ls8 = new Glider({
    registration: 'F-CHML',
    type: 'Ls8-18',
    wingspan: 18,
    isSingleSeat: true,
  });
  const conflict = new HttpErrorResponse({ status: 409 });

  let fixture: ComponentFixture<GliderComponent>;
  let root: HTMLElement;
  let dialogRef: { close: ReturnType<typeof vi.fn>; disableClose: boolean };
  let gliderService: Record<
    'getGliders' | 'addToHangar' | 'updateGlider' | 'removeFromHangar',
    ReturnType<typeof vi.fn>
  >;
  let notify: ReturnType<typeof vi.fn>;

  async function setup(
    glider: Glider | null,
    options: Partial<GliderDialogData> = {},
  ): Promise<void> {
    const data: GliderDialogData = { pilotId: '42', glider, canRemove: !!glider, ...options };
    dialogRef = { close: vi.fn(), disableClose: false };
    gliderService = {
      getGliders: vi.fn(() => of([ls8])),
      addToHangar: vi.fn((_pilotId: string, added: Glider) => of(added)),
      updateGlider: vi.fn((updated: Glider) => of(updated)),
      removeFromHangar: vi.fn(() => of(undefined)),
    };
    notify = vi.fn();

    await TestBed.configureTestingModule({
      imports: [GliderComponent],
      providers: [
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: GliderService, useValue: gliderService },
        { provide: ErrorNotifier, useValue: { notify } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GliderComponent);
    root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  }

  function field(id: string): HTMLInputElement {
    return root.querySelector<HTMLInputElement>(`#${id}`)!;
  }

  async function type(id: string, value: string): Promise<void> {
    field(id).value = value;
    field(id).dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  function button(label: string): HTMLButtonElement | undefined {
    return Array.from(root.querySelectorAll('button')).find((b) =>
      b.textContent?.trim().endsWith(label),
    );
  }

  async function click(label: string): Promise<void> {
    button(label)!.click();
    await fixture.whenStable();
  }

  it('should add a new glider with a normalized registration', async () => {
    await setup(null);
    expect(button('Remove')).toBeUndefined();

    await type('registration', ' f-cgkf ');
    await type('type', 'ASK 21');
    await type('wingspan', '17');
    await click('Add');

    const added = new Glider({ registration: 'F-CGKF', type: 'ASK 21', wingspan: 17 });
    expect(gliderService.addToHangar).toHaveBeenCalledWith('42', added);
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'saved', glider: added });
  });

  it('should fill in and lock the characteristics of a known glider', async () => {
    await setup(null);

    await type('registration', 'f-chml');
    expect(field('type').value).toBe('Ls8-18');
    expect(field('type').disabled).toBe(true);
    expect(field('wingspan').value).toBe('18');
    expect(button('Add')!.disabled).toBe(false);

    await type('registration', 'f-chmlx');
    expect(field('type').value).toBe('');
    expect(field('type').disabled).toBe(false);
  });

  it('should give back what was typed when the registration is no longer known', async () => {
    await setup(null);
    await type('type', 'ASK 21');
    await type('wingspan', '17');

    await type('registration', 'F-CHML');
    expect(field('type').value).toBe('Ls8-18');

    await type('registration', 'F-CHMLX');
    expect(field('type').value).toBe('ASK 21');
    expect(field('wingspan').value).toBe('17');
  });

  it('should check the format of the registration only when adding', async () => {
    await setup(new Glider({ ...ls8, registration: 'F CHML' }));
    expect(button('Save')!.disabled).toBe(false);

    TestBed.resetTestingModule();
    await setup(null);
    await type('type', 'LS8');
    await type('registration', 'F CHML');
    expect(button('Add')!.disabled).toBe(true);
    await type('registration', 'F-CHMX');
    expect(button('Add')!.disabled).toBe(false);
  });

  it.each(['', '0', '17.5', '100'])('should refuse "%s" as a wingspan', async (wingspan) => {
    await setup(ls8);
    await type('wingspan', wingspan);
    expect(button('Save')!.disabled).toBe(true);
  });

  it('should say when the glider is already in the hangar', async () => {
    await setup(null);
    gliderService.addToHangar.mockReturnValueOnce(throwError(() => conflict));

    await type('registration', 'F-CHML');
    await click('Add');

    expect(notify).toHaveBeenCalledWith('This glider is already in the hangar.', conflict);
    expect(dialogRef.close).not.toHaveBeenCalled();
    expect(button('Add')!.disabled).toBe(false);
  });

  it('should save the changes without touching the original glider', async () => {
    await setup(ls8);
    expect(field('registration').readOnly).toBe(true);

    await type('type', 'LS8');
    await click('Save');

    const updated = new Glider({ ...ls8, type: 'LS8' });
    expect(gliderService.updateGlider).toHaveBeenCalledWith(updated);
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'saved', glider: updated });
    expect(ls8.type).toBe('Ls8-18');
  });

  it('should not be closable while saving, and allow a retry after a failure', async () => {
    await setup(ls8);
    const response = new Subject<Glider>();
    gliderService.updateGlider.mockReturnValueOnce(response);

    await click('Save');
    expect(button('Save')!.disabled).toBe(true);
    expect(button('Cancel')!.disabled).toBe(true);
    expect(dialogRef.disableClose).toBe(true);

    const error = new Error('boom');
    response.error(error);
    await fixture.whenStable();
    expect(notify).toHaveBeenCalledWith('Failed to save the glider.', error);
    expect(button('Save')!.disabled).toBe(false);
    expect(dialogRef.disableClose).toBe(false);
  });

  it('should remove the glider only after confirmation', async () => {
    await setup(ls8);

    await click('Remove');
    expect(root.textContent).toContain('Remove F-CHML from the hangar?');
    await click('No');
    expect(gliderService.removeFromHangar).not.toHaveBeenCalled();

    await click('Remove');
    await click('Remove');
    expect(gliderService.removeFromHangar).toHaveBeenCalledWith('42', 'F-CHML');
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'removed', registration: 'F-CHML' });
  });

  it('should not offer to remove a glider the pilot has flown', async () => {
    await setup(ls8, { canRemove: false });
    expect(button('Save')).toBeDefined();
    expect(button('Remove')).toBeUndefined();
  });

  it('should only ask for a confirmation when opened to remove', async () => {
    await setup(ls8, { removeOnly: true });
    expect(field('type')).toBeNull();
    expect(root.textContent).toContain('Remove F-CHML from the hangar?');

    await click('No');
    expect(gliderService.removeFromHangar).not.toHaveBeenCalled();
    expect(dialogRef.close).toHaveBeenCalledWith();

    await click('Remove');
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'removed', registration: 'F-CHML' });
  });

  it('should say when a glider used in a flight cannot be removed', async () => {
    await setup(ls8);
    gliderService.removeFromHangar.mockReturnValueOnce(throwError(() => conflict));

    await click('Remove');
    await click('Remove');

    expect(notify).toHaveBeenCalledWith(
      'This glider is used in a flight: it cannot be removed from the hangar.',
      conflict,
    );
    expect(dialogRef.close).not.toHaveBeenCalled();
  });
});
