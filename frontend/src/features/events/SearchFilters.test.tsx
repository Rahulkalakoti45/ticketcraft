import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchFilters } from './SearchFilters';

describe('SearchFilters', () => {
  it('selects a category and toggles it off on a second click', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SearchFilters filters={{}} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    expect(onChange).toHaveBeenLastCalledWith({ category: 'SPORTS' });

    rerender(<SearchFilters filters={{ category: 'SPORTS' }} onChange={onChange} />);
    expect(screen.getByRole('button', { name: /sports/i })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: /sports/i }));
    expect(onChange).toHaveBeenLastCalledWith({ category: '' });
  });

  it('clears every filter', async () => {
    const onChange = vi.fn();
    render(<SearchFilters filters={{ q: 'rock', maxPrice: '500' }} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(onChange).toHaveBeenCalledWith({});
  });
});
