import { Link } from 'react-router-dom';
import { Compass, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function AccessDeniedPage() {
  return (
    <div className="flex min-h-[65vh] items-center justify-center p-4">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-navy">
          Access Restricted
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Your current role does not have permission to view this page. Contact an
          Administrator if you require elevated access.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button>Return to Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-app-bg p-4">
      <Card className="max-w-md p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Compass className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-semibold text-navy">
          Page Not Found
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          The page you requested does not exist or may have been moved.
        </p>
        <div className="mt-6">
          <Link to="/dashboard">
            <Button>Go to Dashboard</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
