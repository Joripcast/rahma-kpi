import { put } from '@vercel/blob';
import { NextResponse } from 'next/server';
import { db } from '../../../../src/db.js';
import { requireAuth, getAuthenticatedUser } from '../../../../src/lib/auth.js';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json(
        { error: 'BLOB_NOT_CONFIGURED', message: 'Vercel Blob belum dikonfigurasi (BLOB_READ_WRITE_TOKEN kosong).' },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const rawFilename = searchParams.get('filename') || 'avatar.png';
    const safeFilename = rawFilename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'avatar.png';

    const contentType = String(request.headers.get('content-type') || 'image/png').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: 'Format gambar harus JPEG, PNG, atau WebP.' },
        { status: 400 }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran foto avatar maksimal 5 MB.' },
        { status: 413 }
      );
    }

    const bodyBuf = Buffer.from(await request.arrayBuffer());
    if (bodyBuf.length === 0) {
      return NextResponse.json({ error: 'File gambar tidak ditemukan pada request.' }, { status: 400 });
    }
    if (bodyBuf.length > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran foto avatar maksimal 5 MB.' },
        { status: 413 }
      );
    }

    const pathname = `avatars/${user.id}/${Date.now()}-${safeFilename}`;
    const blob = await put(pathname, bodyBuf, {
      access: 'private',
      contentType,
      addRandomSuffix: true,
      token: process.env.BLOB_READ_WRITE_TOKEN
    });

    const viewUrl = `/api/avatar/view?pathname=${encodeURIComponent(blob.pathname)}`;
    await db.run(`UPDATE users SET avatar_url = ? WHERE id = ?`, viewUrl, user.id);
    const updatedUser = await getAuthenticatedUser(request);

    return NextResponse.json({
      ...blob,
      viewUrl,
      user: updatedUser
    });
  } catch (err) {
    return NextResponse.json(
      { error: err?.message || 'Gagal mengunggah avatar ke Vercel Blob.' },
      { status: 500 }
    );
  }
}
