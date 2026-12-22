import { useState } from "react";
import { categoryImage, type Category, type Product } from "@/data/store";
import { Catalog } from "@/components/shop/catalog";
import { Chapter } from "@/components/shop/chapter";
import { Featured } from "@/components/shop/featured";
import { Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { Hero } from "@/components/shop/hero";
import { ProductDialog } from "@/components/shop/product-dialog";
import { Visit } from "@/components/shop/visit";

export function ShopPage({ products, categories }: { products: Product[]; categories: Category[] }) {
  const [product, setProduct] = useState<Product | null>(null);
  const tiles = categories.map((category) => ({ ...category, image: categoryImage(category, products) }));

  return (
    <>
      <Header />
      <main id="main" className="pb-16 md:pb-0">
        <Hero />
        <Featured products={products} categories={tiles} onOpen={setProduct} />
        <Chapter categories={tiles} />
        <Catalog products={products} categories={tiles} onOpen={setProduct} />
        <Visit />
      </main>
      <Footer />
      <ProductDialog product={product} categories={tiles} onClose={() => setProduct(null)} />
    </>
  );
}
