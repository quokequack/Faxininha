import { test, expect } from "@playwright/test";

test("unconfigured generation leaves the fixture catalog usable", async ({
  page,
}) => {
  await page.goto("/");
  const form = page.getByRole("region", {
    name: "Gerar um exercício novo",
  });
  await expect(
    form.getByRole("button", { name: "Gerar exercício", exact: true }),
  ).toBeDisabled();
  await expect(form).toContainText("não está disponível nesta instalação");
  await expect(page.locator(".fx-exercise")).toHaveCount(4);
});

test("generation preserves choices on failure and opens the exercise on retry", async ({
  page,
}) => {
  const id = "generated-56f468db-ad13-47b8-b2a2-593ac50d7865";
  const generated = {
    id,
    source: "openai",
    title: "Notificações com contratos menores",
    description: "Separe contratos para consumidores diferentes.",
    focus: "isp",
    difficulty: "Intermediário",
    filename: "notificacoes.ts",
    lineCount: 4,
    context:
      "Uma interface exige operações que nem todo notificador oferece. Separe os contratos conforme as necessidades de cada consumidor.",
    initialCode:
      "export interface Notificador {\n  email(texto: string): void;\n  sms(texto: string): void;\n}\n",
    requirements: [
      "Mantenha o contrato de cada canal.",
      "Permita depender apenas do canal usado.",
      "Use implementações em memória.",
    ],
    examples: [
      { input: 'enviarEmail("Olá")', output: "Uma mensagem em memória" },
      { input: 'enviarSms("Olá")', output: "Uma mensagem SMS em memória" },
    ],
  };
  await page.route("**/api/capabilities", (route) =>
    route.fulfill({ json: { generation: { available: true } } }),
  );
  let calls = 0;
  const keys: string[] = [];
  await page.route("**/api/exercises", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    calls++;
    keys.push(route.request().headers()["idempotency-key"]);
    expect(route.request().postDataJSON()).toEqual({
      focus: "isp",
      difficulty: "Intermediário",
      domain: "notificacoes",
    });
    if (calls === 1)
      await route.fulfill({
        status: 502,
        json: { message: "O exercício gerado não passou na validação." },
      });
    else await route.fulfill({ status: 201, json: { exercise: generated } });
  });
  await page.route(`**/api/exercises/${id}`, (route) =>
    route.fulfill({ json: { exercise: generated } }),
  );
  await page.route(`**/api/exercises/${id}/submissions`, (route) =>
    route.fulfill({
      status: 201,
      json: {
        submission: {
          id: "submission-test",
          exerciseId: id,
          submittedAt: new Date().toISOString(),
          unchanged: true,
          feedback: {
            mode: "checklist",
            notice:
              "Estes critérios foram gerados por IA junto com o exercício. Sua tentativa não foi analisada nem executada.",
            summary: "Confira os contratos.",
            checkpoints: [
              {
                title: "Contratos menores",
                description: "Cada consumidor usa as operações necessárias.",
              },
            ],
            nextStep: "Separe as interfaces de e-mail e SMS.",
          },
        },
      },
    }),
  );
  await page.goto("/");
  const form = page.getByRole("region", {
    name: "Gerar um exercício novo",
  });
  await expect(
    form.getByRole("button", { name: "Gerar exercício", exact: true }),
  ).toBeEnabled();
  await form
    .getByRole("combobox", { name: "Assunto", exact: true })
    .selectOption("isp");
  await form
    .getByRole("combobox", { name: "Dificuldade", exact: true })
    .selectOption("intermediate");
  await form
    .getByRole("combobox", { name: "Contexto", exact: true })
    .selectOption("notifications");
  await form
    .getByRole("button", { name: "Gerar exercício", exact: true })
    .click();
  await expect(form.getByRole("alert")).toContainText(
    "não passou na validação",
  );
  await expect(
    form.getByRole("combobox", { name: "Assunto", exact: true }),
  ).toHaveValue("isp");
  await form
    .getByRole("button", { name: "Tentar novamente", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: generated.title }),
  ).toBeVisible();
  await expect(
    page.getByText("Sintaxe conferida · comportamento não comprovado"),
  ).toBeVisible();
  await expect(page.locator(".monaco-editor")).toBeVisible();
  await page
    .getByRole("button", { name: "Enviar tentativa", exact: true })
    .click();
  await expect(
    page.getByText(
      "Estes critérios foram gerados por IA junto com o exercício.",
      { exact: false },
    ),
  ).toBeVisible();
  expect(calls).toBe(2);
  expect(keys[0]).toBe(keys[1]);
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
  await page.getByRole("link", { name: "Todos os exercícios" }).click();
  await expect(page.locator(".fx-exercise")).toHaveCount(5);
  await expect(
    page.locator(".fx-exercise").getByText("Gerado por IA", { exact: true }),
  ).toHaveText("Gerado por IA");
  await page.screenshot({
    path: "test-results/generation-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("mobile generation fits and prevents duplicate submission while waiting", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/capabilities", (route) =>
    route.fulfill({ json: { generation: { available: true } } }),
  );
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/exercises", async (route) => {
    if (route.request().method() !== "POST") {
      await route.continue();
      return;
    }
    await waiting;
    await route.fulfill({
      status: 503,
      json: { message: "Serviço indisponível. Tente mais tarde." },
    });
  });
  await page.goto("/");
  const form = page.getByRole("region", {
    name: "Gerar um exercício novo",
  });
  const button = form.getByRole("button", {
    name: "Gerar exercício",
    exact: true,
  });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(
    form.getByRole("button", { name: "Gerando exercício…" }),
  ).toBeDisabled();
  await expect(
    form.getByRole("combobox", { name: "Assunto", exact: true }),
  ).toBeDisabled();
  await expect(form.getByRole("status")).toContainText("até um minuto");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/generation-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  release();
  await expect(form.getByRole("alert")).toContainText("Serviço indisponível");
  await expect(
    form.getByRole("button", { name: "Tentar novamente", exact: true }),
  ).toBeEnabled();
});
