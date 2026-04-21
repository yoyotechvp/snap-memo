import Dexie, { Table } from 'dexie';

interface Memo {
  id: string;
  content: string;
  title: string;
  tags: string[];
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  synced: boolean;
  syncVersion: number;
}

class LocalDB extends Dexie {
  memos!: Table<Memo, string>;

  constructor() {
    super('SnapMemoDB');
    this.version(1).stores({
      memos: 'id, title, content, tags, pinned, createdAt, updatedAt, synced, syncVersion'
    });
  }
}

export const localDB = new LocalDB();
export type { Memo };