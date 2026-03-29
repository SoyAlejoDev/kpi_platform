import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { Login } from '../pages/Login';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Card } from '../components/common/Card';

// Wrapper for tests that need router
const renderWithRouter = (component: React.ReactElement) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('Login Page', () => {
  it('renders login form', () => {
    renderWithRouter(<Login />);
    
    expect(screen.getByText('KPI Platform')).toBeDefined();
    expect(screen.getAllByText('Iniciar sesión').length).toBeGreaterThan(0);
    expect(screen.getByText('Email')).toBeDefined();
    expect(screen.getByText('Contraseña')).toBeDefined();
  });

  it('has login button', () => {
    renderWithRouter(<Login />);
    
    const loginButtons = screen.getAllByText('Iniciar sesión');
    expect(loginButtons.length).toBeGreaterThan(0);
    expect(loginButtons[0]).toBeDefined();
  });
});

describe('Button Component', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeDefined();
  });

  it('renders as disabled', () => {
    render(<Button disabled>Disabled Button</Button>);
    expect(screen.getByText('Disabled Button')).toBeDefined();
  });

  it('calls onClick when clicked', async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    await userEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});

describe('Input Component', () => {
  it('renders with placeholder', () => {
    render(<Input placeholder="Enter text" />);
    expect(screen.getByPlaceholderText('Enter text')).toBeDefined();
  });

  it('renders with label', () => {
    render(<Input label="Email" placeholder="Enter email" />);
    expect(screen.getByText('Email')).toBeDefined();
  });

  it('shows error message', () => {
    render(<Input error="This field is required" placeholder="Enter text" />);
    expect(screen.getByText('This field is required')).toBeDefined();
  });
});

describe('Card Component', () => {
  it('renders title', () => {
    render(<Card title="Test Card">Content</Card>);
    expect(screen.getByText('Test Card')).toBeDefined();
  });

  it('renders children', () => {
    render(<Card>Test Content</Card>);
    expect(screen.getByText('Test Content')).toBeDefined();
  });
});
