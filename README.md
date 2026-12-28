# FindMyWorker Frontend

Aplicación web moderna para FindMyWorker - plataforma de conexión inteligente entre clientes y trabajadores de servicios con búsqueda semántica impulsada por IA.

## ✨ Características Principales

### 🤖 Búsqueda Inteligente con IA
- **Motor de búsqueda semántica** usando TF-IDF
- Consultas en **lenguaje natural** (ej: "necesito un plomero urgente para reparar fuga")
- Sistema híbrido: suma **similitud semántica, oficio, rating y proximidad**
- Ubicación **opcional** - funciona con o sin GPS (sin ella, la proximidad no suma)
- Traducción automática de profesiones (español/inglés)
- Keywords coincidentes destacados en resultados

### 🧰 Asistente para contratar
- Un agente de IA conversa: pregunta lo que falta, busca entre los trabajadores verificados, lee sus reseñas y propone hasta tres
- A quien pide alguien puntual, limpio, amable o de confianza le enseña la reseña en la que se basa, y le avisa si nadie lo cumple
- No contrata a nadie: la persona elige, revisa el borrador de la solicitud y la envía
- La conversación sigue donde quedó y se borra cuando se quiera

### 📚 Ayuda con fuentes
- Se pregunta con palabras corrientes y salen los textos más parecidos, copiados tal cual y con el enlace para comprobarlos
- Fuentes: la ayuda de FindMyWorker y el Estatuto del Consumidor (Ley 1480 de 2011)
- Si el backend tiene un modelo encendido, encima sale una respuesta redactada solo con esos textos, y cada frase enlaza al que cita
- Si las fuentes no lo contestan, la página lo dice

### 💬 Chat en Tiempo Real
- Conexión WebSocket persistente con reconexión automática
- Estado de conexión visible (online/offline)
- Sistema de salas por orden
- Notificaciones en tiempo real
- Indicador de estado activo solo en órdenes válidas
- «¿Qué acordamos?» lee el chat de una orden y separa lo acordado, lo propuesto y lo que falta por decidir. Cada dato lleva a su mensaje

### 📦 Gestión de Órdenes
- Creación y seguimiento de órdenes de servicio
- Estados: Pendiente → Aceptada → En Progreso → Completada
- Sistema de **pago en garantía** (escrow)
- Registro y aprobación de horas trabajadas
- Resumen de precios con desglose transparente

### ⭐ Sistema de Reviews
- Calificación por estrellas (1-5)
- Reviews con comentarios detallados
- Estadísticas de rating promedio
- Historial completo de valoraciones

### 🗺️ Mapas Interactivos
- Visualización de trabajadores en mapa (Leaflet)
- Selector de ubicación con GPS o click en mapa
- Radio de búsqueda ajustable (5-100 km)
- Marcadores personalizados por profesión

### 🔐 Autenticación & Roles
- Sistema JWT con tokens de acceso/refresco
- Roles: Admin, Cliente, Trabajador
- Rutas protegidas por permisos
- Timeout inteligente (30s) para backends lentos

### 🌍 Internacionalización
- Soporte multi-idioma (Español/Inglés)
- Detección automática de idioma
- 70+ claves de traducción
- Cambio de idioma en tiempo real

## 🛠️ Stack Tecnológico

### Core
- **React 19.2.0** - Framework de UI moderno
- **Vite 7.2.4** - Build tool ultrarrápido
- **React Router 7.9.6** - Enrutamiento con rutas protegidas
- **Axios 1.13.2** - Cliente HTTP con interceptores

### UI/UX
- **Tailwind CSS 4.1.17** - Estilos utility-first
- **Lucide React** - Iconos SVG optimizados
- **Leaflet 1.9.4 + React Leaflet 5.0.0** - Mapas interactivos
- **React i18next 16.4.0** - Internacionalización

### Estado & Comunicación
- **Context API** - Estado global (Auth, Chat)
- **WebSocket** - Comunicación en tiempo real
- **Custom Hooks** - Lógica reutilizable

## 📋 Requisitos previos

- Node.js >= 18.0.0
- npm o yarn
- Backend de FindMyWorker corriendo

## ⚙️ Instalación

