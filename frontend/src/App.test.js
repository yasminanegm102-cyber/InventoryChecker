import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

describe('Authentication UI', () => {
  test('renders login form by default', () => {
    render(<App />);
    expect(screen.getByPlaceholderText(/Username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  test('renders register form when toggled', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /create an account/i }));
    expect(screen.getByPlaceholderText(/Username/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /register/i })).toBeInTheDocument();
  });
});

describe('Inventory UI', () => {
  test('renders inventory table and add item form', async () => {
    render(<App />);
    // Switch to register and login a user (simulate registration)
    fireEvent.click(screen.getByRole('button', { name: /create an account/i }));
    fireEvent.change(screen.getByPlaceholderText(/Username/i), { target: { value: 'testuser2' } });
    fireEvent.change(screen.getByPlaceholderText(/Email/i), { target: { value: 'testuser2@example.com' } });
    fireEvent.change(screen.getByPlaceholderText(/Password/i), { target: { value: 'Password1!' } });
    fireEvent.click(screen.getByRole('button', { name: /register/i }));
    // Switch back to login
    fireEvent.click(screen.getByRole('button', { name: /back to login/i }));
    fireEvent.change(screen.getByPlaceholderText(/Username/i), { target: { value: 'testuser2' } });
    fireEvent.change(screen.getByPlaceholderText(/Password/i), { target: { value: 'Password1!' } });
    fireEvent.click(screen.getByRole('button', { name: /login/i }));
    // Wait for dashboard to appear
    const dashboards = await screen.findAllByText(/Dashboard/i);
    expect(dashboards.length).toBeGreaterThan(0);
    // Switch to Inventory page by clicking the correct sidebar link using getAllByText and index
    const inventorySidebarLinks = screen.getAllByText(/^Inventory$/i);
    // The sidebar link is the second occurrence (first is the sidebar title)
    fireEvent.click(inventorySidebarLinks[1]);
    expect(screen.getByText(/Inventory Items/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Description/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add/i })).toBeInTheDocument();
  });
});
