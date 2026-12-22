import { useState, type FormEvent } from "react";
import type { Category } from "@/data/store";
import { counterRemoveCategory, counterSaveCategory } from "@/lib/catalog/fns";

type Draft = { id?: string; name: string; blurb: string; image?: string; imageDataUrl?: string };

function messageOf(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Try again.";
}

export function Departments({
  categories,
  counts,
  onChanged,
}: {
  categories: Category[];
  counts: Record<string, number>;
  onChanged: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function onPhoto(file: File | undefined) {
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setError("Use a JPEG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 1_200_000) {
      setError("That photo is too large. Use one under about 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setDraft((current) => (current ? { ...current, imageDataUrl: result } : current));
    };
    reader.readAsDataURL(file);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    setError("");
    setPending(true);
    try {
      await counterSaveCategory({ data: draft });
      setDraft(null);
      await onChanged();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  async function remove(id: string) {
    setError("");
    setPending(true);
    try {
      await counterRemoveCategory({ data: { id } });
      setRemoveId(null);
      if (draft?.id === id) setDraft(null);
      await onChanged();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-3xl text-ivory">Departments</h2>
        <button
          type="button"
          className={ghostClass}
          onClick={() => {
            setError("");
            setDraft({ name: "", blurb: "" });
          }}
        >
          Add a department
        </button>
      </div>
      <p className="mt-2 max-w-xl text-sm text-mist">
        A new department shows up on the public shelf. Remove one only after its products are gone.
      </p>
      {error ? <p className="mt-3 text-sm text-ember">{error}</p> : null}
      {draft ? (
        <form onSubmit={(event) => void save(event)} className="mt-4 rounded-card border border-line bg-panel p-5">
          <h3 className="font-display text-2xl text-ivory">{draft.id ? "Edit department" : "New department"}</h3>
          <label className="mt-4 block text-sm text-mist" htmlFor="dept-name">
            Name
          </label>
          <input
            id="dept-name"
            required
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="dept-blurb">
            Short line
          </label>
          <input
            id="dept-blurb"
            value={draft.blurb}
            onChange={(event) => setDraft({ ...draft, blurb: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="dept-photo">
            Photo
          </label>
          <input
            id="dept-photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="dept-photo-hint"
            onChange={(event) => onPhoto(event.target.files?.[0])}
            className="mt-2 block w-full text-sm text-mist file:mr-3 file:rounded-full file:border-0 file:bg-ember file:px-4 file:py-2 file:text-sm file:text-ink"
          />
          <p id="dept-photo-hint" className="mt-2 text-sm text-mist">
            About 1000 × 1000 pixels. A wider or taller photo is cropped to the middle. JPEG, PNG, or WebP, under 1 MB — a bigger file is not saved.
          </p>
          {draft.imageDataUrl || draft.image ? (
            <img src={draft.imageDataUrl || draft.image} alt="" className="mt-3 h-28 w-28 rounded-card object-cover" />
          ) : null}
          <div className="mt-6 flex gap-2">
            <button type="submit" disabled={pending} className={primaryClass}>
              {pending ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setDraft(null)} className={ghostClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {categories.map((category) => (
          <li key={category.id} className="flex flex-wrap items-center gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl text-ivory">{category.name}</p>
              <p className="text-sm text-mist">
                {counts[category.id] ?? 0} on the shelf
                {category.blurb ? ` · ${category.blurb}` : ""}
              </p>
            </div>
            <button
              type="button"
              className={ghostClass}
              onClick={() =>
                setDraft({ id: category.id, name: category.name, blurb: category.blurb, image: category.image })
              }
            >
              Edit
            </button>
            {removeId === category.id ? (
              <>
                <button type="button" className={primaryClass} onClick={() => void remove(category.id)}>
                  Remove
                </button>
                <button type="button" className={ghostClass} onClick={() => setRemoveId(null)}>
                  Keep
                </button>
              </>
            ) : (
              <button type="button" className={ghostClass} onClick={() => setRemoveId(category.id)}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const fieldClass =
  "mt-2 w-full rounded-card border border-line bg-ink px-3 py-2 text-base text-ivory outline-none focus:border-ember";
const primaryClass = "press rounded-full bg-ember px-5 py-2 text-sm font-medium text-ink disabled:opacity-60";
const ghostClass = "press rounded-full border border-line px-4 py-2 text-sm text-ivory";
