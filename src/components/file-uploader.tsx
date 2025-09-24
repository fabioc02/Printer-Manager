'use client'

import type React from 'react'
import { useCallback, useState, useEffect } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion } from 'framer-motion'
import { 
  Upload, 
  FileText, 
  AlertCircle, 
  CheckCircle, 
  X, 
  Image, 
  FileType, 
  Camera,
  Smartphone,
  Monitor
} from 'lucide-react'
import { toast } from 'sonner'

// Components
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

// Utils
import { parseFile } from '@/lib/file-parsers'
import type { FileMetadata, PrintInstruction } from '@/lib/file-parsers'

interface StudioFile {
  id: string
  name: string
  size: number
  type: string
  uploadDate: Date
  preview?: string
  metadata?: FileMetadata
  instructions?: PrintInstruction[]
  printStatus: 'pending' | 'printing' | 'completed' | 'failed'
}

interface FileUploaderProps {
  onFilesUploaded: (files: StudioFile[]) => void
  isLoading?: boolean
  existingFiles: StudioFile[]
}

interface UploadingFile {
  file: File
  progress: number
  status: 'uploading' | 'processing' | 'analyzing' | 'completed' | 'error'
  error?: string
  id: string
  currentStep?: string
}

const SUPPORTED_FORMATS = {
  'studio': { 
    extensions: ['.studio', '.studio3'], 
    icon: FileText, 
    color: 'bg-purple-100 text-purple-700',
    name: 'Studio'
  },
  'svg': { 
    extensions: ['.svg'], 
    icon: FileType, 
    color: 'bg-green-100 text-green-700',
    name: 'Vetor'
  },
  'image': { 
    extensions: ['.png', '.jpg', '.jpeg'], 
    icon: Image, 
    color: 'bg-blue-100 text-blue-700',
    name: 'Imagem'
  },
  'pdf': { 
    extensions: ['.pdf'], 
    icon: FileText, 
    color: 'bg-red-100 text-red-700',
    name: 'PDF'
  },
  'scancut': { 
    extensions: ['.cm300'], 
    icon: Camera, 
    color: 'bg-orange-100 text-orange-700',
    name: 'ScanNCut'
  }
}

