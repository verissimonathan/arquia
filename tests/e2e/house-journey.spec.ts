import { test, expect } from "@playwright/test";
test("confere planta, decora, salva, explora tour e retoma a mesma disposição", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Conhecer por dentro", exact: true })
    .click();
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Confirmar e gerar maquete", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: "Maquete 3D editável" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Adicionar Cadeira Aura", exact: true })
    .click();
  await expect(
    page.getByText("6 itens no projeto", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Mover para baixo", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mover à direita", exact: true })
    .click();
  await page.getByRole("button", { name: "Girar móvel", exact: true }).click();
  await page
    .getByRole("button", { name: "Salvar projeto", exact: true })
    .click();
  await expect(
    page.getByText("Exemplo salvo neste navegador", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Confirmar e gerar tour", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Vamos explorar", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: "Tour 3D em primeira pessoa" }),
  ).toBeVisible();
  await page.getByLabel("Ir para cômodo").selectOption("bedroom");
  const position = await page.getByTestId("camera-position").innerText();
  if (!isMobile) {
    await page.locator("canvas").click({ position: { x: 100, y: 200 } });
    await page.keyboard.down("s");
    await page.waitForTimeout(500);
    await page.keyboard.up("s");
    await expect(page.getByTestId("camera-position")).not.toHaveText(position);
  }
  await page
    .getByRole("button", { name: "Voltar a decorar", exact: true })
    .click();
  await page.reload();
  if (isMobile)
    await page.getByRole("button", { name: "Abrir menu", exact: true }).click();
  await page
    .getByRole("button", { name: "Explorar exemplo", exact: true })
    .click();
  await expect(
    page.getByText("6 itens no projeto", { exact: true }),
  ).toBeVisible();
});
test("materiais exigem planta e fotos e não inventam geração", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Criar meu projeto", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Entrar para continuar", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("Adicione uma planta");
});
