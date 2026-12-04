import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as GitHub from "@alchemy.run/github";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Redacted from "effect/Redacted";

export default Alchemy.Stack(
  "PandaDocsCI",
  {
    providers: Layer.mergeAll(Cloudflare.providers(), GitHub.providers()),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const { accountId } = yield* yield* Cloudflare.CloudflareEnvironment;
    const zoneId = yield* Config.String("MATTRILEY_TOOLS_ZONE_ID");
    if (!/^[0-9a-f]{32}$/.test(zoneId)) throw new Error("Expected the mattriley.tools zone ID");
    const account = `com.cloudflare.api.account.${accountId}`;
    const token = yield* Cloudflare.ApiToken.AccountApiToken("DeployToken", {
      accountId,
      policies: [
        {
          effect: "allow",
          permissionGroups: ["Workers Scripts Write", "Workers R2 Storage Write", "Secrets Store Write"],
          resources: { [account]: "*" },
        },
        {
          effect: "allow",
          permissionGroups: ["Zone Read", "Workers Routes Write", "DNS Write"],
          resources: { [account]: { [`com.cloudflare.api.account.zone.${zoneId}`]: "*" } },
        },
      ],
    });

    const target = { owner: "matt-riley", repository: "panda-docs", environment: "production" };
    yield* GitHub.Secret("ApiToken", { ...target, name: "CLOUDFLARE_API_TOKEN", value: token.value });
    yield* GitHub.Secret("AccountId", { ...target, name: "CLOUDFLARE_ACCOUNT_ID", value: Redacted.make(accountId) });
  }),
);
