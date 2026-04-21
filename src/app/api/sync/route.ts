import { NextRequest, NextResponse } from 'next/server';
import { serverDB } from '@/lib/db/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  
  if (!session || !session.user) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }
  
  try {
    const userId = session.user.id;
    
    // 确保用户存在
    serverDB.createUser(
      userId,
      session.user.email || '',
      session.user.name || ''
    );
    
    const body = await request.json();
    const { memos, action } = body;
    
    if (action === 'upload') {
      // 上传本地更改到服务器
      for (const memo of memos) {
        serverDB.upsertMemo(memo, userId);
      }
      return NextResponse.json({ success: true });
    } else if (action === 'download') {
      // 从服务器下载备忘录
      const serverMemos = serverDB.getMemosByUserId(userId);
      return NextResponse.json({ success: true, memos: serverMemos });
    } else {
      return NextResponse.json({ error: '无效的操作' }, { status: 400 });
    }
  } catch (error) {
    console.error('同步 API 错误:', error);
    return NextResponse.json({ error: '内部服务器错误' }, { status: 500 });
  }
}