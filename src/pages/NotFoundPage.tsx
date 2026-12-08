import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, EmptyState } from '@/components';
import { APP_ROUTES } from '@/utils';

export function NotFoundPage() {
  return (
    <div className="py-12">
      <EmptyState
        icon={<Compass className="h-6 w-6" />}
        title="Route not found"
        description="The requested CampusPulse AI view does not exist. Return to the Student Dashboard to continue."
        action={
          <Link to={APP_ROUTES.STUDENT_DASHBOARD}>
            <Button>Return to Dashboard</Button>
          </Link>
        }
      />
    </div>
  );
}
