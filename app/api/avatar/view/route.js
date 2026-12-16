import { NextResponse } from 'next/server';
import { get } from '@vercel/blob';
import { getAuthenticatedUser } from '../../../../src/lib/auth.js';

export async function GET(request) {
  const pathname = request.nextUrl.searchParams.get('pathname');

  // Tolak nilai yang akan ditulis ulang oleh fetch() agar canReadBlob memeriksa path persis yang dibaca get()
  if (
    !pathname ||
    /%|^https?:/.test(pathname) ||
    decodeURIComponent(new URL('https://blob.invalid/' + pathname).pathname) !==
      '/' + pathname
  ) {
    return NextResponse.json({ error: 'Invalid pathname' }, { status: 400 });
  }

  const user = await getAuthenticatedUser(request);
  if (!user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!canReadBlob(user.id, pathname)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const result = await get(pathname, {
    access: 'private',
    token: process.env.BLOB_READ_WRITE_TOKEN
  });
  if (result?.statusCode !== 200) {
    return new NextResponse('Not found', { status: 404 });
  }

  // Hanya izinkan inline untuk tipe pasif; unduh sebagai attachment untuk tipe lain
  const inlineTypes =
    /^((image|audio|video)\/[a-z0-9.-]+|text\/plain|application\/(json|pdf))$/i;
  let contentDisposition = result.blob.contentDisposition || 'inline';
  if (!inlineTypes.test(result.blob.contentType)) {
    contentDisposition = contentDisposition.replace(/^inline/i, 'attachment');
  }

  return new NextResponse(result.stream, {
    headers: {
      'Content-Type': result.blob.contentType,
      'Content-Disposition': contentDisposition,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

function canReadBlob(userId, pathname) {
  return pathname.startsWith(`avatars/${userId}/`);
}
