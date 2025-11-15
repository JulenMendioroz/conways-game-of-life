
export function throttle<T extends (...args: any[]) => any>(fn: T, ms: number) {
  let isThrottling = false;
  return (...args: Parameters<T>) => {
    if (isThrottling) return;

    fn(args);

    isThrottling = true;

    setTimeout(() => {
      isThrottling = false;
    }, ms);
  };
}
