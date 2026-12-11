import { render, screen } from '@testing-library/react';
import { Field, inputClass } from './Field';

describe('Field', () => {
  it('labels its input', () => {
    render(
      <Field label="Email" name="email">
        <input id="email" className={inputClass} />
      </Field>,
    );

    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('shows an error message only when there is one', () => {
    const { rerender } = render(
      <Field label="Email" name="email">
        <input id="email" />
      </Field>,
    );
    expect(screen.queryByText('Enter a valid email')).not.toBeInTheDocument();

    rerender(
      <Field label="Email" name="email" error="Enter a valid email">
        <input id="email" />
      </Field>,
    );
    expect(screen.getByText('Enter a valid email')).toHaveAttribute('id', 'email-error');
  });
});
