# CIF Adagio

Sistema de gestión para la escuela de ballet **CIF Adagio**: estudiantes,
pagos y becas, calendario de clases, portal de representantes, portal de
maestros y clases de prueba.

Este proyecto es **completamente independiente** del resto del repositorio
(no comparte código, diseño ni base de datos con ningún otro sitio que viva
aquí) — vive en su propia carpeta (`cif-adagio/`) para poder desplegarse por
separado, con su propio dominio.

Construido con **Vite + React + Tailwind CSS v4 + Supabase**.

## Qué incluye

- **Landing** con selector de rol (Administración / Representante / Maestro),
  reserva pública de clase de prueba (`/prueba`) y venta de entradas para
  presentaciones (`/entradas`, debajo de las fotos de "Vida en el estudio").
- **Administración** (`/admin`, protegida por PIN — se crea la primera vez
  que alguien entra): Inicio (estudiantes activos, con beca, y pendientes
  del mes — ordenados por grupo y luego alfabéticamente, mostrando todos
  los meses que debe cada quien si son varios y, si abonó solo una parte
  de algún mes, cuánto le falta todavía — un abono parcial nunca se marca
  como mes pagado; esto ya excluye a cualquier **cuenta de pruebas**, ver
  más abajo), estudiantes (alta/edición/
  baja — incluye cambiar de grupo, becas, marcar exento de cuotas de
  participación o darle una rebaja, exportación a Excel, también
  ordenados por grupo; en cualquier grupo con precio por clase
  configurado (Ajustes → Grupos y precios), elegir **modalidad de
  facturación "por clase"** en vez de mensual — ese estudiante deja de
  contar como moroso de la mensualidad; marcar una ficha como **cuenta de pruebas** —
  para poder probar la app de punta a punta, incluyendo inscribirse,
  pagar y asistir, sin que ese estudiante, sus pagos, sus entradas ni su
  asistencia cuenten en ningún número real de Inicio o Estadísticas; el
  resto sigue funcionando normal, incluido su acceso al portal de
  representantes), pagos (con **buscador** por nombre del estudiante,
  concepto o referencia — busca en todo el historial sin importar el mes
  elegido, para encontrar un pago puntual sin tener que ir cambiando de
  mes en mes; mensualidad, clases sueltas, **inscripción**
  — anual, no se puede registrar dos veces para el mismo estudiante en el
  mismo año: si ya tiene una, el formulario avisa y bloquea el guardado,
  tanto desde administración como desde el portal de representantes —,
  extras, **exoneración de un mes puntual** — para ayudas económicas, sin
  registrar cobro — con foto y grupo del estudiante visibles en cada fila;
  confirmación de pagos reportados por representantes; recibos imprimibles;
  **corregir un pago ya registrado** — mes, monto, fecha o referencia, por
  si un representante se equivocó al reportarlo (ej. pagó octubre pero
  quedó registrado como septiembre) — sin tener que borrarlo y crear uno
  nuevo;
  **recargo por mora del reglamento** — $5 automáticos sobre la mensualidad
  de cualquier mes que quede vencido (ya pasó por completo, sin pagarse) —
  el mes en curso nunca lo carga, aunque ya hayan pasado los primeros 5 días
  que pide el reglamento; y si se pagó por completo con fecha dentro del
  mismo mes, ese mes nunca carga el recargo, sin importar cuándo se
  confirme después. Se refleja en pendientes, recordatorios, estado de
  cuenta y en el monto que se pre-llena al registrar el pago —),
  **cuotas de participación** — cobros aparte de la mensualidad (ej. para
  una presentación), configurables en Ajustes como una lista de cuotas con
  su propio monto (por defecto 2 de $35 y una última de $30); desde la
  ficha de cada estudiante se puede marcar como exento o darle una rebaja
  en dólares sobre el total. Al registrar un pago de este tipo, el selector
  de cuota arranca en la que realmente falta (según lo ya pagado) y muestra
  el total, lo pagado y lo pendiente — se refleja también en el estado de
  cuenta del estudiante,
  **clases de prueba** (ordenadas por fecha y agrupadas visualmente por día;
  se puede filtrar por una fecha puntual para ver solo esas solicitudes y
  contactarlas más fácil; el día pasa a "Realizada" solo al llegar la fecha,
  sin marcarlo a mano; se puede indicar si la persona vino o no vino,
  reprogramar fecha y horario, y contactar por WhatsApp),
  calendario, avisos, recordatorios de pago por
  WhatsApp/correo (ya no avisan de meses exonerados), **presentaciones**
  (crear funciones, mapa de butacas del teatro con precio por asiento — $12
  los asientos centrales 8 a 14 de cada fila, $10 el resto —, ver y confirmar las entradas
  vendidas de cada función con su comprador y asiento — con **buscador** de
  entradas por nombre, teléfono, correo o referencia en TODAS las
  funciones a la vez (incluidas las que quedaron sin función asignada),
  mostrando a cuál pertenece cada resultado, con un botón para
  **descargar el PDF de cualquier entrada** desde administración (por si
  alguien no guardó la suya), uno para **contactar por WhatsApp** a quien
  compró (con un mensaje ya armado, para cuando se note algo irregular con
  el pago), una ⭐ junto al nombre de quien compró y es representante de la
  escuela (ya sea porque compró desde su portal, o porque su teléfono
  coincide con el de un representante registrado, aunque haya comprado
  desde la página pública), y, si configuraste el envío automático por
  correo (ver "Enviar las entradas por correo al confirmar el pago" más
  abajo), un botón **"Enviar por correo"** para reenviarlo manualmente
  cuando haga falta —, **cambiar de función una entrada ya comprada**
  (para cuando alguien pide otra fecha: se elige la función nueva y se
  vuelven a elegir los asientos ahí, ya que los libres no tienen por qué
  coincidir con los de la función original — se mantiene el mismo
  comprador y estado de pago, el precio se ajusta según la sección del
  asiento nuevo, y se desmarca como escaneada si lo estaba), **entradas
  de cortesía** para invitados que no
  pagan (botón "Cortesía" junto a la función elegida: se elige el asiento
  en el mismo mapa de butacas, queda a $0 y confirmada de una vez, con su
  propia insignia, y se puede descargar o enviar por correo igual que
  cualquier otra; una entrada ya creada también se puede convertir en
  cortesía desde su menú con "Marcar como cortesía", sin tener que
  borrarla y rehacerla), y **escanear el QR
  de cada entrada** desde la cámara del celular o buscarla manualmente para
  verificarla en la puerta el día de la función; **al eliminar una función
  se eliminan también sus entradas vendidas** — así dejan de aparecer en
  "Mis entradas" y en el portal de representantes, con un aviso que dice
  cuántas se van a borrar antes de confirmar; si quedaron entradas sueltas
  de funciones que ya se habían borrado antes de este cambio (ej. de
  pruebas), sale un aviso aparte arriba para limpiarlas con un clic),
  **estadísticas** — lo cobrado por tipo (mensualidades, inscripciones,
  clases sueltas, cuotas de participación — aparte de extras —, y entradas
  vendidas), con un selector para ver un mes puntual o "Todos los meses";
  **diferencial cambiario** — de lo cobrado en bolívares (Pago Móvil o
  transferencia), cuánto es a tasa BCV (como quedó registrado) contra
  cuánto daría realmente si se convierte a dólares a tasa Binance, y la
  diferencia entre ambos, sumada para el período elegido (usa la tasa
  Binance que estuviera vigente el día de cada pago, no siempre la de
  hoy) — aclarado como un estimado, ya que no todo lo cobrado en
  bolívares se convierte necesariamente a dólares; justo debajo, un
  apartado de **cambios registrados** para anotar cada cambio real de
  bolívares por dólares que se hace (no todo lo que se cobra, ni todos los
  días), con la fecha, cuántos bolívares se cambiaron y cuántos dólares
  dieron realmente (agregar/editar/eliminar), mostrando la tasa implícita
  de cada cambio y, para el período elegido, el total en bolívares, el
  total en dólares recibidos y la diferencia real contra lo que esos
  bolívares hubieran valido a tasa BCV ese día; un apartado de **gastos de
  la escuela** (agregar/editar/eliminar, con
  concepto, monto, fecha y notas) con su propio total para el mismo
  período elegido; un resultado — recaudado menos gastos — que se pone en
  rojo si da negativo; y, siempre fijo abajo sin importar el período
  elegido arriba, lo recaudado, los gastos y el neto **en general** (todo
  el historial) —, y ajustes (**dos tasas de cambio** — oficial BCV y
  Binance/paralela, con un aviso de cuánto es el diferencial entre ambas
  hoy y una calculadora rápida para convertir un monto en bolívares a las
  dos — que además se pueden dejar **actualizando solas cada día**
  (opcional, ver "Actualización automática de la tasa" más abajo) sin dejar
  de poder corregirlas a mano cuando haga falta, cuota de inscripción, **cuotas de participación** (agregar/editar/
  eliminar, con valores sugeridos de 2 cuotas de $35 y una de $30 mientras
  no se configuren las propias), PIN de maestros, un **PIN de dueña**
  opcional — aparte y distinto al de administración normal — que, en cuanto
  se configura, deja Estadísticas y un nuevo apartado de **Finanzas
  personales** (ingresos y gastos propios, nada que ver con la contabilidad
  de la escuela) visibles solo para quien entre con ese PIN; con el PIN de
  administración de siempre (el que usa el equipo) esas dos secciones dejan
  de aparecer; ese mismo PIN de dueña es también el único que puede
  **eliminar un estudiante o un pago** — con el PIN de administración
  normal se puede seguir agregando, editando, confirmando y corrigiendo,
  pero el botón "Eliminar" no aparece, **corregir de una vez todos
  los teléfonos guardados al formato +58 de Venezuela** (sin duplicar el
  código ni dejar el 0 inicial — los números nuevos ya se guardan
  corregidos), **cuentas de Pago Móvil**
  — pueden ser varias, cada una asignada a los grupos que le correspondan,
  ej. una cuenta para los grupos de sábado y otra para el resto — datos
  bancarios de los demás métodos de pago, **equipo multidisciplinario** —
  agregar especialistas externos (fisioterapia, psicología, nutrición,
  etc.) con su tarifa preferencial y WhatsApp, visibles luego en el portal
  de representantes —, **grupos y precios** — agregar/editar/eliminar
  grupos, y **horario semanal** — agregar/quitar las clases de cada grupo).