1. **Clonar el repositorio**
   ```bash
   git clone <url-del-repositorio>
   cd FindMyWorkerFrontend
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   
   Crea un archivo `.env` basado en `.env.example`:
   ```bash
   cp .env.example .env
   ```
   
   Edita el archivo `.env` con tus configuraciones:
   ```env
   # Host puro del backend (sin /api ni slash final).
   # El frontend deriva la URL REST (`${base}/api/`) y la URL del WebSocket
   # (`ws(s)://host`) automáticamente.
   VITE_API_BASE_URL=http://localhost:8000

   # Opcional — sólo si el WS vive en otro host/proxy.
   # VITE_WS_URL=ws://localhost:8000
   ```

4. **Iniciar el servidor de desarrollo**
   ```bash
   npm run dev
   ```

   La aplicación estará disponible en `http://localhost:5173`

## 📦 Scripts Disponibles

```bash
npm run dev       # Servidor de desarrollo (localhost:5173)
npm run build     # Build para producción
npm run preview   # Preview de build de producción
npm run lint      # Linter (ESLint)
npm test          # Pruebas con el corredor de Node (22.15 o posterior)
```

**CI:** cada pull request y cada push a `master` pasan `npm ci`, `npm run lint`, `npm test` y `npm run build` en GitHub Actions, con Node 24 ([`frontend-checks.yml`](.github/workflows/frontend-checks.yml)).

## 📁 Estructura del Proyecto

```
src/
├── api/                          # Servicios de API
│   ├── agent.js                 # API del asistente para contratar
│   ├── agreements.js            # API de «¿qué acordamos?»
│   ├── axios.js                 # Instancia configurada de Axios
│   ├── knowledge.js             # API de la ayuda con fuentes
│   ├── orders.js                # API de órdenes
│   ├── reviews.js               # API de reviews
│   ├── workers.js               # API de trabajadores
│   └── recommendations.js       # API de búsqueda con IA
├── components/
│   ├── assistant/
│   │   ├── Conversation.jsx     # Los mensajes y la espera
│   │   ├── MessageForm.jsx      # El campo de escribir, fijo abajo
│   │   └── Proposal.jsx         # Los trabajadores propuestos y el borrador
│   ├── help/
│   │   ├── Passage.jsx          # Un texto de las fuentes, con su enlace
│   │   └── WrittenAnswer.jsx    # Respuesta de un modelo, con citas a esos textos
│   ├── chat/                    # Sistema de chat WebSocket
│   │   ├── Agreements.jsx       # «¿Qué acordamos?», encima de la conversación
│   │   ├── ChatRoom.jsx
│   │   ├── MessageList.jsx
│   │   ├── FloatingChat.jsx
│   │   └── ConnectionStatus.jsx
│   ├── common/
│   │   └── LanguageSwitcher.jsx # Selector de idioma
│   ├── dashboard/
│   │   ├── ClientHome.jsx
│   │   ├── WorkerHome.jsx
│   │   ├── WorkerCard.jsx
│   │   └── WorkerMap.jsx
│   ├── recommendations/         # Búsqueda semántica IA
│   │   ├── SearchBar.jsx       # Barra con mapa + filtros
│   │   ├── WorkerRecommendationCard.jsx
│   │   └── WorkerRecommendationList.jsx
│   ├── modals/
│   │   ├── HiringModal.jsx
│   │   ├── ReviewModal.jsx
│   │   └── ConfirmModal.jsx
│   ├── orders/
│   │   ├── RegisterHoursModal.jsx
│   │   ├── ApproveHoursTable.jsx
│   │   └── PriceSummaryCard.jsx
│   └── reviews/
│       ├── ReviewCard.jsx
│       ├── StarRating.jsx
│       └── ReviewSummary.jsx
├── config/
│   └── constants.js             # Configuración centralizada
├── context/
│   ├── AuthContext.jsx          # Contexto de autenticación y su hook
│   ├── AuthProvider.jsx         # Estado de autenticación
│   ├── ChatContext.jsx          # Contexto de chat y su hook
│   └── ChatProvider.jsx         # Chat abierto y mensajes sin leer
├── hooks/
│   ├── useAgent.js                 # Hook de la conversación con el asistente
│   ├── useAgreements.js            # Hook de «¿qué acordamos?»
│   ├── useKnowledge.js             # Hook de la ayuda con fuentes
│   ├── useRecommendationSearch.js  # Hook de búsqueda IA
│   ├── useWebSocketChat.js
│   ├── useWorkerReviews.js
│   └── useWorkHours.js
├── i18n/
│   ├── index.js
│   └── locales/
│       ├── es.json              # Español (70+ claves)
│       └── en.json              # Inglés
├── pages/
│   ├── Assistant.jsx            # Asistente para contratar (/assistant)
│   ├── Login.jsx
│   ├── Register.jsx
│   ├── Dashboard.jsx
│   ├── Help.jsx                 # Ayuda con fuentes (/help)
│   ├── OrderDetail.jsx
│   ├── SearchWorkers.jsx        # Página de búsqueda IA
│   ├── admin/
│   │   ├── AdminDashboard.jsx
│   │   ├── AIGatewayPage.jsx    # Panel de la pasarela de modelos (/admin/ai-gateway)
│   │   ├── AITracesPage.jsx     # Las últimas respuestas de la IA (/admin/ai-traces)
│   │   └── AITracePage.jsx      # Una respuesta paso a paso (/admin/ai-traces/:id)
│   └── worker/
│       └── EditProfile.jsx
└── utils/
    ├── agentConversation.js     # Qué conversación con el asistente se puede seguir
    ├── agreementTexts.js        # Cómo se escribe cada dato acordado en un chat
    ├── aiGatewayHelpers.js      # Cuentas del panel de la pasarela
    ├── aiTracesHelpers.js       # Cuentas y textos de las trazas de la IA
    ├── dateFormatters.js
    ├── keepAtEnd.js             # Deja la lista del chat en lo último cuando encoge
    ├── mapIcons.js
    ├── requestFailure.js        # Motivo de un fallo de red, para elegir el aviso
    ├── reviewHelpers.js
    └── websocket.js
```