export function FileUploader({ onFilesUploaded, isLoading = false, existingFiles }: FileUploaderProps): React.JSX.Element {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
  const [isMobile, setIsMobile] = useState<boolean>(false)

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    // Filter supported files
    const supportedFiles = acceptedFiles.filter(file => {
      const fileName = file.name.toLowerCase()
      return Object.values(SUPPORTED_FORMATS).some(format => 
        format.extensions.some(ext => fileName.endsWith(ext))
      )
    })

    if (supportedFiles.length === 0) {
      toast.error('Formatos não suportados', {
        description: 'Use: .studio, .studio3, .svg, .png, .jpg, .pdf, .cm300'
      })
      return
    }

    // Check duplicates
    const existingNames = existingFiles.map(f => f.name)
    const duplicates = supportedFiles.filter(file => existingNames.includes(file.name))
    
    if (duplicates.length > 0) {
      toast.error(`Arquivos já existem: ${duplicates.map(f => f.name).join(', ')}`)
      return
    }

    // Check file sizes (max 50MB)
    const oversizedFiles = supportedFiles.filter(file => file.size > 50 * 1024 * 1024)
    if (oversizedFiles.length > 0) {
      toast.error(`Arquivos muito grandes (máx 50MB): ${oversizedFiles.map(f => f.name).join(', ')}`)
      return
    }

    // Initialize uploading files
    const initialUploading = supportedFiles.map(file => ({
      file,
      progress: 0,
      status: 'uploading' as const,
      id: `upload-${Date.now()}-${Math.random()}`,
      currentStep: 'Iniciando upload...'
    }))

    setUploadingFiles(initialUploading)

    // Process files
    const processedFiles: StudioFile[] = []

    for (let i = 0; i < supportedFiles.length; i++) {
      const file = supportedFiles[i]
      const uploadId = initialUploading[i].id

      try {
        // Simulate upload progress
        setUploadingFiles(prev => 
          prev.map(uf => 
            uf.id === uploadId 
              ? { ...uf, currentStep: 'Carregando arquivo...' }
              : uf
          )
        )

        for (let progress = 0; progress <= 100; progress += 25) {
          await new Promise(resolve => setTimeout(resolve, isMobile ? 100 : 150))
          setUploadingFiles(prev => 
            prev.map(uf => 
              uf.id === uploadId 
                ? { ...uf, progress }
                : uf
            )
          )
        }

        // Change to analysis
        setUploadingFiles(prev => 
          prev.map(uf => 
            uf.id === uploadId 
              ? { ...uf, status: 'analyzing', progress: 0, currentStep: 'Analisando formato...' }
              : uf
          )
        )

        // Detect file format
        const fileFormat = detectFileFormat(file)
        
        // Analysis progress
        for (let progress = 20; progress <= 80; progress += 20) {
          await new Promise(resolve => setTimeout(resolve, isMobile ? 150 : 200))
          setUploadingFiles(prev => 
            prev.map(uf => 
              uf.id === uploadId 
                ? { ...uf, progress, currentStep: `Analisando ${fileFormat.toUpperCase()}...` }
                : uf
            )
          )
        }

        // Analyze file with new system
        const parseResult = await parseFile(file)
        
        if (!parseResult.success) {
          throw new Error(parseResult.error || 'Falha ao analisar arquivo')
        }

        // Finalize processing
        setUploadingFiles(prev => 
          prev.map(uf => 
            uf.id === uploadId 
              ? { ...uf, status: 'processing', progress: 85, currentStep: 'Finalizando...' }
              : uf
          )
        )

        await new Promise(resolve => setTimeout(resolve, 300))

        const processedFile: StudioFile = {
          id: `file-${Date.now()}-${Math.random()}`,
          name: file.name,
          size: file.size,
          type: file.type,
          uploadDate: new Date(),
          preview: parseResult.preview,
          metadata: parseResult.metadata,
          instructions: parseResult.instructions,
          printStatus: 'pending'
        }

        processedFiles.push(processedFile)

        // Mark as completed
        setUploadingFiles(prev => 
          prev.map(uf => 
            uf.id === uploadId 
              ? { ...uf, status: 'completed', progress: 100, currentStep: 'Concluído!' }
              : uf
          )
        )

      } catch (error) {
        // Mark error
        setUploadingFiles(prev => 
          prev.map(uf => 
            uf.id === uploadId 
              ? { ...uf, status: 'error', error: error instanceof Error ? error.message : 'Erro desconhecido' }
              : uf
          )
        )
        
        toast.error(`Erro ao processar ${file.name}`, {
          description: error instanceof Error ? error.message : 'Erro desconhecido'
        })
      }
    }

    if (processedFiles.length > 0) {
      onFilesUploaded(processedFiles)
      toast.success(`${processedFiles.length} arquivo(s) processado(s)!`, {
        description: `${processedFiles.map(f => f.metadata?.format?.toUpperCase()).join(', ')}`
      })
    }

    // Clear uploads after delay
    setTimeout(() => {
      setUploadingFiles([])
    }, isMobile ? 2000 : 3000)

  }, [existingFiles, onFilesUploaded, isMobile])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/octet-stream': ['.studio', '.studio3', '.cm300'],
      'image/svg+xml': ['.svg'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'application/pdf': ['.pdf']
    },
    disabled: isLoading,
    maxSize: 50 * 1024 * 1024
  })

  const detectFileFormat = (file: File): string => {
    const fileName = file.name.toLowerCase()
    
    if (fileName.endsWith('.studio') || fileName.endsWith('.studio3')) return 'studio'
    if (fileName.endsWith('.svg')) return 'svg'
    if (fileName.endsWith('.png') || fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) return 'image'
    if (fileName.endsWith('.pdf')) return 'pdf'
    if (fileName.endsWith('.cm300')) return 'scancut'
    
    return 'unknown'
  }

  const getFormatInfo = (format: string) => {
    return SUPPORTED_FORMATS[format as keyof typeof SUPPORTED_FORMATS] || SUPPORTED_FORMATS.studio
  }

  const removeUploadingFile = (id: string): void => {
    setUploadingFiles(prev => prev.filter(uf => uf.id !== id))
  }

  return (
    <div className="space-y-4">
      {/* Upload Area */}
      <motion.div
        whileHover={{ scale: isDragActive ? 1 : (isMobile ? 1 : 1.02) }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.2 }}
      >
        <Card 
          {...getRootProps()} 
          className={`cursor-pointer transition-all duration-300 border-2 border-dashed ${
            isDragActive 
              ? 'border-purple-500 bg-purple-50 shadow-lg' 
              : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50'
          } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''} mobile-card`}
        >
          <CardContent className={`flex flex-col items-center justify-center ${
            isMobile ? 'py-8 px-4' : 'py-12 px-6'
          }`}>
            <input {...getInputProps()} />
            
            <motion.div
              animate={{ 
                y: isDragActive ? -5 : 0,
                rotate: isDragActive ? 5 : 0 
              }}
              transition={{ duration: 0.2 }}
              className={`p-3 md:p-4 rounded-full mb-4 ${
                isDragActive ? 'bg-purple-200' : 'bg-gray-100'
              }`}
            >
              <Upload className={`w-6 h-6 md:w-8 md:h-8 ${isDragActive ? 'text-purple-600' : 'text-gray-400'}`} />
            </motion.div>
            
            <h3 className={`${isMobile ? 'text-lg' : 'text-xl'} font-semibold text-gray-900 mb-2 text-center`}>
              {isDragActive ? 'Solte os arquivos aqui!' : 'Carregue seus arquivos'}
            </h3>
            
            <p className={`text-gray-500 text-center mb-6 max-w-md ${isMobile ? 'text-sm px-2' : ''}`}>
              {isDragActive 
                ? 'Solte para fazer upload dos arquivos'
                : isMobile 
                  ? 'Toque para selecionar ou arraste arquivos'
                  : 'Arraste e solte ou clique para selecionar arquivos suportados'
              }
            </p>
            
            {/* Supported Formats - Mobile optimized grid */}
            <div className={`grid gap-2 mb-6 w-full max-w-2xl ${
              isMobile 
                ? 'grid-cols-2 gap-2' 
                : 'grid-cols-2 md:grid-cols-5 gap-3'
            }`}>
              {Object.entries(SUPPORTED_FORMATS).map(([key, format]) => {
                const IconComponent = format.icon
                return (
                  <div key={key} className={`flex flex-col items-center p-2 md:p-3 bg-white rounded-lg border ${
                    isMobile ? 'min-h-[80px]' : ''
                  }`}>
                    <div className={`p-1.5 md:p-2 rounded-full ${format.color} mb-1 md:mb-2`}>
                      <IconComponent className="w-3 h-3 md:w-4 md:h-4" />
                    </div>
                    <div className="text-center">
                      <p className={`font-medium mb-1 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        {format.name}
                      </p>
                      <div className="flex flex-wrap justify-center gap-1">
                        {format.extensions.slice(0, isMobile ? 1 : 2).map(ext => (
                          <Badge key={ext} variant="secondary" className="text-xs px-1 py-0">
                            {ext.replace('.', '').toUpperCase()}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
            
            {!isDragActive && (
              <Button 
                variant="outline" 
                className={`border-purple-200 hover:border-purple-400 ${isMobile ? 'mobile-button w-full max-w-sm' : ''}`}
                disabled={isLoading}
              >
                <Upload className="w-4 h-4 mr-2" />
                {isMobile ? 'Selecionar Arquivos' : 'Selecionar Arquivos'}
              </Button>
            )}
            
            {/* Device indicator */}
            <div className="flex items-center justify-center gap-2 mt-4">
              <Badge variant="outline" className="text-xs">
                {isMobile ? (
                  <>
                    <Smartphone className="w-3 h-3 mr-1" />
                    Mobile
                  </>
                ) : (
                  <>
                    <Monitor className="w-3 h-3 mr-1" />
                    Desktop
                  </>
                )}
              </Badge>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Upload Progress */}
      {uploadingFiles.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <h4 className={`font-medium text-gray-900 ${isMobile ? 'text-sm' : ''}`}>
            Processando arquivos...
          </h4>
          
          {uploadingFiles.map((uploadFile) => {
            const format = detectFileFormat(uploadFile.file)
            const formatInfo = getFormatInfo(format)
            const IconComponent = formatInfo.icon
            
            return (
              <Card key={uploadFile.id} className="border-l-4 border-l-purple-500 mobile-card">
                <CardContent className={isMobile ? 'py-3 px-4' : 'py-4'}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`p-1.5 md:p-2 rounded-lg ${formatInfo.color} flex-shrink-0`}>
                        <IconComponent className="w-4 h-4 md:w-5 md:h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`font-medium text-gray-900 truncate ${isMobile ? 'text-sm' : 'text-sm'}`}>
                          {uploadFile.file.name}
                        </p>
                        <p className={`text-gray-500 ${isMobile ? 'text-xs' : 'text-xs'}`}>
                          {(uploadFile.file.size / 1024).toFixed(1)} KB • {format.toUpperCase()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {uploadFile.status === 'completed' && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {uploadFile.status === 'error' && (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      )}
                      {uploadFile.status !== 'completed' && uploadFile.status !== 'error' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeUploadingFile(uploadFile.id)}
                          className="h-6 w-6 p-0"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  
                  {uploadFile.status !== 'error' && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">
                          {uploadFile.currentStep || uploadFile.status}
                        </span>
                        <span className="text-gray-500">{uploadFile.progress}%</span>
                      </div>
                      <Progress value={uploadFile.progress} className="h-2" />
                    </div>
                  )}
                  
                  {uploadFile.status === 'error' && (
                    <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                      ❌ {uploadFile.error}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </motion.div>
      )}
      
      {/* Enhanced Instructions - Mobile optimized */}
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 mobile-card">
        <CardContent className={isMobile ? 'py-3 px-4' : 'py-4'}>
          <div className={isMobile ? 'space-y-4' : 'grid md:grid-cols-2 gap-6'}>
            <div className="flex gap-3">
              <FileText className="w-4 h-4 md:w-5 md:h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className={`font-medium text-blue-900 mb-2 ${isMobile ? 'text-sm' : ''}`}>
                  Formatos Suportados
                </p>
                <div className={`text-blue-700 space-y-1 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                  <div><strong>Studio:</strong> .studio, .studio3</div>
                  <div><strong>Vetor:</strong> .svg</div>
                  <div><strong>Imagem:</strong> .png, .jpg, .jpeg</div>
                  <div><strong>PDF:</strong> .pdf</div>
                  <div><strong>ScanNCut:</strong> .cm300</div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-3">
              <Camera className="w-4 h-4 md:w-5 md:h-5 text-purple-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className={`font-medium text-purple-900 mb-2 ${isMobile ? 'text-sm' : ''}`}>
                  Recursos Avançados
                </p>
                <div className={`text-purple-700 space-y-1 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                  <div>✅ Análise automática de metadados</div>
                  <div>✅ Geração de instruções de corte</div>
                  <div>✅ Preview visual dos arquivos</div>
                  <div>✅ Detecção de complexidade</div>
                  <div>✅ Estimativa de tempo</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}