- **Portal de representantes** (`/representante`, acceso con un código que
  genera la app o autorregistro): estado de cuenta (con aviso unos días
  antes de que venza la mensualidad, y el detalle de cuánto se debe por
  mes — incluyendo el recargo de $5 si ya venció, para que nunca sea
  sorpresa), registro de pagos (con
  los datos de pago — incluyendo Pago Móvil según el grupo — visibles y
  copiables al reportar), calendario del grupo, avisos, reglamento, pueden
  actualizar la planilla de registro de su estudiante si hay algún error o
  cambio (queda marcada para revisión de administración), registrar a otro
  hijo/familiar directamente desde ahí (queda vinculado automáticamente) y
  cambiar entre ellos sin cerrar sesión — botón discreto junto a la
  campanita de notificaciones, pensado para no confundir a quien no lo
  necesite —,
  registrar en un solo paso el pago de todos los familiares vinculados
  (cada quien queda guardado como una transacción independiente para
  administración; si pagan a cuentas de Pago Móvil distintas, se piden
  comprobantes por separado, uno por cuenta), y cambiar su
  código de acceso por uno propio (administración siempre puede ver el
  código actual desde la ficha del estudiante), **comprar entradas para
  presentaciones** eligiendo su asiento en el mapa del teatro, con sus
  datos pre-llenados y viendo ahí mismo las entradas ya compradas ("Mis
  entradas"), y ver el **equipo multidisciplinario** (fisioterapia,
  psicología, nutrición, etc.) con tarifa preferencial para familias de la
  escuela, con botón de WhatsApp para contactar a cada especialista
  directamente — visible solo dentro del portal, de forma privada.
