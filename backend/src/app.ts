
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

import healthRoutes from './routes/health.routes.js'
import authRoutes from './modules/auth/auth.routes.js'

const app = express()

// Security headers
app.use(helmet())

// Allow frontend requests
app.use(cors())

// Parse incoming JSON request bodies
app.use(express.json({ limit: '10mb' }))

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }))

// Root endpoint
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Abelchat API',
  })
})

// Health check routes
app.use('/api/health', healthRoutes)

// Authentication routes
app.use('/api/auth', authRoutes)

export default app
