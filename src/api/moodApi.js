import { request } from './http'

export function getMoods() {
  return request('/moods')
}