- **Compra pública de entradas** (`/entradas`, sin necesidad de iniciar
  sesión): elegir función, elegir asiento en un mapa del teatro con butacas
  con forma de asiento (no cuadros) — azul vibrante para Lateral, rojo
  navideño para Centro, gris para ocupado —, pasillos bien marcados entre
  los tres bloques, leyenda con precio por tipo y un escenario curvo arriba;
  se ve completo sin tener que deslizar a los lados (se ajusta solo al
  ancho de la pantalla) y mantiene nuestra numeración y distribución de
  filas/asientos; reportar el pago con foto de comprobante
  (igual que cualquier otro pago de la app) y recibir al instante un
  **código QR por cada asiento** con la fila y el número — administración lo
  confirma después. Si se compra más de un asiento en la misma compra, antes
  de las entradas sale un **recibo con todos los asientos juntos** (comprador,
  método, referencia y total); cada entrada individual lleva el diseño de
  "El Cascanueces" con su código QR. El botón **"Descargar PDF"** genera el
  archivo directo en el dispositivo (ya no depende del diálogo de impresión
  del navegador, que en varios celulares no dejaba descargar nada y en
  computadora a veces sacaba páginas en blanco) — funciona igual en
  cualquier dispositivo, tanto en la compra pública como en "Mis entradas"
  y el portal de representantes. A quien compra sin haber iniciado sesión
  le sale además un aviso grande pidiéndole que tome una captura de
  pantalla de sus entradas (o descargue el PDF) apenas termina de comprar,
  como respaldo por si hay algún error — ya que, al no tener cuenta, esa es
  su única forma segura de guardarlas.
