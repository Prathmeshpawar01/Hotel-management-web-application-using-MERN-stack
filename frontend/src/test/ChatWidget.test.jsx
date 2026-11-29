import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../api/aiApi', () => ({
  getAiStatus: vi.fn(async () => ({ configured: true })),
  // A reply that tries to inject HTML must appear as plain text.
  sendChat: vi.fn(async () => ({ reply: '<img src=x onerror="alert(1)"> We have a pool.', checkedAvailability: false })),
}));

const { default: ChatWidget } = await import('../components/ai/ChatWidget');
const { sendChat } = await import('../api/aiApi');

describe('ChatWidget', () => {
  it('sends the conversation and shows replies as plain text, never HTML', async () => {
    const user = userEvent.setup();
    const { container } = render(<ChatWidget />);

    await user.click(screen.getByRole('button', { name: /ask the hotel/i }));
    await user.type(screen.getByLabelText('Your question'), 'Do you have a pool?');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText(/We have a pool\./)).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();

    // The welcome message is not sent; the conversation starts with the guest.
    expect(sendChat).toHaveBeenCalledWith([{ role: 'user', content: 'Do you have a pool?' }]);
  });
});
