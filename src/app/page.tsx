'use client'

import type React from 'react'
import { useState, useEffect } from 'react'
import { sdk } from '@farcaster/miniapp-sdk'
import { motion } from 'framer-motion'
import { Printer, Upload, Folder, BarChart3, Smartphone, Monitor } from 'lucide-react'

// Components
import { FileUploader } from '@/components/file-uploader'
import { FileGallery } from '@/components/file-gallery' 
import { PrintQueue } from '@/components/print-queue'
import { StatsOverview } from '@/components/stats-overview'
import { PrinterDiscovery } from '@/components/printer-discovery'

// UI Components
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'

// Types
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

interface NetworkPrinter {
  id: string
  name: string
  model: string
  ip: string
  port: number
  status: 'idle' | 'busy' | 'offline' | 'error'
  capabilities: string[]
  lastSeen: Date
  connection: 'network' | 'usb'
}

export default function Home(): React.JSX.Element {
  // State
  const [files, setFiles] = useState<StudioFile[]>([])
  const [activeTab, setActiveTab] = useState<string>('upload')
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [selectedPrinter, setSelectedPrinter] = useState<NetworkPrinter | null>(null)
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

  // Initialize Farcaster SDK
  useEffect(() => {
    const initializeFarcaster = async () => {
      try {
        await new Promise(resolve => setTimeout(resolve, 100))
        if (document.readyState !== 'complete') {
          await new Promise(resolve => {
            if (document.readyState === 'complete') {
              resolve(void 0)
            } else {
              window.addEventListener('load', () => resolve(void 0), { once: true })
            }
          })
        }

        await sdk.actions.ready()
        console.log('Farcaster SDK initialized successfully - app fully loaded')
      } catch (error) {
        console.error('Failed to initialize Farcaster SDK:', error)
        setTimeout(async () => {
          try {
            await sdk.actions.ready()
            console.log('Farcaster SDK initialized on retry')
          } catch (retryError) {
            console.error('Farcaster SDK retry failed:', retryError)
          }
        }, 1000)
      }
    }
    
    initializeFarcaster()
  }, [])

  // Load files from localStorage
  useEffect(() => {
    const savedFiles = localStorage.getItem('printer-manager-files')
    if (savedFiles) {
      try {
        const parsedFiles = JSON.parse(savedFiles).map((file: any) => ({
          ...file,
          uploadDate: new Date(file.uploadDate)
        }))
        setFiles(parsedFiles)
      } catch (error) {
        console.warn('Error loading saved files:', error)
      }
    }
  }, [])

  // Save files to localStorage
  useEffect(() => {
    if (files.length > 0) {
      localStorage.setItem('printer-manager-files', JSON.stringify(files))
    }
  }, [files])

  // File operations
  const handleFilesUploaded = (newFiles: StudioFile[]): void => {
    setFiles(prev => [...prev, ...newFiles])
    if (newFiles.length > 0) {
      setActiveTab('gallery')
    }
  }

  const handleDeleteFile = (fileId: string): void => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
  }

  const handlePrintFile = (fileId: string): void => {
    setFiles(prev => prev.map(f => 
      f.id === fileId 
        ? { ...f, printStatus: 'printing' as const }
        : f
    ))
    
    // Simulate printing
    setTimeout(() => {
      setFiles(prev => prev.map(f => 
        f.id === fileId 
          ? { ...f, printStatus: 'completed' as const }
          : f
      ))
    }, 3000)
  }

  const clearAllFiles = (): void => {
    setFiles([])
    localStorage.removeItem('printer-manager-files')
  }

  // Stats
  const totalFiles = files.length
  const pendingFiles = files.filter(f => f.printStatus === 'pending').length
  const completedFiles = files.filter(f => f.printStatus === 'completed').length

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Safe area padding for mobile */}
      <div 
        className="container mx-auto px-4 py-6 pt-safe"
        style={{ 
          paddingTop: isMobile ? 'max(1.5rem, env(safe-area-inset-top))' : '1.5rem',
          paddingBottom: isMobile ? 'max(1.5rem, env(safe-area-inset-bottom))' : '1.5rem'
        }}
      >
        {/* Header */}
        <motion.div 
          className="text-center mb-6 md:mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-2 md:p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl md:rounded-2xl">
              <Printer className="w-6 h-6 md:w-8 md:h-8 text-white" />
            </div>
            <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              {isMobile ? 'Printer Manager' : 'Printer Manager Pro'}
            </h1>
          </div>
          
          <p className="text-sm md:text-lg text-gray-600 max-w-2xl mx-auto px-2">
            {isMobile 
              ? 'Upload arquivos e conecte impressoras na sua rede local'
              : 'Faça upload de arquivos .studio, SVG, PNG, JPG, PDF, .cm300 e conecte-se às suas impressoras na rede. Interface moderna e responsiva para qualquer dispositivo.'
            }
          </p>
          
          {/* Device indicator */}
          <div className="flex items-center justify-center gap-2 mt-3">
            {isMobile ? (
              <Badge variant="outline" className="text-xs">
                <Smartphone className="w-3 h-3 mr-1" />
                Mobile Otimizado
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs">
                <Monitor className="w-3 h-3 mr-1" />
                Desktop
              </Badge>
            )}
          </div>
        </motion.div>

        {/* Stats Overview */}
        <motion.div 
          className="mb-6 md:mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
        >
          <StatsOverview files={files} />
        </motion.div>

        {/* Main Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
        >
          <Card className="shadow-xl border-0 bg-white/70 backdrop-blur-sm overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              {/* Mobile-first tab navigation */}
              <TabsList className={`
                grid w-full grid-cols-5 
                ${isMobile ? 'h-12' : 'lg:w-[600px] lg:mx-auto'} 
                mb-4 md:mb-6 bg-gray-100/50
              `}>
                <TabsTrigger 
                  value="printers" 
                  className={`flex items-center gap-1 md:gap-2 ${isMobile ? 'text-xs px-1' : ''}`}
                >
                  <Printer className="w-3 h-3 md:w-4 md:h-4" />
                  <span className={isMobile ? 'hidden xs:inline' : 'hidden sm:inline'}>
                    Impressoras
                  </span>
                </TabsTrigger>
                
                <TabsTrigger 
                  value="upload" 
                  className={`flex items-center gap-1 md:gap-2 ${isMobile ? 'text-xs px-1' : ''}`}
                >
                  <Upload className="w-3 h-3 md:w-4 md:h-4" />
                  <span className={isMobile ? 'hidden xs:inline' : 'hidden sm:inline'}>
                    Upload
                  </span>
                </TabsTrigger>
                
                <TabsTrigger 
                  value="gallery" 
                  className={`flex items-center gap-1 md:gap-2 ${isMobile ? 'text-xs px-1' : ''}`}
                >
                  <Folder className="w-3 h-3 md:w-4 md:h-4" />
                  <span className={isMobile ? 'hidden xs:inline' : 'hidden sm:inline'}>
                    Galeria
                  </span>
                  {totalFiles > 0 && (
                    <Badge variant="secondary" className="text-xs ml-1 h-4 w-4 p-0 flex items-center justify-center">
                      {totalFiles}
                    </Badge>
                  )}
                </TabsTrigger>
                
                <TabsTrigger 
                  value="print" 
                  className={`flex items-center gap-1 md:gap-2 ${isMobile ? 'text-xs px-1' : ''}`}
                >
                  <Printer className="w-3 h-3 md:w-4 md:h-4" />
                  <span className={isMobile ? 'hidden xs:inline' : 'hidden sm:inline'}>
                    Fila
                  </span>
                  {pendingFiles > 0 && (
                    <Badge variant="destructive" className="text-xs ml-1 h-4 w-4 p-0 flex items-center justify-center">
                      {pendingFiles}
                    </Badge>
                  )}
                </TabsTrigger>
                
                <TabsTrigger 
                  value="stats" 
                  className={`flex items-center gap-1 md:gap-2 ${isMobile ? 'text-xs px-1' : ''}`}
                >
                  <BarChart3 className="w-3 h-3 md:w-4 md:h-4" />
                  <span className={isMobile ? 'hidden xs:inline' : 'hidden sm:inline'}>
                    Stats
                  </span>
                </TabsTrigger>
              </TabsList>

              {/* Tab Contents */}
              <TabsContent value="printers" className="mt-0">
                <CardHeader className={isMobile ? 'px-4 pb-2' : ''}>
                  <CardTitle className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-gray-800`}>
                    🖨️ Descoberta de Impressoras
                  </CardTitle>
                  <CardDescription className={isMobile ? 'text-sm' : ''}>
                    Encontre e conecte-se às suas impressoras na rede local
                  </CardDescription>
                </CardHeader>
                <CardContent className={isMobile ? 'px-4' : ''}>
                  <PrinterDiscovery 
                    onPrinterSelected={setSelectedPrinter}
                    selectedPrinterId={selectedPrinter?.id}
                  />
                </CardContent>
              </TabsContent>

              <TabsContent value="upload" className="mt-0">
                <CardHeader className={isMobile ? 'px-4 pb-2' : ''}>
                  <CardTitle className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-gray-800`}>
                    📁 Upload de Arquivos
                  </CardTitle>
                  <CardDescription className={isMobile ? 'text-sm' : ''}>
                    Carregue arquivos .studio, .svg, .png, .jpg, .pdf, .cm300 para suas impressoras
                  </CardDescription>
                </CardHeader>
                <CardContent className={isMobile ? 'px-4' : ''}>
                  <FileUploader 
                    onFilesUploaded={handleFilesUploaded}
                    isLoading={isLoading}
                    existingFiles={files}
                  />
                </CardContent>
              </TabsContent>

              <TabsContent value="gallery" className="mt-0">
                <CardHeader className={`flex flex-row items-center justify-between ${isMobile ? 'px-4 pb-2' : ''}`}>
                  <div>
                    <CardTitle className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-gray-800`}>
                      🖼️ Galeria de Arquivos
                    </CardTitle>
                    <CardDescription className={isMobile ? 'text-sm' : ''}>
                      {files.length} arquivo{files.length !== 1 ? 's' : ''} carregado{files.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </div>
                  {files.length > 0 && (
                    <Button 
                      onClick={clearAllFiles}
                      variant="outline" 
                      size={isMobile ? 'sm' : 'sm'}
                      className="text-red-600 hover:text-red-700"
                    >
                      {isMobile ? 'Limpar' : 'Limpar Tudo'}
                    </Button>
                  )}
                </CardHeader>
                <CardContent className={isMobile ? 'px-4' : ''}>
                  <FileGallery 
                    files={files}
                    onDeleteFile={handleDeleteFile}
                    onPrintFile={handlePrintFile}
                  />
                </CardContent>
              </TabsContent>

              <TabsContent value="print" className="mt-0">
                <CardHeader className={isMobile ? 'px-4 pb-2' : ''}>
                  <CardTitle className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-gray-800`}>
                    🖨️ Fila de Impressão
                  </CardTitle>
                  <CardDescription className={isMobile ? 'text-sm' : ''}>
                    Gerencie e monitore suas impressões
                  </CardDescription>
                </CardHeader>
                <CardContent className={isMobile ? 'px-4' : ''}>
                  <PrintQueue 
                    files={files}
                    onPrintFile={handlePrintFile}
                  />
                </CardContent>
              </TabsContent>

              <TabsContent value="stats" className="mt-0">
                <CardHeader className={isMobile ? 'px-4 pb-2' : ''}>
                  <CardTitle className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-gray-800`}>
                    📊 Estatísticas Detalhadas
                  </CardTitle>
                  <CardDescription className={isMobile ? 'text-sm' : ''}>
                    Análise completa dos seus arquivos e impressões
                  </CardDescription>
                </CardHeader>
                <CardContent className={isMobile ? 'px-4' : ''}>
                  <StatsOverview files={files} detailed />
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        </motion.div>

        {/* Footer */}
        <motion.div 
          className="text-center mt-8 md:mt-12 text-gray-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.6 }}
        >
          <p className={`${isMobile ? 'text-xs' : 'text-sm'}`}>
            Printer Manager • Desenvolvido com ❤️ para criadores
          </p>
          {selectedPrinter && (
            <Badge variant="outline" className="mt-2 text-xs">
              Conectado: {selectedPrinter.name}
            </Badge>
          )}
        </motion.div>
      </div>
    </div>
  )
}