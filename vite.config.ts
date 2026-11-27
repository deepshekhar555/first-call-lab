import react from '@vitejs/plugin-react'
import { defineConfig, type ViteDevServer } from 'vite'

function registerDemoApi(middlewares: ViteDevServer['middlewares']) {
  middlewares.use('/api/v1/hello', (request, response) => {
    if (request.method !== 'GET') {
      response.writeHead(405, { Allow: 'GET' })
      response.end()
      return
    }

    response.writeHead(200, {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
    })
    response.end(JSON.stringify({
      message: 'Your first API call worked.',
      status: 'ok',
      data: {
        greeting: 'Hello, developer!',
        next_step: 'You are ready to build something.',
      },
    }))
  })
}

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/first-call-lab/' : '/',
  plugins: [
    react(),
    {
      name: 'first-call-lab-demo-api',
      configureServer(server) {
        registerDemoApi(server.middlewares)
      },
      configurePreviewServer(server) {
        registerDemoApi(server.middlewares)
      },
    },
  ],
})
