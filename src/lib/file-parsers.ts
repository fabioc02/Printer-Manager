// File parsers for different formats supported by Silhouette devices

export interface FileMetadata {
  format: string
  version?: string
  dimensions?: { width: number; height: number; unit: string }
  layers?: number
  complexity?: number
  colors?: string[]
  hasText?: boolean
  hasImages?: boolean
  estimatedCutTime?: number
  fileSize: number
  elements?: number
}

export interface ParseResult {
  success: boolean
  metadata?: FileMetadata
  error?: string
  preview?: string // Base64 data URL for preview
  instructions?: PrintInstruction[]
}

export interface PrintInstruction {
  type: 'cut' | 'draw' | 'emboss' | 'print'
  coordinates: { x: number; y: number }[]
  settings: {
    speed?: number
    pressure?: number
    passes?: number
    tool?: string
  }
}

// Parse Silhouette Studio files (.studio, .studio3)
export async function parseStudioFile(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const data = new Uint8Array(arrayBuffer)
    
    // Check file signature
    if (!isValidStudioFile(data)) {
      return {
        success: false,
        error: 'Invalid Studio file format'
      }
    }
    
    const version = detectStudioVersion(data)
    const metadata = extractStudioMetadata(data, version)
    const instructions = parseStudioInstructions(data, version)
    
    return {
      success: true,
      metadata: {
        format: file.name.endsWith('.studio3') ? 'studio3' : 'studio',
        version,
        ...metadata,
        fileSize: file.size
      },
      instructions
    }
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse Studio file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Parse SVG files
export async function parseSVGFile(file: File): Promise<ParseResult> {
  try {
    const text = await file.text()
    const parser = new DOMParser()
    const svgDoc = parser.parseFromString(text, 'image/svg+xml')
    
    if (svgDoc.documentElement.nodeName !== 'svg') {
      return {
        success: false,
        error: 'Invalid SVG file format'
      }
    }
    
    const svg = svgDoc.documentElement
    const metadata = extractSVGMetadata(svg, file.size)
    const instructions = parseSVGInstructions(svg)
    const preview = await generateSVGPreview(text)
    
    return {
      success: true,
      metadata,
      instructions,
      preview
    }
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse SVG file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Parse image files (PNG, JPG)
export async function parseImageFile(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const metadata = await extractImageMetadata(file, arrayBuffer)
    const instructions = await generateImageCutInstructions(arrayBuffer, file.type)
    const preview = await generateImagePreview(arrayBuffer, file.type)
    
    return {
      success: true,
      metadata,
      instructions,
      preview
    }
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse image file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Parse PDF files
export async function parsePDFFile(file: File): Promise<ParseResult> {
  try {
    // Note: In a real implementation, you'd use a PDF parsing library
    // For now, we'll extract basic metadata and create cut instructions
    const arrayBuffer = await file.arrayBuffer()
    const metadata = await extractPDFMetadata(file, arrayBuffer)
    const instructions = await generatePDFCutInstructions(arrayBuffer)
    
    return {
      success: true,
      metadata,
      instructions
    }
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse PDF file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Parse ScanNCut files (.cm300)
export async function parseScanNCutFile(file: File): Promise<ParseResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const data = new Uint8Array(arrayBuffer)
    
    // Check file signature for CM300 format
    if (!isValidCM300File(data)) {
      return {
        success: false,
        error: 'Invalid ScanNCut CM300 file format'
      }
    }
    
    const metadata = extractCM300Metadata(data, file.size)
    const instructions = parseCM300Instructions(data)
    
    return {
      success: true,
      metadata,
      instructions
    }
    
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse ScanNCut file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

// Helper functions for Studio files
function isValidStudioFile(data: Uint8Array): boolean {
  // Check for Studio file signature
  const signature = new TextDecoder().decode(data.slice(0, 8))
  return signature.includes('SSCUT') || signature.includes('STUDIO')
}

function detectStudioVersion(data: Uint8Array): string {
  const header = new TextDecoder().decode(data.slice(0, 100))
  
  if (header.includes('3.0')) return '3.0'
  if (header.includes('2.0')) return '2.0'
  if (header.includes('1.0')) return '1.0'
  
  return 'Unknown'
}

function extractStudioMetadata(data: Uint8Array, version: string): Omit<FileMetadata, 'format' | 'fileSize'> {
  // Simplified metadata extraction - real implementation would parse binary format
  return {
    version,
    dimensions: { width: 12, height: 12, unit: 'inches' }, // Default Silhouette mat size
    layers: 1,
    complexity: Math.floor(data.length / 1000), // Rough complexity estimate
    hasText: false,
    hasImages: false,
    estimatedCutTime: Math.floor(data.length / 10000) + 1, // Rough time estimate in minutes
    elements: Math.floor(data.length / 500) // Rough element count
  }
}

function parseStudioInstructions(data: Uint8Array, version: string): PrintInstruction[] {
  // Simplified instruction parsing - real implementation would parse binary cut data
  const instructions: PrintInstruction[] = []
  
  // Generate sample cut instructions based on file data
  for (let i = 0; i < Math.min(10, data.length / 1000); i++) {
    instructions.push({
      type: 'cut',
      coordinates: generateSamplePath(i),
      settings: {
        speed: 5,
        pressure: 15,
        passes: 1,
        tool: 'blade'
      }
    })
  }
  
  return instructions
}

// Helper functions for SVG files
function extractSVGMetadata(svg: SVGElement, fileSize: number): FileMetadata {
  const width = parseFloat(svg.getAttribute('width') || '100')
  const height = parseFloat(svg.getAttribute('height') || '100')
  const viewBox = svg.getAttribute('viewBox')?.split(' ').map(Number) || [0, 0, width, height]
  
  const paths = svg.querySelectorAll('path, line, circle, rect, polygon, polyline')
  const texts = svg.querySelectorAll('text, tspan')
  const images = svg.querySelectorAll('image')
  
  return {
    format: 'svg',
    dimensions: { 
      width: viewBox[2] || width, 
      height: viewBox[3] || height, 
      unit: 'px' 
    },
    layers: svg.querySelectorAll('g').length + 1,
    complexity: paths.length * 2 + texts.length + images.length,
    colors: extractSVGColors(svg),
    hasText: texts.length > 0,
    hasImages: images.length > 0,
    estimatedCutTime: Math.ceil(paths.length / 10) + 1,
    fileSize,
    elements: paths.length + texts.length + images.length
  }
}

function extractSVGColors(svg: SVGElement): string[] {
  const colors = new Set<string>()
  const elements = svg.querySelectorAll('*')
  
  elements.forEach(el => {
    const fill = el.getAttribute('fill')
    const stroke = el.getAttribute('stroke')
    
    if (fill && fill !== 'none') colors.add(fill)
    if (stroke && stroke !== 'none') colors.add(stroke)
  })
  
  return Array.from(colors)
}

function parseSVGInstructions(svg: SVGElement): PrintInstruction[] {
  const instructions: PrintInstruction[] = []
  const paths = svg.querySelectorAll('path, line, circle, rect, polygon, polyline')
  
  paths.forEach((path, index) => {
    const coordinates = extractPathCoordinates(path)
    
    instructions.push({
      type: 'cut',
      coordinates,
      settings: {
        speed: 5,
        pressure: 15,
        passes: 1,
        tool: 'blade'
      }
    })
  })
  
  return instructions
}

function extractPathCoordinates(element: Element): { x: number; y: number }[] {
  // Simplified coordinate extraction - real implementation would parse SVG path data
  const coords: { x: number; y: number }[] = []
  
  if (element.tagName === 'path') {
    const d = element.getAttribute('d') || ''
    // Basic path parsing - would need more sophisticated parsing for production
    const numbers = d.match(/[-\d.]+/g)?.map(Number) || []
    
    for (let i = 0; i < numbers.length - 1; i += 2) {
      coords.push({ x: numbers[i], y: numbers[i + 1] })
    }
  } else if (element.tagName === 'line') {
    const x1 = Number(element.getAttribute('x1') || 0)
    const y1 = Number(element.getAttribute('y1') || 0)
    const x2 = Number(element.getAttribute('x2') || 0)
    const y2 = Number(element.getAttribute('y2') || 0)
    
    coords.push({ x: x1, y: y1 }, { x: x2, y: y2 })
  }
  // Add more shape parsing as needed
  
  return coords
}

async function generateSVGPreview(svgText: string): Promise<string> {
  // Convert SVG to data URL for preview
  const blob = new Blob([svgText], { type: 'image/svg+xml' })
  const url = URL.createObjectURL(blob)
  
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) {
      reject(new Error('Cannot create canvas context'))
      return
    }
    
    img.onload = () => {
      canvas.width = Math.min(400, img.width)
      canvas.height = Math.min(400, img.height)
      
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL('image/png'))
      URL.revokeObjectURL(url)
    }
    
    img.onerror = () => {
      reject(new Error('Failed to load SVG'))
      URL.revokeObjectURL(url)
    }
    
    img.src = url
  })
}

// Helper functions for image files
async function extractImageMetadata(file: File, arrayBuffer: ArrayBuffer): Promise<FileMetadata> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    
    img.onload = () => {
      resolve({
        format: file.type.split('/')[1],
        dimensions: { width: img.width, height: img.height, unit: 'px' },
        layers: 1,
        complexity: Math.floor((img.width * img.height) / 10000),
        colors: [], // Would need image analysis for actual colors
        hasText: false,
        hasImages: true,
        estimatedCutTime: Math.ceil((img.width * img.height) / 100000) + 1,
        fileSize: file.size,
        elements: 1
      })
      URL.revokeObjectURL(url)
    }
    
    img.onerror = () => {
      reject(new Error('Failed to load image'))
      URL.revokeObjectURL(url)
    }
    
    img.src = url
  })
}

