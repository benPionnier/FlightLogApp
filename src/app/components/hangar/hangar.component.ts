import { Component, computed, inject, input, signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { catchError, EMPTY, Observable, switchMap } from 'rxjs';
import { Glider } from '../../models/Glider';
import { Pilot } from '../../models/Pilot';
import { ErrorNotifier } from '../../services/error-notifier.service';
import { GliderService } from '../../services/glider.service';
import { GliderComponent, GliderDialogData, GliderDialogResult } from '../glider/glider.component';

/** The gliders used by a pilot. */
@Component({
  selector: 'app-hangar',
  templateUrl: './hangar.component.html',
  styleUrls: ['./hangar.component.css'],
  imports: [MatTableModule, MatButtonModule, MatIconModule],
})
export class HangarComponent {
  private readonly gliderService = inject(GliderService);
  private readonly errorNotifier = inject(ErrorNotifier);
  private readonly dialog = inject(MatDialog);

  public readonly pilot = input.required<Pilot>();
  /** Editing the pilot gives a new object with the same id: no need to reload then. */
  private readonly pilotId = computed(() => this.pilot().id);

  /** null until the hangar of the current pilot is loaded. */
  protected readonly gliders = signal<Glider[] | null>(null);
  /** Gliders the pilot has flown, which cannot be removed; null until they are known. */
  private readonly flownRegistrations = signal<ReadonlySet<string> | null>(null);
  protected readonly columns = ['registration', 'type', 'wingspan', 'seats', 'actions'];

  constructor() {
    this.loadForEachPilot(
      this.gliders,
      (pilotId) => this.gliderService.getHangar(pilotId),
      'Failed to load the hangar.',
    );
    this.loadForEachPilot(
      this.flownRegistrations,
      (pilotId) => this.gliderService.getFlownRegistrations(pilotId),
      'Failed to load the flights: gliders cannot be removed.',
    );
  }

  protected canRemove(glider: Glider): boolean {
    const flown = this.flownRegistrations();
    return !!flown && !flown.has(Glider.normalizeRegistration(glider.registration));
  }

  protected openGliderDialog(glider: Glider | null, removeOnly = false): void {
    const dialogRef = this.dialog.open<GliderComponent, GliderDialogData, GliderDialogResult>(
      GliderComponent,
      {
        width: '500px',
        data: {
          pilotId: this.pilotId(),
          glider,
          canRemove: !!glider && this.canRemove(glider),
          removeOnly,
        },
      },
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) {
        return; // Cancelled
      }

      const changed = result.action === 'saved' ? result.glider.registration : result.registration;
      const others = (this.gliders() ?? []).filter((g) => g.registration !== changed);
      this.gliders.set(
        result.action === 'saved'
          ? [...others, result.glider].sort((a, b) => a.registration.localeCompare(b.registration))
          : others,
      );
    });
  }

  /** Keeps the target up to date with the selected pilot; null until its data is loaded. */
  private loadForEachPilot<T>(
    target: WritableSignal<T | null>,
    load: (pilotId: string) => Observable<T>,
    errorMessage: string,
  ): void {
    toObservable(this.pilotId)
      .pipe(
        // switchMap: a late answer for the previous pilot is ignored.
        switchMap((pilotId) => {
          target.set(null);
          return load(pilotId).pipe(
            catchError((error: unknown) => {
              this.errorNotifier.notify(errorMessage, error);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe((value) => target.set(value));
  }
}
