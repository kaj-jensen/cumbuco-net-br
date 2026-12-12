import { test, expect } from '@playwright/test';
test('guide rental recommendations use published holiday cards and valid links', async ({ page, request }) => {
  for (const topic of ['things-to-do', 'beaches', 'travel-information', 'kiteboarding']) {
    await page.goto('/city/cumbuco/' + topic + '/');
    const section = page.locator('[data-guide-stays]');
    await expect(section).toBeVisible();
    await expect(section.locator('.card')).toHaveCount(3);
    await expect(section.locator('.card[data-rental-purpose="holiday"]')).toHaveCount(3);
    for (const href of await section.locator('.card h3 a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))) {
      expect((await request.get(href)).status()).toBe(200);
    }
    await expect(section.getByRole('link', { name: 'Consultar datas e valores' })).toHaveAttribute('href','/contact-cumbuco-rentals/');
  }
  await page.goto('/city/cumbuco/where-to-stay/');
  await expect(page.locator('[data-dream-village-guide] .card')).toHaveCount(4);
});
test('Portuguese search metadata matches holiday search intent', async ({ page }) => {
  const targets = [
    ['/', 'Aluguel por Temporada no Cumbuco | Casas e Apartamentos'],
    ['/casas-de-praia-cumbuco/', 'Casas de Praia no Cumbuco para Alugar com Piscina'],
    ['/city/cumbuco/things-to-do/', 'O que Fazer no Cumbuco: Passeios, Buggy e Lagoas'],
    ['/city/cumbuco/beaches/', 'Praias de Cumbuco: Onde Ir, Lagoas e Dicas Locais']
  ];
  for (const [path,title] of targets) {
    await page.goto(path);
    expect(await page.title()).toContain(title);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description.length).toBeGreaterThan(80);
  }
});
