import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the picture when there is a link', () => {
    const { container } = render(<Avatar name="Nguyen Van A" src="https://example.test/a.jpg" />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.test/a.jpg');
  });

  it('falls back to the initials when the link does not load', () => {
    const { container } = render(
      <Avatar name="Nguyen Van A" src="https://example.test/expired.jpg" />,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('NV');
  });

  it('shows the initials without a link', () => {
    const { container } = render(<Avatar name="Nguyen Van A" src={null} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('NV');
  });
});