## 🔑 Funcionalidades Detalladas

### 🔍 Búsqueda Semántica con IA

**Endpoint:** `POST /api/users/workers/recommend/`

**Características:**
- Motor TF-IDF (Term Frequency-Inverse Document Frequency)
- Búsqueda en lenguaje natural sin necesidad de palabras clave exactas
- Ubicación **opcional**: funciona con o sin GPS
- Keywords coincidentes mostrados en cada tarjeta
- Sin porcentajes ni badges técnicos - UX limpia y natural

**Estrategia:** la web pide siempre `hybrid`, con ubicación o sin ella.
- Si la consulta nombra un oficio: 40% TF-IDF + 30% oficio + 20% rating + 10% proximidad
- Si no lo nombra: 50% TF-IDF + 30% rating + 20% proximidad
- Sin ubicación, la proximidad suma 0

**Ejemplo de uso:**
```javascript
// Búsqueda sin ubicación
{
  "query": "electricista para instalar lámparas",
  "language": "es",
  "strategy": "hybrid",
  "top_n": 10
}

// Búsqueda con ubicación
{
  "query": "plomero urgente",
  "language": "es",
  "strategy": "hybrid",
  "latitude": 11.2403,
  "longitude": -74.2110,
  "max_distance_km": 20,
  "top_n": 5
}
```

**Estado del backend:**
- 🟢 Modelo entrenado → Banner azul + búsqueda habilitada
- 🟡 Modelo entrenando → Banner ámbar + polling cada 30s
- 🟠 Backend no disponible → Banner naranja + polling detenido

### 🧰 Asistente para contratar

**Página:** `/assistant`, solo para clientes. Se llega desde el inicio del cliente, que la ofrece si el backend tiene el asistente encendido (`GET /api/agent/`).

**Endpoints:** `POST /api/agent/conversations/` empieza una conversación, `GET` y `DELETE` en `/api/agent/conversations/{id}/` la leen y la borran, y `POST /api/agent/conversations/{id}/messages/` manda un mensaje y espera la respuesta.

- No crea órdenes: «Contratar» abre el formulario de siempre con el borrador del asistente, y la orden sale por `POST /api/orders/`
- La conversación la guarda el backend, y el navegador solo su id, por cuenta (`utils/agentConversation.js`). No se le pide «la última» al backend porque la cuenta de cliente de la demo la comparten todos los visitantes
- Al abrir la página se sigue la que quedó, también si se cerró mientras contestaba
- Si se corta la red no se sabe si el mensaje llegó: `hooks/useAgent.js` se lo pregunta al backend, y el texto solo vuelve al campo si no llegó
- Sin modelo contesta una búsqueda por palabras, y la página lo dice
- `quality`, `meets` y `review` dicen qué se pidió, si cada opción lo cumple y con qué reseña; `notice`, que nadie cumple lo que se pidió. Un backend anterior no los manda, y entonces no sale nada de eso
- Contrato completo: `docs/AGENT_API.md`, en el repositorio del backend

