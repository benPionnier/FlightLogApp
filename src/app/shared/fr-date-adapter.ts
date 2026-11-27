import { Injectable } from '@angular/core';
import { NativeDateAdapter } from '@angular/material/core';

/**
 * NativeDateAdapter parses typed text with Date.parse, which reads "04/03/1980"
 * as April 3rd (US order). This adapter parses typed dates as dd/mm/yyyy.
 * Display already follows MAT_DATE_LOCALE (fr-FR => dd/mm/yyyy).
 */
@Injectable()
export class FrDateAdapter extends NativeDateAdapter {
  override parse(value: unknown, parseFormat?: unknown): Date | null {
    if (typeof value === 'string') {
      const match = /^\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})\s*$/.exec(value);
      if (match) {
        const day = Number(match[1]);
        const month = Number(match[2]) - 1;
        const year = Number(match[3]);
        const date = new Date(year, month, day);
        // Reject overflowing input such as 31/02/2000.
        const isValid = date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
        return isValid ? date : this.invalid();
      }
      return value.trim() ? this.invalid() : null;
    }
    return super.parse(value, parseFormat);
  }
}
