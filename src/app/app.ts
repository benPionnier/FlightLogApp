import { Component, inject, NgModule, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { MatDialog } from '@angular/material/dialog';
import { ReactiveFormsModule, FormControl, Validators, FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { ErrorNotifier } from './services/error-notifier.service';
import { PilotService } from './services/pilot.service';
import { Pilot } from './models/Pilot';
import { PilotComponent, PilotDialogData, PilotDialogResult } from './components/pilot/pilot.component';
import { HangarComponent } from './components/hangar/hangar.component';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';


@Component({
  selector: 'app-root',
  imports: [ ReactiveFormsModule, MatFormFieldModule, MatSelectModule, MatButtonModule, MatTabsModule, HangarComponent],
  templateUrl: './app.html',
  styleUrls: ['./app.css']
})
export class App implements OnInit {
  private readonly pilotService = inject(PilotService);
  private readonly errorNotifier = inject(ErrorNotifier);
  protected readonly myTitle = 'Flight log';
  protected readonly pilotControl = new FormControl<Pilot | null>(null, Validators.required);
  protected readonly selectedPilot = toSignal(this.pilotControl.valueChanges, { initialValue: null });
  protected pilots: Pilot[] = [];
  private readonly dialog = inject(MatDialog);
  
  //*************************************************** */
  public ngOnInit(): void {
    this.pilotService.getPilots().subscribe({
      next: (pilots) => {
        this.pilots = pilots;

        // Optionnel: pré-sélectionner le 1er pilote
        if (pilots.length > 0) {
          this.pilotControl.setValue(pilots[0]);
        }
      },
      error: (error: unknown) => {
        this.errorNotifier.notify('Failed to load the pilots.', error);
      }
    });
  }

  //*************************************************** */
  protected openPilotDialog(pilot: Pilot | null): void {
    const dialogRef = this.dialog.open<PilotComponent, PilotDialogData, PilotDialogResult>(PilotComponent, {
      width: '500px',
      data: { pilot }
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (!result) {
        return; // Cancelled
      }

      if (result.action === 'deleted') {
        this.pilots = this.pilots.filter((p) => p.id !== result.id);
        this.pilotControl.setValue(this.pilots[0] ?? null);
        return;
      }

      const savedPilot = result.pilot;
      const index = this.pilots.findIndex((p) => p.id === savedPilot.id);
      this.pilots = index >= 0
        ? this.pilots.map((p, i) => (i === index ? savedPilot : p))
        : [...this.pilots, savedPilot];

      this.pilotControl.setValue(savedPilot);
    });
  }
}


export class AppModule {}