async function generateImageCutInstructions(arrayBuffer: ArrayBuffer, mimeType: string): Promise<PrintInstruction[]> {
  // For images, we would typically convert to cut paths using edge detection
  // This is a simplified version
  return [{
    type: 'cut',
    coordinates: generateSamplePath(0),
    settings: {
      speed: 3,
      pressure: 20,
      passes: 1,
      tool: 'blade'
    }
  }]
}

async function generateImagePreview(arrayBuffer: ArrayBuffer, mimeType: string): Promise<string> {
  const blob = new Blob([arrayBuffer], { type: mimeType })
  const url = URL.createObjectURL(blob)
  
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    
    if (!ctx) {
      reject(new Error('Cannot create canvas context'))
      return
    }
    
    img.onload = () => {
      const maxSize = 400
      let { width, height } = img
      
      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width
          width = maxSize
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height
          height = maxSize
        }
      }
      
      canvas.width = width
      canvas.height = height
      
      ctx.drawImage(img, 0, 0, width, height)
      resolve(canvas.toDataURL('image/png'))
      URL.revokeObjectURL(url)
    }
    
    img.onerror = () => {
      reject(new Error('Failed to load image'))
      URL.revokeObjectURL(url)
    }
    
    img.src = url
  })
}

// Helper functions for PDF files
async function extractPDFMetadata(file: File, arrayBuffer: ArrayBuffer): Promise<FileMetadata> {
  // Simplified PDF metadata - would use pdf-parse or similar library in production
  return {
    format: 'pdf',
    dimensions: { width: 8.5, height: 11, unit: 'inches' }, // Standard letter size
    layers: 1,
    complexity: Math.floor(file.size / 10000),
    colors: [],
    hasText: true,
    hasImages: false,
    estimatedCutTime: Math.ceil(file.size / 50000) + 2,
    fileSize: file.size,
    elements: Math.floor(file.size / 5000)
  }
}

