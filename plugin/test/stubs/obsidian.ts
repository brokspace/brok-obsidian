// Just enough of Obsidian for the modal's logic to run under node.
export const notices: string[] = [];

export class Notice {
  constructor(message: string) {
    notices.push(message);
  }
}

export class SuggestModal<T> {
  limit = 100;
  emptyStateText = '';
  constructor(readonly app: unknown) {}
  setPlaceholder(_text: string): void {}
  setInstructions(_items: unknown[]): void {}
  onClose(): void {}
  protected readonly _t?: T;
}
