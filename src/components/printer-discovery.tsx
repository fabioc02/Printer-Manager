'use client'

import type React from 'react'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

// Icons
import { 
  Printer, 
  Search, 
  Wifi, 
  Cable, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw,
  Monitor,
  Smartphone,
  Plus,
  Target,
  Network,
  Settings,
  Zap
} from 'lucide-react'

// Components
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'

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

interface PrinterConnection {
  id: string
  status: 'connected' | 'disconnected' | 'connecting' | 'error'
  lastActivity: Date
  capabilities: string[]
}

interface PrinterDiscoveryProps {
  onPrinterSelected: (printer: NetworkPrinter) => void
  selectedPrinterId?: string
}

export function PrinterDiscovery({ onPrinterSelected, selectedPrinterId }: PrinterDiscoveryProps): React.JSX.Element {
  // State
  const [isScanning, setIsScanning] = useState<boolean>(false)
  const [printers, setPrinters] = useState<NetworkPrinter[]>([])
  const [connections, setConnections] = useState<Map<string, PrinterConnection>>(new Map())
  const [scanProgress, setScanProgress] = useState<number>(0)
  const [lastScan, setLastScan] = useState<Date | null>(null)
  const [manualIp, setManualIp] = useState<string>('')
  const [isAddingManual, setIsAddingManual] = useState<boolean>(false)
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

  // Discover printers on network
  const discoverPrinters = async (): Promise<void> => {
    setIsScanning(true)
    setScanProgress(0)
    
    try {
      // Simulate progress during discovery
      const progressInterval = setInterval(() => {
        setScanProgress(prev => {
          const next = prev + 10
          return next > 90 ? 90 : next
        })
      }, isMobile ? 200 : 300)
      
      const response = await fetch('/api/printers/discover')
      const result = await response.json()
      
      clearInterval(progressInterval)
      setScanProgress(100)
      
      if (result.success) {
        setPrinters(result.printers)
        setLastScan(new Date())
        
        if (result.printers.length > 0) {
          toast.success(`${result.printers.length} impressoras encontradas!`, {
            description: `Métodos: ${result.methods.join(', ')}`
          })
        } else {
          toast.info('Nenhuma impressora encontrada', {
            description: 'Verifique se as impressoras estão ligadas e na mesma rede'
          })
        }
      } else {
        toast.error('Falha na descoberta', {
          description: result.error
        })
      }
      
    } catch (error) {
      toast.error('Erro de conexão', {
        description: 'Não foi possível procurar impressoras'
      })
    } finally {
      setTimeout(() => {
        setIsScanning(false)
        setScanProgress(0)
      }, 500)
    }
  }

  // Add printer manually by IP address
  const addManualPrinter = async (): Promise<void> => {
    if (!manualIp.trim()) {
      toast.error('Digite o IP da impressora')
      return
    }

    // Validate IP format
    const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
    if (!ipRegex.test(manualIp.trim())) {
      toast.error('Formato de IP inválido', {
        description: 'Use o formato: 192.168.1.100'
      })
      return
    }

    const ip = manualIp.trim()
    setIsAddingManual(true)

    try {
      // Try common Canon ports
      const commonCanonPorts = [8612, 8613, 631, 9100, 80, 443, 35001, 35002]
      let printerFound = false

      for (const port of commonCanonPorts) {
        if (printerFound) break

        try {
          // Test connection to this IP:port combination
          const controller = new AbortController()
          const timeoutId = setTimeout(() => controller.abort(), 3000)

          const response = await fetch(`http://${ip}:${port}/`, {
            signal: controller.signal,
            method: 'GET',
            mode: 'no-cors'
          })

          clearTimeout(timeoutId)

          // If we get a response, create a printer entry
          let manufacturer = 'Generic'
          let name = `Printer at ${ip}`
          let model = 'Manual Network Printer'
          let capabilities = ['printing']
          let protocol = 'HTTP'

          // Determine if it's Canon based on port
          if (port === 8612 || port === 8613) {
            manufacturer = 'Canon'
            name = `Canon Printer (${ip})`
            model = 'Canon Network Printer'
            capabilities = ['printing', 'scanning', 'copying', 'photo']
            protocol = 'Canon BJNP'
          } else if (port === 35001 || port === 35002) {
            manufacturer = 'Canon'
            name = `Canon Service (${ip})`
            model = 'Canon Network Service'
            capabilities = ['printing', 'scanning', 'copying']
            protocol = 'Canon Network Service'
          } else if (port === 631) {
            protocol = 'IPP'
          } else if (port === 9100) {
            protocol = 'JetDirect'
          }

          const manualPrinter: NetworkPrinter = {
            id: `manual-${ip}-${port}`,
            name: name,
            model: model,
            ip: ip,
            port: port,
            status: 'idle',
            capabilities: capabilities,
            lastSeen: new Date(),
            connection: 'network'
          }

          // Add to printers list if not already exists
          setPrinters(prev => {
            const exists = prev.some(p => p.ip === ip && p.port === port)
            if (!exists) {
              return [...prev, manualPrinter]
            }
            return prev
          })

          printerFound = true
          toast.success(`Impressora encontrada em ${ip}:${port}!`, {
            description: `Detectada como ${manufacturer} - ${protocol}`
          })
          break

        } catch (error) {
          // Continue to next port
          continue
        }
      }

      if (!printerFound) {
        // Even if no response, add a generic printer
        const genericPrinter: NetworkPrinter = {
          id: `manual-${ip}-9100`,
          name: `Printer at ${ip}`,
          model: 'Manual Network Printer',
          ip: ip,
          port: 9100,
          status: 'idle',
          capabilities: ['printing'],
          lastSeen: new Date(),
          connection: 'network'
        }

        setPrinters(prev => {
          const exists = prev.some(p => p.ip === ip)
          if (!exists) {
            return [...prev, genericPrinter]
          }
          return prev
        })

        toast.info(`Impressora adicionada em ${ip}:9100`, {
          description: 'Tente conectar para verificar se está funcionando'
        })
      }

      setManualIp('')
    } catch (error) {
      toast.error('Erro ao adicionar impressora manual', {
        description: 'Verifique se o IP está correto'
      })
    } finally {
      setIsAddingManual(false)
    }
  }

  // Connect to a specific printer
  const connectToPrinter = async (printer: NetworkPrinter): Promise<void> => {
    const connectionData = { ...connections.get(printer.id), status: 'connecting' as const }
    setConnections(prev => new Map(prev.set(printer.id, connectionData)))
    
    try {
      const response = await fetch('/api/printers/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          printerId: printer.id,
          ip: printer.ip,
          port: printer.port
        })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setConnections(prev => new Map(prev.set(printer.id, result.connection)))
        onPrinterSelected(printer)
        
        toast.success(`Conectado à ${printer.name}!`, {
          description: `Capacidades: ${result.connection.capabilities.join(', ')}`
        })
      } else {
        setConnections(prev => {
          const updated = new Map(prev)
          updated.set(printer.id, { ...connectionData, status: 'error' })
          return updated
        })
        
        toast.error(`Falha na conexão com ${printer.name}`, {
          description: result.error
        })
      }
      
    } catch (error) {
      setConnections(prev => {
        const updated = new Map(prev)
        updated.set(printer.id, { ...connectionData, status: 'error' })
        return updated
      })
      
      toast.error('Erro de conexão')
    }
  }

  // Disconnect from printer
  const disconnectPrinter = async (printer: NetworkPrinter): Promise<void> => {
    try {
      const response = await fetch('/api/printers/connect', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ printerId: printer.id })
      })
      
      const result = await response.json()
      
      if (result.success) {
        setConnections(prev => {
          const updated = new Map(prev)
          updated.delete(printer.id)
          return updated
        })
        
        toast.success(`Desconectado de ${printer.name}`)
      } else {
        toast.error('Falha na desconexão', {
          description: result.error
        })
      }
      
    } catch (error) {
      toast.error('Erro ao desconectar')
    }
  }

  // Get status icon for printer
  const getStatusIcon = (printer: NetworkPrinter): React.ReactNode => {
    const connection = connections.get(printer.id)
    
    if (connection?.status === 'connecting') {
      return <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />
    } else if (connection?.status === 'connected') {
      return <CheckCircle className="w-4 h-4 text-green-500" />
    } else if (connection?.status === 'error') {
      return <AlertCircle className="w-4 h-4 text-red-500" />
    }
    
    return printer.connection === 'network' ? 
      <Wifi className="w-4 h-4 text-gray-400" /> : 
      <Cable className="w-4 h-4 text-gray-400" />
  }

  // Get status color for printer card
  const getStatusColor = (printer: NetworkPrinter): string => {
    const connection = connections.get(printer.id)
    
    if (connection?.status === 'connected') return 'border-green-200 bg-green-50/50'
    if (connection?.status === 'error') return 'border-red-200 bg-red-50/50'
    if (connection?.status === 'connecting') return 'border-blue-200 bg-blue-50/50'
    
    return 'border-gray-200 hover:border-purple-200'
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Discovery Header */}
      <Card className="border-0 bg-gradient-to-r from-purple-50 to-pink-50">
        <CardHeader className={isMobile ? 'pb-3 px-4' : 'pb-4'}>
          <div className={`flex ${isMobile ? 'flex-col space-y-3' : 'items-center justify-between'}`}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Search className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
              </div>
              <div>
                <CardTitle className={`${isMobile ? 'text-lg' : 'text-xl'} text-gray-800`}>
                  Descoberta de Impressoras
                </CardTitle>
                <CardDescription className={isMobile ? 'text-sm' : ''}>
                  {isMobile 
                    ? 'Encontre impressoras na sua rede'
                    : 'Encontre e conecte-se a qualquer impressora disponível na sua rede local'
                  }
                </CardDescription>
              </div>
            </div>
            
            <Button 
              onClick={discoverPrinters} 
              disabled={isScanning}
              className={`bg-purple-600 hover:bg-purple-700 ${isMobile ? 'w-full mobile-button' : ''}`}
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Procurando...
                </>
              ) : (
                <>
                  <Search className="w-4 h-4 mr-2" />
                  Procurar Impressoras
                </>
              )}
            </Button>
          </div>
          
          {/* Progress Bar */}
          {isScanning && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4"
            >
              <Progress value={scanProgress} className="h-2" />
              <p className={`text-gray-500 mt-2 ${isMobile ? 'text-sm' : 'text-sm'}`}>
                Procurando impressoras... {scanProgress}%
              </p>
            </motion.div>
          )}
          
          {/* Last Scan Info */}
          {lastScan && !isScanning && (
            <p className={`text-gray-500 mt-2 ${isMobile ? 'text-sm' : 'text-sm'}`}>
              Última busca: {lastScan.toLocaleTimeString()}
            </p>
          )}
        </CardHeader>
      </Card>

      {/* Manual IP Input */}
      <Card className="border-0 bg-gradient-to-r from-orange-50 to-red-50">
        <CardHeader className={isMobile ? 'pb-3 px-4' : 'pb-4'}>
          <div className="flex items-start gap-3">
            <div className="p-2 bg-orange-100 rounded-lg flex-shrink-0">
              <Target className="w-4 h-4 md:w-5 md:h-5 text-orange-600" />
            </div>
            <div className="flex-1">
              <CardTitle className={`${isMobile ? 'text-base' : 'text-lg'} text-gray-800`}>
                Adicionar Manualmente
              </CardTitle>
              <CardDescription className={isMobile ? 'text-sm' : ''}>
                {isMobile 
                  ? 'Adicione sua impressora Canon pelo IP'
                  : 'Se você sabe o IP da sua impressora Canon, adicione-a diretamente'
                }
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className={isMobile ? 'px-4' : ''}>
          <div className={`flex gap-3 ${isMobile ? 'flex-col' : ''}`}>
            <div className="flex-1">
              <Label htmlFor="manual-ip" className={`font-medium text-gray-700 ${isMobile ? 'text-sm' : 'text-sm'}`}>
                Endereço IP da Impressora
              </Label>
              <Input
                id="manual-ip"
                type="text"
                placeholder="192.168.1.100"
                value={manualIp}
                onChange={(e) => setManualIp(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !isAddingManual && addManualPrinter()}
                className={`mt-1 ${isMobile ? 'mobile-input' : ''}`}
                disabled={isAddingManual}
              />
              <p className={`text-gray-500 mt-1 ${isMobile ? 'text-xs' : 'text-xs'}`}>
                Digite o IP no formato: 192.168.1.100
              </p>
            </div>
            <div className={`flex ${isMobile ? 'mt-2' : 'flex-col justify-end'}`}>
              <Button
                onClick={addManualPrinter}
                disabled={isAddingManual || !manualIp.trim()}
                className={`bg-orange-600 hover:bg-orange-700 ${isMobile ? 'w-full mobile-button' : ''}`}
              >
                {isAddingManual ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Adicionando...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar
                  </>
                )}
              </Button>
            </div>
          </div>
          
          {/* Canon-specific help */}
          <Alert className="mt-4 border-orange-200 bg-orange-100/50">
            <Target className="w-4 h-4 text-orange-600" />
            <AlertDescription className={isMobile ? 'text-sm' : ''}>
              <span className="font-medium text-orange-800">Dica para impressoras Canon:</span>
              <br />
              As impressoras Canon usam as portas 8612 (BJNP) ou 631 (IPP). 
              O sistema testará automaticamente essas portas.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Separator className="my-4 md:my-6" />

      {/* Discovered Printers */}
      <AnimatePresence>
        {printers.length === 0 && !isScanning ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="border-2 border-dashed border-gray-200 bg-gray-50/50">
              <CardContent className={`flex flex-col items-center justify-center ${
                isMobile ? 'py-8' : 'py-12'
              }`}>
                <Printer className={`text-gray-400 mb-4 ${isMobile ? 'w-10 h-10' : 'w-12 h-12'}`} />
                <h3 className={`font-medium text-gray-900 mb-2 ${isMobile ? 'text-base' : 'text-lg'}`}>
                  Nenhuma impressora encontrada
                </h3>
                <p className={`text-gray-500 text-center max-w-md mb-4 ${isMobile ? 'text-sm px-4' : ''}`}>
                  Certifique-se de que suas impressoras estão ligadas e conectadas à mesma rede Wi-Fi
                </p>
                <Button onClick={discoverPrinters} variant="outline" className={isMobile ? 'mobile-button' : ''}>
                  <Search className="w-4 h-4 mr-2" />
                  Tentar Novamente
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <div className={`grid gap-4 ${
            isMobile 
              ? 'grid-cols-1' 
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}>
            {printers.map((printer) => {
              const connection = connections.get(printer.id)
              const isConnected = connection?.status === 'connected'
              const isConnecting = connection?.status === 'connecting'
              const isSelected = selectedPrinterId === printer.id
              
              return (
                <motion.div
                  key={printer.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <Card className={`cursor-pointer transition-all duration-200 ${getStatusColor(printer)} ${
                    isSelected ? 'ring-2 ring-purple-500' : ''
                  }`}>
                    <CardHeader className={isMobile ? 'pb-2 px-4' : 'pb-3'}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className="p-2 bg-white rounded-lg shadow-sm flex-shrink-0">
                            <Printer className="w-4 h-4 md:w-5 md:h-5 text-purple-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <CardTitle className={`font-medium text-gray-900 truncate ${
                              isMobile ? 'text-sm' : 'text-lg'
                            }`}>
                              {printer.name}
                            </CardTitle>
                            <CardDescription className={isMobile ? 'text-xs truncate' : 'text-sm'}>
                              {printer.model}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {getStatusIcon(printer)}
                        </div>
                      </div>
                    </CardHeader>
                    
                    <CardContent className={`space-y-3 ${isMobile ? 'px-4 pb-4' : ''}`}>
                      {/* Connection Info */}
                      <div className={`flex items-center gap-2 text-gray-600 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        <Network className="w-3 h-3 md:w-4 md:h-4 flex-shrink-0" />
                        <span className="truncate">{printer.ip}:{printer.port}</span>
                      </div>
                      
                      {/* Capabilities */}
                      <div>
                        <p className={`font-medium text-gray-700 mb-2 ${isMobile ? 'text-xs' : 'text-sm'}`}>
                          Capacidades:
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {printer.capabilities.slice(0, isMobile ? 2 : 4).map((capability) => (
                            <Badge 
                              key={capability} 
                              variant="secondary" 
                              className={`bg-purple-100 text-purple-700 ${isMobile ? 'text-xs px-1.5 py-0.5' : 'text-xs'}`}
                            >
                              {capability.toUpperCase()}
                            </Badge>
                          ))}
                          {printer.capabilities.length > (isMobile ? 2 : 4) && (
                            <Badge variant="secondary" className={`${isMobile ? 'text-xs' : 'text-xs'}`}>
                              +{printer.capabilities.length - (isMobile ? 2 : 4)}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      {/* Connection Button */}
                      <div className="pt-2">
                        {isConnected ? (
                          <div className="space-y-2">
                            <div className={`flex items-center gap-2 text-green-600 ${isMobile ? 'text-sm' : 'text-sm'}`}>
                              <CheckCircle className="w-4 h-4" />
                              Conectada e pronta
                            </div>
                            <Button 
                              onClick={() => disconnectPrinter(printer)}
                              variant="outline"
                              size={isMobile ? "sm" : "sm"}
                              className={`text-red-600 hover:text-red-700 ${isMobile ? 'w-full mobile-button' : 'w-full'}`}
                            >
                              Desconectar
                            </Button>
                          </div>
                        ) : (
                          <Button 
                            onClick={() => connectToPrinter(printer)}
                            disabled={isConnecting}
                            className={`bg-purple-600 hover:bg-purple-700 ${isMobile ? 'w-full mobile-button' : 'w-full'}`}
                            size={isMobile ? "sm" : "sm"}
                          >
                            {isConnecting ? (
                              <>
                                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                Conectando...
                              </>
                            ) : (
                              <>
                                <Wifi className="w-4 h-4 mr-2" />
                                Conectar
                              </>
                            )}
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        )}
      </AnimatePresence>
      
      {/* Responsive Info */}
      <Card className="border-0 bg-blue-50/50">
        <CardContent className={isMobile ? 'py-3 px-4' : 'py-4'}>
          <div className="flex items-start gap-3">
            <div className="flex gap-2 flex-shrink-0">
              {isMobile ? (
                <Smartphone className="w-4 h-4 md:w-5 md:h-5 text-blue-600 mt-0.5" />
              ) : (
                <>
                  <Monitor className="w-4 h-4 md:w-5 md:h-5 text-blue-600 mt-0.5" />
                  <Smartphone className="w-4 h-4 md:w-5 md:h-5 text-blue-600 mt-0.5" />
                </>
              )}
            </div>
            <div>
              <p className={`font-medium text-blue-900 mb-1 ${isMobile ? 'text-sm' : 'text-sm'}`}>
                Descoberta Multi-Plataforma
              </p>
              <p className={`text-blue-700 ${isMobile ? 'text-sm' : 'text-sm'}`}>
                {isMobile 
                  ? 'Funciona em qualquer dispositivo. As impressoras são descobertas automaticamente na sua rede Wi-Fi.'
                  : 'Este sistema funciona em qualquer dispositivo - desktop, tablet ou celular. As impressoras são descobertas automaticamente na sua rede Wi-Fi.'
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}