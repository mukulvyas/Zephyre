export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

const PM25_BREAKPOINTS = [
  { cLow: 0.0, cHigh: 30.0, iLow: 0, iHigh: 50 },
  { cLow: 30.1, cHigh: 60.0, iLow: 51, iHigh: 100 },
  { cLow: 60.1, cHigh: 90.0, iLow: 101, iHigh: 200 },
  { cLow: 90.1, cHigh: 120.0, iLow: 201, iHigh: 300 },
  { cLow: 120.1, cHigh: 250.0, iLow: 301, iHigh: 400 },
  { cLow: 250.1, cHigh: 500.0, iLow: 401, iHigh: 500 },
];

export function calculateCpcbAqi(pm25: number, pm10?: number): { aqi: number; category: AqiCategory } {
  const pm25Sub = calcSubIndex(pm25, PM25_BREAKPOINTS);
  let finalAqi = pm25Sub;

  if (pm10 !== undefined && pm10 > 0) {
    const pm10Sub = calcSubIndex(pm10, [
      { cLow: 0.0, cHigh: 50.0, iLow: 0, iHigh: 50 },
      { cLow: 50.1, cHigh: 100.0, iLow: 51, iHigh: 100 },
      { cLow: 100.1, cHigh: 250.0, iLow: 101, iHigh: 200 },
      { cLow: 250.1, cHigh: 350.0, iLow: 201, iHigh: 300 },
      { cLow: 350.1, cHigh: 430.0, iLow: 301, iHigh: 400 },
      { cLow: 430.1, cHigh: 600.0, iLow: 401, iHigh: 500 },
    ]);
    finalAqi = Math.max(pm25Sub, pm10Sub);
  }

  return { aqi: finalAqi, category: getAqiCategory(finalAqi) };
}

function calcSubIndex(conc: number, breakpoints: typeof PM25_BREAKPOINTS): number {
  if (conc <= 0) return 0;
  for (const b of breakpoints) {
    if (conc <= b.cHigh) {
      const sub = ((b.iHigh - b.iLow) / (b.cHigh - b.cLow)) * (conc - b.cLow) + b.iLow;
      return Math.round(sub);
    }
  }
  return 500;
}

export function getAqiCategory(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}
