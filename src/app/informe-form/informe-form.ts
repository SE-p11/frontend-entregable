import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Modelo, textosPara, unir } from './textos-defecto';
import { MODELOS, ModeloDef, SeccionDef } from './modelos';

interface Img {
  file: File;
  url: string;
}

/** Una sección del informe en el orden elegido por el usuario. */
interface ItemSeccion {
  id: string;
  nivel: number;
  propia?: boolean;
}

/** Un diseño de mezcla (uno por cada resistencia f'c). */
interface Diseno {
  fc: string; tmn: string; bolsas: string;
  c: string; af: string; ag: string; agua: string;
  vc: string; vaf: string; vag: string; vagua: string;
}

interface FotoPanel extends Img {
  descripcion: string;
}

type CampoImagen = 'portada' | 'mapa' | 'curva';

const API = 'http://localhost:8080/api/informe/generar';

@Component({
  selector: 'app-informe-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './informe-form.html',
  styleUrl: './informe-form.css',
})
export class InformeForm {
  /** Todos los textos del informe. Los nombres coinciden con los que lee el InformeController. */
  datos = {
    // portada
    modelo: 'material',
    ciudad: 'Ayacucho',
    region: 'Ayacucho',
    // informe de compresión
    fc: '',
    briquetas: '',
    responsable: '',
    cip: '',
    // diseño de mezcla
    cantera: '',
    finoHumedad: '', finoAbsorcion: '', finoIndicePlastico: '', finoModulo: '', finoPesoEspecifico: '',
    finoPuSuelto: '', finoPuCompactado: '', finoMalla200: '',
    gruesoHumedad: '', gruesoAbsorcion: '', gruesoPesoEspecifico: '', gruesoPuSuelto: '',
    gruesoPuCompactado: '', gruesoTmCantera: '', gruesoTmn: '',
    titulo: '',
    dosificacion: '1:9',
    fecha: new Date().toISOString().slice(0, 10),
    obra: '',
    tipoProyecto: 'Cantera',
    nombreProyecto: '',
    solicita: '',
    lugar: '',
    distrito: '',
    provincia: '',
    departamento: 'Ayacucho',
    // ubicación de la cantera
    cantDepartamento: 'Ayacucho',
    cantProvincia: '',
    cantDistrito: '',
    cantLugar: '',
    puntoReferencia: '',
    este: '',
    norte: '',
    // granulometría (tabla 1)
    muestra: 'M-1',
    grava: '',
    arena: '',
    finos: '',
    humedad: '',
    d10: '',
    d30: '',
    d60: '',
    cu: '',
    cc: '',
    // clasificación
    aashto: '',
    sucs: '',
    nombreGrupo: '',
    gradacion: 'C',
    zaranda: '2”',
    // plasticidad y proctor
    ll: '',
    lp: '',
    ip: '',
    ig: '0',
    mds: '',
    och: '',
    // resultados opcionales (si se dejan vacíos, no aparecen en el informe)
    cbr: '',
    abrasion: '',
    // capacidad portante (modelo cimentación): el sistema NO los calcula, solo los registra
    profCalicata: '',
    nivelFreatico: '',
    metodoCapacidad: 'Terzaghi',
    df: '',
    anchoB: '',
    gamma: '',
    cohesion: '',
    phi: '',
    qadm: '',
    asentamiento: '',
    // títulos de sección y textos largos (editables). Valores por defecto según modelo y tipo.
    ...textosPara('material', 'Cantera'),
  };

  /** Mostrar el día en la fecha: "25 de Noviembre del 2026" (si no: "Noviembre del 2026"). */
  fechaConDia = false;

  /** Secciones activas, en el orden elegido; las eliminadas se pueden restaurar. */
  orden: ItemSeccion[] = [];
  eliminadas: ItemSeccion[] = [];
  propias: Record<string, { titulo: string; texto: string }> = {};
  private contPropias = 0;

  /** Diseños de mezcla (solo informe de diseño de mezcla). */
  disenos: Diseno[] = [this.disenoVacio()];

