import client from './client'
import type {
  PortfolioOverview,
  RetirementProjection,
  RetirementSettings,
  RetirementSettingsRequest,
} from '../types'

export async function getOverview(): Promise<PortfolioOverview> {
  const { data } = await client.get<PortfolioOverview>('/portfolio/overview')
  return data
}

export async function getRetirementProjection(): Promise<RetirementProjection> {
  const { data } = await client.get<RetirementProjection>('/portfolio/retirement')
  return data
}

export async function getRetirementSettings(): Promise<RetirementSettings> {
  const { data } = await client.get<RetirementSettings>('/portfolio/retirement-settings')
  return data
}

export async function updateRetirementSettings(
  payload: RetirementSettingsRequest,
): Promise<RetirementSettings> {
  const { data } = await client.put<RetirementSettings>(
    '/portfolio/retirement-settings',
    payload,
  )
  return data
}
