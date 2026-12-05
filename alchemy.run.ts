import * as Alchemy from "alchemy";
import { AlchemyContext } from "alchemy/AlchemyContext";
import * as Command from "alchemy/Command";
import * as Output from "alchemy/Output";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";

export default Alchemy.Stack(
  "MyApp",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const bucket = yield* Cloudflare.R2.Bucket("Bucket", {
      domains: [{ name: "panda-media.mattriley.tools" }],
    });
    const { dev } = yield* AlchemyContext;
    const media = dev ? undefined : yield* Command.Exec("DemoMedia", {
      command: "bash video/demo/upload.sh",
      env: { PANDA_MEDIA_BUCKET: bucket.bucketName },
      memo: { include: ["video/manifest.json", "video/demo/upload.sh", "video/demo/panda-demo.mp4", "video/demo/poster.jpg"] },
    });
    const site = yield* Cloudflare.Website.StaticSite("Docs", {
      // The build depends on successful publication of the objects its player references.
      command: media ? Output.map(media.hash, () => "pnpm build") : "pnpm build",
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
