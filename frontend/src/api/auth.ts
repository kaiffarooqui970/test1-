import client from './client'
import type { TokenResponse, AuthUser } from '../types'

export interface RegisterPayload {
  email: string
  password: string
  first_name: string
  last_name: string
  date_of_birth: string
}

export async function login(email: string, password: string): Promise<TokenResponse> {
  const { data } = await client.post<TokenResponse>('/auth/login', { email, password })
  return data
}

export async function register(payload: RegisterPayload): Promise<TokenResponse> {
  const { data } = await client.post<TokenResponse>('/auth/register', payload)
  return data
}

export async function logout(refreshToken: string): Promise<void> {
  await client.post('/auth/logout', { refresh_token: refreshToken })
}

export async function me(): Promise<AuthUser> {
  const { data } = await client.get<AuthUser>('/auth/me')
  return data
}
