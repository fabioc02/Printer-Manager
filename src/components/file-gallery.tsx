'use client'

import type React from 'react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  File, 
  Download, 
  Printer, 
  Trash2, 
  Eye, 
  Calendar, 
  HardDrive, 
  Layers,
  Ruler,
  Search,
  Filter,
  Grid3x3,
  List,
  Clock,
  CheckCircle,
  XCircle,
  Play
} from 'lucide-react'
import { formatBytes, formatDate } from '@/lib/utils'
import { saveAs } from 'file-saver'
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

interface FileGalleryProps {
  files: StudioFile[]
  onDeleteFile: (fileId: string) => void
  onPrintFile: (fileId: string) => void
}

type ViewMode = 'grid' | 'list'
type SortBy = 'name' | 'date' | 'size' | 'status'
type FilterBy = 'all' | 'pending' | 'printing' | 'completed' | 'failed'

export function FileGallery({ files, onDeleteFile, onPrintFile }: FileGalleryProps): React.JSX.Element {
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [sortBy, setSortBy] = useState<SortBy>('date')
  const [filterBy, setFilterBy] = useState<FilterBy>('all')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [selectedFile, setSelectedFile] = useState<StudioFile | null>(null)

  // Filtrar e ordenar arquivos
  const filteredAndSortedFiles = files
    .filter(file => {
      const matchesSearch = file.name.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesFilter = filterBy === 'all' || file.printStatus === filterBy
      return matchesSearch && matchesFilter
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name)
        case 'date':
          return b.uploadDate.getTime() - a.uploadDate.getTime()
        case 'size':
          return b.size - a.size
        case 'status':
          const statusOrder = { pending: 0, printing: 1, completed: 2, failed: 3 }
          return statusOrder[a.printStatus] - statusOrder[b.printStatus]
        default:
          return 0
      }
    })

  const handleDownload = async (file: StudioFile): Promise<void> => {
    try {
      // Simular download (em produção seria o arquivo real)
      const blob = new Blob([`Silhouette Studio File: ${file.name}`], { type: 'application/octet-stream' })
      saveAs(blob, file.name)
      toast.success(`${file.name} baixado com sucesso!`)
    } catch (error) {
      toast.error('Erro ao baixar arquivo')
    }
  }

  const getPrintStatusIcon = (status: StudioFile['printStatus']): React.ReactNode => {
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

  const getPrintStatusText = (status: StudioFile['printStatus']): string => {
    switch (status) {
      case 'pending': return 'Pendente'
      case 'printing': return 'Imprimindo'
      case 'completed': return 'Concluído'
      case 'failed': return 'Falhou'
    }
  }

  const getPrintStatusColor = (status: StudioFile['printStatus']): string => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'printing': return 'bg-blue-100 text-blue-800'
      case 'completed': return 'bg-green-100 text-green-800'
      case 'failed': return 'bg-red-100 text-red-800'
    }
  }

  if (files.length === 0) {
    return (
      <motion.div 
        className="text-center py-12"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <File className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <h3 className="text-lg font-semibold text-gray-600 mb-2">
          Nenhum arquivo carregado
        </h3>
        <p className="text-gray-500">
          Faça upload de arquivos .studio na aba "Upload" para começar
        </p>
      </motion.div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Controles */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Busca */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
          <Input
            placeholder="Buscar arquivos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filtros */}
        <div className="flex gap-2">
          <Select value={filterBy} onValueChange={(value: FilterBy) => setFilterBy(value)}>
            <SelectTrigger className="w-40">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="pending">Pendentes</SelectItem>
              <SelectItem value="printing">Imprimindo</SelectItem>
              <SelectItem value="completed">Concluídos</SelectItem>
              <SelectItem value="failed">Falharam</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(value: SortBy) => setSortBy(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Data</SelectItem>
              <SelectItem value="name">Nome</SelectItem>
              <SelectItem value="size">Tamanho</SelectItem>
              <SelectItem value="status">Status</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'grid' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="rounded-r-none"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="rounded-l-none"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Lista/Grid de arquivos */}
      <AnimatePresence>
        <motion.div 
          className={
            viewMode === 'grid' 
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              : "space-y-4"
          }
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          {filteredAndSortedFiles.map((file, index) => (
            <motion.div
              key={file.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              layout
            >
              {viewMode === 'grid' ? (
                <Card className="hover:shadow-lg transition-all duration-300 group">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <File className="w-5 h-5 text-purple-500" />
                        <CardTitle className="text-sm font-medium truncate">
                          {file.name}
                        </CardTitle>
                      </div>
                      <Badge className={`text-xs ${getPrintStatusColor(file.printStatus)}`}>
                        <div className="flex items-center gap-1">
                          {getPrintStatusIcon(file.printStatus)}
                          {getPrintStatusText(file.printStatus)}
                        </div>
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-3">
                    {/* Metadados */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <HardDrive className="w-3 h-3" />
                        {formatBytes(file.size)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(file.uploadDate)}
                      </div>
                      {file.metadata?.layers && (
                        <div className="flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          {file.metadata.layers} camadas
                        </div>
                      )}
                      {file.metadata?.dimensions && (
                        <div className="flex items-center gap-1">
                          <Ruler className="w-3 h-3" />
                          {file.metadata.dimensions.width}×{file.metadata.dimensions.height}
                        </div>
                      )}
                    </div>

                    {/* Ações */}
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline" className="flex-1">
                            <Eye className="w-3 h-3 mr-1" />
                            Ver
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>{file.name}</DialogTitle>
                            <DialogDescription>
                              Detalhes do arquivo Silhouette Studio
                            </DialogDescription>
                          </DialogHeader>
                          <div className="grid gap-4">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Tamanho:</span> {formatBytes(file.size)}
                              </div>
                              <div>
                                <span className="font-medium">Data:</span> {formatDate(file.uploadDate)}
                              </div>
                              {file.metadata?.version && (
                                <div>
                                  <span className="font-medium">Versão:</span> {file.metadata.version}
                                </div>
                              )}
                              {file.metadata?.layers && (
                                <div>
                                  <span className="font-medium">Camadas:</span> {file.metadata.layers}
                                </div>
                              )}
                              {file.metadata?.dimensions && (
                                <div className="col-span-2">
                                  <span className="font-medium">Dimensões:</span>{' '}
                                  {file.metadata.dimensions.width} × {file.metadata.dimensions.height} px
                                </div>
                              )}
                              {file.metadata?.complexity && (
                                <div className="col-span-2">
                                  <span className="font-medium">Complexidade:</span>{' '}
                                  <Badge variant="outline">
                                    {file.metadata.complexity > 8 ? 'Alta' : 
                                     file.metadata.complexity > 5 ? 'Média' : 'Baixa'}
                                  </Badge>
                                </div>
                              )}
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDownload(file)}
                      >
                        <Download className="w-3 h-3" />
                      </Button>

                      <Button 
                        size="sm"
                        onClick={() => onPrintFile(file.id)}
                        disabled={file.printStatus === 'printing'}
                        className="bg-purple-500 hover:bg-purple-600 text-white"
                      >
                        <Printer className="w-3 h-3" />
                      </Button>

                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => onDeleteFile(file.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <File className="w-6 h-6 text-purple-500" />
                      <div className="flex-1">
                        <h3 className="font-medium">{file.name}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>{formatBytes(file.size)}</span>
                          <span>{formatDate(file.uploadDate)}</span>
                          {file.metadata?.layers && (
                            <span>{file.metadata.layers} camadas</span>
                          )}
                        </div>
                      </div>
                      <Badge className={`${getPrintStatusColor(file.printStatus)}`}>
                        <div className="flex items-center gap-1">
                          {getPrintStatusIcon(file.printStatus)}
                          {getPrintStatusText(file.printStatus)}
                        </div>
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button size="sm" variant="outline" onClick={() => handleDownload(file)}>
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="sm"
                        onClick={() => onPrintFile(file.id)}
                        disabled={file.printStatus === 'printing'}
                        className="bg-purple-500 hover:bg-purple-600 text-white"
                      >
                        <Printer className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => onDeleteFile(file.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      {filteredAndSortedFiles.length === 0 && searchQuery && (
        <motion.div 
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Search className="w-12 h-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">
            Nenhum resultado encontrado
          </h3>
          <p className="text-gray-500">
            Tente buscar por outro termo ou ajustar os filtros
          </p>
        </motion.div>
      )}
    </div>
  )
}