### 📚 Ayuda con fuentes

**Página:** `/help`, con sesión y cualquier rol. Se llega desde el menú de la cuenta, el inicio del cliente y el detalle de una orden.

**Endpoints:** `POST /api/knowledge/` busca los textos y `POST /api/knowledge/answer/` redacta la respuesta. `GET /api/knowledge/answer/` dice si hay un modelo que la redacte.

- Primero salen los textos y después la respuesta. Si el modelo falla o se queda sin cupo, los textos siguen ahí; si está apagado, no se pide nada
- Con el modelo encendido, la página avisa antes de escribir de que la pregunta pasa por una IA, sin teléfonos ni direcciones
- La pregunta va en el cuerpo de la petición y no en la dirección, para que no quede en el historial del navegador ni en los registros de acceso
- Cada texto lleva su título, el enlace a la fuente y el día en que se copió. El primero y los que cita la respuesta salen enteros; los demás, recogidos si son largos
- Las fuentes están en español. En inglés la página lo avisa, y los textos van marcados como español para los lectores de pantalla
- Las preguntas de ejemplo están en `pages/Help.jsx`: antes de cambiar una, comprueba que el backend la contesta
- Cómo se eligen los textos y con qué se midió: `docs/KNOWLEDGE_RAG.md`, en el repositorio del backend

### 💬 Sistema de Chat

**Tecnología:** WebSocket con reconexión automática

**Estados:**
- 🟢 Conectado (verde)
- 🟡 Conectando (amarillo)
- 🔴 Desconectado (rojo)

**Funcionalidades:**
- Salas privadas por orden
- Mensajes en tiempo real
- Persistencia de mensajes
- Auto-scroll a último mensaje
- Solo activo en órdenes válidas (ACCEPTED, IN_ESCROW)

### 🤝 ¿Qué acordamos?

**Dónde:** en el chat de una orden, para su cliente y su trabajador. El botón sale si hay mensajes y el backend tiene la ruta.

**Endpoints:** `GET /api/orders/{id}/agreements/` dice si leerá un modelo de IA, sin gastar cuota. `POST`, en la misma ruta, lee el chat.

- El `POST` solo sale cuando la persona lo pide, y el backend admite 5 por minuto. Si va a leer un modelo, antes se avisa de que el texto sale hacia un servicio de IA con los datos personales que se reconocen tapados
- Lo acordado, lo propuesto (y quién lo propuso), lo que no quedó claro y lo que queda por decidir van en grupos con su título: no hay que distinguirlos por el color
- Pulsar un dato lleva a su mensaje, lo señala y le da el foco. Si es de una página anterior, la carga
- La lectura puede equivocarse, y la pantalla lo dice siempre. Qué acierta y en qué falla: `docs/CHAT_AGREEMENTS.md`, en el repositorio del backend
- La conversación sigue montada debajo: al volver, están el sitio de la lista y lo que se estaba escribiendo

### 📦 Gestión de Órdenes

**Flujo de estados:**
```
PENDING → ACCEPTED → IN_ESCROW → COMPLETED
       ↘ CANCELLED  (desde PENDING o ACCEPTED, cliente o trabajador)
```

**Features:**
- Registro de horas trabajadas por día
- Aprobación de horas por el cliente
- Cálculo automático de precio total
- Sistema de pago en garantía
- Resumen detallado con desglose

### ⭐ Sistema de Reviews

**Validación:**
- Solo clientes pueden dejar reviews
- Una review por orden completada
- Calificación 1-5 estrellas requerida
- Comentario opcional

**Visualización:**
- Rating promedio en perfil del trabajador
- Lista completa de reviews
- Estadísticas de distribución
- Orden cronológico (más recientes primero)

## 🌍 Configuración i18n

**Idiomas soportados:**
- 🇪🇸 Español (es)
- 🇬🇧 Inglés (en)

**Características:**
- Detección automática del navegador
- Cambio en tiempo real sin recargar
- 70+ claves de traducción
- Profesiones traducidas automáticamente
- Parámetro `language` enviado al backend

**Agregar nuevas traducciones:**
```json
// src/i18n/locales/es.json
{
  "common": {
    "newKey": "Nuevo texto"
  }
}

// Usar en componente
const { t } = useTranslation();
<p>{t('common.newKey')}</p>
```

