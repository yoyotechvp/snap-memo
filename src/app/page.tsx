'use client';

import React, { useState, useEffect } from 'react';
import { memoService } from '../lib/services/memoService';
import { syncService } from '../lib/services/syncService';
import { Memo } from '../lib/db/local';
import { useSession, signIn, signOut } from 'next-auth/react';

const HomePage = () => {
  const { data: session } = useSession();
  const [memos, setMemos] = useState<Memo[]>([]);
  const [filteredMemos, setFilteredMemos] = useState<Memo[]>([]);
  const [selectedMemo, setSelectedMemo] = useState<Memo | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<{ lastSync: number; pendingChanges: number }>({
    lastSync: 0,
    pendingChanges: 0
  });
  const [isSyncing, setIsSyncing] = useState(false);

  // 加载备忘录
  useEffect(() => {
    loadMemos();
  }, [loadMemos]);

  const applyFilters = React.useCallback((memoList: Memo[]) => {
    if (searchQuery) {
      memoService.searchMemos(searchQuery).then(setFilteredMemos);
    } else if (activeTag) {
      memoService.filterByTag(activeTag).then(setFilteredMemos);
    } else {
      setFilteredMemos(memoList);
    }
  }, [searchQuery, activeTag]);

  const loadMemos = React.useCallback(async () => {
    const loadedMemos = await memoService.getAllMemos();
    setMemos(loadedMemos);
    applyFilters(loadedMemos);
  }, [applyFilters]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (e.target.value) {
      memoService.searchMemos(e.target.value).then(setFilteredMemos);
    } else {
      applyFilters(memos);
    }
  };

  const handleTagFilter = (tag: string) => {
    if (activeTag === tag) {
      setActiveTag(null);
      applyFilters(memos);
    } else {
      setActiveTag(tag);
      memoService.filterByTag(tag).then(setFilteredMemos);
    }
  };

  // 加载同步状态
  const loadSyncStatus = async () => {
    const status = await syncService.getSyncStatus();
    setSyncStatus(status);
  };

  // 执行同步
  const handleSync = async () => {
    if (!session || !session.user) return;
    
    setIsSyncing(true);
    try {
      const status = await syncService.sync(session.user.id);
      setSyncStatus(status);
      loadMemos();
    } catch (error) {
      console.error('同步失败:', error);
    } finally {
      setIsSyncing(false);
    }
  };

  // 监听登录状态变化
  useEffect(() => {
    if (session && session.user) {
      handleSync();
    }
  }, [session]);

  // 定期加载同步状态
  useEffect(() => {
    const interval = setInterval(loadSyncStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  // 创建新备忘录
  const handleCreateMemo = async () => {
    const newMemo = await memoService.createMemo({
      title: '新备忘录',
      content: '',
      tags: [],
      pinned: false
    });
    setSelectedMemo(newMemo);
    setTitle(newMemo.title);
    setContent(newMemo.content);
    setTags(newMemo.tags);
    loadMemos();
  };

  // 选择备忘录
  const handleSelectMemo = (memo: Memo) => {
    setSelectedMemo(memo);
    setTitle(memo.title);
    setContent(memo.content);
    setTags(memo.tags);
  };

  // 保存备忘录
  const handleSaveMemo = async () => {
    if (!selectedMemo) return;
    await memoService.updateMemo(selectedMemo.id, {
      title,
      content,
      tags
    });
    loadMemos();
  };

  // 自动保存
  const handleAutoSave = () => {
    if (!selectedMemo) return;
    memoService.autoSave(selectedMemo.id, content, title, tags);
  };

  // 删除备忘录
  const handleDeleteMemo = async () => {
    if (!selectedMemo) return;
    await memoService.deleteMemo(selectedMemo.id);
    setSelectedMemo(null);
    setTitle('');
    setContent('');
    setTags([]);
    loadMemos();
  };

  // 切换置顶
  const handleTogglePin = async () => {
    if (!selectedMemo) return;
    await memoService.togglePin(selectedMemo.id);
    loadMemos();
  };

  // 添加标签
  const handleAddTag = () => {
    if (tagInput && !tags.includes(tagInput)) {
      setTags([...tags, tagInput]);
      setTagInput('');
    }
  };

  // 删除标签
  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag));
  };

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 移动端侧边栏按钮 */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 bg-white rounded-md shadow-md"
        >
          ☰
        </button>
      </div>

      {/* 侧边栏 - 备忘录列表 */}
      <div className={`fixed lg:static inset-y-0 left-0 z-40 w-80 border-r border-gray-200 bg-white transform transition-transform duration-300 ease-in-out ${
        mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      }`}>
        <div className="p-4 border-b border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-xl font-bold text-gray-900">Snap Memo</h1>
            {session ? (
              <div className="flex items-center space-x-2">
                <span className="text-sm text-gray-600">
                  {session.user?.name || '用户'}
                </span>
                <button
                  onClick={() => signOut()}
                  className="text-xs px-2 py-1 bg-gray-200 rounded hover:bg-gray-300"
                >
                  登出
                </button>
              </div>
            ) : (
              <button
                onClick={() => signIn()}
                className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                登录
              </button>
            )}
          </div>
          <div className="space-y-2">
            <button
              onClick={handleCreateMemo}
              className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
            >
              新建备忘录
            </button>
            {session && (
              <button
                onClick={handleSync}
                disabled={isSyncing}
                className={`w-full py-2 px-4 rounded-md transition-colors ${
                  isSyncing
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {isSyncing ? '同步中...' : '同步'}
              </button>
            )}
            <button
              onClick={() => memoService.downloadJson()}
              className="w-full py-2 px-4 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors"
            >
              导出 JSON
            </button>
            <div className="text-xs text-gray-500 mt-2">
              {syncStatus.pendingChanges > 0 && (
                <p className="text-yellow-600">{syncStatus.pendingChanges} 个待同步更改</p>
              )}
              {syncStatus.lastSync > 0 && (
                <p>上次同步: {new Date(syncStatus.lastSync).toLocaleString()}</p>
              )}
            </div>
          </div>
        </div>
        <div className="p-4">
          {/* 搜索框 */}
          <div className="mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearch}
              className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="搜索备忘录..."
            />
          </div>
          
          {/* 标签过滤 */}
          {memos.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">
                标签
              </h3>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set(memos.flatMap(memo => memo.tags))).map(tag => (
                  <button
                    key={tag}
                    onClick={() => handleTagFilter(tag)}
                    className={`px-3 py-1 rounded-full text-sm ${
                      activeTag === tag
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}
          
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">
            备忘录列表
          </h2>
          <div className="space-y-2">
            {filteredMemos.map(memo => (
              <div
                key={memo.id}
                onClick={() => {
                  handleSelectMemo(memo);
                  setMobileSidebarOpen(false);
                }}
                className={`p-3 rounded-md cursor-pointer transition-colors ${
                  selectedMemo?.id === memo.id
                    ? 'bg-blue-50 border-l-4 border-blue-500'
                    : 'hover:bg-gray-100'
                }`}
              >
                <div className="flex justify-between items-start">
                  <h3 className="font-medium text-gray-900 truncate">
                    {memo.title || '无标题'}
                  </h3>
                  {memo.pinned && (
                    <span className="text-yellow-500">📌</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 truncate mt-1">
                  {memo.content.substring(0, 50)}
                </p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {memo.tags.slice(0, 2).map(tag => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-0.5 bg-gray-100 rounded-full text-gray-600"
                    >
                      {tag}
                    </span>
                  ))}
                  {memo.tags.length > 2 && (
                    <span className="text-xs px-2 py-0.5 bg-gray-100 rounded-full text-gray-600">
                      +{memo.tags.length - 2}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(memo.updatedAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 移动端遮罩 */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* 主内容区 - 编辑界面 */}
      <div className="flex-1 flex flex-col">
        {selectedMemo ? (
          <>
            <div className="p-4 border-b border-gray-200 bg-white flex justify-between items-center">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={handleAutoSave}
                className="text-xl font-medium border-none focus:ring-0"
                placeholder="输入标题"
              />
              <div className="flex space-x-2">
                <button
                  onClick={handleTogglePin}
                  className="p-2 rounded-md hover:bg-gray-100"
                >
                  {selectedMemo.pinned ? '📌' : '📎'}
                </button>
                <button
                  onClick={handleDeleteMemo}
                  className="p-2 rounded-md hover:bg-red-100 text-red-500"
                >
                  🗑️
                </button>
              </div>
            </div>
            <div className="flex-1 p-4 bg-white overflow-auto">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onBlur={handleAutoSave}
                className="w-full h-full border-none focus:ring-0 text-gray-900"
                placeholder="输入内容..."
                style={{ resize: 'none' }}
              />
            </div>
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                  className="flex-1 p-2 border border-gray-300 rounded-md"
                  placeholder="添加标签"
                />
                <button
                  onClick={handleAddTag}
                  className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
                >
                  添加
                </button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map(tag => (
                  <div
                    key={tag}
                    className="flex items-center bg-gray-100 rounded-full px-3 py-1"
                  >
                    <span className="text-sm text-gray-700">{tag}</span>
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-2 text-gray-500 hover:text-gray-700"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            选择或创建一个备忘录
          </div>
        )}
      </div>
    </div>
  );
};

export default HomePage;