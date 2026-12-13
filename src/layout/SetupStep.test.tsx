import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { SetupStep } from './SetupStep';

describe('SetupStep', () => {
  it('renders heading, intro and children as a focus target', () => {
    render(
      <SetupStep heading="Create admin account" intro="Choose a username and password.">
        <p>Step fields</p>
      </SetupStep>,
    );

    const heading = screen.getByRole('heading', { level: 2, name: 'Create admin account' });
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveAttribute('data-setup-step-heading', 'true');
    expect(screen.getByText('Choose a username and password.')).toBeInTheDocument();
    expect(screen.getByText('Step fields')).toBeInTheDocument();
  });

  it('omits the intro when not provided', () => {
    render(<SetupStep heading="Only a heading" />);
    expect(screen.getByRole('heading', { name: 'Only a heading' })).toBeInTheDocument();
    expect(screen.queryByText('Choose a username and password.')).not.toBeInTheDocument();
  });

  it('forwards ref to the heading element', () => {
    const ref = createRef<HTMLHeadingElement>();
    render(<SetupStep heading="Ref target" ref={ref} />);

    expect(ref.current).toBe(screen.getByRole('heading', { name: 'Ref target' }));
    expect(ref.current?.tagName).toBe('H2');
  });
});
