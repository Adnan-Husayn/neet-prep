import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { db } from '@/db/database';
import { ImagePlus, Shapes } from 'lucide-react';
import type { Diagram } from '@/types/content';

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

/**
 * Diagram library (spec Section 15): seeded schematic SVGs plus the user's
 * own imported images, stored as data URLs in IndexedDB.
 */
export default function DiagramList() {
  const navigate = useNavigate();
  const [diagrams, setDiagrams] = useState<Diagram[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void db.diagrams.toArray().then(setDiagrams);
  }, []);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (PNG or JPEG).');
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setError('That image is larger than 5 MB — please use a smaller one.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setError('Could not read that image. Please try another file.');
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) {
        setError('Could not read that image. Please try another file.');
        return;
      }
      const id = crypto.randomUUID();
      const base = file.name.replace(/\.[^.]+$/, '') || 'Imported diagram';
      await db.diagrams.add({
        id,
        title: base,
        category: 'biology',
        svg: '',
        imageDataUrl: dataUrl,
        labels: [],
        explanation: 'Your imported diagram. Add labels by clicking positions on the image, then practise them.',
        facts: [],
        linkedQuestionIds: [],
        isUserImport: true,
      });
      const all = await db.diagrams.toArray();
      setDiagrams(all);
      navigate(id);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Diagrams</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Study labelled schematics, add your own images, and practise identifying labels.
          </p>
        </div>
        <Button onClick={() => fileRef.current?.click()}>
          <ImagePlus className="mr-2 h-4 w-4" aria-hidden /> Import image
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={onFile}
          aria-label="Import a diagram image"
        />
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm" role="alert">
          {error}
        </p>
      )}

      {!diagrams ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : diagrams.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <Shapes className="h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="max-w-sm text-sm text-muted-foreground">
              No diagrams yet. Import an image from your textbook or notes to start labelling it.
            </p>
            <Button onClick={() => fileRef.current?.click()}>
              <ImagePlus className="mr-2 h-4 w-4" aria-hidden /> Import your first image
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {diagrams.map((d) => (
            <Link
              key={d.id}
              to={d.id}
              className="group block overflow-hidden rounded-xl border bg-card shadow-sm transition hover:shadow focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={`${d.title}: ${d.labels.length} labels`}
            >
              <div className="aspect-video w-full overflow-hidden bg-muted/40">
                {d.imageDataUrl ? (
                  <img src={d.imageDataUrl} alt="" className="h-full w-full object-cover" aria-hidden />
                ) : (
                  <div
                    className="h-full w-full [&_svg]:h-full [&_svg]:w-full"
                    dangerouslySetInnerHTML={{ __html: d.svg }}
                    aria-hidden
                  />
                )}
              </div>
              <div className="p-4">
                <p className="truncate font-semibold">{d.title}</p>
                <div className="mt-2 flex gap-2">
                  <Badge variant="secondary" className="capitalize">{d.category}</Badge>
                  {d.isUserImport && <Badge variant="outline">Your import</Badge>}
                  <Badge variant="outline">{d.labels.length} labels</Badge>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
