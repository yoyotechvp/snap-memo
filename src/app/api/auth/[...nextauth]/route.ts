import NextAuth from 'next-auth';
import { authOptions } from '@/lib/auth';

export { GET, POST } from 'next-auth/app';
export const runtime = 'edge';
export { authOptions };