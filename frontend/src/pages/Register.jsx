import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';

export default function Register() {
  const { register, authLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  }

  function validate() {
    const errors = {};
    if (form.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (form.phone.trim() && !/^[0-9+\-\s]{7,15}$/.test(form.phone.trim())) {
      errors.phone = 'Enter a valid 7-15 digit phone number.';
    }
    if (form.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setApiError(
        getApiErrorMessage(err, 'Unable to complete registration. Ensure the backend API is running.')
      );
    }
  }

  return (
    <div className="auth-container card">
      <h1 className="page-title">Customer Registration</h1>
      <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
        Create a SwiftParcel customer account to book and manage shipments.
      </p>

      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        <ErrorMessage message={apiError} />

        <Input
          label="Full Name"
          name="name"
          type="text"
          value={form.name}
          onChange={handleChange}
          error={fieldErrors.name}
          placeholder="Harshil Thakkar"
          required
        />

        <Input
          label="Email Address"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={fieldErrors.email}
          placeholder="you@example.com"
          required
        />

        <Input
          label="Phone Number (Optional)"
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          error={fieldErrors.phone}
          placeholder="9876543210"
        />

        <Input
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          placeholder="Minimum 6 characters"
          required
        />

        <Input
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={fieldErrors.confirmPassword}
          placeholder="Re-enter password"
          required
        />

        <Button type="submit" disabled={authLoading}>
          {authLoading ? 'Creating Account...' : 'Create Customer Account'}
        </Button>
      </form>

      <p style={{ marginTop: '1rem', fontSize: '0.92rem' }}>
        Already have an account? <Link to="/login">Sign in here</Link>
      </p>
    </div>
  );
}
