import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, handleAuthError } from '@/lib/auth/guard';
import { validateAndParseImage, MAX_FILE_SIZE } from '@/lib/media/validator';
import { createMediaRecord } from '@/lib/cms/media';
import fs from 'fs';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req, ['super_admin', 'editor']);

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const altText = (formData.get('altText') as string) || '';

    if (!file) {
      return NextResponse.json(
        { error: 'MISSING_FILE: No image file provided in multipart upload.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `FILE_TOO_LARGE: Uploaded file exceeds the 5 MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`, code: 'FILE_TOO_LARGE' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate magic bytes, dimensions, and extension
    let validated;
    try {
      validated = validateAndParseImage(buffer, file.name);
    } catch (valErr: any) {
      const isTypeErr = valErr.message?.includes('UNSUPPORTED_MEDIA_TYPE');
      return NextResponse.json(
        { error: valErr.message || 'File validation failed.', code: isTypeErr ? 'UNSUPPORTED_MEDIA_TYPE' : 'INVALID_IMAGE' },
        { status: isTypeErr ? 415 : 400 }
      );
    }

    // Write file to public/uploads
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const diskPath = path.join(uploadsDir, validated.fileName);
    fs.writeFileSync(diskPath, buffer);

    // Record in database
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';
    const mediaRecord = createMediaRecord(validated, altText, user.id, ipAddress);

    return NextResponse.json({ success: true, media: mediaRecord, ...mediaRecord }, { status: 201 });
  } catch (err: any) {
    return handleAuthError(err);
  }
}