## 🔐 Seguridad & Performance

### Autenticación
- Tokens JWT (access + refresh)
- Interceptores de Axios para tokens automáticos
- Logout automático en 401
- Entrar con otra cuenta cierra la sesión anterior y revoca su refresh token
- Timeout de 30s para backends lentos
- Validación de token expirado antes de requests

### Protección de Rutas
```javascript
// Solo clientes
<Route path="/search-workers" element={
  <ProtectedRoute allowedRoles={['CLIENT']}>
    <SearchWorkers />
  </ProtectedRoute>
} />

// Solo trabajadores
<Route path="/worker/edit-profile" element={
  <ProtectedRoute allowedRoles={['WORKER']}>
    <EditProfile />
  </ProtectedRoute>
} />
```

### Performance
- Code splitting por ruta
- Lazy loading de componentes pesados
- Debounce en búsquedas (300ms)
- Caché de imágenes del navegador
- Polling inteligente (se detiene en errores)

### Best Practices
- Clean Code sin comentarios obvios
- JSDoc solo en funciones públicas
- Variables auto-explicativas
- Validación client-side + server-side
- Manejo de errores con mensajes claros

## 🎨 Diseño & UX

### Sistema de Colores
```css
--primary: #C04A3E      /* Coral */
--secondary: #E37B5B    /* Naranja claro */
--neutral-dark: #4A3B32 /* Marrón oscuro */
--neutral-light: #EFE6DD /* Beige */
```

### Responsive Breakpoints
- Mobile: < 768px
- Tablet: 768px - 1023px
- Desktop: ≥ 1024px

### Componentes Reutilizables
- `LanguageSwitcher` - Selector de idioma con banderas
- `ProtectedRoute` - HOC para rutas protegidas
- `LocationPicker` - Mapa + GPS + selector manual
- `StarRating` - Rating de 1-5 estrellas
- `ConnectionStatus` - Indicador de estado WebSocket

## 🐛 Debugging & Logs

### Logs del Navegador
```javascript
// Autenticación
"Token expirado, cerrando sesión..."
"Error de autenticación: AxiosError"

// Chat WebSocket
"WebSocket conectado"
"WebSocket desconectado, intentando reconectar..."

// Búsqueda IA
"Error en búsqueda de recomendaciones: AxiosError"
"Error al verificar salud del modelo: AxiosError"
```

### DevTools Tips
1. **Network Tab**: Ver requests/responses del backend
2. **Console**: Logs detallados de errores
3. **React DevTools**: Inspeccionar estado de contextos
4. **Sources**: Breakpoints en código

##  API Backend Requerida

### Endpoints Esenciales

**Autenticación:**
- `POST /auth/login/` - Login con email/password
- `POST /auth/register/` - Registro de usuario
- `GET /users/me/` - Datos del usuario actual

**Búsqueda IA:**
- `POST /users/workers/recommend/` - Búsqueda semántica
- `GET /users/workers/recommendation-health/` - Estado del modelo

**Órdenes:**
- `GET /orders/` - Listar órdenes
- `POST /orders/` - Crear orden
- `GET /orders/{id}/` - Detalle de orden
- `PATCH /orders/{id}/` - Actualizar estado

**Chat:**
- WebSocket `/ws/chat/{order_id}/` - Conexión de chat
- `GET` y `POST /orders/{id}/agreements/` - Qué se acordó en el chat

**Reviews:**
- `GET /orders/reviews/` - Listar reviews
- `POST /orders/reviews/` - Crear review

## 🤝 Contribución

### Workflow
1. Fork del proyecto
2. Crear rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -m 'feat: agregar nueva funcionalidad'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abrir Pull Request

### Convenciones de Código
- **Nombres**: camelCase para variables, PascalCase para componentes
- **Imports**: ordenar por terceros → locales → estilos
- **Comentarios**: solo JSDoc en funciones públicas
- **Traducciones**: todas las cadenas en i18n, nada hardcodeado

### Commits Semánticos
```
feat: nueva funcionalidad
fix: corrección de bug
refactor: refactorización sin cambio funcional
docs: cambios en documentación
style: cambios de formato (no código)
test: agregar o modificar tests
chore: tareas de mantenimiento
```

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👥 Autor

- Anuarth Rincón
