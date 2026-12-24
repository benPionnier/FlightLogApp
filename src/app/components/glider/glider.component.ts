import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Glider } from '../../models/Glider';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { GliderService } from '../../services/glider.service';

export interface GliderDialogData {
  /** Owner of the hangar. */
  pilotId: string;
  /** Glider to edit, or null to add one. */
  glider: Glider | null;
  /** Whether to offer the removal: not for a glider the pilot has flown. */
  canRemove: boolean;
  /** Only ask to confirm the removal, without the form. */
  removeOnly?: boolean;
}

/** What the dialog closes with: the saved glider, or the registration of the removed one. */
export type GliderDialogResult =
  | { action: 'saved'; glider: Glider }
  | { action: 'removed'; registration: string };

@Component({
  selector: 'app-glider',
  templateUrl: './glider.component.html',
  styleUrls: ['../../shared/dialog-form.css'],
  imports: [
    FormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
  ],
})
export class GliderComponent implements OnInit {
  private readonly gliderService = inject(GliderService);
  private readonly errorNotifier = inject(ErrorNotifier);
  private readonly dialogRef =
    inject<MatDialogRef<GliderComponent, GliderDialogResult>>(MatDialogRef);
  private readonly data = inject<GliderDialogData>(MAT_DIALOG_DATA);

  protected readonly isEditMode = !!this.data.glider;
  protected readonly canRemove = this.data.canRemove;
  protected readonly removeOnly = !!this.data.removeOnly;
  /** A copy, so that Cancel leaves the original glider untouched. */
  protected readonly glider = new Glider(this.data.glider ?? {});
  protected readonly saving = signal(false);
  protected readonly confirmingRemoval = signal(this.removeOnly);
  /** When adding: the typed registration is in the catalogue, which gives the other fields. */
  protected readonly isKnownGlider = signal(false);
  /** Only when adding: an existing registration cannot be fixed, so it must not block Save. */
  protected readonly registrationPattern = this.isEditMode ? '' : /^\s*[A-Za-z0-9-]+\s*$/;
  private catalogue: Glider[] = [];
  /** What the user had typed before a known glider replaced it. */
  private typed: Pick<Glider, 'type' | 'wingspan' | 'isSingleSeat'> = new Glider();

  public ngOnInit(): void {
    if (this.isEditMode) {
      return;
    }
    this.gliderService.getGliders().subscribe({
      next: (gliders) => {
        this.catalogue = gliders;
        this.onRegistrationChange();
      },
      error: (error: unknown) =>
        this.errorNotifier.notify('Failed to load the known gliders.', error),
    });
  }

  /**
   * Fills in the characteristics of a glider that another pilot already uses,
   * and gives back what the user had typed once the registration is unknown again.
   */
  protected onRegistrationChange(): void {
    const registration = Glider.normalizeRegistration(this.glider.registration);
    const known = this.catalogue.find(
      (g) => Glider.normalizeRegistration(g.registration) === registration,
    );

    if (known && !this.isKnownGlider()) {
      this.typed = new Glider(this.glider);
    }
    if (known || this.isKnownGlider()) {
      const { type, wingspan, isSingleSeat } = known ?? this.typed;
      Object.assign(this.glider, { type, wingspan, isSingleSeat });
    }
    this.isKnownGlider.set(!!known);
  }

  protected onSubmit(): void {
    if (this.saving()) {
      return;
    }
    this.setSaving(true);

    const request$ = this.isEditMode
      ? this.gliderService.updateGlider(this.glider)
      : this.gliderService.addToHangar(
          this.data.pilotId,
          new Glider({
            ...this.glider,
            registration: Glider.normalizeRegistration(this.glider.registration),
          }),
        );

    request$.subscribe({
      next: (glider) => this.dialogRef.close({ action: 'saved', glider }),
      error: (error: unknown) => {
        this.errorNotifier.notify(
          !this.isEditMode && isConflict(error)
            ? 'This glider is already in the hangar.'
            : 'Failed to save the glider.',
          error,
        );
        this.setSaving(false);
      },
    });
  }

  protected onRemove(): void {
    if (this.saving() || !this.isEditMode) {
      return;
    }
    this.setSaving(true);
    const { registration } = this.glider;

    this.gliderService.removeFromHangar(this.data.pilotId, registration).subscribe({
      next: () => this.dialogRef.close({ action: 'removed', registration }),
      error: (error: unknown) => {
        this.errorNotifier.notify(
          isConflict(error)
            ? 'This glider is used in a flight: it cannot be removed from the hangar.'
            : 'Failed to remove the glider.',
          error,
        );
        this.setSaving(false);
        this.leaveRemoval();
      },
    });
  }

  /** Back to the form, or out of the dialog when there is no form. */
  protected leaveRemoval(): void {
    if (this.removeOnly) {
      this.dialogRef.close();
    } else {
      this.confirmingRemoval.set(false);
    }
  }

  /** Closing while a request is pending would hide its result from the hangar. */
  private setSaving(saving: boolean): void {
    this.saving.set(saving);
    this.dialogRef.disableClose = saving; // Escape and backdrop click
  }
}

/** 409: the API refused because of a hangar rule (H2 when adding, H3 when removing). */
function isConflict(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 409;
}
