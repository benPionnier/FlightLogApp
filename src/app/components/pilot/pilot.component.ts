import { Component, Inject, inject, signal } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Pilot } from '../../models/Pilot';
import { FormsModule } from '@angular/forms';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { PilotService } from '../../services/pilot.service';
import { toDate, toIsoDate } from '../../shared/iso-date';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDatepickerModule } from '@angular/material/datepicker';

export interface PilotDialogData {
  pilot: Pilot | null;
}

/** What the dialog closes with: the saved pilot, or the id of the deleted one. */
export type PilotDialogResult =
  | { action: 'saved'; pilot: Pilot }
  | { action: 'deleted'; id: string };

@Component({
  selector: 'app-pilot',
  templateUrl: './pilot.component.html',
  styleUrls: ['../../shared/dialog-form.css'],
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDatepickerModule]
})
export class PilotComponent {
  private readonly pilotService = inject(PilotService);
  private readonly errorNotifier = inject(ErrorNotifier);

  protected readonly pilot: Pilot;
  protected readonly isEditMode: boolean;
  protected readonly saving = signal(false);
  protected readonly confirmingDelete = signal(false);

  constructor(
    private readonly dialogRef: MatDialogRef<PilotComponent, PilotDialogResult>,
    @Inject(MAT_DIALOG_DATA) data: PilotDialogData | null
  ) {
    this.isEditMode = !!data?.pilot?.id;
    // Work on a copy so that Cancel leaves the original pilot untouched.
    this.pilot = data?.pilot ? Pilot.fromJson(data.pilot) : new Pilot();
    this.birthDate = toDate(this.pilot.birthDay);
  }

  /** Datepicker value; the API keeps exchanging birthDay as "yyyy-MM-dd". */
  protected birthDate: Date | null;

  protected onSubmit(): void {
    if (this.saving()) {
      return;
    }
    this.setSaving(true);
    this.pilot.birthDay = toIsoDate(this.birthDate);

    const request$ = this.isEditMode
      ? this.pilotService.updatePilot(this.pilot)
      : this.pilotService.createPilot(this.pilot);

    request$.subscribe({
      next: (savedPilot) => this.dialogRef.close({ action: 'saved', pilot: savedPilot }),
      error: (error: unknown) => {
        this.errorNotifier.notify('Failed to save the pilot.', error);
        this.setSaving(false);
      }
    });
  }

  protected onDelete(): void {
    if (this.saving() || !this.isEditMode) {
      return;
    }
    this.setSaving(true);
    const id = this.pilot.id;

    this.pilotService.deletePilot(id).subscribe({
      next: () => this.dialogRef.close({ action: 'deleted', id }),
      error: (error: unknown) => {
        this.errorNotifier.notify('Failed to delete the pilot.', error);
        this.setSaving(false);
        this.confirmingDelete.set(false);
      }
    });
  }

  /** Closing while a request is pending would hide its result from the pilot list. */
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving; // Escape and backdrop click
  }
}
