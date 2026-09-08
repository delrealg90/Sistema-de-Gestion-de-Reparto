/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Executes a Promise or async function with a strict timeout limit.
 * If the promise takes longer than `timeoutMs` to resolve or reject,
 * the timeout triggers and returns `fallbackValue` without throwing,
 * logging a warning so the application stays completely responsive.
 */
export async function withTimeout<T>(
  promiseOrFn: Promise<T> | (() => Promise<T> | T),
  timeoutMs: number,
  fallbackValue: T,
  label: string = 'Operation'
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<T>((resolve) => {
    timerId = setTimeout(() => {
      console.warn(`[TIMEOUT] ${label} exceeded ${timeoutMs}ms limit. Proceeding with fallback.`);
      resolve(fallbackValue);
    }, timeoutMs);
  });

  try {
    const executedPromise = typeof promiseOrFn === 'function' 
      ? Promise.resolve().then(() => (promiseOrFn as () => Promise<T> | T)())
      : promiseOrFn;

    const result = await Promise.race([
      executedPromise.catch((err) => {
        console.warn(`[ASYNC_ERROR] ${label} encountered an error:`, err);
        return fallbackValue;
      }),
      timeoutPromise
    ]);

    return result;
  } catch (err) {
    console.warn(`[ASYNC_WRAPPER_ERROR] Unexpected error in ${label}:`, err);
    return fallbackValue;
  } finally {
    if (timerId) {
      clearTimeout(timerId);
    }
  }
}
