import { NextRequest } from 'next/server';
import { getCurrentUser, verifyToken } from '@/lib/auth';
import { getUnreadCount } from '@/services/notification.service';

// GET /api/notifications/stream - SSE endpoint for real-time notifications
export async function GET(request: NextRequest) {
  // Check cookie first
  let payload = await getCurrentUser();

  // If no cookie, check for token in query params (for EventSource which can't send headers)
  if (!payload) {
    const token = request.nextUrl.searchParams.get('token');
    if (token) {
      payload = verifyToken(token);
    }
  }

  if (!payload) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let isActive = true;

      // Send initial unread count
      const initialCount = await getUnreadCount(payload.userId);
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: 'unread_count', count: initialCount })}\n\n`)
      );

      // Poll for new notifications every 30 seconds
      const intervalId = setInterval(async () => {
        if (!isActive) return;

        try {
          const count = await getUnreadCount(payload.userId);
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'unread_count', count })}\n\n`)
          );
        } catch (error) {
          console.error('SSE polling error:', error);
        }
      }, 30000);

      // Send heartbeat every 15 seconds to keep connection alive
      const heartbeatId = setInterval(() => {
        if (!isActive) return;
        controller.enqueue(encoder.encode(':heartbeat\n\n'));
      }, 15000);

      // Handle client disconnect
      request.signal.addEventListener('abort', () => {
        isActive = false;
        clearInterval(intervalId);
        clearInterval(heartbeatId);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
