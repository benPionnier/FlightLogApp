import { Component, Inject, inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Pilot } from '../../models/Pilot';
import { FormsModule } from '@angular/forms';
import { PilotService } from '../../services/pilot.service';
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
  styleUrls: ['./pilot.component.css'],
  standalone: true,
  imports: [FormsModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule, MatDatepickerModule]
})
export class PilotComponent {
  private readonly pilotService = inject(PilotService);

  protected readonly pilot: Pilot;
  protected readonly isEditMode: boolean;
  protected saving = false;
  protected confirmingDelete = false;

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
    if (this.saving) {
      return;
    }
    this.saving = true;
    this.pilot.birthDay = toIsoDate(this.birthDate);

    const request$ = this.isEditMode
      ? this.pilotService.updatePilot(this.pilot)
      : this.pilotService.createPilot(this.pilot);

    request$.subscribe({
      next: (savedPilot) => this.dialogRef.close({ action: 'saved', pilot: savedPilot }),
      error: (error: unknown) => {
        console.error('Failed to save pilot.', error);
        this.saving = false;
      }
    });
  }

  protected onDelete(): void {
    if (this.saving || !this.isEditMode) {
      return;
    }
    this.saving = true;
    const id = this.pilot.id;

    this.pilotService.deletePilot(id).subscribe({
      next: () => this.dialogRef.close({ action: 'deleted', id }),
      error: (error: unknown) => {
        console.error('Failed to delete pilot.', error);
        this.saving = false;
        this.confirmingDelete = false;
      }
    });
  }
}

/** "yyyy-MM-dd" -> local Date (avoids the UTC shift of new Date("yyyy-MM-dd")). */
function toDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** Local Date -> "yyyy-MM-dd" (toISOString would shift the day across time zones). */
function toIsoDate(date: Date | null): string {
  if (!date) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
