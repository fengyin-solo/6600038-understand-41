<template>
  <div class="min-h-screen bg-slate-900 text-slate-200 flex flex-col">
    <header class="border-b border-slate-700 px-6 py-4">
      <h1 class="text-2xl font-bold text-cyan-400">API Mock 服务器与请求调试器</h1>
      <p class="text-sm text-slate-500 mt-1">响应模板编辑 · 动态数据生成 · 延迟/错误注入 · 请求历史</p>
    </header>
    <div class="flex flex-1 overflow-hidden">
      <div class="w-64 border-r border-slate-700 p-4 space-y-2 overflow-y-auto">
        <div class="flex items-center justify-between mb-3">
          <h3 class="text-sm font-bold text-slate-400">Mock 路由</h3>
          <button @click="store.addRoute" class="text-xs px-2 py-1 bg-cyan-600 hover:bg-cyan-500 rounded">+ 添加</button>
        </div>
        <div v-for="route in store.routes" :key="route.id" @click="store.selectRoute(route)"
          :class="['cursor-pointer p-2 rounded border text-xs transition-all', store.selectedRoute?.id === route.id ? 'border-cyan-500 bg-cyan-900/30' : 'border-slate-700 hover:border-slate-500']">
          <div class="flex items-center gap-1 mb-1">
            <span class="font-bold" :class="methodColors[route.method]">{{ route.method }}</span>
            <span class="text-slate-300 truncate">{{ route.path }}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="text-slate-500">{{ route.statusCode }}</span>
            <span v-if="route.delay > 0" class="text-orange-400">{{ route.delay }}ms</span>
            <span v-if="route.errorRate > 0" class="text-red-400">{{ route.errorRate }}%err</span>
          </div>
        </div>
      </div>
      <div class="flex-1 p-4 space-y-4 overflow-y-auto">
        <div v-if="store.selectedRoute" class="bg-slate-800 rounded-lg p-4 border border-slate-700 space-y-4">
          <div class="flex items-center gap-3">
            <select v-model="store.selectedRoute.method" class="bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm font-bold" :class="methodColors[store.selectedRoute.method]">
              <option>GET</option><option>POST</option><option>PUT</option><option>DELETE</option><option>PATCH</option>
            </select>
            <input v-model="store.selectedRoute.path" class="flex-1 bg-slate-900 border border-slate-600 rounded px-3 py-1.5 text-sm font-mono focus:outline-none focus:border-cyan-500" placeholder="/api/endpoint" />
            <input v-model.number="store.selectedRoute.statusCode" type="number" class="w-20 bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm text-center" placeholder="200" />
          </div>
          <div class="grid grid-cols-3 gap-3 text-sm">
            <div>
              <label class="text-xs text-slate-500">响应延迟 (ms)</label>
              <input v-model.number="store.selectedRoute.delay" type="number" class="w-full mt-1 bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label class="text-xs text-slate-500">错误注入率 (%)</label>
              <input v-model.number="store.selectedRoute.errorRate" type="number" min="0" max="100" class="w-full mt-1 bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm" />
            </div>
            <div>
              <label class="text-xs text-slate-500">Content-Type</label>
              <select v-model="store.selectedRoute.contentType" class="w-full mt-1 bg-slate-900 border border-slate-600 rounded px-2 py-1.5 text-sm">
                <option>application/json</option><option>text/plain</option><option>application/xml</option>
              </select>
            </div>
          </div>
          <div>
            <label class="text-xs text-slate-500">响应模板 (支持 Faker 模板: {{name}}, {{email}}, {{uuid}}, {{number}}, {{date}})</label>
            <textarea v-model="store.selectedRoute.body" rows="12" class="w-full mt-1 bg-slate-900 border border-slate-600 rounded px-3 py-2 text-sm font-mono text-green-400 focus:outline-none focus:border-cyan-500 resize-none"></textarea>
          </div>
          <div class="flex gap-2">
            <button @click="sendRequest" :disabled="store.isLoading" class="px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded text-sm font-bold">{{ store.isLoading ? '请求中...' : '▶ 发送请求' }}</button>
            <button @click="store.deleteRoute(store.selectedRoute)" class="px-4 py-2 bg-red-700 hover:bg-red-600 rounded text-sm">删除路由</button>
          </div>
        </div>
        <div v-if="store.lastResponse" class="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div class="flex items-center gap-3 mb-3">
            <h3 class="text-sm font-bold text-slate-400">响应结果</h3>
            <span class="text-xs px-2 py-0.5 rounded font-bold" :class="store.lastResponse.status < 400 ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'">{{ store.lastResponse.status }}</span>
            <span class="text-xs text-slate-500">{{ store.lastResponse.duration }}ms</span>
          </div>
          <pre class="bg-slate-900 rounded p-3 text-xs font-mono text-green-400 overflow-x-auto max-h-64 overflow-y-auto">{{ store.lastResponse.body }}</pre>
        </div>
        <div class="bg-slate-800 rounded-lg p-4 border border-slate-700">
          <div class="flex justify-between items-center mb-3">
            <h3 class="text-sm font-bold text-slate-400">请求历史 ({{ store.history.length }})</h3>
            <button @click="store.clearHistory" class="text-xs text-slate-500 hover:text-slate-300">清除</button>
          </div>
          <div class="space-y-1 max-h-48 overflow-y-auto">
            <div v-for="(h, i) in store.history" :key="i" class="flex items-center gap-3 text-xs py-1.5 border-b border-slate-700">
              <span class="font-bold" :class="methodColors[h.method]">{{ h.method }}</span>
              <span class="text-slate-400 font-mono">{{ h.path }}</span>
              <span class="ml-auto px-1.5 rounded" :class="h.status < 400 ? 'text-green-400 bg-green-900/30' : 'text-red-400 bg-red-900/30'">{{ h.status }}</span>
              <span class="text-slate-500">{{ h.duration }}ms</span>
              <span class="text-slate-600">{{ h.time }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useMockStore } from './store/mock'

const store = useMockStore()
const methodColors: Record<string, string> = { GET: 'text-green-400', POST: 'text-blue-400', PUT: 'text-yellow-400', DELETE: 'text-red-400', PATCH: 'text-orange-400' }

async function sendRequest() { await store.simulateRequest() }
onMounted(() => store.init())
</script>
