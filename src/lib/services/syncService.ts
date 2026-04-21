import { localDB, Memo } from '../db/local';

// 只在服务器端导入 serverDB
let serverDB: any;
if (typeof window === 'undefined') {
  serverDB = require('../db/server').serverDB;
}

interface SyncStatus {
  lastSync: number;
  pendingChanges: number;
}

export const syncService = {
  // 获取同步状态
  async getSyncStatus(): Promise<SyncStatus> {
    const pendingChanges = await localDB.memos.where('synced').equals(false).count();
    return {
      lastSync: Date.now(),
      pendingChanges
    };
  },
  
  // 同步到服务器
  async syncToServer(userId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      // 在客户端，通过 API 同步
      try {
        const unsyncedMemos = await localDB.memos.where('synced').equals(false).toArray();
        if (unsyncedMemos.length > 0) {
          const response = await fetch('/api/sync', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              memos: unsyncedMemos,
              action: 'upload',
            }),
          });
          
          if (response.ok) {
            // 批量标记为已同步
            const updatedMemos = unsyncedMemos.map(memo => ({
              ...memo,
              synced: true
            }));
            await localDB.transaction('rw', localDB.memos, async () => {
              for (const memo of updatedMemos) {
                await localDB.memos.put(memo);
              }
            });
          }
        }
      } catch (error) {
        console.error('同步到服务器失败:', error);
      }
      return;
    }
    
    // 服务器端逻辑
    const unsyncedMemos = await localDB.memos.where('synced').equals(false).toArray();
    
    for (const memo of unsyncedMemos) {
      try {
        // 上传到服务器
        await serverDB.upsertMemo(memo, userId);
        // 标记为已同步
        await localDB.memos.put({
          ...memo,
          synced: true
        });
      } catch (error) {
        console.error('同步到服务器失败:', error);
      }
    }
  },
  
  // 从服务器同步
  async syncFromServer(userId: string): Promise<void> {
    if (typeof window !== 'undefined') {
      // 在客户端，通过 API 同步
      try {
        const response = await fetch('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'download',
          }),
        });
        
        if (response.ok) {
          const data = await response.json();
          const serverMemos = data.memos;
          
          for (const serverMemo of serverMemos) {
            const localMemo = await localDB.memos.get(serverMemo.id);
            
            if (!localMemo) {
              // 本地不存在，直接添加
              await localDB.memos.add({
                ...serverMemo,
                synced: true
              });
            } else {
              // 本地存在，解决冲突
              await syncService.resolveConflict(localMemo, serverMemo);
            }
          }
        }
      } catch (error) {
        console.error('从服务器同步失败:', error);
      }
      return;
    }
    
    // 服务器端逻辑
    const serverMemos = await serverDB.getMemosByUserId(userId);
    
    for (const serverMemo of serverMemos) {
      const localMemo = await localDB.memos.get(serverMemo.id);
      
      if (!localMemo) {
        // 本地不存在，直接添加
        await localDB.memos.add({
          ...serverMemo,
          synced: true
        });
      } else {
        // 本地存在，解决冲突
        await syncService.resolveConflict(localMemo, serverMemo);
      }
    }
  },
  
  // 解决冲突
  async resolveConflict(localMemo: Memo, serverMemo: Memo): Promise<void> {
    if (localMemo.syncVersion > serverMemo.syncVersion) {
      // 本地版本更新，保持本地版本
      await localDB.memos.put({
        ...localMemo,
        synced: true
      });
    } else if (localMemo.syncVersion < serverMemo.syncVersion) {
      // 服务器版本更新，使用服务器版本
      await localDB.memos.put({
        ...serverMemo,
        synced: true
      });
    } else {
      // 版本相同，检查更新时间
      if (localMemo.updatedAt > serverMemo.updatedAt) {
        // 本地更新时间更新，保持本地版本
        await localDB.memos.put({
          ...localMemo,
          synced: true
        });
      } else {
        // 服务器更新时间更新，使用服务器版本
        await localDB.memos.put({
          ...serverMemo,
          synced: true
        });
      }
    }
  },
  
  // 双向同步
  async sync(userId: string): Promise<SyncStatus> {
    await syncService.syncToServer(userId);
    await syncService.syncFromServer(userId);
    return syncService.getSyncStatus();
  }
};