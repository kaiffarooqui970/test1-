import client from './client'
import type { IncomeSource, IncomeSourceRequest } from '../types'

export async function list(): Promise<IncomeSource[]> {
  const { data } = await client.get<IncomeSource[]>('/income')
  return data
}

export async function create(payload: IncomeSourceRequest): Promise<IncomeSource> {
  const { data } = await client.post<IncomeSource>('/income', payload)
  return data
}

export async function update(id: string, payload: IncomeSourceRequest): Promise<IncomeSource> {
  const { data } = await client.put<IncomeSource>(`/income/${id}`, payload)
  return data
}

export async function remove(id: string): Promise<void> {
  await client.delete(`/income/${id}`)
}
