import { test, expect } from "@playwright/test";

test("hints progress one at a time and reference is fetched only after confirmation", async ({
  page,
}) => {
  let reveals = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/reveal")) reveals++;
  });
  await page.goto("/#/exercises/order-total");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  const draft = await page.evaluate(() =>
    localStorage.getItem("faxininha:draft:order-total"),
  );
  await page.getByRole("button", { name: "Pedir dica 1 de 3" }).click();
  await expect(
    page.getByRole("list", { name: "Dicas reveladas" }).locator("li"),
  ).toHaveCount(1);
  await page.route("**/api/exercises/order-total/hints", (route) =>
    route.fulfill({
      status: 503,
      json: { message: "Não foi possível abrir a dica." },
    }),
  );
  await page.getByRole("button", { name: "Pedir dica 2 de 3" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Não foi possível abrir a dica" }),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Dicas reveladas" }).locator("li"),
  ).toHaveCount(1);
  await page.unroute("**/api/exercises/order-total/hints");
  await page.getByRole("button", { name: "Tentar dica 2 de novo" }).click();
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Dicas reveladas" }).locator("li"),
  ).toHaveCount(2);
  await page.getByRole("button", { name: "Pedir dica 3 de 3" }).click();
  await expect(
    page.getByText("Todas as dicas abertas", { exact: true }),
  ).toBeVisible();
  expect(reveals).toBe(0);
  await page
    .getByRole("button", { name: "Ver solução de referência", exact: true })
    .click();
  await page.getByRole("button", { name: "Continuar tentando" }).click();
  expect(reveals).toBe(0);
  await page
    .getByRole("button", { name: "Ver solução de referência", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Consultar solução", exact: true })
    .click();
  await expect(page.locator(".fx-reference .fx-code")).toContainText(
    "calcularSubtotal",
  );
  await expect(
    page.getByRole("heading", { name: "Decisões desta refatoração" }),
  ).toBeVisible();
  expect(reveals).toBe(1);
  expect(
    await page.evaluate(() =>
      localStorage.getItem("faxininha:draft:order-total"),
    ),
  ).toBe(draft);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/learning-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("AI review displays findings for the submitted snapshot and preserves editing on failure", async ({
  page,
}) => {
  await page.route("**/api/capabilities", (route) =>
    route.fulfill({
      json: { generation: { available: false }, review: { available: true } },
    }),
  );
  let calls = 0;
  await page.route(
    "**/api/exercises/order-total/submissions",
    async (route) => {
      calls++;
      if (calls === 2) {
        await route.fulfill({
          status: 502,
          json: { message: "A revisão não passou na validação." },
        });
        return;
      }
      const submitted = route.request().postDataJSON().code as string;
      expect(route.request().headers()["idempotency-key"]).toMatch(
        /^[0-9a-f-]{36}$/,
      );
      await route.fulfill({
        status: 201,
        json: {
          submission: {
            id: "review-browser-test",
            exerciseId: "order-total",
            submittedAt: new Date().toISOString(),
            unchanged: true,
            feedback: {
              mode: "ai",
              notice:
                "Revisão por IA da tentativa enviada. O código não foi executado e a preservação de comportamento não está comprovada.",
              summary:
                "O contrato segue visível, mas os nomes podem comunicar melhor a intenção.",
              strengths: ["O formato dos itens foi mantido."],
              checkpoints: [
                {
                  title: "Clareza e legibilidade",
                  description: "Revise os nomes das variáveis.",
                  status: "partial",
                },
                {
                  title: "Responsabilidades e design",
                  description: "Considere separar o cálculo do frete.",
                  status: "needs_work",
                },
                {
                  title: "Comportamento e contrato",
                  description: "Confirme os casos de borda com testes.",
                  status: "uncertain",
                },
              ],
              findings: [
                {
                  title: "Um nome para o subtotal",
                  description: "t acumula o valor antes do desconto.",
                  suggestion: "Use um nome que expresse o valor acumulado.",
                  lineStart: 1,
                  lineEnd: 1,
                  excerpt: submitted.split("\n")[0],
                },
              ],
              nextStep: "Renomeie uma variável e confira os exemplos.",
            },
          },
        },
      });
    },
  );
  await page.goto("/#/exercises/order-total");
  await expect(
    page.getByText("Ao enviar, o código vai para revisão por IA", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(page.getByText("Revisão por IA", { exact: true })).toBeVisible();
  await expect(page.getByText("Não comprovado", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Pontos positivos" }),
  ).toContainText("O formato dos itens");
  await expect(
    page.getByRole("region", { name: "Observações sobre a tentativa" }),
  ).toContainText("linha 1 do código enviado");
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText("export const subtotal = 200;\n");
  await expect(
    page.getByText("Você editou o código depois do envio.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Enviar nova tentativa" }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "A revisão não passou" }),
  ).toContainText("Seu rascunho continua no editor");
  await expect(page.locator(".view-lines")).toContainText("subtotal");
  await expect(
    page.getByRole("heading", { name: /Feedback da tentativa #/ }),
  ).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "test-results/review-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
});
