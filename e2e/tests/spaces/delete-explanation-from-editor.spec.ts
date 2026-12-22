import { expect, test, type Page } from '@playwright/test';
import { E2E_URLS } from '../environment';
import { deleteQuiz, signInAsUser } from './helpers';

const createEmailQuestion = async (
  page: Page,
  quizId: number,
  questionName: string,
  body: string,
  advanced = false,
) => {
  const appsResponse = await page.request.get(`${E2E_URLS.api}/app`);
  expect(appsResponse.ok()).toBe(true);

  const apps = await appsResponse.json() as Array<{ id: number; type: string; name: string }>;
  const emailApp = apps.find((app) => app.type === 'email' && app.name === 'Gmail');
  expect(emailApp).toBeDefined();

  test('deleting content in the basic email editor removes its explanation', async ({ page }) => {
    const quizName = `E2E basic explanation deletion ${Date.now()}`;
    const questionName = `E2E basic email ${Date.now()}`;
    let quizId: number | undefined;

    await signInAsUser(page);

    try {
      quizId = await createQuiz(page, quizName);
      await createEmailQuestion(
        page,
        quizId,
        questionName,
        '<p><mark data-explanation="1">Delete this explained text</mark></p>',
      );
      await openQuestionEditor(page, quizId, questionName);

      const explainedText = page.locator('#component-text-1').getByText('Delete this explained text');
      await explainedText.selectText();
      await page.keyboard.press('Backspace');

      await expect(page.locator('#explanations-wrapper textarea')).toHaveCount(0);
    } finally {
      await deleteQuiz(page, quizId);
    }
  });

  test('deleting a button in the advanced email editor removes its explanation', async ({ page }) => {
    const quizName = `E2E advanced explanation deletion ${Date.now()}`;
    const questionName = `E2E advanced email ${Date.now()}`;
    let quizId: number | undefined;

    await signInAsUser(page);

    try {
      quizId = await createQuiz(page, quizName);
      await createEmailQuestion(
        page,
        quizId,
        questionName,
        '<button type="button" data-explanation="1" style="background-color:#4a154b;color:white;padding:12px">Delete this button</button>',
        true,
      );
      await openQuestionEditor(page, quizId, questionName);

      const htmlEditor = page.locator('.cm-content[contenteditable="true"]');
      await expect(htmlEditor).toBeVisible();
      await expect(htmlEditor).toContainText('data-explanation="1"');
      await htmlEditor.click();
      await page.keyboard.press('Meta+A');
      await page.keyboard.press('Backspace');

      await expect(page.locator('#explanations-wrapper textarea')).toHaveCount(0);
    } finally {
      await deleteQuiz(page, quizId);
    }
  });

  const questionResponse = await page.request.post(`${E2E_URLS.api}/quiz/question`, {
    data: {
      quizId,
      question: {
        name: questionName,
        content: `<div><div id="required-content"><span id="component-required-sender-name">E2E sender</span><span id="component-required-sender-email">sender@example.test</span></div><div id="optional-content"><span id="component-optional-subject">E2E subject</span></div><div id="dynamic-content"><div id="component-text-1"${advanced ? ' class="advanced-html-editor"' : ''}>${body}</div></div></div>`,
        isPhishing: true,
        app: emailApp!.id,
      },
      explanations: [{ index: '1', position: '1', text: 'This is an E2E explanation.' }],
    },
  });
  expect(questionResponse.ok()).toBe(true);
};

const createQuiz = async (page: Page, name: string) => {
  const response = await page.request.post(`${E2E_URLS.api}/quiz`, {
    data: { title: name, visibility: 'public' },
  });
  expect(response.status()).toBe(201);
  return (await response.json() as { quizId: number }).quizId;
};

const openQuestionEditor = async (page: Page, quizId: number, questionName: string) => {
  await page.goto(`/quiz/${quizId}`);
  const questionRow = page.locator('tr').filter({ hasText: questionName });
  await questionRow.getByRole('button', { name: 'Edit' }).click();
  await expect(page.locator('#question-flow-header')).toBeVisible();
  await page.locator('#question-flow-header-next').click();
  await expect(page.locator('#explanations-wrapper textarea')).toHaveCount(1);
};
