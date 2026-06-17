import client from './client'
import type { Investment, InvestmentRequest, AssetType } from '../types'

export async function list(type?: AssetType): Promise<Investment[]> {
  const params = type ? { type } : {}
  const { data } = await client.get<Investment[]>('/investments', { params })
  return data
}

export async function get(id: string): Promise<Investment> {
  const { data } = await client.get<Investment>(`/investments/${id}`)
  return data
}

export async function create(payload: InvestmentRequest): Promise<Investment> {
  const { data } = await client.post<Investment>('/investments', payload)
  return data
}

export async function update(id: string, payload: InvestmentRequest): Promise<Investment> {
  const { data } = await client.put<Investment>(`/investments/${id}`, payload)
  return data
}

export async function remove(id: string): Promise<void> {
  await client.delete(`/investments/${id}`)
}
