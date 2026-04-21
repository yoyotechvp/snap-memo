import { localDB, Memo } from '../db/local';

const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const memoService = {
  // 获取所有备忘录
  async getAllMemos(): Promise<Memo[]> {
    return await localDB.memos.orderBy('updatedAt').reverse().toArray();
  },
  
  // 获取单个备忘录
  async getMemoById(id: string): Promise<Memo | undefined> {
    return await localDB.memos.get(id);
  },
  
  // 创建新备忘录
  async createMemo(memo: Omit<Memo, 'id' | 'createdAt' | 'updatedAt' | 'synced' | 'syncVersion'>): Promise<Memo> {
    const now = Date.now();
    const newMemo: Memo = {
      ...memo,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
      synced: false,
      syncVersion: 1
    };
    await localDB.memos.add(newMemo);
    return newMemo;
  },
  
  // 更新备忘录
  async updateMemo(id: string, updates: Partial<Omit<Memo, 'id' | 'createdAt' | 'synced' | 'syncVersion'>>): Promise<Memo | undefined> {
    const memo = await localDB.memos.get(id);
    if (!memo) return undefined;
    
    const updatedMemo: Memo = {
      ...memo,
      ...updates,
      updatedAt: Date.now(),
      synced: false,
      syncVersion: memo.syncVersion + 1
    };
    
    await localDB.memos.put(updatedMemo);
    return updatedMemo;
  },
  
  // 删除备忘录
  async deleteMemo(id: string): Promise<boolean> {
    const result = await localDB.memos.delete(id);
    return result > 0;
  },
  
  // 自动保存功能（防抖）
  autoSave: (id: string, content: string, title: string, tags: string[]) => {
    clearTimeout((window as any).autoSaveTimeout);
    (window as any).autoSaveTimeout = setTimeout(async () => {
      await memoService.updateMemo(id, { content, title, tags });
    }, 1000); // 1秒防抖
  },
  
  // 批量更新备忘录（用于同步）
  async batchUpdateMemos(memos: Memo[]): Promise<void> {
    await localDB.transaction('rw', localDB.memos, async () => {
      for (const memo of memos) {
        await localDB.memos.put(memo);
      }
    });
  },
  
  // 置顶/取消置顶
  async togglePin(id: string): Promise<Memo | undefined> {
    const memo = await localDB.memos.get(id);
    if (!memo) return undefined;
    return await memoService.updateMemo(id, { pinned: !memo.pinned });
  },
  
  // 全文搜索
  async searchMemos(query: string): Promise<Memo[]> {
    const allMemos = await localDB.memos.toArray();
    const lowerQuery = query.toLowerCase();
    return allMemos.filter(memo => {
      return (
        memo.title.toLowerCase().includes(lowerQuery) ||
        memo.content.toLowerCase().includes(lowerQuery) ||
        memo.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
      );
    }).sort((a, b) => b.updatedAt - a.updatedAt);
  },
  
  // 按标签过滤
  async filterByTag(tag: string): Promise<Memo[]> {
    const allMemos = await localDB.memos.toArray();
    return allMemos.filter(memo => memo.tags.includes(tag))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  },
  
  // 导出为 JSON
  async exportToJson(): Promise<string> {
    const allMemos = await localDB.memos.toArray();
    return JSON.stringify(allMemos, null, 2);
  },
  
  // 下载 JSON 文件
  async downloadJson(): Promise<void> {
    const json = await memoService.exportToJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snap-memo-export-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
};