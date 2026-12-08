import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { hubService, parcelService } from '../services/api';
import { estimateParcelCharge, formatCurrency } from '../utils/pricing';
import { getApiErrorMessage } from '../utils/apiError';
import DashboardLayout from '../components/layout/DashboardLayout';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import ErrorMessage from '../components/common/ErrorMessage';

const INITIAL_FORM = {
  originHub: '',
  destinationHub: '',
  recipientName: '',
  recipientPhone: '',
  deliveryAddress: '',
  weightKg: '1',
  serviceType: 'Standard',
};

export default function BookParcel() {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadHubs() {
      setHubsLoading(true);
      setHubsError('');
      try {
        const res = await hubService.getHubs();
        if (active) {
          setHubs(res.data || []);
        }
      } catch (err) {
        if (active) {
          setHubsError(getApiErrorMessage(err, 'Unable to load courier hubs from backend API.'));
        }
      } finally {
        if (active) setHubsLoading(false);
      }
    }
    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: '' }));
  }

  function validate() {
    const errors = {};
    if (!form.originHub) errors.originHub = 'Select an origin hub.';
    if (!form.destinationHub) errors.destinationHub = 'Select a destination hub.';
    if (form.originHub && form.destinationHub && form.originHub === form.destinationHub) {
      errors.destinationHub = 'Destination hub must differ from origin hub.';
    }
    if (form.recipientName.trim().length < 2) {
      errors.recipientName = 'Recipient name must be at least 2 characters.';
    }
    if (!/^[0-9+\-\s]{7,15}$/.test(form.recipientPhone.trim())) {
      errors.recipientPhone = 'Enter a valid 7-15 digit phone number.';
    }
    if (form.deliveryAddress.trim().length < 5) {
      errors.deliveryAddress = 'Delivery address must be at least 5 characters.';
    }
    const weight = Number(form.weightKg);
    if (!Number.isFinite(weight) || weight < 0.1 || weight > 1000) {
      errors.weightKg = 'Weight must be between 0.1 and 1000 kg.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError('');
    setBookedParcel(null);

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await parcelService.createParcel({
        originHub: form.originHub,
        destinationHub: form.destinationHub,
        recipientName: form.recipientName.trim(),
        recipientPhone: form.recipientPhone.trim(),
        deliveryAddress: form.deliveryAddress.trim(),
        weightKg: Number(form.weightKg),
        serviceType: form.serviceType,
      });
      setBookedParcel(res.data);
      setForm(INITIAL_FORM);
    } catch (err) {
      setSubmitError(
        getApiErrorMessage(err, 'Parcel booking failed. Verify backend connection and input values.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  const hubOptions = hubs.map((h) => ({
    value: h._id,
    label: `${h.name} (${h.code}) — ${h.city}`,
  }));

  const estimatedCharge = estimateParcelCharge(form.weightKg, form.serviceType);

  return (
    <DashboardLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Enter shipment details below. Final charges are computed by the server upon booking.
          </p>
        </div>
      </div>

      {bookedParcel && (
        <div className="alert alert-success" style={{ marginBottom: '1.25rem' }}>
          <strong>Parcel Booked!</strong> Tracking ID:{' '}
          <strong>{bookedParcel.trackingId}</strong> &bull; Verified Backend Charge:{' '}
          <strong>{formatCurrency(bookedParcel.charge)}</strong> &bull;{' '}
          <Link to={`/track?trackingId=${encodeURIComponent(bookedParcel.trackingId)}`}>
            Track Parcel
          </Link>{' '}
          &bull; <Link to="/my-parcels">View My Parcels</Link>
        </div>
      )}

      {!hubsLoading && !hubsError && hubs.length === 0 && (
        <div className="alert alert-info" style={{ marginBottom: '1.25rem' }}>
          No active courier hubs are currently available. Seed hubs in the backend before booking.
        </div>
      )}

      <div className="booking-layout">
        <form onSubmit={handleSubmit} className="card form-stack" noValidate>
          <ErrorMessage message={hubsError} />
          <ErrorMessage message={submitError} />

          <div className="form-grid-2">
            <Select
              label="Origin Hub"
              name="originHub"
              value={form.originHub}
              onChange={handleChange}
              options={hubOptions}
              placeholder={hubsLoading ? 'Loading hubs...' : 'Select origin hub'}
              error={fieldErrors.originHub}
              disabled={hubsLoading}
              required
            />

            <Select
              label="Destination Hub"
              name="destinationHub"
              value={form.destinationHub}
              onChange={handleChange}
              options={hubOptions}
              placeholder={hubsLoading ? 'Loading hubs...' : 'Select destination hub'}
              error={fieldErrors.destinationHub}
              disabled={hubsLoading}
              required
            />
          </div>

          <div className="form-grid-2">
            <Input
              label="Recipient Name"
              name="recipientName"
              value={form.recipientName}
              onChange={handleChange}
              error={fieldErrors.recipientName}
              placeholder="Riya Patel"
              required
            />

            <Input
              label="Recipient Phone"
              name="recipientPhone"
              type="tel"
              value={form.recipientPhone}
              onChange={handleChange}
              error={fieldErrors.recipientPhone}
              placeholder="9876543210"
              required
            />
          </div>

          <Input
            label="Delivery Address"
            name="deliveryAddress"
            value={form.deliveryAddress}
            onChange={handleChange}
            error={fieldErrors.deliveryAddress}
            placeholder="12 CG Road, Navrangpura, Ahmedabad"
            required
          />

          <div className="form-grid-2">
            <Input
              label="Weight (kg)"
              name="weightKg"
              type="number"
              step="0.1"
              min="0.1"
              max="1000"
              value={form.weightKg}
              onChange={handleChange}
              error={fieldErrors.weightKg}
              required
            />

            <Select
              label="Service Type"
              name="serviceType"
              value={form.serviceType}
              onChange={handleChange}
              options={[
                { value: 'Standard', label: 'Standard (Base: 50 + 20/kg)' },
                { value: 'Express', label: 'Express (1.5x Standard)' },
              ]}
              required
            />
          </div>

          <Button type="submit" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
          </Button>
        </form>

        <aside className="charge-box" aria-label="Estimated parcel charge">
          <h3>Estimated Charge</h3>
          <div className="charge-amount">{formatCurrency(estimatedCharge)}</div>
          <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginBottom: '0.75rem' }}>
            Service: <strong>{form.serviceType}</strong> &bull; Weight:{' '}
            <strong>{Number(form.weightKg) > 0 ? form.weightKg : 0} kg</strong>
          </p>
          <p style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>
            Estimate formula: Standard = 50 + (20 &times; kg); Express = 1.5&times; Standard.
            Authoritative charge is calculated independently by the Express backend.
          </p>
        </aside>
      </div>
    </DashboardLayout>
  );
}