- **Portal de maestros** (`/maestro`, nombre + PIN compartido): clases de
  prueba próximas y recientes (con quién vino o no vino y su WhatsApp),
  asistencia, notas del día y tareas por grupo.
- Instalable en el celular como app (PWA) — "Agregar a pantalla de inicio".
- **Notificaciones push** (opcional, ver más abajo): administración recibe
  un aviso al llegar una clase de prueba o un pago por confirmar;
  representantes reciben un aviso cuando se publica un anuncio nuevo.

## Puesta en marcha

```bash
cd cif-adagio
npm install
cp .env.example .env      # y rellena los valores (ver abajo)
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173).

Sin las credenciales de Supabase configuradas, la app carga igual (para ver
el diseño) pero no puede guardar ni leer nada — verás un aviso rojo en la
parte superior recordándotelo.

## Configurar Supabase (checklist)

Supabase es una base de datos Postgres en la nube con un plan gratuito que,
a diferencia de algunos otros servicios, normalmente **no pide tarjeta de
crédito** para crear cuenta ni proyecto.

1. Crea una cuenta gratuita en [supabase.com](https://supabase.com) (puedes
   entrar directo con tu cuenta de GitHub o de Google).
2. **New project** → elige un nombre (ej. `cif-adagio`), una contraseña para
   la base de datos (guárdala, no la necesitas para la app pero sí si algún
   día entras directo a Postgres) y la región más cercana → **Create new
   project**. Tarda 1-2 minutos en aprovisionarse.
3. Una vez adentro, ve a **SQL Editor** (ícono en el menú lateral) → **New
   query** → pega todo el contenido de [`supabase/schema.sql`](./supabase/schema.sql)
   de este proyecto → **Run**. Esto crea la tabla donde vive todo (estudiantes,
   pagos, etc.) y las políticas de acceso — léelas, el archivo explica por
   qué son abiertas (la app no usa cuentas reales, solo PIN/código, igual
   que la versión original).
4. Ve a **Project Settings** (ícono de engranaje) → **API**. Copia dos
   valores:
   - **Project URL** → pégalo en `.env` como `VITE_SUPABASE_URL`
   - **anon public** (dentro de "Project API keys") → pégalo como
     `VITE_SUPABASE_ANON_KEY`
5. Vuelve a `npm run dev` — ya debería desaparecer el aviso rojo y poder
   guardar datos.

## Desplegar en Netlify o Vercel

Como este proyecto vive en una subcarpeta del repositorio (`cif-adagio/`),
al conectar el repo en Netlify/Vercel indica ese **directorio raíz /
"Root Directory"**:

- **Root Directory**: `cif-adagio`
- **Build command**: `npm run build`
- **Publish/Output directory**: `dist`

Y agrega las mismas variables de entorno de `.env` en la configuración del
proyecto (Netlify: *Site settings → Environment variables*; Vercel:
*Settings → Environment Variables*).

Cuando quede desplegado, corre el script de `supabase/schema.sql` (paso 3
arriba) si no lo has hecho — sin eso, la app en producción no podrá leer ni
guardar nada aunque las variables estén bien puestas.

## Instalar como app en el celular

Con el sitio ya desplegado (HTTPS), desde el navegador del celular:
**Safari (iOS)** → compartir → "Agregar a pantalla de inicio". **Chrome
(Android)** → menú → "Instalar app" / "Agregar a pantalla de inicio". Usa el
ícono y nombre configurados en `public/manifest.webmanifest`.

## Notificaciones push (opcional)

Esto hace que el celular (o la computadora) de administración/representantes/
maestros reciba una notificación real, incluso con el navegador cerrado —
como cualquier app instalada. No es obligatorio para que el resto de la app
funcione; sin configurarlo, simplemente no aparece la campanita 🔔 en el
encabezado.

**En iPhone (Safari/iOS) solo funciona si la persona instaló el sitio como
app** (compartir → "Agregar a pantalla de inicio") — es una limitación de
Apple, no de esta app. En Android/Chrome funciona directo desde el navegador.

1. Las claves VAPID (necesarias para cualquier notificación push web) **no**
   son las de Supabase — son propias de este proyecto. Ya se generó un par;
   la clave pública queda documentada aquí porque es segura de compartir,
   pero la **clave privada nunca se sube a git** — te la pasé directo en la
   conversación donde se configuró esto (búscala ahí, o pídele a Claude que
   te la recuerde en esa misma conversación).

   - **Clave pública** (va en `.env` / Netlify como `VITE_VAPID_PUBLIC_KEY`):
     `BPafR-v3xMW0ODH8L5ascsGlVC69ueq423IpNhEhFVZi7pyPF4BoY1XK7ofXU7Kvp4iB1HMqrMgkZ_BAN0mD6es`
   - **Clave privada**: solo va como secreto de la función de Supabase (paso
     4) — nunca en el frontend ni en este repositorio.

   Si pierdes la clave privada, no pasa nada: genera un par nuevo (cualquier
   generador de claves VAPID sirve, o pide que se genere uno nuevo) y
   actualiza los dos lugares (`VITE_VAPID_PUBLIC_KEY` y el secreto de la
   función).

2. Agrega `VITE_VAPID_PUBLIC_KEY` con el valor de arriba en tu `.env` local y
   en las variables de entorno de Netlify (igual que hiciste con las de
   Supabase) → vuelve a desplegar.

3. En el panel de Supabase, ve a **Edge Functions** → **Deploy a new
   function** (o "Create a function") → nómbrala exactamente **`send-push`**
   → borra el contenido de ejemplo y pega todo el archivo
   [`supabase/functions/send-push/index.ts`](./supabase/functions/send-push/index.ts)
   de este proyecto → **Deploy**.

4. Dentro de esa misma función, busca **Secrets** (o **Manage secrets**) y
   agrega dos:
   - `VAPID_PUBLIC_KEY` → la clave pública de arriba
   - `VAPID_PRIVATE_KEY` → la clave privada de arriba

   (`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` ya existen solos en toda
   función de Supabase, no hay que agregarlos.)

5. Entra al sitio ya desplegado → toca la campanita 🔔 en Administración,
   Representantes o Maestros → acepta el permiso de notificaciones del
   navegador. Para probar: publica un aviso nuevo desde Administración
   (debería notificar a representantes) o agenda una clase de prueba desde
   `/prueba` (debería notificar a administración).

## Actualización automática de la tasa (opcional)

Sin esto, la tasa oficial BCV y la de Binance/paralela se actualizan a mano
desde Ajustes (como siempre). Configurando esto, se actualizan solas todos
los días — y se puede seguir corrigiendo a mano en cualquier momento, nunca
se pierde esa posibilidad.

Usa [DolarAPI](https://ve.dolarapi.com) (`ve.dolarapi.com`), un servicio
gratuito y comunitario, sin necesidad de clave — no es la API oficial del
BCV (el banco no tiene una pública), es la misma fuente que usan muchas
apps venezolanas para esto. Si alguna vez deja de responder o cambia de
formato, simplemente ese día no se actualiza nada solo — nunca borra ni
daña lo que ya estaba guardado.

1. En el panel de Supabase, ve a **Edge Functions** → **Deploy a new
   function** → nómbrala exactamente **`update-rate`** → borra el
   contenido de ejemplo y pega todo el archivo
   [`supabase/functions/update-rate/index.ts`](./supabase/functions/update-rate/index.ts)
   de este proyecto → **Deploy**. (No hay que agregar ningún secreto nuevo.)

2. En **Project Settings → API**, copia la **Project URL** y la **anon
   public key** de tu proyecto.

3. Abre [`supabase/schedule-update-rate.sql`](./supabase/schedule-update-rate.sql),
   reemplaza `<TU-PROJECT-REF>` y `<TU-ANON-KEY>` con esos datos, y corre
   todo el archivo en el **SQL Editor** de Supabase (una sola vez). Esto
   programa que la función de arriba se llame sola todos los días hábiles a
   media mañana, hora de Venezuela.

4. Para probar que funciona sin esperar al día siguiente: en **Edge
   Functions → update-rate**, usa el botón de **Invoke**/**Test** del panel
   de Supabase (sin nada en el body alcanza) y revisa en Ajustes que la
   tasa y su fecha se hayan actualizado.

## Enviar las entradas por correo al confirmar el pago (opcional)

Sin esto, quien compra entradas tiene que guardar una captura o descargar
el PDF por su cuenta — y a veces, mientras espera a que administración
confirme el pago, se le olvida. Configurando esto, en cuanto administración
toca "Confirmar pago" (si la compra tiene varios asientos, en cuanto se
confirma el último que faltaba), se manda automáticamente un correo con el
PDF de las entradas adjunto a quien compró — siempre que haya puesto su
correo al comprar (es opcional, no todos lo ponen). También queda
disponible un botón "Enviar por correo" en cada entrada para reenviarlo
manualmente cuando haga falta.

Usa [Resend](https://resend.com), un servicio de envío de correos con un
plan gratuito (3.000 correos al mes, 100 al día).

**Importante antes de empezar:** sin verificar un dominio propio en Resend,
el correo de prueba de Resend (`onboarding@resend.dev`) **solo entrega al
correo de tu propia cuenta de Resend** — nunca a compradores reales. Para
que de verdad les llegue a las personas que compran, hace falta:
1. Tener un dominio propio (ej. `cifadagio.com` — el `.netlify.app` gratis
   de Netlify no sirve para esto, porque no puedes agregar registros DNS
   ahí).
2. En Resend → **Domains** → agregar ese dominio y seguir sus instrucciones
   (agregar un par de registros DNS donde tengas el dominio — SPF y DKIM).
   Resend lo confirma solo, normalmente en minutos a un par de horas.

Si todavía no tienes un dominio propio, puedes dejar esto para más
adelante — las entradas se pueden seguir descargando en PDF o escribiendo
por WhatsApp mientras tanto, como ya funciona hoy.

Pasos para configurarlo:

1. Crea una cuenta gratis en [resend.com](https://resend.com) y, en **API
   Keys**, crea una clave nueva.
2. Verifica tu dominio propio (ver arriba) y, en Resend, anota el
   remitente que vas a usar, por ejemplo `CIF Adagio <entradas@tudominio.com>`.
3. En el panel de Supabase → **Edge Functions** → **Deploy a new
   function** → nómbrala exactamente **`send-ticket-email`** → pega todo
   el archivo
   [`supabase/functions/send-ticket-email/index.ts`](./supabase/functions/send-ticket-email/index.ts)
   de este proyecto → **Deploy**.
4. Dentro de esa función, en **Secrets**, agrega:
   - `RESEND_API_KEY` → la clave que creaste en el paso 1.
   - `RESEND_FROM` → el remitente del paso 2 (ej.
     `CIF Adagio <entradas@tudominio.com>`). Si lo dejas sin configurar,
     usa el remitente de pruebas de Resend (solo te llega a ti, ver arriba).
5. Prueba comprando una entrada con tu propio correo (o el de alguien de
   confianza) y confirmando el pago desde Presentaciones — debería
   llegarte el correo con el PDF adjunto.

## Estructura del proyecto

```
src/lib/constants.js       Catálogo del negocio: grupos, niveles, métodos de pago, reglamento
src/lib/business.js        Precios, prorrateo, reglas de beca/facturación
src/lib/tickets.js         Mapa de butacas del teatro, precio por fila, helpers de entradas
src/lib/ticketsPdf.js      Genera el PDF descargable de las entradas (jsPDF, corre en el navegador)
src/lib/format.js          Formateo de moneda/fecha, generación de códigos, enlaces de recordatorio
src/lib/supabase.js        Configuración de Supabase (lee variables de entorno)
src/lib/db.js              Hooks de datos en tiempo real (colecciones + settings + fotos)
src/lib/AppDataContext.jsx Contexto React que expone todos los datos a la app
src/lib/session.js         Sesiones ligeras (sessionStorage) para los 3 tipos de acceso
src/lib/push.js            Suscripción y envío de notificaciones push (opcional)
public/sw.js                Service worker que muestra las notificaciones push
src/components/            Piezas reutilizables: formularios, modales, calendario, avatar
src/screens/                Landing, flujo de clase de prueba, compra de entradas, y las 3 puertas de acceso
src/screens/admin/          Panel de administración (10 pestañas)
src/screens/rep/            Portal de representantes
src/screens/teacher/        Portal de maestros
supabase/schema.sql          Tabla + políticas de seguridad + tiempo real (léelo antes de correrlo)
supabase/functions/send-push         Función que envía las notificaciones push (despliegue manual, ver arriba)
```

## Notas

- Las fotos de estudiantes y los comprobantes de pago se guardan como
  imágenes comprimidas directamente en la base de datos (igual que en la
  versión original), no en un servicio de archivos aparte — sencillo y
  suficiente para el volumen de esta escuela. Si en el futuro se vuelve
  pesado, migrar a Supabase Storage es un cambio localizado en `src/lib/db.js`.
- El PIN de administración, el PIN de maestros, el PIN de dueña y los
  códigos de acceso de representantes se guardan tal cual (sin cifrar),
  igual que en la versión original — es un modelo de seguridad
  intencionalmente simple para una escuela pequeña, no una cuenta de
  usuario real.
- El PIN de dueña (y lo que separa, Estadísticas y Finanzas personales) es
  una separación a nivel de qué se *muestra* en pantalla, no una cuenta
  real con sus propios permisos en la base de datos — igual que el resto
  de la app (ver el punto de Row Level Security en
  `supabase/schema.sql`). Alguien con conocimientos técnicos que abriera
  las herramientas de desarrollador del navegador podría, en teoría, leer
  esos datos igual. Es el mismo nivel de protección que ya tiene todo lo
  demás en esta app (pagos, estudiantes, etc.), no algo menor a propósito
  para esto en particular.
