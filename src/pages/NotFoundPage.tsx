import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Unknown routes land here (real HTTP 404s are a Phase 16 hosting concern). */
export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md p-6 text-center">
      <Card>
        <CardHeader className="items-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <CardTitle className="mt-2 text-xl">Page not found</CardTitle>
          <CardDescription>This section doesn’t exist — maybe check the navigation.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link to="/" className={buttonVariants()}>
            Back to Dashboard
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
