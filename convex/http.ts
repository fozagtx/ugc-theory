import { registerStaticRoutes } from "@convex-dev/static-hosting";
import { httpRouter } from "convex/server";
import { components } from "./_generated/api";
import { httpAction } from "./_generated/server";

const http = httpRouter();

// Next.js exports /studio as studio.html, and the static host only matches exact file names.
for (const path of ["/studio", "/browse", "/library"]) {
  http.route({
    path,
    method: "GET",
    handler: httpAction(async (_ctx, request) => {
      const page = await fetch(new URL(`${path}.html`, request.url));
      return new Response(page.body, {
        status: page.status,
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
      });
    }),
  });
}
registerStaticRoutes(http, components.staticHosting);

export default http;
