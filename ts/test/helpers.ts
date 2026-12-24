import type { FetchLike } from "../src/client.js";

export interface Recorded {
  url: string;
  method?: string;
  headers: Record<string, string>;
}

export function mockFetch(
  responder: (url: string, init?: RequestInit) => Response | Promise<Response>,
): { fetch: FetchLike; calls: Recorded[] } {
  const calls: Recorded[] = [];
  const f: FetchLike = async (input, init) => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    calls.push({ url: String(input), method: init?.method, headers });
    return responder(String(input), init);
  };
  return { fetch: f, calls };
}

export const reqsFor = (amount: string) => ({
  x402Version: 2,
  accepts: [
    {
      scheme: "exact",
      network: "eip155:8453",
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      amount,
      payTo: "0xe079A87621f74467A4b3B8411cEe3a1C536245da",
    },
  ],
});

export const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64");
