import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { Button } from '../../components/Button';
import { ErrorMessage, messageOf } from '../../components/ErrorMessage';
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
      <aside className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-fuchsia-600/40 blur-3xl" aria-hidden />
        <div className="absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-indigo-600/40 blur-3xl" aria-hidden />
        <Link to="/" className="relative text-2xl font-extrabold">🎟️ TicketCraft</Link>
        <div className="relative space-y-4">
          <p className="text-4xl leading-tight font-extrabold">
            Concerts, conferences,
            <br />
            sports and theatre.
          </p>
          <p className="max-w-md text-slate-300">One place to discover live events and book seats in seconds, with tickets that live in your pocket.</p>
        </div>
        <p className="relative text-sm text-slate-400">Built test-first with care.</p>
      </aside>

      <main className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="animate-rise w-full max-w-sm space-y-5" noValidate>
          <div>
            <p className="mb-6 text-xl font-extrabold lg:hidden">🎟️ TicketCraft</p>
            <h1 className="text-3xl font-extrabold text-slate-900">{text.title}</h1>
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

export const inputClass =
  'w-full rounded-xl border-0 bg-white px-4 py-2.5 text-slate-900 shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-500 focus:outline-none aria-[invalid=true]:ring-rose-400';

export function Field({ label, name, error, children }: { label: string; name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
