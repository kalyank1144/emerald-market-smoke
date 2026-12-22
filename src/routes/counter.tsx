import { createFileRoute } from "@tanstack/react-router";
import { CounterDesk } from "@/components/counter/desk";
import { counterState } from "@/lib/catalog/fns";

export const Route = createFileRoute("/counter")({
  loader: () => counterState(),
  staleTime: 0,
  component: CounterPage,
});

function CounterPage() {
  const state = Route.useLoaderData();
  return (
    <CounterDesk
      signedIn={state.signedIn}
      email={state.email}
      products={state.products}
      categories={state.categories}
    />
  );
}
