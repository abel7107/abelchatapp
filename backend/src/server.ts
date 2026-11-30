import app from './app.js'
import { env } from './config/env.js'
import { prisma } from './config/database.js'

async function startServer() {
  try {
    await prisma.$connect()

    console.log('Connected to PostgreSQL successfully')

    const server = app.listen(env.port, () => {
      console.log(`Abelchat API running at http://localhost:${env.port}`)
      console.log(`Environment: ${env.nodeEnv}`)
    })

    const shutdown = (signal: string) => {
      console.log(`${signal} received. Shutting down server...`)

      server.close(async () => {
        await prisma.$disconnect()

        console.log('Database disconnected')
        console.log('Server closed successfully')

        process.exit(0)
      })
    }

    process.on('SIGINT', () => shutdown('SIGINT'))
    process.on('SIGTERM', () => shutdown('SIGTERM'))
  } catch (error) {
    console.error('Failed to start Abelchat server:', error)

    await prisma.$disconnect()
    process.exit(1)
  }
}

startServer()