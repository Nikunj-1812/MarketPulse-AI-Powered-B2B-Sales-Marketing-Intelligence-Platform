import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DemoTrackingProvider } from './DemoTrackingContext';
import { SiteLayout } from './SiteLayout';
import {
  AboutPage,
  ContactPage,
  HomePage,
  PricingPage,
  ProductPage,
} from './Pages';

export default function App() {
  return (
    <DemoTrackingProvider>
      <BrowserRouter>
        <SiteLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product" element={<ProductPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </SiteLayout>
      </BrowserRouter>
    </DemoTrackingProvider>
  );
}
