/*global process */
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import analyzeHandler from './api/analyze.js'

function localAnalyzeApi() {
  return {
    name: 'local-analyze-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/analyze') {
          return next()
        }

        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        try {
          let rawBody = ''
          for await (const chunk of req) {
            rawBody += chunk
          }

          let body
          try {
            body = JSON.parse(rawBody)
          } catch {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Invalid JSON body' }))
            return
          }

          const apiResponse = {
            status(code) {
              res.statusCode = code
              return this
            },
            json(data) {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(data))
            },
          }

          await analyzeHandler({ method: req.method, body }, apiResponse)
        } catch {
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: 'Local API request failed' }))
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.ADAPTION_API_KEY ||= env.ADAPTION_API_KEY
  process.env.ADAPTION_MODEL ||= env.ADAPTION_MODEL

  return {
    plugins: [react(), tailwindcss(), localAnalyzeApi()],
  }
})
