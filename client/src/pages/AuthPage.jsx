import { useState } from 'react';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/useAuth.js';
import { useForm } from '../hooks/useForm.js';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const isLogin = mode === 'login';

  return (
    <main className="auth">
      <div className="auth-card">
        <p className="brand">StockRoom</p>
        <h1>{isLogin ? 'Sign in' : 'Create your account'}</h1>
        <p className="muted">Know what is on the shelf, and what to order next.</p>
        {/* The key gives each mode its own form, so errors do not carry over. */}
        <AuthForm key={mode} mode={mode} />
        <p>
          {isLogin ? 'New here?' : 'Already have an account?'}{' '}
          <button
            type="button"
            className="button-link"
            onClick={() => setMode(isLogin ? 'register' : 'login')}
          >
            {isLogin ? 'Create an account' : 'Sign in'}
          </button>
        </p>
      </div>
    </main>
  );
}

function AuthForm({ mode }) {
  const { signIn } = useAuth();
  const isLogin = mode === 'login';
  const initialValues = { email: '', password: '', ...(!isLogin && { name: '' }) };
  const form = useForm(initialValues, (values) => signIn(mode, values));

  return (
    <form onSubmit={form.handleSubmit} noValidate>
      {!isLogin && <Field label="Your name" autoComplete="name" {...form.field('name')} />}
      <Field label="Email" type="email" autoComplete="email" {...form.field('email')} />
      <Field
        label="Password"
        type="password"
        autoComplete={isLogin ? 'current-password' : 'new-password'}
        hint={isLogin ? undefined : 'At least 8 characters'}
        {...form.field('password')}
      />
      {form.formError && (
        <p className="form-error" role="alert">
          {form.formError}
        </p>
      )}
      <button type="submit" className="button button-primary" disabled={form.submitting}>
        {isLogin ? 'Sign in' : 'Create account'}
      </button>
    </form>
  );
}
