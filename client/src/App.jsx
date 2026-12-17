import { Link, Route, Routes } from 'react-router-dom';
import { ErrorMessage, Loading } from './components/Feedback.jsx';
import Layout from './components/Layout.jsx';
import { useAuth } from './context/useAuth.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';

export default function App() {
  const { user, status, error, restoreSession } = useAuth();

  if (status === 'loading') return <Loading />;
  if (status === 'error') return <ErrorMessage error={error} onRetry={restoreSession} />;
  // The URL is left alone, so signing in returns to the page that was requested.
  if (!user) return <AuthPage />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:id" element={<ProductPage />} />
        <Route
          path="*"
          element={
            <div className="empty">
              <h1>Page not found</h1>
              <Link to="/">Go to the overview</Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
