import { Modelo } from './textos-defecto';

export interface BloqueDef {
  campo: string;
  etiqueta: string;
  /** Filas del cuadro de texto; 0 = una sola línea. */
  filas: number;
}

export interface SeccionDef {
  /** Mismo id que usa la plantilla Word. */
  id: string;
  /** 1 = título principal, 2 y 3 = subsecciones (se mueven junto con su sección). */
  nivel: number;
  nombre: string;
  /** Campo del título (editable). */
  titulo: string;
  bloques: BloqueDef[];
}

export interface CampoDef {
  clave: string;
  etiqueta: string;
  tipo?: 'text' | 'textarea';
  ejemplo?: string;
  ancho?: boolean;
}

export interface GrupoDef {
  titulo: string;
  campos: CampoDef[];
}

export interface ModeloDef {
  id: Modelo;
  nombre: string;
  /** Los modelos clásicos (afirmado y cimentación) tienen su formulario propio en el HTML. */
  clasico: boolean;
  /** Textos fijos del informe que se editan aparte (encabezado, lista de anexos del índice...). */
  extras: BloqueDef[];
  secciones: SeccionDef[];
  grupos: GrupoDef[];
}

const s = (id: string, nivel: number, nombre: string, titulo: string, bloques: BloqueDef[] = []): SeccionDef =>
  ({ id, nivel, nombre, titulo, bloques });
const b = (campo: string, etiqueta: string, filas: number): BloqueDef => ({ campo, etiqueta, filas });

