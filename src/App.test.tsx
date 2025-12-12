
import { render } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import React from 'react';
import { App } from '@/App';
import { AppProvider } from '@/context/AppProvider';

describe('App Smoke Test', () => {
  it('renders without crashing', () => {
    const { container } = render(
      <AppProvider>
        <App />
      </AppProvider>
    );
    expect(container).toBeTruthy();
  });
});
