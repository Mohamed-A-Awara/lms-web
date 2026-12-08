import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';

export function TeachNew() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const course = await api.createCourse({
        title: title.trim(),
        description: description.trim(),
      });
      navigate(`/teach/${course.id}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the course');
      setBusy(false);
    }
  }

  return (
    <div className="shell max-w-xl py-14">
      <Link to="/teach" className="text-[13px] text-ink-400 hover:text-ink-700">
        ← Teaching
      </Link>

      <h1 className="mt-6 text-3xl font-semibold">New course</h1>
      <p className="mt-2 text-[14px] leading-7 text-ink-500">
        It starts as a draft. Nobody sees it in the catalog until you publish it, and you can add
        lessons and a quiz first.
      </p>

      <form className="mt-8 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <TextField
          label="Course title"
          required
          minLength={3}
          maxLength={140}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Practical CSS layout"
        />
        <TextAreaField
          label="Description"
          required
          maxLength={1000}
          hint="One or two sentences on what someone walks away with."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What the course covers and who it is for."
        />
        {error ? <p className="text-[12.5px] text-red-600">{error}</p> : null}
        <Button type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create draft'}
        </Button>
      </form>
    </div>
  );
}
