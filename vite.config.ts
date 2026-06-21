import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'stub-mysten-sui-subpaths',
      resolveId(id) {
        if (id === '@mysten/sui/grpc' || id === '@mysten/sui/jsonRpc') {
          return id
        }
      },
      load(id) {
        if (id === '@mysten/sui/grpc' || id === '@mysten/sui/jsonRpc') {
          return 'export default {}; export const getJsonRpcFullnodeUrl = () => ""; export const SuiJsonRpcClient = class {}; export const isSuiJsonRpcClient = () => false;'
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    target: 'esnext',
    sourcemap: true,
  },
  optimizeDeps: {
    exclude: ['@mysten-incubation/memwal'],
  },
})