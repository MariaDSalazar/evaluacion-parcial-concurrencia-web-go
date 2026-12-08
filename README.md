# Evaluación práctica del parcial: concurrencia, web y JSON en Go

Evaluación práctica interactiva para la asignatura **Programación Orientada a Objetos (IFT 365)** de la Universidad
Internacional del Ecuador. Cubre el tercer parcial: encapsulación y manejo de errores, interfaces, concurrencia,
canales, pruebas automáticas, servicios web y serialización con JSON. Se presenta como *Gopher de Guardia*: la persona
evaluada atiende, durante la noche del lanzamiento de una billetera digital ficticia, los incidentes de seis servicios
del sistema, programando en un editor de Go integrado.

**Acceso:** https://mariadsalazar.github.io/evaluacion-parcial-concurrencia-web-go/

## Resultados de aprendizaje evaluados

1. Aplicar la encapsulación y devolver y revisar errores; usar `defer`.
2. Implementar interfaces, `Stringer` y `type switch`.
3. Coordinar goroutines con `sync.WaitGroup`, proteger datos con `sync.Mutex` y recuperar un `panic` en una goroutine.
4. Comunicar goroutines con canales, cerrar un canal recorrido con `range` y usar `select` con tiempo límite.
5. Corregir código guiado por una prueba, agregar el caso que descubre un error y escribir la comparación con `t.Errorf`.
6. Usar etiquetas JSON, rutas con parámetros (`PathValue`) y leer el cuerpo JSON de una solicitud.

## Estructura de la evaluación

| Área | Servicio | Incidentes (corregir o completar el código) |
|---|---|---|
| Encapsulación y errores | Cuentas | Devolver un error; usar los métodos en lugar del dato privado; cerrar la sesión con `defer` |
| Interfaces | Comisiones | Cumplir una interfaz; implementar `String()`; agregar un caso al `type switch` |
| Concurrencia | Lotes de pago | Goroutines con `WaitGroup`; candado con `Mutex`; `recover` dentro de la goroutine |
| Canales | Cola de pagos | Recibir por un canal; cerrar el canal; `select` con `time.After` |
| Testing | Pruebas | Corregir la función para que la prueba pase; agregar el caso del borde; completar `t.Errorf` |
| Web y JSON | API | Etiquetas JSON; `PathValue` y 404; `Decode` y 400 |

Cada incidente se resuelve con un cambio pequeño, de una a seis líneas. Las seis áreas pesan lo mismo y la nota es
sobre 2.00: cada incidente resuelto suma 2/18 de punto.

## Dinámica

- Al empezar, la persona evaluada escribe sus nombres y apellidos. Dura 60 minutos; al vencer el tiempo se cierra y se
  califica lo aplicado. El orden de los incidentes cambia en cada sesión.
- Cada incidente trae el requisito del servicio, la salida esperada y el código en un editor (números de línea,
  tabulación con Tab). «Ejecutar» o «Ejecutar pruebas» corre el código con Go en el Go Playground y muestra la salida
  real, los errores de compilación con su línea o el `panic`. Se puede ejecutar las veces que se quiera, con al menos
  3 segundos entre ejecuciones.
- «Aplicar solución» se usa una sola vez por incidente: el examen comprueba que el código conserve los datos y las
  pruebas, que use el concepto pedido y que no traiga la salida escrita a mano, y luego lo ejecuta y compara su salida
  con la esperada.
- Lo escrito en el editor se guarda: recargar la página no lo borra. Si no hay conexión con el Go Playground, el examen
  lo avisa, el código se conserva y la solución no se da por aplicada.
- El editor no acepta texto pegado desde fuera del examen y se registran las salidas de la pestaña.
- Al terminar se muestra la nota, el desempeño por área y una retroalimentación que empieza por el área con menor
  puntaje: qué pedía cada incidente no resuelto, por qué no se aprobó y dónde repasarlo, y la explicación de cada
  incidente resuelto.

## Verificación

Cada incidente se comprobó con Go 1.27 en el equipo y con el Go Playground, con las mismas reglas que usa la página:
la solución de referencia se aprueba, el código inicial no da la salida esperada y al menos dos atajos típicos (escribir
la salida a mano o evitar el concepto pedido) se rechazan.

## Evidencia para el docente

La persona evaluada entrega en Canvas el código de verificación y el informe en formato PNG. El código registra su
nombre, el tiempo usado, las salidas de la pestaña y, por incidente, si pasó las comprobaciones y la huella de la salida
que obtuvo, con una suma de control; el docente recalcula la nota con una herramienta que no forma parte de este
repositorio.

## Privacidad y seguridad

- Solo se solicitan nombres y apellidos. El avance se guarda únicamente en el navegador del dispositivo (`localStorage`).
- Al ejecutar, únicamente el código del editor se envía al servicio público Go Playground (go.dev); no se envía ningún
  dato personal.
- La página no publica soluciones: la salida esperada se compara por su huella con sal, las comprobaciones del
  concepto se guardan como huellas y la explicación de cada incidente va cifrada con AES-GCM (API Web Crypto).
- La página aplica una política de seguridad de contenido (CSP) restrictiva, que solo permite conectarse con el Go
  Playground, y no envía información de referencia (`referrer`) a sitios externos.

## Requisitos técnicos

Navegador web actualizado (Chrome, Edge, Firefox o Safari), preferentemente en computador, con JavaScript habilitado y
conexión a internet. No requiere instalación ni registro.

## Ejecución local

Se trata de un sitio estático sin dependencias. Desde la carpeta del repositorio:

```
python -m http.server 8000
```

Luego se abre `http://localhost:8000` en el navegador.

## Estructura del repositorio

| Archivo | Contenido |
|---|---|
| `index.html` | Página principal |
| `app.js` | Tablero, editor, ejecución, calificación, retroalimentación e informe |
| `revisar.js` | Ejecución en el Go Playground y comprobaciones de cada solución |
| `datos.js` | Incidentes, con las soluciones protegidas |
| `cifra.js` | Descifrado de las explicaciones |
| `arte.js` | Ilustraciones vectoriales |
| `guardia.css` | Estilos de la interfaz |

## Referencias

- Arizona State University. (2023). *IFT 365: Applied Programming Languages*. Units 10 a 16.
- McGavren, J. (2020). *Head First Go*. O'Reilly Media.
- Stojanović, D. (2023). *Modern Web Development with Go*. Orange Education.
- The Go Authors. (s. f.). *Package sync*, *Package testing*, *Package net/http*, *Package net/http/httptest* y
  *Package encoding/json*. https://pkg.go.dev
