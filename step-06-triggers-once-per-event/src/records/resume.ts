export async function resume<T extends Record<string, any>>(
  load: () => Promise<T | null>,
  revision: number,
  readOnly: boolean,
) {
  const task = await load();
  if (readOnly || (task && task.rev >= revision))
    return { task, notify: false };
  if (revision > 1 && !task)
    return { task: null, notify: false, missing: true };
  return null;
}
