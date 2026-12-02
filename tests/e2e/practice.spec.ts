import { test, expect } from "@playwright/test";

test("catalog filters and search show the actual exercises", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".fx-exercise")).toHaveCount(4);
  await page.getByRole("button", { name: "Código limpo", exact: true }).click();
  await expect(page.locator(".fx-exercise")).toHaveCount(1);
  await page.getByRole("button", { name: "SOLID", exact: true }).click();
  await expect(page.locator(".fx-exercise")).toHaveCount(3);
  await page
    .getByRole("search")
    .getByRole("combobox", { name: "Dificuldade", exact: true })
    .selectOption("beginner");
  await expect(
    page.getByRole("heading", { name: "Nenhum exercício encontrado" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpar filtros" }).click();
  await page.getByRole("searchbox", { name: "Buscar" }).fill("notificar");
  await expect(page.locator(".fx-exercise")).toHaveCount(1);
});

test("student edits, submits and recovers their draft after reload", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#/exercises/order-total");
  await expect(
    page.getByRole("heading", { name: "Um pedido, muitas condições" }),
  ).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible({ timeout: 20000 });
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page.getByText("O código enviado é igual ao original.", {
      exact: false,
    }),
  ).toBeVisible();
  const code = "export const subtotal = 100;\n// minha primeira refatoração\n";
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(code);
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("faxininha:draft:order-total")),
    )
    .toBe(code);
  const savedResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/exercises/order-total/submissions") &&
      response.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Enviar nova tentativa" }).click();
  const saved = await (await savedResponse).json();
  await expect(
    page.getByRole("heading", {
      name: `Feedback da tentativa #${saved.submission.attemptNumber}`,
      exact: true,
    }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/workspace-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await expect(
    page.getByText("Este feedback é um exemplo fixo do exercício.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("O código enviado é igual ao original.", {
      exact: false,
    }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Original", exact: true }).click();
  await expect(
    page.getByText("Somente leitura · seu rascunho está preservado", {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Seu código", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("faxininha:draft:order-total")),
    )
    .toBe(code);
  await page.reload();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await expect(page.locator(".view-lines")).toContainText(
    "minha primeira refatoração",
  );
  await page.getByRole("button", { name: "Restaurar código original" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Continuar editando" }).click();
  await expect(page.locator(".view-lines")).toContainText(
    "minha primeira refatoração",
  );
  await page.getByRole("button", { name: "Restaurar código original" }).click();
  await page
    .getByRole("button", { name: "Restaurar original", exact: true })
    .click();
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem("faxininha:draft:order-total")),
    )
    .toContain("export function calc");
  expect(errors).toEqual([]);
});

test("production serves the frontend and keeps missing API routes as JSON errors", async ({
  request,
}) => {
  const home = await request.get("/");
  expect(home.status()).toBe(200);
  expect(await home.text()).toContain("Faxininha");
  for (const path of ["/api", "/api/missing"]) {
    const missing = await request.get(path);
    expect(missing.status()).toBe(404);
    expect(await missing.json()).toEqual({ message: "Rota não encontrada." });
  }
});

test("failed submission preserves the draft and can be retried", async ({
  page,
}) => {
  await page.goto("/#/exercises/order-total");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page.route("**/api/exercises/order-total/submissions", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Serviço temporariamente indisponível.",
      }),
    }),
  );
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Serviço temporariamente indisponível." }),
  ).toContainText("Seu rascunho continua no editor");
  expect(
    await page.evaluate(() =>
      localStorage.getItem("faxininha:draft:order-total"),
    ),
  ).toContain("export function calc");
  await page.unroute("**/api/exercises/order-total/submissions");
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: /Feedback da tentativa #/ }),
  ).toBeVisible();
});

test("mobile catalog and workspace fit the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".fx-exercise")).toHaveCount(4);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/catalog-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "Praticar: Um pedido, muitas condições" })
    .click();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: /Feedback da tentativa #/ }),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/workspace-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("unknown exercises offer a way back and the pilot dialog closes with Escape", async ({
  page,
}) => {
  await page.goto("/#/exercises/unknown");
  await expect(page.getByRole("alert")).toContainText(
    "Exercício não encontrado.",
  );
  await page.getByRole("link", { name: "Voltar aos exercícios" }).click();
  await expect(page.locator(".fx-exercise")).toHaveCount(4);
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.screenshot({
    path: "test-results/catalog-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Como funciona" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
