import { describe, expect, it } from 'vitest';
import { campusSchema, toCampusForm, toCampusInput } from './schema';

const valid = {
  name: ' Campus 3 ',
  address: '',
  originLatitude: '10.88',
  originLongitude: '106.80',
  originAltitude: '',
  radiusMeters: '',
};

describe('campus form', () => {
  it('omits empty optional numbers and trims text', () => {
    expect(toCampusInput(campusSchema.parse(valid))).toEqual({
      name: 'Campus 3',
      address: null,
      originLatitude: 10.88,
      originLongitude: 106.8,
    });
    expect(
      toCampusInput(campusSchema.parse({ ...valid, originAltitude: '0', radiusMeters: '450' })),
    ).toMatchObject({ originAltitude: 0, radiusMeters: 450 });
  });

  it('requires the origin and validates ranges', () => {
    const issues = (values: Partial<typeof valid>) =>
      campusSchema.safeParse({ ...valid, ...values }).error?.issues.map((i) => i.message) ?? [];
    expect(issues({ originLatitude: '' })).toEqual(['Latitude is required.']);
    expect(issues({ originLongitude: '200' })).toEqual(['Enter a valid number in range.']);
    expect(issues({ radiusMeters: '0' })).toEqual(['The radius must be between 1 and 50,000 m.']);
    expect(issues({ originAltitude: 'abc' })).toEqual(['Enter a valid number in range.']);
  });

  it('round-trips an existing campus', () => {
    expect(
      toCampusForm({
        id: 'cs-1',
        name: 'CS1',
        address: null,
        originLatitude: 10.7731,
        originLongitude: 106.6598,
        originAltitude: 0,
        radiusMeters: null,
        buildingCount: 3,
      }),
    ).toEqual({
      name: 'CS1',
      address: '',
      originLatitude: '10.7731',
      originLongitude: '106.6598',
      originAltitude: '0',
      radiusMeters: '',
    });
  });
});
