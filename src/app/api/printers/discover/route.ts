import { NextRequest, NextResponse } from 'next/server'

export interface NetworkPrinter {
  id: string
  name: string
  model: string
  manufacturer: string
  ip: string
  port: number
  status: 'idle' | 'busy' | 'offline' | 'error'
  capabilities: string[]
  materials: string[]
  maxWidth: number
  lastSeen: Date
  connection: 'network' | 'usb' | 'wifi' | 'ethernet'
  protocol?: string
}

// REAL printer discovery - NO MORE MOCK DATA
export async function GET(): Promise<NextResponse> {
  try {
    console.log('🔍 Starting REAL printer discovery...')
    const discoveredPrinters: NetworkPrinter[] = []
    
    // Method 1: System printer discovery (works on server)
    try {
      const systemPrinters = await discoverSystemPrinters()
      discoveredPrinters.push(...systemPrinters)
      console.log(`📋 Found ${systemPrinters.length} system printers`)
    } catch (error) {
      console.log('⚠️ System printer discovery failed:', error)
    }
    
    // Method 2: Network range scanning for common printer ports
    try {
      const networkPrinters = await scanNetworkForPrinters()
      discoveredPrinters.push(...networkPrinters)
      console.log(`🌐 Found ${networkPrinters.length} network printers`)
    } catch (error) {
      console.log('⚠️ Network scanning failed:', error)
    }
    
    // Method 3: DNS-SD/Bonjour discovery
    try {
      const bonjourPrinters = await discoverViaBonjourReal()
      discoveredPrinters.push(...bonjourPrinters)
      console.log(`📡 Found ${bonjourPrinters.length} Bonjour printers`)
    } catch (error) {
      console.log('⚠️ Bonjour discovery failed:', error)
    }
    
    // Remove duplicates based on IP+port combination
    const uniquePrinters = removeDuplicatePrinters(discoveredPrinters)
    
    console.log(`✅ Discovery completed: ${uniquePrinters.length} unique printers found`)
    
    return NextResponse.json({
      success: true,
      printers: uniquePrinters,
      discoveredAt: new Date().toISOString(),
      methods: ['system', 'network-scan', 'bonjour'],
      found: uniquePrinters.length,
      message: uniquePrinters.length === 0 
        ? 'Nenhuma impressora encontrada na rede local' 
        : `Encontradas ${uniquePrinters.length} impressoras disponíveis`
    })
    
  } catch (error) {
    console.error('❌ Printer discovery error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to discover printers on network',
      printers: [],
      found: 0,
      details: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

// Discover system printers using Node.js child_process
async function discoverSystemPrinters(): Promise<NetworkPrinter[]> {
  return new Promise((resolve) => {
    const printers: NetworkPrinter[] = []
    
    try {
      // This only works on server-side Node.js environment
      if (typeof window !== 'undefined') {
        // Browser environment - cannot access system printers directly
        resolve(printers)
        return
      }
      
      const { exec } = require('child_process')
      const os = require('os')
      
      let command = ''
      
      if (os.platform() === 'win32') {
        // Windows: Use PowerShell to list printers
        command = 'powershell "Get-Printer | Select-Object Name, ComputerName, PortName, PrinterStatus | ConvertTo-Json"'
      } else if (os.platform() === 'darwin') {
        // macOS: Use lpstat to list printers
        command = 'lpstat -p -d'
      } else {
        // Linux: Use CUPS lpstat
        command = 'lpstat -p -d -v'
      }
      
      exec(command, { timeout: 5000 }, (error: any, stdout: string, stderr: string) => {
        if (error) {
          console.log('System printer command failed:', error.message)
          resolve(printers)
          return
        }
        
        try {
          if (os.platform() === 'win32') {
            // Parse Windows PowerShell JSON output
            const windowsPrinters = JSON.parse(stdout)
            const printerArray = Array.isArray(windowsPrinters) ? windowsPrinters : [windowsPrinters]
            
            for (const printer of printerArray) {
              if (printer.Name && printer.PortName) {
                const networkPrinter = parseWindowsPrinter(printer)
                if (networkPrinter) {
                  printers.push(networkPrinter)
                }
              }
            }
          } else {
            // Parse Unix/Linux lpstat output
            const lines = stdout.split('\n').filter(line => line.trim())
            for (const line of lines) {
              const networkPrinter = parseUnixPrinter(line)
              if (networkPrinter) {
                printers.push(networkPrinter)
              }
            }
          }
        } catch (parseError) {
          console.log('Failed to parse system printer output:', parseError)
        }
        
        resolve(printers)
      })
      
    } catch (error) {
      console.log('System printer discovery error:', error)
      resolve(printers)
    }
  })
}

// Parse Windows printer info
function parseWindowsPrinter(printer: any): NetworkPrinter | null {
  try {
    // Extract IP from port name (usually like "IP_192.168.1.100" or "WSD-xxxxx")
    const portName = printer.PortName || ''
    let ip = '0.0.0.0'
    let port = 9100 // Default printer port
    
    if (portName.startsWith('IP_')) {
      ip = portName.substring(3)
    } else if (portName.includes('.')) {
      // Try to extract IP from various port formats
      const ipMatch = portName.match(/(\d+\.\d+\.\d+\.\d+)/)
      if (ipMatch) {
        ip = ipMatch[1]
      }
    }
    
    // Determine manufacturer from printer name
    const name = printer.Name || 'Unknown Printer'
    const manufacturer = detectManufacturer(name)
    
    return {
      id: `system-${name.replace(/\s+/g, '-').toLowerCase()}`,
      name: name,
      model: name,
      manufacturer: manufacturer,
      ip: ip,
      port: port,
      status: printer.PrinterStatus === 'Normal' ? 'idle' : 'offline',
      capabilities: getCapabilitiesForManufacturer(manufacturer),
      materials: getMaterialsForManufacturer(manufacturer),
      maxWidth: getMaxWidthForManufacturer(manufacturer),
      lastSeen: new Date(),
      connection: ip !== '0.0.0.0' ? 'network' : 'usb',
      protocol: getProtocolForManufacturer(manufacturer)
    }
  } catch (error) {
    return null
  }
}

// Parse Unix/Linux printer info
function parseUnixPrinter(line: string): NetworkPrinter | null {
  try {
    // Parse lpstat output like:
    // printer HP_LaserJet is idle.  enabled since ...
    // device for Canon_PIXMA: socket://192.168.1.100:9100
    
    let name = ''
    let ip = '0.0.0.0'
    let port = 9100
    
    if (line.includes('printer ') && line.includes(' is ')) {
      // Status line
      const match = line.match(/printer\s+(\S+)\s+is\s+(\w+)/)
      if (match) {
        name = match[1].replace(/_/g, ' ')
      }
    } else if (line.includes('device for ')) {
      // Device line with connection info
      const nameMatch = line.match(/device for\s+(\S+):/)
      const urlMatch = line.match(/(socket|ipp|http):\/\/([^:]+):?(\d+)?/)
      
      if (nameMatch) name = nameMatch[1].replace(/_/g, ' ')
      if (urlMatch) {
        ip = urlMatch[2]
        port = parseInt(urlMatch[3] || '9100')
      }
    }
    
    if (!name) return null
    
    const manufacturer = detectManufacturer(name)
    
    return {
      id: `unix-${name.replace(/\s+/g, '-').toLowerCase()}`,
      name: name,
      model: name,
      manufacturer: manufacturer,
      ip: ip,
      port: port,
      status: 'idle',
      capabilities: getCapabilitiesForManufacturer(manufacturer),
      materials: getMaterialsForManufacturer(manufacturer),
      maxWidth: getMaxWidthForManufacturer(manufacturer),
      lastSeen: new Date(),
      connection: ip !== '0.0.0.0' ? 'network' : 'usb',
      protocol: getProtocolForManufacturer(manufacturer)
    }
  } catch (error) {
    return null
  }
}

// Scan local network for printers on common ports
async function scanNetworkForPrinters(): Promise<NetworkPrinter[]> {
  return new Promise((resolve) => {
    const printers: NetworkPrinter[] = []
    
    try {
      // Get local network range
      const networkRanges = getLocalNetworkRanges()
      // Enhanced port list including Canon-specific ports
      const commonPorts = [
        631,   // IPP (Internet Printing Protocol)
        9100,  // JetDirect
        9101,  // JetDirect alternate
        9102,  // JetDirect alternate  
        515,   // LPD (Line Printer Daemon)
        8612,  // Canon BJNP (Canon's network protocol)
        8613,  // Canon BJNP alternate
        8080,  // HTTP alternate
        80,    // HTTP
        3911,  // Canon MultiPASS
        35001, // Canon network service discovery
        35002, // Canon network service alternate
        443,   // HTTPS (some modern printers)
        161,   // SNMP (printer status)
        162    // SNMP traps
      ]
      
      let completedScans = 0
      // Extended scan range - scan first 20 IPs per range for better coverage
      const totalScans = networkRanges.length * commonPorts.length * 20
      
      if (totalScans === 0) {
        resolve(printers)
        return
      }
      
      console.log(`🌐 Starting enhanced network scan across ${networkRanges.length} network ranges...`)
      console.log(`📡 Canon-specific ports included: 8612, 8613, 35001, 35002`)
      
      // Scan each network range
      for (const range of networkRanges) {
        console.log(`🔍 Scanning network range: ${range}1-20`)
        
        for (const port of commonPorts) {
          // Extended scan - first 20 IPs in each range for better discovery
          for (let i = 1; i <= 20; i++) {
            const ip = range + i
            
            // Use enhanced connection testing with Canon-specific logic
            testPrinterConnection(ip, port)
              .then((printer) => {
                if (printer) {
                  console.log(`✅ Found printer: ${printer.name} at ${ip}:${port}`)
                  printers.push(printer)
                }
              })
              .catch(() => {
                // Ignore failed connections silently
              })
              .finally(() => {
                completedScans++
                if (completedScans >= totalScans) {
                  console.log(`🏁 Network scan completed: ${printers.length} printers found`)
                  resolve(printers)
                }
              })
          }
        }
      }
      
      // Extended timeout for thorough scanning
      setTimeout(() => {
        console.log(`⏰ Network scan timeout reached: ${printers.length} printers found`)
        resolve(printers)
      }, 12000) // 12 seconds for extended range
      
    } catch (error) {
      console.log('Network scan error:', error)
      resolve(printers)
    }
  })
}

// Test connection to potential printer
async function testPrinterConnection(ip: string, port: number): Promise<NetworkPrinter | null> {
  return new Promise((resolve) => {
    try {
      // Use fetch with extended timeout to test HTTP-based printers
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 4000) // Extended to 4 seconds for network printers
      
      // Enhanced test URLs including Canon-specific paths
      const testUrls = [
        `http://${ip}:${port}/`,
        `http://${ip}:${port}/index.html`,
        `http://${ip}:${port}/status`,
        `http://${ip}:${port}/printer`,
        `http://${ip}:${port}/canon/`,         // Canon-specific
        `http://${ip}:${port}/web/guest`,      // Canon web interface
        `http://${ip}:${port}/airprint/`,      // AirPrint
        `http://${ip}:${port}/ipp/print`,      // IPP path
        `http://${ip}/`,                       // Try without port for HTTP
        `https://${ip}/`                       // Try HTTPS for modern printers
      ]
      
      let urlIndex = 0
      
      function tryNextUrl(): void {
        if (urlIndex >= testUrls.length) {
          clearTimeout(timeoutId)
          resolve(null)
          return
        }
        
        const currentUrl = testUrls[urlIndex]
        
        fetch(currentUrl, { 
          signal: controller.signal,
          method: 'GET',
          mode: 'no-cors' // This allows cross-origin requests but limits response access
        })
          .then((response) => {
            clearTimeout(timeoutId)
            // If we get any response (even CORS-blocked), there's something at this address
            
            // Try to determine manufacturer from IP and port combination
            let manufacturer = 'Generic'
            let name = `Printer at ${ip}:${port}`
            let model = `Network Printer (${ip}:${port})`
            let capabilities = ['printing']
            let protocol = 'HTTP'
            
            // Enhanced detection based on port and response
            if (port === 8612 || port === 8613) {
              // Canon BJNP ports - very likely Canon
              manufacturer = 'Canon'
              name = `Canon Printer (${ip})`
              model = `Canon Network Printer`
              capabilities = ['printing', 'scanning', 'copying', 'photo']
              protocol = 'Canon BJNP'
              console.log(`🎯 Detected Canon printer via BJNP at ${ip}:${port}`)
            } else if (port === 35001 || port === 35002) {
              // Canon network service ports
              manufacturer = 'Canon'
              name = `Canon Service (${ip})`
              model = `Canon Network Service`
              capabilities = ['printing', 'scanning', 'copying']
              protocol = 'Canon Network Service'
              console.log(`🎯 Detected Canon network service at ${ip}:${port}`)
            } else if (port === 631) {
              // IPP port - common for many printers
              protocol = 'IPP'
              console.log(`📡 Detected IPP printer at ${ip}:${port}`)
            } else if (port === 9100) {
              // JetDirect port
              protocol = 'JetDirect'
              console.log(`🖨️ Detected JetDirect printer at ${ip}:${port}`)
            }
            
            // Try to detect Canon from URL patterns
            if (currentUrl.includes('/canon/') || currentUrl.includes('/web/guest')) {
              manufacturer = 'Canon'
              name = `Canon Web Interface (${ip})`
              model = `Canon Network Printer`
              capabilities = ['printing', 'scanning', 'copying', 'photo', 'web-management']
              console.log(`🌐 Detected Canon web interface at ${ip}:${port}`)
            }
            
            const printer: NetworkPrinter = {
              id: `network-${ip}-${port}`,
              name: name,
              model: model,
              manufacturer: manufacturer,
              ip: ip,
              port: port,
              status: 'idle',
              capabilities: capabilities,
              materials: manufacturer === 'Canon' ? ['paper', 'photo-paper'] : ['paper'],
              maxWidth: manufacturer === 'Canon' ? 210 : 210, // A4 width
              lastSeen: new Date(),
              connection: 'network',
              protocol: protocol
            }
            resolve(printer)
          })
          .catch(() => {
            // Try next URL
            urlIndex++
            tryNextUrl()
          })
      }
      
      tryNextUrl()
      
    } catch (error) {
      resolve(null)
    }
  })
}

// Discover printers using Bonjour/mDNS (server-side only)
async function discoverViaBonjourReal(): Promise<NetworkPrinter[]> {
  return new Promise((resolve) => {
    const printers: NetworkPrinter[] = []
    
    try {
      // This only works on server-side
      if (typeof window !== 'undefined') {
        resolve(printers)
        return
      }
      
      // Use mdns library if available
      const mdns = require('mdns-js')
      
      // Browse for printer services
      const browser = mdns.createBrowser(mdns.tcp('ipp'))
      
      browser.on('ready', () => {
        console.log('mDNS browser ready - scanning for IPP printers...')
        browser.discover()
      })
      
      browser.on('update', (service: any) => {
        try {
          if (service.addresses && service.addresses.length > 0) {
            const printer: NetworkPrinter = {
              id: `mdns-${service.name.replace(/\s+/g, '-').toLowerCase()}`,
              name: service.name || 'mDNS Printer',
              model: service.txt?.model || service.name || 'Network Printer',
              manufacturer: detectManufacturer(service.name || ''),
              ip: service.addresses[0],
              port: service.port || 631,
              status: 'idle',
              capabilities: ['printing'],
              materials: ['paper'],
              maxWidth: 210,
              lastSeen: new Date(),
              connection: 'network',
              protocol: 'IPP'
            }
            printers.push(printer)
          }
        } catch (error) {
          console.log('mDNS service parsing error:', error)
        }
      })
      
      // Stop after 5 seconds
      setTimeout(() => {
        try {
          browser.stop()
        } catch (error) {
          // Ignore stop errors
        }
        resolve(printers)
      }, 5000)
      
    } catch (error) {
      console.log('mDNS discovery not available:', error)
      resolve(printers)
    }
  })
}

// Remove duplicate printers
function removeDuplicatePrinters(printers: NetworkPrinter[]): NetworkPrinter[] {
  const seen = new Set<string>()
  const unique: NetworkPrinter[] = []
  
  for (const printer of printers) {
    const key = `${printer.ip}:${printer.port}`
    if (!seen.has(key)) {
      seen.add(key)
      unique.push(printer)
    }
  }
  
  return unique
}

// Get local network ranges to scan
function getLocalNetworkRanges(): string[] {
  try {
    if (typeof window !== 'undefined') {
      // Browser environment - use extended common home network ranges
      return [
        '192.168.1.',   // Most common home router
        '192.168.0.',   // Second most common
        '192.168.2.',   // Some routers use this
        '10.0.0.',      // Corporate/some routers
        '10.0.1.',      // Alternative corporate
        '172.16.0.',    // Less common but possible
        '192.168.100.', // Some Canon printers default to this range
        '169.254.'      // APIPA range - sometimes used by printers
      ]
    }
    
    // Server environment - try to detect actual network interfaces
    const os = require('os')
    const interfaces = os.networkInterfaces()
    const ranges: string[] = []
    
    console.log('🔍 Detecting network interfaces...')
    
    for (const [name, nets] of Object.entries(interfaces)) {
      if (nets && Array.isArray(nets)) {
        for (const net of nets) {
          if (net.family === 'IPv4' && !net.internal && net.address) {
            // Extract network range (assumes /24 subnet)
            const parts = net.address.split('.')
            if (parts.length === 4) {
              const range = `${parts[0]}.${parts[1]}.${parts[2]}.`
              ranges.push(range)
              console.log(`📡 Found network interface ${name}: ${net.address} -> scanning ${range}1-20`)
            }
          }
        }
      }
    }
    
    // Add common Canon printer network ranges even if not detected
    const commonCanonRanges = [
      '192.168.1.',
      '192.168.0.',
      '192.168.100.',  // Common Canon default
      '10.0.0.'
    ]
    
    for (const canonRange of commonCanonRanges) {
      if (!ranges.includes(canonRange)) {
        ranges.push(canonRange)
        console.log(`🎯 Added Canon-specific range: ${canonRange}`)
      }
    }
    
    // Fallback to extended ranges if no interfaces detected
    if (ranges.length === 0) {
      ranges.push('192.168.1.', '192.168.0.', '192.168.2.', '10.0.0.', '192.168.100.')
      console.log('⚠️ No network interfaces detected, using fallback ranges')
    }
    
    console.log(`✅ Will scan ${ranges.length} network ranges: ${ranges.join(', ')}`)
    return ranges
  } catch (error) {
    console.log('❌ Network interface detection failed:', error)
    return ['192.168.1.', '192.168.0.', '192.168.2.', '10.0.0.', '192.168.100.']
  }
}

// Detect manufacturer from printer name
function detectManufacturer(name: string): string {
  const nameLower = name.toLowerCase()
  
  if (nameLower.includes('canon')) return 'Canon'
  if (nameLower.includes('hp') || nameLower.includes('hewlett')) return 'HP'
  if (nameLower.includes('epson')) return 'Epson'
  if (nameLower.includes('brother')) return 'Brother'
  if (nameLower.includes('samsung')) return 'Samsung'
  if (nameLower.includes('lexmark')) return 'Lexmark'
  if (nameLower.includes('silhouette')) return 'Silhouette'
  if (nameLower.includes('cricut')) return 'Cricut'
  if (nameLower.includes('xerox')) return 'Xerox'
  if (nameLower.includes('ricoh')) return 'Ricoh'
  
  return 'Generic'
}

// Get capabilities based on manufacturer
function getCapabilitiesForManufacturer(manufacturer: string): string[] {
  switch (manufacturer.toLowerCase()) {
    case 'canon': return ['printing', 'scanning', 'copying', 'photo']
    case 'hp': return ['printing', 'duplex', 'fast-print']
    case 'epson': return ['printing', 'photo', 'eco-tank']
    case 'brother': return ['printing', 'scanning', 'fax', 'cut']
    case 'samsung': return ['printing', 'laser']
    case 'silhouette': return ['cut', 'studio', 'svg', 'draw']
    case 'cricut': return ['cut', 'write', 'foil']
    default: return ['printing']
  }
}

// Get supported materials based on manufacturer
function getMaterialsForManufacturer(manufacturer: string): string[] {
  switch (manufacturer.toLowerCase()) {
    case 'silhouette':
    case 'cricut': return ['vinyl', 'paper', 'cardstock', 'fabric', 'leather']
    default: return ['paper', 'photo-paper']
  }
}

// Get max width based on manufacturer
function getMaxWidthForManufacturer(manufacturer: string): number {
  switch (manufacturer.toLowerCase()) {
    case 'silhouette': return 305 // 12 inches
    case 'cricut': return 297 // ~11.7 inches
    default: return 210 // A4 width
  }
}

// Get protocol based on manufacturer
function getProtocolForManufacturer(manufacturer: string): string {
  switch (manufacturer.toLowerCase()) {
    case 'canon': return 'Canon BJNP'
    case 'hp': return 'HP JetDirect'
    case 'epson': return 'Epson ESC/P'
    case 'brother': return 'Brother IPP'
    case 'samsung': return 'Samsung SPL'
    case 'silhouette': return 'Silhouette Protocol'
    case 'cricut': return 'Cricut Connect'
    default: return 'Generic IPP'
  }
}