import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formata bytes em uma string legível (KB, MB, GB)
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const decimals = 2
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(decimals)) + ' ' + sizes[i]
}

/**
 * Formata uma data em uma string legível
 */
export function formatDate(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  // Se foi há menos de 1 minuto
  if (diffMins < 1) {
    return 'Agora mesmo'
  }
  
  // Se foi há menos de 1 hora
  if (diffMins < 60) {
    return `${diffMins} min atrás`
  }
  
  // Se foi há menos de 24 horas
  if (diffHours < 24) {
    return `${diffHours}h atrás`
  }
  
  // Se foi há menos de 7 dias
  if (diffDays < 7) {
    return `${diffDays} dias atrás`
  }
  
  // Para datas mais antigas, mostrar data formatada
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
