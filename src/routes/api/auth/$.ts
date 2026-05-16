import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { getCfEnv } from "@/lib/cf-env";
import { getAuth } from "@/lib/auth";

const authHandler = async ({ request }: { request: Request }) => {
  // getAuth always returns a fully-initialised instance after first call
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const auth = getAuth(getCfEnv().DB)!;
  return auth.handler(request);
};

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: authHandler,
      POST: authHandler,
    },
  },
});
