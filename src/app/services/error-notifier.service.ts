import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

/** Shows a failed operation to the user, and keeps the details in the console. */
@Injectable({ providedIn: 'root' })
export class ErrorNotifier {
  private readonly snackBar = inject(MatSnackBar);

  public notify(message: string, error: unknown): void {
    console.error(message, error);

    // Status 0: no response at all (API stopped, network or certificate issue).
    const isUnreachable = error instanceof HttpErrorResponse && error.status === 0;
    const text = isUnreachable ? `${message} The server is unreachable.` : message;
    this.snackBar.open(text, 'Close', { duration: 8000 });
  }
}
