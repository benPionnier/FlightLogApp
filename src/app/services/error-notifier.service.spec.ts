import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorNotifier } from './error-notifier.service';

describe('ErrorNotifier', () => {
  const open = vi.fn();
  let notifier: ErrorNotifier;

  beforeEach(() => {
    open.mockReset();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: { open } }],
    });
    notifier = TestBed.inject(ErrorNotifier);
  });

  afterEach(() => vi.restoreAllMocks());

  it('should show the message', () => {
    notifier.notify('Failed to save.', new HttpErrorResponse({ status: 400 }));
    expect(open).toHaveBeenCalledWith('Failed to save.', 'Close', expect.anything());
  });

  it('should say when the server is unreachable', () => {
    notifier.notify('Failed to save.', new HttpErrorResponse({ status: 0 }));
    expect(open).toHaveBeenCalledWith(
      'Failed to save. The server is unreachable.',
      'Close',
      expect.anything(),
    );
  });
});
