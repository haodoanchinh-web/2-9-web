import Fastify from 'fastify'
import cors from '@fastify/cors'
import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

type Participant = {
  id: number
  displayName: string
  platform: 'mock' | 'tiktok'
  createdAt: string
}

const app = Fastify({ logger: true })
const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabase = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
  : null

const participants: Participant[] = [
  { id: 1, displayName: 'Minh Anh', platform: 'mock', createdAt: new Date().toISOString() },
]

await app.register(cors, { origin: true })

app.get('/', async () => ({
  service: '2-9-be',
  message: 'Backend is running',
  endpoints: ['/health', '/api/participants', '/api/comments/mock'],
}))
app.get('/health', async () => ({ status: 'ok', service: '2-9-be' }))
app.get('/api/participants', async (_request, reply) => {
  if (!supabase) return participants

  const { data, error } = await supabase
    .from('participants')
    .select('id, display_name, platform, created_at')
    .order('created_at', { ascending: true })
  if (error) return reply.code(500).send({ error: error.message })

  return data.map((row) => ({
    id: Number(row.id),
    displayName: row.display_name,
    platform: row.platform as Participant['platform'],
    createdAt: row.created_at,
  }))
})

app.post<{ Body: { displayName?: string; content?: string } }>('/api/comments/mock', async (request, reply) => {
  const displayName = request.body.displayName?.trim()
  if (!displayName) return reply.code(400).send({ error: 'displayName is required' })

  if (supabase) {
    const { data, error } = await supabase
      .from('participants')
      .insert({ display_name: displayName.slice(0, 40), platform: 'mock' })
      .select('id, display_name, platform, created_at')
      .single()
    if (error) return reply.code(500).send({ error: error.message })

    return reply.code(201).send({
      id: Number(data.id),
      displayName: data.display_name,
      platform: data.platform as Participant['platform'],
      createdAt: data.created_at,
    })
  }

  const participant: Participant = {
    id: participants.length + 1,
    displayName: displayName.slice(0, 40),
    platform: 'mock',
    createdAt: new Date().toISOString(),
  }
  participants.push(participant)
  return reply.code(201).send(participant)
})

const port = Number(process.env.PORT ?? 3000)
await app.listen({ port, host: '0.0.0.0' })