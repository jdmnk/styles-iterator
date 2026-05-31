export async function runPool<TInput, TOutput>(inputs: TInput[], concurrency: number, worker: (input: TInput, index: number) => Promise<TOutput>): Promise<TOutput[]> {
  const results = new Array<TOutput>(inputs.length);
  let next = 0;

  async function loop(): Promise<void> {
    while (next < inputs.length) {
      const index = next;
      next += 1;
      const input = inputs[index];
      if (input === undefined) continue;
      results[index] = await worker(input, index);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, inputs.length) }, () => loop()));
  return results;
}
