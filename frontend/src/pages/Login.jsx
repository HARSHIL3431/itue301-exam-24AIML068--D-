import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/apiError';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';

export default function Login() {
  const { login, authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  }

  function validate() {
    const errors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!form.password) {
      errors.password = 'Password is required.';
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
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });
      const fallback = loggedInUser.role === 'agent' ? '/agent' : '/dashboard';
      const destination = location.state?.from?.pathname || fallback;
      navigate(destination, { replace: true });
    } catch (err) {
      setApiError(
        getApiErrorMessage(err, 'Login failed. Check your credentials and backend connection.')
      );
    }
  }

  return (
    <div className="auth-container card">
      <h1 className="page-title">Sign In</h1>
      <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
        Access your SwiftParcel customer or agent dashboard.
      </p>

      <form onSubmit={handleSubmit} className="form-stack" noValidate>
        <ErrorMessage message={apiError} />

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
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          value={form.password}
          onChange={handleChange}
          error={fieldErrors.password}
          placeholder="Enter your password"
          required
          rightElement={
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          }
        />

        <Button type="submit" disabled={authLoading}>
          {authLoading ? 'Signing In...' : 'Sign In'}
        </Button>
      </form>

      <p style={{ marginTop: '1rem', fontSize: '0.92rem' }}>
        New to SwiftParcel? <Link to="/register">Register as a customer</Link>
      </p>
    </div>
  );
}
