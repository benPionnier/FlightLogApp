import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNativeDateAdapter } from '@angular/material/core';
import { of } from 'rxjs';
import { PilotComponent, PilotDialogData } from './pilot.component';
import { PilotService } from '../../services/pilot.service';
import { Pilot } from '../../models/Pilot';

describe('PilotComponent', () => {
  let fixture: ComponentFixture<PilotComponent>;
  let dialogRef: { close: ReturnType<typeof vi.fn> };
  let pilotService: { deletePilot: ReturnType<typeof vi.fn> };

  const existingPilot = new Pilot({
    id: '42',
    firstName: 'Amelia',
    lastName: 'Earhart',
    birthDay: '1897-07-24',
    licenseNumber: 'LIC-001',
  });

  async function setup(data: PilotDialogData): Promise<HTMLElement> {
    dialogRef = { close: vi.fn() };
    pilotService = { deletePilot: vi.fn(() => of(undefined)) };

    await TestBed.configureTestingModule({
      imports: [PilotComponent],
      providers: [
        provideNativeDateAdapter(),
        { provide: MatDialogRef, useValue: dialogRef },
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: PilotService, useValue: pilotService },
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
});
