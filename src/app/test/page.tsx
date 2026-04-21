'use client';

import React from 'react';

const TestPage = () => {
  return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">测试页面</h1>
        <p className="mt-4 text-gray-600">如果能看到这个页面，说明 React 组件渲染正常</p>
      </div>
    </div>
  );
};

export default TestPage;