import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import ErrorBoundary from './Components/ErrorBoundary';
import LoadingSpinner from './Components/LoadingSpinner';

// Lazy load components for better performance
const BarberSelection = lazy(() => import('./Components/BarberSelection'));
const ServiceSelection = lazy(() => import('./Components/ServiceSelection'));
const CalendarPage = lazy(() => import('./Components/CalendarPage'));
const ConfirmationPage = lazy(() => import('./Components/ConformationPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/" element={<BarberSelection />} />
          <Route path="/page-2" element={<ServiceSelection />} />
          <Route path="/page-3" element={<CalendarPage />} />
          <Route path="/page-4" element={<ConfirmationPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
