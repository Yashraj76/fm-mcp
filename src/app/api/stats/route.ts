import { STATUS_FRESH_MS } from '@/lib/status/connection-status'
import { apiSuccess, apiServerError } from '@/lib/utils/api-response'
import { db } from '@/lib/db'
import { withAuth } from "@/lib/auth/api-guard";
import { logger } from '@/lib/logger'

// GET /api/stats - Get dashboard statistics
export const GET = withAuth(async (req, { params, userId }) => {
    try {
    // One parallel wave of grouped queries. Each extra query or sequential
    // wave costs several database round trips, so derive totals from groups.
    const [connectionGroups, connectedConnections, serverGroups, tools, deployments, executionGroups] = await Promise.all([
      db.fMConnection.groupBy({ by: ['status'], where: { userId }, _count: { _all: true } }),
      // Old successes don't count: the host may be long gone.
      db.fMConnection.count({
        where: { userId, status: 'connected', lastTested: { gte: new Date(Date.now() - STATUS_FRESH_MS) } },
      }),
      db.mcpServer.groupBy({ by: ['status'], where: { userId }, _count: { _all: true } }),
      db.tool.count({ where: { server: { userId }, deletedAt: null } }),
      db.deployment.count({ where: { server: { userId } } }),
      db.toolExecution.groupBy({
        by: ['status'],
        where: { tool: { server: { userId } } },
        _count: { _all: true, duration: true },
        _sum: { duration: true },
      }),
    ])

    const countOf = (
      groups: { status: string; _count: { _all: number } }[],
      ...statuses: string[]
    ) => groups
      .filter((g) => statuses.length === 0 || statuses.includes(g.status))
      .reduce((sum, g) => sum + g._count._all, 0)

    const connections = countOf(connectionGroups)
    const servers = countOf(serverGroups)
    const activeServers = countOf(serverGroups, 'staging', 'deployed')
    const totalExecutions = countOf(executionGroups)
    const passedExecutions = countOf(executionGroups, 'success')
    const failedExecutions = countOf(executionGroups, 'error')

    // Average over rows that recorded a duration, same as SQL AVG().
    const timedExecutions = executionGroups.reduce((sum, g) => sum + g._count.duration, 0)
    const totalDuration = executionGroups.reduce((sum, g) => sum + (g._sum.duration ?? 0), 0)
    const avgDuration = timedExecutions > 0 ? Math.round(totalDuration / timedExecutions) : 0

    return apiSuccess({
      totalConnections: connections,
      connectedConnections,
      activeServers,
      totalServers: servers,
      totalTools: tools,
      totalDeployments: deployments,
      apiStats: {
        total: totalExecutions,
        passed: passedExecutions,
        failed: failedExecutions,
        avgDuration
      }
    })
  } catch (error) {
    logger.error({ err: error }, 'Error fetching stats:')
    return apiServerError('Failed to fetch stats')
  }
})
