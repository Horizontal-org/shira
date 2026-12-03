import toast from "react-hot-toast";

export const handleCopyUrlAndNotify = async (hash: string, successMessage?: string) => {
  try {
    await handleCopyUrl(hash);
    toast.success(successMessage, { duration: 3000 });
  } catch (error) {
    console.error('Failed to copy URL:', error);
  }
}

export const handleCopyUrl = async (hash: string) => {
  const publicQuizUrl = window.RUNTIME_CONFIG?.PUBLIC_QUIZ_URL?.replace(/\/$/, '');

  if (!publicQuizUrl) {
    throw new Error('PUBLIC_QUIZ_URL is not configured');
  }

  const quizUrl = `${publicQuizUrl}/quiz/${hash}`;
  await navigator.clipboard.writeText(quizUrl);
}
