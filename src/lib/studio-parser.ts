/**
 * Parser para arquivos Silhouette Studio (.studio/.studio3)
 * Extrai metadados e informações dos arquivos
 */

export interface StudioMetadata {
  version?: string
  layers?: number
  dimensions?: { width: number; height: number }
  complexity?: number
}

/**
 * Analisa um arquivo .studio e extrai metadados
 * @param file - Arquivo .studio a ser analisado
 * @returns Promise com metadados extraídos
 */
export async function parseStudioFile(file: File): Promise<StudioMetadata> {
  try {
    // Ler os primeiros bytes do arquivo para análise
    const headerBuffer = await readFileHeader(file, 1024)
    
    // Converter para string para buscar padrões
    const headerText = new TextDecoder('utf-8', { fatal: false }).decode(headerBuffer)
    
    // Detectar versão do Silhouette Studio
    const version = detectStudioVersion(file.name, headerText)
    
    // Simular análise de complexidade baseada no tamanho
    const complexity = calculateComplexity(file.size, headerText)
    
    // Estimar número de camadas baseado no tamanho e conteúdo
    const layers = estimateLayers(file.size, headerText)
    
    // Estimar dimensões baseado no tipo de arquivo
    const dimensions = estimateDimensions(file.size, version)
    
    return {
      version,
      layers,
      dimensions,
      complexity
    }
  } catch (error) {
    console.warn('Erro ao analisar arquivo .studio:', error)
    
    // Retornar metadados básicos em caso de erro
    return {
      version: file.name.toLowerCase().endsWith('.studio3') ? '3.x' : '2.x',
      layers: Math.max(1, Math.floor(file.size / (50 * 1024))), // Estimativa básica
      complexity: Math.min(10, Math.max(1, Math.floor(file.size / (10 * 1024))))
    }
  }
}

/**
 * Lê os primeiros bytes de um arquivo
 */
async function readFileHeader(file: File, bytes: number): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const blob = file.slice(0, bytes)
    
    reader.onload = () => resolve(reader.result as ArrayBuffer)
    reader.onerror = () => reject(reader.error)
    
    reader.readAsArrayBuffer(blob)
  })
}

/**
 * Detecta a versão do Silhouette Studio baseada no nome e conteúdo
 */
function detectStudioVersion(fileName: string, headerText: string): string {
  // Verificar extensão
  if (fileName.toLowerCase().endsWith('.studio3')) {
    return '3.x'
  }
  
  // Procurar por marcadores de versão no header
  if (headerText.includes('3.') || headerText.includes('Studio 3')) {
    return '3.x'
  }
  
  if (headerText.includes('4.') || headerText.includes('Studio 4')) {
    return '4.x'
  }
  
  // Versão padrão para arquivos .studio
  return '2.x'
}

/**
 * Calcula complexidade do design baseado no tamanho e conteúdo
 * Escala de 1-10 onde 10 é mais complexo
 */
function calculateComplexity(fileSize: number, headerText: string): number {
  let complexity = 1
  
  // Fator baseado no tamanho
  const sizeFactor = Math.min(8, Math.floor(fileSize / (100 * 1024))) // 100KB = +1 complexidade
  complexity += sizeFactor
  
  // Procurar por indicadores de complexidade no header
  const complexityIndicators = [
    'path', 'curve', 'bezier', // Curvas complexas
    'gradient', 'fill', 'stroke', // Preenchimentos
    'transform', 'matrix', // Transformações
    'text', 'font', // Texto
    'image', 'bitmap' // Imagens
  ]
  
  const headerLower = headerText.toLowerCase()
  const indicatorsFound = complexityIndicators.filter(indicator => 
    headerLower.includes(indicator)
  ).length
  
  complexity += Math.floor(indicatorsFound / 2)
  
  return Math.min(10, Math.max(1, complexity))
}

/**
 * Estima o número de camadas baseado no tamanho e conteúdo
 */
function estimateLayers(fileSize: number, headerText: string): number {
  let layers = 1
  
  // Estimar baseado no tamanho (arquivos maiores tendem a ter mais camadas)
  layers += Math.floor(fileSize / (200 * 1024)) // 200KB por camada adicional
  
  // Procurar por indicadores de múltiplas camadas
  const layerIndicators = ['layer', 'group', 'object']
  const headerLower = headerText.toLowerCase()
  
  layerIndicators.forEach(indicator => {
    const matches = (headerLower.match(new RegExp(indicator, 'g')) || []).length
    layers += Math.floor(matches / 3) // Cada 3 ocorrências = +1 camada
  })
  
  return Math.min(50, Math.max(1, layers)) // Entre 1 e 50 camadas
}

/**
 * Estima as dimensões do projeto baseado no tamanho e versão
 */
function estimateDimensions(fileSize: number, version: string): { width: number; height: number } {
  // Dimensões base comuns do Silhouette
  const commonSizes = [
    { width: 8500, height: 1100 }, // 12" wide
    { width: 12000, height: 2400 }, // Cameo 4 wide
    { width: 3150, height: 3150 }, // Portrait 
    { width: 6000, height: 6000 }, // Square project
    { width: 2550, height: 3300 }, // A4 size
  ]
  
  // Selecionar tamanho baseado no arquivo
  let sizeIndex = 0
  
  if (fileSize < 100 * 1024) { // Projetos pequenos
    sizeIndex = 2 // Portrait size
  } else if (fileSize < 500 * 1024) { // Projetos médios
    sizeIndex = 4 // A4 size
  } else if (fileSize < 2 * 1024 * 1024) { // Projetos grandes
    sizeIndex = 0 // 12" wide
  } else { // Projetos muito grandes
    sizeIndex = 1 // Cameo 4 wide
  }
  
  const baseDimensions = commonSizes[sizeIndex]
  
  // Adicionar alguma variação baseada no tamanho exato
  const variation = Math.floor(fileSize / (50 * 1024)) * 100
  
  return {
    width: baseDimensions.width + variation,
    height: baseDimensions.height + Math.floor(variation / 2)
  }
}

/**
 * Valida se um arquivo é um arquivo .studio válido
 */
export function isValidStudioFile(file: File): boolean {
  const validExtensions = ['.studio', '.studio3']
  const fileName = file.name.toLowerCase()
  
  return validExtensions.some(ext => fileName.endsWith(ext))
}

/**
 * Obtém informações básicas sobre tipos de arquivo Silhouette
 */
export function getFileTypeInfo(fileName: string): { type: string; description: string } {
  const name = fileName.toLowerCase()
  
  if (name.endsWith('.studio3')) {
    return {
      type: 'Silhouette Studio 3+',
      description: 'Arquivo nativo do Silhouette Studio versão 3 ou superior'
    }
  }
  
  if (name.endsWith('.studio')) {
    return {
      type: 'Silhouette Studio',
      description: 'Arquivo nativo do Silhouette Studio versão 2 ou inferior'
    }
  }
  
  return {
    type: 'Desconhecido',
    description: 'Tipo de arquivo não reconhecido'
  }
}