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

export const opened: Modal[] = [];

class Element {
  value = '';
  text = '';
  setText(text: string): void {
    this.text = text;
  }
  createEl(_tag: string, options: { text?: string } = {}): Element {
    const child = new Element();
    child.text = options.text ?? '';
    return child;
  }
  select(): void {}
  empty(): void {}
}

export class Modal {
  titleEl = new Element();
  contentEl = new Element();
  constructor(readonly app: unknown) {}
  open(): void {
    opened.push(this);
    this.onOpen();
  }
  onOpen(): void {}
}

export const Platform = { isWin: false, isMacOS: false };