export const MODELOS: Record<Modelo, ModeloDef> = {
  material: {
    id: 'material', nombre: 'Control de calidad de material para afirmado (cantera, pista, carretera)', clasico: true,
    extras: [b('encabezado', 'Encabezado del informe', 0)], grupos: [],
    secciones: [
      s('COMENTARIOS', 1, '1. Comentarios', 'tComentarios', [b('txtComentarios', 'Texto', 9)]),
      s('ENSAYOS', 1, '2. Ensayos estándares', 'tEnsayos', [
        b('txtEnsayosIntro', 'Texto introductorio', 3), b('txtEnsayosNormas', 'Lista de normas (una por línea)', 5)]),
      s('UBICACION', 2, 'Ubicación', 'tUbicacion'),
      s('GRANULOMETRIA', 3, 'Granulometría y humedad', 'tGranulometria', [
        b('txtGranulometria', 'Texto de granulometría', 4), b('txtClasificacion', 'Clasificación de suelos', 6),
        b('txtGradacion', 'Gradación de los materiales', 9), b('txtCurva', 'Curva granulométrica', 5)]),
      s('LIMITES', 3, 'Límite líquido y plástico', 'tLimites', [
        b('txtLimites', 'Límites de consistencia', 9), b('txtIndiceGrupo', 'Índice de grupo', 4)]),
      s('PROCTOR', 3, 'Proctor modificado', 'tProctor', [b('txtProctor', 'Texto', 10)]),
      s('MANIPULEO', 3, 'Manipuleo y colocación', 'tManipuleo', [b('txtManipuleo', 'Texto (las viñetas se escriben con "• ")', 16)]),
      s('CONCLUSIONES', 1, '3. Conclusiones y recomendaciones', 'tConclusiones', [
        b('txtConclusionesIntro', 'Texto antes de las tablas', 6), b('conclusion', 'Conclusión', 4), b('recomendacion', 'Recomendación', 4)]),
    ],
  },
  cimentacion: {
    id: 'cimentacion', nombre: 'Estudio de suelos para cimentación (casa, puente — Norma E.050)', clasico: true,
    extras: [b('encabezado', 'Encabezado del informe', 0)], grupos: [],
    secciones: [
      s('COMENTARIOS', 1, '1. Comentarios', 'tComentarios', [b('txtComentarios', 'Texto', 9)]),
      s('ENSAYOS', 1, '2. Ensayos estándares', 'tEnsayos', [
        b('txtEnsayosIntro', 'Texto introductorio', 3), b('txtEnsayosNormas', 'Lista de normas (una por línea)', 5)]),
      s('UBICACION', 2, 'Ubicación', 'tUbicacion'),
      s('GRANULOMETRIA', 3, 'Granulometría y humedad', 'tGranulometria', [
        b('txtGranulometria', 'Texto de granulometría', 4), b('txtClasificacion', 'Clasificación de suelos', 5),
        b('txtCurva', 'Curva granulométrica', 4)]),
      s('LIMITES', 3, 'Límite líquido y plástico', 'tLimites', [b('txtLimites', 'Límites de consistencia', 5)]),
      s('PERFIL', 3, 'Perfil estratigráfico y nivel freático', 'tPerfil', [
        b('txtPerfil', 'Texto (agrega una línea por cada estrato encontrado)', 6)]),
      s('CAPACIDAD', 3, 'Capacidad portante y asentamientos', 'tCapacidad', [
        b('txtCapacidad', 'Texto antes de la tabla de parámetros', 7)]),
      s('CONCLUSIONES', 1, '3. Conclusiones y recomendaciones', 'tConclusiones', [
        b('conclusion', 'Conclusión', 5), b('recomendacion', 'Recomendación', 5)]),
    ],
  },
  compresion: {
    id: 'compresion', nombre: 'Resistencia a la compresión del concreto (rotura de testigos)', clasico: false,
    extras: [],
    grupos: [
      { titulo: '📝 Datos del informe', campos: [
        { clave: 'titulo', etiqueta: 'Título del informe', ancho: true },
        { clave: 'fc', etiqueta: 'Resistencia de diseño f’c', ejemplo: '210 Kg/cm²' },
        { clave: 'briquetas', etiqueta: 'N.º de briquetas ensayadas', ejemplo: '22' },
        { clave: 'obra', etiqueta: 'Obra', tipo: 'textarea', ejemplo: 'Nombre completo de la obra' },
        { clave: 'solicita', etiqueta: 'Solicitado por', ejemplo: 'ING. JUAN PÉREZ' },
        { clave: 'responsable', etiqueta: 'Responsable de los ensayos', ejemplo: 'Ing. José Carlos Huamani Quicaño' },
        { clave: 'cip', etiqueta: 'CIP N.º del responsable', ejemplo: '110756' },
      ] },
      { titulo: '📍 Ubicación de la obra', campos: [
        { clave: 'lugar', etiqueta: 'Lugar', ancho: true },
        { clave: 'distrito', etiqueta: 'Distrito' }, { clave: 'provincia', etiqueta: 'Provincia' },
        { clave: 'region', etiqueta: 'Región' },
      ] },
    ],
    secciones: [
      s('NORMATIVA', 1, 'Normativa', 'tNormativa', [b('txtNormativaTit', 'Subtítulo', 0), b('txtNormativa', 'Texto', 5)]),
      s('EVALUACION', 1, 'Evaluación y aceptación del concreto', 'tEvaluacion', [b('txtEvaluacion', 'Texto', 7)]),
      s('FRECUENCIA', 2, 'Frecuencia de los ensayos', 'tFrecuencia', [
        b('txtFrecuencia1', 'Texto', 8), b('txtFrecuenciaBul', 'Requisitos (viñetas)', 4), b('txtFrecuencia2', 'Texto final', 4)]),
      s('PROBETAS', 2, 'Probetas curadas en obra', 'tProbetas', [b('txtProbetas', 'Texto', 8)]),
      s('RESULTADOS', 1, 'Resultados', 'tResultados', [b('txtResultados', 'Texto', 4)]),
      s('EQUIPO', 1, 'Equipo utilizado', 'tEquipo', [b('txtEquipo', 'Texto', 2)]),
      s('CONCLUSIONES', 1, 'Conclusiones y recomendaciones', 'tConclusiones', [
        b('txtConclusion', 'Conclusiones (una por línea)', 4), b('txtRecomendacion', 'Recomendaciones (una por línea)', 5)]),
    ],
  },
  mezcla: {
    id: 'mezcla', nombre: 'Diseño de mezclas de concreto', clasico: false,
    extras: [b('encabezado', 'Encabezado del informe', 0), b('txtIndiceAnexo', 'Índice: lista del anexo de ensayos (una por línea)', 8)],
    grupos: [
      { titulo: '📝 Datos del informe', campos: [
        { clave: 'titulo', etiqueta: 'Título del informe', ancho: true },
        { clave: 'cantera', etiqueta: 'Nombre de la cantera', ejemplo: 'Allccomachay' },
        { clave: 'solicita', etiqueta: 'Solicitado por', ejemplo: 'MUNICIPALIDAD DISTRITAL DE ...' },
        { clave: 'obra', etiqueta: 'Proyecto / obra', tipo: 'textarea', ejemplo: 'Nombre completo del proyecto' },
      ] },
      { titulo: '📍 Ubicación del proyecto', campos: [
        { clave: 'lugar', etiqueta: 'Lugar', ancho: true },
        { clave: 'distrito', etiqueta: 'Distrito' }, { clave: 'provincia', etiqueta: 'Provincia' }, { clave: 'region', etiqueta: 'Región' },
      ] },
      { titulo: '⛏️ Ubicación de la cantera', campos: [
        { clave: 'cantDepartamento', etiqueta: 'Departamento' }, { clave: 'cantProvincia', etiqueta: 'Provincia' },
        { clave: 'cantDistrito', etiqueta: 'Distrito' }, { clave: 'cantLugar', etiqueta: 'Lugar', ancho: true },
      ] },
      { titulo: '🏖️ Agregado fino (arena gruesa)', campos: [
        { clave: 'finoHumedad', etiqueta: 'Humedad natural', ejemplo: '2.35 %' },
        { clave: 'finoAbsorcion', etiqueta: 'Porcentaje de absorción', ejemplo: '2.04' },
        { clave: 'finoIndicePlastico', etiqueta: 'Índice plástico', ejemplo: 'N.P.' },
        { clave: 'finoModulo', etiqueta: 'Módulo de fineza', ejemplo: '2.99' },
        { clave: 'finoPesoEspecifico', etiqueta: 'Peso específico', ejemplo: '2.62' },
        { clave: 'finoPuSuelto', etiqueta: 'Peso unitario suelto', ejemplo: '1632 Kg/m3' },
        { clave: 'finoPuCompactado', etiqueta: 'Peso unitario compactado', ejemplo: '1804 Kg/m3' },
        { clave: 'finoMalla200', etiqueta: 'Material que pasa la malla N.º 200', ejemplo: '0.23%' },
      ] },
      { titulo: '🪨 Agregado grueso (piedra chancada)', campos: [
        { clave: 'gruesoHumedad', etiqueta: 'Humedad natural', ejemplo: '0.77 %' },
        { clave: 'gruesoAbsorcion', etiqueta: 'Porcentaje de absorción', ejemplo: '0.57%' },
        { clave: 'gruesoPesoEspecifico', etiqueta: 'Peso específico', ejemplo: '2.59' },
        { clave: 'gruesoPuSuelto', etiqueta: 'Peso unitario suelto', ejemplo: '1298 Kg/m3' },
        { clave: 'gruesoPuCompactado', etiqueta: 'Peso unitario compactado', ejemplo: '1551 Kg/m3' },
        { clave: 'gruesoTmCantera', etiqueta: 'Tamaño máximo de la cantera', ejemplo: '1”' },
        { clave: 'gruesoTmn', etiqueta: 'Tamaño máximo nominal (TMN)', ejemplo: '3/4”' },
      ] },
    ],
    secciones: [
      s('GENERALIDADES', 1, 'Generalidades', 'tGeneralidades'),
      s('OBJETIVOS', 2, 'Objetivos', 'tObjetivos', [b('txtObjetivos', 'Texto', 10)]),
      s('UBICACION', 2, 'Ubicación de la cantera', 'tUbicacion', [b('txtUbicacionIntro', 'Texto introductorio', 2)]),
      s('CLIMA', 2, 'Condiciones climáticas', 'tClima', [b('txtClima', 'Texto', 7), b('txtClimaBul', 'Lista (una por línea)', 4)]),
      s('RESULTADOS', 2, 'Resultados del ensayo de laboratorio', 'tResultados', [b('txtResultadosIntro', 'Texto introductorio', 3)]),
      s('ANALISIS', 2, 'Análisis del material de cantera', 'tAnalisis', [
        b('txtAnalisisIntro', 'Texto introductorio', 4), b('txtAnalisisFino', 'Agregado fino', 8), b('txtAnalisisGrueso', 'Agregado grueso', 6)]),
      s('DISENO', 2, 'Diseño de mezclas de concreto', 'tDiseno', [
        b('txtDiseno1', 'Texto 1', 6), b('txtDiseno2', 'Texto 2', 3), b('txtDiseno3', 'Texto 3', 3), b('txtDiseno4', 'Texto 4', 6)]),
      s('CONCLUSIONES', 1, 'Conclusiones y recomendaciones', 'tConclusiones', [
        b('txtConclusiones1', 'Conclusiones (antes del resumen)', 8), b('txtConclusiones2', 'Conclusiones (después del resumen)', 6),
        b('txtRecomendacionesIntro', 'Recomendaciones: introducción', 4), b('txtRecomendaciones', 'Recomendaciones (una por línea, se numeran solas)', 16)]),
    ],
  },
};
