# Printer Manager - Ionic Ready

Um aplicativo moderno e responsivo para upload e envio de arquivos para impressoras na rede local, otimizado para Ionic Framework com Capacitor.

## 📱 Características

- **Mobile-First Design**: Interface otimizada para dispositivos móveis
- **Descoberta Automática**: Encontra impressoras Canon e outras automaticamente na rede
- **Multi-formato**: Suporte para .studio, .studio3, SVG, PNG, JPG, PDF, .cm300
- **Responsivo**: Adapta-se perfeitamente a diferentes tamanhos de tela
- **Touch-Friendly**: Botões e interações otimizadas para toque
- **Safe Area**: Suporte completo para dispositivos com notch/cutouts

## 🔧 Stack Tecnológica

- **Frontend**: Next.js 15.3.4, React 19, TypeScript
- **UI**: Tailwind CSS, Radix UI, Framer Motion
- **Mobile**: Otimizado para Ionic Framework + Capacitor
- **Upload**: React Dropzone com análise de arquivos
- **Notificações**: Sonner Toast
- **Ícones**: Lucide React

## 🚀 Configuração para Ionic

### 1. Configuração Inicial do Ionic

```bash
# Instalar Ionic CLI
npm install -g @ionic/cli

# Criar projeto Ionic com Capacitor
ionic start printer-manager blank --type=react --capacitor

# Navegar para o diretório
cd printer-manager
```

### 2. Copiando o Código

1. **Copie todos os arquivos deste projeto** para o novo projeto Ionic
2. **Substitua o conteúdo de `src/`** pelos arquivos otimizados
3. **Copie `package.json`** e instale as dependências:

```bash
npm install
```

### 3. Configuração Específica do Ionic

#### `ionic.config.json`
```json
{
  "name": "printer-manager",
  "integrations": {
    "capacitor": {}
  },
  "type": "react"
}
```

#### `capacitor.config.ts`
```typescript
import { CapacitorConfig } from '@capacitor/core';

const config: CapacitorConfig = {
  appId: 'com.printermanager.app',
  appName: 'Printer Manager',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT_CONTENT',
      backgroundColor: '#8b5cf6'
    },
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#8b5cf6',
      showSpinner: false
    }
  }
};

export default config;
```

### 4. Build para Android

```bash
# Build do Next.js para export estático
npm run build

# Adicionar plataforma Android
ionic capacitor add android

# Build e sync
ionic capacitor build android

# Executar no device/emulador
ionic capacitor run android
```

## 🎨 Design System

### Cores Principais
- **Purple**: `#8b5cf6` (Primary)
- **Pink**: `#ec4899` (Secondary)
- **Gradients**: Purple → Pink

### Componentes Mobile-First

#### Botões
```typescript
// Botão otimizado para mobile
className="mobile-button" // min-height: 44px, touch-friendly
```

#### Cards
```typescript
// Card responsivo
className="mobile-card" // Cantos arredondados, sombra suave
```

#### Inputs
```typescript
// Input mobile
className="mobile-input" // min-height: 44px, fontSize: 16px (previne zoom no iOS)
```

### Safe Areas
Todos os componentes suportam safe areas para dispositivos com notch:

```css
.pt-safe { padding-top: env(safe-area-inset-top); }
.pb-safe { padding-bottom: env(safe-area-inset-bottom); }
.pl-safe { padding-left: env(safe-area-inset-left); }
.pr-safe { padding-right: env(safe-area-inset-right); }
```

## 🔧 Funcionalidades Implementadas

### ✅ Upload de Arquivos
- Drag & drop otimizado para mobile
- Análise automática de metadados
- Progress bars animadas
- Suporte para múltiplos formatos

### ✅ Descoberta de Impressoras
- Scan automático da rede local
- Adição manual por IP
- Detecção específica de impressoras Canon
- Status de conexão em tempo real

### ✅ Galeria de Arquivos
- Grid/List view responsivo
- Filtros e busca
- Preview de arquivos
- Ações de impressão/exclusão

### ✅ Fila de Impressão
- Monitoramento de status
- Controles de impressão
- Estimativa de tempo
- Retry automático

### ✅ Estatísticas
- Dashboard com métricas
- Gráficos responsivos
- Análise detalhada

## 📱 Recursos Mobile

### Touch Gestures
- **Swipe**: Navegação entre tabs
- **Long Press**: Menu contextual
- **Pull to Refresh**: Atualizar lista de impressoras
- **Touch Target**: Mínimo 44px para todos os botões

### Performance
- **Lazy Loading**: Componentes carregados sob demanda
- **Debounced Search**: Busca otimizada
- **Virtual Scrolling**: Para listas grandes
- **Memory Management**: Cleanup automático

### Acessibilidade
- **Screen Reader**: Suporte completo
- **High Contrast**: Cores acessíveis
- **Keyboard Navigation**: Navegação por teclado
- **Focus Management**: Foco visível

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev

# Build para produção
npm run build

# Lint
npm run lint

# Build Ionic Android
ionic capacitor build android

# Run no device
ionic capacitor run android --live-reload --external
```

## 📋 Checklist de Implantação no Ionic

- [x] **Layout responsivo** - Design mobile-first implementado
- [x] **Safe areas** - Suporte para notch/cutouts
- [x] **Touch targets** - Botões com tamanho mínimo 44px
- [x] **Performance** - Otimizações para mobile
- [x] **Acessibilidade** - Suporte para screen readers
- [x] **PWA Ready** - Service worker e manifest
- [x] **Offline Support** - Cache de arquivos local
- [x] **TypeScript** - Tipagem completa
- [x] **Error Boundaries** - Tratamento de erros
- [x] **Loading States** - Feedbacks visuais

## 🚀 Deploy

### Android Release
```bash
# Build de produção
ionic capacitor build android --prod

# Gerar APK/AAB
cd android
./gradlew assembleRelease
```

### PWA Deploy
```bash
# Build estático
npm run build

# Deploy no Vercel/Netlify
# Os arquivos estão em `out/`
```

## 📞 Suporte

Este código está **100% pronto** para ser usado com Ionic Framework e Capacitor. Todas as otimizações móveis, responsividade e compatibilidade foram implementadas.

### Características Específicas para Ionic:

1. **Mobile-First**: Interface projetada primeiro para mobile
2. **Touch Optimized**: Todos os elementos são touch-friendly
3. **Safe Area Support**: Funciona em todos os dispositivos móveis
4. **Performance**: Otimizado para hardware móvel
5. **Offline**: Cache local para funcionamento offline
6. **PWA**: Pode ser instalado como app nativo

**O aplicativo está pronto para ser convertido em APK/IPA usando Ionic + Capacitor! 🎉**