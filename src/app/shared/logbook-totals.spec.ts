import { formatFlightTime, parseFlightTime } from './flight-time';
import { computePageTotals, FlightTimes } from './logbook-totals';

function times(dual: string, pilot: string, instructor = '0h00'): FlightTimes {
  return {
    dual: parseFlightTime(dual)!,
    pilot: parseFlightTime(pilot)!,
    instructor: parseFlightTime(instructor)!,
  };
}

// The figures come from the examples of docs/REGLES-METIER.md.
describe('computePageTotals', () => {
  it('should match example 1 (page total given as a single amount)', () => {
    const [page] = computePageTotals(times('203h04', '90h38'), [[times('0h06', '14h56')]]);

    expect(page.carriedForward).toEqual(times('203h10', '105h34'));
    expect(formatFlightTime(page.grandTotal)).toBe('308h44');
  });

  it('should match example 2, flight by flight', () => {
    const pilotFlights = [
      '3h00',
      '0h20',
      '0h07',
      '0h47',
      '0h20',
      '4h12',
      '0h50',
      '0h17',
      '0h58',
    ].map((time) => times('0h00', time));
    const flights = [times('0h10', '0h00'), ...pilotFlights];

    const [page] = computePageTotals(times('189h52', '581h16'), [flights]);

    expect(page.flights).toEqual(times('0h10', '10h51'));
    expect(page.carriedForward).toEqual(times('190h02', '592h07'));
    expect(formatFlightTime(page.grandTotal)).toBe('782h09');
  });

  it('should bring each page forward to the next one, even when it is empty', () => {
    const priorHours = times('10h00', '20h00', '1h00');
    const pages = computePageTotals(priorHours, [
      [times('0h30', '0h00')],
      [],
      [times('0h00', '0h00', '0h45')],
    ]);

    expect(pages[0].broughtForward).toEqual(priorHours);
    expect(pages[1].broughtForward).toEqual(pages[0].carriedForward);
    expect(pages[1].carriedForward).toEqual(pages[0].carriedForward);
    expect(pages[2].carriedForward).toEqual(times('10h30', '20h00', '1h45'));
  });
});
