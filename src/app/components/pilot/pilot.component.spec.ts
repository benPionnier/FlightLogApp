import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';
import { of, Subject, throwError } from 'rxjs';
import { PilotComponent, PilotDialogData } from './pilot.component';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { PilotService } from '../../services/pilot.service';
import { Pilot } from '../../models/Pilot';

describe('PilotComponent', () => {
  let fixture: ComponentFixture<PilotComponent>;
  let dialogRef: { close: ReturnType<typeof vi.fn>; disableClose: boolean };
  let pilotService: {
    deletePilot: ReturnType<typeof vi.fn>;
    updatePilot: ReturnType<typeof vi.fn>;
  };
  let errorNotifier: { notify: ReturnType<typeof vi.fn> };

  const existingPilot = new Pilot({
    id: '42',
    firstName: 'Amelia',
    lastName: 'Earhart',
    birthDay: '1897-07-24',
    licenseNumber: 'LIC-001',
  });

  async function setup(data: PilotDialogData): Promise<HTMLElement> {
    dialogRef = { close: vi.fn(), disableClose: false };
    pilotService = {
      deletePilot: vi.fn(() => of(undefined)),
      updatePilot: vi.fn((pilot: Pilot) => of(pilot)),
    };
    errorNotifier = { notify: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [PilotComponent],
      providers: [
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: PilotService, useValue: pilotService },
        { provide: ErrorNotifier, useValue: errorNotifier },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PilotComponent);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  function findButton(root: HTMLElement, label: string): HTMLButtonElement | undefined {
    return Array.from(root.querySelectorAll('button')).find((b) => b.textContent?.trim().endsWith(label));
  }

  it('should create', async () => {
    await setup({ pilot: null });
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should not offer Delete when creating a pilot', async () => {
    const root = await setup({ pilot: null });
    expect(findButton(root, 'Delete')).toBeUndefined();
  });

  it('should delete the pilot after confirmation and close with its id', async () => {
    const root = await setup({ pilot: existingPilot });

    findButton(root, 'Delete')!.click();
    await fixture.whenStable();
    expect(root.textContent).toContain('Delete Amelia Earhart?');
    expect(pilotService.deletePilot).not.toHaveBeenCalled();

    findButton(root, 'Delete')!.click();
    expect(pilotService.deletePilot).toHaveBeenCalledWith('42');
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'deleted', id: '42' });
  });

  it('should not delete when the confirmation is declined', async () => {
    const root = await setup({ pilot: existingPilot });

    findButton(root, 'Delete')!.click();
    await fixture.whenStable();
    findButton(root, 'No')!.click();
    await fixture.whenStable();

    expect(pilotService.deletePilot).not.toHaveBeenCalled();
    expect(root.textContent).not.toContain('Delete Amelia Earhart?');
  });

  it('should save the pilot with an unchanged birth day and close with it', async () => {
    const root = await setup({ pilot: existingPilot });

    findButton(root, 'Save')!.click();

    expect(pilotService.updatePilot).toHaveBeenCalledWith(existingPilot);
    expect(dialogRef.close).toHaveBeenCalledWith({ action: 'saved', pilot: existingPilot });
  });

  it('should report a failed save, stay open and allow a retry', async () => {
    const root = await setup({ pilot: existingPilot });
    const error = new Error('boom');
    const response = new Subject<Pilot>();
    pilotService.updatePilot.mockReturnValueOnce(response);

    findButton(root, 'Save')!.click();
    await fixture.whenStable();
    expect(findButton(root, 'Save')!.disabled).toBe(true);

    response.error(error);
    expect(errorNotifier.notify).toHaveBeenCalledWith('Failed to save the pilot.', error);
    expect(dialogRef.close).not.toHaveBeenCalled();

    await fixture.whenStable();
    expect(findButton(root, 'Save')!.disabled).toBe(false);
    findButton(root, 'Save')!.click();
    expect(dialogRef.close).toHaveBeenCalledTimes(1);
  });

  it('should not be closable while a request is pending', async () => {
    const root = await setup({ pilot: existingPilot });
    const response = new Subject<Pilot>();
    pilotService.updatePilot.mockReturnValueOnce(response);

    findButton(root, 'Save')!.click();
    await fixture.whenStable();
    expect(findButton(root, 'Cancel')!.disabled).toBe(true);
    expect(dialogRef.disableClose).toBe(true);

    response.error(new Error('boom'));
    await fixture.whenStable();
    expect(findButton(root, 'Cancel')!.disabled).toBe(false);
    expect(dialogRef.disableClose).toBe(false);
  });

  it('should report a failed deletion and stay open', async () => {
    const root = await setup({ pilot: existingPilot });
    const error = new Error('boom');
    pilotService.deletePilot.mockReturnValueOnce(throwError(() => error));

    findButton(root, 'Delete')!.click();
    await fixture.whenStable();
    findButton(root, 'Delete')!.click();

    expect(errorNotifier.notify).toHaveBeenCalledWith('Failed to delete the pilot.', error);
    expect(dialogRef.close).not.toHaveBeenCalled();
  });
});
