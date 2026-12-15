import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders an accessible main landmark', () => {
  render(<App />);
  expect(screen.getByRole('main')).toBeInTheDocument();
  expect(screen.getByText(/skip to content/i)).toBeInTheDocument();
});
