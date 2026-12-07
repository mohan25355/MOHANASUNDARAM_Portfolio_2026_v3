import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { classifyMongoError, sanitizeMongoErrorForLog } from '@/lib/mongodb/client';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';

export const runtime = 'nodejs';

const SAFE_SERVED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'application/pdf',
]);

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const fileId = params.id;

    if (!fileId || !ObjectId.isValid(fileId)) {
      return NextResponse.json({ error: 'INVALID_OBJECT_ID: Invalid media ID format' }, { status: 400 });
    }

    const bucket = await getGridFSBucket();
    const objectId = new ObjectId(fileId);

    const files = await bucket.find({ _id: objectId }).toArray();
    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'GRIDFS_FILE_NOT_FOUND: Media file does not exist' }, { status: 404 });
    }

    const fileDoc = files[0];
    const rawContentType =
      (fileDoc.metadata as any)?.contentType || (fileDoc as any).contentType || 'application/octet-stream';
    const contentType = SAFE_SERVED_MIME_TYPES.has(rawContentType)
      ? rawContentType
      : 'application/octet-stream';
    const fileSize = fileDoc.length;
    const originalName = (fileDoc.metadata as any)?.originalName || fileDoc.filename || 'media';
    const sanitizedFilename = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');

    const searchParams = request.nextUrl.searchParams;
    const isDownload = searchParams.get('download') === 'true' || contentType === 'application/octet-stream';
    const disposition = isDownload
      ? `attachment; filename="${sanitizedFilename}"`
      : `inline; filename="${sanitizedFilename}"`;

    const rangeHeader = request.headers.get('range');

    if (rangeHeader && !isDownload) {
      const rangeMatch = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
      if (!rangeMatch || fileSize <= 0) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      const start = Number(rangeMatch[1]);
      const end = rangeMatch[2] !== '' ? Number(rangeMatch[2]) : fileSize - 1;

      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start < 0 ||
        end < start ||
        start >= fileSize ||
        end >= fileSize
      ) {
        return new NextResponse(null, {
          status: 416,
          headers: {
            'Content-Range': `bytes */${fileSize}`,
            'X-Content-Type-Options': 'nosniff',
          },
        });
      }

      const chunksize = end - start + 1;
      const downloadStream = bucket.openDownloadStream(objectId, { start, end: end + 1 });

      const webStream = new ReadableStream({
        start(controller) {
          downloadStream.on('data', (chunk) => controller.enqueue(chunk));
          downloadStream.on('end', () => controller.close());
          downloadStream.on('error', (err) => controller.error(err));
        },
      });

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize.toString(),
          'Content-Type': contentType,
          'Content-Disposition': disposition,
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const downloadStream = bucket.openDownloadStream(objectId);

    const webStream = new ReadableStream({
      start(controller) {
        downloadStream.on('data', (chunk) => controller.enqueue(chunk));
        downloadStream.on('end', () => controller.close());
        downloadStream.on('error', (err) => controller.error(err));
      },
    });

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': fileSize.toString(),
        'Content-Disposition': disposition,
        'Cache-Control': 'public, max-age=31536000, immutable',
        'Accept-Ranges': 'bytes',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    const code = classifyMongoError(err);
    console.error(`[Public Media Stream Error] (${code}):`, sanitizeMongoErrorForLog(err));
    return NextResponse.json(
      { error: 'GRIDFS_STREAM_ERROR: Failed to stream media', code },
      { status: 500 }
    );
  }
}
