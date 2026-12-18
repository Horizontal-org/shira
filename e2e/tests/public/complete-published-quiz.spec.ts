import { expect, test } from '@playwright/test';
import { E2E_URLS } from '../environment';

const account = { email: 'admin@e2e.example.test', password: 'E2e-password-123!' };

test('a learner can complete a published quiz and submit their result', async ({ page }) => {
  const quizName = `E2E learner quiz ${Date.now()}`;
  let quizId: number | undefined;

  // given: an admin has published a public quiz with one question
  const loginResponse = await page.request.post(`${E2E_URLS.api}/login`, { data: account });
  expect(loginResponse.status()).toBe(201);

  try {
    const createResponse = await page.request.post(`${E2E_URLS.api}/quiz`, {
      data: { title: quizName, visibility: 'public' },
    });
    expect(createResponse.status()).toBe(201);
    ({ quizId } = await createResponse.json() as { quizId: number });

    const appsResponse = await page.request.get(`${E2E_URLS.api}/app`);
    expect(appsResponse.ok()).toBe(true);
    const apps = await appsResponse.json() as Array<{ id: number }>;

    const questionResponse = await page.request.post(`${E2E_URLS.api}/quiz/question`, {
      data: {
        quizId,
        question: {
          name: 'E2E public question',
          content: '<div>This is a legitimate text message.</div>',
          isPhishing: false,
          app: apps[0].id,
        },
        explanations: [],
      },
    });
    expect(questionResponse.ok()).toBe(true);

    const publishResponse = await page.request.put(`${E2E_URLS.api}/quiz/${quizId}`, {
      data: { id: quizId, published: true },
    });
    expect(publishResponse.ok()).toBe(true);

    const quizResponse = await page.request.get(`${E2E_URLS.api}/quiz/${quizId}`);
    expect(quizResponse.ok()).toBe(true);
    const quiz = await quizResponse.json() as { hash: string };

    // when: a learner starts the quiz
    await page.goto(`/quiz/${quiz.hash}`);
    await expect(page.getByRole('heading', { name: quizName })).toBeVisible();
    await page.getByRole('button', { name: 'Start quiz' }).click();
    await expect(page.locator('#quiz-setup-name-scene')).toBeVisible();
    await page.getByPlaceholder('Name').fill('E2E Learner');
    await page.getByPlaceholder('Email').fill('learner@e2e.example.test');
    await page.getByRole('button', { name: 'Next', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
    const startRunResponse = page.waitForResponse(response =>
      response.url().endsWith('/quiz-run') && response.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'OK', exact: true }).click();
    expect((await startRunResponse).status()).toBe(201);

    // and: learner answers the question and finishes
    await expect(page.getByText('1/1', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Looks legitimate' })).toBeVisible();
    await page.getByRole('button', { name: 'Looks legitimate' }).click();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(page.locator('#correct-result')).toBeVisible();

    const finishRunResponse = page.waitForResponse(response =>
      /\/quiz-run\/\d+\/finish$/.test(response.url())
      && response.request().method() === 'PATCH',
    );
    await page.getByRole('button', { name: 'Next Question', exact: true }).click();

    // then: the completed screen appears and the result is persisted
    expect((await finishRunResponse).ok()).toBe(true);
    await expect(page.getByRole('heading', { name: 'Quiz completed' })).toBeVisible();
    await expect(page.getByText('You answered 1 out of 1 questions correctly.')).toBeVisible();
  } finally {
    if (quizId !== undefined) {
      const deleteResponse = await page.request.delete(`${E2E_URLS.api}/quiz/${quizId}`);
      expect(deleteResponse.ok()).toBe(true);
    }
  }
});