  get def(): ModeloDef {
    return MODELOS[this.datos.modelo as Modelo];
  }

  get esClasico(): boolean {
    return this.def.clasico;
  }

  /** Tipos de proyecto. Cada uno propone un modelo de informe, que se puede cambiar. */
  tiposProyecto = ['Cantera', 'Pista', 'Carretera', 'Casa', 'Puente', 'Otro'];
  private modeloPorTipo: Record<string, Modelo> = {
    Cantera: 'material', Pista: 'material', Carretera: 'material', Casa: 'cimentacion', Puente: 'cimentacion',
  };
  tipoSel = 'Cantera';
  tipoOtro = '';

  /** Claves que se pueden escribir dentro de los textos; el servidor las reemplaza solas. */
  claves = ['{tipo}', '{nombre}', '{dosificacion}', '{zaranda}', '{gradacion}', '{aashto}', '{sucs}', '{nombreGrupo}',
    '{ig}', '{muestra}', '{grava}', '{arena}', '{finos}', '{humedad}', '{cu}', '{cc}', '{ll}', '{lp}', '{ip}',
    '{mds}', '{och}', '{cbr}', '{abrasion}', '{df}', '{b}', '{qadm}', '{asentamiento}', '{metodo}'];

  private defaultsActuales: Record<string, string> = textosPara('material', 'Cantera');
  gradaciones = ['A-1', 'A-2', 'C', 'D', 'E', 'F'];

  imagenes: Record<CampoImagen, Img | null> = { portada: null, mapa: null, curva: null };
  anexo: Img[] = [];
  panel: FotoPanel[] = [];

  cargando = signal(false);
  mensaje = signal('');
  error = signal('');

  certificado: Img[] = [];

  constructor(private http: HttpClient) {
    this.iniciarSecciones();
  }

  // ------------------------------------------------------------ textos editables

  valor(campo: string): string {
    return (this.datos as Record<string, string>)[campo] ?? '';
  }

  poner(campo: string, v: string): void {
    (this.datos as Record<string, string>)[campo] = v;
  }

  /** Nombre del tipo de proyecto tal como se muestra en la web y en el informe. */
  get tipoNombre(): string {
    return this.tipoSel === 'Otro' ? this.tipoOtro.trim() : this.tipoSel;
  }

  get esEms(): boolean {
    return this.datos.modelo === 'cimentacion';
  }

  cambiarTipo(t: string): void {
    this.tipoSel = t;
    const modelo = this.modeloPorTipo[t];
    if (modelo && this.esClasico && modelo !== this.datos.modelo) {
      this.datos.modelo = modelo;
      this.iniciarSecciones();
    }
    this.sincronizar();
  }

  cambiarTipoOtro(v: string): void {
    this.tipoOtro = v;
    this.sincronizar();
  }

  /** Cambia el tipo de informe (afirmado, cimentación, compresión o diseño de mezcla). */
  cambiarModelo(m: string): void {
    this.datos.modelo = m;
    this.fechaConDia = m === 'compresion';
    this.iniciarSecciones();
    this.sincronizar();
  }

  /**
   * Actualiza el tipo y los textos por defecto. Un texto solo se reemplaza si el usuario NO lo había
   * modificado (si sigue igual al texto por defecto anterior): lo que ya escribió se respeta.
   */
  sincronizar(): void {
    this.datos.tipoProyecto = this.tipoNombre;
    const nuevo = textosPara(this.datos.modelo as Modelo, this.tipoNombre || this.tipoSel, { fcs: this.fcs });
    for (const [k, v] of Object.entries(nuevo)) {
      const actual = this.valor(k);
      if (!actual || actual === this.defaultsActuales[k]) this.poner(k, v);
    }
    this.defaultsActuales = nuevo;
  }

