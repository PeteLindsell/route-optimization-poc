import type { DeliveryStop, Route, Vehicle } from '../types';
import { generateGoogleMapsUrl } from './googleMapsUrl';

export class CsvImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CsvImportError';
  }
}

export const DELIVERY_STOPS_CSV_EXAMPLE = `address,weight,duration
"59 Hamilton Terrace, London NW8 9UL",10,20
"76-114 Epsom Rd, London E6 3BU",20,15
"70-74 Cavendish Rd, Highgate, London N6 5BB",30,25`;

const REQUIRED_IMPORT_HEADERS = ['address', 'weight', 'duration'] as const;

export interface ParsedDeliveryStop {
  address: string;
  weight: number;
  duration: number;
}

function generateStopId(): string {
  return `stop-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Parse RFC 4180-style CSV text into rows of fields.
 * Supports quoted fields, escaped quotes, commas inside quotes, and CRLF/LF line endings.
 */
export function parseCsvRows(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      continue;
    }

    if (char === ',') {
      currentRow.push(currentField);
      currentField = '';
      continue;
    }

    if (char === '\n' || char === '\r') {
      currentRow.push(currentField);
      currentField = '';
      if (currentRow.some((field) => field.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      if (char === '\r' && nextChar === '\n') {
        i += 1;
      }
      continue;
    }

    currentField += char;
  }

  if (inQuotes) {
    throw new CsvImportError('CSV file has an unclosed quoted field.');
  }

  currentRow.push(currentField);
  if (currentRow.some((field) => field.trim() !== '')) {
    rows.push(currentRow);
  }

  return rows;
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase();
}

function parsePositiveNumber(value: string, fieldName: string, rowNumber: number): number {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new CsvImportError(`Row ${rowNumber}: ${fieldName} is required.`);
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    throw new CsvImportError(`Row ${rowNumber}: ${fieldName} must be a number.`);
  }
  if (parsed <= 0) {
    throw new CsvImportError(`Row ${rowNumber}: ${fieldName} must be a positive number.`);
  }

  return parsed;
}

/**
 * Parse a delivery-stops CSV file.
 * Requires headers address, weight, and duration.
 * Rejects the whole file if any row is invalid.
 */
export function parseDeliveryStopsCsv(csvText: string): ParsedDeliveryStop[] {
  if (!csvText || !csvText.trim()) {
    throw new CsvImportError('CSV file is empty.');
  }

  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    throw new CsvImportError('CSV file is empty.');
  }

  const headers = rows[0].map(normalizeHeader);
  const missingHeaders = REQUIRED_IMPORT_HEADERS.filter((header) => !headers.includes(header));
  if (missingHeaders.length > 0) {
    throw new CsvImportError(
      `CSV file must include a header row with columns: address, weight, duration. Missing: ${missingHeaders.join(', ')}.`
    );
  }

  const addressIndex = headers.indexOf('address');
  const weightIndex = headers.indexOf('weight');
  const durationIndex = headers.indexOf('duration');
  const dataRows = rows.slice(1);

  if (dataRows.length === 0) {
    throw new CsvImportError('CSV file has a header row but no delivery stops.');
  }

  const stops: ParsedDeliveryStop[] = [];
  const errors: string[] = [];

  dataRows.forEach((row, index) => {
    const rowNumber = index + 2;
    try {
      const address = (row[addressIndex] ?? '').trim();
      if (!address) {
        throw new CsvImportError(`Row ${rowNumber}: address is required.`);
      }

      const weight = parsePositiveNumber(row[weightIndex] ?? '', 'weight', rowNumber);
      const duration = parsePositiveNumber(row[durationIndex] ?? '', 'duration', rowNumber);

      stops.push({ address, weight, duration });
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Row ${rowNumber}: invalid stop.`);
    }
  });

  if (errors.length > 0) {
    throw new CsvImportError(
      `CSV import rejected. No stops were added.\n${errors.join('\n')}`
    );
  }

  return stops;
}

export function toDeliveryStops(parsedStops: ParsedDeliveryStop[]): DeliveryStop[] {
  return parsedStops.map((stop) => ({
    id: generateStopId(),
    address: stop.address,
    weight: stop.weight,
    duration: stop.duration,
  }));
}

function escapeCsvField(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function getVehicleDisplayName(vehicleId: string, vehicles: Vehicle[], routeIndex: number): string {
  const vehicle = vehicles.find((item) => item.id === vehicleId);
  if (vehicle?.name) {
    return vehicle.name;
  }
  return `Vehicle ${routeIndex + 1}`;
}

export interface RouteDetailsCsvInput {
  routes: Route[];
  vehicles: Vehicle[];
  startPoint: string;
}

/**
 * Build a CSV export of calculated route details.
 * Writes one row per assigned stop and repeats the vehicle map link on each of that vehicle's rows.
 */
export function buildRouteDetailsCsv({ routes, vehicles, startPoint }: RouteDetailsCsvInput): string {
  const headers = [
    'start_point',
    'vehicle_name',
    'stop_sequence',
    'address',
    'weight',
    'duration',
    'arrival_time',
    'route_distance_km',
    'route_duration_min',
    'maps_url',
  ];

  const rows = [headers.join(',')];

  routes.forEach((route, routeIndex) => {
    const vehicleName = getVehicleDisplayName(route.vehicleId, vehicles, routeIndex);
    const mapsUrl = generateGoogleMapsUrl(route, startPoint);
    const distanceKm = (route.totalDistance / 1000).toFixed(1);
    const durationMin = String(Math.round(route.totalDuration / 60));

    route.stops.forEach((stop, stopIndex) => {
      const values = [
        startPoint,
        vehicleName,
        String(stopIndex + 1),
        stop.address,
        stop.weight !== undefined ? String(stop.weight) : '',
        stop.duration !== undefined ? String(stop.duration) : '',
        stop.arrivalTime ?? '',
        distanceKm,
        durationMin,
        mapsUrl,
      ];
      rows.push(values.map(escapeCsvField).join(','));
    });
  });

  return `${rows.join('\n')}\n`;
}

export function downloadCsv(filename: string, csvText: string): void {
  const blob = new Blob([`\uFEFF${csvText}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
