import { createFileRoute } from "@tanstack/react-router";
import { ShopPage } from "@/components/shop/page";
import { listPublicShelf } from "@/lib/catalog/fns";

export const Route = createFileRoute("/")({
  loader: () => listPublicShelf(),
  staleTime: 0,
  component: Home,
});

function Home() {
  const shelf = Route.useLoaderData();
  return <ShopPage products={shelf.products} categories={shelf.categories} />;
}
