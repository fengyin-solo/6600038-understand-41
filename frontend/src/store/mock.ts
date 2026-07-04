import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface MockRoute {
  id: number
  method: string
  path: string
  statusCode: number
  delay: number
  errorRate: number
  contentType: string
  body: string
}

export interface RequestLog {
  method: string; path: string; status: number; duration: number; time: string
}

function fakerReplace(template: string): string {
  return template
    .replace(/\{\{name\}\}/g, () => ['Alice', 'Bob', 'Charlie', 'Diana'][Math.floor(Math.random() * 4)])
    .replace(/\{\{email\}\}/g, () => `user${Math.floor(Math.random() * 9999)}@example.com`)
    .replace(/\{\{uuid\}\}/g, () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16) }))
    .replace(/\{\{number\}\}/g, () => String(Math.floor(Math.random() * 10000)))
    .replace(/\{\{date\}\}/g, () => new Date().toISOString().slice(0, 10))
    .replace(/\{\{bool\}\}/g, () => String(Math.random() > 0.5))
    .replace(/\{\{price\}\}/g, () => (Math.random() * 999 + 1).toFixed(2))
    .replace(/\{\{city\}\}/g, () => ['北京', '上海', '广州', '深圳', '杭州'][Math.floor(Math.random() * 5)])
}

const DEFAULT_ROUTES: Omit<MockRoute, 'id'>[] = [
  { method: 'GET', path: '/api/users', statusCode: 200, delay: 100, errorRate: 0, contentType: 'application/json', body: '{\n  "data": [\n    {"id": {{number}}, "name": "{{name}}", "email": "{{email}}", "created_at": "{{date}}"},\n    {"id": {{number}}, "name": "{{name}}", "email": "{{email}}", "created_at": "{{date}}"}\n  ],\n  "total": {{number}},\n  "page": 1\n}' },
  { method: 'POST', path: '/api/users', statusCode: 201, delay: 200, errorRate: 10, contentType: 'application/json', body: '{\n  "id": {{number}},\n  "uuid": "{{uuid}}",\n  "name": "{{name}}",\n  "email": "{{email}}",\n  "created_at": "{{date}}"\n}' },
  { method: 'GET', path: '/api/products', statusCode: 200, delay: 50, errorRate: 0, contentType: 'application/json', body: '{\n  "products": [\n    {"id": {{number}}, "name": "Product {{number}}", "price": {{price}}, "in_stock": {{bool}}},\n    {"id": {{number}}, "name": "Product {{number}}", "price": {{price}}, "in_stock": {{bool}}},\n    {"id": {{number}}, "name": "Product {{number}}", "price": {{price}}, "in_stock": {{bool}}}\n  ]\n}' },
  { method: 'GET', path: '/api/health', statusCode: 200, delay: 10, errorRate: 0, contentType: 'application/json', body: '{\n  "status": "healthy",\n  "timestamp": "{{date}}",\n  "version": "1.0.0",\n  "uptime": {{number}}\n}' },
  { method: 'DELETE', path: '/api/users/:id', statusCode: 204, delay: 150, errorRate: 5, contentType: 'application/json', body: '{}' },
  { method: 'PUT', path: '/api/settings', statusCode: 200, delay: 80, errorRate: 0, contentType: 'application/json', body: '{\n  "message": "Settings updated",\n  "updated_by": "{{name}}",\n  "updated_at": "{{date}}"\n}' },
]

export const useMockStore = defineStore('mock', () => {
  const routes = ref<MockRoute[]>([])
  const selectedRoute = ref<MockRoute | null>(null)
  const lastResponse = ref<{ status: number; body: string; duration: number } | null>(null)
  const history = ref<RequestLog[]>([])
  const isLoading = ref(false)
  let idCounter = 1

  function init() {
    routes.value = DEFAULT_ROUTES.map(r => ({ ...r, id: idCounter++ }))
    if (routes.value.length > 0) selectRoute(routes.value[0])
  }

  function selectRoute(r: MockRoute) { selectedRoute.value = r }

  function addRoute() {
    const route: MockRoute = { id: idCounter++, method: 'GET', path: '/api/new-endpoint', statusCode: 200, delay: 0, errorRate: 0, contentType: 'application/json', body: '{"message": "Hello {{name}}"}' }
    routes.value.push(route)
    selectRoute(route)
  }

  function deleteRoute(r: MockRoute) {
    routes.value = routes.value.filter(ro => ro.id !== r.id)
    if (selectedRoute.value?.id === r.id) selectedRoute.value = routes.value[0] || null
  }

  async function simulateRequest() {
    if (!selectedRoute.value) return
    isLoading.value = true
    const route = selectedRoute.value
    const start = Date.now()
    await new Promise(res => setTimeout(res, route.delay))
    const hasError = Math.random() * 100 < route.errorRate
    const status = hasError ? (route.statusCode >= 400 ? route.statusCode : 500) : route.statusCode
    const bodyStr = hasError ? JSON.stringify({ error: 'Injected error', code: status }) : fakerReplace(route.body)
    const duration = Date.now() - start
    lastResponse.value = { status, body: bodyStr, duration }
    history.value.unshift({ method: route.method, path: route.path, status, duration, time: new Date().toLocaleTimeString() })
    if (history.value.length > 50) history.value = history.value.slice(0, 50)
    isLoading.value = false
  }

  function clearHistory() { history.value = [] }

  return { routes, selectedRoute, lastResponse, history, isLoading, init, selectRoute, addRoute, deleteRoute, simulateRequest, clearHistory }
})
