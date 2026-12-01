// Explicitly requested smoke test. Uses Clerk's real short-lived test sign-in,
// never an application authentication bypass. Run only against development.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import { clerkClient } from "@clerk/express";

assert.notEqual(process.env.NODE_ENV, "production", "Development only");
const base = `https://${process.env.REPLIT_DEV_DOMAIN}`;
const email = process.env.ALTHEA_RECEPTION_EMAIL;
assert.ok(email, "Reception email must be configured");
const client = clerkClient;
const accounts = await client.users.getUserList({ emailAddress: [email] });
const owner = accounts.data[0] ?? await client.users.createUser({
  emailAddress: [email], skipPasswordRequirement: true,
});
const ticket = await client.signInTokens.createSignInToken({
  userId: owner.id, expiresInSeconds: 60,
});
const browser = await chromium.launch({
  executablePath: "/repl/tools/bin/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
let sessionId;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.getByTestId("button-choose-individual").click();
  assert.equal(await page.getByTestId("option-type-individual").getAttribute("aria-pressed"), "true");
  await page.getByTestId("input-name").fill("Solicitud ficticia de prueba");
  await page.getByTestId("input-contact").fill("prueba.althea@example.com");
  await page.getByTestId("checkbox-consent").check();
  await page.getByTestId("button-submit-request").click();
  await page.getByTestId("text-reference").waitFor();
  const reference = (await page.getByTestId("text-reference").innerText()).trim();
  const id = Number(reference.replace("#", ""));
  assert.ok(Number.isSafeInteger(id));

  const denied = await page.request.get(`${base}/api/reception/requests`);
  assert.equal(denied.status(), 401);
  await page.goto(`${base}/recepcion`);
  await page.getByRole("heading", { name: "Área privada" }).waitFor();
  await page.goto(`${base}/sign-in`);
  await page.waitForFunction(() => window.Clerk?.loaded);
  sessionId = await page.evaluate(async (token) => {
    const clerk = window.Clerk;
    const result = await clerk.client.signIn.create({ strategy: "ticket", ticket: token });
    await clerk.setActive({ session: result.createdSessionId });
    return result.createdSessionId;
  }, ticket.token);
  await page.goto(`${base}/recepcion`);
  const row = page.getByTestId(`row-request-${id}`);
  await row.waitFor({ timeout: 30000 });
  assert.ok((await row.innerText()).includes("Solicitud ficticia de prueba"));
  await page.reload();
  await row.waitFor({ timeout: 30000 });
  assert.ok((await row.innerText()).includes("prueba.althea@example.com"));
  for (const status of ["Contactado", "Confirmado", "Pendiente"]) {
    await page.getByTestId(`button-status-${status}-${id}`).click();
    await page.waitForFunction(({ id, status }) => {
      const button = document.querySelector(`[data-testid="button-status-${status}-${id}"]`);
      return button?.disabled === true;
    }, { id, status });
    // Verify persistence by fetching the same real private API, not cached UI.
    await page.waitForFunction(async ({ id, status }) => {
      const response = await fetch("/api/reception/requests");
      if (!response.ok) return false;
      return (await response.json()).some((r) => r.id === id && r.status === status);
    }, { id, status });
  }
  await page.reload();
  await row.waitFor();
  await mkdir("generated-artifacts", { recursive: true });
  await page.screenshot({ path: "generated-artifacts/reception-test.png", fullPage: true });
  assert.deepEqual(errors, [], "No browser runtime errors");
  console.log(JSON.stringify({
    passed: true, reference,
    checks: ["Public form submitted", "Private API rejects anonymous access", "Reception shows request", "Request persists after reload", "All three statuses persist"],
  }));
} finally {
  if (sessionId) await client.sessions.revokeSession(sessionId);
  await browser.close();
  // Tokens expire in 60 seconds. Used tickets are no longer usable.
}
