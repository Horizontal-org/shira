import { expect, test } from '@playwright/test';
import { E2E_URLS } from '../environment';
import { deleteQuiz, signInAsUser } from './helpers';

test('a user can permanently delete a quiz', async ({ page }) => {
  const quizName = `E2E delete quiz ${Date.now()}`;
  let quizId: number | undefined;
  let deleted = false;

  // given: a user is viewing one of their quizzes
  await signInAsUser(page);

  try {
    const createResponse = await page.request.post(`${E2E_URLS.api}/quiz`, {
      data: { title: quizName, visibility: 'public' },
    });
    expect(createResponse.status()).toBe(201);
    ({ quizId } = await createResponse.json() as { quizId: number });

    await page.goto(`/quiz/${quizId}`);
    await expect(page.locator('#quiz-title')).toHaveText(quizName);

    // when: the user confirms deletion from the quiz options
    await page.locator('#more-quiz-options-button').click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    const modal = page.locator('#delete-modal');
    await expect(modal).toBeVisible();
    await expect(modal.getByRole('heading')).toHaveText(
      `Are you sure you want to delete "${quizName}"?`,
    );

    const deleteResponse = page.waitForResponse(response =>
      response.url().endsWith(`/quiz/${quizId}`)
      && response.request().method() === 'DELETE',
    );
    await modal.getByRole('button', { name: 'Delete', exact: true }).click();

    // then: the API removes the quiz and the user returns to the dashboard
    expect((await deleteResponse).ok()).toBe(true);
    deleted = true;
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.locator('#dashboard-layout')).toBeVisible();
    await expect(page.getByText(quizName, { exact: true })).not.toBeVisible();
  } finally {
    if (!deleted) await deleteQuiz(page, quizId);
  }
});
