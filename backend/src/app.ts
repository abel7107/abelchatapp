
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'

import { env } from './config/env.js'

import healthRoutes from './routes/health.routes.js'
import authRoutes from './modules/auth/auth.routes.js'

const app = express()

// Security headers.
app.use(helmet())

// Allow authenticated browser requests from our frontend.
app.use(cors({
  origin: env.appUrl,
  credentials: true,
}))

// Parse incoming cookies.
app.use(cookieParser())

// Parse JSON and URL-encoded request bodies.
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to Abelchat API',
  })
})

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)

export default app