  restaurarTextos(): void {
    if (confirm('¿Volver a los textos por defecto? Se perderán los cambios que hiciste en los textos.')) {
      const nuevo = textosPara(this.datos.modelo as Modelo, this.tipoNombre || this.tipoSel, { fcs: this.fcs });
      Object.assign(this.datos, nuevo);
      this.defaultsActuales = nuevo;
    }
  }

  // ------------------------------------------------------------ secciones (orden, eliminar, agregar)

  private iniciarSecciones(): void {
    this.orden = this.def.secciones.map((x) => ({ id: x.id, nivel: x.nivel }));
    this.eliminadas = [];
    this.propias = {};
    this.contPropias = 0;
  }

  defSeccion(id: string): SeccionDef | undefined {
    return this.def.secciones.find((x) => x.id === id);
  }

  nombreItem(it: ItemSeccion): string {
    if (it.propia) return this.propias[it.id]?.titulo || 'Sección nueva';
    const d = this.defSeccion(it.id);
    return d ? this.valor(d.titulo) || d.nombre : it.id;
  }

  /** Fin (exclusivo) del grupo de una sección: ella y las subsecciones que le siguen. */
  private finGrupo(i: number): number {
    let j = i + 1;
    while (j < this.orden.length && this.orden[j].nivel > this.orden[i].nivel) j++;
    return j;
  }

  /** Posición de la sección hermana anterior (mismo nivel, mismo padre) o -1. */
  private hermanaAnterior(i: number): number {
    const n = this.orden[i].nivel;
    let k = i - 1;
    while (k >= 0 && this.orden[k].nivel > n) k--;
    return k >= 0 && this.orden[k].nivel === n ? k : -1;
  }

  puedeMover(i: number, delta: -1 | 1): boolean {
    if (delta < 0) return this.hermanaAnterior(i) >= 0;
    const fin = this.finGrupo(i);
    return fin < this.orden.length && this.orden[fin].nivel === this.orden[i].nivel;
  }

  /** Mueve la sección (con sus subsecciones) antes o después de su hermana. */
  moverSeccion(i: number, delta: -1 | 1): void {
    if (!this.puedeMover(i, delta)) return;
    const fin = this.finGrupo(i);
    if (delta < 0) {
      const k = this.hermanaAnterior(i);
      const grupo = this.orden.splice(i, fin - i);
      this.orden.splice(k, 0, ...grupo);
    } else {
      const fin2 = this.finGrupo(fin);
      const grupo = this.orden.splice(i, fin - i);
      this.orden.splice(fin2 - (fin - i), 0, ...grupo);
    }
  }

  eliminarSeccion(i: number): void {
    const fin = this.finGrupo(i);
    const hijos = fin - i - 1;
    if (hijos > 0 && !confirm('Esta sección tiene ' + hijos + ' subsección(es). ¿Eliminarlas también?')) return;
    for (const q of this.orden.splice(i, fin - i)) {
      if (q.propia) delete this.propias[q.id];
      else this.eliminadas.push(q);
    }
  }

  restaurarSeccion(id: string): void {
    const k = this.eliminadas.findIndex((e) => e.id === id);
    if (k < 0) return;
    const [item] = this.eliminadas.splice(k, 1);
    // vuelve a su lugar: justo después de la sección que la precedía en la plantilla
    const original = this.def.secciones.map((x) => x.id);
    const mia = original.indexOf(id);
    let previa = -1;
    let mejor = -1;
    this.orden.forEach((o, p) => {
      const idx = original.indexOf(o.id);
      if (idx >= 0 && idx < mia && idx > mejor) { mejor = idx; previa = p; }
    });
    let pos = 0;
    if (previa >= 0) {
      pos = previa + 1;
      if (this.orden[previa].nivel >= item.nivel) {
        while (pos < this.orden.length && this.orden[pos].nivel > item.nivel) pos++;
      }
    }
    this.orden.splice(pos, 0, item);
  }

  agregarSeccion(): void {
    const id = 'X' + ++this.contPropias;
    this.propias[id] = { titulo: 'NUEVA SECCIÓN', texto: '' };
    this.orden.push({ id, nivel: 1, propia: true });
  }

