import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
import { Logo } from '../../components/Logo';
import { Field, inputClass } from '../../components/Field';
import { useAuth } from './AuthContext';

type Mode = 'login' | 'register';

const copy = {
  login: { title: 'Welcome back', subtitle: 'Log in to book your next experience.', action: 'Log in' },
  register: { title: 'Create your account', subtitle: 'Join in seconds. Your next show is waiting.', action: 'Create account' },
};

export function AuthPage({ mode }: { mode: Mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const text = copy[mode];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.details) {
        setFieldErrors(Object.fromEntries(err.details.map((d) => [d.field, d.message])));
      }
      setError(messageOf(err));
    } finally {
      setSubmitting(false);
    }
  }

  const field = (name: keyof typeof form) => ({
    id: name,
    name,
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }),
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': fieldErrors[name] ? `${name}-error` : undefined,
  });

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden border-r border-brand-100 bg-brand-50 p-12 lg:flex lg:flex-col lg:justify-between">
        <Link to="/">
          <Logo />
        </Link>
        <div className="space-y-4">
          <p className="font-display text-4xl leading-tight font-semibold text-brand-600">
            Concerts, conferences,
            <br />
            sports and theatre.
          </p>
          <p className="max-w-md text-slate-600">Find a live event, book your seats and keep the ticket on your phone.</p>
        </div>
        <p className="text-sm text-slate-500">Simple booking, no double-sold seats.</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="animate-rise w-full max-w-sm space-y-5" noValidate>
          <div>
            <p className="mb-6 lg:hidden">
              <Logo />
            </p>
            <h1 className="text-3xl font-semibold text-brand-600">{text.title}</h1>
            <p className="mt-1 text-slate-500">{text.subtitle}</p>
          </div>

          {mode === 'register' && (
            <Field label="Full name" error={fieldErrors.name} name="name">
              <input {...field('name')} autoComplete="name" required className={inputClass} />
            </Field>
          )}
          <Field label="Email" error={fieldErrors.email} name="email">
            <input {...field('email')} type="email" autoComplete="email" required className={inputClass} />
          </Field>
          <Field label="Password" error={fieldErrors.password} name="password">
            <input
              {...field('password')}
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 8 : undefined}
              className={inputClass}
            />
          </Field>

          <ErrorMessage message={error} />
          <Button type="submit" className="w-full" loading={submitting}>
            {text.action}
          </Button>

          <p className="text-center text-sm text-slate-500">
            {mode === 'login' ? (
              <>New here? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create an account</Link></>
            ) : (
              <>Already have an account? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Log in</Link></>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}
