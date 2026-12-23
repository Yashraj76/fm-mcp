import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { withFMSession } from '@/lib/filemaker/session'
import { withAuth } from "@/lib/auth/api-guard";
import { logger } from '@/lib/logger'
export const POST = withAuth(async (request, { params, userId }) => {
    try {
    const { id } = await params
    const connection = await db.fMConnection.findFirst({
      where: { id, userId }
    })

    if (!connection) {
      return NextResponse.json({ success: false, error: 'Connection not found', code: 'NOT_FOUND' }, { status: 404 })
    }

    // Rate limiting: prevent too many tests
    // If it was tested in the last minute and failed, we might rate limit, but let's just do a basic check

    try {
      await withFMSession(connection, async () => {
        // Just logging in and out is enough to test connectivity
        return true
      })
      
      await db.fMConnection.update({
        where: { id },
        data: {
          status: 'connected',
          lastTested: new Date(),
          lastError: null
        }
      })
      
      return NextResponse.json({ success: true, data: { status: 'connected' } })
    } catch (error: any) {
      logger.error({ err: error }, '[Connection Test Failed]')
      
      await db.fMConnection.update({
        where: { id },
        data: {
          status: 'error',
          lastTested: new Date(),
          lastError: error.message || 'Unknown error'
        }
      })
      
      return NextResponse.json({ 
        success: false, 
        error: error.message || 'Connection test failed', 
        code: 'CONNECTION_FAILED' 
      }, { status: 400 })
    }
    } catch (error: any) {
    logger.error({ err: error }, '[API Error]')
    return NextResponse.json({ success: false, error: 'Internal server error', code: 'SERVER_ERROR' }, { status: 500 })
    }
    });
