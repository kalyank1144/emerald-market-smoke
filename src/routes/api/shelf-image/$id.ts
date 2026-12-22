import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/shelf-image/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { imageFor } = await import("@/lib/catalog/records.server");
        const image = await imageFor(params.id);
        if (!image) return new Response("Not found", { status: 404 });
        const bytes = Buffer.from(image.data, "base64");
        return new Response(bytes, {
          headers: {
            "content-type": image.content_type,
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
