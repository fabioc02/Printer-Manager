'use client'

import type React from 'react'
import { useMemo } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { motion } from 'framer-motion'
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  HardDrive, 
  Layers, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Calendar,
  Zap
} from 'lucide-react'
import { formatBytes } from '@/lib/utils'

interface StudioFile {
  id: string
  name: string
  size: number
  type: string
  uploadDate: Date
  preview?: string
  metadata?: {
    version?: string
    layers?: number
    dimensions?: { width: number; height: number }
    complexity?: number
  }
  printStatus: 'pending' | 'printing' | 'completed' | 'failed'
}

interface StatsOverviewProps {
  files: StudioFile[]
  detailed?: boolean
}

export function StatsOverview({ files, detailed = false }: StatsOverviewProps): React.JSX.Element {
  const stats = useMemo(() => {
    const totalFiles = files.length
    const totalSize = files.reduce((sum, file) => sum + file.size, 0)
    const totalLayers = files.reduce((sum, file) => sum + (file.metadata?.layers || 0), 0)
    const avgComplexity = files.length > 0 ? 
      files.reduce((sum, file) => sum + (file.metadata?.complexity || 0), 0) / files.length : 0

    const statusCounts = {
      pending: files.filter(f => f.printStatus === 'pending').length,
      printing: files.filter(f => f.printStatus === 'printing').length,
      completed: files.filter(f => f.printStatus === 'completed').length,
      failed: files.filter(f => f.printStatus === 'failed').length
    }

    const successRate = totalFiles > 0 ? 
      ((statusCounts.completed) / totalFiles) * 100 : 0

    const recentFiles = files.filter(file => {
      const dayAgo = new Date()
      dayAgo.setDate(dayAgo.getDate() - 1)
      return file.uploadDate > dayAgo
    }).length

    const dimensionsStats = files
      .filter(f => f.metadata?.dimensions)
      .map(f => f.metadata!.dimensions!)

    const avgDimensions = dimensionsStats.length > 0 ? {
      width: Math.round(dimensionsStats.reduce((sum, d) => sum + d.width, 0) / dimensionsStats.length),
      height: Math.round(dimensionsStats.reduce((sum, d) => sum + d.height, 0) / dimensionsStats.length)
    } : null

    const largestFile = files.reduce((largest, file) => 
      file.size > largest.size ? file : largest, 
      { size: 0, name: '' }
    )

    const mostComplexFile = files.reduce((complex, file) => 
      (file.metadata?.complexity || 0) > (complex.metadata?.complexity || 0) ? file : complex,
      { metadata: { complexity: 0 }, name: '' }
    )

    return {
      totalFiles,
      totalSize,
      totalLayers,
      avgComplexity,
      statusCounts,
      successRate,
      recentFiles,
      avgDimensions,
      largestFile,
      mostComplexFile
    }
  }, [files])

  if (!detailed && files.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <BarChart3 className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">Estatísticas aparecerão aqui após carregar arquivos</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Resumo Básico */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total de Arquivos</p>
                  <p className="text-2xl font-bold text-purple-600">{stats.totalFiles}</p>
                </div>
                <FileText className="w-8 h-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Tamanho Total</p>
                  <p className="text-2xl font-bold text-blue-600">{formatBytes(stats.totalSize)}</p>
                </div>
                <HardDrive className="w-8 h-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Taxa de Sucesso</p>
                  <p className="text-2xl font-bold text-green-600">{stats.successRate.toFixed(1)}%</p>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Arquivos Recentes</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.recentFiles}</p>
                  <p className="text-xs text-gray-500">últimas 24h</p>
                </div>
                <Calendar className="w-8 h-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {detailed && (
        <>
          {/* Status das Impressões */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Status das Impressões
              </CardTitle>
              <CardDescription>
                Distribuição do status dos arquivos na fila
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                    <div>
                      <p className="font-medium">Pendentes</p>
                      <p className="text-2xl font-bold text-yellow-600">{stats.statusCounts.pending}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
                    <div>
                      <p className="font-medium">Imprimindo</p>
                      <p className="text-2xl font-bold text-blue-600">{stats.statusCounts.printing}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                    <div>
                      <p className="font-medium">Concluídos</p>
                      <p className="text-2xl font-bold text-green-600">{stats.statusCounts.completed}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                    <div>
                      <p className="font-medium">Falharam</p>
                      <p className="text-2xl font-bold text-red-600">{stats.statusCounts.failed}</p>
                    </div>
                  </div>
                </div>

                {/* Barra de Progresso Geral */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progresso Geral</span>
                    <span>{stats.successRate.toFixed(1)}% concluído</span>
                  </div>
                  <Progress value={stats.successRate} className="h-3" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Estatísticas Detalhadas */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="w-5 h-5" />
                  Complexidade dos Arquivos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div className="flex justify-between items-center">
                    <span>Total de Camadas:</span>
                    <Badge variant="outline" className="font-bold">
                      {stats.totalLayers}
                    </Badge>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span>Complexidade Média:</span>
                    <Badge 
                      className={
                        stats.avgComplexity > 8 ? 'bg-red-100 text-red-800' :
                        stats.avgComplexity > 5 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }
                    >
                      {stats.avgComplexity.toFixed(1)}
                      {stats.avgComplexity > 8 ? ' (Alta)' :
                       stats.avgComplexity > 5 ? ' (Média)' : ' (Baixa)'}
                    </Badge>
                  </div>
                  
                  {stats.avgDimensions && (
                    <div className="flex justify-between items-center">
                      <span>Dimensões Médias:</span>
                      <Badge variant="outline">
                        {stats.avgDimensions.width} × {stats.avgDimensions.height} px
                      </Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Destaques
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {stats.largestFile.size > 0 && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <HardDrive className="w-4 h-4 text-blue-500" />
                      <span className="font-medium text-blue-800">Maior Arquivo</span>
                    </div>
                    <p className="text-sm text-blue-700">{stats.largestFile.name}</p>
                    <p className="text-xs text-blue-600">{formatBytes(stats.largestFile.size)}</p>
                  </div>
                )}

                {stats.mostComplexFile.metadata?.complexity && stats.mostComplexFile.metadata.complexity > 0 && (
                  <div className="p-3 bg-purple-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Zap className="w-4 h-4 text-purple-500" />
                      <span className="font-medium text-purple-800">Mais Complexo</span>
                    </div>
                    <p className="text-sm text-purple-700">{stats.mostComplexFile.name}</p>
                    <p className="text-xs text-purple-600">
                      Complexidade: {stats.mostComplexFile.metadata.complexity}
                    </p>
                  </div>
                )}

                {stats.recentFiles > 0 && (
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-green-500" />
                      <span className="font-medium text-green-800">Atividade Recente</span>
                    </div>
                    <p className="text-sm text-green-700">
                      {stats.recentFiles} arquivo{stats.recentFiles !== 1 ? 's' : ''} nas últimas 24h
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Alertas e Recomendações */}
          {(stats.statusCounts.failed > 0 || stats.avgComplexity > 8) && (
            <Card className="border-orange-200 bg-orange-50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-orange-800">
                  <AlertCircle className="w-5 h-5" />
                  Recomendações
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-orange-700">
                  {stats.statusCounts.failed > 0 && (
                    <p>• Você tem {stats.statusCounts.failed} impressão{stats.statusCounts.failed !== 1 ? 'ões' : ''} que falharam. Verifique a conexão da impressora e tente novamente.</p>
                  )}
                  {stats.avgComplexity > 8 && (
                    <p>• Seus arquivos têm alta complexidade média. Considere simplificar designs para impressões mais rápidas.</p>
                  )}
                  {stats.totalSize > 100 * 1024 * 1024 && (
                    <p>• Você tem muitos arquivos grandes. Considere organizar ou arquivar designs antigos.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}