  // ------------------------------------------------------------ diseños de mezcla

  private disenoVacio(): Diseno {
    return { fc: '', tmn: '3/4”', bolsas: '', c: '1.00', af: '', ag: '', agua: '', vc: '1.0', vaf: '', vag: '', vagua: '' };
  }

  get fcs(): string[] {
    return this.datos.modelo === 'mezcla' ? this.disenos.map((d) => d.fc.trim()).filter((x) => x) : [];
  }

  agregarDiseno(): void {
    this.disenos.push(this.disenoVacio());
  }

  quitarDiseno(i: number): void {
    if (this.disenos.length > 1) this.disenos.splice(i, 1);
    this.sincronizar();
  }

  // ------------------------------------------------------------ cálculos

  private num(v: string): number {
    return parseFloat(String(v ?? '').replace(',', '.'));
  }

  private fmt(n: number, dec = 2): string {
    return Number.isFinite(n) ? n.toFixed(dec) : '';
  }

  /** Completa finos, Cu, Cc e IP a partir de los datos escritos (se pueden corregir a mano después). */
  recalcular(): void {
    const d = this.datos;
    const grava = this.num(d.grava);
    const arena = this.num(d.arena);
    if (Number.isFinite(grava) && Number.isFinite(arena)) {
      d.finos = this.fmt(100 - grava - arena);
    }
    const d10 = this.num(d.d10);
    const d30 = this.num(d.d30);
    const d60 = this.num(d.d60);
    if (d10 > 0 && d60 > 0) {
      d.cu = this.fmt(d60 / d10);
      if (d30 > 0) d.cc = this.fmt((d30 * d30) / (d10 * d60));
    }
    const ll = this.num(d.ll);
    const lp = this.num(d.lp);
    if (Number.isFinite(ll) && Number.isFinite(lp)) {
      d.ip = this.fmt(ll - lp);
    }
  }

  // ------------------------------------------------------------ imágenes

