import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";

export default Alchemy.Stack(
  "MyApp",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const bucket = yield* Cloudflare.R2.Bucket("Bucket");
    const site = yield* Cloudflare.Website.StaticSite("Docs", {
      command: "pnpm build",
      outdir: "dist",
      domain: "panda.mattriley.tools",
      workersDev: false,
      assets: {
        htmlHandling: "force-trailing-slash",
        notFoundHandling: "404-page",
      },
    });

    return {
      bucketName: bucket.bucketName,
      url: site.url,
    };
  }),
);
