import { describe, it, expect } from 'vitest';
import exampleDeliveryStopsCsv from '../../public/example-delivery-stops.csv?raw';
import {
  CsvImportError,
  DELIVERY_STOPS_CSV_EXAMPLE,
  buildRouteDetailsCsv,
  parseCsvRows,
  parseDeliveryStopsCsv,
} from './csv';
import type { Route, Vehicle } from '../types';

describe('parseCsvRows', () => {
  it('parses quoted fields that contain commas', () => {
    const rows = parseCsvRows('address,weight,duration\n"59 Hamilton Terrace, London NW8 9UL",10,20');
    expect(rows).toEqual([
      ['address', 'weight', 'duration'],
      ['59 Hamilton Terrace, London NW8 9UL', '10', '20'],
    ]);
  });
});

describe('parseDeliveryStopsCsv', () => {
  it('parses the example CSV file from the repo', () => {
    const stops = parseDeliveryStopsCsv(exampleDeliveryStopsCsv);
    expect(stops).toHaveLength(3);
    expect(stops[0]).toEqual({
      address: '59 Hamilton Terrace, London NW8 9UL',
      weight: 10,
      duration: 20,
    });
  });

  it('parses the documented example format', () => {
    const stops = parseDeliveryStopsCsv(DELIVERY_STOPS_CSV_EXAMPLE);
    expect(stops).toEqual([
      { address: '59 Hamilton Terrace, London NW8 9UL', weight: 10, duration: 20 },
      { address: '76-114 Epsom Rd, London E6 3BU', weight: 20, duration: 15 },
      { address: '70-74 Cavendish Rd, Highgate, London N6 5BB', weight: 30, duration: 25 },
    ]);
  });

  it('rejects the whole file when any row is invalid', () => {
    const csv = `address,weight,duration
"59 Hamilton Terrace, London NW8 9UL",10,20
,20,15
"Valid Address",5,10`;

    expect(() => parseDeliveryStopsCsv(csv)).toThrow(CsvImportError);
    expect(() => parseDeliveryStopsCsv(csv)).toThrow(/No stops were added/);
    expect(() => parseDeliveryStopsCsv(csv)).toThrow(/Row 3: address is required/);
  });

  it('rejects a file with missing headers', () => {
    expect(() => parseDeliveryStopsCsv('location,weight,duration\nA,1,2')).toThrow(
      /Missing: address/
    );
  });

  it('rejects non-positive weight or duration', () => {
    expect(() => parseDeliveryStopsCsv('address,weight,duration\nA,0,10')).toThrow(
      /weight must be a positive number/
    );
    expect(() => parseDeliveryStopsCsv('address,weight,duration\nA,10,-1')).toThrow(
      /duration must be a positive number/
    );
  });
});

describe('buildRouteDetailsCsv', () => {
  const vehicles: Vehicle[] = [
    { id: 'v1', name: 'Van 1', capacity: 100 },
    { id: 'v2', name: 'Van 2', capacity: 100 },
  ];

  const routes: Route[] = [
    {
      vehicleId: 'v1',
      totalDistance: 23600,
      totalDuration: 4980,
      stops: [
        {
          address: '70-74 Cavendish Rd, Highgate, London N6 5BB',
          weight: 30,
          duration: 25,
          arrivalTime: '2026-12-19T10:00:00Z',
          location: { lat: 51.57, lng: -0.14 },
        },
        {
          address: '32 Fortis Green, London N2 9EL',
          weight: 10,
          duration: 20,
          arrivalTime: '2026-12-19T10:30:00Z',
          location: { lat: 51.58, lng: -0.15 },
        },
      ],
    },
    {
      vehicleId: 'v2',
      totalDistance: 14300,
      totalDuration: 3300,
      stops: [
        {
          address: '59 Hamilton Terrace, London NW8 9UL',
          weight: 10,
          duration: 20,
          arrivalTime: '2026-12-19T09:45:00Z',
          location: { lat: 51.53, lng: -0.18 },
        },
      ],
    },
  ];

  it('writes one row per stop and repeats the vehicle map link', () => {
    const csv = buildRouteDetailsCsv({
      routes,
      vehicles,
      startPoint: 'Depot, London',
    });
    const lines = csv.trim().split('\n');

    expect(lines[0]).toBe(
      'start_point,vehicle_name,stop_sequence,address,weight,duration,arrival_time,route_distance_km,route_duration_min,maps_url'
    );
    expect(lines).toHaveLength(4);

    const van1Rows = lines.filter((line) => line.includes('Van 1'));
    expect(van1Rows).toHaveLength(2);
    expect(van1Rows[0]).toContain('"Depot, London"');
    expect(van1Rows[0]).toContain('"70-74 Cavendish Rd, Highgate, London N6 5BB"');
    expect(van1Rows[0]).toContain(',1,');
    expect(van1Rows[1]).toContain(',2,');

    const van1UrlMatch = van1Rows[0].match(/https:\/\/www\.google\.com\/maps\/dir\/[^"]+/);
    expect(van1UrlMatch).not.toBeNull();
    expect(van1Rows[1]).toContain(van1UrlMatch![0]);
  });
});
