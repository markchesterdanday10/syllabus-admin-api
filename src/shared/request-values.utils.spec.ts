import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ApiError } from './errors.utils.ts';
import {
  calendarDate,
  email,
  newPassword,
  oneOf,
  parseBody,
  parseChanges,
  secret,
  text,
} from './request-values.utils.ts';

const person = z.object({
  name: text(10),
  email,
  password: newPassword,
  role: oneOf(['faculty', 'administrator']),
});
const valid = { name: 'Rowan', email: 'a@b.co', password: '12345678', role: 'faculty' };

function problem(read: () => unknown) {
  try {
    read();
  } catch (error) {
    if (error instanceof ApiError) {
      return { status: error.status, ...error.body };
    }
    throw error;
  }
  throw new Error('Nothing was refused.');
}
const wrongFields = (body: unknown) => problem(() => parseBody(person, body)).fieldErrors;

describe('parseBody', () => {
  it('tidies text and emails, keeps passwords as sent and drops unknown fields', () => {
    const body = {
      name: ' Rowan ',
      email: ' Rowan@Example.com ',
      password: ' spaces ok ',
      role: 'faculty',
      admin: true,
    };
    expect(parseBody(person, body)).toEqual({
      name: 'Rowan',
      email: 'rowan@example.com',
      password: ' spaces ok ',
      role: 'faculty',
    });
  });

  it('names every wrong field once, with a message people can act on', () => {
    expect(wrongFields({})).toEqual({
      name: 'This field is required.',
      email: 'Enter a valid email address.',
      password: 'Use 8 to 128 characters.',
      role: 'Use one of: faculty, administrator.',
    });
    expect(wrongFields({ ...valid, name: '   ', role: 'dean' })).toEqual({
      name: 'This field is required.',
      role: 'Use one of: faculty, administrator.',
    });
    expect(wrongFields({ ...valid, name: 'x'.repeat(11) })).toEqual({
      name: 'Use at most 10 characters.',
    });
  });

  it.each([null, 5, {}, ['a@b.co'], { $ne: '' }])('refuses %j where text is expected', (value) => {
    expect(wrongFields({ name: value, email: value, password: value, role: value })).toEqual({
      name: 'This field is required.',
      email: 'Enter a valid email address.',
      password: 'Use 8 to 128 characters.',
      role: 'Use one of: faculty, administrator.',
    });
  });

  it.each([undefined, null, 'text', 5, [valid]])('refuses %j as a body', (body) => {
    expect(problem(() => parseBody(person, body))).toEqual({
      status: 422,
      code: 'validation-failed',
      message: 'The request body must be a JSON object.',
      fieldErrors: {},
    });
  });

  it('refuses a very long email at once', () => {
    const start = performance.now();
    expect(wrongFields({ ...valid, email: `a@${'.'.repeat(90_000)}@` })).toHaveProperty('email');
    expect(performance.now() - start).toBeLessThan(500);
  });

  it('has no length rules for a password that is only compared', () => {
    const login = z.object({ password: secret });
    expect(parseBody(login, { password: 'x' })).toEqual({ password: 'x' });
    expect(problem(() => parseBody(login, { password: '' })).fieldErrors).toHaveProperty(
      'password',
    );
  });
});

describe('calendarDate', () => {
  const read = (day: unknown) => parseBody(z.object({ day: calendarDate }), { day });

  it.each(['2030-08-01', '2028-02-29', ' 2030-12-31 '])('accepts %j', (day) => {
    expect(read(day)).toEqual({ day: day.trim() });
  });

  it.each([
    '2030-02-30',
    '2027-02-29',
    '2030-13-01',
    '2030-8-1',
    '08/01/2030',
    '2030-08-01T00:00:00Z',
    '',
    null,
    20300801,
  ])('refuses %j', (day) => {
    expect(problem(() => read(day)).fieldErrors).toEqual({
      day: 'Enter a valid date as YYYY-MM-DD.',
    });
  });
});

describe('parseChanges', () => {
  it('returns only the supplied fields', () => {
    expect(parseChanges(person, { name: ' Sam ', other: 1 })).toEqual({ name: 'Sam' });
  });

  it('needs at least one known field', () => {
    expect(problem(() => parseChanges(person, { other: 1 })).message).toBe(
      'Provide at least one field to change.',
    );
  });

  it('refuses a supplied field that is empty', () => {
    expect(problem(() => parseChanges(person, { name: null })).fieldErrors).toEqual({
      name: 'This field is required.',
    });
  });
});
