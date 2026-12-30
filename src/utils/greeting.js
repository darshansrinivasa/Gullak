import dayjs from 'dayjs'

export function getTimeGreeting(date = dayjs()) {
  const hour = date.hour()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function getFirstName(fullName) {
  return fullName.trim().split(/\s+/)[0] || fullName
}
