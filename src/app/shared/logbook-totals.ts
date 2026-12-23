/** Minutes for each of the three flight time columns of the logbook. */
export interface FlightTimes {
  dual: number;
  pilot: number;
  instructor: number;
}

export interface PageTotals {
  /** Top of the page (rules C3 and C4). */
  broughtForward: FlightTimes;
  /** Sum of the flights of the page. */
  flights: FlightTimes;
  /** Bottom of the page (rule C5). */
  carriedForward: FlightTimes;
  /** Sum of the three carried forward columns (rule C6). */
  grandTotal: number;
}

export function addFlightTimes(a: FlightTimes, b: FlightTimes): FlightTimes {
  return {
    dual: a.dual + b.dual,
    pilot: a.pilot + b.pilot,
    instructor: a.instructor + b.instructor,
  };
}

export function grandTotal(times: FlightTimes): number {
  return times.dual + times.pilot + times.instructor;
}

/**
 * Computes the totals of every page of a logbook, given in page order.
 * Each page starts from the previous one, and the first page from the prior hours.
 */
export function computePageTotals(priorHours: FlightTimes, pages: FlightTimes[][]): PageTotals[] {
  let broughtForward = priorHours;

  return pages.map((pageFlights) => {
    const flights = pageFlights.reduce(addFlightTimes, { dual: 0, pilot: 0, instructor: 0 });
    const carriedForward = addFlightTimes(broughtForward, flights);
    const totals: PageTotals = {
      broughtForward,
      flights,
      carriedForward,
      grandTotal: grandTotal(carriedForward),
    };
    broughtForward = carriedForward;
    return totals;
  });
}
