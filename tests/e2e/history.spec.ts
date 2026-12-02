import { test, expect } from "@playwright/test";

test("shared history opens a saved attempt, survives reload and restores code with confirmation", async ({
  page,
  request,
}) => {
  const code = 'export const tentativaHistorica = "retomar";\n';
  const created = await request.post("/api/exercises/order-total/submissions", {
    data: { code },
  });
  expect(created.status()).toBe(201);
  expect(created.headers()["set-cookie"]).toBeUndefined();
  const { submission } = await created.json();
  await page.goto("/#/history?exerciseId=order-total");
  await expect(
    page.getByRole("heading", { name: "Limites compartilhados de IA" }),
  ).toBeVisible();
  await expect(
    page.getByText("Este histórico é compartilhado.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.locator(`.fx-attempt[href="#/history/${submission.id}"]`).click();
  await expect(page.locator(".fx-code__pre")).toHaveText(code);
  await expect(
    page.getByRole("heading", { name: /Feedback da tentativa #/ }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".fx-code__pre")).toHaveText(code);
  await page.evaluate(() =>
    localStorage.setItem("faxininha:draft:order-total", "// rascunho atual"),
  );
  await page
    .getByRole("button", { name: "Continuar a partir desta tentativa" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Manter rascunho atual" }).click();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("faxininha:draft:order-total"),
    ),
  ).toBe("// rascunho atual");
  await page
    .getByRole("button", { name: "Continuar a partir desta tentativa" })
    .click();
  await page.getByRole("button", { name: "Usar código salvo" }).click();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await expect(page.locator(".view-lines")).toContainText("tentativaHistorica");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("faxininha:draft:order-total"),
    ),
  ).toBe(code);
  const saved = await request.get(`/api/submissions/${submission.id}`);
  expect((await saved.json()).submission.code).toBe(code);
});

test("history fits mobile and handles errors and unknown attempts", async ({
  page,
  request,
}) => {
  const created = await request.post(
    "/api/exercises/shipping-strategies/submissions",
    { data: { code: "export const frete = 16;\n" } },
  );
  const { submission } = await created.json();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/history");
  await expect(page.locator(".fx-attempt").first()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/history-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.goto(`/#/history/${submission.id}`);
  await expect(page.locator(".fx-code__pre")).toContainText("frete = 16");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/history-detail-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/#/history");
  await expect(page.locator(".fx-attempt").first()).toBeVisible();
  await page.screenshot({
    path: "test-results/history-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.route("**/api/submissions?**", (route) =>
    route.fulfill({
      status: 500,
      json: { message: "Falha ao carregar os dados." },
    }),
  );
  await page.getByRole("button", { name: "Atualizar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Falha ao carregar os dados",
  );
  await page.unroute("**/api/submissions?**");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.locator(".fx-attempt").first()).toBeVisible();
  await page.goto("/#/history/unknown");
  await expect(page.getByRole("alert")).toContainText(
    "Tentativa não encontrada",
  );
});
