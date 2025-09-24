'use client'

import type React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Printer, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Settings, 
  Zap,
  AlertTriangle,
  WifiOff,
  Cpu
} from 'lucide-react'
import { formatBytes } from '@/lib/utils'
import { toast } from 'sonner'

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

interface PrintQueueProps {
  files: StudioFile[]
  onPrintFile: (fileId: string) => void
}

interface PrinterStatus {
  id: string
  name: string
  status: 'idle' | 'printing' | 'paused' | 'error' | 'offline'
  currentJob?: string
  progress?: number
  estimatedTimeLeft?: number
}

export function PrintQueue({ files, onPrintFile }: PrintQueueProps): React.JSX.Element {
  const [selectedPrinter, setSelectedPrinter] = useState<string>('')
  // ZERO impressoras fictícias - array vazio
  const [printers] = useState<PrinterStatus[]>([])

  const printableFiles = files.filter(f => f.printStatus !== 'completed')
  const pendingFiles = files.filter(f => f.printStatus === 'pending')
  const printingFiles = files.filter(f => f.printStatus === 'printing')
  const completedFiles = files.filter(f => f.printStatus === 'completed')
  const failedFiles = files.filter(f => f.printStatus === 'failed')

  const getPrinterStatusIcon = (status: PrinterStatus['status']): React.ReactNode => {
    switch (status) {
      case 'idle':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'printing':
        return <Play className="w-5 h-5 text-blue-500 animate-pulse" />
      case 'paused':
        return <Pause className="w-5 h-5 text-yellow-500" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-500" />
      case 'offline':
        return <WifiOff className="w-5 h-5 text-gray-500" />
    }
  }

  const getPrinterStatusText = (status: PrinterStatus['status']): string => {
    switch (status) {
      case 'idle': return 'Disponível'
      case 'printing': return 'Imprimindo'
      case 'paused': return 'Pausado'
      case 'error': return 'Erro'
      case 'offline': return 'Offline'
    }
  }

  const getPrinterStatusColor = (status: PrinterStatus['status']): string => {
    switch (status) {
      case 'idle': return 'bg-green-100 text-green-800'
      case 'printing': return 'bg-blue-100 text-blue-800'
      case 'paused': return 'bg-yellow-100 text-yellow-800'
      case 'error': return 'bg-red-100 text-red-800'
      case 'offline': return 'bg-gray-100 text-gray-800'
    }
  }

  const getFileStatusIcon = (status: StudioFile['printStatus']): React.ReactNode => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'printing':
        return <Play className="w-4 h-4 text-blue-500 animate-pulse" />
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />
    }
  }

  const getFileStatusText = (status: StudioFile['printStatus']): string => {
    switch (status) {
      case 'pending': return 'Na fila'
      case 'printing': return 'Imprimindo'
      case 'completed': return 'Concluído'
      case 'failed': return 'Falhou'
    }
  }

  const getFileStatusColor = (status: StudioFile['printStatus']): string => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'printing': return 'bg-blue-100 text-blue-800'
      case 'completed': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
    }
  }

  const handlePrintAll = (): void => {
    if (printers.length === 0) {
      toast.error('Nenhuma impressora conectada!', {
        description: 'Vá para a aba "Impressoras" para conectar uma impressora'
      })
      return
    }
    
    const pendingIds = pendingFiles.map(f => f.id)
    pendingIds.forEach(id => onPrintFile(id))
    toast.success(`${pendingIds.length} arquivos enviados para impressão!`)
  }

  const handleRetryFailed = (): void => {
    if (printers.length === 0) {
      toast.error('Nenhuma impressora conectada!', {
        description: 'Vá para a aba "Impressoras" para conectar uma impressora'
      })
      return
    }
    
    const failedIds = failedFiles.map(f => f.id)
    failedIds.forEach(id => onPrintFile(id))
    toast.success(`${failedIds.length} impressões sendo reprocessadas!`)
  }

  const getEstimatedTime = (file: StudioFile): number => {
    // Estimativa baseada no tamanho e complexidade
    const baseTime = Math.ceil(file.size / (1024 * 10)) // 10KB por minuto base
    const complexityMultiplier = file.metadata?.complexity ? file.metadata.complexity / 5 : 1
    return Math.max(1, Math.ceil(baseTime * complexityMultiplier))
  }

  if (files.length === 0) {
    return (
      <motion.div 
        className="text-center py-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <Printer className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-600 mb-2">
          Fila de impressão vazia
        </h3>
        <p className="text-gray-500">
          Carregue arquivos para enviar para impressão
        </p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Status das Impressoras */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Status das Impressoras
          </CardTitle>
          <CardDescription>
            Monitore o status das suas impressoras conectadas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {printers.length === 0 ? (
            <div className="text-center py-8">
              <Printer className="w-12 h-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-700 mb-2">
                Nenhuma impressora conectada
              </h3>
              <p className="text-gray-500 mb-4">
                Vá para a aba "Impressoras" para descobrir e conectar suas impressoras na rede local
              </p>
              <Badge variant="outline" className="text-gray-500">
                0 impressoras disponíveis
              </Badge>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {printers.map((printer) => (
                <Card key={printer.id} className="relative">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{printer.name}</h4>
                      {getPrinterStatusIcon(printer.status)}
                    </div>
                    
                    <Badge className={`text-xs ${getPrinterStatusColor(printer.status)} mb-2`}>
                      {getPrinterStatusText(printer.status)}
                    </Badge>
                    
                    {printer.status === 'printing' && printer.currentJob && (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-600 truncate">
                          Imprimindo: {printer.currentJob}
                        </p>
                        {printer.progress && (
                          <div className="space-y-1">
                            <Progress value={printer.progress} className="h-2" />
                            <div className="flex justify-between text-xs text-gray-500">
                              <span>{printer.progress}%</span>
                              {printer.estimatedTimeLeft && (
                                <span>{printer.estimatedTimeLeft} min restantes</span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {printer.status === 'error' && (
                      <Alert className="mt-2">
                        <AlertTriangle className="w-4 h-4" />
                        <AlertDescription className="text-xs">
                          Verifique a conexão e o material
                        </AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resumo da Fila */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-yellow-600">{pendingFiles.length}</div>
            <div className="text-sm text-gray-600">Na Fila</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Play className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-blue-600">{printingFiles.length}</div>
            <div className="text-sm text-gray-600">Imprimindo</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-green-600">{completedFiles.length}</div>
            <div className="text-sm text-gray-600">Concluídos</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <XCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <div className="text-2xl font-bold text-red-600">{failedFiles.length}</div>
            <div className="text-sm text-gray-600">Falharam</div>
          </CardContent>
        </Card>
      </div>

      {/* Controles de Impressão */}
      {pendingFiles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Controles de Impressão</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex-1">
                <label className="text-sm font-medium mb-2 block">
                  Selecionar Impressora:
                </label>
                {printers.length === 0 ? (
                  <div className="w-full sm:w-64 p-3 border border-dashed border-gray-300 rounded-md text-center text-gray-500">
                    Nenhuma impressora conectada
                  </div>
                ) : (
                  <Select value={selectedPrinter} onValueChange={setSelectedPrinter}>
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue placeholder="Escolha uma impressora" />
                    </SelectTrigger>
                    <SelectContent>
                      {printers.map((printer) => (
                        <SelectItem 
                          key={printer.id} 
                          value={printer.id}
                          disabled={printer.status === 'offline' || printer.status === 'error'}
                        >
                          <div className="flex items-center gap-2">
                            {getPrinterStatusIcon(printer.status)}
                            {printer.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={handlePrintAll}
                  disabled={printers.length === 0}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Imprimir Todos ({pendingFiles.length})
                </Button>
                
                {failedFiles.length > 0 && (
                  <Button 
                    onClick={handleRetryFailed}
                    disabled={printers.length === 0}
                    variant="outline"
                    className="disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-4 h-4 mr-2" />
                    Tentar Novamente ({failedFiles.length})
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de Arquivos na Fila */}
      <Card>
        <CardHeader>
          <CardTitle>Fila de Impressão</CardTitle>
          <CardDescription>
            {files.length} arquivo{files.length !== 1 ? 's' : ''} total
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <AnimatePresence>
              {files.map((file, index) => (
                <motion.div
                  key={file.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex items-center gap-2">
                          {getFileStatusIcon(file.printStatus)}
                          <div>
                            <h4 className="font-medium text-sm">{file.name}</h4>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              <span>{formatBytes(file.size)}</span>
                              {file.metadata?.layers && (
                                <span>{file.metadata.layers} camadas</span>
                              )}
                              {file.printStatus === 'pending' && (
                                <span>~{getEstimatedTime(file)} min</span>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <Badge className={`text-xs ${getFileStatusColor(file.printStatus)}`}>
                          {getFileStatusText(file.printStatus)}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        {file.printStatus === 'pending' && (
                          <Button 
                            size="sm"
                            onClick={() => {
                              if (printers.length === 0) {
                                toast.error('Nenhuma impressora conectada!', {
                                  description: 'Vá para a aba "Impressoras" para conectar uma impressora'
                                })
                                return
                              }
                              onPrintFile(file.id)
                            }}
                            className="bg-purple-500 hover:bg-purple-600 text-white"
                          >
                            <Printer className="w-3 h-3 mr-1" />
                            Imprimir
                          </Button>
                        )}
                        
                        {file.printStatus === 'failed' && (
                          <Button 
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (printers.length === 0) {
                                toast.error('Nenhuma impressora conectada!', {
                                  description: 'Vá para a aba "Impressoras" para conectar uma impressora'
                                })
                                return
                              }
                              onPrintFile(file.id)
                            }}
                          >
                            <RotateCcw className="w-3 h-3 mr-1" />
                            Tentar Novamente
                          </Button>
                        )}
                        
                        {file.printStatus === 'printing' && (
                          <div className="flex items-center gap-2">
                            <Cpu className="w-4 h-4 text-blue-500 animate-spin" />
                            <span className="text-sm text-blue-600">Processando...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}