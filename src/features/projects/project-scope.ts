export function createProjectScope(initialId: string) {
  let generation = 0,
    id = initialId;
  const capture = () => ({ generation, id });
  const isCurrent = (ticket: ReturnType<typeof capture>) =>
    ticket.generation === generation && ticket.id === id;
  return {
    capture,
    isCurrent,
    reset(nextId: string) {
      id = nextId;
      generation++;
    },
    async run<T>(operation: () => Promise<T>, apply: (value: T) => void) {
      const ticket = capture();
      const value = await operation();
      const current = isCurrent(ticket);
      if (current) apply(value);
      return { value, current };
    },
  };
}
