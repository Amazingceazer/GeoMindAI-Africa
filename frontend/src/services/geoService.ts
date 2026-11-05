import { riskData } from '../data/mockData'
export const getRiskLocations = () => riskData
export const searchLocation = async (query: string) => ({ query, locations: riskData.filter(item => item.label.toLowerCase().includes(query.toLowerCase())) })
