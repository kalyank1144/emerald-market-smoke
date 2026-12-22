import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/category-image/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { categoryImageFor } = await import("@/lib/catalog/records.server");
        const image = await categoryImageFor(params.id);
        if (!image) return new Response("Not found", { status: 404 });
        return new Response(Buffer.from(image.data, "base64"), {
          headers: {
            "content-type": image.content_type,
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
