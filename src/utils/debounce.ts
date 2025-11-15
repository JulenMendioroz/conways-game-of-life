
export function debounce<T extends (...args: any[]) => any>(fn: T, ms: number) {
  let timeoutId: number;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(args), ms);
  };
}
