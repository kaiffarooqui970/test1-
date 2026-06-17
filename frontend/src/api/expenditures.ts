import client from './client'
import type { Expenditure, ExpenditureRequest } from '../types'

export async function list(): Promise<Expenditure[]> {
  const { data } = await client.get<Expenditure[]>('/expenditures')
  return data
}

export async function create(payload: ExpenditureRequest): Promise<Expenditure> {
  const { data } = await client.post<Expenditure>('/expenditures', payload)
  return data
}

export async function update(id: string, payload: ExpenditureRequest): Promise<Expenditure> {
  const { data } = await client.put<Expenditure>(`/expenditures/${id}`, payload)
  return data
}

export async function remove(id: string): Promise<void> {
  await client.delete(`/expenditures/${id}`)
}