  private valida(file: File): boolean {
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      this.error.set(`"${file.name}" no es JPG ni PNG. Convierte la imagen e inténtalo de nuevo.`);
      return false;
    }
    return true;
  }

  onImagen(ev: Event, campo: CampoImagen): void {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || !this.valida(file)) return;
    this.error.set('');
    const previa = this.imagenes[campo];
    if (previa) URL.revokeObjectURL(previa.url);
    this.imagenes[campo] = { file, url: URL.createObjectURL(file) };
  }

  quitarImagen(campo: CampoImagen): void {
    const previa = this.imagenes[campo];
    if (previa) URL.revokeObjectURL(previa.url);
    this.imagenes[campo] = null;
  }

  onAnexo(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');
    for (const file of files) {
      if (this.valida(file)) this.anexo.push({ file, url: URL.createObjectURL(file) });
    }
  }

  quitarAnexo(i: number): void {
    URL.revokeObjectURL(this.anexo[i].url);
    this.anexo.splice(i, 1);
  }

  onPanel(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');
    for (const file of files) {
      if (this.valida(file)) {
        this.panel.push({ file, url: URL.createObjectURL(file), descripcion: 'Se muestra ' });
      }
    }
  }

  onCertificado(ev: Event): void {
    const input = ev.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.error.set('');
    for (const file of files) {
      if (this.valida(file)) this.certificado.push({ file, url: URL.createObjectURL(file) });
    }
  }

  quitarCertificado(i: number): void {
    URL.revokeObjectURL(this.certificado[i].url);
    this.certificado.splice(i, 1);
  }

  quitarPanel(i: number): void {
    URL.revokeObjectURL(this.panel[i].url);
    this.panel.splice(i, 1);
  }

  mover(lista: Img[], i: number, delta: number): void {
    const j = i + delta;
    if (j < 0 || j >= lista.length) return;
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }

  // ------------------------------------------------------------ envío

  get faltantes(): string[] {
    const f: string[] = [];
    if (!this.datos.titulo.trim()) f.push('Título del informe');
    if (!this.datos.obra.trim()) f.push('Obra');
    if (this.esClasico) {
      if (this.tipoSel === 'Otro' && !this.tipoOtro.trim()) f.push('Especificar qué tipo de proyecto es');
      if (!this.datos.nombreProyecto.trim()) f.push('Nombre del proyecto');
    }
    if (this.datos.modelo === 'mezcla') {
      if (!this.datos.cantera.trim()) f.push('Nombre de la cantera');
      if (this.fcs.length === 0) f.push('Al menos un diseño con su f’c');
    }
    return f;
  }

  generar(formato: 'pdf' | 'docx'): void {
    if (this.faltantes.length) {
      this.error.set('Falta completar: ' + this.faltantes.join(', '));
      return;
    }
    // Todos los textos viajan en UN solo campo ("datos"): con tantos campos sueltos más las fotos,
    // el multipart superaba el máximo de partes que acepta Tomcat (50).
    const texto = new URLSearchParams();
    Object.entries(this.datos).forEach(([k, v]) => texto.append(k, v ?? ''));
    texto.append('formato', formato);
    texto.append('fechaConDia', this.fechaConDia ? 'si' : 'no');

    // secciones: orden elegido, eliminadas (no aparecen) y secciones propias
    texto.append('orden', this.orden.map((o) => o.id + ':' + o.nivel).join(','));
    this.orden.filter((o) => o.propia).forEach((o) => {
      texto.append('cus.' + o.id + '.t', this.propias[o.id].titulo);
      texto.append('cus.' + o.id + '.txt', this.propias[o.id].texto);
    });

    // diseños de mezcla: uno por cada f'c
    if (this.datos.modelo === 'mezcla') {
      texto.append('nDis', String(this.disenos.length));
      const nombres: Record<string, string> = { fc: 'Fc', tmn: 'Tmn', bolsas: 'Bolsas', c: 'C', af: 'Af', ag: 'Ag', agua: 'Agua',
        vc: 'Vc', vaf: 'Vaf', vag: 'Vag', vagua: 'Vagua' };
      this.disenos.forEach((d, i) => {
        Object.entries(nombres).forEach(([k, n]) => texto.append('dis' + i + n, (d as unknown as Record<string, string>)[k] ?? ''));
      });
      const fcs = this.fcs;
      texto.append('fcLista', unir(fcs.map((fc) => 'f’c = ' + fc + ' kg/cm²')));
      texto.append('fcsTexto', unir(fcs));
    }
    this.panel.forEach((p, i) => texto.append('panelDesc' + i, p.descripcion));

    const fd = new FormData();
    fd.append('datos', texto.toString());

    (Object.keys(this.imagenes) as CampoImagen[]).forEach((k) => {
      const img = this.imagenes[k];
      if (img) fd.append(k, img.file, img.file.name);
    });
    this.anexo.forEach((a) => fd.append('anexo', a.file, a.file.name));
    this.panel.forEach((p) => fd.append('panel', p.file, p.file.name));
    this.certificado.forEach((c) => fd.append('certificado', c.file, c.file.name));

    this.error.set('');
    this.mensaje.set('');
    this.cargando.set(true);

    this.http.post(API, fd, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        this.descargar(blob, `Informe_${(this.esClasico ? this.datos.nombreProyecto : this.datos.cantera || this.datos.obra.slice(0, 30)) || this.datos.modelo}.${formato}`);
        this.mensaje.set('Informe generado. Revisa tu carpeta de descargas.');
        this.cargando.set(false);
      },
      error: async (e) => {
        let texto = 'No se pudo generar el informe.';
        if (e.error instanceof Blob) {
          const t = await e.error.text();
          if (t && t.length < 300) texto = t;
        }
        this.error.set(texto);
        this.cargando.set(false);
      },
    });
  }

  private descargar(blob: Blob, nombre: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre.replace(/\s+/g, '_');
    a.click();
    URL.revokeObjectURL(url);
  }
}
