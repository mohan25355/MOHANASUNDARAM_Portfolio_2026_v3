import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { Readable } from 'stream';

export const runtime = 'nodejs';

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
    const contentType = (fileDoc.metadata as any)?.contentType || (fileDoc as any).contentType || 'application/octet-stream';
    const fileSize = fileDoc.length;
    const originalName = (fileDoc.metadata as any)?.originalName || fileDoc.filename || 'media';
    const sanitizedFilename = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');

    const searchParams = request.nextUrl.searchParams;
    const isDownload = searchParams.get('download') === 'true';
    const disposition = isDownload
      ? `attachment; filename="${sanitizedFilename}"`
      : `inline; filename="${sanitizedFilename}"`;

    const rangeHeader = request.headers.get('range');

    // Handle HTTP Range Requests (e.g. for PDFs or streaming media)
    if (rangeHeader && !isDownload) {
      const parts = rangeHeader.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize) {
        return new NextResponse(null, {
          status: 416,
          headers: { 'Content-Range': `bytes */${fileSize}` },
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
        },
      });
    }

    // Full Stream Download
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
      },
    });
  } catch (error: any) {
    console.error('[Public Media Stream Error]:', error);
    return NextResponse.json({ error: 'GRIDFS_STREAM_ERROR: Failed to stream media' }, { status: 500 });
  }
}
