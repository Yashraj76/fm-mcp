import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { withAdminSession } from '@/lib/admin/client'
import { withAuth } from "@/lib/auth/api-guard";
import { logger } from '@/lib/logger'

type Params = { params: Promise<{ id: string }> }
export const POST = withAuth(async (_req, { params, userId }) => {
    const startTime = Date.now()
    try {
    const { id } = await params
    const server = await db.fMServerConnection.findFirst({
      where: { id, userId }
    })
    if (!server) return NextResponse.json({ success: false, error: 'Not found', code: 'NOT_FOUND' }, { status: 404 })

    await withAdminSession(server, async (client) => {
      await client.getDatabases() // simple test — if this succeeds, we're connected
    })

    await db.fMServerConnection.update({
      where: { id },
      data: { status: 'online', lastTestedAt: new Date(), lastError: null },
    })

    return NextResponse.json({
      success: true,
      data: { status: 'online', duration: Date.now() - startTime },
    })
    } catch (e: any) {
    const { id } = await params
    await db.fMServerConnection.update({
      where: { id },
      data: { status: 'error', lastTestedAt: new Date(), lastError: e.message },
    }).catch(() => {})

    logger.error({ err: e }, '[server-connections/test]')
    return NextResponse.json({
      success: false,
      error: e.message || 'Connection failed',
      code: 'CONNECTION_FAILED',
      data: { status: 'error', duration: Date.now() - startTime },
    }, { status: 500 })
    }
    });
