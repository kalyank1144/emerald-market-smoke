import { useState, type ComponentProps, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { categoryName, store, type Category } from "@/data/store";
import { Departments } from "@/components/counter/departments";
import {
  counterPassword,
  counterRemove,
  counterSave,
  counterSignIn,
  counterSignOut,
  type CounterProduct,
} from "@/lib/catalog/fns";

type Draft = {
  id?: string;
  name: string;
  category: string;
  price: string;
  blurb: string;
  detail: string;
  confirm: string;
  featured: boolean;
  available: boolean;
  image?: string;
  imageDataUrl?: string;
};

const emptyDraft = (category: string): Draft => ({
  name: "",
  category,
  price: "Ask in store",
  blurb: "",
  detail: "",
  confirm: "",
  featured: false,
  available: true,
});

function messageOf(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong. Try again.";
}

export function CounterDesk({
  signedIn,
  email,
  products,
  categories,
}: {
  signedIn: boolean;
  email: string | null;
  products: CounterProduct[];
  categories: Category[];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);

  async function refresh() {
    await router.invalidate();
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    try {
      await counterSignIn({
        data: { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") },
      });
      await refresh();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    try {
      await counterSignOut();
      setDraft(null);
      await refresh();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  function startEdit(product: CounterProduct) {
    setError("");
    setNotice("");
    setRemoveId(null);
    setDraft({
      id: product.id,
      name: product.name,
      category: product.category,
      price: product.price,
      blurb: product.blurb,
      detail: product.detail,
      confirm: product.confirm ?? "",
      featured: Boolean(product.featured),
      available: product.available,
      image: product.image,
    });
    document.getElementById("product-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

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
    setError("");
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
    setNotice("");
    setPending(true);
    try {
      await counterSave({ data: draft });
      setDraft(null);
      setNotice(draft.id ? "Saved." : "Added to the shelf.");
      await refresh();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  async function remove(id: string) {
    setError("");
    setNotice("");
    setPending(true);
    try {
      await counterRemove({ data: { id } });
      if (draft?.id === id) setDraft(null);
      setRemoveId(null);
      setNotice("Removed from the shelf.");
      await refresh();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    try {
      await counterPassword({
        data: { current: String(form.get("current") ?? ""), next: String(form.get("next") ?? "") },
      });
      formEl.reset();
      setNotice("Password changed.");
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-5">
          <a href="/" className="font-display text-2xl text-ivory">
            {store.name}
          </a>
          <span className="text-xs tracking-[0.22em] text-ember uppercase">Counter</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        {error ? <p className="mb-4 text-sm text-ember">{error}</p> : null}
        {notice ? <p className="mb-4 text-sm text-ivory">{notice}</p> : null}

        {signedIn ? (
          <SignedIn
            email={email}
            products={products}
            draft={draft}
            pending={pending}
            removeId={removeId}
            onSignOut={() => void signOut()}
            categories={categories}
            onAdd={() => {
              setDraft(emptyDraft(categories[0]?.id ?? ""));
              setRemoveId(null);
              setError("");
            }}
            onEdit={startEdit}
            onDraft={setDraft}
            onCancel={() => setDraft(null)}
            onPhoto={onPhoto}
            onSave={(event) => void save(event)}
            onAskRemove={setRemoveId}
            onRemove={(id) => void remove(id)}
            onPassword={(event) => void changePassword(event)}
            onDepartmentsChanged={async () => {
              setError("");
              setNotice("Saved.");
              await refresh();
            }}
          />
        ) : (
          <form onSubmit={(event) => void signIn(event)} className="rounded-card border border-line bg-panel p-6">
            <h1 className="font-display text-4xl text-ivory">Sign in</h1>
            <p className="mt-3 text-sm text-mist">
              The counter keeps the shelf. Visitors only see what you leave on it.
            </p>
            <label className="mt-6 block text-sm text-mist" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              className={fieldClass}
            />
            <label className="mt-4 block text-sm text-mist" htmlFor="password">
              Password
            </label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              required
            />
            <button type="submit" disabled={pending} className={`${primaryClass} mt-6`}>
              {pending ? "Checking…" : "Sign in"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}

function SignedIn({
  email,
  products,
  categories,
  draft,
  pending,
  removeId,
  onSignOut,
  onAdd,
  onEdit,
  onDraft,
  onCancel,
  onPhoto,
  onSave,
  onAskRemove,
  onRemove,
  onPassword,
  onDepartmentsChanged,
}: {
  email: string | null;
  products: CounterProduct[];
  categories: Category[];
  draft: Draft | null;
  pending: boolean;
  removeId: string | null;
  onSignOut: () => void;
  onAdd: () => void;
  onEdit: (product: CounterProduct) => void;
  onDraft: (draft: Draft) => void;
  onCancel: () => void;
  onPhoto: (file: File | undefined) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onAskRemove: (id: string | null) => void;
  onRemove: (id: string) => void;
  onPassword: (event: FormEvent<HTMLFormElement>) => void;
  onDepartmentsChanged: () => Promise<void>;
}) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ivory">The shelf</h1>
          <p className="mt-3 max-w-xl text-sm text-mist">
            Online orders are not turned on. Hide a product to take it off the public page and keep its record.
            {email ? ` Signed in as ${email}.` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onAdd} className={primaryClass}>
            Add a product
          </button>
          <button type="button" onClick={onSignOut} className={ghostClass}>
            Sign out
          </button>
        </div>
      </div>

      <Departments
        categories={categories}
        counts={Object.fromEntries(
          categories.map((category) => [category.id, products.filter((product) => product.category === category.id).length]),
        )}
        onChanged={onDepartmentsChanged}
      />

      {draft ? (
        <form id="product-form" onSubmit={onSave} className="mt-8 rounded-card border border-line bg-panel p-5">
          <h2 className="font-display text-2xl text-ivory">{draft.id ? "Edit product" : "New product"}</h2>
          <label className="mt-4 block text-sm text-mist" htmlFor="name">
            Name
          </label>
          <input
            id="name"
            required
            value={draft.name}
            onChange={(event) => onDraft({ ...draft, name: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="category">
            Category
          </label>
          <select
            id="category"
            value={draft.category}
            onChange={(event) => onDraft({ ...draft, category: event.target.value })}
            className={fieldClass}
          >
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <label className="mt-4 block text-sm text-mist" htmlFor="price">
            Price
          </label>
          <input
            id="price"
            value={draft.price}
            onChange={(event) => onDraft({ ...draft, price: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="blurb">
            Short line
          </label>
          <input
            id="blurb"
            value={draft.blurb}
            onChange={(event) => onDraft({ ...draft, blurb: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="detail">
            Note
          </label>
          <textarea
            id="detail"
            rows={4}
            value={draft.detail}
            onChange={(event) => onDraft({ ...draft, detail: event.target.value })}
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="confirm">
            Still to confirm
          </label>
          <input
            id="confirm"
            value={draft.confirm}
            onChange={(event) => onDraft({ ...draft, confirm: event.target.value })}
            placeholder="Leave blank when the size or variety is settled"
            className={fieldClass}
          />
          <label className="mt-4 block text-sm text-mist" htmlFor="photo">
            Photo
          </label>
          <input
            id="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-describedby="photo-hint"
            onChange={(event) => onPhoto(event.target.files?.[0])}
            className="mt-2 block w-full text-sm text-mist file:mr-3 file:rounded-full file:border-0 file:bg-ember file:px-4 file:py-2 file:text-sm file:text-ink"
          />
          <p id="photo-hint" className="mt-2 text-sm text-mist">
            About 1000 × 1000 pixels. A wider or taller photo is cropped to the middle. JPEG, PNG, or WebP, under 1 MB — a bigger file is not saved.
          </p>
          {draft.imageDataUrl || draft.image ? (
            <img src={draft.imageDataUrl || draft.image} alt="" className="mt-3 h-28 w-28 rounded-card object-cover" />
          ) : null}
          <label className="mt-4 flex items-center gap-2 text-sm text-ivory">
            <input
              type="checkbox"
              checked={draft.available}
              onChange={(event) => onDraft({ ...draft, available: event.target.checked })}
            />
            Show on the public shelf
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm text-ivory">
            <input
              type="checkbox"
              checked={draft.featured}
              onChange={(event) => onDraft({ ...draft, featured: event.target.checked })}
            />
            Front shelf (four at most)
          </label>
          <div className="mt-6 flex gap-2">
            <button type="submit" disabled={pending} className={primaryClass}>
              {pending ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={onCancel} className={ghostClass}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <ul className="mt-8 divide-y divide-line border-y border-line">
        {products.map((product) => (
          <li key={product.id} className="flex flex-wrap items-center gap-3 py-4">
            <img src={product.image} alt="" className="h-14 w-14 rounded-card object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl text-ivory">{product.name}</p>
              <p className="text-sm text-mist">
                {categoryName(product.category, categories)}
                {product.featured ? " · Front shelf" : ""}
                {product.available ? "" : " · Hidden"}
                {product.confirm ? ` · ${product.confirm}` : ""}
              </p>
            </div>
            <button type="button" onClick={() => onEdit(product)} className={ghostClass}>
              Edit
            </button>
            {removeId === product.id ? (
              <>
                <button type="button" onClick={() => onRemove(product.id)} className={primaryClass}>
                  Remove
                </button>
                <button type="button" onClick={() => onAskRemove(null)} className={ghostClass}>
                  Keep
                </button>
              </>
            ) : (
              <button type="button" onClick={() => onAskRemove(product.id)} className={ghostClass}>
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      <a href="/" className="mt-8 inline-block text-sm text-ember">
        View the public shelf
      </a>

      <form onSubmit={onPassword} className="mt-10 rounded-card border border-line bg-panel p-5">
        <h2 className="font-display text-2xl text-ivory">Change password</h2>
        <label className="mt-4 block text-sm text-mist" htmlFor="current">
          Current password
        </label>
        <PasswordInput id="current" name="current" autoComplete="current-password" required />
        <label className="mt-4 block text-sm text-mist" htmlFor="next">
          New password
        </label>
        <PasswordInput
          id="next"
          name="next"
          autoComplete="new-password"
          minLength={8}
          required
        />
        <button type="submit" disabled={pending} className={`${primaryClass} mt-6`}>
          Update password
        </button>
      </form>
    </>
  );
}

function PasswordInput(props: Omit<ComponentProps<"input">, "type" | "className">) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative mt-2">
      <input {...props} type={visible ? "text" : "password"} className={`${fieldClass} !mt-0 pr-12`} />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-controls={props.id}
        onClick={() => setVisible((value) => !value)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-card text-mist outline-none hover:text-ivory focus-visible:text-ember"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </div>
  );
}

const fieldClass =
  "mt-2 w-full rounded-card border border-line bg-ink px-3 py-2 text-base text-ivory outline-none focus:border-ember";
const primaryClass = "press rounded-full bg-ember px-5 py-2 text-sm font-medium text-ink disabled:opacity-60";
const ghostClass = "press rounded-full border border-line px-4 py-2 text-sm text-ivory";
