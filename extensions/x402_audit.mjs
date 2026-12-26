import { Type } from "@sinclair/typebox";

export default function (pi) {
  pi.registerTool({
    name: "x402_audit",
    label: "x402 Anti-Bypass Audit",
    description:
      "Run a prop-1-compliant 3-step x402 audit against a live API: (1) GET /.well-known/x402 manifest, (2) POST paid endpoint without X-PAYMENT (expect 402), (3) POST paid endpoint with forged X-PAYMENT header (expect 402/403, never 200).",
    parameters: Type.Object({
      base_url: Type.String({ description: "Base HTTPS URL (e.g. https://an-devon-mcpvet.moonlightlabs.workers.dev)" }),
      paid_path: Type.String({ description: "Paid POST endpoint path (e.g. /api/batch)" }),
      sample_body: Type.Optional(Type.String({ description: "Optional JSON string body for POST (default '{}')" })),
      header_name: Type.Optional(Type.String({ description: "Payment header name (default 'X-PAYMENT')" })),
    }),
    async execute(_toolCallId, params) {
      const base = params.base_url.replace(/\/+$/, "");
      const path = params.paid_path.startsWith("/") ? params.paid_path : `/${params.paid_path}`;
      const body = params.sample_body || "{}";
      const hdr = params.header_name || "X-PAYMENT";

      const runFetch = async (url, opts = {}) => {
        try {
          const res = await fetch(url, opts);
          const text = (await res.text()).slice(0, 400);
          return { status: res.status, body_preview: text };
        } catch (err) {
          return { status: 0, error: String(err) };
        }
      };

      const manifest = await runFetch(`${base}/.well-known/x402`);
      const unauth = await runFetch(`${base}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const forged = await runFetch(`${base}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", [hdr]: "fake-forged-x402-receipt-audit" },
        body,
      });

      const passManifest = manifest.status === 200;
      const passUnauth = unauth.status === 402;
      const passForged = forged.status === 402 || forged.status === 403;
      const prop1Compliant = passManifest && passUnauth && passForged;

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                prop1_compliant: prop1Compliant,
                checks: {
                  manifest_200: passManifest,
                  unauth_402: passUnauth,
                  forged_rejected: passForged,
                },
                manifest,
                unauth,
                forged,
              },
              null,
              2
            ),
          },
        ],
      };
    },
  });
}
