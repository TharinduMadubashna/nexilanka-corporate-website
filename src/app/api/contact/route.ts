import { NextRequest, NextResponse } from 'next/server';
import { createInquiry } from '@/lib/cms/inquiries';

// Simple in-memory rate limiting map: ip -> timestamps
const submissionTimestamps = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_SUBMISSIONS_PER_WINDOW = 5;

export async function POST(req: NextRequest) {
  try {
    const ipAddress = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || '127.0.0.1';

    // Rate limiting check
    const now = Date.now();
    const timestamps = submissionTimestamps.get(ipAddress) || [];
    const validTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

    if (validTimestamps.length >= MAX_SUBMISSIONS_PER_WINDOW) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED: Too many inquiry submissions from your IP. Please try again in a few minutes.',
          code: 'RATE_LIMIT_EXCEEDED',
        },
        { status: 429 }
      );
    }

    const body = await req.json();

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'INVALID_PAYLOAD: Malformed request payload.', code: 'INVALID_PAYLOAD' },
        { status: 400 }
      );
    }

    // Honeypot anti-spam defense
    if (body.website && typeof body.website === 'string' && body.website.trim().length > 0) {
      return NextResponse.json(
        { success: true, message: 'Your inquiry has been received.' },
        { status: 200 }
      );
    }

    const result = createInquiry(body, ipAddress);

    // Record timestamp
    validTimestamps.push(now);
    submissionTimestamps.set(ipAddress, validTimestamps);

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    if (err.message && err.message.startsWith('INVALID_INPUT:')) {
      const code = err.message.includes('MISSING_REQUIRED_FIELDS')
        ? 'MISSING_REQUIRED_FIELDS'
        : err.message.includes('INVALID_EMAIL')
        ? 'INVALID_EMAIL'
        : err.message.includes('INPUT_TOO_LONG')
        ? 'INPUT_TOO_LONG'
        : err.message.includes('DUPLICATE_SUBMISSION')
        ? 'DUPLICATE_SUBMISSION'
        : 'INVALID_INPUT';
      return NextResponse.json({ error: err.message, code }, { status: 400 });
    }
    // Return sanitized generic error
    console.error('Contact submission error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred while processing your inquiry. Please try again later.' },
      { status: 500 }
    );
  }
}