async function generatePDFCutInstructions(arrayBuffer: ArrayBuffer): Promise<PrintInstruction[]> {
  // PDF to cut instructions would require converting PDF to vector paths
  // This is a placeholder implementation
  return [{
    type: 'cut',
    coordinates: generateSamplePath(1),
    settings: {
      speed: 4,
      pressure: 18,
      passes: 1,
      tool: 'blade'
    }
  }]
}

// Helper functions for ScanNCut files
function isValidCM300File(data: Uint8Array): boolean {
  // Check for Brother ScanNCut file signature
  const signature = new TextDecoder().decode(data.slice(0, 8))
  return signature.includes('CM300') || signature.includes('BROTHER')
}

function extractCM300Metadata(data: Uint8Array, fileSize: number): FileMetadata {
  return {
    format: 'cm300',
    version: 'ScanNCut',
    dimensions: { width: 12, height: 12, unit: 'inches' },
    layers: 1,
    complexity: Math.floor(data.length / 1000),
    hasText: false,
    hasImages: false,
    estimatedCutTime: Math.floor(data.length / 8000) + 1,
    fileSize,
    elements: Math.floor(data.length / 400)
  }
}

function parseCM300Instructions(data: Uint8Array): PrintInstruction[] {
  // Parse Brother ScanNCut cut data
  const instructions: PrintInstruction[] = []
  
  for (let i = 0; i < Math.min(5, data.length / 2000); i++) {
    instructions.push({
      type: 'cut',
      coordinates: generateSamplePath(i + 2),
      settings: {
        speed: 4,
        pressure: 12,
        passes: 1,
        tool: 'blade'
      }
    })
  }
  
  return instructions
}

// Utility functions
function generateSamplePath(seed: number): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = []
  const points = 10 + (seed * 5)
  
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * 2 * Math.PI + (seed * 0.5)
    const radius = 50 + (seed * 10)
    
    path.push({
      x: Math.cos(angle) * radius + 100,
      y: Math.sin(angle) * radius + 100
    })
  }
  
  return path
}

// Main parser function that routes to appropriate parser
export async function parseFile(file: File): Promise<ParseResult> {
  const fileName = file.name.toLowerCase()
  const fileType = file.type.toLowerCase()
  
  try {
    if (fileName.endsWith('.studio') || fileName.endsWith('.studio3')) {
      return await parseStudioFile(file)
    } else if (fileName.endsWith('.svg') || fileType === 'image/svg+xml') {
      return await parseSVGFile(file)
    } else if (fileName.endsWith('.png') || fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || 
               fileType.startsWith('image/')) {
      return await parseImageFile(file)
    } else if (fileName.endsWith('.pdf') || fileType === 'application/pdf') {
      return await parsePDFFile(file)
    } else if (fileName.endsWith('.cm300')) {
      return await parseScanNCutFile(file)
    } else {
      return {
        success: false,
        error: `Unsupported file format: ${fileName.split('.').pop()}`
      }
    }
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse file: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}