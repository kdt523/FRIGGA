import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, test, vi } from 'vitest';
import MovementForm from '../src/components/MovementForm.jsx';

const product = { _id: 'p1', quantity: 10, reorderLevel: 5 };

function setup(response) {
  const fetch = vi.fn(async () => response);
  vi.stubGlobal('fetch', fetch);
  const onRecorded = vi.fn();
  render(<MovementForm product={product} onRecorded={onRecorded} />);
  return { fetch, onRecorded, user: userEvent.setup() };
}

const submit = () => screen.getByRole('button', { name: 'Record movement' });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('previews the new balance and records the movement', async () => {
  const { fetch, onRecorded, user } = setup(Response.json({ movement: {} }, { status: 201 }));
  await user.click(screen.getByLabelText('Receive'));
  await user.type(screen.getByLabelText('Units received'), '4');
  expect(screen.getByText('14')).toBeTruthy();

  await user.click(submit());
  expect(onRecorded).toHaveBeenCalledOnce();
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('/api/products/p1/movements');
  expect(JSON.parse(options.body)).toEqual({ type: 'purchase', quantity: 4, note: '' });
  expect(screen.getByLabelText('Units received').value).toBe('');
});

test('stops an invalid quantity before it reaches the server', async () => {
  const { fetch, user } = setup();
  await user.type(screen.getByLabelText('Units sold'), '1.5');
  await user.click(submit());
  expect(screen.getByText('Enter a whole number')).toBeTruthy();
  expect(fetch).not.toHaveBeenCalled();
});

test('shows the server error on the field and keeps what was typed', async () => {
  const message = 'Only 2 in stock';
  const { onRecorded, user } = setup(
    Response.json({ error: { message, fields: { quantity: message } } }, { status: 409 }),
  );
  await user.type(screen.getByLabelText('Units sold'), '5');
  await user.click(submit());
  expect(screen.getByText(message)).toBeTruthy();
  expect(screen.getByLabelText('Units sold').value).toBe('5');
  expect(onRecorded).not.toHaveBeenCalled();
});
