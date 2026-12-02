import { test, expect } from "@playwright/test";

async function replaceCode(
  page: import("@playwright/test").Page,
  code: string,
) {
  await page.locator(".monaco-editor .view-lines").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(code);
}

test("mobile tabs and desktop resizing preserve the mounted editor and draft", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#/exercises/order-total");
  const editor = page.locator(".monaco-editor");
  await expect(editor).toBeVisible();
  const code = "export const subtotal = 123;\n\n// rascunho entre abas\n";
  await replaceCode(page, code);
  await editor.evaluate((element) =>
    element.setAttribute("data-persistence-probe", "same-editor"),
  );
  await page.getByRole("tab", { name: "Enunciado", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Comportamento esperado" }),
  ).toBeVisible();
  await expect(editor).toBeHidden();
  await page.getByRole("tab", { name: "Ajuda", exact: true }).click();
  await page.getByRole("button", { name: "Pedir dica 1 de 3" }).click();
  await expect(
    page.getByRole("list", { name: "Dicas reveladas" }).locator("li"),
  ).toHaveCount(1);
  await page.getByRole("tab", { name: "Código", exact: true }).click();
  await expect(editor).toHaveAttribute("data-persistence-probe", "same-editor");
  await expect(editor.locator(".view-lines")).toContainText(
    "rascunho entre abas",
  );
  await page.setViewportSize({ width: 1440, height: 1050 });
  await expect(page.getByRole("tablist")).toBeHidden();
  await expect(editor).toHaveAttribute("data-persistence-probe", "same-editor");
  await expect(
    page.getByRole("list", { name: "Dicas reveladas" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      localStorage.getItem("faxininha:draft:order-total"),
    ),
  ).toBe(code);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(editor).toBeVisible();
  await page.getByRole("tab", { name: "Código", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    page.getByRole("tab", { name: "Ajuda", exact: true }),
  ).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("review uses the sent snapshot while editing continues and selects mobile feedback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/capabilities", (route) =>
    route.fulfill({
      json: {
        generation: { available: false },
        review: { available: true },
      },
    }),
  );
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const snapshots: string[] = [];
  await page.route(
    "**/api/exercises/order-total/submissions",
    async (route) => {
      snapshots.push(route.request().postDataJSON().code);
      await waiting;
      await route.fulfill({
        status: 201,
        json: {
          submission: {
            id: "snapshot-ui-test",
            exerciseId: "order-total",
            submittedAt: new Date().toISOString(),
            attemptNumber: 6,
            unchanged: false,
            feedback: {
              mode: "ai",
              notice:
                "O código enviado foi analisado por leitura, sem execução.",
              summary: "A revisão corresponde ao subtotal enviado.",
              checkpoints: [
                {
                  title: "Comportamento",
                  description: "Precisa ser verificado.",
                  status: "uncertain",
                },
              ],
              findings: [
                {
                  title: "Subtotal enviado",
                  description: "Este trecho pertence ao envio.",
                  suggestion: "Confira o contrato.",
                  lineStart: 1,
                  lineEnd: 1,
                  excerpt: snapshots[0].split("\n")[0],
                },
              ],
              nextStep: "Confira os exemplos do enunciado.",
            },
          },
        },
      });
    },
  );
  await page.goto("/#/exercises/order-total");
  await expect(page.locator(".monaco-editor")).toBeVisible();
  const sent = "export const subtotal = 100;\n";
  await replaceCode(page, sent);
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Enviando…", exact: true }),
  ).toBeDisabled();
  await replaceCode(page, "export const subtotal = 200;\n");
  expect(snapshots).toEqual([sent]);
  release();
  await expect(
    page.getByRole("tab", { name: "Feedback", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("heading", { name: "Feedback da tentativa #6" }),
  ).toBeVisible();
  await expect(
    page.getByText("Você editou o código depois do envio.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Trecho: Subtotal enviado" }),
  ).toContainText("subtotal = 100");
  await page.getByRole("tab", { name: "Código", exact: true }).click();
  await expect(page.locator(".view-lines")).toContainText("subtotal = 200");
});

test("shared exhausted quotas block AI requests while keeping the editor available", async ({
  page,
}) => {
  const now = new Date();
  const reset = new Date(now.getTime() + 86400000).toISOString();
  await page.route("**/api/capabilities", (route) =>
    route.fulfill({
      json: {
        generation: { available: true },
        review: { available: true },
      },
    }),
  );
  await page.route("**/api/usage", (route) =>
    route.fulfill({
      json: {
        day: now.toISOString().slice(0, 10),
        resetsAt: reset,
        generation: { used: 5, limit: 5, inputTokens: 0, outputTokens: 0 },
        review: { used: 8, limit: 8, inputTokens: 0, outputTokens: 0 },
      },
    }),
  );
  await page.goto("/");
  const generation = page.getByRole("region", {
    name: "Gerar um exercício novo",
  });
  await expect(generation).toContainText("Limite atingido");
  await expect(
    generation.getByRole("button", { name: "Gerar exercício", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("link", { name: "Praticar: Um pedido, muitas condições" })
    .click();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Enviar tentativa", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("alert").filter({ hasText: "limite diário compartilhado" }),
  ).toContainText("limite diário compartilhado");
  await replaceCode(page, "export const aindaPossoEditar = true;\n");
  await expect(page.locator(".view-lines")).toContainText("aindaPossoEditar");
});

test("help modal traps focus, closes with Escape and returns focus to its opener", async ({
  page,
}) => {
  await page.goto("/");
  const opener = page.getByRole("button", {
    name: "Como funciona",
    exact: true,
  });
  await opener.click();
  const dialog = page.getByRole("dialog", { name: "Como funciona" });
  await expect(dialog).toBeVisible();
  expect(
    await page
      .locator(".fx-shell")
      .evaluate((element) => (element as HTMLElement).inert),
  ).toBe(true);
  await dialog
    .getByRole("button", { name: "Começar a praticar", exact: true })
    .focus();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Fechar", exact: true }).first(),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});
